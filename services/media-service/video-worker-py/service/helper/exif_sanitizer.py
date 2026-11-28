import os
from PIL import Image, ImageOps, UnidentifiedImageError

from shared_contracts.error_codes import ErrorCodeEnum

MAX_IMAGE_BYTES = 2 * 1024 * 1024  # 2 MB
ALLOWED_IMAGE_FORMATS = {"JPEG", "PNG", "WEBP"}


class MediaValidationError(ValueError):
    """Raised when actual downloaded media violates size, format, duration, or integrity rules."""

    def __init__(self, error_code: str, message: str) -> None:
        super().__init__(message)
        self.error_code = error_code
        self.message = message


def validate_image_file(input_path: str) -> str:
    """Validates actual image size, container format, and pixel integrity using Pillow."""
    if not os.path.exists(input_path):
        raise MediaValidationError(ErrorCodeEnum.VALIDATION_ERROR.value, "Downloaded image file is missing.")

    size_bytes = os.path.getsize(input_path)
    if size_bytes <= 0 or size_bytes > MAX_IMAGE_BYTES:
        raise MediaValidationError(
            ErrorCodeEnum.VALIDATION_ERROR.value,
            f"Image file size ({size_bytes} bytes) violates 1..{MAX_IMAGE_BYTES} byte limit.",
        )

    try:
        with Image.open(input_path) as img:
            detected_format = (img.format or "").upper()
            if detected_format not in ALLOWED_IMAGE_FORMATS:
                raise MediaValidationError(
                    ErrorCodeEnum.VALIDATION_ERROR.value,
                    f"Unsupported image format '{detected_format}'. Allowed: JPEG, PNG, WEBP.",
                )
            img.verify()

        with Image.open(input_path) as img:
            img.load()
            width, height = img.size
            if width <= 0 or height <= 0:
                raise MediaValidationError(
                    ErrorCodeEnum.VALIDATION_ERROR.value,
                    "Image has invalid zero dimensions.",
                )
            return detected_format
    except MediaValidationError:
        raise
    except (UnidentifiedImageError, OSError, SyntaxError, ValueError) as exc:
        raise MediaValidationError(
            ErrorCodeEnum.VALIDATION_ERROR.value,
            f"Corrupted or unreadable image file: {exc}",
        ) from exc


def strip_exif_and_convert(input_path: str, webp_output_path: str, jpeg_analysis_path: str) -> None:
    """
    Validates image integrity, strips all EXIF/GPS/camera metadata by copying pure RGB pixel bytes,
    and writes optimized WebP (frontend delivery) + clean JPEG (Rekognition & Vision LLMs).
    """
    validate_image_file(input_path)

    with Image.open(input_path) as img:
        oriented = ImageOps.exif_transpose(img).convert("RGB")
        oriented.thumbnail((1600, 1600))

        # Copy pure pixel bytes into brand-new Image object with zero EXIF/info metadata
        clean = Image.frombytes("RGB", oriented.size, oriented.tobytes())

        clean.save(webp_output_path, format="WEBP", quality=82, method=4)
        clean.save(jpeg_analysis_path, format="JPEG", quality=88)
