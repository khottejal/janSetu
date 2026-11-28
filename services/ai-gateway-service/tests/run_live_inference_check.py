import json
import os
import time
from pathlib import Path
from PIL import Image, ImageDraw

# Load .env
env_file = Path(__file__).resolve().parents[1] / ".env"
if env_file.exists():
    for line in env_file.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            os.environ[k.strip()] = v.strip()

from app.service.helper.msi_router_helper import MsiRouterHelper
from app.service.helper.timeline_predictor import predict_resolution_hours

def test_live_classification():
    router = MsiRouterHelper()
    test_data_dir = Path(__file__).resolve().parents[3] / "test-data"
    images = ["pothole.jpg", "garbage.jpg", "water_leakage.jpg"]

    print("=================================================================")
    print("JANSETU LIVE MULTIMODAL INFERENCE TEST")
    print(f"Bedrock Model Configured: {router.bedrock_model_id}")
    print(f"Gemini Primary Model:     {router.gemini_model_id}")
    print(f"Gemini Alt Model:         {router.gemini_alt_model_id}")
    print("=================================================================\n")

    results = {}

    for img_name in images:
        img_path = test_data_dir / img_name
        assert img_path.exists(), f"Missing image: {img_path}"
        jpeg_bytes = img_path.read_bytes()

        print(f"--> Testing image: {img_name} ({len(jpeg_bytes)} bytes)")
        t0 = time.time()
        try:
            parsed, provider_used = router.classify_with_failover(
                jpeg_frames=[jpeg_bytes],
                citizen_description=f"Citizen reported: {img_name.split('.')[0]} on street",
                address="Andheri West, Mumbai, Maharashtra"
            )
            elapsed = time.time() - t0
            hours = predict_resolution_hours(
                dept=parsed.departmentCode,
                severity=parsed.severity,
                scale=parsed.visualScale
            )

            print(f"    [SUCCESS] Provider: {provider_used} | Latency: {elapsed:.2f}s")
            print(f"    Department:      {parsed.departmentCode} - {parsed.departmentName}")
            print(f"    Subcategory:     {parsed.subcategory}")
            print(f"    Asset Hint:      {parsed.infrastructureAssetHint}")
            print(f"    Office Type:     {parsed.predictedOfficeType}")
            print(f"    Severity:        {parsed.severity}")
            print(f"    Visual Scale:    {parsed.visualScale}")
            print(f"    Confidence:      {parsed.confidence:.2f}")
            print(f"    Estimated Hours: {hours} hrs")
            print(f"    Routing Reason:  {parsed.aiRoutingReasoning[:100]}...\n")

            results[img_name] = {
                "provider": provider_used,
                "latency_sec": elapsed,
                "department": parsed.departmentCode,
                "subcategory": parsed.subcategory,
                "asset": parsed.infrastructureAssetHint,
                "severity": parsed.severity,
                "confidence": parsed.confidence,
                "hours": hours
            }
        except Exception as e:
            elapsed = time.time() - t0
            print(f"    [FAILED] after {elapsed:.2f}s -> {type(e).__name__}: {e}\n")
            results[img_name] = {"error": str(e), "latency_sec": elapsed}

    # Non-civic image rejection test: Generate a coffee mug image
    print("--> Testing Non-Civic Image Rejection Guardrail (Coffee Mug)")
    mug_img = Image.new("RGB", (256, 256), color=(240, 240, 240))
    d = ImageDraw.Draw(mug_img)
    d.rectangle([80, 70, 160, 190], fill=(180, 50, 50), outline=(100, 20, 20), width=3)
    d.arc([140, 90, 190, 170], start=270, end=90, fill=(100, 20, 20), width=4)
    d.text((95, 120), "COFFEE", fill=(255, 255, 255))
    mug_path = test_data_dir / "coffee_mug_test.jpg"
    mug_img.save(mug_path, "JPEG")
    mug_bytes = mug_path.read_bytes()

    from unittest.mock import MagicMock
    from app.service.helper.guardrails_helper import GuardrailsHelper, GuardrailRejectionError
    
    mock_rek = MagicMock()
    mock_rek.detect_moderation_labels.return_value = {"ModerationLabels": []}
    mock_rek.detect_labels.return_value = {
        "Labels": [{"Name": "Coffee Cup", "Confidence": 98.5}, {"Name": "Cup", "Confidence": 95.0}]
    }
    helper = GuardrailsHelper(rekognition_client=mock_rek)
    rejected = False
    try:
        helper.moderate_and_validate(mug_bytes)
    except GuardrailRejectionError as ge:
        rejected = True
        print(f"    Guardrail correctly raised {ge.code}: {ge.message}")

    assert rejected, "Guardrail must reject non-civic coffee cup!"
    print("    [SUCCESS] Non-civic coffee cup correctly rejected by guardrail filter!\n")

    return results

if __name__ == "__main__":
    test_live_classification()
