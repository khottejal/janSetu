import axios from "axios";
import { apiClient } from "../config/apiClient";
import type {
  ApiResponseEnvelope,
  MediaStatusResponse,
  MediaType,
  PresignUploadResponse,
} from "../types/api";
import { demoMediaPresign, demoMediaStatus, isBackendConfigured } from "./demoStore";

export async function uploadCameraMediaToS3(params: {
  blob: Blob;
  mediaType: MediaType;
  mimeType: string;
  durationSeconds?: number;
  latitude: number;
  longitude: number;
  previewUrl?: string;
  onProgress?: (pct: number) => void;
  onStageChange?: (stage: "PRESIGNING" | "UPLOADING" | "PROCESSING") => void;
}): Promise<MediaStatusResponse> {
  if (!isBackendConfigured()) {
    params.onStageChange?.("PRESIGNING");
    const presign = await demoMediaPresign({
      mediaType: params.mediaType,
      fileSizeBytes: params.blob.size,
      durationSeconds: params.durationSeconds ?? 0,
      captureMode: "ENVIRONMENT_CAMERA",
    });
    params.onStageChange?.("UPLOADING");
    for (const pct of [25, 55, 82, 100]) {
      params.onProgress?.(pct);
      await new Promise((r) => setTimeout(r, 120));
    }
    params.onStageChange?.("PROCESSING");
    await new Promise((r) => setTimeout(r, 450));
    return demoMediaStatus(
      presign.trackingId,
      params.mediaType,
      params.previewUrl || URL.createObjectURL(params.blob)
    );
  }

  // 1. Request 180s Presigned URL
  params.onStageChange?.("PRESIGNING");
  const presignRes = await apiClient.post<ApiResponseEnvelope<PresignUploadResponse>>(
    "/v1/media/presign-upload",
    {
      mediaType: params.mediaType,
      mimeType: params.mimeType,
      fileSizeBytes: params.blob.size,
      durationSeconds: params.durationSeconds ?? 0,
      captureMode: "ENVIRONMENT_CAMERA",
      latitude: params.latitude,
      longitude: params.longitude,
    }
  );

  const { trackingId, presignedUrl } = presignRes.data.data;

  // 2. Direct PUT to S3 (raw axios — NO Authorization header!)
  params.onStageChange?.("UPLOADING");
  await axios.put(presignedUrl, params.blob, {
    headers: { "Content-Type": params.mimeType },
    onUploadProgress: (e) => {
      if (e.total && params.onProgress) {
        params.onProgress(Math.round((e.loaded * 100) / e.total));
      }
    },
  });

  // 3. Poll GET /v1/media/{trackingId} every 500ms until async EXIF strip / FFmpeg finishes
  params.onStageChange?.("PROCESSING");
  for (let attempt = 0; attempt < 24; attempt++) {
    const statusRes = await apiClient.get<ApiResponseEnvelope<MediaStatusResponse>>(
      `/v1/media/${trackingId}`
    );
    if (statusRes.data?.data?.status === "READY") {
      return statusRes.data.data;
    }
    if (statusRes.data?.data?.status === "FAILED") {
      throw new Error("MEDIA_PROCESSING_FAILED");
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("MEDIA_PROCESSING_TIMEOUT");
}
