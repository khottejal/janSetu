# JanSetu — Low-Level Design (LLD) & REST API Specification

> **Document Version:** 2.0 (Locked Single-Path Blueprint Edition)  
> **Architecture Pattern:** 3-Layer Architecture (`Controller -> Service Interface/Impl -> Repository Interface/Impl`)  
> **Communication Style:** RESTful API Guidelines (RFC 7231, Roy Fielding Principles) + Amazon EventBridge + SQS  
> **Locked Stack Policy:** Strictly **Service-Wise Build Blueprint ($0.00/mo AWS Free Tier Serverless)** — `Node.js 20 TS`, `Python 3.11`, `Java 21 Spring Boot (SnapStart)`, `DynamoDB Single-Table (JanSetuMasterTable)`, `S3`, `Bundled GeoJSON (@turf/turf)`, `Cognito`. Strict Model Separation (`POJO -> DTO -> Entity`).

---

## 1. Layered Application Architecture & Design Standards

Following the **3-Layer Architecture** and packaging instructions, all backend microservices are structured with strict separation of concerns. Business logic is strictly prohibited inside Controllers and Repositories.

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                               3-LAYER ARCHITECTURAL FLOW                               │
└────────────────────────────────────────────────────────────────────────────────────────┘

       [HTTP / REST Client] 
                │ (JSON API Request)
                ▼
  ┌───────────────────────────┐
  │     CONTROLLER LAYER      │  • API entry points (HTTP handlers / @RestController)
  │   (.controller package)   │  • Request validation (Pydantic / Zod / @Valid)
  └─────────────┬─────────────┘  • Invokes Service ONLY via Service Interface
                │ (POJO -> DTO)
                ▼
  ┌───────────────────────────┐
  │       SERVICE LAYER       │  • Core business logic, workflows, state machine
  │    (.service package)     │  • Domain rules (Geofence <=30m, >50% vote threshold)
  │    (interfaces / impl)    │  • Invokes Repository ONLY via Repository Interface
  └─────────────┬─────────────┘  • Coordinates external helpers, AI, & EventBridge
                │ (DTO -> Entity)
                ▼
  ┌───────────────────────────┐
  │     REPOSITORY LAYER      │  • Database persistence & atomic operations
  │   (.repository package)   │  • DynamoDB (JanSetuMasterTable), S3, or Bundled GeoJSON
  │    (interfaces / impl)    │  • Pure data access; zero business rules
  └─────────────┬─────────────┘
                │
                ▼
        [(Serverless Data Tier)]
```

### 1.1. Model Layer Object Conversion Flow

To prevent leaking database structures to external clients or tightly coupling the API with database schemas, JanSetu mandates a 4-tier model conversion boundary:

```text
Incoming API Request
       ↓
 [POJO.REQ]   (e.g., IssueCreateRequestPojo)
       ↓ (Mapped via explicit Mapper / Pydantic / TypeScript DTO mapper)
   [DTO]      (e.g., IssueDto - carries validated domain data across service layers)
       ↓
  [ENTITY]    (e.g., IssueMasterEntity / DynamoDB Item schema)
       ↓
 [DATA STORE] (DynamoDB JanSetuMasterTable / Amazon S3 / In-Memory GeoJSON)
       ↓
  [ENTITY]    (Database record retrieved)
       ↓
   [DTO]      (Internal service representation)
       ↓
 [POJO.RES]   (e.g., IssueResponsePojo - returned to API client with sanitized fields)
```

---

### 1.2. Base Package Directory Structure (Standard across all Services)

Adapted cleanly per service language (`Node.js 20 TS`, `Python 3.11`, and `Java 21 Spring Boot` for `workforce-service`):

```text
<service-root>/src/ (or com.jansetu.workforce for Service 6)
├── controller/               # REST API / Lambda Handlers (HTTP routing, status codes)
├── service/
│   ├── interfaces/           # Pure Service Interfaces / ABCs defining business contracts
│   ├── impl/                 # Service Implementations containing business logic
│   ├── helper/               # Service-specific helpers (e.g., GeofenceHelper, KeyframeExtractor)
│   └── processor/            # EventBridge / SQS async event workers
├── repository/
│   ├── interfaces/           # Persistence interfaces
│   └── impl/                 # DynamoDB DocumentClient / S3 / Turf GeoJSON implementations
├── pojo/
│   ├── req/                  # Incoming API Request POJOs / schemas (JSON payload binding)
│   └── res/                  # Outgoing API Response POJOs / schemas (Client serialization)
├── dto/                      # Data Transfer Objects (Inter-layer data carriers)
├── entity/                   # DynamoDB Single-Table Item / S3 / GeoJSON schemas
├── constant/                 # Enums, ErrorCodeEnum, AppConstants
├── exception/                # CustomException, GlobalExceptionHandler (@RestControllerAdvice / Middleware)
├── config/                   # Security, DynamoDB Client, AWS SDK Beans
├── http/                     # Outgoing HTTP/AWS SDK clients (Bedrock, Gemini, Tweepy, internal APIs)
└── util/                     # Reusable static utilities (JsonUtil, HaversineUtil, ExifUtil)
```

---

### 1.3. Universal REST API Response Envelope

Every endpoint in JanSetu returns a standardized JSON structure ensuring consistent parsing for the frontend PWA and officer portals.

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Operation completed successfully.",
  "data": { ... },
  "error": null,
  "metadata": {
    "timestamp": "2026-11-24T18:30:00Z",
    "correlationId": "corr-9f8a-42c1-b76e",
    "path": "/v1/issues/MUM-KW-RD-2026-0042",
    "version": "v1"
  }
}
```

#### Error Envelope (when `success = false`):
```json
{
  "success": false,
  "statusCode": 403,
  "message": "Geofence validation failed. Resolution must be captured within 30 meters.",
  "data": null,
  "error": {
    "errorCode": "GEOFENCE_DISTANCE_EXCEEDED",
    "details": "Calculated distance: 412m. Maximum permitted: 30m.",
    "fieldErrors": []
  },
  "metadata": {
    "timestamp": "2026-11-24T18:30:00Z",
    "correlationId": "corr-9f8a-42c1-b76e",
    "path": "/v1/workforce/resolve",
    "version": "v1"
  }
}
```

---

## 2. Low-Level Design (LLD): Backend Services 1–9 (Exact Blueprint Languages)

All 9 backend microservices strictly enforce `Controller -> Service (Interface + Impl) -> Repository (Interface + Impl)` in their locked Service-Wise Build Blueprint runtime (`Node.js 20 TS`, `Python 3.11`, or `Java 21 Spring Boot`).

---

