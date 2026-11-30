import json
import os
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
import boto3
from botocore.config import Config
from google import genai
from google.genai import types
from pydantic import BaseModel
from app.dto.ai_perception_dto import FallbackOfficeDto, FallbackOfficeReqDto, LlmClassificationSchema

CLASSIFICATION_PROMPT = """You are JanSetu's Civic Infrastructure Triage AI in India.
Analyze the citizen camera frame(s) and optional context carefully.

Department Codes (pick exactly one):
- RD: Roads, potholes, road cave-ins, highways, culverts, bridges
- WS: Water supply leaks, burst pipelines, handpumps, contaminated water
- DS: Open manholes, blocked stormwater drains, sewer overflow
- EL: Broken streetlights, sparking transformers, fallen electric poles/wires
- SW: Garbage dumps, uncollected waste bins, dead animals
- EN: Illegal footpath/road encroachments, unsafe construction debris

Asset Hints (pick closest):
MUNICIPAL_STREET, NATIONAL_HIGHWAY, STATE_HIGHWAY, RURAL_VILLAGE_ROAD,
DISCOM_HT_GRID, MUNICIPAL_STREETLIGHT, MUNICIPAL_WATER_MAIN, RURAL_WATER_SCHEME,
SEWER_MANHOLE, SOLID_WASTE_DUMP, PUBLIC_ENCROACHMENT

Scale rules:
- SMALL: minor patch, single streetlight bulb, small bin
- MEDIUM: standard pothole, overflowing bin, pipe joint leak
- LARGE_INFRA: major road collapse/cave-in, culvert/bridge damage, high-tension feeder breakdown

Respond strictly matching the JSON schema without markdown fences."""


FALLBACK_OFFICE_PROMPT = """You are JanSetu's Administrative Geography Resolver for India.
Coordinates fell outside bundled pilot GeoJSON wards/blocks. Given the GPS coordinates, optional address, and department details, infer the most accurate real-world local Indian Municipal/Rural Responsible Office.
CRITICAL: officeId MUST NEVER start with 'OFFICE#' (use compact codes like 'NGP_Z1' or 'DEL_NDMC')."""


class _FallbackLlmSchema(BaseModel):
    hierarchyType: str
    stateCode: str
    districtCode: str
    districtName: str
    officeId: str
    officeCode: str
    officeName: str
    departmentName: str


def _default_office_directory_path() -> Path:
    env_path = os.getenv("OFFICE_DIRECTORY_PATH")
    if env_path:
        return Path(env_path)
    return Path(__file__).resolve().parents[5] / "infra" / "seed-data" / "office_directory.json"


def _strip_json_fences(raw: str) -> str:
    txt = raw.strip()
    fence = "\x60\x60\x60"
    if txt.startswith(f"{fence}json"):
        txt = txt[len(f"{fence}json") :]
    elif txt.startswith(fence):
        txt = txt[len(fence) :]
    if txt.endswith(fence):
        txt = txt[: -len(fence)]
    return txt.strip()


