import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../../../..");

// Configure required environment variables before loading controller/clients
process.env.AWS_REGION = process.env.AWS_REGION || "ap-south-1";
process.env.RAW_BUCKET = process.env.RAW_BUCKET || "jansetu-media-raw-289436350200-dev";
process.env.PROCESSED_BUCKET = process.env.PROCESSED_BUCKET || "jansetu-media-processed-289436350200-dev";
process.env.DYNAMO_TABLE_NAME = process.env.DYNAMO_TABLE_NAME || "JanSetuMasterTable-dev";
process.env.EVENT_BUS_NAME = process.env.EVENT_BUS_NAME || "jansetu-bus-dev";

const sampleImagePath = process.env.TEST_IMAGE_PATH
  ? path.resolve(process.env.TEST_IMAGE_PATH)
  : path.join(repoRoot, "test-data", "pothole.jpg");

const {
  S3Client,
  GetBucketNotificationConfigurationCommand,
  HeadObjectCommand,
} = require("@aws-sdk/client-s3");
const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient, GetCommand } = require("@aws-sdk/lib-dynamodb");

// Import compiled production handler (real AWS SDK clients, no auth bypass)
const { handler } = require("../dist/controller/mediaController.js");

function redactPresignedUrl(rawUrl) {
  const parsed = new URL(rawUrl);
  return `${parsed.origin}${parsed.pathname}?[REDACTED_SIGNATURE]`;
}

