import * as crypto from "node:crypto";
import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { DynamoKeys } from "../../contracts/dynamoKeys";
import { ErrorCodeEnum } from "../../contracts/errorCodes";
import { MediaPresignDto, MediaStatusDto, PresignedUploadResDto } from "../../dto/MediaPresignDto";
import { MediaException } from "../../exception/MediaException";
import { IMediaTrackingRepo } from "../../repository/interfaces/IMediaTrackingRepo";
import { MEDIA_ERROR_CODES } from "../../util/httpResponseUtil";
import { extensionForMime, validateLiveCameraCapture } from "../../util/streamValidationUtil";
import { IMediaPresignService, MediaRequester } from "../interfaces/IMediaPresignService";

const PRIVILEGED_MEDIA_ROLES = new Set(["ADMIN", "DEPT_HEAD", "OFFICE_HEAD", "FIELD_JE"]);
const UPLOAD_URL_TTL_SECONDS = 180;
const PREVIEW_URL_TTL_SECONDS = 3600;
const MEDIA_TTL_DAYS = 7;

export type S3UrlSigner = typeof getSignedUrl;

export interface S3PresignConfig {
  rawBucket?: string;
  processedBucket?: string;
}

/**
 * Generates short-lived S3 presigned upload/preview URLs and manages DynamoDB media status records.
 */
export class S3MediaPresignServiceImpl implements IMediaPresignService {
  private readonly rawBucket: string;
  private readonly processedBucket: string;

  constructor(
    private readonly mediaRepo: IMediaTrackingRepo,
    private readonly s3: S3Client = new S3Client({ region: process.env.AWS_REGION || "ap-south-1" }),
    private readonly signUrl: S3UrlSigner = getSignedUrl,
    config?: S3PresignConfig
  ) {
    this.rawBucket = config?.rawBucket ?? process.env.RAW_BUCKET ?? "";
    this.processedBucket = config?.processedBucket ?? process.env.PROCESSED_BUCKET ?? "";
  }

  async generateUploadUrl(req: MediaPresignDto, userId: string): Promise<PresignedUploadResDto> {
    if (!userId || !userId.trim()) {
      throw new MediaException(MEDIA_ERROR_CODES.UNAUTHORIZED, "Authentication required.", 401);
    }

    validateLiveCameraCapture(req);

    if (!this.rawBucket) {
      throw new MediaException(
        MEDIA_ERROR_CODES.INTERNAL_ERROR,
        "RAW_BUCKET environment variable is not configured.",
        500
      );
    }

    const trackingId = `med_trk_${crypto.randomBytes(5).toString("hex")}`;
    const ext = extensionForMime(req.mediaType, req.mimeType);
    const year = new Date().getUTCFullYear();
    const s3ObjectKey = `raw/${req.mediaType}/${year}/${trackingId}.${ext}`;
    const nowEpoch = Math.floor(Date.now() / 1000);
    const contentType = req.mimeType.trim();

    await this.mediaRepo.createPendingMedia({
      PK: DynamoKeys.mediaPk(trackingId),
      SK: "META",
      trackingId,
      status: "PENDING_UPLOAD",
      mediaType: req.mediaType,
      mimeType: contentType,
      s3ObjectKey,
      latitude: req.latitude,
      longitude: req.longitude,
      capturedBy: userId,
      createdAt: new Date().toISOString(),
      expiresAt: nowEpoch + MEDIA_TTL_DAYS * 86400,
    });

    const presignedUrl = await this.signUrl(
      this.s3,
      new PutObjectCommand({
        Bucket: this.rawBucket,
        Key: s3ObjectKey,
        ContentType: contentType,
      }),
      { expiresIn: UPLOAD_URL_TTL_SECONDS }
    );

    return {
      trackingId,
      uploadMethod: "PUT",
      presignedUrl,
      expiresInSeconds: UPLOAD_URL_TTL_SECONDS,
      s3ObjectKey,
    };
  }

  async getMediaStatus(trackingId: string, requester: MediaRequester): Promise<MediaStatusDto> {
    if (!requester.userId || !requester.userId.trim()) {
      throw new MediaException(MEDIA_ERROR_CODES.UNAUTHORIZED, "Authentication required.", 401);
    }

    const cleanId = trackingId.trim();
    if (!cleanId) {
      throw new MediaException(MEDIA_ERROR_CODES.VALIDATION_ERROR, "trackingId is required.", 400);
    }

    const record = await this.mediaRepo.findByTrackingId(cleanId);
    if (!record) {
      throw new MediaException(ErrorCodeEnum.ISSUE_NOT_FOUND, "Media tracking ID not found.", 404);
    }

    const isOwner = record.capturedBy === requester.userId;
    const isPrivilegedRole = PRIVILEGED_MEDIA_ROLES.has((requester.role || "").toUpperCase());
    if (!isOwner && !isPrivilegedRole) {
      throw new MediaException(
        MEDIA_ERROR_CODES.FORBIDDEN,
        "You are not authorized to access this media record.",
        403
      );
    }

    if (record.status !== "READY") {
      return {
        trackingId: record.trackingId,
        status: record.status,
        mediaType: record.mediaType,
        ...(record.errorMessage ? { errorMessage: record.errorMessage } : {}),
      };
    }

    if ((record.processedKey || record.thumbnailKey) && !this.processedBucket) {
      throw new MediaException(
        MEDIA_ERROR_CODES.INTERNAL_ERROR,
        "PROCESSED_BUCKET environment variable is not configured.",
        500
      );
    }

    const [processedUrl, thumbnailUrl] = await Promise.all([
      record.processedKey
        ? this.signUrl(
            this.s3,
            new GetObjectCommand({ Bucket: this.processedBucket, Key: record.processedKey }),
            { expiresIn: PREVIEW_URL_TTL_SECONDS }
          )
        : Promise.resolve(undefined),
      record.thumbnailKey
        ? this.signUrl(
            this.s3,
            new GetObjectCommand({ Bucket: this.processedBucket, Key: record.thumbnailKey }),
            { expiresIn: PREVIEW_URL_TTL_SECONDS }
          )
        : Promise.resolve(undefined),
    ]);

    return {
      trackingId: record.trackingId,
      status: "READY",
      mediaType: record.mediaType,
      processedUrl,
      thumbnailUrl,
      keyframeKeys: record.keyframeKeys || [],
    };
  }
}
