# JanSetu — Sprint 1 (Pipeline 1) Detailed Team Execution Playbook

> **Milestone Status:** ✅ **Step Zero Done** (AWS `JanSetuMasterTable`, S3 buckets, Citizen/Officer Cognito Pools, EventBridge `jansetu-bus`, SQS/DLQ, Base HTTP API Gateway, and Seed Data are live).  
> **Current Phase (Next Step):** **Sprint 1 — Pipeline 1 End-to-End Vertical Slice** *(Citizen Auth $\rightarrow$ Live Camera Photo/15s Video $\rightarrow$ AI Dept/Office Predictor $\rightarrow$ GIS Territory + Fallback $\rightarrow$ Issue Persistence + 30m Dedup $\rightarrow$ Live Clustered Map)*.  
> **Reference Contracts:** [GEMINI.md](file:///d:/Aws%20Hackthon/GEMINI.md) • [jansetu_services_low_level_design_and_api_spec.md](file:///C:/Users/sourabh/.gemini/antigravity/brain/b3cb070e-4995-46ea-a1a0-aecc9ad77d60/jansetu_services_low_level_design_and_api_spec.md) • [jansetu_service_wise_build_blueprint.md](file:///C:/Users/sourabh/.gemini/antigravity/brain/b3cb070e-4995-46ea-a1a0-aecc9ad77d60/jansetu_service_wise_build_blueprint.md)

---

## 1. Sprint 1 Goal & What "Done" Looks Like

At the end of Sprint 1, a citizen on a mobile browser **MUST** be able to complete this entire real cloud flow without mocks:
1. Open the app (`GET /v1/public/map/pins`) and see clustered active pins (zero login required).
2. Sign in via mobile OTP (`POST /v1/auth/otp/send` + `verify`).
3. Capture a **live camera photo or $\le 15\text{s}$ video**, upload directly to S3 via 180s presigned PUT, and poll `GET /v1/media/{trackingId}` until `READY` (EXIF stripped `.webp` or FFmpeg `720p` `.mp4` + keyframes).
4. See the **AI + GIS Predicted Department Name & Responsible Office Name** (`POST /v1/issues/preview-routing`), including `GIS_EXACT`, **NHAI Highway override**, and **`AI_GEO_FALLBACK`** when outside pilot polygons.
5. Submit (`POST /v1/issues`) to either get a **30m duplicate prompt (`409`)** OR mint an atomic **Semantic ID** (`MUM-KW-RD-2026-0001`), tap **`+1 Support`** / **`Add Evidence`**, and immediately see the live red marker on the map!

---

## 2. Team Rules Before Writing a Single Line of Code (Read Together — 10 Mins)

### Rule A — Git Branches & SAM Deployment (Prevents Overwriting Each Other)
* Every member pulls `main` (which has Step Zero `infra/`, `shared/contracts/`, `.env.aws.example`) and works ONLY on their branch + owned folders:
  * **Member A (`member-a/sprint1-map-camera`):** `apps/jansetu-web/` + `services/analytics-map-service/`
  * **Member B (`member-b/sprint1-auth-gis-core`):** `services/iam-service/` + `services/gis-service/` + `services/issue-core-service/` + **shared `infra/template.yaml`**
  * **Member C (`member-c/sprint1-media-ai`):** `services/media-service/` + `services/ai-gateway-service/`
* **CRITICAL SAM DEPLOYMENT RULE:** **ONLY Member B edits and deploys `infra/template.yaml`** when wiring new Lambdas & HTTP API routes! Member A and Member C write their Lambda handlers inside their own `services/<service-name>/` folders, commit & open a PR/push to Git, and Member B merges & runs `sam build && sam deploy` twice daily so CloudFormation stacks never collide.

### Rule B — Mandatory Architecture Across Every Service (`GEMINI.md`)
1. **3-Layer Folder Pattern:** `controller -> service (interface + impl) -> repository (interface + impl)`. Zero business logic inside Controllers or Repositories.
2. **4-Tier Model Separation:** `POJO.req -> DTO -> Entity -> DTO -> POJO.res` (never expose raw DynamoDB `PK`/`SK`/`GSI1_PK` attributes in API JSON).
3. **Universal Envelope & Logging:** Always import `okEnvelope`, `errEnvelope`, `ErrorCodeEnum`, `DynamoKeys`, `getCorrelationId`, and `logStructured` from `shared/contracts/`.
4. **X-Ray Tracing:** Wrap AWS SDK clients (`aws-xray-sdk-core` in Node.js, `aws-xray-sdk` in Python) so latency shows up in AWS X-Ray automatically.

### Rule C — Two Essential Fixes During Sprint 1
1. **Expand `office_directory.json` (Member B):** Step Zero seeded 4 starter keys (`MUM|KW|RD`, `MUM|NH48|RD`, `MUM|L|WS`, `SAT|PH|RD`). Before Sprint 1 ends, add all **6 civic categories (`RD`, `WS`, `DS`, `EL`, `SW`, `EN`)** for pilot wards (`KW`, `L`, `FS`, `SAT_PH`), AND ensure missing lookups gracefully set `territoryMatched: false` so `AI_GEO_FALLBACK` handles them instead of crashing.
2. **Add Demo OTP Mode in `iam-service` (Member B):** Because Indian telecom DLT rules delay SNS SMS to unverified phones, add an environment flag `ENABLE_DEMO_OTP=true` in `iam-service` during hackathon testing so verified test numbers + judge demo numbers accept OTP cleanly without stalling Sprint 1.

---

## 3. Parallel Build Sequence (How All 3 Members Work Simultaneously)

```text
 HOUR 0–4 (IN PARALLEL)                 HOUR 4–10 (INTEGRATION)              HOUR 10–14 (LIVE TEST)
 ──────────────────────                 ───────────────────────              ──────────────────────
 Member B: iam -> gis -> issue-core     Member B wires all Sprint 1          All 3 members run the
 Member C: media-presign/ffmpeg -> ai   Lambdas into infra/template.yaml     5 E2E Sprint 1 Checkpoint
 Member A: analytics-map + web-hooks    & deploys unified HTTP API URL       tests on mobile Chrome!
```

---

## 4. Detailed Step-by-Step Tasks by Member

### 👤 MEMBER B — Auth (`1`), Spatial GIS (`4`) & Issue Core (`5`) + SAM Integration
*Build order is sequential (`1 -> 4 -> 5`) because Issue Core depends on IAM Authorizer and GIS.*

#### Step B1: Build `services/iam-service` (`Node.js 20 TS`)
* **Files to create:** `src/controller/authController.ts`, `src/service/{interfaces/IAuthService.ts, impl/CognitoAuthServiceImpl.ts}`, `src/repository/{interfaces/IUserProfileRepository.ts, impl/DynamoUserRepositoryImpl.ts}`, `src/pojo/{req,res}/*`, `src/dto/UserClaimsDto.ts`, `src/entity/UserProfileEntity.ts`, `src/constant/RoleEnum.ts`.
* **Exact Tasks:**
  1. `POST /v1/auth/otp/send`: Validate E.164 `+91` phone format, trigger Cognito `CUSTOM_AUTH` (`InitiateAuthCommand`) or issue a signed session token in sandbox/demo mode (`expiresInSeconds: 300`).
  2. `POST /v1/auth/otp/verify`: Verify OTP via `RespondToAuthChallengeCommand`, upsert user in `JanSetuMasterTable` (`PK=USER#<sub_uuid>, SK=PROFILE`, salted SHA-256 `phoneHash`, `role="CITIZEN"`, `reputationScore=100`), return `{ accessToken, idToken, refreshToken, user }`.
  3. `POST /v1/auth/officer/login`: Authenticate against `OfficerPoolId` (`ALLOW_USER_PASSWORD_AUTH`), read `custom:role`, `custom:deptCode`, `custom:officeId` (clean code like `MUM_KW`, never `OFFICE#MUM_KW`), `custom:districtCode`.
  4. **JWT Lambda Authorizer (`authorizerHandler`):** Verify RS256 JWT via `aws-jwt-verify` against Citizen & Officer pools. Enforce route guards:
     * Reject `/v1/admin/*` unless `role === "ADMIN"` (`403`).
     * Reject `/v1/workforce/*` if `role === "CITIZEN"` (`403`).
     * Reject `POST /v1/voting/*/vote` unless `role === "CITIZEN"` (`403 CITIZEN_ROLE_REQUIRED`).
     * Inject `{ userId, role, deptCode, officeId, districtCode }` into API Gateway request context.

#### Step B2: Build `services/gis-service` (`Node.js 20 TS + @turf/turf + ngeohash`)
* **Files to create:** Copy `infra/seed-data/{urban_wards.geojson, rural_blocks.geojson, highways_nhai_pwd.geojson, office_directory.json}` into `services/gis-service/data/` (expand `office_directory.json` to cover all 6 departments `RD`, `WS`, `DS`, `EL`, `SW`, `EN`), plus `controller/gisController.ts`, `service/impl/TurfGisServiceImpl.ts`, `repository/impl/GeoJsonSpatialRepoImpl.ts`.
* **Exact Tasks (`POST /v1/gis/resolve-jurisdiction` + direct Lambda invocation):**
  1. Construct `turf.point([lng, lat])`.
  2. Check `booleanPointInPolygon` across `urban_wards.geojson` (`hierarchyType = "URBAN"`), then `rural_blocks.geojson` (`hierarchyType = "RURAL"`). If neither matches $\rightarrow$ return `{ territoryMatched: false }` immediately!
  3. **Non-Uniform Dept $\rightarrow$ Office Overrides:**
     * If `deptCode === "RD"` and (`pointToLineDistance(pt, highway, { units: 'meters' }) <= 25` OR `aiAssetHint === 'NATIONAL_HIGHWAY'`), override `officeCode = "NH48"` (maps to `NHAI PIU`).
     * If `deptCode === "EL"` and `aiAssetHint === 'DISCOM_HT_GRID'`, override `officeCode = "EL_SUBDIV"`.
  4. Resolve `(districtCode, officeCode, deptCode)` in `office_directory.json` to get `officeId` (no `OFFICE#` prefix), `officeName`, `officeHeadUserId`, `deptHeadUserId`, `departmentName`, `socialHandles`, and `geohash5 = ngeohash.encode(lat, lng, 5)`.

#### Step B3: Build `services/issue-core-service` (`Node.js 20 TS`)
* **Files to create:** `controller/issueController.ts`, `service/impl/IssueServiceImpl.ts`, `service/helper/{SemanticIdHelper.ts, DuplicateClusterHelper.ts}`, `repository/impl/DynamoIssueRepositoryImpl.ts`, `http/{AiGatewayClient.ts, GisServiceClient.ts}`.
* **Exact Tasks:**
  1. `POST /v1/issues/preview-routing`:
     * Fetch `PK=MEDIA#<mediaTrackingId>, SK=META`. If `status !== "READY"`, return `202 MEDIA_STILL_PROCESSING`.
     * Invoke `ai-gateway-service` (`/internal/v1/ai/analyze`) via Lambda `InvokeCommand` (or internal HTTP) $\rightarrow$ save `aiCachedPerception` directly onto `MEDIA#<trackingId>`.
     * Call `gis-service` (`resolveCoordinates`). If `!territoryMatched`, call `ai-gateway-service` (`/internal/v1/ai/fallback-office`, tagging `resolutionSource = "AI_GEO_FALLBACK"`).
     * Query `GSI-2` (`PK=GEO#<geohash5>`) for nearby active `<=30m` same-department candidates and include `duplicateCandidate` if present.
  2. `POST /v1/issues`:
     * Reuse `aiCachedPerception` from `MEDIA#<trackingId>` (zero duplicate LLM cost!). If `citizenCategoryOverride` differs from AI `departmentCode`, update `departmentCode`, clear incompatible road hints (e.g. drop `NATIONAL_HIGHWAY` if switched to `WS`), and recompute timeline/GIS.
     * Re-run 30m duplicate check (`GSI-2`, `status NOT IN ['CLOSED', 'DISCARDED']` + Haversine $\le 30\text{m}$). If match found and `!forceNewIssue`, return `409 Conflict` with `{ duplicateFound: true, existingIssue }`.
     * Increment atomic counter `COUNTER#<dist>-<office>-<dept>-<year>` (`ADD seq :1`) $\rightarrow$ format `{DIST}-{OFFICE}-{DEPT}-{YEAR}-{SEQ}`.
     * Execute **DynamoDB `TransactWriteCommand` (3 items):**
       1. `PK=ISSUE#<id>, SK=METADATA` (`GSI1_PK=DEPT#<dept>#<dist>`, `GSI1_SK=REPORTED#<epoch>`, `GSI2_PK=GEO#<geohash5>`, `GSI2_SK=<dept>#REPORTED`, **sparse `GSI3_PK=SLA#PENDING`**, `GSI3_SK=<aiDeadlineEpoch>`, `supportCount=1`, `evidenceCount=1`, `viewedAt=null`).
       2. `PK=ISSUE#<id>, SK=OFFICE_INDEX` (`GSI1_PK=OFFICE#<officeId>`, `GSI1_SK=<dept>#REPORTED#<epoch>`).
       3. `PK=ISSUE#<id>, SK=SUPPORT#<userId>` (`ConditionExpression: "attribute_not_exists(SK)"`).
     * Publish EventBridge event `issue.reported` to `jansetu-bus` (`source: "jansetu.issue-core"`, carrying `semanticIssueId`, `lat`, `lng`, `deptCode`, `officeId`, `deptHeadUserId`, `officeHeadUserId`, `aiDeadlineAt`).
  3. Implement `GET /v1/issues/{semanticIssueId}`, `POST /v1/issues/{id}/support` (`409 DUPLICATE_SUPPORT_BLOCKED` on repeat, priority bump `CRITICAL` at `supportCount >= 50`), and `POST /v1/issues/{id}/evidence`.

#### Step B4: Wire Sprint 1 Services Into `infra/template.yaml` & Deploy
* Add `IamFunctions`, `MediaFunctions`, `AiGatewayFunction`, `GisFunction`, `IssueCoreFunctions`, `AnalyticsMapFunctions` + Lambda Authorizer onto `JanSetuHttpApi` inside `infra/template.yaml`.
* Grant IAM policies (`dynamodb:*` on `JanSetuMasterTable` & indexes, `s3:*` on raw/processed buckets, `events:PutEvents` on `JanSetuEventBus`, `rekognition:Detect*`, `bedrock:InvokeModel`, `lambda:InvokeFunction` for internal AI/GIS).
* Run `sam build && sam deploy`.

---

### 👤 MEMBER C — Media Pipeline (`2`) & AI Dept/Office Predictor (`3`)
*Works 100% independently from Hour 0 using Step Zero `DynamoTableName`, `RAW_BUCKET`, `PROCESSED_BUCKET`, and `EVENT_BUS_NAME`!*

#### Step C1: Build `services/media-service/api-presigner-ts` (`Node.js 20 TS`)
* **Exact Tasks:**
  1. `POST /v1/media/presign-upload`:
     * Reject non-camera requests: if `captureMode !== "ENVIRONMENT_CAMERA"` $\rightarrow$ return `400 MEDIA_GALLERY_UPLOAD_BLOCKED`.
     * Enforce `IMAGE`: `<= 2_097_152` bytes (2 MB); `VIDEO`: `<= 26_214_400` bytes (25 MB) & `durationSeconds <= 15.0` (`400 VIDEO_DURATION_EXCEEDED`).
     * Generate `trackingId = "med_trk_" + uuid().slice(0, 8)`.
     * Save `PK=MEDIA#<trackingId>, SK=META` (`status: "PENDING_UPLOAD"`, `mediaType`, `latitude`, `longitude`, `capturedBy`).
     * Issue `180s` presigned `PutObjectCommand` pointing to `raw/{mediaType}/2026/{trackingId}.{ext}`.
  2. `GET /v1/media/{trackingId}`:
     * Fetch `MEDIA#<trackingId>`. Return `202 MEDIA_STILL_PROCESSING` if `status !== "READY"`, or `200 OK` with `{ processedUrl, thumbnailUrl, keyframeKeys }`.

#### Step C2: Build `services/media-service/video-worker-py` (`Python 3.11 + Static FFmpeg Layer`)
* **Trigger:** S3 `ObjectCreated:*` event on `MediaRawBucket` (`raw/` prefix).
* **Exact Tasks:**
  1. **When `raw/IMAGE/*`:** Download to `/tmp/`, strip all EXIF metadata using `Pillow` (open pixel buffer $\rightarrow$ save clean `.webp` without EXIF), upload to `PROCESSED_BUCKET/images/{trackingId}.webp`, update `MEDIA#<trackingId>` to `status="READY"`, `keyframeKeys=[imageKey]`.
  2. **When `raw/VIDEO/*`:** Download to `/tmp/raw.webm`, invoke static FFmpeg layer binary:
     * Scale 720p & strip metadata (`-map_metadata -1`): `ffmpeg -y -i /tmp/raw.webm -vf scale=-2:720 -c:v libx264 -preset fast -crf 28 -map_metadata -1 /tmp/out.mp4`
     * Extract thumbnail at `1s`: `ffmpeg -y -ss 00:00:01 -i /tmp/out.mp4 -vframes 1 /tmp/thumb.webp` (fallback `t=0` if clip `< 1s`)
     * Extract max 5 keyframes at 1 fps: `ffmpeg -y -i /tmp/out.mp4 -vf fps=1 -frames:v 5 /tmp/kf_%d.jpg`
     * Upload MP4, thumbnail `.webp`, and keyframes to `PROCESSED_BUCKET`, update DynamoDB `MEDIA#<trackingId>` to `status="READY"`, and emit `media.ready` to `jansetu-bus`.

#### Step C3: Build `services/ai-gateway-service` (`Python 3.11 + FastAPI + Mangum + Pydantic v2`)
* **Endpoints:** `POST /internal/v1/ai/analyze` & `POST /internal/v1/ai/fallback-office` (called by `issue-core-service`).
* **Exact 5-Stage Pipeline:**
  1. **Input Guardrails (`Amazon Rekognition`):** Call `detect_moderation_labels()` + `detect_labels()` on photo / `keyframe[0]`. Reject explicit content or non-civic images (`Selfie`, `Food`, `Screenshot` with zero outdoor/civic labels) with `400 NON_CIVIC_IMAGE_REJECTED`.
  2. **DynamoDB TTL Perceptual Cache:** Compute 64-bit average perceptual hash (`Pillow` 8x8 grayscale comparison $\rightarrow$ hex string). Check `PK=CACHE#PHASH#<hash>, SK=RESULT`. On hit, return cached perception instantly! On miss, store result with `expiresAt = now + 86400`.
  3. **Model Gateway & Failover:** Call **Bedrock `anthropic.claude-3-haiku-20240307-v1:0`** (4.0s timeout). On `ThrottlingException` / timeout / error, circuit-breaker fails over to **`google-genai` (`gemini-2.0-flash`)** using `GEMINI_API_KEY`. Validate output strictly with Pydantic v2:
     * `departmentCode` (`RD|WS|DS|EL|SW|EN`), `departmentName`
     * `subcategory`, `infrastructureAssetHint` (`MUNICIPAL_STREET`, `NATIONAL_HIGHWAY`, `RURAL_VILLAGE_ROAD`, `DISCOM_HT_GRID`, etc.)
     * `predictedOfficeType`, `aiRoutingReasoning`, `severity` (`CRITICAL|HIGH|MEDIUM|LOW`), `visualScale` (`SMALL|MEDIUM|LARGE_INFRA`), `confidence`.
  4. **Dynamic Timeline Calculator:** Compute `aiEstimatedHours` matrix (`CRITICAL` manhole = `4h`, `EL` live wire = `2h`, `HIGH` pothole = `48h`, `MEDIUM` garbage = `12h`, `LARGE_INFRA` rural culvert = `240h–288h`).
  5. **AI Geo Fallback (`predict_fallback_office`):** When `gis-service` returns `territoryMatched: false`, use LLM prompt with `(reverseGeocodedAddress, departmentCode, infrastructureAssetHint, predictedOfficeType)` to return `{ hierarchyType, districtCode, officeCode, officeName, departmentName, resolutionSource: "AI_GEO_FALLBACK" }`.

---

### 👤 MEMBER A — Public Clustered Map Service (`9`) & Frontend Citizen PWA (`0`)
*Can develop UI components & mock tests immediately while Member B & C deploy APIs!*

#### Step A1: Build `services/analytics-map-service` (`Node.js 20 TS + supercluster`)
* **Files to create:** `controller/publicMapController.ts`, `service/impl/SuperclusterMapServiceImpl.ts`, `repository/impl/DynamoAnalyticsRepoImpl.ts`, `pojo/res/{GeoJsonMapRes.ts, ScoreboardRes.ts}`.
* **Exact Tasks (`GET /v1/public/map/pins`):**
  1. Parse `minLat, maxLat, minLng, maxLng, zoom, category` query parameters.
  2. Compute covering `geohash5` cells for the viewport and query `GSI-2` (`PK=GEO#<hash>`).
  3. **Strict Exclusion (`FR-5.5`):** Drop any record with `status === "CLOSED" || status === "DISCARDED"`.
  4. Return ONLY public safe properties (zero citizen PII!): `{ semanticIssueId, categoryCode, status, severity, supportCount, flashingRed: status === "REOPENED", redFlagBadge: status === "RED_FLAGGED" }`.
  5. Run `new Supercluster({ radius: 40, maxZoom: 16 }).load(features).getClusters([minLng, minLat, maxLng, maxLat], zoom)`.
  6. Set HTTP response header: **`Cache-Control: public, max-age=15`**.
  *(Plus build a basic `GET /v1/public/scoreboard` handler returning aggregated active counts by dept so `/dashboard` route doesn't 404 in Sprint 1!)*

#### Step A2: Build `apps/jansetu-web` (Sprint 1 Citizen Core)
*Coordinate exact visual styling with your dedicated **[Frontend UI & Stitch Design](conversation://849b8a9c-3bc6-4ed6-af7f-1d726f004fa5)** conversation, using the full developer spec in [jansetu_frontend_developer_guide.md](file:///C:/Users/sourabh/.gemini/antigravity/brain/b3cb070e-4995-46ea-a1a0-aecc9ad77d60/jansetu_frontend_developer_guide.md):*
1. **Scaffold App & PWA Shell:** Vite React-TS + TailwindCSS 3 + `react-leaflet` + `leaflet.markercluster` + `axios` + `browser-image-compression` + `public/manifest.json` (`display: "standalone"`).
2. **Core Plumbing:**
   * `apiClient.ts` (JWT header + `X-Correlation-ID` + error toast with `Ref: corr-...`)
   * `useGeolocation.ts` (GPS watch + `>50m` weak GPS amber banner + Haversine helper)
   * `useLiveCamera.ts` (`getUserMedia` rear camera + WebP `<=450KB` compression + `15s` `MediaRecorder` timer — zero gallery picker!)
   * `uploadCameraMediaToS3()` (`presign-upload` $\rightarrow$ raw `axios.put` with **no Auth header** $\rightarrow$ `500ms` polling on `/v1/media/{trackingId}`).
3. **Sprint 1 UI Screens:**
   * **Map Home (`/`)**: Clustered pins + category chips + Satellite toggle + Citizen blue dot + `EN | हिं | मर` toggle.
   * **Citizen OTP Login Modal**: `+91` phone input $\rightarrow$ `otp/send` $\rightarrow$ `otp/verify`.
   * **Camera Report Flow**: Pin Align $\rightarrow$ Live Photo/15s Video $\rightarrow$ AI Dept & Office Preview Card (`preview-routing` with 1-tap category override) $\rightarrow$ `409` Duplicate Merge dialog (`Support Existing` vs `Force New`) $\rightarrow$ Instant Ticket Receipt Pass!
   * **Quick Issue Sheet (`/issue/:id`)**: Tap pin $\rightarrow$ view photo/video + `+1 Support` (`POST /support`).

---

## 5. Mandatory Sprint 1 End-to-End Integration Checkpoints (Before Moving to Sprint 2!)

Do **NOT** start Sprint 2 (Workforce / Voting / Tweepy) until all 3 members verify these **5 live AWS tests** pass cleanly:

| Check # | What to Test on Live AWS API + Mobile Chrome | Expected Pass Result |
| :---: | :--- | :--- |
| **1** | **Non-Civic Image Guardrail:** Snap a photo of your laptop screen or coffee mug in Report Flow. | Returns `400 NON_CIVIC_IMAGE_REJECTED` cleanly without writing to DynamoDB or billing Bedrock! |
| **2** | **Live 15s Video Upload & Async FFmpeg:** Record a `6s` outdoor clip $\rightarrow$ S3 PUT $\rightarrow$ poll `/v1/media/{trackingId}`. | Transitions `PENDING_UPLOAD` $\rightarrow$ `READY` in $\le 6\text{s}$ with `.mp4`, `.webp` thumb, and keyframes in `MediaProcessedBucket`! |
| **3** | **GIS Exact + NHAI Override + AI Geo Fallback:** Test (a) Mumbai Ward K-West `19.1198, 72.8465`, (b) NH-48 `19.1200, 72.8548`, (c) Nagpur/Delhi coordinates outside pilot GeoJSON. | (a) `Ward K-West Municipal Office` (`MUM-KW-RD-2026-0001`), (b) `NHAI PIU (WEH)` (`MUM-NH48-RD-2026-0001`), (c) returns `resolutionSource: "AI_GEO_FALLBACK"` with inferred local office name! |
| **4** | **30m Duplicate Merge & +1 Support:** Submit a second pothole `10m` away from test #3(a), then tap `"Support Existing (+1)"`. | Intercepts with `409 duplicateCandidate`, `+1` increments `supportCount` from `1` to `2` cleanly, and repeat `+1` returns `409 DUPLICATE_SUPPORT_BLOCKED`. |
| **5** | **DynamoDB Dual-Index + EventBridge Proof:** Open `JanSetuMasterTable-dev` & `NotificationQueue` in AWS Console. | Issue has BOTH `METADATA` (`GSI1_PK=DEPT#...`, `GSI3_PK=SLA#PENDING`) AND `OFFICE_INDEX` (`GSI1_PK=OFFICE#...`), and `issue.reported` JSON is waiting in SQS! |

> **Once all 5 checks pass:** Merge Sprint 1 to `main` and move immediately to **Sprint 2 (Pipeline 2: Dual-Head Alerts $\rightarrow$ Java 21 Workforce Inbox + SnapStart $\rightarrow$ 30m Geofence Resolution & Red Flag)**!