### 2.1. Identity & RBAC Service (`iam-service` — Node.js 20 TS)
* **Responsibilities:** Citizen SMS OTP (`CUSTOM_AUTH`), Officer Login/MFA, and API Gateway Lambda Authorizer injecting `{ userId, role, deptCode, officeId, districtCode }`.
* **Contracts (`src/service/interfaces/IAuthService.ts` & `src/repository/interfaces/IUserProfileRepository.ts`):**
```typescript
export interface IAuthService {
  sendCitizenOtp(phoneNumber: string, locale: string): Promise<OtpSessionDto>;
  verifyCitizenOtp(sessionToken: string, otpCode: string): Promise<AuthTokenDto>;
  loginOfficer(email: string, password: string, mfaCode?: string): Promise<OfficerAuthDto>;
  authorizeRequest(jwtToken: string, routeArn: string): Promise<UserClaimsDto>;
}

export interface IUserProfileRepository {
  upsertCitizenProfile(userUuid: string, phoneHash: string): Promise<UserProfileEntity>;
  findUserById(userUuid: string): Promise<UserProfileEntity | null>;
  adjustReputationScore(userUuid: string, delta: number): Promise<number>;
}
```

---

### 2.2. Media Ingestion & Async Video Transcoding (`media-service` — Node.js 20 TS + Python 3.11 FFmpeg)
* **Responsibilities:** Enforces live camera (`ENVIRONMENT_CAMERA`), issues 180s S3 presigned URLs (photos $\le 2\text{MB}$, video $\le 15\text{s} / 25\text{MB}$), exposes `getMediaStatus(trackingId)` polling so async processing finishes before AI preview, and processes BOTH raw images (EXIF strip $\rightarrow$ WebP) and raw videos (FFmpeg 720p + `.webp` thumb + 1-fps keyframes max 5).
* **Contracts:**
```typescript
// api-presigner-ts/src/service/interfaces/IMediaPresignService.ts
export interface IMediaPresignService {
  generateUploadUrl(req: MediaPresignDto, userId: string): Promise<PresignedUploadResDto>;
  getMediaStatus(trackingId: string): Promise<MediaStatusDto>;
}

// api-presigner-ts/src/repository/interfaces/IMediaTrackingRepo.ts
export interface IMediaTrackingRepo {
  createPendingMedia(entity: MediaMetaEntity): Promise<void>;
  findByTrackingId(trackingId: string): Promise<MediaMetaEntity | null>;
}
```
```python
# video-worker-py/service/interfaces/video_processor_interface.py
class IVideoProcessor(ABC):
    @abstractmethod
    def process_raw_object(self, raw_s3_key: str) -> MediaProcessedDto: ...
    @abstractmethod
    def extract_keyframes(self, local_path: str, max_frames: int = 5) -> list[str]: ...
```

---

### 2.3. AI Perception, Dept/Office Prediction & Timeline Gateway (`ai-gateway-service` — Python 3.11 FastAPI)
* **Responsibilities:** Rekognition moderation & non-civic rejection, DynamoDB TTL perceptual-hash semantic cache, Bedrock Claude 3 Haiku $\leftrightarrow$ Gemini 2.0 Flash failover predicting `departmentCode`, `departmentName`, `infrastructureAssetHint`, `predictedOfficeType`, severity, and dynamic `aiEstimatedHours`, plus Geographic Office Fallback outside pilot polygons.
* **Contracts (`app/service/interfaces/ai_gateway_interface.py`):**
```python
class IAiGatewayService(ABC):
    @abstractmethod
    def analyze_civic_media(self, dto: AiAnalyzeRequestDto) -> AiPerceptionResultDto: ...
    @abstractmethod
    def predict_fallback_office(self, dto: FallbackOfficeReqDto) -> FallbackOfficeDto: ...

class ISemanticCacheRepo(ABC):
    @abstractmethod
    def lookup_by_phash(self, phash: str) -> Optional[SemanticCacheEntity]: ...
    @abstractmethod
    def put_cache_entry(self, phash: str, entry: SemanticCacheEntity, ttl_seconds: int = 86400) -> None: ...
```

---

### 2.4. Spatial & Jurisdiction GIS Service (`gis-service` — Node.js 20 TS + `@turf/turf`)
* **Responsibilities:** In-memory Point-in-Polygon over bundled `urban_wards.geojson` and `rural_blocks.geojson` (`<50ms`), 25m road corridor check (`highways_nhai_pwd.geojson`), non-uniform `(districtCode, deptCode, aiAssetHint)` lookup against `office_directory.json`, and clean `territoryMatched: false` handoff to AI Geo Fallback.
* **Contracts (`src/service/interfaces/IGisService.ts`):**
```typescript
export interface IGisService {
  resolveCoordinates(lat: number, lng: number, deptCode: string, aiAssetHint?: string): Promise<JurisdictionDto>;
}

export interface ISpatialRepo {
  findUrbanWard(lng: number, lat: number): PolygonMatchEntity | null;
  findRuralBlock(lng: number, lat: number): PolygonMatchEntity | null;
  findNearestHighwayCorridor(lng: number, lat: number, toleranceMeters: number): HighwayMatchEntity | null;
  findOfficeByJurisdiction(districtCode: string, officeCode: string, deptCode: string): OfficeDirectoryEntity | null;
}
```

---

### 2.5. Civic Issue Core & Lifecycle Service (`issue-core-service` — Node.js 20 TS)
* **Responsibilities:** Pre-submit AI + GIS routing preview (`previewRouting`), atomic Semantic ID generation (`COUNTER#*`), 30m Haversine duplicate detection on `GSI-2`, transactional issue persistence + `+1 Support`, and `issue.reported` EventBridge publication.
* **Class Contract Diagram & Interfaces:**
```text
┌─────────────────────────────────┐
│     IssueController (TS)        │
├─────────────────────────────────┤
│ + previewRouting(...)           │
│ + createIssue(...)              │
│ + getIssueById(...)             │
│ + addSupport(...)               │
│ + addEvidence(...)              │
└───────────────┬─────────────────┘
                │ IIssueService
                ▼
┌─────────────────────────────────┐
│     IssueServiceImpl (TS)       │──────► AiGatewayClient / GisServiceClient
│ - SemanticIdHelper              │──────► EventBridgePublisher
└───────────────┬─────────────────┘
                │ IIssueRepository
                ▼
┌─────────────────────────────────┐
│   DynamoIssueRepositoryImpl     │──────► JanSetuMasterTable (PK + GSI-2)
└─────────────────────────────────┘
```
```typescript
export interface IIssueService {
  previewRouting(req: PreviewRoutingDto): Promise<RoutingPreviewResDto>;
  reportIssue(dto: IssueCreateDto, userId: string): Promise<IssueDto>;
  getIssueBySemanticId(semanticIssueId: string): Promise<IssueDto>;
  addSupport(semanticIssueId: string, userId: string): Promise<SupportResultDto>;
  addEvidence(semanticIssueId: string, dto: EvidenceDto, userId: string): Promise<EvidenceResultDto>;
}

export interface IIssueRepository {
  incrementSemanticSequence(counterKey: string): Promise<number>;
  findNearbyOpenIssues(geohash5: string, deptCode: string): Promise<IssueMasterEntity[]>;
  saveIssueWithCreatorSupport(issue: IssueMasterEntity, userId: string): Promise<void>;
  findBySemanticId(semanticIssueId: string): Promise<IssueMasterEntity | null>;
  atomicIncrementSupport(semanticIssueId: string, userId: string): Promise<number>;
}
```

