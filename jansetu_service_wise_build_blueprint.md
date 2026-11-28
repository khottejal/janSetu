# JanSetu — Service-Wise Low-Level Design (LLD) & Polyglot Build Blueprint

> **Purpose:** Actionable, AI-coding-ready implementation blueprint for a **2–3 member engineering team** working in parallel.  
> **Prerequisite References:** Do not duplicate specs from [jansetu_microservices_high_level_design.md](file:///C:/Users/sourabh/.gemini/antigravity/brain/b3cb070e-4995-46ea-a1a0-aecc9ad77d60/jansetu_microservices_high_level_design.md) or [jansetu_services_low_level_design_and_api_spec.md](file:///C:/Users/sourabh/.gemini/antigravity/brain/b3cb070e-4995-46ea-a1a0-aecc9ad77d60/jansetu_services_low_level_design_and_api_spec.md) — use them alongside this file for REST JSON envelopes and DynamoDB key schemas.  
> **Architectural Rule:** Every service follows the **3-Layer Pattern** (`Controller → Service Interface/Impl → Repository Interface/Impl`) with strict `POJO.req → DTO → Entity → POJO.res` separation.

---

## Part 1: Polyglot Tech Stack Matrix & 3-Member Team Assignment

Each service uses the **best-fit language/runtime** for its workload while remaining **100% AWS Free-Tier Serverless** (zero always-on EC2/RDS servers).

| Service | Best-Fit Tech Stack | Why This Stack? (Rationale) | Assigned Owner (3-Member Split) |
| :--- | :--- | :--- | :--- |
| **0. Frontend PWA & Portals** | **React 18 + Vite + TypeScript + TailwindCSS + Leaflet.js** | Instant Vite HMR; TypeScript catches API contract mismatches early; Leaflet + OpenStreetMap is ₹0; native `MediaRecorder` + `capture="environment"` locks camera without React Native build overhead. | **Member A** *(Frontend + Map + Camera)* |
| **1. `iam-service`** | **Amazon Cognito + Node.js 20 (TypeScript) Lambda Authorizer** | Cognito handles Phone OTP + Officer MFA natively (50k MAUs free forever). TS Lambda Authorizer parses JWT custom claims (`role`, `deptCode`, `officeId`) in `<15ms`. | **Member B** *(Core Platform + Auth + Issues)* |
| **2. `media-service`** | **Node.js 20 (TS)** (Presigner) + **Python 3.11 + FFmpeg** (Async Worker) | AWS SDK v3 `@aws-sdk/s3-request-presigner` issues multipart URLs in `<20ms`. Python + static `ffmpeg` Lambda layer is the fastest, cleanest way to downscale 15s videos to 720p and extract 1-fps keyframes. | **Member C** *(AI + Media + Notifications)* |
| **3. `ai-gateway-service`** | **Python 3.11 + FastAPI (Mangum) + Pydantic + `boto3` + `google-genai`** | Python dominates AI SDKs. Pydantic guarantees strict JSON schema output from LLMs (`category`, `severity`, `aiEstimatedHours`). Easy multi-provider failover (Bedrock Haiku $\leftrightarrow$ Gemini Flash free tier). | **Member C** *(AI + Media + Notifications)* |
| **4. `gis-service`** | **Node.js 20 (TypeScript) + `@turf/turf` + `ngeohash`** | `@turf/turf` executes Point-in-Polygon against bundled GeoJSON ward/block/highway polygons in **<50ms in-memory** inside Lambda — eliminating paid PostGIS RDS servers. | **Member B** *(Core Platform + Auth + Issues)* |
| **5. `issue-core-service`** | **Node.js 20 (TypeScript) + AWS SDK v3 DynamoDB DocumentClient** | Fast cold starts (`~120ms`); native JSON mapping; DynamoDB atomic `ADD` counters guarantee collision-free Semantic IDs (`MUM-KW-RD-2026-0042`) and `+1 Support`. | **Member B** *(Core Platform + Auth + Issues)* |
| **6. `workforce-service`** | **Java 21 + Spring Boot 3.3 (AWS Lambda Web Adapter + SnapStart) + Spring Security** | Ideal for complex stateful RBAC (Dept Head vs Office Head isolation), `@RestControllerAdvice` error handling, Haversine geofencing ($\le 30\text{m}$), and Red Flag workflows. Matches your layered Java instruction set. | **Member B** *(Core Platform + Workforce)* |
| **7. `voting-service`** | **Node.js 20 (TypeScript) + AWS SDK v3 DynamoDB + EventBridge Scheduler** | Conditional DynamoDB writes (`attribute_not_exists(SK)`) enforce strict 1-citizen-1-vote idempotency; EventBridge triggers exact 48h `>50%` quorum evaluation. Shares TypeScript stack with Service 9 & Frontend UI. | **Member A** *(Frontend + Map + Voting)* |
| **8. `notification-social-service`** | **Python 3.11 Lambda + `boto3` (SNS) + `tweepy` + `requests`** | `tweepy` (Twitter/X v2) and `requests` (Facebook/WhatsApp) make Tier-4 auto-posting with photo/video attachments and MLA/Minister tagging clean in `<200` lines. | **Member C** *(AI + Media + Notifications)* |
| **9. `analytics-map-service`** | **Node.js 20 (TypeScript) + `supercluster` + CloudFront** | `supercluster` clusters 10,000+ GeoJSON pins in `<20ms`, strictly filtering out `CLOSED` & `DISCARDED` issues, with edge `Cache-Control` headers. | **Member A** *(Frontend + Map + Voting)* |

> **Canonical Team Plan:** See [jansetu_team_execution_plan.md](file:///C:/Users/sourabh/.gemini/antigravity/brain/b3cb070e-4995-46ea-a1a0-aecc9ad77d60/jansetu_team_execution_plan.md) for the day-by-day 3-sprint pipeline execution schedule (Nov 25–30) and shared AWS infrastructure setup.

---

## Part 2: Service-by-Service Low-Level Designs (LLD)

Each section below is self-contained. Hand a service's section to an AI coding assistant to generate its code.

---

### Service 0: Frontend PWA & Role Portals (`jansetu-web`)
* **Stack:** React 18, Vite 5, TypeScript 5, TailwindCSS 3, `react-leaflet` + `leaflet.markercluster`, `axios`, `browser-image-compression`.
* **Why:** Runs identically on budget Android Chrome (PWA installable) and desktop Officer/Admin browsers with one codebase.

#### Directory Structure
```text
jansetu-web/
├── public/manifest.json              # PWA manifest (display: standalone)
├── src/
│   ├── config/apiClient.ts           # Axios instance + JWT interceptor + correlationId
│   ├── constants/categories.ts       # 6 civic categories, icons, colors
│   ├── hooks/
│   │   ├── useGeolocation.ts         # Watch GPS + accuracy warning (>50m)
│   │   ├── useLiveCamera.ts          # MediaStream + MediaRecorder (15s cap, NO gallery)
│   │   └── useAuth.ts                # Cognito JWT decode (role, deptCode, officeId)
│   ├── services/                     # API call wrappers (issueApi, mediaApi, voteApi, workforceApi)
│   ├── components/
│   │   ├── map/CivicMap.tsx          # Full-screen Leaflet map + MarkerClusterGroup
│   │   ├── camera/LiveCaptureModal.tsx # Enforces camera-only photo OR <=15s video
│   │   ├── issue/IssueDetailDrawer.tsx # Semantic ID, AI ETA, +1 Support, Red Flag badge
│   │   ├── voting/DualApprovalPlayer.tsx # Side-by-side Before/After photo & video player
│   │   └── dashboard/DeptAnalytics.tsx # Recharts KPIs (isolated to Dept/Office Head)
│   └── pages/
│       ├── CitizenHomeMapPage.tsx    # Map-first home screen
│       ├── OfficerPortalPage.tsx     # Inbox, Delegate modal, Geofenced Resolve, Red Flag
│       ├── AdminFraudQueuePage.tsx   # Side-by-side Red Flag review + Discard/Dismiss + Kill Switch
│       └── PublicScoreboardPage.tsx  # Zero-login Ward/Dept accountability rankings
```

#### Key Component Contracts & Guardrails
* **`useLiveCamera.ts`:**
  * `capturePhoto(): Promise<{ blob: Blob; gps: GpsPoint; capturedAt: number }>` — Uses `navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })` + `<canvas>` frame grab, compressed via `browser-image-compression` to `image/webp` ($\le 450\text{ KB}$). **Never renders `<input type="file">` without `capture="environment"`**; on desktop fallback, disables file picker for officers.
  * `startVideoRecording(): void` / `stopVideoRecording(): Promise<Blob>` — Uses `MediaRecorder` (`video/webm;codecs=vp8,opus`, `videoBitsPerSecond: 1_500_000`) with a hard `setTimeout` auto-stop at **15,000 ms**.
* **`OfficerPortalPage.tsx` (Geofence Pre-Check):**
  * Before opening `LiveCaptureModal` for "Submit Resolution", calls `haversineMeters(officerGps, issueGps)`. If `> 30`, disables the camera button and shows: `"Move within 30m of site (Current: Xm)"`.

---

### Service 1: Identity & RBAC Service (`iam-service`)
* **Stack:** Amazon Cognito + **Node.js 20 (TypeScript)** AWS Lambda + `@aws-sdk/client-cognito-identity-provider` + `aws-jwt-verify`.

#### Package Structure
```text
iam-service/
├── src/
│   ├── controller/authController.ts       # Lambda handlers for /v1/auth/* & authorizer
│   ├── service/
│   │   ├── interfaces/IAuthService.ts
│   │   └── impl/CognitoAuthServiceImpl.ts
│   ├── repository/
│   │   ├── interfaces/IUserProfileRepository.ts
│   │   └── impl/DynamoUserRepositoryImpl.ts
│   ├── pojo/req/ (OtpSendReq.ts, OtpVerifyReq.ts, OfficerLoginReq.ts)
│   ├── pojo/res/ (AuthTokenRes.ts, AuthorizerPolicyRes.ts)
│   ├── dto/UserClaimsDto.ts
│   ├── entity/UserProfileEntity.ts
│   ├── constant/RoleEnum.ts               # CITIZEN, DEPT_HEAD, OFFICE_HEAD, FIELD_JE, ADMIN
│   └── exception/AuthException.ts
```

#### Classes, Interfaces & Method Logic
* **`IAuthService` / `CognitoAuthServiceImpl`:**
  * `sendCitizenOtp(phoneNumber: string, locale: string): Promise<OtpSessionDto>` — Validates E.164 `+91` format, invokes Cognito `InitiateAuthCommand` (`CUSTOM_AUTH` flow triggering Cognito Define/Create/Verify Auth Challenge Lambdas + SNS SMS).
  * `verifyCitizenOtp(sessionToken: string, otpCode: string): Promise<AuthTokenDto>` — Calls `RespondToAuthChallengeCommand`, ensures citizen profile exists in DynamoDB (`PK=USER#<sub_uuid>, SK=PROFILE`) with hashed phone (`SHA-256`) and `reputationScore = 100`.
  * `loginOfficer(email: string, password: string, mfaCode?: string): Promise<OfficerAuthDto>` — Authenticates against Officer Cognito User Pool; extracts custom claims `custom:role`, `custom:deptCode`, `custom:officeId` (clean code like `MUM_KW` or `ALL_OFFICES` — never prefix with `OFFICE#`), `custom:districtCode`.
* **`JwtAuthorizerHandler.handler(event: APIGatewayRequestAuthorizerEventV2)`:**
  * Leaves `/v1/auth/*` and `/v1/public/*` unauthenticated; verifies RS256 signature via `CognitoJwtVerifier.create(...)` on all protected routes.
  * Injects `context: { userId, role, deptCode, officeId, districtCode }` into API Gateway request context so downstream services never re-parse JWTs.
  * **Route Guard:** Rejects `/v1/admin/*` if `role !== 'ADMIN'`; rejects `/v1/workforce/*` if `role === 'CITIZEN'`; rejects `POST /v1/voting/*/vote` if `role !== 'CITIZEN'`.
* **Env Vars:** `CITIZEN_USER_POOL_ID`, `OFFICER_USER_POOL_ID`, `DYNAMO_TABLE_NAME`, `PHONE_HASH_SALT`.

---

### Service 2: Media Ingestion & Async Video Transcoding (`media-service`)
* **Stack:** **Node.js 20 (TypeScript)** (Presigner API) + **Python 3.11** (FFmpeg Transcoder & Keyframe Worker).
* **Why Split:** Presigning needs ultra-fast API response (`<50ms` in Node); heavy media processing runs asynchronously in Python with `ffmpeg` binary so API Gateway's 6MB limit and 29s timeout are never hit.

#### Package Structure
```text
media-service/
├── api-presigner-ts/
│   └── src/
│       ├── controller/mediaController.ts
│       ├── service/ (interfaces/IMediaPresignService.ts, impl/S3MediaPresignServiceImpl.ts)
│       ├── repository/ (interfaces/IMediaTrackingRepo.ts, impl/DynamoMediaRepoImpl.ts)
│       ├── pojo/ (req/MediaPresignReq.ts, res/MediaPresignRes.ts, res/MediaStatusRes.ts)
│       └── util/streamValidationUtil.ts
└── video-worker-py/
    ├── handler.py                         # SQS / S3 ObjectCreated Lambda entrypoint
    ├── service/
    │   ├── interfaces/video_processor_interface.py
    │   ├── impl/ffmpeg_video_processor.py # Handles BOTH VIDEO (FFmpeg) and IMAGE (EXIF strip -> WebP)
    │   └── helper/exif_sanitizer.py
    └── repository/
        ├── interfaces/media_storage_interface.py
        └── impl/s3_dynamo_media_repo.py
```

#### Interfaces & Method Logic
* **`IMediaPresignService.generateUploadUrl(req: MediaPresignDto)`:**
  1. Validates `captureMode === "ENVIRONMENT_CAMERA"` (throws `MEDIA_GALLERY_UPLOAD_BLOCKED` 400 otherwise).
  2. If `mediaType === "VIDEO"`, enforces `durationSeconds <= 15.0` and `fileSizeBytes <= 26_214_400` (25MB). If `"IMAGE"`, enforces `<= 2_097_152` (2MB).
  3. Generates `trackingId = "med_trk_" + uuid()`.
  4. Saves pending record `PK=MEDIA#<trackingId>, SK=META` (`status="PENDING_UPLOAD"`, `gps`, `capturedBy`).
  5. Returns `getSignedUrl(s3, PutObjectCommand)` with `Expires: 180` pointing to `s3://jansetu-media-raw/raw/{type}/{trackingId}.{ext}`.
* **`IMediaPresignService.getMediaStatus(trackingId: string)` (`GET /v1/media/{trackingId}`):**
  * Returns `{ trackingId, status: "PENDING_UPLOAD" | "PROCESSING" | "READY" | "FAILED", mediaType, processedUrl, thumbnailUrl, keyframeKeys[] }`. PWA polls briefly (`500ms` interval, up to `6s` for videos) before calling `preview-routing`.
* **`FFmpegVideoProcessor.process_raw_object(raw_s3_key: str)` (Python Worker):**
  * **If `raw/IMAGE/*`:** Strips EXIF metadata, optimizes to `.webp`, uploads to `s3://jansetu-media-processed/images/{trackingId}.webp`, sets `status="READY"` (`processedUrl`, `thumbnailUrl`, `keyframeKeys=[processedUrl]`).
  * **If `raw/VIDEO/*`:**
    1. Downloads raw video to `/tmp/raw.webm`.
    2. Runs `ffmpeg -i /tmp/raw.webm -vf scale=-2:720 -c:v libx264 -preset fast -crf 28 -map_metadata -1 /tmp/out.mp4` (`-map_metadata -1` strips device serial/PII EXIF!).
    3. Extracts thumbnail at `t=00:00:01` as `.webp`.
    4. Extracts **1 fps keyframes (max 5 frames)** to `/tmp/kf_%d.jpg` and uploads to `s3://jansetu-media-processed/keyframes/{trackingId}/`.
    5. Updates DynamoDB `status="READY"`, `processedUrl`, `thumbnailUrl`, `keyframeKeys[]`, and emits `media.ready` event to EventBridge.
* **Env Vars:** `RAW_BUCKET`, `PROCESSED_BUCKET`, `DYNAMO_TABLE_NAME`, `EVENT_BUS_NAME`.

---

### Service 3: AI Perception & Timeline Prediction Gateway (`ai-gateway-service`)
* **Stack:** **Python 3.11 + FastAPI + Mangum + Pydantic v2 + `boto3` (Bedrock & Rekognition) + `google-genai`**.

#### Package Structure
```text
ai-gateway-service/
├── app/
│   ├── main.py                            # FastAPI app + Mangum Lambda handler
│   ├── controller/ai_controller.py        # POST /internal/v1/ai/analyze
│   ├── service/
│   │   ├── interfaces/ai_gateway_interface.py
│   │   ├── impl/ai_gateway_impl.py        # 6-stage pipeline orchestrator
│   │   └── helper/
│   │       ├── guardrails_helper.py       # Rekognition moderation + non-civic filter
│   │       ├── msi_router_helper.py       # Bedrock Claude 3 Haiku -> Gemini Flash failover
│   │       └── timeline_predictor.py      # Dynamic SLA hours formula
│   ├── repository/
│   │   ├── interfaces/semantic_cache_interface.py
│   │   └── impl/dynamo_semantic_cache_repo.py # Caches category/timeline by visual hash/embedding
│   ├── pojo/ (req/ai_analyze_req.py, res/ai_analyze_res.py)
│   └── dto/ai_perception_dto.py
```

#### Interfaces & Exact Pipeline Logic
* **`IAiGatewayService.analyze_civic_media(dto: AiAnalyzeRequestDto) -> AiPerceptionResultDto`:**
  1. **Stage 1 — Input Guardrails (`GuardrailsHelper.moderate_and_validate`):**
     * Calls `rekognition.detect_moderation_labels()` on image or keyframe[0]. Blocks NSFW/violence immediately.
     * Calls `rekognition.detect_labels(MaxLabels=15, MinConfidence=65)`. If labels contain `Selfie`, `Food`, `Document`, `Screenshot` and zero outdoor/infrastructure labels (`Road`, `Asphalt`, `Water`, `Trash`, `Street`, `Pole`, `Pipe`), raises `NON_CIVIC_IMAGE_REJECTED` (400).
  2. **Stage 2 — Semantic Cache (`SemanticCacheRepo.lookup`):**
     * Computes perceptual hash / Titan embedding of image. If similarity $\ge 0.94$ in cache (`TTL = 24h`), returns cached `{departmentCode, departmentName, subcategory, baselineHours}` saving LLM cost.
  3. **Stage 3 — MSI Model Gateway & Department/Asset Predictor (`MsiRouterHelper.classify_with_failover`):**
     * Accepts either 1 photo OR batched `keyframeUrls[]` (3–5 frames for video motion analysis) + optional citizen text/description + optional `reverseGeocodedAddress`.
     * Invokes **Primary:** AWS Bedrock `anthropic.claude-3-haiku-20240307-v1:0` with strict Pydantic-enforced JSON prompt returning:
       * `departmentCode` (`RD|WS|DS|EL|SW|EN`) & `departmentName` (e.g., `"Roads & Bridges Department"`)
       * `subcategory` (e.g., `"Deep Pothole"` vs `"Transformer Feeder Sparking"`)
       * `infrastructureAssetHint` (`MUNICIPAL_STREET`, `NATIONAL_HIGHWAY`, `STATE_HIGHWAY`, `RURAL_VILLAGE_ROAD`, `DISCOM_HT_GRID`, `MUNICIPAL_STREETLIGHT`, `RURAL_WATER_SCHEME`)
       * `predictedOfficeType` (e.g., `"NHAI Project Implementation Unit"` vs `"Municipal Ward Office"` vs `"MSEDCL Sub-Division"` vs `"Gram Panchayat / ZP Rural Works"`)
       * `aiRoutingReasoning` (1-sentence human explanation shown in UI), `severity` (`CRITICAL|HIGH|MEDIUM|LOW`), `confidence` (0.0–1.0), `visualScale` (`SMALL|MEDIUM|LARGE_INFRA`).
     * **Circuit Breaker Failover:** On `ThrottlingException`, `ServiceUnavailableException`, or timeout `> 4.0s`, automatically fails over to `google-genai` (`gemini-2.0-flash`) with identical prompt & Pydantic parser.
  4. **Stage 4 — AI Geographic Office Fallback (`predict_fallback_office`):**
     * Triggered when `gis-service` coordinates fall outside bundled pilot polygons (e.g., judge testing outside pre-seeded Mumbai/Satara GeoJSON areas).
     * Uses `{ lat, lng, reverseGeocodedAddress, departmentCode, infrastructureAssetHint, predictedOfficeType }` to predict the exact local **Department Name** and **Responsible Office Name** (e.g., `"Ward S Municipal Office, Powai — Roads Division"`), tagged `resolutionSource = "AI_GEO_FALLBACK"` so live demos never break anywhere in India!
  5. **Stage 5 — Dynamic Timeline Predictor (`TimelinePredictor.predict_hours`):**
     * Computes `aiEstimatedHours = BASELINE[categoryCode][severity] * SCALE_MULT[visualScale] * JURISDICTION_MULT[hierarchyType]`.
     * Example outputs: `DS-01` Open Manhole (`CRITICAL`) $\rightarrow$ `4` hours; `SW-01` Garbage (`MEDIUM`) $\rightarrow$ `12` hours; `RD-01` Pothole (`HIGH`) $\rightarrow$ `48` hours; `RD-02` Road Cave-in (`LARGE_INFRA`) $\rightarrow$ `288` hours (12 days).
* **Env Vars:** `BEDROCK_MODEL_ID`, `GEMINI_API_KEY`, `DYNAMO_CACHE_TABLE`, `FALLBACK_TIMEOUT_SEC=4.0`.

---

### Service 4: Spatial & Jurisdiction Routing Service (`gis-service`)
* **Stack:** **Node.js 20 (TypeScript) + `@turf/turf` + `ngeohash`**.

#### Package Structure
```text
gis-service/
├── data/
│   ├── urban_wards.geojson                # Municipal Ward boundaries (e.g., BMC KW, L, FS)
│   ├── rural_blocks.geojson               # Taluka/Block & Gram Panchayat polygons
│   ├── highways_nhai_pwd.geojson          # National & State Highway buffer corridors
│   └── office_directory.json              # District + Dept + Office -> DeptHead & OfficeHead IDs
├── src/
│   ├── controller/gisController.ts
│   ├── service/ (interfaces/IGisService.ts, impl/TurfGisServiceImpl.ts)
│   ├── repository/ (interfaces/ISpatialRepo.ts, impl/GeoJsonSpatialRepoImpl.ts)
│   ├── pojo/ (req/GisResolveReq.ts, res/GisResolveRes.ts)
│   └── util/geohashUtil.ts
```

#### Interfaces & Method Logic
* **`IGisService.resolveCoordinates(lat: number, lng: number, deptCode: string, aiAssetHint?: string): Promise<JurisdictionDto>`:**
  1. Creates Turf `point([lng, lat])`.
  2. **Rural vs Urban Detection:** Runs `booleanPointInPolygon(pt, feature)` over `urban_wards.geojson`. If matched $\rightarrow$ `hierarchyType = "URBAN"`, extracts `districtCode`, base `officeCode` (e.g., `KW`), `mlaConstituency`, `mpConstituency`. Otherwise checks `rural_blocks.geojson` $\rightarrow$ `hierarchyType = "RURAL"`, extracts `districtCode` (e.g., `SAT`), base `officeCode` (e.g., `PH`), `gramPanchayat`. If neither matches, returns `{ territoryMatched: false }` so `issue-core-service` invokes AI Geographic Office Fallback!
  3. **Non-Uniform Department $\rightarrow$ Office Override Rules:** Because offices differ by department within the same district:
     * **Roads (`RD`):** Checks `pointToLineDistance(pt, highwayLine, { units: 'meters' }) <= 25` OR `aiAssetHint === 'NATIONAL_HIGHWAY'`. If on NH-48 $\rightarrow$ overrides `officeCode = "NH48"` (NHAI PIU) instead of Municipal Ward! If Rural Highway $\rightarrow$ PWD Sub-Division instead of Gram Panchayat.
     * **Electricity (`EL`):** If `aiAssetHint === 'DISCOM_HT_GRID'` (transformer/feeder spark) $\rightarrow$ maps `officeCode` to `EL_SUBDIV` (MSEDCL / Adani Utility Sub-Division) instead of Municipal Ward Electrical Cell.
  4. **Office & Dual-Head Resolution:** Looks up `(districtCode, officeCode, deptCode)` in `office_directory.json` (or DynamoDB `CONFIG#OFFICE`) to return `departmentName`, `officeId`, `officeName`, `officeHeadUserId`, `deptHeadUserId`, `resolutionSource = "GIS_EXACT"`, and social media handles (`@dept`, `@mla`, `@corporator`, `@minister`).
  5. Computes `geohash5 = ngeohash.encode(lat, lng, 5)` for spatial indexing.

---

### Service 5: Civic Issue Core & Lifecycle Service (`issue-core-service`)
* **Stack:** **Node.js 20 (TypeScript) + AWS SDK v3 (`@aws-sdk/lib-dynamodb`, `@aws-sdk/client-eventbridge`)**.

#### Package Structure
```text
issue-core-service/
├── src/
│   ├── controller/issueController.ts
│   ├── service/
│   │   ├── interfaces/IIssueService.ts
│   │   ├── impl/IssueServiceImpl.ts
│   │   └── helper/ (SemanticIdHelper.ts, DuplicateClusterHelper.ts)
│   ├── repository/ (interfaces/IIssueRepository.ts, impl/DynamoIssueRepositoryImpl.ts)
│   ├── http/ (AiGatewayClient.ts, GisServiceClient.ts)
│   ├── pojo/ (req/IssueCreateReq.ts, res/IssueRes.ts)
│   ├── dto/IssueDto.ts
│   ├── entity/IssueMasterEntity.ts
│   └── constant/IssueStatusEnum.ts
```

#### Key Method Logic
* **`SemanticIdHelper.generate(district: string, office: string, dept: string): Promise<string>`:**
  * Executes atomic DynamoDB `UpdateCommand` on `PK = COUNTER#${district}-${office}-${dept}-${year}, SK = SEQ` with `UpdateExpression: "ADD seq :inc"`, `ReturnValues: "UPDATED_NEW"`.
  * Formats 4-digit zero-padded string: `${district}-${office}-${dept}-${year}-${String(seq).padStart(4, '0')}` (e.g., `MUM-KW-RD-2026-0042`).
* **`IssueServiceImpl.previewRouting(mediaTrackingId, lat, lng, description, reverseAddress)` (`POST /v1/issues/preview-routing`):**
  * Waits/verifies `MEDIA#<trackingId>` is `READY` (returns `202 MEDIA_STILL_PROCESSING` if FFmpeg hasn't finished yet).
  * Calls `AiGatewayClient.analyze(...)`, caches the AI payload directly onto `MEDIA#<trackingId>` (`aiCachedPerception`) so final submission skips duplicate LLM billing, calls `GisServiceClient.resolve(...)`, and returns `{ departmentCode, departmentName, officeName, hierarchyType, resolutionSource, aiRoutingReasoning, aiEstimatedHours, confidence, duplicateCandidate }`.
* **`IssueServiceImpl.reportIssue(dto: IssueCreateDto, userId: string)`:**
  1. Loads cached `aiCachedPerception` from `MEDIA#<dto.mediaTrackingId>` (only invokes `AiGatewayClient.analyze` if uncached). If `dto.citizenCategoryOverride` differs from AI `departmentCode`, uses the overridden `departmentCode`, clears incompatible road asset hints (e.g., `NATIONAL_HIGHWAY` if switched to `WS`), and recalculates `aiEstimatedHours`.
  2. Calls `GisServiceClient.resolve(dto.lat, dto.lng, departmentCode, effectiveAssetHint)` $\rightarrow$ gets `hierarchyType`, `districtCode`, `officeCode`, `officeId` (clean code like `MUM_KW`), `officeName`, `deptHeadId`, `officeHeadId`, `geohash5`, `territoryMatched`. If `!territoryMatched`, invokes `AiGatewayClient.predictFallbackOffice(...)` (`resolutionSource = "AI_GEO_FALLBACK"`).
  3. **Duplicate Check (30m Radius):** Queries `GSI-2` (`PK = GEO#${geohash5}`) for active non-closed statuses (`status NOT IN ['CLOSED', 'DISCARDED']`) & matching `departmentCode`. Filters exact `haversineMeters <= 30`. If found and `!dto.forceNewIssue`, returns `409 Conflict` with `{ duplicateFound: true, existingIssue }`.
  4. Generates `semanticIssueId`. Sets `aiDeadlineAt = now + aiEstimatedHours * 3600`.
  5. Writes 3 items in a DynamoDB `TransactWriteCommand`:
     * `PK=ISSUE#${semanticId}, SK=METADATA` (`status="REPORTED"`, `GSI1_PK=DEPT#${deptCode}#${districtCode}`, `GSI1_SK=REPORTED#${now}`, `GSI2_PK=GEO#${geohash5}`, `GSI2_SK=${deptCode}#REPORTED`, **sparse SLA index** `GSI3_PK=SLA#PENDING`, `GSI3_SK=${aiDeadlineAt}`).
     * `PK=ISSUE#${semanticId}, SK=OFFICE_INDEX` (`GSI1_PK=OFFICE#${officeId}`, `GSI1_SK=${deptCode}#REPORTED#${now}` — allows `OFFICE_HEAD` to query all departments in their office without colliding with `DEPT_HEAD` on `GSI-1`!).
     * `PK=ISSUE#${semanticId}, SK=SUPPORT#${userId}` (`ConditionExpression: "attribute_not_exists(SK)"`).
  6. Publishes `issue.reported` event to EventBridge (carrying `deptHeadId`, `officeHeadId`, `aiDeadlineAt`, `semanticIssueId`).
* **`IssueServiceImpl.addSupport(semanticId: string, userId: string)`:**
  * Writes `PK=ISSUE#${semanticId}, SK=SUPPORT#${userId}` with `ConditionExpression: "attribute_not_exists(SK)"` (prevents double +1). Atomically increments `supportCount` on `METADATA`. If `supportCount >= 50`, bumps priority to `CRITICAL`.

---

### Service 6: Workforce, Geofencing & Red Flag Service (`workforce-service`)
* **Stack:** **Java 21 + Spring Boot 3.3 (AWS Lambda Web Adapter + AWS Lambda SnapStart) + Spring Security** *(enforcing `com.jansetu.workforce` 3-layer packaging structure)*.

#### Package Structure
```text
workforce-service/
├── src/main/java/com/jansetu/workforce/
│   ├── controller/WorkforceController.java
│   ├── service/
│   │   ├── interfaces/IWorkforceService.java
│   │   ├── impl/WorkforceServiceImpl.java
│   │   └── helper/ (HaversineGeofenceHelper.java, RoleIsolationHelper.java)
│   ├── repository/ (interfaces/IWorkforceRepository.java, impl/DynamoWorkforceRepoImpl.java)
│   ├── pojo/ (req/DelegateReq.java, req/RedFlagReq.java, req/ResolveReq.java, res/InboxRes.java, res/TeamOfficerRes.java)
│   ├── dto/ (WorkOrderDto.java, UserRoleClaimsDto.java)
│   ├── entity/ (RedFlagEntity.java, DelegationEntity.java)
│   ├── constant/ErrorCodeEnum.java
│   ├── exception/ (GlobalExceptionHandler.java, GeofenceException.java, CrossDeptException.java)
│   └── util/HaversineUtil.java
```

#### Critical Methods & Business Rules
* **`getDepartmentInbox(claims, filter)`:**
  * **Strict Isolation:** If `claims.role == DEPT_HEAD`, queries `GSI-1` with `GSI1_PK = DEPT#${claims.deptCode}#${claims.districtCode}`. If `claims.role == OFFICE_HEAD`, queries `GSI-1` on `OFFICE_INDEX` items with `GSI1_PK = OFFICE#${claims.officeId}` (filtering optional `deptCode` / `status` prefix on `GSI1_SK`). If `claims.role == FIELD_JE`, filters `delegatedTo == claims.userId`. **Rejects any query parameter attempting to read another department with `403 CROSS_DEPARTMENT_FORBIDDEN`.**
  * Sets `viewedAt = now` on first view by Dept Head or Office Head (canceling the 24h unviewed neglect trigger!).
* **`getSubordinateEngineers(claims)` (`GET /v1/workforce/team`):**
  * Returns the eligible `FIELD_JE` roster matching `claims.deptCode` and (if `OFFICE_HEAD`) `claims.officeId` from `office_directory.json` / `USER#*` profiles to populate the delegation dropdown.
* **`delegateIssue(req, claims)`:**
  * Validates `claims.role` is `DEPT_HEAD` or `OFFICE_HEAD` and issue belongs to their department/office.
  * Verifies `assigneeOfficerId` belongs to the same `deptCode`. Updates both `METADATA` & `OFFICE_INDEX` (`WORK_ASSIGNED`) and emits `work.delegated` event.
* **`flagIssueAsFraudulent(req, claims)`:**
  * Verifies officer belongs to the **assigned department** of the issue (`claims.deptCode.equals(issue.deptCode)`). Cross-department flagging throws `403`.
  * Validates `onSiteProofMediaTrackingId` exists and was captured live at site ($\le 50\text{m}$).
  * Updates `METADATA` & `OFFICE_INDEX` to `RED_FLAGGED`, **removes sparse `GSI3_PK`/`GSI3_SK` (`SLA#PENDING`)**, saves `RedFlagEntity` (`GSI1_PK = ADMIN#FRAUD_QUEUE`, `GSI1_SK = PENDING#${now}`), and emits `work.redflagged`.
* **`submitResolution(req, claims)`:**
  * Verifies officer belongs to the department hierarchy (`DEPT_HEAD`, `OFFICE_HEAD`, or `FIELD_JE`).
  * **Geofence Check:** `double dist = HaversineUtil.metersBetween(issue.lat, issue.lng, req.officerLat, req.officerLng)`. If `dist > 30.0`, throws `GeofenceException` (`403 GEOFENCE_DISTANCE_EXCEEDED`).
  * Verifies `mediaTrackingId` is live-camera captured (photo or $\le 15\text{s}$ video).
  * Transitions `METADATA` + `OFFICE_INDEX` $\rightarrow$ `PENDING_CITIZEN_VOTE`, **removes sparse `GSI3_PK`/`GSI3_SK`** (stops SLA breach tweets while voting!), sets `citizenVotingDeadline = now + VOTING_WINDOW_SECONDS` (default `172800` / `45` demo), schedules EventBridge one-shot timer, and emits `resolution.submitted`.
* **Admin Endpoints (`AdminController` inside `workforce-service`):**
  * `discardFakeIssue(semanticId, reason)`: Requires `role == ADMIN`. Sets `status = DISCARDED` on `METADATA` & `OFFICE_INDEX`, ensures `GSI3_PK` removed, marks `RED_FLAG` `GSI1_SK = DISCARDED#${now}`, decrements reporter `reputationScore`, emits `issue.purged` so Map service removes pin.
  * `dismissRedFlag(semanticId, notes)`: Requires `role == ADMIN`. Reverts status to `WORK_IN_PROGRESS`, re-attaches `GSI3_PK = SLA#PENDING`, logs audit warning against flagging officer.

---

### Service 7: Democratic Citizen Verification & Voting Service (`voting-service`)
* **Stack:** **Node.js 20 (TypeScript) + AWS SDK v3 DynamoDB + Amazon EventBridge Scheduler**.

#### Package Structure
```text
voting-service/
├── src/
│   ├── controller/votingController.ts     # GET ballot, POST vote + EventBridge timer handler
│   ├── service/ (interfaces/IVotingService.ts, impl/VotingServiceImpl.ts)
│   ├── repository/ (interfaces/IVotingRepository.ts, impl/DynamoVotingRepoImpl.ts)
│   ├── pojo/ (req/CastVoteReq.ts, res/BallotRes.ts, res/VoteReceiptRes.ts)
│   └── dto/VoteOutcomeDto.ts
```

#### Interfaces & Method Logic
* **`castVote(semanticId: string, claims: UserClaimsDto, vote: "YES_FIXED" | "STILL_BROKEN")`:**
  1. Enforces `claims.role === "CITIZEN"` (throws `403 CITIZEN_ROLE_REQUIRED` if an officer attempts to vote on repairs).
  2. Checks `issue.status === "PENDING_CITIZEN_VOTE"` and `now <= issue.citizenVotingDeadline`.
  3. Executes DynamoDB `TransactWriteCommand`:
     * Put `PK=ISSUE#${semanticId}, SK=VOTE#${claims.userId}` with `ConditionExpression: "attribute_not_exists(SK)"` (guarantees 1-citizen-1-vote; duplicate throws `409 DUPLICATE_VOTE_BLOCKED`).
     * Update `METADATA`: `ADD citizenVotesYes :1` (or `citizenVotesNo :1`).
* **`evaluateVotingOutcome(semanticId: string)` (Triggered by EventBridge at `t + VOTING_WINDOW_SECONDS`):**
  1. Reads `yes = issue.citizenVotesYes`, `no = issue.citizenVotesNo`, `total = yes + no`, and env var `MIN_QUORUM = Number(process.env.VOTE_MIN_QUORUM || 1)` (`1` for hackathon demo, `2` for production).
  2. **Zero votes (`total === 0`):** Auto-closes as `CLOSED` (`autoVerified: true`), updates `OFFICE_INDEX`, keeps `GSI3_PK` removed, emits `vote.concluded` (`outcome: "CLOSED"`) $\rightarrow$ removed from map.
  3. **Quorum & Majority Rule:** Computes `approvalRate = (yes / total) * 100`.
     * **If `approvalRate > 50.0 && total >= MIN_QUORUM`:** Transitions `METADATA` & `OFFICE_INDEX` $\rightarrow$ `CLOSED`. Emits `vote.concluded` (`outcome: "CLOSED"`) $\rightarrow$ **permanently removed from active map**.
     * **Else (`approvalRate <= 50.0` or majority rejected):** Transitions `METADATA` & `OFFICE_INDEX` $\rightarrow$ `REOPENED`, resets `aiDeadlineAt = now + aiEstimatedHours * 3600`, **re-attaches sparse `GSI3_PK = "SLA#PENDING"`, `GSI3_SK = String(newAiDeadlineAt)`**, emits `vote.concluded` (`outcome: "REOPENED"`) $\rightarrow$ **stays on active map in flashing red** & alerts Dept Head + Office Head.
* **Env Vars:** `DYNAMO_TABLE_NAME`, `EVENT_BUS_NAME`, `VOTING_WINDOW_SECONDS=172800`, `VOTE_MIN_QUORUM=1`.

---

### Service 8: Notification & Tier-4 Social Media Escalation (`notification-social-service`)
* **Stack:** **Python 3.11 AWS Lambda + `boto3` (SNS, EventBridge) + `tweepy` (Twitter/X API v2) + `requests` (Facebook Graph API)**.

#### Package Structure
```text
notification-social-service/
├── src/
│   ├── handlers/
│   │   ├── event_consumer.py              # Consumes issue.reported, work.delegated, vote.concluded
│   │   └── sla_breach_scanner.py          # Triggered by EventBridge (24h unviewed & AI deadline)
│   ├── service/
│   │   ├── interfaces/ (notification_interface.py, social_escalator_interface.py)
│   │   ├── impl/ (sns_notification_impl.py, social_escalator_impl.py)
│   │   └── helper/template_builder.py     # Multilingual EN/HI/MR SMS & Tweet formatter
│   ├── repository/ (interfaces/escalation_repo.py, impl/dynamo_escalation_repo.py)
│   └── http/ (twitter_client.py, facebook_client.py)
```

#### Interfaces & Method Logic
* **`SnsNotificationImpl.handle_issue_reported(event)`:**
  * **Dual-Target Routing:** Looks up phone/email/push tokens for **ONLY** `event.deptHeadUserId` AND `event.officeHeadUserId`. Sends SMS/Push to both. **Never** broadcasts to ground JEs on initial intake.
  * Schedules 2 EventBridge one-shot timers:
    1. `t + SLA_UNVIEWED_SECONDS` (`86400` default / `45` demo): Unviewed Neglect Check.
    2. `aiDeadlineAt`: AI SLA Breach Check.
* **`SocialEscalatorImpl.evaluate_and_escalate(semantic_id: str, trigger_type: str)`:**
  1. Checks global kill-switch in DynamoDB (`PK=CONFIG#GLOBAL, SK=SOCIAL_KILL_SWITCH`). If `paused == true`, aborts cleanly.
  2. Checks idempotency & status: aborts if `status in ['PENDING_CITIZEN_VOTE', 'CLOSED', 'DISCARDED', 'RED_FLAGGED']` OR conditional DynamoDB claim fails (`ConditionExpression: "attribute_not_exists(socialTrigger_" + trigger_type + ")"` — prevents double-tweeting on EventBridge/SQS retries!).
  3. Checks rate-limit token bucket (`max 10 posts/hour/district`).
  4. **Unviewed Check:** Triggers if `issue.viewedAt is None` and `status == 'REPORTED'`.
  5. **AI Deadline Check:** Triggers if `status in ['REPORTED', 'WORK_ASSIGNED', 'WORK_IN_PROGRESS', 'REOPENED']` and `now >= aiDeadlineAt`.
  6. Resolves handles (`@deptHandle`, `@commissionerHandle`, `@mlaHandle`, `@corporatorHandle`, `@ministerHandle`) from Jurisdiction Directory.
  7. Downloads `before_thumbnail` (or photo) from S3, uploads media via `tweepy.API.media_upload()`, posts tweet via `tweepy.Client.create_tweet()`, and saves `socialMediaPostUrl` to DynamoDB (`PK=ISSUE#<id>, SK=SOCIAL#<ts>`).
* **Env Vars:** `TWITTER_API_KEY`, `TWITTER_API_SECRET`, `TWITTER_ACCESS_TOKEN`, `TWITTER_ACCESS_SECRET`, `FB_PAGE_TOKEN`, `SNS_TOPIC_ARN`, `SLA_UNVIEWED_SECONDS=86400`.

---

### Service 9: Public Map & Accountability Analytics Service (`analytics-map-service`)
* **Stack:** **Node.js 20 (TypeScript) + `supercluster` + AWS Lambda + CloudFront**.

#### Package Structure
```text
analytics-map-service/
├── src/
│   ├── controller/publicMapController.ts  # GET /v1/public/map/pins, GET /v1/public/scoreboard
│   ├── service/ (interfaces/IMapService.ts, impl/SuperclusterMapServiceImpl.ts)
│   ├── repository/ (interfaces/IAnalyticsRepo.ts, impl/DynamoAnalyticsRepoImpl.ts)
│   └── pojo/res/ (GeoJsonMapRes.ts, ScoreboardRes.ts)
```

#### Key Logic
* **`getActiveMapPins(bbox: [minLng, minLat, maxLng, maxLat], zoom: number, categoryFilter?: string)`:**
  * Queries DynamoDB `GSI-2` for geohash cells covering `bbox`.
  * **Strict Active-Only Filter:** Drops any item where `status === 'CLOSED' || status === 'DISCARDED'`.
  * Includes `redFlagBadge: true` for `RED_FLAGGED` items; `flashingRed: true` for `REOPENED`.
  * Runs `Supercluster({ radius: 40, maxZoom: 16 }).load(features).getClusters(bbox, zoom)`.
  * Returns GeoJSON with `Cache-Control: public, max-age=15` so CloudFront absorbs traffic bursts.

---

## Part 3: Cross-Service Observability & 3-Sprint Integration Checklist

### Shared SRE & Observability Contract (Zero-Cost CloudWatch + AWS X-Ray)
Every Lambda service (Node.js, Python, Java) MUST implement these 3 rules:
1. **Correlation ID:** Read `X-Correlation-ID` from API Gateway request headers (or generate a UUID if invoked via EventBridge/SQS) and echo it in `metadata.correlationId` of every Universal REST Response Envelope.
2. **Structured JSON Logging:** Log one JSON line per operation (`{ correlationId, service, semanticIssueId, route, latencyMs, status }`) to stdout so **CloudWatch Logs Insights** can filter traces at \$0 cost (with **7-day log retention** configured in SAM).
3. **AWS X-Ray Instrumentation:** Enable `Tracing: Active` in `infra/template.yaml` Globals and wrap SDK clients (`aws-xray-sdk-core` in Node.js, `aws-xray-sdk` in Python) so end-to-end latency waterfalls appear automatically in AWS X-Ray.

### 3-Member Integration Checklist (Aligned to Team Execution Plan)

1. **Step Zero (Shared Foundation First — Nov 25):** Deploy the single DynamoDB table (`JanSetuMasterTable` with `GSI-1`, `GSI-2`, `GSI-3`), S3 buckets (`raw` & `processed` with CORS), Cognito Pools, EventBridge Bus + SQS/DLQ, Base HTTP API Gateway, and CloudWatch/X-Ray alarms using one shared AWS SAM template (`infra/template.yaml`).
2. **Parallel Coding Across 3 E2E Pipeline Sprints (Nov 26 – Nov 29):**
   * **Member A** builds `jansetu-web` (Citizen Map, Camera/Video Capture, AI Preview Card, Voting Player, Scoreboard), `analytics-map-service`, and `voting-service`.
   * **Member B** builds `iam-service`, `gis-service`, `issue-core-service`, `workforce-service` (Java 21 Spring Boot + SnapStart), plus `OfficerPortalPage.tsx` and `AdminFraudQueuePage.tsx` inside `jansetu-web`.
   * **Member C** builds `media-service` (Presigner + FFmpeg worker), `ai-gateway-service` (Rekognition + Bedrock/Gemini + Dept/Office Predictor), and `notification-social-service` (Dual-Head SNS + Tier-4 Auto-Tweet + CloudWatch SRE verification).
3. **Final Demo & Submission (Nov 30):** Verify Amplify live build over 4G on Android Chrome, confirm zero DLQ errors, seed realistic Urban (Mumbai) and Rural (Satara) Ward/Block polygons + officer accounts, and record the end-to-end live-camera-to-dual-approval demo.
