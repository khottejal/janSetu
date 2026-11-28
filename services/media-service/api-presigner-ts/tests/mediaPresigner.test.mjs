import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

const { validateLiveCameraCapture, extensionForMime } = require("../dist/util/streamValidationUtil.js");
const { MediaException } = require("../dist/exception/MediaException.js");
const { DynamoMediaRepoImpl } = require("../dist/repository/impl/DynamoMediaRepoImpl.js");
const { S3MediaPresignServiceImpl } = require("../dist/service/impl/S3MediaPresignServiceImpl.js");
const { createHandler } = require("../dist/controller/mediaController.js");

function makeValidImageReq(overrides = {}) {
  return {
    mediaType: "IMAGE",
    mimeType: "image/jpeg",
    fileSizeBytes: 512 * 1024,
    captureMode: "ENVIRONMENT_CAMERA",
    latitude: 19.1198,
    longitude: 72.8465,
    ...overrides,
  };
}

function makeValidVideoReq(overrides = {}) {
  return {
    mediaType: "VIDEO",
    mimeType: "video/webm;codecs=vp8",
    fileSizeBytes: 10 * 1024 * 1024,
    durationSeconds: 12,
    captureMode: "ENVIRONMENT_CAMERA",
    latitude: 19.1198,
    longitude: 72.8465,
    ...overrides,
  };
}

test("validation: blocks gallery uploads", () => {
  assert.throws(
    () => validateLiveCameraCapture(makeValidImageReq({ captureMode: "GALLERY" })),
    (err) => err instanceof MediaException && err.errorCode === "MEDIA_GALLERY_UPLOAD_BLOCKED" && err.statusCode === 400
  );
});

test("validation: enforces image size <= 2 MB and allowed mimes", () => {
  validateLiveCameraCapture(makeValidImageReq());

  assert.throws(
    () => validateLiveCameraCapture(makeValidImageReq({ fileSizeBytes: 2 * 1024 * 1024 + 1 })),
    (err) => err instanceof MediaException && err.errorCode === "VALIDATION_ERROR"
  );

  assert.throws(
    () => validateLiveCameraCapture(makeValidImageReq({ mimeType: "application/pdf" })),
    (err) => err instanceof MediaException && err.errorCode === "VALIDATION_ERROR"
  );
});

test("validation: enforces video duration <= 15s and size <= 25 MB", () => {
  validateLiveCameraCapture(makeValidVideoReq());
  assert.equal(extensionForMime("VIDEO", "video/webm;codecs=vp8"), "webm");
  assert.equal(extensionForMime("VIDEO", "video/mp4"), "mp4");
  assert.equal(extensionForMime("IMAGE", "image/png"), "png");
  assert.equal(extensionForMime("IMAGE", "image/jpeg"), "jpg");

  assert.throws(
    () => validateLiveCameraCapture(makeValidVideoReq({ durationSeconds: 15.1 })),
    (err) => err instanceof MediaException && err.errorCode === "VIDEO_DURATION_EXCEEDED"
  );

  assert.throws(
    () => validateLiveCameraCapture(makeValidVideoReq({ fileSizeBytes: 25 * 1024 * 1024 + 1 })),
    (err) => err instanceof MediaException && err.errorCode === "VALIDATION_ERROR"
  );
});