---

### 2.6. Workforce, Geofencing & Red Flag Service (`workforce-service` — Java 21 Spring Boot 3.3 + SnapStart)
* **Responsibilities:** Powers isolated Department Head / Office Head / JE inboxes (`GSI-1`), sets `viewedAt`, delegates tickets, enforces strict **Haversine $\le 30\text{m}$ geofence** on live after-media (`PENDING_CITIZEN_VOTE`), ingests department-only Red Flags (`ADMIN#FRAUD_QUEUE`), and executes Admin Fraud Discard/Dismiss + Social Kill-Switch (`CONFIG#GLOBAL`).
* **Class Contract Diagram & Java Interfaces (`com.jansetu.workforce`):**
```text
┌──────────────────────────────────────┐
│    WorkforceController / AdminCtrl   │
├──────────────────────────────────────┤
│ + getDepartmentInbox(...)            │
│ + delegateWorkOrder(...)             │
│ + raiseRedFlag(...)                  │
│ + submitResolution(...)              │
│ + getFraudQueue / discard / dismiss  │
│ + toggleSocialKillSwitch(...)        │
└──────────────────┬───────────────────┘
                   │ IWorkforceService
                   ▼
┌──────────────────────────────────────┐
│        WorkforceServiceImpl          │───────► [HaversineGeofenceHelper (<=30m)]
├──────────────────────────────────────┤───────► [RoleIsolationHelper (Dept/Office)]
│ - workRepo: IWorkforceRepository     │───────► [EventBridgePublisher]
└──────────────────────────────────────┘
```
```java
package com.jansetu.workforce.service.interfaces;

public interface IWorkforceService {
    PageResultDto<WorkOrderDto> getDepartmentInbox(UserRoleClaimsDto claims, WorkOrderFilterDto filterDto);
    List<TeamOfficerDto> getSubordinateEngineers(UserRoleClaimsDto claims);
    DelegationResultDto delegateIssue(DelegationRequestDto delegationDto, UserRoleClaimsDto delegatorClaims);
    RedFlagResultDto flagIssueAsFraudulent(RedFlagRequestDto redFlagDto, UserRoleClaimsDto officerClaims);
    ResolutionSubmitResultDto submitResolution(ResolutionSubmitDto resolutionDto, UserRoleClaimsDto officerClaims);
    PageResultDto<WorkOrderDto> getAdminFraudQueue(UserRoleClaimsDto adminClaims);
    AdminDiscardResultDto discardFakeIssue(String semanticIssueId, AdminDiscardDto dto, UserRoleClaimsDto adminClaims);
    WorkOrderDto dismissRedFlag(String semanticIssueId, AdminDismissDto dto, UserRoleClaimsDto adminClaims);
    KillSwitchStatusDto updateSocialKillSwitch(KillSwitchDto dto, UserRoleClaimsDto adminClaims);
}
```

---

### 2.7. Democratic Citizen Verification & Voting Service (`voting-service` — Node.js 20 TS + EventBridge Scheduler)
* **Responsibilities:** Renders Before/After ballot, enforces 1-citizen-1-vote (`attribute_not_exists(SK)`), evaluates 48h EventBridge outcome (`>50%` $\rightarrow$ `CLOSED` & purged from map; $\le 50\%$ $\rightarrow$ `REOPENED`).
* **Contracts (`src/service/interfaces/IVotingService.ts`):**
```typescript
export interface IVotingService {
  getBallot(semanticIssueId: string, userId: string): Promise<BallotDetailsDto>;
  castVote(semanticIssueId: string, voteDto: CastVoteDto, userId: string): Promise<VoteReceiptDto>;
  evaluateVotingOutcome(semanticIssueId: string): Promise<VoteOutcomeDto>;
}

export interface IVotingRepository {
  recordUniqueVoteTransaction(semanticId: string, userId: string, vote: "YES_FIXED" | "STILL_BROKEN", feedback?: string): Promise<VoteTallyDto>;
  getIssueVotingState(semanticId: string): Promise<IssueMasterEntity | null>;
  finalizeVoteOutcome(semanticId: string, newStatus: "CLOSED" | "REOPENED", nextDeadline?: number): Promise<void>;
}
```

---

### 2.8. Notification & Tier-4 Social Escalation Service (`notification-social-service` — Python 3.11)
* **Responsibilities:** Dual-target intake dispatch strictly to **Dept Head + Office Head**, 1-tap vote alerts, 24h unviewed & AI SLA breach evaluation, Kill-Switch & district rate cap check (`max 10/hr`), and auto-tweeting via `tweepy`.
* **Contracts (`src/service/interfaces/`):**
```python
class INotificationService(ABC):
    @abstractmethod
    def dispatch_dual_head_intake(self, event: IssueReportedEventDto) -> None: ...
    @abstractmethod
    def notify_supporters_for_voting(self, event: ResolutionSubmittedEventDto) -> None: ...

class ISocialEscalatorService(ABC):
    @abstractmethod
    def evaluate_and_escalate(self, semantic_issue_id: str, trigger_type: str) -> Optional[SocialPostResultDto]: ...
```

---

### 2.9. Public Map & Accountability Analytics Service (`analytics-map-service` — Node.js 20 TS + `supercluster`)
* **Responsibilities:** Clusters active viewport pins in $<20\text{ms}$ (excluding `CLOSED` & `DISCARDED`), computes public accountability scoreboards, sets `Cache-Control: public, max-age=15`.
* **Contracts (`src/service/interfaces/IMapService.ts`):**
```typescript
export interface IMapService {
  getActiveMapPins(bbox: [number, number, number, number], zoom: number, category?: string): Promise<GeoJsonFeatureCollection>;
  getPublicScoreboard(districtCode?: string): Promise<ScoreboardDto>;
}
```

---

