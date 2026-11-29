import base64
import os
from typing import List
import boto3
from app.dto.ai_perception_dto import (
    AiAnalyzeRequestDto,
    AiPerceptionResultDto,
    FallbackOfficeDto,
    FallbackOfficeReqDto,
)
from app.repository.impl.dynamo_semantic_cache_repo import (
    DynamoSemanticCacheRepo,
    compute_average_phash,
)
from app.repository.interfaces.semantic_cache_interface import ISemanticCacheRepo
from app.service.helper.guardrails_helper import GuardrailsHelper, ensure_jpeg_bytes
from app.service.helper.msi_router_helper import MsiRouterHelper
from app.service.helper.timeline_predictor import predict_resolution_hours
from app.service.interfaces.ai_gateway_interface import IAiGatewayService


class AiGatewayServiceImpl(IAiGatewayService):
    def __init__(
        self,
        s3_client=None,
        guardrails: GuardrailsHelper | None = None,
        cache_repo: ISemanticCacheRepo | None = None,
        router: MsiRouterHelper | None = None,
    ) -> None:
        region = os.getenv("AWS_REGION", "ap-south-1")
        self.s3 = s3_client if s3_client is not None else boto3.client("s3", region_name=region)
        self.guardrails = guardrails if guardrails is not None else GuardrailsHelper()
        self.cache_repo = cache_repo if cache_repo is not None else DynamoSemanticCacheRepo()
        self.router = router if router is not None else MsiRouterHelper()

    def _download_jpeg_frames(self, bucket: str, keys: List[str]) -> List[bytes]:
        frames: List[bytes] = []
        for k in keys[:5]:
            obj = self.s3.get_object(Bucket=bucket, Key=k)
            raw = obj["Body"].read()
            frames.append(ensure_jpeg_bytes(raw))
        return frames

    def analyze_civic_media(self, dto: AiAnalyzeRequestDto) -> AiPerceptionResultDto:
        if dto.inlineImageBase64:
            raw = base64.b64decode(dto.inlineImageBase64)
            jpeg_frames = [ensure_jpeg_bytes(raw)]
        else:
            if not dto.keyframeKeys:
                raise ValueError("No keyframeKeys provided for AI inspection.")
            jpeg_frames = self._download_jpeg_frames(dto.s3Bucket, dto.keyframeKeys)
        primary_jpeg = jpeg_frames[0]

        # Stage 1: Amazon Rekognition Guardrails (blocks NSFW & selfies/food/screens)
        detected_labels = self.guardrails.moderate_and_validate(primary_jpeg)

        # Stage 2: DynamoDB Perceptual Hash Cache (24h TTL)
        phash = compute_average_phash(primary_jpeg)
        cached = self.cache_repo.lookup_by_phash(phash)
        if cached and not dto.citizenDescription:
            return AiPerceptionResultDto(
                **cached,
                providerUsed="CACHE",
                cacheHit=True,
                detectedLabels=detected_labels,
            )

        # Stage 3: Bedrock -> Gemini Flash failover
        llm_res, provider = self.router.classify_with_failover(
            jpeg_frames=jpeg_frames,
            citizen_description=dto.citizenDescription or "",
            address=dto.reverseGeocodedAddress or "",
        )

        # Stage 4: Dynamic Complexity Timeline Predictor
        estimated_hours = predict_resolution_hours(
            llm_res.departmentCode, llm_res.severity, llm_res.visualScale
        )

        result_dict = {
            **llm_res.model_dump(),
            "aiEstimatedHours": estimated_hours,
        }
        self.cache_repo.put_cache_entry(phash, result_dict, ttl_seconds=86400)

        return AiPerceptionResultDto(
            **result_dict,
            providerUsed=provider,  # type: ignore[arg-type]
            cacheHit=False,
            detectedLabels=detected_labels,
        )

    def predict_fallback_office(self, dto: FallbackOfficeReqDto) -> FallbackOfficeDto:
        return self.router.infer_fallback_office(dto)
