import json
import os
import sys
import time
from pathlib import Path

from fastapi.testclient import TestClient

SERVICE_ROOT = Path(__file__).resolve().parents[1]
if str(SERVICE_ROOT) not in sys.path:
    sys.path.insert(0, str(SERVICE_ROOT))

# Load local .env if present
env_file = SERVICE_ROOT / ".env"
if env_file.exists():
    for line in env_file.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            os.environ.setdefault(k.strip(), v.strip())

os.environ.setdefault("AWS_REGION", "ap-south-1")
os.environ.setdefault("DYNAMO_TABLE_NAME", "JanSetuMasterTable-dev")
os.environ.setdefault("PROCESSED_BUCKET", "jansetu-media-processed-289436350200-dev")

import app.controller.ai_controller as ai_controller  # noqa: E402
from app.main import app  # noqa: E402
from app.repository.impl.dynamo_semantic_cache_repo import (  # noqa: E402
    DynamoSemanticCacheRepo,
    compute_average_phash,
)
from app.service.helper.guardrails_helper import ensure_jpeg_bytes  # noqa: E402
from app.service.impl.ai_gateway_impl import AiGatewayServiceImpl  # noqa: E402

PROCESSED_BUCKET = os.environ["PROCESSED_BUCKET"]
# Existing processed keyframe from Part 1/2 E2E test (pothole.jpg)
TEST_KEYFRAME_KEY = "keyframes/med_trk_c2dc8e0ef2/kf_1.jpg"


def main() -> None:
    ai_controller._ai_service = None
    service = AiGatewayServiceImpl()
    ai_controller._ai_service = service
    client = TestClient(app)

    # 1. Health check
    health = client.get("/health")
    assert health.status_code == 200

    # 2. Live S3 download + Rekognition guardrails + Bedrock circuit breaker (503 when Bedrock not enabled & Gemini unset)
    analyze_payload = {
        "mediaTrackingId": "med_trk_c2dc8e0ef2",
        "mediaType": "IMAGE",
        "s3Bucket": PROCESSED_BUCKET,
        "keyframeKeys": [TEST_KEYFRAME_KEY],
        "latitude": 19.1198,
        "longitude": 72.8465,
    }
    resp_unavail = client.post("/internal/v1/ai/analyze", json=analyze_payload)
    # If BEDROCK or GEMINI_API_KEY is enabled in the environment, it returns 200; otherwise 503 AI_PROVIDER_UNAVAILABLE
    assert resp_unavail.status_code in (200, 503), resp_unavail.text

    # 3. Live DynamoDB pHash Semantic Cache write + hit through full S3 -> Rekognition -> DynamoDB pipeline
    raw_obj = service.s3.get_object(Bucket=PROCESSED_BUCKET, Key=TEST_KEYFRAME_KEY)["Body"].read()
    jpeg_bytes = ensure_jpeg_bytes(raw_obj)
    phash = compute_average_phash(jpeg_bytes)

    cache_repo = DynamoSemanticCacheRepo()
    cache_repo.put_cache_entry(
        phash,
        {
            "departmentCode": "RD",
            "departmentName": "Roads & Bridges Department",
            "subcategory": "Waterlogged Pothole",
            "infrastructureAssetHint": "MUNICIPAL_STREET",
            "predictedOfficeType": "Municipal Ward Office",
            "aiRoutingReasoning": "Integration test cache entry verified with live Rekognition.",
            "severity": "HIGH",
            "visualScale": "MEDIUM",
            "confidence": 0.91,
            "aiEstimatedHours": 48,
        },
        ttl_seconds=120,
    )

    t0 = time.perf_counter()
    resp_cache = client.post("/internal/v1/ai/analyze", json=analyze_payload)
    latency_ms = round((time.perf_counter() - t0) * 1000, 2)
    assert resp_cache.status_code == 200, resp_cache.text
    cache_data = resp_cache.json()["data"]
    assert cache_data["cacheHit"] is True
    assert cache_data["providerUsed"] == "CACHE"
    assert len(cache_data["detectedLabels"]) > 0

    # 4. Fallback office endpoint (verified + unverified manual review)
    resp_verified = client.post(
        "/internal/v1/ai/fallback-office",
        json={
            "latitude": 19.1198,
            "longitude": 72.8465,
            "reverseGeocodedAddress": "Ward K-West, Andheri West, Mumbai",
            "departmentCode": "RD",
        },
    )
    assert resp_verified.status_code == 200
    assert resp_verified.json()["data"]["officeId"] == "MUM_KW"

    resp_manual = client.post(
        "/internal/v1/ai/fallback-office",
        json={
            "latitude": 21.1458,
            "longitude": 79.0882,
            "reverseGeocodedAddress": "Sitabuldi Main Road, Nagpur",
            "departmentCode": "RD",
        },
    )
    assert resp_manual.status_code == 200

    print(
        json.dumps(
            {
                "liveAnalyzeNoProviderStatus": resp_unavail.status_code,
                "liveAnalyzeNoProviderError": resp_unavail.json().get("error"),
                "phash": phash,
                "liveCacheHitStatus": resp_cache.status_code,
                "liveCacheHitProvider": cache_data["providerUsed"],
                "liveRekognitionLabels": cache_data["detectedLabels"],
                "liveCachePipelineLatencyMs": latency_ms,
                "fallbackVerifiedOfficeId": resp_verified.json()["data"]["officeId"],
                "fallbackUnverifiedOfficeId": resp_manual.json()["data"]["officeId"],
                "fallbackUnverifiedManualReview": resp_manual.json()["data"]["manualReviewRequired"],
            },
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