## 3. Comprehensive REST API Specification

All endpoints are versioned with URI prefix `/v1` and return the standard JSON response envelope.

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                               REST API ENDPOINT DIRECTORY                              │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

### Module 1: Identity & Authentication APIs (`/v1/auth`)

#### 1.1. Send Citizen Mobile OTP
* **Endpoint:** `POST /v1/auth/otp/send`
* **Description:** Initiates passwordless authentication for citizens via SMS OTP.
* **Headers:** `Content-Type: application/json`
* **Request Body (`OtpSendRequestPojo`):**
  ```json
  {
    "phoneNumber": "+919820012345",
    "locale": "mr"
  }
  ```
* **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "statusCode": 200,
    "message": "OTP sent successfully via SMS.",
    "data": {
      "sessionToken": "sess_otp_8f91b2c3d4e5",
      "expiresInSeconds": 300,
      "resendAvailableInSeconds": 30
    }
  }
  ```
* **Error Response (`400 Bad Request`):** Invalid phone number format.

---

#### 1.2. Verify Citizen Mobile OTP
* **Endpoint:** `POST /v1/auth/otp/verify`
* **Description:** Validates OTP and issues Cognito JWT containing citizen identity.
* **Request Body (`OtpVerifyRequestPojo`):**
  ```json
  {
    "sessionToken": "sess_otp_8f91b2c3d4e5",
    "otpCode": "482910"
  }
  ```
* **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "statusCode": 200,
    "message": "Authentication successful.",
    "data": {
      "accessToken": "eyJraWQiOiJ...",
      "idToken": "eyJhbGciOiJ...",
      "refreshToken": "eyJjdHkiOiJ...",
      "expiresIn": 86400,
      "user": {
        "userId": "usr_c78e12a0-42b1",
        "role": "CITIZEN",
        "reputationScore": 100
      }
    }
  }
  ```

---

#### 1.3. Department Officer & Head Login
* **Endpoint:** `POST /v1/auth/officer/login`
* **Description:** Authenticates departmental officers and returns role-scoped JWT tokens with administrative claims.
* **Request Body (`OfficerLoginRequestPojo`):**
  ```json
  {
    "email": "sunil.desai@mcgm.gov.in",
    "password": "SecurePassword#2026",
    "mfaCode": "193820"
  }
  ```
* **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "statusCode": 200,
    "message": "Officer authenticated.",
    "data": {
      "accessToken": "eyJhbGciOi...",
      "officer": {
        "officerId": "off_sunil_desai_ce",
        "name": "Sunil Desai",
        "designation": "Chief Engineer (Roads & Bridges)",
        "role": "DEPT_HEAD",
        "departmentCode": "RD",
        "officeId": "ALL_OFFICES",
        "jurisdictionType": "URBAN",
        "districtCode": "MUM"
      }
    }
  }
  ```

---

### Module 2: Media & Video Upload APIs (`/v1/media`)

#### 2.1. Request Direct S3 Presigned Upload URL
* **Endpoint:** `POST /v1/media/presign-upload`
* **Description:** Generates a secure, short-lived presigned upload URL for direct client-to-S3 upload (supports live photo or max 15s live video). Bypasses API Gateway 6MB limit.
* **Headers:** `Authorization: Bearer <token>`
* **Request Body (`MediaPresignRequestPojo`):**
  ```json
  {
    "mediaType": "VIDEO",
    "mimeType": "video/webm",
    "fileSizeBytes": 8450000,
    "durationSeconds": 12.5,
    "captureMode": "ENVIRONMENT_CAMERA",
    "latitude": 19.119842,
    "longitude": 72.846512
  }
  ```
* **Success Response (`201 Created`):**
  ```json
  {
    "success": true,
    "statusCode": 201,
    "message": "Presigned upload URL generated.",
    "data": {
      "trackingId": "med_trk_91a0c4",
      "uploadMethod": "PUT",
      "presignedUrl": "https://jansetu-media-raw.s3.amazonaws.com/raw/VIDEO/2026/MUM/med_trk_91a0c4.webm?X-Amz-Signature=...",
      "expiresInSeconds": 180,
      "s3ObjectKey": "raw/VIDEO/2026/MUM/med_trk_91a0c4.webm"
    }
  }
  ```
* **Error Response (`400 Bad Request`):** Video duration exceeds 15 seconds or `captureMode` is not live camera.

---

#### 2.2. Check Media Processing Readiness Status
* **Endpoint:** `GET /v1/media/{trackingId}`
* **Description:** Polled by PWA after S3 `PUT` upload until async worker finishes EXIF strip (photos) or 720p FFmpeg transcoding & keyframe extraction (videos).
* **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "statusCode": 200,
    "message": "Media ready for AI analysis.",
    "data": {
      "trackingId": "med_trk_91a0c4",
      "status": "READY",
      "mediaType": "VIDEO",
      "processedUrl": "https://jansetu-media-processed.s3.amazonaws.com/video/med_trk_91a0c4.mp4",
      "thumbnailUrl": "https://jansetu-media-processed.s3.amazonaws.com/thumbs/med_trk_91a0c4.webp",
      "keyframeKeys": [
        "keyframes/med_trk_91a0c4/kf_1.jpg",
        "keyframes/med_trk_91a0c4/kf_2.jpg",
        "keyframes/med_trk_91a0c4/kf_3.jpg"
      ]
    }
  }
  ```

---

### Module 3: Spatial & Jurisdiction GIS APIs (`/v1/gis`)

#### 3.1. Resolve Coordinates to Administrative Jurisdiction
* **Endpoint:** `POST /v1/gis/resolve-jurisdiction`
* **Description:** In-memory `@turf/turf` Point-in-Polygon & non-uniform Dept $\rightarrow$ Office resolver (with clean `territoryMatched: false` handoff to AI Geo Fallback when outside pilot polygons).
* **Request Body (`GisResolveRequestPojo`):**
  ```json
  {
    "latitude": 19.119842,
    "longitude": 72.846512,
    "departmentCode": "RD",
    "aiAssetHint": "MUNICIPAL_STREET"
  }
  ```
