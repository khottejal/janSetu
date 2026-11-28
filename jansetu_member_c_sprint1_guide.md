# JanSetu — Member C Detailed Sprint 1 Implementation Guide & Complete Codebase

> **Owner:** **Member C** — *Media Ingestion (`media-service`) & AI Department/Office Predictor (`ai-gateway-service`)*  
> **Git Branch:** `member-c/sprint1-media-ai`  
> **Owned Folders:** `services/media-service/` and `services/ai-gateway-service/`  
> **Locked Stack Policy:** Strictly follow [GEMINI.md](file:///d:/Aws%20Hackthon/GEMINI.md).  
> **Prerequisite Ready on Disk:** Step Zero AWS resources (`JanSetuMasterTable`, S3 raw/processed buckets, `jansetu-bus`) and synced contracts (`src/contracts/` + `shared_contracts/`).

---

## 0. Before You Write Code (10-Minute Setup Checklist)

1. **Pull latest `main` and create your Sprint 1 branch:**
   ```powershell
   cd "d:\Aws Hackthon\jansetu"
   git checkout -b member-c/sprint1-media-ai
   ```
2. **Sync frozen TypeScript & Python contracts:**
   ```powershell
   cd "d:\Aws Hackthon\jansetu\shared"
   .\sync_contracts.ps1
   ```
3. **Important Integration & AWS Gotchas Already Solved For You:**
   * **Presigned GET URLs:** `GET /v1/media/{trackingId}` automatically generates a 1-hour S3 `GetObject` presigned URL for `processedUrl` and `thumbnailUrl` so browser previews work even with S3 Block Public Access enabled.
   * **Amazon Rekognition Format Rule:** Rekognition rejects `.webp` files (`InvalidImageFormatException`). Therefore:
     * `video-worker-py` saves EXIF-stripped `.webp` for fast frontend display **AND** writes clean `.jpg` analysis frames (`keyframes/{trackingId}/kf_1.jpg`).
     * `ai-gateway-service` also safely converts any image bytes to `JPEG` via Pillow before calling Rekognition, Bedrock Haiku, and Gemini Flash.
   * **Bedrock `4.0s` Circuit Breaker:** Configure `botocore.config.Config(read_timeout=4.0, connect_timeout=2.0, retries={"max_attempts": 1})` so throttling or slow Bedrock responses fail over cleanly to `google-genai` (`gemini-2.0-flash`) instead of stalling Lambda.
   * **SAM Ownership:** Push your code to Git and let **Member B** build/deploy `infra/template.yaml`.

---

# PART 1: Service 2a — `services/media-service/api-presigner-ts` (Node.js 20 TS)

## 1.1 Exact Folder Structure

```text
services/media-service/api-presigner-ts/
├── package.json
├── tsconfig.json
└── src/
    ├── contracts/                         # Already synced from shared/contracts/
    ├── util/
    │   └── streamValidationUtil.ts
    ├── exception/
    │   └── MediaException.ts
    ├── entity/
    │   └── MediaMetaEntity.ts
    ├── dto/
    │   └── MediaPresignDto.ts
    ├── pojo/
    │   ├── req/MediaPresignReq.ts
    │   └── res/
    │       ├── MediaPresignRes.ts
    │       └── MediaStatusRes.ts
    ├── repository/
    │   ├── interfaces/IMediaTrackingRepo.ts
    │   └── impl/DynamoMediaRepoImpl.ts
    ├── service/
    │   ├── interfaces/IMediaPresignService.ts
    │   └── impl/S3MediaPresignServiceImpl.ts
    └── controller/
        └── mediaController.ts
```

---

## 1.2 Complete Code Files (`services/media-service/api-presigner-ts/`)

### `services/media-service/api-presigner-ts/package.json`
```json
{
  "name": "media-presigner-service",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "build": "tsc"
  },
  "dependencies": {
    "@aws-sdk/client-dynamodb": "^3.600.0",
    "@aws-sdk/client-s3": "^3.600.0",
    "@aws-sdk/lib-dynamodb": "^3.600.0",
    "@aws-sdk/s3-request-presigner": "^3.600.0",
    "aws-xray-sdk-core": "^3.6.0"
  },
  "devDependencies": {
    "@types/aws-lambda": "^8.10.140",
    "@types/node": "^20.14.0",
    "typescript": "^5.4.5"
  }
}
```

### `services/media-service/api-presigner-ts/tsconfig.json`
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "CommonJS",
    "moduleResolution": "Node",
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

### `services/media-service/api-presigner-ts/src/exception/MediaException.ts`
```typescript
export class MediaException extends Error {
  constructor(
    public readonly errorCode: string,
    message: string,
    public readonly statusCode: number = 400
  ) {
    super(message);
    this.name = "MediaException";
  }
}
```

### `services/media-service/api-presigner-ts/src/util/streamValidationUtil.ts`
```typescript
import { ErrorCodeEnum } from "../contracts/errorCodes";
import { MediaException } from "../exception/MediaException";
import { MediaPresignDto } from "../dto/MediaPresignDto";

const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_VIDEO_BYTES = 25 * 1024 * 1024; // 25 MB
const MAX_VIDEO_SECONDS = 15.0;

export function validateLiveCameraCapture(dto: MediaPresignDto): void {
  if (dto.captureMode !== "ENVIRONMENT_CAMERA") {
    throw new MediaException(
      ErrorCodeEnum.MEDIA_GALLERY_UPLOAD_BLOCKED,
      "Gallery uploads are disabled. Please capture live photo/video using your camera.",
      400
    );
  }

  if (dto.mediaType === "IMAGE") {
    if (dto.fileSizeBytes <= 0 || dto.fileSizeBytes > MAX_IMAGE_BYTES) {
      throw new MediaException(
        ErrorCodeEnum.VALIDATION_ERROR,
        "Captured photo exceeds maximum 2 MB limit.",
        400
      );
    }
    return;
  }

  if (dto.mediaType === "VIDEO") {
    const duration = Number(dto.durationSeconds ?? 0);
    if (duration <= 0 || duration > MAX_VIDEO_SECONDS) {
      throw new MediaException(
        ErrorCodeEnum.VIDEO_DURATION_EXCEEDED,
        "Video clips must not exceed 15 seconds.",
        400
      );
    }
    if (dto.fileSizeBytes <= 0 || dto.fileSizeBytes > MAX_VIDEO_BYTES) {
      throw new MediaException(
        ErrorCodeEnum.VALIDATION_ERROR,
        "Captured video exceeds maximum 25 MB limit.",
        400
      );
    }
    return;
  }

  throw new MediaException(
    ErrorCodeEnum.VALIDATION_ERROR,
    "mediaType must be IMAGE or VIDEO.",
    400
  );
}

export function extensionForMime(mediaType: "IMAGE" | "VIDEO", mimeType: string): string {
  if (mediaType === "IMAGE") {
    if (mimeType.includes("png")) return "png";
    if (mimeType.includes("jpeg") || mimeType.includes("jpg")) return "jpg";
    return "webp";
  }
  return mimeType.includes("mp4") ? "mp4" : "webm";
}
```

### `services/media-service/api-presigner-ts/src/entity/MediaMetaEntity.ts`
```typescript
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
```

### `services/media-service/api-presigner-ts/src/dto/MediaPresignDto.ts`
```typescript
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
```

### `services/media-service/api-presigner-ts/src/pojo/req/MediaPresignReq.ts`
```typescript
import { MediaPresignDto } from "../../dto/MediaPresignDto";
export type MediaPresignReq = MediaPresignDto;
```

### `services/media-service/api-presigner-ts/src/pojo/res/MediaPresignRes.ts`
```typescript
import { PresignedUploadResDto } from "../../dto/MediaPresignDto";
export type MediaPresignRes = PresignedUploadResDto;
```

### `services/media-service/api-presigner-ts/src/pojo/res/MediaStatusRes.ts`
```typescript
import { MediaStatusDto } from "../../dto/MediaPresignDto";
export type MediaStatusRes = MediaStatusDto;
```

### `services/media-service/api-presigner-ts/src/repository/interfaces/IMediaTrackingRepo.ts`
```typescript
import { MediaMetaEntity } from "../../entity/MediaMetaEntity";

export interface IMediaTrackingRepo {
  createPendingMedia(entity: MediaMetaEntity): Promise<void>;
  findByTrackingId(trackingId: string): Promise<MediaMetaEntity | null>;
}
```

### `services/media-service/api-presigner-ts/src/repository/impl/DynamoMediaRepoImpl.ts`
```typescript
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import * as AWSXRay from "aws-xray-sdk-core";
import { DynamoKeys } from "../../contracts/dynamoKeys";
import { MediaMetaEntity } from "../../entity/MediaMetaEntity";
import { IMediaTrackingRepo } from "../interfaces/IMediaTrackingRepo";

export class DynamoMediaRepoImpl implements IMediaTrackingRepo {
  private readonly docClient: DynamoDBDocumentClient;
  private readonly tableName: string;

  constructor() {
    const raw = process.env.AWS_XRAY_DAEMON_ADDRESS
      ? AWSXRay.captureAWSv3Client(new DynamoDBClient({}))
      : new DynamoDBClient({});
    this.docClient = DynamoDBDocumentClient.from(raw);
    this.tableName = process.env.DYNAMO_TABLE_NAME || "JanSetuMasterTable-dev";
  }

  async createPendingMedia(entity: MediaMetaEntity): Promise<void> {
    await this.docClient.send(
      new PutCommand({
        TableName: this.tableName,
        Item: entity,
      })
    );
  }

  async findByTrackingId(trackingId: string): Promise<MediaMetaEntity | null> {
    const resp = await this.docClient.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { PK: DynamoKeys.mediaPk(trackingId), SK: DynamoKeys.mediaMetaSk() },
      })
    );
    return (resp.Item as MediaMetaEntity) || null;
  }
}
```

### `services/media-service/api-presigner-ts/src/service/interfaces/IMediaPresignService.ts`
```typescript
import { MediaPresignDto, MediaStatusDto, PresignedUploadResDto } from "../../dto/MediaPresignDto";

export interface IMediaPresignService {
  generateUploadUrl(req: MediaPresignDto, userId: string): Promise<PresignedUploadResDto>;
  getMediaStatus(trackingId: string): Promise<MediaStatusDto>;
}
```

### `services/media-service/api-presigner-ts/src/service/impl/S3MediaPresignServiceImpl.ts`
```typescript
import * as crypto from "node:crypto";
import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { DynamoKeys } from "../../contracts/dynamoKeys";
import { ErrorCodeEnum } from "../../contracts/errorCodes";
import { MediaPresignDto, MediaStatusDto, PresignedUploadResDto } from "../../dto/MediaPresignDto";
import { MediaException } from "../../exception/MediaException";
import { IMediaTrackingRepo } from "../../repository/interfaces/IMediaTrackingRepo";
import { extensionForMime, validateLiveCameraCapture } from "../../util/streamValidationUtil";
import { IMediaPresignService } from "../interfaces/IMediaPresignService";

export class S3MediaPresignServiceImpl implements IMediaPresignService {
  private readonly s3 = new S3Client({});
  private readonly rawBucket = process.env.RAW_BUCKET || "";
  private readonly processedBucket = process.env.PROCESSED_BUCKET || "";

  constructor(private readonly mediaRepo: IMediaTrackingRepo) {}

  async generateUploadUrl(req: MediaPresignDto, userId: string): Promise<PresignedUploadResDto> {
    validateLiveCameraCapture(req);

    const trackingId = `med_trk_${crypto.randomBytes(5).toString("hex")}`;
    const ext = extensionForMime(req.mediaType, req.mimeType);
    const s3ObjectKey = `raw/${req.mediaType}/2026/${trackingId}.${ext}`;
    const nowEpoch = Math.floor(Date.now() / 1000);

    await this.mediaRepo.createPendingMedia({
      PK: DynamoKeys.mediaPk(trackingId),
      SK: DynamoKeys.mediaMetaSk(),
      trackingId,
      status: "PENDING_UPLOAD",
      mediaType: req.mediaType,
      mimeType: req.mimeType,
      s3ObjectKey,
      latitude: req.latitude,
      longitude: req.longitude,
      capturedBy: userId,
      createdAt: new Date().toISOString(),
      expiresAt: nowEpoch + 7 * 86400,
    });

    const presignedUrl = await getSignedUrl(
      this.s3,
      new PutObjectCommand({
        Bucket: this.rawBucket,
        Key: s3ObjectKey,
        ContentType: req.mimeType,
      }),
      { expiresIn: 180 }
    );

    return {
      trackingId,
      uploadMethod: "PUT",
      presignedUrl,
      expiresInSeconds: 180,
      s3ObjectKey,
    };
  }

  async getMediaStatus(trackingId: string): Promise<MediaStatusDto> {
    const record = await this.mediaRepo.findByTrackingId(trackingId);
    if (!record) {
      throw new MediaException(ErrorCodeEnum.ISSUE_NOT_FOUND, "Media tracking ID not found.", 404);
    }

    if (record.status !== "READY") {
      return {
        trackingId: record.trackingId,
        status: record.status,
        mediaType: record.mediaType,
        ...(record.errorMessage ? { errorMessage: record.errorMessage } : {}),
      };
    }

    const [processedUrl, thumbnailUrl] = await Promise.all([
      record.processedKey
        ? getSignedUrl(
            this.s3,
            new GetObjectCommand({ Bucket: this.processedBucket, Key: record.processedKey }),
            { expiresIn: 3600 }
          )
        : Promise.resolve(undefined),
      record.thumbnailKey
        ? getSignedUrl(
            this.s3,
            new GetObjectCommand({ Bucket: this.processedBucket, Key: record.thumbnailKey }),
            { expiresIn: 3600 }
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
```

### `services/media-service/api-presigner-ts/src/controller/mediaController.ts`
```typescript
import { APIGatewayProxyEventV2WithLambdaAuthorizer, APIGatewayProxyResultV2 } from "aws-lambda";
import { errEnvelope, lambdaJsonResponse, okEnvelope } from "../contracts/envelope";
import { ErrorCodeEnum } from "../contracts/errorCodes";
import { getCorrelationId, logStructured } from "../contracts/logger";
import { UserClaimsDto } from "../contracts/types";
import { MediaException } from "../exception/MediaException";
import { MediaPresignReq } from "../pojo/req/MediaPresignReq";
import { DynamoMediaRepoImpl } from "../repository/impl/DynamoMediaRepoImpl";
import { S3MediaPresignServiceImpl } from "../service/impl/S3MediaPresignServiceImpl";
import { IMediaPresignService } from "../service/interfaces/IMediaPresignService";

const mediaService: IMediaPresignService = new S3MediaPresignServiceImpl(new DynamoMediaRepoImpl());

type AuthEvent = APIGatewayProxyEventV2WithLambdaAuthorizer<UserClaimsDto>;

export const handler = async (event: AuthEvent): Promise<APIGatewayProxyResultV2> => {
  const startedAt = Date.now();
  const correlationId = getCorrelationId(event.headers);
  const path = event.rawPath || "";
  const method = event.requestContext?.http?.method || "GET";
  const userId = event.requestContext?.authorizer?.lambda?.userId || "anon_demo";

  try {
    if (method === "POST" && path === "/v1/media/presign-upload") {
      const req = JSON.parse(event.body || "{}") as MediaPresignReq;
      const data = await mediaService.generateUploadUrl(req, userId);
      logStructured({ correlationId, service: "media-presigner", route: path, status: 201, latencyMs: Date.now() - startedAt });
      return lambdaJsonResponse(okEnvelope(data, "Presigned upload URL generated.", path, correlationId, 201));
    }

    const statusMatch = path.match(/^\/v1\/media\/([^/]+)$/);
    if (method === "GET" && statusMatch) {
      const trackingId = decodeURIComponent(statusMatch[1]);
      const data = await mediaService.getMediaStatus(trackingId);
      const httpCode = data.status === "READY" || data.status === "FAILED" ? 200 : 202;
      const msg =
        data.status === "READY"
          ? "Media ready for AI analysis."
          : data.status === "FAILED"
          ? "Media processing failed."
          : "Processing media keyframes, retrying automatically...";

      logStructured({ correlationId, service: "media-presigner", route: path, status: httpCode, latencyMs: Date.now() - startedAt });
      return lambdaJsonResponse(okEnvelope(data, msg, path, correlationId, httpCode));
    }

    return lambdaJsonResponse(
      errEnvelope(ErrorCodeEnum.VALIDATION_ERROR, "Route not found.", path, path, correlationId, 404)
    );
  } catch (err) {
    if (err instanceof MediaException) {
      return lambdaJsonResponse(
        errEnvelope(err.errorCode, err.message, err.message, path, correlationId, err.statusCode)
      );
    }
    const details = err instanceof Error ? err.message : "Unknown media presigner error";
    return lambdaJsonResponse(
      errEnvelope(ErrorCodeEnum.INTERNAL_ERROR, "Media service error.", details, path, correlationId, 500)
    );
  }
};
```

---

# PART 2: Service 2b — `services/media-service/video-worker-py` (Python 3.11 + FFmpeg)

## 2.1 Exact Folder Structure

```text
services/media-service/video-worker-py/
├── requirements.txt
├── handler.py                             # S3 ObjectCreated Lambda entrypoint
├── shared_contracts/                      # Already synced via sync_contracts.ps1
├── service/
│   ├── interfaces/video_processor_interface.py
│   ├── helper/exif_sanitizer.py
│   └── impl/ffmpeg_video_processor.py
└── repository/
    ├── interfaces/media_storage_interface.py
    └── impl/s3_dynamo_media_repo.py
```

---

## 2.2 Complete Code Files (`services/media-service/video-worker-py/`)

### `services/media-service/video-worker-py/requirements.txt`
```text
boto3>=1.34.0
Pillow>=10.3.0
aws-xray-sdk>=2.13.0
```

### `services/media-service/video-worker-py/repository/interfaces/media_storage_interface.py`
```python
from abc import ABC, abstractmethod
from typing import List


class IMediaStorageRepo(ABC):
    @abstractmethod
    def download_raw(self, raw_bucket: str, raw_key: str, dest_path: str) -> None: ...

    @abstractmethod
    def upload_processed(self, local_path: str, dest_key: str, content_type: str) -> str: ...

    @abstractmethod
    def mark_processing(self, tracking_id: str) -> None: ...

    @abstractmethod
    def mark_ready(
        self,
        tracking_id: str,
        processed_key: str,
        thumbnail_key: str,
        keyframe_keys: List[str],
    ) -> None: ...

    @abstractmethod
    def mark_failed(self, tracking_id: str, error_message: str) -> None: ...

    @abstractmethod
    def publish_media_ready(self, tracking_id: str, media_type: str, keyframe_keys: List[str]) -> None: ...
```

### `services/media-service/video-worker-py/repository/impl/s3_dynamo_media_repo.py`
```python
import json
import os
from typing import List
import boto3
from shared_contracts.dynamo_keys import DynamoKeys


class S3DynamoMediaRepo:
    def __init__(self) -> None:
        self.s3 = boto3.client("s3")
        self.eb = boto3.client("events")
        self.ddb = boto3.resource("dynamodb")
        self.table = self.ddb.Table(os.getenv("DYNAMO_TABLE_NAME", "JanSetuMasterTable-dev"))
        self.processed_bucket = os.environ["PROCESSED_BUCKET"]
        self.event_bus_name = os.getenv("EVENT_BUS_NAME", "jansetu-bus-dev")

    def download_raw(self, raw_bucket: str, raw_key: str, dest_path: str) -> None:
        self.s3.download_file(raw_bucket, raw_key, dest_path)

    def upload_processed(self, local_path: str, dest_key: str, content_type: str) -> str:
        self.s3.upload_file(
            local_path,
            self.processed_bucket,
            dest_key,
            ExtraArgs={"ContentType": content_type},
        )
        return dest_key

    def mark_processing(self, tracking_id: str) -> None:
        self.table.update_item(
            Key={"PK": DynamoKeys.media_pk(tracking_id), "SK": DynamoKeys.media_meta_sk()},
            UpdateExpression="SET #st = :st",
            ExpressionAttributeNames={"#st": "status"},
            ExpressionAttributeValues={":st": "PROCESSING"},
        )

    def mark_ready(
        self,
        tracking_id: str,
        processed_key: str,
        thumbnail_key: str,
        keyframe_keys: List[str],
    ) -> None:
        self.table.update_item(
            Key={"PK": DynamoKeys.media_pk(tracking_id), "SK": DynamoKeys.media_meta_sk()},
            UpdateExpression=(
                "SET #st = :st, processedKey = :pk, thumbnailKey = :tk, keyframeKeys = :kf"
            ),
            ExpressionAttributeNames={"#st": "status"},
            ExpressionAttributeValues={
                ":st": "READY",
                ":pk": processed_key,
                ":tk": thumbnail_key,
                ":kf": keyframe_keys,
            },
        )

    def mark_failed(self, tracking_id: str, error_message: str) -> None:
        self.table.update_item(
            Key={"PK": DynamoKeys.media_pk(tracking_id), "SK": DynamoKeys.media_meta_sk()},
            UpdateExpression="SET #st = :st, errorMessage = :err",
            ExpressionAttributeNames={"#st": "status"},
            ExpressionAttributeValues={":st": "FAILED", ":err": error_message[:500]},
        )

    def publish_media_ready(
        self, tracking_id: str, media_type: str, keyframe_keys: List[str]
    ) -> None:
        self.eb.put_events(
            Entries=[
                {
                    "EventBusName": self.event_bus_name,
                    "Source": "jansetu.media",
                    "DetailType": "media.ready",
                    "Detail": json.dumps(
                        {
                            "trackingId": tracking_id,
                            "mediaType": media_type,
                            "keyframeKeys": keyframe_keys,
                        }
                    ),
                }
            ]
        )
```

### `services/media-service/video-worker-py/service/helper/exif_sanitizer.py`
```python
from PIL import Image, ImageOps


def strip_exif_and_convert(input_path: str, webp_output_path: str, jpeg_analysis_path: str) -> None:
    """
    Opens image pixel matrix cleanly (stripping GPS, camera serial, and EXIF PII),
    writes optimized WebP for frontend delivery + clean JPEG for Amazon Rekognition & Vision LLMs.
    """
    with Image.open(input_path) as img:
        oriented = ImageOps.exif_transpose(img).convert("RGB")
        oriented.thumbnail((1600, 1600))

        # Copy pure pixel bytes into brand-new Image object with zero EXIF dictionary
        clean = Image.new("RGB", oriented.size)
        clean.putdata(list(oriented.getdata()))

        clean.save(webp_output_path, format="WEBP", quality=82, method=4)
        clean.save(jpeg_analysis_path, format="JPEG", quality=88)
```

### `services/media-service/video-worker-py/service/interfaces/video_processor_interface.py`
```python
from abc import ABC, abstractmethod
from typing import Dict, Any, List


class IVideoProcessor(ABC):
    @abstractmethod
    def process_raw_object(self, raw_bucket: str, raw_s3_key: str) -> Dict[str, Any]: ...

    @abstractmethod
    def extract_keyframes(self, local_mp4_path: str, output_dir: str, max_frames: int = 5) -> List[str]: ...
```

### `services/media-service/video-worker-py/service/impl/ffmpeg_video_processor.py`
```python
import glob
import os
import shutil
import subprocess
from typing import Any, Dict, List
from repository.impl.s3_dynamo_media_repo import S3DynamoMediaRepo
from service.helper.exif_sanitizer import strip_exif_and_convert
from service.interfaces.video_processor_interface import IVideoProcessor


def _find_ffmpeg() -> str:
    if os.path.exists("/opt/bin/ffmpeg"):
        return "/opt/bin/ffmpeg"
    if os.path.exists("/opt/ffmpeg/ffmpeg"):
        return "/opt/ffmpeg/ffmpeg"
    binary = shutil.which("ffmpeg")
    if not binary:
        raise RuntimeError("FFmpeg binary not found in /opt/bin/ffmpeg or PATH.")
    return binary


class FFmpegVideoProcessor(IVideoProcessor):
    def __init__(self, repo: S3DynamoMediaRepo) -> None:
        self.repo = repo

    def _parse_key(self, raw_s3_key: str) -> tuple[str, str]:
        # Key format: raw/{IMAGE|VIDEO}/2026/{trackingId}.{ext}
        parts = raw_s3_key.split("/")
        media_type = parts[1].upper() if len(parts) >= 2 else "IMAGE"
        filename = parts[-1]
        tracking_id = os.path.splitext(filename)[0]
        return media_type, tracking_id

    def extract_keyframes(self, local_mp4_path: str, output_dir: str, max_frames: int = 5) -> List[str]:
        ffmpeg_bin = _find_ffmpeg()
        pattern = os.path.join(output_dir, "kf_%d.jpg")
        subprocess.run(
            [
                ffmpeg_bin,
                "-y",
                "-i",
                local_mp4_path,
                "-vf",
                "fps=1",
                "-frames:v",
                str(max_frames),
                pattern,
            ],
            check=True,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
        )
        return sorted(glob.glob(os.path.join(output_dir, "kf_*.jpg")))

    def process_raw_object(self, raw_bucket: str, raw_s3_key: str) -> Dict[str, Any]:
        media_type, tracking_id = self._parse_key(raw_s3_key)
        work_dir = f"/tmp/{tracking_id}"
        os.makedirs(work_dir, exist_ok=True)
        self.repo.mark_processing(tracking_id)

        try:
            local_raw = os.path.join(work_dir, os.path.basename(raw_s3_key))
            self.repo.download_raw(raw_bucket, raw_s3_key, local_raw)

            if media_type == "IMAGE":
                webp_local = os.path.join(work_dir, f"{tracking_id}.webp")
                jpg_local = os.path.join(work_dir, "kf_1.jpg")
                strip_exif_and_convert(local_raw, webp_local, jpg_local)

                processed_key = self.repo.upload_processed(
                    webp_local, f"images/{tracking_id}.webp", "image/webp"
                )
                kf_key = self.repo.upload_processed(
                    jpg_local, f"keyframes/{tracking_id}/kf_1.jpg", "image/jpeg"
                )
                keyframe_keys = [kf_key]
                thumbnail_key = processed_key

            else:
                ffmpeg_bin = _find_ffmpeg()
                mp4_local = os.path.join(work_dir, f"{tracking_id}.mp4")
                thumb_local = os.path.join(work_dir, f"{tracking_id}.webp")

                # Scale 720p, strip device metadata (-map_metadata -1)
                subprocess.run(
                    [
                        ffmpeg_bin,
                        "-y",
                        "-i",
                        local_raw,
                        "-vf",
                        "scale=-2:720",
                        "-c:v",
                        "libx264",
                        "-preset",
                        "fast",
                        "-crf",
                        "28",
                        "-c:a",
                        "aac",
                        "-map_metadata",
                        "-1",
                        mp4_local,
                    ],
                    check=True,
                    stdout=subprocess.PIPE,
                    stderr=subprocess.PIPE,
                )

                # Extract thumbnail at 1s (fallback 0s if clip < 1s)
                thumb_res = subprocess.run(
                    [ffmpeg_bin, "-y", "-ss", "00:00:01", "-i", mp4_local, "-vframes", "1", thumb_local],
                    stdout=subprocess.PIPE,
                    stderr=subprocess.PIPE,
                )
                if thumb_res.returncode != 0 or not os.path.exists(thumb_local):
                    subprocess.run(
                        [ffmpeg_bin, "-y", "-ss", "00:00:00", "-i", mp4_local, "-vframes", "1", thumb_local],
                        check=True,
                        stdout=subprocess.PIPE,
                        stderr=subprocess.PIPE,
                    )

                kf_files = self.extract_keyframes(mp4_local, work_dir, max_frames=5)
                processed_key = self.repo.upload_processed(
                    mp4_local, f"video/{tracking_id}.mp4", "video/mp4"
                )
                thumbnail_key = self.repo.upload_processed(
                    thumb_local, f"thumbs/{tracking_id}.webp", "image/webp"
                )

                keyframe_keys = []
                for idx, kf_path in enumerate(kf_files, start=1):
                    key = self.repo.upload_processed(
                        kf_path, f"keyframes/{tracking_id}/kf_{idx}.jpg", "image/jpeg"
                    )
                    keyframe_keys.append(key)

            self.repo.mark_ready(tracking_id, processed_key, thumbnail_key, keyframe_keys)
            self.repo.publish_media_ready(tracking_id, media_type, keyframe_keys)
            return {
                "trackingId": tracking_id,
                "status": "READY",
                "processedKey": processed_key,
                "thumbnailKey": thumbnail_key,
                "keyframeKeys": keyframe_keys,
            }
        except Exception as exc:
            self.repo.mark_failed(tracking_id, str(exc))
            raise
        finally:
            shutil.rmtree(work_dir, ignore_errors=True)
```

### `services/media-service/video-worker-py/handler.py`
```python
import time
import urllib.parse
from repository.impl.s3_dynamo_media_repo import S3DynamoMediaRepo
from service.impl.ffmpeg_video_processor import FFmpegVideoProcessor
from shared_contracts.logger import get_correlation_id, log_structured

_processor = FFmpegVideoProcessor(S3DynamoMediaRepo())


def handler(event, context):
    started = int(time.time() * 1000)
    correlation_id = get_correlation_id()
    processed = []

    for record in event.get("Records", []):
        bucket = record["s3"]["bucket"]["name"]
        key = urllib.parse.unquote_plus(record["s3"]["object"]["key"])
        result = _processor.process_raw_object(bucket, key)
        processed.append(result)
        log_structured(
            correlation_id=correlation_id,
            service="media-video-worker",
            route=f"s3://{bucket}/{key}",
            status=200,
            latency_ms=int(time.time() * 1000) - started,
            extra={"trackingId": result["trackingId"]},
        )

    return {"processed": processed}
```

---

# PART 3: Service 3 — `services/ai-gateway-service` (Python 3.11 + FastAPI + Mangum)

## 3.1 Exact Folder Structure

```text
services/ai-gateway-service/
├── requirements.txt
└── app/
    ├── __init__.py
    ├── main.py                            # FastAPI + Mangum lambda_handler
    ├── shared_contracts/                  # Synced from shared/contracts_py/
    ├── dto/
    │   └── ai_perception_dto.py
    ├── pojo/
    │   ├── req/ai_analyze_req.py
    │   └── res/ai_analyze_res.py
    ├── repository/
    │   ├── interfaces/semantic_cache_interface.py
    │   └── impl/dynamo_semantic_cache_repo.py
    ├── service/
    │   ├── interfaces/ai_gateway_interface.py
    │   ├── helper/
    │   │   ├── guardrails_helper.py
    │   │   ├── timeline_predictor.py
    │   │   └── msi_router_helper.py
    │   └── impl/ai_gateway_impl.py
    └── controller/
        └── ai_controller.py
```

---

## 3.2 Complete Code Files (`services/ai-gateway-service/`)

### `services/ai-gateway-service/requirements.txt`
```text
fastapi>=0.111.0
mangum>=0.17.0
pydantic>=2.7.0
boto3>=1.34.0
google-genai>=1.0.0
Pillow>=10.3.0
aws-xray-sdk>=2.13.0
uvicorn>=0.30.0
```

### `services/ai-gateway-service/app/dto/ai_perception_dto.py`
```python
from typing import List, Literal, Optional
from pydantic import BaseModel, Field

DeptCode = Literal["RD", "WS", "DS", "EL", "SW", "EN"]
SeverityType = Literal["CRITICAL", "HIGH", "MEDIUM", "LOW"]
ScaleType = Literal["SMALL", "MEDIUM", "LARGE_INFRA"]


class AiAnalyzeRequestDto(BaseModel):
    mediaTrackingId: str
    mediaType: Literal["IMAGE", "VIDEO"] = "IMAGE"
    s3Bucket: str
    keyframeKeys: List[str]
    citizenDescription: Optional[str] = None
    reverseGeocodedAddress: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None


class LlmClassificationSchema(BaseModel):
    departmentCode: DeptCode
    departmentName: str
    subcategory: str
    infrastructureAssetHint: str = Field(
        description=(
            "One of: MUNICIPAL_STREET, NATIONAL_HIGHWAY, STATE_HIGHWAY, RURAL_VILLAGE_ROAD, "
            "DISCOM_HT_GRID, MUNICIPAL_STREETLIGHT, MUNICIPAL_WATER_MAIN, RURAL_WATER_SCHEME, "
            "SEWER_MANHOLE, SOLID_WASTE_DUMP, PUBLIC_ENCROACHMENT"
        )
    )
    predictedOfficeType: str
    aiRoutingReasoning: str
    severity: SeverityType
    visualScale: ScaleType
    confidence: float = Field(ge=0.0, le=1.0)


class AiPerceptionResultDto(LlmClassificationSchema):
    aiEstimatedHours: int
    providerUsed: Literal["BEDROCK_HAIKU", "GEMINI_FLASH", "CACHE"]
    cacheHit: bool
    detectedLabels: List[str] = []


class FallbackOfficeReqDto(BaseModel):
    latitude: float
    longitude: float
    reverseGeocodedAddress: Optional[str] = None
    departmentCode: DeptCode
    departmentName: Optional[str] = None
    infrastructureAssetHint: str = "MUNICIPAL_STREET"
    predictedOfficeType: str = "Municipal Ward Office"


class FallbackOfficeDto(BaseModel):
    territoryMatched: bool = False
    resolutionSource: Literal["AI_GEO_FALLBACK"] = "AI_GEO_FALLBACK"
    hierarchyType: Literal["URBAN", "RURAL"]
    stateCode: str
    districtCode: str
    districtName: str
    officeId: str
    officeCode: str
    officeName: str
    departmentCode: DeptCode
    departmentName: str
```

### `services/ai-gateway-service/app/pojo/req/ai_analyze_req.py`
```python
from app.dto.ai_perception_dto import AiAnalyzeRequestDto, FallbackOfficeReqDto

AiAnalyzeReq = AiAnalyzeRequestDto
AiFallbackOfficeReq = FallbackOfficeReqDto
```

### `services/ai-gateway-service/app/pojo/res/ai_analyze_res.py`
```python
from app.dto.ai_perception_dto import AiPerceptionResultDto, FallbackOfficeDto

AiAnalyzeRes = AiPerceptionResultDto
AiFallbackOfficeRes = FallbackOfficeDto
```

### `services/ai-gateway-service/app/repository/interfaces/semantic_cache_interface.py`
```python
from abc import ABC, abstractmethod
from typing import Any, Dict, Optional


class ISemanticCacheRepo(ABC):
    @abstractmethod
    def lookup_by_phash(self, phash: str) -> Optional[Dict[str, Any]]: ...

    @abstractmethod
    def put_cache_entry(
        self, phash: str, entry: Dict[str, Any], ttl_seconds: int = 86400
    ) -> None: ...
```

### `services/ai-gateway-service/app/repository/impl/dynamo_semantic_cache_repo.py`
```python
from decimal import Decimal
import io
import os
import time
from typing import Any, Dict, Optional
import boto3
from PIL import Image
from shared_contracts.dynamo_keys import DynamoKeys


def compute_average_phash(image_bytes: bytes) -> str:
    """Computes a 64-bit average perceptual hash (hex) using Pillow."""
    with Image.open(io.BytesIO(image_bytes)) as img:
        small = img.convert("L").resize((8, 8), Image.Resampling.LANCZOS)
        pixels = list(small.getdata())
        avg = sum(pixels) / len(pixels)
        bits = "".join("1" if p >= avg else "0" for p in pixels)
        return f"{int(bits, 2):016x}"


def _float_to_decimal(obj: Any) -> Any:
    if isinstance(obj, float):
        return Decimal(str(round(obj, 4)))
    if isinstance(obj, dict):
        return {k: _float_to_decimal(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [_float_to_decimal(v) for v in obj]
    return obj


def _decimal_to_float(obj: Any) -> Any:
    if isinstance(obj, Decimal):
        return float(obj)
    if isinstance(obj, dict):
        return {k: _decimal_to_float(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [_decimal_to_float(v) for v in obj]
    return obj


class DynamoSemanticCacheRepo:
    def __init__(self) -> None:
        self.ddb = boto3.resource("dynamodb")
        self.table = self.ddb.Table(os.getenv("DYNAMO_TABLE_NAME", "JanSetuMasterTable-dev"))

    def lookup_by_phash(self, phash: str) -> Optional[Dict[str, Any]]:
        resp = self.table.get_item(
            Key={"PK": DynamoKeys.phash_cache_pk(phash), "SK": DynamoKeys.phash_cache_sk()}
        )
        item = resp.get("Item")
        if not item:
            return None
        if int(item.get("expiresAt", 0)) < int(time.time()):
            return None
        return _decimal_to_float(item.get("cachedResult"))

    def put_cache_entry(
        self, phash: str, entry: Dict[str, Any], ttl_seconds: int = 86400
    ) -> None:
        self.table.put_item(
            Item={
                "PK": DynamoKeys.phash_cache_pk(phash),
                "SK": DynamoKeys.phash_cache_sk(),
                "cachedResult": _float_to_decimal(entry),
                "expiresAt": int(time.time()) + ttl_seconds,
            }
        )
```

### `services/ai-gateway-service/app/service/helper/guardrails_helper.py`
```python
import io
from typing import List
import boto3
from PIL import Image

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
    with Image.open(io.BytesIO(raw_bytes)) as img:
        buf = io.BytesIO()
        img.convert("RGB").save(buf, format="JPEG", quality=88)
        return buf.getvalue()


class GuardrailsHelper:
    def __init__(self) -> None:
        self.rekognition = boto3.client("rekognition")

    def moderate_and_validate(self, jpeg_bytes: bytes) -> List[str]:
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
```

### `services/ai-gateway-service/app/service/helper/timeline_predictor.py`
```python
from app.dto.ai_perception_dto import DeptCode, ScaleType, SeverityType

BASELINE_HOURS = {
    "DS": {"CRITICAL": 4, "HIGH": 8, "MEDIUM": 18, "LOW": 36},
    "EL": {"CRITICAL": 2, "HIGH": 12, "MEDIUM": 24, "LOW": 48},
    "SW": {"CRITICAL": 6, "HIGH": 12, "MEDIUM": 12, "LOW": 24},
    "WS": {"CRITICAL": 6, "HIGH": 24, "MEDIUM": 36, "LOW": 48},
    "RD": {"CRITICAL": 12, "HIGH": 48, "MEDIUM": 72, "LOW": 96},
    "EN": {"CRITICAL": 12, "HIGH": 48, "MEDIUM": 72, "LOW": 120},
}

SCALE_MULT = {
    "SMALL": 0.75,
    "MEDIUM": 1.0,
    "LARGE_INFRA": 6.0,
}


def predict_resolution_hours(
    dept: DeptCode, severity: SeverityType, scale: ScaleType
) -> int:
    base = BASELINE_HOURS.get(dept, {}).get(severity, 48)
    hours = round(base * SCALE_MULT.get(scale, 1.0))
    return max(2, min(480, hours))
```

### `services/ai-gateway-service/app/service/helper/msi_router_helper.py`
```python
import json
import os
from typing import List, Tuple
import boto3
from botocore.config import Config
from google import genai
from google.genai import types
from pydantic import BaseModel
from app.dto.ai_perception_dto import FallbackOfficeDto, FallbackOfficeReqDto, LlmClassificationSchema

CLASSIFICATION_PROMPT = """You are JanSetu's Civic Infrastructure Triage AI in India.
Analyze the citizen camera frame(s) and optional context carefully.

Department Codes (pick exactly one):
- RD: Roads, potholes, road cave-ins, highways, culverts, bridges
- WS: Water supply leaks, burst pipelines, handpumps, contaminated water
- DS: Open manholes, blocked stormwater drains, sewer overflow
- EL: Broken streetlights, sparking transformers, fallen electric poles/wires
- SW: Garbage dumps, uncollected waste bins, dead animals
- EN: Illegal footpath/road encroachments, unsafe construction debris

Asset Hints (pick closest):
MUNICIPAL_STREET, NATIONAL_HIGHWAY, STATE_HIGHWAY, RURAL_VILLAGE_ROAD,
DISCOM_HT_GRID, MUNICIPAL_STREETLIGHT, MUNICIPAL_WATER_MAIN, RURAL_WATER_SCHEME,
SEWER_MANHOLE, SOLID_WASTE_DUMP, PUBLIC_ENCROACHMENT

Scale rules:
- SMALL: minor patch, single streetlight bulb, small bin
- MEDIUM: standard pothole, overflowing bin, pipe joint leak
- LARGE_INFRA: major road collapse/cave-in, culvert/bridge damage, high-tension feeder breakdown

Respond strictly matching the JSON schema without markdown fences."""


FALLBACK_OFFICE_PROMPT = """You are JanSetu's Administrative Geography Resolver for India.
Coordinates fell outside bundled pilot GeoJSON wards/blocks. Given the GPS coordinates, optional address, and department details, infer the most accurate real-world local Indian Municipal/Rural Responsible Office.
CRITICAL: officeId MUST NEVER start with 'OFFICE#' (use compact codes like 'NGP_Z1' or 'DEL_NDMC')."""


class _FallbackLlmSchema(BaseModel):
    hierarchyType: str
    stateCode: str
    districtCode: str
    districtName: str
    officeId: str
    officeCode: str
    officeName: str
    departmentName: str


class MsiRouterHelper:
    def __init__(self) -> None:
        timeout_sec = float(os.getenv("FALLBACK_TIMEOUT_SEC", "4.0"))
        self.bedrock_model_id = os.getenv(
            "BEDROCK_MODEL_ID", "anthropic.claude-3-haiku-20240307-v1:0"
        )
        self.bedrock = boto3.client(
            "bedrock-runtime",
            config=Config(
                read_timeout=timeout_sec,
                connect_timeout=2.0,
                retries={"max_attempts": 1},
            ),
        )
        self.gemini_api_key = os.getenv("GEMINI_API_KEY", "")
        self.gemini_client = genai.Client(api_key=self.gemini_api_key) if self.gemini_api_key else None

    def classify_with_failover(
        self,
        jpeg_frames: List[bytes],
        citizen_description: str = "",
        address: str = "",
    ) -> Tuple[LlmClassificationSchema, str]:
        context_text = (
            f"{CLASSIFICATION_PROMPT}\n"
            f"Citizen description: {citizen_description or 'None provided'}\n"
            f"Address hint: {address or 'Unknown'}\n"
            f"Return pure JSON with keys: departmentCode, departmentName, subcategory, "
            f"infrastructureAssetHint, predictedOfficeType, aiRoutingReasoning, severity, visualScale, confidence."
        )

        # 1. Primary: Amazon Bedrock Claude 3 Haiku
        try:
            content_blocks = [{"text": context_text}]
            for frame_bytes in jpeg_frames[:5]:
                content_blocks.append(
                    {"image": {"format": "jpeg", "source": {"bytes": frame_bytes}}}
                )

            resp = self.bedrock.converse(
                modelId=self.bedrock_model_id,
                messages=[{"role": "user", "content": content_blocks}],
                inferenceConfig={"maxTokens": 450, "temperature": 0.1},
            )
            raw_text = resp["output"]["message"]["content"][0]["text"].strip()
            fence = "\x60\x60\x60"
            raw_text = raw_text.removeprefix(f"{fence}json").removeprefix(fence).removesuffix(fence).strip()
            parsed = LlmClassificationSchema.model_validate_json(raw_text)
            return parsed, "BEDROCK_HAIKU"
        except Exception as bedrock_err:
            print(f"[AI Circuit Breaker] Bedrock failed/timed out ({bedrock_err}); failing over to Gemini 2.0 Flash")

        # 2. Circuit Breaker Failover: Google Gemini 2.0 Flash
        if not self.gemini_client:
            raise RuntimeError("AI_PROVIDER_UNAVAILABLE: Bedrock failed and GEMINI_API_KEY is unset.")

        gemini_contents: list = [
            f"{CLASSIFICATION_PROMPT}\nCitizen description: {citizen_description or 'None'}\nAddress: {address or 'Unknown'}"
        ]
        for frame_bytes in jpeg_frames[:5]:
            gemini_contents.append(types.Part.from_bytes(data=frame_bytes, mime_type="image/jpeg"))

        gem_resp = self.gemini_client.models.generate_content(
            model="gemini-2.0-flash",
            contents=gemini_contents,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_json_schema=LlmClassificationSchema.model_json_schema(),
                temperature=0.1,
            ),
        )
        parsed = LlmClassificationSchema.model_validate_json(gem_resp.text)
        return parsed, "GEMINI_FLASH"

    def infer_fallback_office(self, dto: FallbackOfficeReqDto) -> FallbackOfficeDto:
        prompt = (
            f"{FALLBACK_OFFICE_PROMPT}\n"
            f"GPS: ({dto.latitude}, {dto.longitude})\n"
            f"Reverse Address: {dto.reverseGeocodedAddress or 'Unknown'}\n"
            f"Department: {dto.departmentCode} ({dto.departmentName or ''})\n"
            f"Asset Hint: {dto.infrastructureAssetHint}\n"
            f"Predicted Office Type: {dto.predictedOfficeType}\n"
            f"Return JSON with keys: hierarchyType (URBAN|RURAL), stateCode, districtCode, districtName, "
            f"officeId, officeCode, officeName, departmentName."
        )

        # Use Bedrock Haiku first, failover to Gemini Flash
        data_dict = None
        try:
            resp = self.bedrock.converse(
                modelId=self.bedrock_model_id,
                messages=[{"role": "user", "content": [{"text": prompt}]}],
                inferenceConfig={"maxTokens": 300, "temperature": 0.1},
            )
            txt = resp["output"]["message"]["content"][0]["text"].strip()
            fence = "\x60\x60\x60"
            txt = txt.removeprefix(f"{fence}json").removeprefix(fence).removesuffix(fence).strip()
            data_dict = json.loads(txt)
        except Exception:
            if self.gemini_client:
                gem_resp = self.gemini_client.models.generate_content(
                    model="gemini-2.0-flash",
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        response_mime_type="application/json",
                        response_json_schema=_FallbackLlmSchema.model_json_schema(),
                        temperature=0.1,
                    ),
                )
                data_dict = json.loads(gem_resp.text)

        if not data_dict:
            return FallbackOfficeDto(
                hierarchyType="URBAN",
                stateCode="MH",
                districtCode="GEN",
                districtName="District Administration",
                officeId="GEN_WARD1",
                officeCode="W1",
                officeName=f"{dto.predictedOfficeType} — {dto.reverseGeocodedAddress or 'Local Jurisdiction'}",
                departmentCode=dto.departmentCode,
                departmentName=dto.departmentName or f"{dto.departmentCode} Department",
            )

        hierarchy = "RURAL" if str(data_dict.get("hierarchyType", "")).upper() == "RURAL" else "URBAN"
        clean_office_id = str(data_dict.get("officeId", "GEN_W1")).replace("OFFICE#", "")
        return FallbackOfficeDto(
            hierarchyType=hierarchy,
            stateCode=str(data_dict.get("stateCode", "IN"))[:4].upper(),
            districtCode=str(data_dict.get("districtCode", "GEN"))[:4].upper(),
            districtName=str(data_dict.get("districtName", "Local District")),
            officeId=clean_office_id,
            officeCode=str(data_dict.get("officeCode", "LOC"))[:6].upper(),
            officeName=str(data_dict.get("officeName", dto.predictedOfficeType)),
            departmentCode=dto.departmentCode,
            departmentName=str(data_dict.get("departmentName", dto.departmentName or dto.departmentCode)),
        )
```

### `services/ai-gateway-service/app/service/interfaces/ai_gateway_interface.py`
```python
from abc import ABC, abstractmethod
from app.dto.ai_perception_dto import (
    AiAnalyzeRequestDto,
    AiPerceptionResultDto,
    FallbackOfficeDto,
    FallbackOfficeReqDto,
)


class IAiGatewayService(ABC):
    @abstractmethod
    def analyze_civic_media(self, dto: AiAnalyzeRequestDto) -> AiPerceptionResultDto: ...

    @abstractmethod
    def predict_fallback_office(self, dto: FallbackOfficeReqDto) -> FallbackOfficeDto: ...
```

### `services/ai-gateway-service/app/service/impl/ai_gateway_impl.py`
```python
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
from app.service.helper.guardrails_helper import GuardrailsHelper, ensure_jpeg_bytes
from app.service.helper.msi_router_helper import MsiRouterHelper
from app.service.helper.timeline_predictor import predict_resolution_hours
from app.service.interfaces.ai_gateway_interface import IAiGatewayService


class AiGatewayServiceImpl(IAiGatewayService):
    def __init__(self) -> None:
        self.s3 = boto3.client("s3")
        self.guardrails = GuardrailsHelper()
        self.cache_repo = DynamoSemanticCacheRepo()
        self.router = MsiRouterHelper()

    def _download_jpeg_frames(self, bucket: str, keys: List[str]) -> List[bytes]:
        frames: List[bytes] = []
        for k in keys[:5]:
            obj = self.s3.get_object(Bucket=bucket, Key=k)
            raw = obj["Body"].read()
            frames.append(ensure_jpeg_bytes(raw))
        return frames

    def analyze_civic_media(self, dto: AiAnalyzeRequestDto) -> AiPerceptionResultDto:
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

        # Stage 3: Bedrock Claude 3 Haiku -> Gemini 2.0 Flash failover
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
```

### `services/ai-gateway-service/app/controller/ai_controller.py`
```python
import time
from fastapi import APIRouter, Request
from app.pojo.req.ai_analyze_req import AiAnalyzeReq, AiFallbackOfficeReq
from app.service.helper.guardrails_helper import GuardrailRejectionError
from app.service.impl.ai_gateway_impl import AiGatewayServiceImpl
from app.service.interfaces.ai_gateway_interface import IAiGatewayService
from shared_contracts.envelope import fastapi_error_response, ok_envelope
from shared_contracts.error_codes import ErrorCodeEnum
from shared_contracts.logger import get_correlation_id, log_structured

router = APIRouter(prefix="/internal/v1/ai", tags=["ai-gateway"])
_ai_service: IAiGatewayService = AiGatewayServiceImpl()


@router.post("/analyze")
def analyze_media(req: AiAnalyzeReq, request: Request):
    started = int(time.time() * 1000)
    correlation_id = get_correlation_id(dict(request.headers))
    path = str(request.url.path)

    try:
        result = _ai_service.analyze_civic_media(req)
        log_structured(
            correlation_id=correlation_id,
            service="ai-gateway-service",
            route=path,
            status=200,
            latency_ms=int(time.time() * 1000) - started,
            extra={"provider": result.providerUsed, "dept": result.departmentCode},
        )
        return ok_envelope(
            result.model_dump(),
            "AI civic analysis completed.",
            path,
            correlation_id,
            200,
        )
    except GuardrailRejectionError as g_err:
        return fastapi_error_response(
            g_err.code, g_err.message, g_err.message, path, correlation_id, 400
        )
    except Exception as exc:
        err_msg = str(exc)
        status = 503 if ErrorCodeEnum.AI_PROVIDER_UNAVAILABLE.value in err_msg else 500
        code = (
            ErrorCodeEnum.AI_PROVIDER_UNAVAILABLE.value
            if status == 503
            else ErrorCodeEnum.INTERNAL_ERROR.value
        )
        return fastapi_error_response(code, "AI perception failed.", err_msg, path, correlation_id, status)


@router.post("/fallback-office")
def fallback_office(req: AiFallbackOfficeReq, request: Request):
    started = int(time.time() * 1000)
    correlation_id = get_correlation_id(dict(request.headers))
    path = str(request.url.path)

    result = _ai_service.predict_fallback_office(req)
    log_structured(
        correlation_id=correlation_id,
        service="ai-gateway-service",
        route=path,
        status=200,
        latency_ms=int(time.time() * 1000) - started,
    )
    return ok_envelope(
        result.model_dump(),
        "AI geographic fallback office inferred.",
        path,
        correlation_id,
        200,
    )
```

### `services/ai-gateway-service/app/main.py`
```python
from fastapi import FastAPI
from mangum import Mangum
from app.controller.ai_controller import router as ai_router

app = FastAPI(title="JanSetu AI Perception Gateway", version="1.0.0")
app.include_router(ai_router)


@app.get("/health")
def health():
    return {"status": "ok", "service": "ai-gateway-service"}


lambda_handler = Mangum(app, lifespan="off")
```

---

# PART 4: Member C Local Testing & Integration Checklist

## 4.1 Environment Variables for Local Testing
```powershell
$env:AWS_REGION = "ap-south-1"
$env:DYNAMO_TABLE_NAME = "JanSetuMasterTable-dev"
$env:RAW_BUCKET = "jansetu-media-raw-<AWS_ACCOUNT_ID>-dev"
$env:PROCESSED_BUCKET = "jansetu-media-processed-<AWS_ACCOUNT_ID>-dev"
$env:EVENT_BUS_NAME = "jansetu-bus-dev"
$env:BEDROCK_MODEL_ID = "anthropic.claude-3-haiku-20240307-v1:0"
$env:GEMINI_API_KEY = "<PASTE_GOOGLE_AI_STUDIO_KEY>"
$env:FALLBACK_TIMEOUT_SEC = "4.0"
```

## 4.2 Build Node Presigner & Start Local AI FastAPI Server
```powershell
# 1. Compile media presigner TS -> dist/
cd "d:\Aws Hackthon\jansetu\services\media-service\api-presigner-ts"
npm install
npm run build

# 2. Install Python dependencies & run ai-gateway-service locally on port 8001
cd "d:\Aws Hackthon\jansetu\services\ai-gateway-service"
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8001
```

## 4.3 Live `curl` Verification Against `ai-gateway-service`
1. **Upload 1 pothole JPEG + 1 coffee mug JPEG** into `PROCESSED_BUCKET` at `test/pothole.jpg` and `test/mug.jpg` using AWS Console or `aws s3 cp`.
2. **Test Pothole Classification + Cache Hit:**
   ```powershell
   curl.exe -s -X POST http://127.0.0.1:8001/internal/v1/ai/analyze `
     -H "Content-Type: application/json" `
     -d '{\"mediaTrackingId\":\"med_test_1\",\"mediaType\":\"IMAGE\",\"s3Bucket\":\"jansetu-media-processed-<ACCOUNT>-dev\",\"keyframeKeys\":[\"test/pothole.jpg\"],\"latitude\":19.1198,\"longitude\":72.8465}'
   ```
   * Run it **twice**: 1st call returns `providerUsed: "BEDROCK_HAIKU"` (or `"GEMINI_FLASH"`), `cacheHit: false`, `departmentCode: "RD"`, `aiEstimatedHours: 48`; 2nd identical call returns **`cacheHit: true`** in `< 50ms`!
3. **Test Guardrail Rejection (`NON_CIVIC_IMAGE_REJECTED`):**
   ```powershell
   curl.exe -s -X POST http://127.0.0.1:8001/internal/v1/ai/analyze `
     -H "Content-Type: application/json" `
     -d '{\"mediaTrackingId\":\"med_test_2\",\"mediaType\":\"IMAGE\",\"s3Bucket\":\"jansetu-media-processed-<ACCOUNT>-dev\",\"keyframeKeys\":[\"test/mug.jpg\"]}'
   ```
   * Expected: HTTP `400` with `error.errorCode: "NON_CIVIC_IMAGE_REJECTED"`.
4. **Test AI Geographic Fallback (`fallback-office`):**
   ```powershell
   curl.exe -s -X POST http://127.0.0.1:8001/internal/v1/ai/fallback-office `
     -H "Content-Type: application/json" `
     -d '{\"latitude\":21.1458,\"longitude\":79.0882,\"reverseGeocodedAddress\":\"Sitabuldi Main Road, Nagpur\",\"departmentCode\":\"RD\",\"infrastructureAssetHint\":\"MUNICIPAL_STREET\",\"predictedOfficeType\":\"Municipal Ward Office\"}'
   ```
   * Expected: HTTP `200` with `resolutionSource: "AI_GEO_FALLBACK"` and inferred local Nagpur Municipal office without any `OFFICE#` prefix in `officeId`.
5. **Commit & Push to `member-c/sprint1-media-ai`** and ping **Member B** to run `sam build --use-container && sam deploy`!
