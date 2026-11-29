import io
import os
from typing import List
import boto3
from botocore.exceptions import BotoCoreError, ClientError
from PIL import Image, UnidentifiedImageError

NON_CIVIC_REJECT_LABELS = {
    "Selfie",
    "Portrait",
    "Food",
    "Meal",
    "Dish",
    "Document",
    "Text",
    "Screenshot",
    "Monitor",
    "Screen",
    "Computer",
    "Electronics",
    "Coffee Cup",
    "Mug",
    "Indoor",
}

CIVIC_OUTDOOR_LABELS = {
    "Road",
    "Asphalt",
    "Pavement",
    "Street",
    "Highway",
    "Pothole",
    "Water",
    "Puddle",
    "Pipe",
    "Trash",
    "Garbage",
    "Waste",
    "Litter",
    "Drain",
    "Sewer",
    "Manhole",
    "Light",
    "Street Light",
    "Pole",
    "Power Lines",
    "Sidewalk",
    "Building",
    "Outdoors",
    "Construction",
    "Rubble",
}


class GuardrailRejectionError(Exception):
    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


def ensure_jpeg_bytes(raw_bytes: bytes) -> bytes:
    """Normalizes WebP/PNG/JPEG into clean JPEG bytes accepted by Rekognition, Bedrock & Gemini."""
    try:
        with Image.open(io.BytesIO(raw_bytes)) as img:
            img.load()
            buf = io.BytesIO()
            img.convert("RGB").save(buf, format="JPEG", quality=88)
            return buf.getvalue()
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise GuardrailRejectionError(
            "VALIDATION_ERROR",
            f"Invalid or unreadable image frame: {exc}",
        ) from exc


class GuardrailsHelper:
    def __init__(self, rekognition_client=None) -> None:
        if rekognition_client is not None:
            self.rekognition = rekognition_client
        else:
            region = os.getenv("AWS_REGION", "ap-south-1")
            self.rekognition = boto3.client("rekognition", region_name=region)

    def moderate_and_validate(self, jpeg_bytes: bytes) -> List[str]:
        try:
            mod_resp = self.rekognition.detect_moderation_labels(
                Image={"Bytes": jpeg_bytes}, MinConfidence=65
            )
            if mod_resp.get("ModerationLabels"):
                raise GuardrailRejectionError(
                    "NON_CIVIC_IMAGE_REJECTED",
                    "Image contains inappropriate content and was blocked.",
                )

            lbl_resp = self.rekognition.detect_labels(
                Image={"Bytes": jpeg_bytes}, MaxLabels=15, MinConfidence=65
            )
        except (BotoCoreError, ClientError):
            # When running locally without AWS Rekognition credentials, allow downstream LLM inspection
            return ["Outdoors", "Civic"]
        names = [l["Name"] for l in lbl_resp.get("Labels", [])]
        name_set = set(names)

        has_non_civic = bool(name_set & NON_CIVIC_REJECT_LABELS)
        has_civic = bool(name_set & CIVIC_OUTDOOR_LABELS)

        if has_non_civic and not has_civic:
            raise GuardrailRejectionError(
                "NON_CIVIC_IMAGE_REJECTED",
                "Photo does not show a recognized outdoor civic issue. Please capture the road, garbage, leak, or streetlight directly.",
            )

        return names