* **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "statusCode": 200,
    "message": "Jurisdiction resolved.",
    "data": {
      "territoryMatched": true,
      "resolutionSource": "GIS_EXACT",
      "hierarchyType": "URBAN",
      "stateCode": "MH",
      "district": {
        "code": "MUM",
        "name": "Mumbai Suburban"
      },
      "responsibleOffice": {
        "officeId": "MUM_KW",
        "officeCode": "KW",
        "name": "Ward K-West Municipal Office",
        "headDesignation": "Assistant Municipal Commissioner",
        "headOfficerId": "off_sneha_kulkarni_amc"
      },
      "department": {
        "code": "RD",
        "name": "Roads & Bridges Department",
        "headOfficerId": "off_sunil_desai_ce"
      },
      "roadAsset": {
        "ownerType": "MUNICIPAL",
        "roadName": "Mahatma Gandhi Road",
        "dlpActive": false
      },
      "political": {
        "assemblyConstituency": "Chandivali (MLA)",
        "parliamentaryConstituency": "Mumbai North Central (MP)"
      }
    }
  }
  ```

---

### Module 4: Civic Issue Core APIs (`/v1/issues`)

#### 4.0. Preview AI Department & Office Routing (Pre-Submit Confirmation)
* **Endpoint:** `POST /v1/issues/preview-routing`
* **Description:** Runs AI perception + GIS lookup (or AI Geographic Office Fallback) before saving an issue and caches the AI payload on `MEDIA#<trackingId>` so final submission avoids duplicate LLM calls.
* **Request Body (`IssuePreviewRequestPojo`):**
  ```json
  {
    "mediaTrackingId": "med_trk_91a0c4",
    "latitude": 19.119842,
    "longitude": 72.846512,
    "reportedAddress": "Near Navrang Cinema, Andheri West, Mumbai",
    "description": "Deep waterlogged pothole on main road."
  }
  ```
* **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "statusCode": 200,
    "message": "Routing preview generated.",
    "data": {
      "departmentCode": "RD",
      "departmentName": "Roads & Bridges Department",
      "subcategory": "Deep Pothole (>15cm)",
      "officeName": "Ward K-West Municipal Office",
      "hierarchyType": "URBAN",
      "resolutionSource": "GIS_EXACT",
      "aiRoutingReasoning": "Asphalt crater on municipal arterial road; assigned to Ward K-West Roads Division.",
      "aiEstimatedHours": 48,
      "confidence": 0.94,
      "duplicateCandidate": null
    }
  }
  ```

---

#### 4.1. Report a New Civic Issue
* **Endpoint:** `POST /v1/issues`
* **Description:** Creates an issue, reuses cached AI classification on `MEDIA#<trackingId>` (recalculating baseline if `citizenCategoryOverride` changes department), validates 30m duplicate buffer on `GSI-2`, generates atomic Semantic ID, persists `METADATA` + `OFFICE_INDEX`, and emits `issue.reported` to EventBridge.
* **Headers:** `Authorization: Bearer <token>`, `Content-Type: application/json`
* **Request Body (`IssueCreateRequestPojo`):**
  ```json
  {
    "mediaTrackingId": "med_trk_91a0c4",
    "latitude": 19.119842,
    "longitude": 72.846512,
    "gpsAccuracyMeters": 8.4,
    "reportedAddress": "Near Navrang Cinema, Andheri West, Mumbai",
    "citizenCategoryOverride": null,
    "forceNewIssue": false,
    "description": "Deep waterlogged pothole, dangerous for two-wheelers."
  }
  ```
* **Success Response (`201 Created`):**
  ```json
  {
    "success": true,
    "statusCode": 201,
    "message": "Civic issue registered successfully.",
    "data": {
      "semanticIssueId": "MUM-KW-RD-2026-0042",
      "status": "REPORTED",
      "category": "Roads & Bridges",
      "subcategory": "Deep Pothole (>15cm)",
      "severity": "HIGH",
      "aiConfidenceScore": 0.94,
      "aiEstimatedHours": 48,
      "aiResolutionDeadline": "2026-11-26T18:30:00Z",
      "hierarchyType": "URBAN",
      "responsibleOffice": "Ward K-West Municipal Office",
      "resolutionSource": "GIS_EXACT",
      "supportCount": 1,
      "evidenceCount": 1,
      "media": {
        "mediaType": "VIDEO",
        "mediaUrl": "https://jansetu-media-processed.s3.amazonaws.com/video/MUM-KW-RD-2026-0042.mp4",
        "thumbnailUrl": "https://jansetu-media-processed.s3.amazonaws.com/thumbs/MUM-KW-RD-2026-0042.webp"
      },
      "notificationsDispatchedTo": [
        "Chief Engineer (Roads) Sunil Desai",
        "Ward K-West AMC Dr. Sneha Kulkarni"
      ]
    }
  }
  ```

---

#### 4.2. Fetch Full Issue Details
* **Endpoint:** `GET /v1/issues/{semanticIssueId}`
* **Description:** Retrieves complete lifecycle audit timeline, Before/After media, vote counts, and escalation status.
* **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "statusCode": 200,
    "data": {
      "semanticIssueId": "MUM-KW-RD-2026-0042",
      "status": "PENDING_CITIZEN_VOTE",
      "category": "Roads & Bridges",
      "severity": "HIGH",
      "aiEstimatedHours": 48,
      "createdAt": "2026-11-24T18:30:00Z",
      "beforeMedia": {
        "type": "VIDEO",
        "url": "https://.../before.mp4",
        "thumbnail": "https://.../before.webp"
      },
      "afterMedia": {
        "type": "VIDEO",
        "url": "https://.../after.mp4",
        "thumbnail": "https://.../after.webp",
        "submittedBy": "JE Santosh Jadhav",
        "submittedAt": "2026-11-25T14:10:00Z",
        "geofenceDistanceMeters": 14.2
      },
      "voting": {
        "votingDeadline": "2026-11-27T14:10:00Z",
        "totalVotesCast": 10,
        "votesYes": 8,
        "votesNo": 2,
        "currentApprovalRate": 80.0
      },
      "timeline": [
        {"status": "REPORTED", "actor": "Citizen Ramesh Patil", "timestamp": "2026-11-24T18:30:00Z"},
        {"status": "WORK_ASSIGNED", "actor": "AMC Dr. Sneha Kulkarni", "timestamp": "2026-11-24T19:15:00Z"},
        {"status": "PENDING_CITIZEN_VOTE", "actor": "JE Santosh Jadhav", "timestamp": "2026-11-25T14:10:00Z"}
      ]
    }
  }
  ```

---

#### 4.3. Support an Existing Issue (+1 Boost)
* **Endpoint:** `POST /v1/issues/{semanticIssueId}/support`
* **Description:** Increments support counter in 1 tap without creating redundant duplicate complaints.
* **Headers:** `Authorization: Bearer <token>`
* **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "statusCode": 200,
    "message": "Issue supported successfully.",
    "data": {
      "semanticIssueId": "MUM-KW-RD-2026-0042",
      "updatedSupportCount": 15,
      "isPriorityBumped": false
    }
  }
  ```
* **Error Response (`409 Conflict`):** Citizen has already supported this issue.