test("repository: DynamoMediaRepoImpl uses MEDIA#<id> PK and META SK with mocked docClient", async () => {
  const sentCommands = [];
  const mockDocClient = {
    async send(command) {
      sentCommands.push(command);
      if (command.constructor.name === "GetCommand") {
        return {
          Item: {
            PK: "MEDIA#med_trk_abc123",
            SK: "META",
            trackingId: "med_trk_abc123",
            status: "READY",
            mediaType: "IMAGE",
            mimeType: "image/jpeg",
            s3ObjectKey: "raw/IMAGE/2026/med_trk_abc123.jpg",
            latitude: 19.1,
            longitude: 72.8,
            capturedBy: "user_1",
            createdAt: "2026-11-27T00:00:00.000Z",
            expiresAt: 1800000000,
          },
        };
      }
      return {};
    },
  };

  const repo = new DynamoMediaRepoImpl(mockDocClient, "JanSetuMasterTable-dev");
  await repo.createPendingMedia({
    PK: "MEDIA#med_trk_abc123",
    SK: "META",
    trackingId: "med_trk_abc123",
    status: "PENDING_UPLOAD",
    mediaType: "IMAGE",
    mimeType: "image/jpeg",
    s3ObjectKey: "raw/IMAGE/2026/med_trk_abc123.jpg",
    latitude: 19.1,
    longitude: 72.8,
    capturedBy: "user_1",
    createdAt: "2026-11-27T00:00:00.000Z",
    expiresAt: 1800000000,
  });

  assert.equal(sentCommands[0].input.TableName, "JanSetuMasterTable-dev");
  assert.equal(sentCommands[0].input.ConditionExpression, "attribute_not_exists(PK)");

  const found = await repo.findByTrackingId("med_trk_abc123");
  assert.equal(found?.trackingId, "med_trk_abc123");
  assert.deepEqual(sentCommands[1].input.Key, { PK: "MEDIA#med_trk_abc123", SK: "META" });
});

test("service: generates presigned PUT URL and enforces owner/officer access on GET", async () => {
  const store = new Map();
  const mockRepo = {
    async createPendingMedia(entity) {
      store.set(entity.trackingId, entity);
    },
    async findByTrackingId(trackingId) {
      return store.get(trackingId) || null;
    },
  };

  const signCalls = [];
  const mockSigner = async (_client, command, opts) => {
    signCalls.push({ commandName: command.constructor.name, input: command.input, opts });
    return `https://signed.example.com/${command.input.Bucket}/${command.input.Key}?ttl=${opts.expiresIn}`;
  };

  const service = new S3MediaPresignServiceImpl(mockRepo, {}, mockSigner, {
    rawBucket: "jansetu-media-raw-289436350200-dev",
    processedBucket: "jansetu-media-processed-289436350200-dev",
  });

  const presign = await service.generateUploadUrl(makeValidImageReq(), "citizen_1");
  assert.match(presign.trackingId, /^med_trk_[0-9a-f]{10}$/);
  assert.equal(presign.uploadMethod, "PUT");
  assert.equal(presign.expiresInSeconds, 180);
  assert.match(presign.s3ObjectKey, /^raw\/IMAGE\/\d{4}\/med_trk_[0-9a-f]{10}\.jpg$/);
  assert.equal(signCalls[0].commandName, "PutObjectCommand");
  assert.equal(signCalls[0].input.Bucket, "jansetu-media-raw-289436350200-dev");
  assert.equal(signCalls[0].opts.expiresIn, 180);

  // Another citizen must be denied (403)
  await assert.rejects(
    () => service.getMediaStatus(presign.trackingId, { userId: "citizen_2", role: "CITIZEN" }),
    (err) => err instanceof MediaException && err.statusCode === 403 && err.errorCode === "FORBIDDEN"
  );

  // Pending status returns without S3 GET signing
  const pending = await service.getMediaStatus(presign.trackingId, { userId: "citizen_1", role: "CITIZEN" });
  assert.equal(pending.status, "PENDING_UPLOAD");
  assert.equal(pending.processedUrl, undefined);

  // Mark READY and verify 1-hour presigned preview URLs for owner and officer
  const record = store.get(presign.trackingId);
  record.status = "READY";
  record.processedKey = `images/${presign.trackingId}.webp`;
  record.thumbnailKey = `images/${presign.trackingId}.webp`;
  record.keyframeKeys = [`keyframes/${presign.trackingId}/kf_1.jpg`];

  const readyOwner = await service.getMediaStatus(presign.trackingId, { userId: "citizen_1", role: "CITIZEN" });
  assert.equal(readyOwner.status, "READY");
  assert.match(readyOwner.processedUrl, /ttl=3600$/);
  assert.match(readyOwner.thumbnailUrl, /ttl=3600$/);
  assert.deepEqual(readyOwner.keyframeKeys, [`keyframes/${presign.trackingId}/kf_1.jpg`]);

  const readyOfficer = await service.getMediaStatus(presign.trackingId, { userId: "off_1", role: "FIELD_JE" });
  assert.equal(readyOfficer.status, "READY");
});