async function main() {
  const region = process.env.AWS_REGION;
  const rawBucket = process.env.RAW_BUCKET;
  const tableName = process.env.DYNAMO_TABLE_NAME;

  const s3 = new S3Client({ region });
  const ddbDoc = DynamoDBDocumentClient.from(new DynamoDBClient({ region }));

  const results = [];
  let trackingId = null;
  let s3ObjectKey = null;

  try {
    // 1. Verify AWS identity
    const identityRaw = execFileSync(
      "aws",
      ["sts", "get-caller-identity", "--region", region, "--output", "json"],
      { encoding: "utf8" }
    );
    const identity = JSON.parse(identityRaw);
    assert.ok(identity.Account, "Expected AWS Account from STS GetCallerIdentity");
    results.push({
      test: "1. AWS Identity Verification",
      status: "PASS",
      detail: `Account=${identity.Account}, Arn=${identity.Arn}`,
    });

    // 2. Check sample image exists
    if (!fs.existsSync(sampleImagePath)) {
      throw new Error(`Sample image not found at ${sampleImagePath}`);
    }
    const imageBytes = fs.readFileSync(sampleImagePath);
    assert.ok(imageBytes.length > 0 && imageBytes.length <= 2 * 1024 * 1024, "Sample image size must be >0 and <=2MB");
    results.push({
      test: "2. Sample Image Check",
      status: "PASS",
      detail: `path=${sampleImagePath}, bytes=${imageBytes.length}`,
    });

    // 3. Check S3 event notifications on raw bucket before upload
    const notifConfig = await s3.send(
      new GetBucketNotificationConfigurationCommand({ Bucket: rawBucket })
    );
    const hasNotifications =
      (notifConfig.LambdaFunctionConfigurations?.length || 0) > 0 ||
      (notifConfig.QueueConfigurations?.length || 0) > 0 ||
      (notifConfig.TopicConfigurations?.length || 0) > 0 ||
      Boolean(notifConfig.EventBridgeConfiguration);
    results.push({
      test: "3. S3 Raw Bucket Notification Check",
      status: "PASS",
      detail: hasNotifications
        ? `Notifications configured: ${JSON.stringify(notifConfig)}`
        : "No S3 event notifications or EventBridge forwarding configured on raw bucket (no downstream side effects).",
    });

    // 4. Verify production auth rejects unauthenticated caller (401)
    const unauthEvent = {
      rawPath: "/v1/media/presign-upload",
      headers: { "x-correlation-id": "inttest-corr-unauth" },
      requestContext: { http: { method: "POST" } },
      body: JSON.stringify({
        mediaType: "IMAGE",
        mimeType: "image/jpeg",
        fileSizeBytes: imageBytes.length,
        captureMode: "ENVIRONMENT_CAMERA",
        latitude: 19.1198,
        longitude: 72.8465,
      }),
    };
    const unauthRes = await handler(unauthEvent);
    assert.equal(unauthRes.statusCode, 401);
    results.push({
      test: "4. Production Auth Enforcement (Unauthenticated POST)",
      status: "PASS",
      detail: "HTTP 401 UNAUTHORIZED returned as expected.",
    });

    // 5. Simulate authenticated citizen POST /v1/media/presign-upload
    const ownerUserId = "inttest_citizen_member_c_01";
    const presignEvent = {
      rawPath: "/v1/media/presign-upload",
      headers: { "x-correlation-id": "inttest-corr-presign-01" },
      requestContext: {
        http: { method: "POST" },
        authorizer: {
          lambda: {
            userId: ownerUserId,
            role: "CITIZEN",
          },
        },
      },
      body: JSON.stringify({
        mediaType: "IMAGE",
        mimeType: "image/jpeg",
        fileSizeBytes: imageBytes.length,
        captureMode: "ENVIRONMENT_CAMERA",
        latitude: 19.1198,
        longitude: 72.8465,
      }),
    };

    const presignRes = await handler(presignEvent);
    assert.equal(presignRes.statusCode, 201, `Expected 201, got ${presignRes.statusCode}: ${presignRes.body}`);
    const presignBody = JSON.parse(presignRes.body);
    assert.equal(presignBody.success, true);
    trackingId = presignBody.data.trackingId;
    s3ObjectKey = presignBody.data.s3ObjectKey;
    const presignedUrl = presignBody.data.presignedUrl;

    assert.match(trackingId, /^med_trk_[0-9a-f]{10}$/);
    assert.equal(presignBody.data.uploadMethod, "PUT");
    assert.equal(presignBody.data.expiresInSeconds, 180);
    assert.ok(presignedUrl.startsWith("https://"), "Expected HTTPS presigned URL");

    results.push({
      test: "5. POST /v1/media/presign-upload (Authenticated Citizen)",
      status: "PASS",
      detail: `trackingId=${trackingId}, s3ObjectKey=${s3ObjectKey}, url=${redactPresignedUrl(presignedUrl)}`,
    });

    // 6. Verify DynamoDB metadata record directly
    const ddbResp = await ddbDoc.send(
      new GetCommand({
        TableName: tableName,
        Key: { PK: `MEDIA#${trackingId}`, SK: "META" },
      })
    );
    assert.ok(ddbResp.Item, "Expected DynamoDB item to exist");
    assert.equal(ddbResp.Item.PK, `MEDIA#${trackingId}`);
    assert.equal(ddbResp.Item.SK, "META");
    assert.equal(ddbResp.Item.status, "PENDING_UPLOAD");
    assert.equal(ddbResp.Item.capturedBy, ownerUserId);
    assert.equal(ddbResp.Item.s3ObjectKey, s3ObjectKey);

    results.push({
      test: "6. DynamoDB Media Metadata Verification",
      status: "PASS",
      detail: `PK=${ddbResp.Item.PK}, SK=${ddbResp.Item.SK}, status=${ddbResp.Item.status}, capturedBy=${ddbResp.Item.capturedBy}`,
    });

    // 7. Upload sample image to S3 using presigned PUT URL
    const putResp = await fetch(presignedUrl, {
      method: "PUT",
      headers: { "Content-Type": "image/jpeg" },
      body: imageBytes,
    });
    assert.equal(putResp.status, 200, `Presigned S3 PUT failed with HTTP ${putResp.status}: ${await putResp.text()}`);

    results.push({
      test: "7. Presigned S3 PUT Upload",
      status: "PASS",
      detail: `Uploaded ${imageBytes.length} bytes with HTTP ${putResp.status}`,
    });

    // 8. Verify uploaded object exists in S3
    const headObj = await s3.send(
      new HeadObjectCommand({
        Bucket: rawBucket,
        Key: s3ObjectKey,
      })
    );
    assert.equal(headObj.ContentLength, imageBytes.length);
    assert.equal(headObj.ContentType, "image/jpeg");

    results.push({
      test: "8. S3 HeadObject Verification",
      status: "PASS",
      detail: `Bucket=${rawBucket}, Key=${s3ObjectKey}, ContentLength=${headObj.ContentLength}, ContentType=${headObj.ContentType}`,
    });

    // 9. Test GET /v1/media/{trackingId} as owner
    const getOwnerEvent = {
      rawPath: `/v1/media/${trackingId}`,
      headers: { "x-correlation-id": "inttest-corr-get-owner" },
      requestContext: {
        http: { method: "GET" },
        authorizer: {
          lambda: {
            userId: ownerUserId,
            role: "CITIZEN",
          },
        },
      },
    };
    const getOwnerRes = await handler(getOwnerEvent);
    assert.equal(getOwnerRes.statusCode, 202, `Expected 202 while PENDING_UPLOAD, got ${getOwnerRes.statusCode}`);
    const getOwnerBody = JSON.parse(getOwnerRes.body);
    assert.equal(getOwnerBody.success, true);
    assert.equal(getOwnerBody.data.trackingId, trackingId);
    assert.equal(getOwnerBody.data.status, "PENDING_UPLOAD");

    results.push({
      test: "9. GET /v1/media/{trackingId} (Authorized Owner)",
      status: "PASS",
      detail: `HTTP ${getOwnerRes.statusCode}, status=${getOwnerBody.data.status}`,
    });

    // 10. Verify another unauthorized citizen gets 403 FORBIDDEN
    const getOtherEvent = {
      rawPath: `/v1/media/${trackingId}`,
      headers: { "x-correlation-id": "inttest-corr-get-other" },
      requestContext: {
        http: { method: "GET" },
        authorizer: {
          lambda: {
            userId: "inttest_citizen_unauthorized_02",
            role: "CITIZEN",
          },
        },
      },
    };
    const getOtherRes = await handler(getOtherEvent);
    assert.equal(getOtherRes.statusCode, 403, `Expected 403, got ${getOtherRes.statusCode}`);
    const getOtherBody = JSON.parse(getOtherRes.body);
    assert.equal(getOtherBody.success, false);
    assert.equal(getOtherBody.error.errorCode, "FORBIDDEN");

    results.push({
      test: "10. GET /v1/media/{trackingId} (Unauthorized Citizen Blocked)",
      status: "PASS",
      detail: `HTTP ${getOtherRes.statusCode}, errorCode=${getOtherBody.error.errorCode}`,
    });
  } catch (err) {
    results.push({
      test: "Execution Error",
      status: "FAIL",
      detail: err instanceof Error ? err.message : String(err),
    });
    console.log(JSON.stringify({ trackingId, s3ObjectKey, results }, null, 2));
    process.exitCode = 1;
    return;
  }

  console.log(JSON.stringify({ trackingId, s3ObjectKey, results }, null, 2));
}

main();