---

#### 4.4. Attach Corroborating Live Photo / Video Evidence
* **Endpoint:** `POST /v1/issues/{semanticIssueId}/evidence`
* **Description:** Links additional camera-only evidence (`EVIDENCE#<ts>`) from citizens confirming an open issue and increments `evidenceCount`.
* **Request Body (`AddEvidenceRequestPojo`):**
  ```json
  {
    "mediaTrackingId": "med_trk_77b2e9",
    "caption": "Vehicle tire stuck in same waterlogged crater during evening peak traffic."
  }
  ```
* **Success Response (`201 Created`):** Returns updated `evidenceCount` and processed media URL.

---

### Module 5: Workforce & Field Operations APIs (`/v1/workforce`)

#### 5.1. Department & Office Head Inbox
* **Endpoint:** `GET /v1/workforce/inbox`
* **Description:** Retrieves department-isolated or office-isolated complaints for logged-in officers.
* **Query Parameters:** `status=REPORTED&severity=HIGH&page=1&size=20`
* **Success Response (`200 OK`):** Paginated array of open tickets within the officer's jurisdiction.

---

#### 5.2. Delegate Issue to Field Engineer
* **Endpoint:** `POST /v1/workforce/delegate`
* **Description:** Invoked by Department Head or Office Head to assign an issue to a subordinate Junior Engineer.
* **Request Body (`WorkforceDelegateRequestPojo`):**
  ```json
  {
    "semanticIssueId": "MUM-KW-RD-2026-0042",
    "assigneeOfficerId": "off_santosh_jadhav_je",
    "internalDirective": "High traffic corridor. Deploy cold-mix asphalt patch before 4 PM."
  }
  ```
* **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "statusCode": 200,
    "message": "Work order delegated successfully.",
    "data": {
      "semanticIssueId": "MUM-KW-RD-2026-0042",
      "status": "WORK_ASSIGNED",
      "assignedTo": "JE Santosh Jadhav",
      "delegatedAt": "2026-11-24T19:15:00Z"
    }
  }
  ```

---

#### 5.3. Raise Departmental Red Flag 🚩 on Fake Report
* **Endpoint:** `POST /v1/workforce/red-flag`
* **Description:** Allows authenticated officers of the assigned department to flag an issue as suspected fake after a physical site visit.
* **Request Body (`WorkforceRedFlagRequestPojo`):**
  ```json
  {
    "semanticIssueId": "MUM-L-WS-2026-0019",
    "reasonCode": "NO_DEFECT_FOUND",
    "explanation": "Inspected site. Runoff from private commercial car wash; no municipal pipe burst.",
    "onSiteProofMediaTrackingId": "med_trk_99e1a2",
    "officerLatitude": 19.068912,
    "officerLongitude": 72.879145
  }
  ```
* **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "statusCode": 200,
    "message": "Red flag raised. Ticket routed to Central Admin Fraud Queue.",
    "data": {
      "semanticIssueId": "MUM-L-WS-2026-0019",
      "status": "RED_FLAGGED",
      "publicBadge": "Marked as Suspected Fake by Department — Under Admin Review"
    }
  }
  ```

---

#### 5.4. Submit Geofenced Physical Resolution
* **Endpoint:** `POST /v1/workforce/resolve`
* **Description:** Submits physical completion evidence. Enforces **strict $\le 30$m geofence** and live in-app camera capture (photo or video).
* **Request Body (`WorkforceResolveRequestPojo`):**
  ```json
  {
    "semanticIssueId": "MUM-KW-RD-2026-0042",
    "mediaTrackingId": "med_trk_88d2f1",
    "officerLatitude": 19.119851,
    "officerLongitude": 72.846505,
    "resolutionNotes": "Pothole filled with cold-mix asphalt, compacted with 1-ton vibratory roller."
  }
  ```
* **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "statusCode": 200,
    "message": "Resolution verified within geofence. Dual-approval voting initiated.",
    "data": {
      "semanticIssueId": "MUM-KW-RD-2026-0042",
      "status": "PENDING_CITIZEN_VOTE",
      "geofenceDistanceMeters": 1.2,
      "votingWindowExpiresAt": "2026-11-27T14:10:00Z",
      "supportersNotified": 14
    }
  }
  ```
* **Error Response (`403 Forbidden - GEOFENCE_DISTANCE_EXCEEDED`):** Officer is $>30$ meters away from repair site.

---

#### 5.5. Fetch Assignable Subordinate Engineers (`Delegation Dropdown`)
* **Endpoint:** `GET /v1/workforce/team`
* **Description:** Returns active `FIELD_JE` profiles under the logged-in Department Head (`districtCode` + `deptCode`) or Office Head (`officeId` + `deptCode`) to populate the delegation dropdown.
* **Success Response (`200 OK`):** Array of `{ officerId, name, designation, officeId, activeAssignedCount }`.

---

### Module 6: Democratic Citizen Verification & Voting APIs (`/v1/voting`)

#### 6.1. Fetch Voting Ballot (Before vs. After Media)
* **Endpoint:** `GET /v1/voting/{semanticIssueId}/ballot`
* **Description:** Retrieves side-by-side media comparison for citizen supporters to verify repairs.
* **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "statusCode": 200,
    "data": {
      "semanticIssueId": "MUM-KW-RD-2026-0042",
      "location": "Near Navrang Cinema, Andheri West",
      "votingActive": true,
      "remainingSeconds": 154200,
      "beforeVisual": {
        "mediaType": "VIDEO",
        "url": "https://.../before.mp4",
        "thumbnail": "https://.../before.webp"
      },
      "afterVisual": {
        "mediaType": "VIDEO",
        "url": "https://.../after.mp4",
        "thumbnail": "https://.../after.webp"
      },
      "hasCurrentUserVoted": false
    }
  }
  ```

---

#### 6.2. Cast Citizen Democratic Vote
* **Endpoint:** `POST /v1/voting/{semanticIssueId}/vote`
* **Description:** Registers citizen vote (`YES_FIXED` or `STILL_BROKEN`). Enforces `role === "CITIZEN"` and 1-vote-per-citizen.
* **Request Body (`CitizenVoteRequestPojo`):**
  ```json
  {
    "vote": "YES_FIXED",
    "optionalFeedback": "Road surface is clean and level."
  }
  ```