class MsiRouterHelper:
    def __init__(
        self,
        bedrock_client=None,
        gemini_client=None,
        office_directory_path: Optional[Path] = None,
    ) -> None:
        timeout_sec = float(os.getenv("FALLBACK_TIMEOUT_SEC", "4.0"))
        region = os.getenv("AWS_REGION", "ap-south-1")
        # Note: anthropic.claude-3-haiku-20240307-v1:0 is EOL in ap-south-1; default to APAC Nova Lite inference profile
        self.bedrock_model_id = os.getenv(
            "BEDROCK_MODEL_ID", "apac.amazon.nova-lite-v1:0"
        )
        self.gemini_model_id = os.getenv("GEMINI_MODEL_ID", "gemini-2.0-flash")
        self.gemini_alt_model_id = os.getenv("GEMINI_ALT_MODEL_ID", "gemini-1.5-flash")

        if bedrock_client is not None:
            self.bedrock = bedrock_client
        else:
            self.bedrock = boto3.client(
                "bedrock-runtime",
                region_name=region,
                config=Config(
                    read_timeout=timeout_sec,
                    connect_timeout=2.0,
                    retries={"max_attempts": 1},
                ),
            )

        if gemini_client is not None:
            self.gemini_client = gemini_client
        else:
            self.gemini_api_key = os.getenv("GEMINI_API_KEY", "")
            self.gemini_client = (
                genai.Client(api_key=self.gemini_api_key) if self.gemini_api_key else None
            )

        self.office_directory = self._load_office_directory(
            office_directory_path or _default_office_directory_path()
        )
        self.s3_ref_bucket = os.getenv("REFERENCE_S3_BUCKET") or os.getenv("PROCESSED_BUCKET", "")
        self.s3_client = boto3.client("s3", region_name=region) if self.s3_ref_bucket else None
        self._partition_cache: Dict[str, List[Dict[str, Any]]] = {}
        self.aaple_sarkar_dir = (
            Path(__file__).resolve().parents[5] / "infra" / "seed-data" / "aaple_sarkar"
        )

    @staticmethod
    def _load_office_directory(path: Path) -> Dict[str, Dict[str, Any]]:
        try:
            if path.exists():
                return json.loads(path.read_text(encoding="utf-8"))
        except Exception:
            pass
        return {}

    def _match_verified_office(self, dto: FallbackOfficeReqDto) -> Optional[FallbackOfficeDto]:
        """Matches against verified office_directory.json only when department and address/asset strongly match."""
        if not self.office_directory:
            return None

        addr = (dto.reverseGeocodedAddress or "").lower()
        asset = (dto.infrastructureAssetHint or "").upper()

        # Check explicit verified entries without fabricating jurisdictions
        candidate_key: Optional[str] = None
        if dto.departmentCode == "RD":
            if asset == "NATIONAL_HIGHWAY" or any(k in addr for k in ("nh48", "nh-48", "western express", "weh")):
                candidate_key = "MUM|NH48|RD"
            elif any(k in addr for k in ("k-west", "k west", "andheri west", "juhu", "versova")):
                candidate_key = "MUM|KW|RD"
            elif any(k in addr for k in ("phaltan", "satara")):
                candidate_key = "SAT|PH|RD"
        elif dto.departmentCode == "WS":
            if any(k in addr for k in ("ward l", "kurla", "sakinaka")):
                candidate_key = "MUM|L|WS"

        if not candidate_key or candidate_key not in self.office_directory:
            return None

        entry = self.office_directory[candidate_key]
        dist_code, office_code, dept_code = candidate_key.split("|")
        is_rural = dist_code == "SAT"
        return FallbackOfficeDto(
            territoryMatched=True,
            resolutionSource="AI_GEO_FALLBACK",
            hierarchyType="RURAL" if is_rural else "URBAN",
            stateCode="MH",
            districtCode=dist_code,
            districtName="Satara" if is_rural else "Mumbai Suburban",
            officeId=str(entry["officeId"]).replace("OFFICE#", ""),
            officeCode=office_code,
            officeName=str(entry["officeName"]),
            departmentCode=dto.departmentCode,
            departmentName=str(entry.get("departmentName", dto.departmentName or dept_code)),
            manualReviewRequired=False,
            uncertaintyReason=None,
        )

    def classify_with_failover(
        self,
        jpeg_frames: List[bytes],
        citizen_description: str = "",
        address: str = "",
    ) -> Tuple[LlmClassificationSchema, str]:
        context_text = (
            f"{CLASSIFICATION_PROMPT}\n"
            f"Citizen description: {citizen_description or 'None provided'}\n"
            f"Address hint: {address or 'Unknown'}\n"
            f"Return pure JSON with keys: departmentCode, departmentName, subcategory, "
            f"infrastructureAssetHint, predictedOfficeType, aiRoutingReasoning, severity, visualScale, confidence."
        )

        # 1. Primary: Amazon Bedrock (with 4.0s circuit breaker)
        try:
            content_blocks: List[Dict[str, Any]] = [{"text": context_text}]
            for frame_bytes in jpeg_frames[:5]:
                content_blocks.append(
                    {"image": {"format": "jpeg", "source": {"bytes": frame_bytes}}}
                )

            resp = self.bedrock.converse(
                modelId=self.bedrock_model_id,
                messages=[{"role": "user", "content": content_blocks}],
                inferenceConfig={"maxTokens": 450, "temperature": 0.1},
            )
            raw_text = _strip_json_fences(resp["output"]["message"]["content"][0]["text"])
            parsed = LlmClassificationSchema.model_validate_json(raw_text)
            return parsed, "BEDROCK_HAIKU"
        except Exception as bedrock_err:
            print(f"[AI Circuit Breaker] Bedrock failed/timed out ({bedrock_err}); failing over to Gemini Flash")

        # 2. Circuit Breaker Failover: Google Gemini (Hydrogen / 3.5 Flash Lite)
        if not self.gemini_client:
            raise RuntimeError("AI_PROVIDER_UNAVAILABLE: Bedrock failed and GEMINI_API_KEY is unset.")

        gemini_models_to_try = [self.gemini_model_id]
        if self.gemini_alt_model_id and self.gemini_alt_model_id != self.gemini_model_id:
            gemini_models_to_try.append(self.gemini_alt_model_id)

        last_gemini_err = None
        for g_model in gemini_models_to_try:
            try:
                gemini_contents: list = [
                    f"{CLASSIFICATION_PROMPT}\nCitizen description: {citizen_description or 'None'}\nAddress: {address or 'Unknown'}"
                ]
                for frame_bytes in jpeg_frames[:5]:
                    gemini_contents.append(types.Part.from_bytes(data=frame_bytes, mime_type="image/jpeg"))

                cfg_kwargs: Dict[str, Any] = {
                    "response_mime_type": "application/json",
                    "response_json_schema": LlmClassificationSchema.model_json_schema(),
                    "temperature": 0.1,
                }
                if "2.5" in g_model:
                    cfg_kwargs["thinking_config"] = types.ThinkingConfig(thinking_level="low")
                cfg = types.GenerateContentConfig(**cfg_kwargs)
                gem_resp = self.gemini_client.models.generate_content(
                    model=g_model,
                    contents=gemini_contents,
                    config=cfg,
                )
                parsed = LlmClassificationSchema.model_validate_json(_strip_json_fences(gem_resp.text))
                return parsed, "GEMINI_FLASH"
            except Exception as gemini_err:
                last_gemini_err = gemini_err
                print(f"[AI Circuit Breaker] Gemini model {g_model} failed ({gemini_err}); trying next if available")

        raise RuntimeError(
            f"AI_PROVIDER_UNAVAILABLE: Bedrock and Gemini failover both failed ({last_gemini_err})."
        ) from last_gemini_err

    def _load_aaple_sarkar_candidates(self, dto: FallbackOfficeReqDto) -> List[Dict[str, Any]]:
        """Loads S3 (or local disk) partitioned office list for (district, dept) and narrows to 3-15 candidates."""
        addr = (dto.reverseGeocodedAddress or "").lower()
        dist_code = None
        for kw, code in (("sangli", "SAN"), ("kolhapur", "KOL"), ("mumbai", "MUM"), ("pune", "PUN")):
            if kw in addr:
                dist_code = code
                break
        if not dist_code:
            return []

        part_key = f"{dist_code}_{dto.departmentCode}"
        entries = self._partition_cache.get(part_key)
        if entries is None:
            entries = []
            if self.s3_client and self.s3_ref_bucket:
                try:
                    obj = self.s3_client.get_object(
                        Bucket=self.s3_ref_bucket,
                        Key=f"reference/aaple_sarkar/{part_key}.json",
                    )
                    entries = json.loads(obj["Body"].read().decode("utf-8"))
                except Exception:
                    entries = []
            if not entries:
                local_file = self.aaple_sarkar_dir / f"{part_key}.json"
                if local_file.exists():
                    entries = json.loads(local_file.read_text(encoding="utf-8"))
            self._partition_cache[part_key] = entries

        if not entries:
            return []

        # Filter by taluka/ward token in address first
        taluka_matches = [
            e for e in entries
            if e.get("taluka") and e["taluka"].lower() in addr
        ]
        pool = taluka_matches if taluka_matches else entries

        # Prefer matching RURAL vs URBAN hint if available
        want_rural = "RURAL" in (dto.predictedOfficeType or "").upper() or "VILLAGE" in (dto.infrastructureAssetHint or "").upper()
        preferred = [
            e for e in pool
            if (want_rural and "RURAL" in str(e.get("hierarchyType", "")).upper())
            or (not want_rural and "URBAN" in str(e.get("hierarchyType", "")).upper())
        ]
        if len(preferred) >= 3:
            pool = preferred

        return pool[:12]

    def infer_fallback_office(self, dto: FallbackOfficeReqDto) -> FallbackOfficeDto:
        # 1. Prefer verified office directory match when available
        verified = self._match_verified_office(dto)
        if verified is not None:
            return verified

        candidates = self._load_aaple_sarkar_candidates(dto)
        candidates_block = ""
        if candidates:
            compact = [
                {
                    "officeCode": c["officeCode"],
                    "officeName": c["officeName"],
                    "taluka": c["taluka"],
                    "hierarchyType": c["hierarchyType"],
                    "districtCode": c["districtCode"],
                    "districtName": c["districtName"],
                }
                for c in candidates
            ]
            candidates_block = (
                f"\nCandidate Offices from Official Directory (pick the single best officeCode & officeName):\n"
                f"{json.dumps(compact, ensure_ascii=False)}\n"
            )

        prompt = (
            f"{FALLBACK_OFFICE_PROMPT}\n"
            f"GPS: ({dto.latitude}, {dto.longitude})\n"
            f"Reverse Address: {dto.reverseGeocodedAddress or 'Unknown'}\n"
            f"Department: {dto.departmentCode} ({dto.departmentName or ''})\n"
            f"Asset Hint: {dto.infrastructureAssetHint}\n"
            f"Predicted Office Type: {dto.predictedOfficeType}\n"
            f"{candidates_block}"
            f"Return JSON with keys: hierarchyType (URBAN|RURAL), stateCode, districtCode, districtName, "
            f"officeId, officeCode, officeName, departmentName."
        )

        # 2. Use Bedrock first, failover to Gemini Flash
        data_dict = None
        try:
            resp = self.bedrock.converse(
                modelId=self.bedrock_model_id,
                messages=[{"role": "user", "content": [{"text": prompt}]}],
                inferenceConfig={"maxTokens": 300, "temperature": 0.1},
            )
            txt = _strip_json_fences(resp["output"]["message"]["content"][0]["text"])
            data_dict = json.loads(txt)
        except Exception:
            if self.gemini_client:
                gemini_models_to_try = [self.gemini_model_id]
                if self.gemini_alt_model_id and self.gemini_alt_model_id != self.gemini_model_id:
                    gemini_models_to_try.append(self.gemini_alt_model_id)

                for g_model in gemini_models_to_try:
                    try:
                        cfg_kwargs: Dict[str, Any] = {
                            "response_mime_type": "application/json",
                            "response_json_schema": _FallbackLlmSchema.model_json_schema(),
                            "temperature": 0.1,
                        }
                        if "2.5" in g_model:
                            cfg_kwargs["thinking_config"] = types.ThinkingConfig(thinking_level="low")
                        cfg = types.GenerateContentConfig(**cfg_kwargs)
                        gem_resp = self.gemini_client.models.generate_content(
                            model=g_model,
                            contents=prompt,
                            config=cfg,
                        )
                        data_dict = json.loads(_strip_json_fences(gem_resp.text))
                        if data_dict:
                            break
                    except Exception:
                        data_dict = None

        # 3. Never invent fake office IDs/names if dataset & AI providers are unavailable: flag for manual review
        if not data_dict:
            return FallbackOfficeDto(
                territoryMatched=False,
                resolutionSource="AI_GEO_FALLBACK",
                hierarchyType="URBAN",
                stateCode="IN",
                districtCode="UNV",
                districtName="Unverified Jurisdiction",
                officeId="UNVERIFIED_MANUAL_REVIEW",
                officeCode="MANUAL",
                officeName="Manual Jurisdiction Review Required",
                departmentCode=dto.departmentCode,
                departmentName=dto.departmentName or f"{dto.departmentCode} Department",
                manualReviewRequired=True,
                uncertaintyReason=(
                    "Coordinates outside verified office directory and AI providers unavailable; "
                    "flagged for manual jurisdiction assignment."
                ),
            )

        hierarchy = "RURAL" if str(data_dict.get("hierarchyType", "")).upper() == "RURAL" else "URBAN"
        clean_office_id = str(data_dict.get("officeId", "UNVERIFIED_MANUAL_REVIEW")).replace("OFFICE#", "")
        return FallbackOfficeDto(
            territoryMatched=False,
            resolutionSource="AI_GEO_FALLBACK",
            hierarchyType=hierarchy,
            stateCode=str(data_dict.get("stateCode", "IN"))[:4].upper(),
            districtCode=str(data_dict.get("districtCode", "UNV"))[:4].upper(),
            districtName=str(data_dict.get("districtName", "Unverified District")),
            officeId=clean_office_id,
            officeCode=str(data_dict.get("officeCode", "MANUAL"))[:6].upper(),
            officeName=str(data_dict.get("officeName", dto.predictedOfficeType)),
            departmentCode=dto.departmentCode,
            departmentName=str(data_dict.get("departmentName", dto.departmentName or dto.departmentCode)),
            manualReviewRequired=True,
            uncertaintyReason="Inferred via AI geo fallback outside verified GeoJSON boundaries; manual review recommended.",
        )