test("controller: fails closed without auth, handles presign POST and status GET envelopes", async () => {
  const store = new Map();
  const mockRepo = {
    async createPendingMedia(entity) {
      store.set(entity.trackingId, entity);
    },
    async findByTrackingId(trackingId) {
      return store.get(trackingId) || null;
    },
  };
  const mockSigner = async (_client, command, opts) =>
    `https://signed.example.com/${command.input.Bucket}/${command.input.Key}?ttl=${opts.expiresIn}`;

  const service = new S3MediaPresignServiceImpl(mockRepo, {}, mockSigner, {
    rawBucket: "jansetu-media-raw-289436350200-dev",
    processedBucket: "jansetu-media-processed-289436350200-dev",
  });
  const handler = createHandler(service);

  // 1. Unauthenticated request must return 401 (no anon_demo bypass)
  const unauthRes = await handler({
    rawPath: "/v1/media/presign-upload",
    headers: { "x-correlation-id": "corr-test-1" },
    requestContext: { http: { method: "POST" } },
    body: JSON.stringify(makeValidImageReq()),
  });
  assert.equal(unauthRes.statusCode, 401);
  assert.equal(JSON.parse(unauthRes.body).error.errorCode, "UNAUTHORIZED");

  // 2. Authenticated POST /v1/media/presign-upload returns 201
  const postRes = await handler({
    rawPath: "/v1/media/presign-upload",
    headers: { "x-correlation-id": "corr-test-2" },
    requestContext: {
      http: { method: "POST" },
      authorizer: { lambda: { userId: "citizen_1", role: "CITIZEN" } },
    },
    body: JSON.stringify(makeValidImageReq()),
  });
  assert.equal(postRes.statusCode, 201);
  assert.equal(postRes.headers["X-Correlation-ID"], "corr-test-2");
  const postBody = JSON.parse(postRes.body);
  assert.equal(postBody.success, true);
  const trackingId = postBody.data.trackingId;

  // 3. Authenticated GET /v1/media/{trackingId} while PENDING_UPLOAD returns 202
  const getPendingRes = await handler({
    rawPath: `/v1/media/${trackingId}`,
    headers: {},
    requestContext: {
      http: { method: "GET" },
      authorizer: { lambda: { userId: "citizen_1", role: "CITIZEN" } },
    },
  });
  assert.equal(getPendingRes.statusCode, 202);

  // 4. Unauthorized GET by another citizen returns 403
  const getForbiddenRes = await handler({
    rawPath: `/v1/media/${trackingId}`,
    headers: {},
    requestContext: {
      http: { method: "GET" },
      authorizer: { lambda: { userId: "citizen_other", role: "CITIZEN" } },
    },
  });
  assert.equal(getForbiddenRes.statusCode, 403);

  // 5. Invalid JSON body returns 400
  const badJsonRes = await handler({
    rawPath: "/v1/media/presign-upload",
    headers: {},
    requestContext: {
      http: { method: "POST" },
      authorizer: { lambda: { userId: "citizen_1", role: "CITIZEN" } },
    },
    body: "{bad-json",
  });
  assert.equal(badJsonRes.statusCode, 400);
  assert.equal(JSON.parse(badJsonRes.body).error.errorCode, "VALIDATION_ERROR");

  // 6. Unknown route returns 404
  const notFoundRes = await handler({
    rawPath: "/v1/media/unknown/route",
    headers: {},
    requestContext: {
      http: { method: "GET" },
      authorizer: { lambda: { userId: "citizen_1", role: "CITIZEN" } },
    },
  });
  assert.equal(notFoundRes.statusCode, 404);
});
