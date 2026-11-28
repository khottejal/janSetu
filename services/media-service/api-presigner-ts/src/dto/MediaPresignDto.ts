export interface MediaPresignDto {
  mediaType: "IMAGE" | "VIDEO";
  mimeType: string;
  fileSizeBytes: number;
  durationSeconds?: number;
  captureMode: string;
  latitude: number;
  longitude: number;
}

export interface PresignedUploadResDto {
  trackingId: string;
  uploadMethod: "PUT";
  presignedUrl: string;
  expiresInSeconds: number;
  s3ObjectKey: string;
}

export interface MediaStatusDto {
  trackingId: string;
  status: "PENDING_UPLOAD" | "PROCESSING" | "READY" | "FAILED";
  mediaType: "IMAGE" | "VIDEO";
  processedUrl?: string;
  thumbnailUrl?: string;
  keyframeKeys?: string[];
  errorMessage?: string;
}
