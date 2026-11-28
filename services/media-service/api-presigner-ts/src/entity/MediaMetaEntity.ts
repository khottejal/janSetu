export interface MediaMetaEntity {
  PK: string; // MEDIA#<trackingId>
  SK: "META";
  trackingId: string;
  status: "PENDING_UPLOAD" | "PROCESSING" | "READY" | "FAILED";
  mediaType: "IMAGE" | "VIDEO";
  mimeType: string;
  s3ObjectKey: string;
  processedKey?: string;
  thumbnailKey?: string;
  keyframeKeys?: string[];
  errorMessage?: string;
  latitude: number;
  longitude: number;
  capturedBy: string;
  createdAt: string;
  expiresAt: number; // TTL
}
