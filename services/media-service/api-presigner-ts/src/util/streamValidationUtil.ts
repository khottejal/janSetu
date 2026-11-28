import { ErrorCodeEnum } from "../contracts/errorCodes";
import { MediaPresignDto } from "../dto/MediaPresignDto";
import { MediaException } from "../exception/MediaException";
import { MEDIA_ERROR_CODES } from "./httpResponseUtil";

const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_VIDEO_BYTES = 25 * 1024 * 1024; // 25 MB
const MAX_VIDEO_SECONDS = 15.0;

const ALLOWED_IMAGE_MIMES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const ALLOWED_VIDEO_MIMES = new Set(["video/mp4", "video/webm"]);

function normalizeBaseMime(mimeType: unknown): string {
  if (typeof mimeType !== "string") {
    return "";
  }
  return mimeType.split(";")[0].trim().toLowerCase();
}

/**
 * Enforces live-camera-only capture, coordinates, MIME type, size, and duration constraints.
 */
export function validateLiveCameraCapture(dto: MediaPresignDto): void {
  if (!dto || typeof dto !== "object") {
    throw new MediaException(MEDIA_ERROR_CODES.VALIDATION_ERROR, "Request body must be a JSON object.", 400);
  }

  if (dto.captureMode !== "ENVIRONMENT_CAMERA") {
    throw new MediaException(
      ErrorCodeEnum.MEDIA_GALLERY_UPLOAD_BLOCKED,
      "Gallery uploads are disabled. Please capture live photo/video using your camera.",
      400
    );
  }

  if (
    typeof dto.latitude !== "number" ||
    typeof dto.longitude !== "number" ||
    !Number.isFinite(dto.latitude) ||
    !Number.isFinite(dto.longitude) ||
    dto.latitude < -90 ||
    dto.latitude > 90 ||
    dto.longitude < -180 ||
    dto.longitude > 180
  ) {
    throw new MediaException(
      MEDIA_ERROR_CODES.VALIDATION_ERROR,
      "Valid latitude and longitude coordinates are required.",
      400
    );
  }

  const baseMime = normalizeBaseMime(dto.mimeType);

  if (dto.mediaType === "IMAGE") {
    if (!ALLOWED_IMAGE_MIMES.has(baseMime)) {
      throw new MediaException(
        MEDIA_ERROR_CODES.VALIDATION_ERROR,
        "Unsupported image mimeType. Allowed: image/jpeg, image/png, image/webp.",
        400
      );
    }
    if (!Number.isFinite(dto.fileSizeBytes) || dto.fileSizeBytes <= 0 || dto.fileSizeBytes > MAX_IMAGE_BYTES) {
      throw new MediaException(
        MEDIA_ERROR_CODES.VALIDATION_ERROR,
        "Captured photo exceeds maximum 2 MB limit.",
        400
      );
    }
    return;
  }

  if (dto.mediaType === "VIDEO") {
    if (!ALLOWED_VIDEO_MIMES.has(baseMime)) {
      throw new MediaException(
        MEDIA_ERROR_CODES.VALIDATION_ERROR,
        "Unsupported video mimeType. Allowed: video/mp4, video/webm.",
        400
      );
    }
    const duration = Number(dto.durationSeconds ?? 0);
    if (!Number.isFinite(duration) || duration <= 0 || duration > MAX_VIDEO_SECONDS) {
      throw new MediaException(
        ErrorCodeEnum.VIDEO_DURATION_EXCEEDED,
        "Video clips must not exceed 15 seconds.",
        400
      );
    }
    if (!Number.isFinite(dto.fileSizeBytes) || dto.fileSizeBytes <= 0 || dto.fileSizeBytes > MAX_VIDEO_BYTES) {
      throw new MediaException(
        MEDIA_ERROR_CODES.VALIDATION_ERROR,
        "Captured video exceeds maximum 25 MB limit.",
        400
      );
    }
    return;
  }

  throw new MediaException(MEDIA_ERROR_CODES.VALIDATION_ERROR, "mediaType must be IMAGE or VIDEO.", 400);
}

/**
 * Maps validated media type and MIME type to a canonical raw S3 file extension.
 */
export function extensionForMime(mediaType: "IMAGE" | "VIDEO", mimeType: string): string {
  const normalized = normalizeBaseMime(mimeType);
  if (mediaType === "IMAGE") {
    if (normalized.includes("png")) return "png";
    if (normalized.includes("jpeg") || normalized.includes("jpg")) return "jpg";
    return "webp";
  }
  return normalized.includes("mp4") ? "mp4" : "webm";
}