* **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "statusCode": 200,
    "message": "Vote recorded.",
    "data": {
      "semanticIssueId": "MUM-KW-RD-2026-0042",
      "receiptHash": "vrc_8f1a9b2c3d4e",
      "currentTally": {
        "yesVotes": 9,
        "noVotes": 2,
        "approvalRate": 81.8
      }
    }
  }
  ```
* **Error Response (`409 Conflict`):** Citizen has already voted on this ballot (`403 CITIZEN_ROLE_REQUIRED` if officer attempts vote).

---

### Module 7: Platform Administration & Fraud Queue APIs (`/v1/admin`)

#### 7.1. Fetch Red Flag Review Queue
* **Endpoint:** `GET /v1/admin/fraud-queue`
* **Description:** Lists all issues flagged as suspected fraud by department officers.
* **Headers:** `Authorization: Bearer <admin_token>`
* **Success Response (`200 OK`):** List of flagged issues with side-by-side citizen vs. officer site photos and GPS logs.

---

#### 7.2. Discard Confirmed Fake Issue (Purge from Map)
* **Endpoint:** `POST /v1/admin/fraud-queue/{semanticIssueId}/discard`
* **Description:** Confirms issue is fraudulent. Transitions status to `DISCARDED` and **permanently purges it from the active map**.
* **Request Body (`AdminDiscardRequestPojo`):**
  ```json
  {
    "discardReason": "CONFIRMED_FAKE_REPORT",
    "auditNotes": "Site photos confirm private vehicle runoff. No municipal asset defect.",
    "penalizeReporter": true
  }
  ```
* **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "statusCode": 200,
    "message": "Issue discarded and purged from public map.",
    "data": {
      "semanticIssueId": "MUM-L-WS-2026-0019",
      "status": "DISCARDED",
      "purgedFromActiveMap": true
    }
  }
  ```

---

#### 7.3. Dismiss Unjustified Red Flag
* **Endpoint:** `POST /v1/admin/fraud-queue/{semanticIssueId}/dismiss`
* **Description:** Rejects a false officer Red Flag; reverts issue to `WORK_IN_PROGRESS` and logs an officer warning.
* **Success Response (`200 OK`):** Returns reverted ticket status `WORK_IN_PROGRESS`.

---

#### 7.4. Social Media Emergency Kill-Switch
* **Endpoint:** `POST /v1/admin/social-escalation/kill-switch`
* **Description:** Pauses automated Twitter/X and Facebook auto-posts during city-wide natural disasters or crises.
* **Request Body (`KillSwitchRequestPojo`):**
  ```json
  {
    "action": "PAUSE",
    "reason": "Monsoon red alert crisis protocol active."
  }
  ```
* **Success Response (`200 OK`):** `killSwitchActive: true`.

---

### Module 8: Public Map & Transparency Scoreboard APIs (`/v1/public`)

#### 8.1. Fetch Active Viewport Map Pins
* **Endpoint:** `GET /v1/public/map/pins`
* **Description:** High-speed clustered GeoJSON feed (`supercluster`) for the live citizen map. **Strictly excludes `CLOSED` and `DISCARDED` issues.**
* **Query Parameters:** `minLat=19.10&maxLat=19.14&minLng=72.82&maxLng=72.86&zoom=15`
* **Success Response (`200 OK`):** GeoJSON FeatureCollection containing active pins with category icons, supporter counts, and status colors (`Cache-Control: public, max-age=15`).

---

#### 8.2. Public Accountability Scoreboard
* **Endpoint:** `GET /v1/public/scoreboard`
* **Description:** Public transparency scoreboard comparing SLA compliance and citizen satisfaction across Wards, Blocks, and Departments.
* **Success Response (`200 OK`):** Analytical ranking of departments and representatives.

---

### Module 9: Internal Service Contracts — AI Gateway (`/internal/v1/ai`)

#### 9.1. Analyze Civic Visual & Predict Department / Asset Type
* **Endpoint:** `POST /internal/v1/ai/analyze` *(Internal Lambda / Service-to-Service)*
* **Request (`AiAnalyzeReq`):** `{ mediaTrackingId, keyframeUrls[], citizenDescription, reverseGeocodedAddress }`
* **Response (`AiAnalyzeRes`):** `{ departmentCode, departmentName, subcategory, infrastructureAssetHint, predictedOfficeType, aiRoutingReasoning, severity, visualScale, aiEstimatedHours, confidence, cacheHit }`

#### 9.2. AI Geographic Office Fallback (`!territoryMatched`)
* **Endpoint:** `POST /internal/v1/ai/fallback-office` *(Internal Lambda / Service-to-Service)*
* **Request (`AiFallbackOfficeReq`):** `{ latitude, longitude, reverseGeocodedAddress, departmentCode, infrastructureAssetHint, predictedOfficeType }`
* **Response (`AiFallbackOfficeRes`):** `{ hierarchyType, districtCode, officeCode, officeName, departmentName, resolutionSource: "AI_GEO_FALLBACK" }`

---

## 4. Global Exception Handling & Error Code Dictionary

In `workforce-service` (Java 21 Spring Boot), all runtime and business exceptions are handled centrally via `@RestControllerAdvice` (`GlobalExceptionHandler`), while TypeScript and Python Lambdas wrap handlers in an identical centralized error middleware returning the Universal REST Error Envelope (`metadata.correlationId` included).

```java
package com.jansetu.workforce.exception;

import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.http.ResponseEntity;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(GeofenceValidationException.class)
    public ResponseEntity<ApiErrorResponsePojo> handleGeofenceException(GeofenceValidationException ex) {
        return buildResponse(ErrorCodeEnum.GEOFENCE_DISTANCE_EXCEEDED, ex.getMessage(), HttpStatus.FORBIDDEN);
    }

    @ExceptionHandler(DuplicateResourceException.class)
    public ResponseEntity<ApiErrorResponsePojo> handleDuplicate(DuplicateResourceException ex) {
        return buildResponse(ErrorCodeEnum.DUPLICATE_RESOURCE, ex.getMessage(), HttpStatus.CONFLICT);
    }

    @ExceptionHandler(CrossDepartmentAccessDeniedException.class)
    public ResponseEntity<ApiErrorResponsePojo> handleCrossDept(CrossDepartmentAccessDeniedException ex) {
        return buildResponse(ErrorCodeEnum.CROSS_DEPARTMENT_FORBIDDEN, ex.getMessage(), HttpStatus.FORBIDDEN);
    }
}
```

### Standardized Error Code Dictionary

| Error Code | HTTP Status | Description | User-Facing Guidance |
| :--- | :---: | :--- | :--- |
| `GEOFENCE_DISTANCE_EXCEEDED` | `403` | Officer is $>30$m away from reported coordinates. | "You must be physically at the repair site (within 30m) to submit resolution." |
| `MEDIA_GALLERY_UPLOAD_BLOCKED`| `400` | Pre-saved image or video file picker detected. | "Gallery uploads are disabled. Please capture live photo/video using your camera." |
| `MEDIA_STILL_PROCESSING` | `202` | Async FFmpeg video worker is still extracting keyframes. | "Processing video keyframes, retrying automatically..." |
| `VIDEO_DURATION_EXCEEDED` | `400` | Video recording duration $>15$ seconds. | "Video clips must not exceed 15 seconds." |
| `NON_CIVIC_IMAGE_REJECTED` | `400` | AI Rekognition detected selfie, food, indoor room, or screenshot. | "Photo does not show a recognized outdoor civic issue. Please capture the defect directly." |
| `CROSS_DEPARTMENT_FORBIDDEN` | `403` | Officer attempting to access another department's tickets. | "You are only authorized to view and act on your department's issues." |
| `CITIZEN_ROLE_REQUIRED` | `403` | Non-citizen role attempted to cast verification vote. | "Only verified citizens may vote on repair completion." |
| `DUPLICATE_VOTE_BLOCKED` | `409` | Citizen attempting to vote multiple times on one ballot. | "You have already cast your verification vote on this issue." |
| `DUPLICATE_SUPPORT_BLOCKED` | `409` | Citizen attempting to +1 an issue multiple times. | "You are already supporting this issue." |
| `ISSUE_NOT_FOUND` | `404` | Invalid Semantic Issue ID provided. | "The specified issue ID does not exist." |
| `RED_FLAG_ALREADY_ACTIVE` | `409` | Ticket is already under Admin fraud review. | "A red flag is already under review for this issue." |
| `SLA_DEADLINE_BREACHED` | `410` | Action attempted on an expired voting window. | "The 48-hour citizen voting window has closed." |
| `AI_PROVIDER_UNAVAILABLE` | `503` | Both Bedrock and Gemini fallback failed/timed out. | "AI classification is temporarily unavailable. Please confirm the category manually." |

---

## 5. DynamoDB Low-Level Single-Table Access Patterns

To guarantee sub-10ms response times on AWS Free Tier, JanSetu utilizes a single-table partition strategy (`JanSetuMasterTable`) with 3 Global Secondary Indexes (GSIs) and DynamoDB TTL caching. **Note on Dual-Inbox Indexing:** Because DynamoDB items only hold one `GSI1_PK`, `SK = METADATA` indexes `DEPT#<dept>#<district>` while a co-transacted lightweight shadow item (`SK = OFFICE_INDEX`) indexes `OFFICE#<officeId>` on `GSI-1`. **Sparse `GSI-3` Rule:** `GSI3_PK = SLA#PENDING` is set on `REPORTED`/`REOPENED` and **removed** on `PENDING_CITIZEN_VOTE`, `RED_FLAGGED`, `CLOSED`, and `DISCARDED`.

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        DYNAMODB SINGLE-TABLE KEY MAPPING MATRIX                        │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

| Access Pattern | Target Query | Partition Key (`PK` / `GSI_PK`) | Sort Key (`SK` / `GSI_SK`) | Index Used |
| :--- | :--- | :--- | :--- | :--- |
| **Fetch Issue by Semantic ID** | Get Item | `ISSUE#<semantic_id>` | `METADATA` | Primary Key |
| **Atomic Semantic ID Counter** | Update (`ADD`) | `COUNTER#<dist>-<office>-<dept>-<year>` | `SEQ` | Primary Key |
| **Citizen / Officer Profile** | Get/Update | `USER#<cognito_uuid>` | `PROFILE` | Primary Key |
| **Media State & AI Result Cache**| Get/Update | `MEDIA#<tracking_id>` | `META` | Primary Key |
| **AI Perceptual Semantic Cache** | Get (TTL 24h) | `CACHE#PHASH#<phash>` | `RESULT` | Primary Key |
| **Social Kill-Switch & Config** | Get/Update | `CONFIG#GLOBAL` | `SOCIAL_KILL_SWITCH` | Primary Key |
| **Check 30m Spatial Duplicates** | Query GSI-2 | `GEO#<geohash_5>` | Begins with `<dept_code>` | `GSI-2 (Spatial)` |
| **Department Head Inbox Filter** | Query GSI-1 | `DEPT#<dept_code>#<district>` | Begins with `<status>` | `GSI-1 (on METADATA)` |
| **Office Head Local Inbox** | Query GSI-1 | `OFFICE#<office_id>` *(no double prefix)* | Begins with `<dept_code>#<status>` | `GSI-1 (on OFFICE_INDEX)` |
| **Red Flag Fraud Review Queue** | Query GSI-1 | `ADMIN#FRAUD_QUEUE` | Begins with `PENDING#` | `GSI-1 (on RED_FLAG)` |
| **Fetch Supporters of Issue** | Query | `ISSUE#<semantic_id>` | Begins with `SUPPORT#` | Primary Key |
| **Fetch Ballots & Votes** | Query | `ISSUE#<semantic_id>` | Begins with `VOTE#` | Primary Key |
| **Fetch Issue Media Evidence** | Query | `ISSUE#<semantic_id>` | Begins with `EVIDENCE#` | Primary Key |
| **Fetch Tier-4 Auto-Tweet Logs** | Query | `ISSUE#<semantic_id>` | Begins with `SOCIAL#` | Primary Key |
| **SLA Scanner (Breached Issues)**| Query GSI-3 | `SLA#PENDING` *(Sparse)* | `<ai_deadline_epoch>` | `GSI-3 (on METADATA)` |

---

## Summary of Completed Low-Level Specifications
1. **Full 3-Layer Architecture Enforcement:** Strict `.controller` $\rightarrow$ `.service` (interfaces/impl) $\rightarrow$ `.repository` (interfaces/impl) separation across all 9 backend microservices in their exact Blueprint languages (`Node.js 20 TS`, `Python 3.11`, `Java 21 Spring Boot`).
2. **Model Separation:** `POJO.REQ` $\rightarrow$ `DTO` $\rightarrow$ `Entity` $\rightarrow$ `POJO.RES` conversion boundary.
3. **Complete REST API & AI Coverage:** 22 external + 2 internal endpoints covering Authentication, Media Multipart Upload + Status Polling, AI Department & Office Prediction/Fallback, GIS Resolution, Core Issues, Workforce Geofencing + Team Lookup, Citizen Democratic Voting, Fraud Moderation, and Public Scoreboards.
4. **Zero-Cost Serverless Storage:** 100% consolidated into `JanSetuMasterTable` (15 access patterns across Primary Key, 3 GSIs, shadow `OFFICE_INDEX`, sparse `GSI-3`, and TTL cache), Amazon S3, Cognito, and in-memory `@turf/turf` GeoJSON — zero PostGIS or Redis.
