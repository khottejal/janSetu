# JanSetu — Production-Ready High-Level Microservices Architecture Design (HLD)

> **Document Version:** 2.0 (Locked Single-Path Blueprint Edition)  
> **System Class:** Scalable, Distributed, Event-Driven Civic Intelligence Platform  
> **Architectural Paradigm:** Microservices Architecture (Martin Fowler's 9 Principles) + Production AI System Design  
> **Design Policy:** Strictly **100% AWS Free Tier Serverless ($0.00/mo)** using the **Service-Wise Build Blueprint Tech Stack** (`React/Vite/TS + Leaflet`, `Node.js 20 TS`, `Python 3.11 + FFmpeg/FastAPI`, `Java 21 Spring Boot + SnapStart`, `DynamoDB Single-Table`, `S3`, `Cognito`, `EventBridge + SQS`, `CloudWatch + X-Ray`). All multi-option alternatives and paid/containerized stacks (`PostGIS`, `Redis`, `Qdrant`, `Kafka`, `Kubernetes`, `Prometheus/Grafana`) are removed.

---

## 1. Architectural Foundations & Principles

The JanSetu architecture is engineered at the intersection of **Domain-Driven Microservices** and **Production AI System Design**, ensuring the platform can withstand real-world operational strains: monsoonal traffic surges, malicious spam attacks, cross-departmental coordination overhead, and public transparency mandates at **$0.00/month AWS infrastructure cost**.

```
       ┌─────────────────────────────────────────────────────────────────────────────────┐
       │                          JANSETU ARCHITECTURAL PILLARS                          │
       ├────────────────────────────────────────┬────────────────────────────────────────┤
       │   MARTIN FOWLER'S MICROSERVICES TENETS │      PRODUCTION AI SYSTEM DESIGN       │
       ├────────────────────────────────────────┼────────────────────────────────────────┤
       │ 1. Componentization via Services       │ 1. Minimum Sufficient Intelligence(MSI)│
       │ 2. Organized around Business Domains   │ 2. Input/Output Safety Guardrails      │
       │ 3. Smart Endpoints, Dumb Pipes         │ 3. DynamoDB TTL Semantic Caching       │
       │ 4. Design for Failure & Circuit Breakers│ 4. Model Gateway & Gemini Failover    │
       │ 5. Decentralized Data Partitioning     │ 5. Human-in-the-Loop (HITL) Validation │
       │ 6. Infrastructure Automation (AWS SAM) │ 6. Serverless SRE (CloudWatch + X-Ray) │
       │ 7. Best-Fit Polyglot Governance        │ 7. Asynchronous Decoupled Execution    │
       │ 8. Products, Not Projects              │ 8. Token Budgeting & Strict Throttling │
       │ 9. Interface-Swappable Architecture    │ 9. Multimodal Photo/Video Perception   │
       └────────────────────────────────────────┴────────────────────────────────────────┘
```

---

## 2. End-to-End System Context Diagram (Locked Blueprint Stack)

The following high-level architecture diagram illustrates the **single locked implementation path** across **Services 0 through 9**, from Client Ingress down to AWS Free Tier storage and SRE observability.

> **Color Legend:** 🔵 Clients | 🟣 API Gateway & Auth | 🟢 Core Microservices | 🟠 AI & GIS Intelligence | 🩷 Event Bus & Notifications | 💚 Serverless Storage | ⚙️ SRE & Monitoring

```mermaid
flowchart TD
    subgraph CLIENTS["1. CLIENT TIER - Service 0: jansetu-web PWA"]
        PWA["Citizen Mobile PWA\n(Camera-Only & Map)"]
        OFFICER["Officer & Head Portal\n(Isolated Inbox & Recharts)"]
        ADMIN["Central Admin Console\n(Fraud Queue & Kill-Switch)"]
        PUBLIC["Public Board\n(Heatmaps & Scorecards)"]
    end

    subgraph INGRESS["2. EDGE & SECURITY GATEWAY"]
        CDN["AWS Amplify + CloudFront\n(PWA Hosting & Map Cache)"]
        APIGW["Amazon API Gateway - HTTP APIs\n(Throttling, CORS, Correlation ID)"]
        IAM_SVC["1. iam-service\n(Cognito Pools + TS JWT Authorizer)"]
        CDN --> APIGW --> IAM_SVC
    end

    PWA --> CDN
    OFFICER --> CDN
    ADMIN --> CDN
    PUBLIC --> CDN

    subgraph SERVICES["3. CORE DOMAIN MICROSERVICES - AWS Lambda"]
        MEDIA_SVC["2. media-service\n(TS Presigner + Py FFmpeg)"]
        CORE_SVC["5. issue-core-service\n(TS: Preview, Semantic ID, 30m Dedup)"]
        WORK_SVC["6. workforce-service\n(Java 21 Spring Boot: 30m Geofence)"]
        VOTE_SVC["7. voting-service\n(TS: >50% Vote & Map Purge)"]
        MAP_SVC["9. analytics-map-service\n(TS + Supercluster Pins)"]
    end

    APIGW --> MEDIA_SVC
    APIGW --> CORE_SVC
    APIGW --> WORK_SVC
    APIGW --> VOTE_SVC
    APIGW --> MAP_SVC

    subgraph INTEL["4. AI & SPATIAL ROUTING ENGINE"]
        AI_SVC["3. ai-gateway-service (Python FastAPI)\nRekognition -> TTL Cache -> Bedrock / Gemini\n(Predicts Dept, Office Type, Geo Fallback & ETA)"]
        GIS_SVC["4. gis-service (Node.js TS + Turf.js)\nIn-Memory GeoJSON Polygons &\nNon-Uniform Dept-to-Office Directory"]
    end

    CORE_SVC -->|"/internal/ai"| AI_SVC
    CORE_SVC -->|"/v1/gis"| GIS_SVC
    APIGW -.->|"/v1/gis/*"| GIS_SVC

    subgraph ASYNC["5. ASYNC EVENT BACKBONE & NOTIFICATIONS"]
        EB["Amazon EventBridge (jansetu-bus)\n+ 24h / 48h / AI SLA Schedulers"]
        SQS["Amazon SQS +\nDead Letter Queue"]
        NOTIF_SVC["8. notification-social-service (Python 3.11)\nDual-Head SNS (Dept + Office Head)\n& Tier-4 Auto-Tweet (Tweepy)"]
        EB --> SQS --> NOTIF_SVC
    end

    MEDIA_SVC -->|"media.ready"| EB
    CORE_SVC -->|"issue.reported"| EB
    WORK_SVC -->|"delegated / resolved / flag"| EB
    VOTE_SVC -->|"vote.concluded"| EB

    subgraph DATA["6. FREE-TIER SERVERLESS DATA TIER"]
        COGNITO[("Amazon Cognito\nCitizen + Officer Pools")]
        S3[("Amazon S3\nRaw + 720p Media")]
        DDB[("DynamoDB: JanSetuMasterTable\nSingle-Table + 3 GSIs + 24h TTL Cache")]
        GEOJSON[("Bundled GeoJSON\nWards, Blocks, Highways")]
    end

    IAM_SVC --> COGNITO
    MEDIA_SVC --> S3
    GIS_SVC --> GEOJSON
    SERVICES --> DDB
    AI_SVC --> DDB
    NOTIF_SVC --> DDB

    subgraph SRE["7. ZERO-COST SRE & OBSERVABILITY"]
        XRAY["AWS X-Ray Tracing\n(X-Correlation-ID)"]
        CW["CloudWatch Logs (7-Day)\n& 4 Golden Signals Dashboard"]
        ALARM["CloudWatch Alarms\n-> Amazon SNS Alerts"]
        XRAY --> CW --> ALARM
    end

    SERVICES -.-> XRAY
    AI_SVC -.-> XRAY

    style CLIENTS fill:#172554,stroke:#60a5fa,stroke-width:2px,color:#ffffff
    style INGRESS fill:#3b0764,stroke:#c084fc,stroke-width:2px,color:#ffffff
    style SERVICES fill:#134e4a,stroke:#2dd4bf,stroke-width:2px,color:#ffffff
    style INTEL fill:#78350f,stroke:#fbbf24,stroke-width:2px,color:#ffffff
    style ASYNC fill:#701a75,stroke:#e879f9,stroke-width:2px,color:#ffffff
    style DATA fill:#064e3b,stroke:#34d399,stroke-width:2px,color:#ffffff
    style SRE fill:#1e293b,stroke:#94a3b8,stroke-width:2px,color:#ffffff

    classDef clientNode fill:#1d4ed8,stroke:#93c5fd,stroke-width:2px,color:#ffffff
    classDef ingressNode fill:#6d28d9,stroke:#ddd6fe,stroke-width:2px,color:#ffffff
    classDef svcNode fill:#0f766e,stroke:#5eead4,stroke-width:2px,color:#ffffff
    classDef intelNode fill:#b45309,stroke:#fde68a,stroke-width:2px,color:#ffffff
    classDef asyncNode fill:#86198f,stroke:#f5d0fe,stroke-width:2px,color:#ffffff
    classDef dataNode fill:#047857,stroke:#6ee7b7,stroke-width:2px,color:#ffffff
    classDef sreNode fill:#334155,stroke:#cbd5e1,stroke-width:2px,color:#ffffff

    class PWA,OFFICER,ADMIN,PUBLIC clientNode
    class CDN,APIGW,IAM_SVC ingressNode
    class MEDIA_SVC,CORE_SVC,WORK_SVC,VOTE_SVC,MAP_SVC svcNode
    class AI_SVC,GIS_SVC intelNode
    class EB,SQS,NOTIF_SVC asyncNode
    class COGNITO,S3,DDB,GEOJSON dataNode
    class XRAY,CW,ALARM sreNode
```

---

## 3. Microservices Domain Decomposition (Services 0–9)

Following Martin Fowler’s **Componentization via Services** and **Decentralized Data Management**, each microservice owns a strict business capability, repository contract, and logical partition inside `JanSetuMasterTable`. Communication occurs over stateless `/v1/*` REST APIs or asynchronous Amazon EventBridge events.

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                      MICROSERVICES BOUNDARIES & LOCKED TECH STACK                      │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

### 3.0. Frontend PWA & Role Portals (`jansetu-web` — Service 0)
* **Locked Tech Stack:** **React 18 + Vite 5 + TypeScript 5 + TailwindCSS 3 + Leaflet.js (`react-leaflet`, `leaflet.markercluster`) + `axios` + `browser-image-compression` + Recharts**, hosted on **AWS Amplify**.
* **Responsibilities:** Full-screen map-first Citizen Home, live camera-only capture (`getUserMedia` / `MediaRecorder` max 15s), AI routing preview card (confirm Dept & Office), isolated Officer/Head dashboard, Admin Fraud Review Queue, Before/After dual-approval player, and Public Scoreboard.

### 3.1. API Gateway & Edge Caching Layer
* **Locked Tech Stack:** **Amazon CloudFront + Amazon API Gateway (HTTP APIs)**.
* **Responsibilities:**
  * Single `/v1/*` entry-point with CORS policies, built-in API Gateway throttling, and `X-Correlation-ID` injection. *(Paid AWS WAF and Redis rate-limit stores are omitted to preserve \$0.00 Free Tier operation.)*
  * Leaves `/v1/auth/*` and `/v1/public/*` unauthenticated while delegating JWT verification and role-claim injection on protected routes directly to `iam-service`'s Lambda Authorizer.

### 3.2. Identity & RBAC Service (`iam-service` — Service 1)
* **Locked Tech Stack:** **Amazon Cognito (Citizen & Officer Pools) + Node.js 20 (TypeScript) Lambda + `@aws-sdk/client-cognito-identity-provider` + `aws-jwt-verify`**.
* **Responsibilities:**
  * Passwordless citizen authentication via mobile phone number + SMS OTP (`CUSTOM_AUTH`).
  * Department Head, Office Head, Junior Engineer, and Admin login with MFA and custom JWT claims: `role`, `deptCode`, `officeId` (clean code such as `MUM_KW` or `ALL_OFFICES`), `districtCode`.
  * API Gateway Request Authorizer validates JWT signatures in $<15\text{ms}$ and enforces `/v1/admin/*`, `/v1/workforce/*`, and citizen-only `/v1/voting/*/vote` perimeter rules.
* **Data Ownership:** Cognito User Pools + DynamoDB `USER#<sub_uuid>` (`PROFILE` with salted SHA-256 phone hashes and `reputationScore`).

### 3.3. Media Ingestion & Async Video Transcoding (`media-service` — Service 2)
* **Locked Tech Stack:** **Node.js 20 (TypeScript)** Presigner (`@aws-sdk/s3-request-presigner`) + **Python 3.11 + Static FFmpeg Lambda Layer** Async Worker.
* **Responsibilities:**
  * **Camera-Only Enforcement:** Rejects non-live uploads (`captureMode !== "ENVIRONMENT_CAMERA"`), photos $>2\text{ MB}$, and videos $>15\text{s}$ or $>25\text{ MB}$.
  * **Direct S3 Presigned Upload & Status Polling:** Issues short-lived (180s) `PutObject` URLs so raw photos/videos bypass API Gateway's 6 MB limit, plus exposes `GET /v1/media/{trackingId}` so the PWA waits cleanly for `status === "READY"` before invoking AI preview.
  * **Async Python Media Worker (triggered by S3 `ObjectCreated`):** Processes both `raw/IMAGE/*` (EXIF strip $\rightarrow$ WebP) and `raw/VIDEO/*` (FFmpeg 720p H.264, `-map_metadata -1` EXIF strip, `.webp` thumbnail, **1-fps keyframes max 5**), updates status to `READY`, and emits `media.ready`.
* **Data Ownership:** `s3://jansetu-media-raw/` & `s3://jansetu-media-processed/` + DynamoDB `MEDIA#<trackingId>`.

### 3.4. AI Perception, Dept/Office Prediction & Timeline Gateway (`ai-gateway-service` — Service 3)
* **Locked Tech Stack:** **Python 3.11 + FastAPI + Mangum + Pydantic v2 + `boto3` (Amazon Rekognition, Amazon Bedrock) + `google-genai`**.
* **Responsibilities:**
  * Runs the 5-stage AI perception pipeline (Rekognition Guardrails $\rightarrow$ DynamoDB TTL Cache $\rightarrow$ Bedrock Claude 3 Haiku with `>4.0s`/`429` circuit-breaker failover to Gemini 2.0 Flash $\rightarrow$ AI Geographic Office Fallback $\rightarrow$ Timeline Predictor).
  * Predicts **`departmentCode`**, **`departmentName`**, **`infrastructureAssetHint`**, **`predictedOfficeType`**, severity, confidence, and dynamic `aiEstimatedHours`.
* **Data Ownership:** DynamoDB `CACHE#PHASH#<hash>` (24h TTL semantic cache).

### 3.5. Spatial & Jurisdiction Routing Service (`gis-service` — Service 4)
* **Locked Tech Stack:** **Node.js 20 (TypeScript) + `@turf/turf` + `ngeohash`**.
* **Responsibilities:**
  * Executes **$100\%$ in-memory Point-in-Polygon** (`<50ms`) inside Lambda against bundled GeoJSON layers (`urban_wards.geojson`, `rural_blocks.geojson`, `highways_nhai_pwd.geojson`) and `office_directory.json` — eliminating paid PostgreSQL/PostGIS databases.
  * **Rural vs Urban Auto-Detection & Non-Uniform Dept $\rightarrow$ Office Mapping:** Maps `(districtCode, departmentCode, territory + aiAssetHint)` to exact local office territories (e.g., `RD` checks highway corridors within 25m to override BMC Ward with NHAI/PWD; `EL` routes HT feeder grids to DISCOM Utility Sub-Division vs municipal streetlights to Ward Electrical Cell).
  * Returns `territoryMatched: false` cleanly when outside pilot polygons so `issue-core-service` triggers AI Geographic Office Fallback.
* **Data Ownership:** Bundled GeoJSON files + `office_directory.json` inside `gis-service`.

### 3.6. Civic Issue Core & Lifecycle Service (`issue-core-service` — Service 5)
* **Locked Tech Stack:** **Node.js 20 (TypeScript) + AWS SDK v3 (`@aws-sdk/lib-dynamodb`, `@aws-sdk/client-eventbridge`)**.
* **Responsibilities:**
  * Serves `POST /v1/issues/preview-routing` (invokes AI Gateway + GIS before ticket persistence and caches AI perception on `MEDIA#<trackingId>` so `POST /v1/issues` reuses it with zero duplicate Bedrock/Gemini calls unless overridden by citizen).
  * **Semantic Issue ID Generation:** Atomic DynamoDB `ADD` counter on `COUNTER#<dist>-<office>-<dept>-<year>` formats `{DIST}-{OFFICE}-{DEPT}-{YEAR}-{SEQ}` (e.g., `MUM-KW-RD-2026-0042`).
  * **Spatial Duplicate Matching:** Queries `GSI-2` (`GEO#<geohash_5>`) + Haversine $\le 30\text{m}$ filter across all active non-closed statuses (`REPORTED`, `WORK_ASSIGNED`, `WORK_IN_PROGRESS`, `PENDING_CITIZEN_VOTE`, `REOPENED`).
  * Writes `METADATA` (`GSI1_PK=DEPT#...`, sparse `GSI3_PK=SLA#PENDING`), co-transacted `OFFICE_INDEX` (`GSI1_PK=OFFICE#<officeId>`), and `SUPPORT#<userId>` via `TransactWriteCommand`, then emits `issue.reported`.
* **Data Ownership:** DynamoDB `ISSUE#<semanticId>` (`METADATA`, `OFFICE_INDEX`, `SUPPORT#*`, `EVIDENCE#*`) and `COUNTER#*`.

### 3.7. Workforce, Geofencing & Red Flag Service (`workforce-service` — Service 6)
* **Locked Tech Stack:** **Java 21 + Spring Boot 3.3 (AWS Lambda Web Adapter + AWS Lambda SnapStart) + Spring Security** (`com.jansetu.workforce`).
* **Responsibilities:**
  * Powers isolated Department Head (`GSI1_PK=DEPT#<dept>#<district>`), Office Head (`GSI1_PK=OFFICE#<officeId>`), and Junior Engineer inboxes, plus `GET /v1/workforce/team` for delegation dropdowns, rejecting cross-department access (`403 CROSS_DEPARTMENT_FORBIDDEN`).
  * Sets `viewedAt` on first head inspection (canceling the 24h unviewed neglect alert).
  * **Geofenced Resolution Verification:** Verifies live-camera after-media and Haversine distance **$\le 30\text{m}$** (`403 GEOFENCE_DISTANCE_EXCEEDED`), updates `METADATA` + `OFFICE_INDEX` to `PENDING_CITIZEN_VOTE`, **removes sparse `GSI3_PK` (`SLA#PENDING`)**, and schedules the voting timer.
  * **Department-Only Red Flag 🚩 & Admin Fraud Moderation:** Ingests live on-site fraud flags (`RED_FLAGGED`, clears sparse `GSI3_PK`) into `ADMIN#FRAUD_QUEUE`; powers Admin `DISCARD` (map purge + reporter credibility deduction), `DISMISS`, and Social Kill-Switch (`CONFIG#GLOBAL`).
* **Data Ownership:** DynamoDB `ISSUE#*` (`RED_FLAG`, `DELEGATION#*`, `RESOLUTION#*`), `CONFIG#GLOBAL`, and `GSI-1`.

### 3.8. Democratic Citizen Verification & Voting Service (`voting-service` — Service 7)
* **Locked Tech Stack:** **Node.js 20 (TypeScript) + AWS SDK v3 DynamoDB + Amazon EventBridge Scheduler**.
* **Responsibilities:**
  * Enforces `role === "CITIZEN"` on `POST /v1/voting/{semanticId}/vote` and serves Before/After ballot media via `GET /v1/voting/{semanticId}/ballot`.
  * **1-Citizen-1-Vote Atomicity:** Executes conditional DynamoDB writes (`ConditionExpression: "attribute_not_exists(SK)"`) on `VOTE#<userId>` while incrementing `citizenVotesYes` / `citizenVotesNo`.
  * **Scheduled Evaluation (configurable `VOTE_MIN_QUORUM`, default `1` for hackathon demo / `2` production):**
    * $\text{Total Votes} = 0$: Auto-closes as `CLOSED` (`autoVerified: true`), updates `OFFICE_INDEX`, keeps `GSI3_PK` removed.
    * $\text{Approval Rate} > 50\%$ (quorum met): `CLOSED`, permanently purged from active map.
    * $\text{Approval Rate} \le 50\%$: `REOPENED`, updates `OFFICE_INDEX`, resets `aiDeadlineAt` + **re-attaches sparse `GSI3_PK = SLA#PENDING`**, and alerts heads.
* **Data Ownership:** DynamoDB `ISSUE#<semanticId>` (`VOTE#<userId>` and tally counters).

### 3.9. Notification & Tier-4 Social Escalation Service (`notification-social-service` — Service 8)
* **Locked Tech Stack:** **Python 3.11 AWS Lambda + `boto3` (Amazon SNS, EventBridge Scheduler) + `tweepy` (Twitter/X API v2) + `requests` (Facebook/WhatsApp)**.
* **Responsibilities:**
  * **Dual-Target Intake Dispatch:** Consumes `issue.reported` via SQS and sends SMS/Push strictly to **Department Head + Responsible Office Head** (never raw noise to JEs).
  * Sends 1-tap deep-link vote alerts to all `+1` supporters upon `resolution.submitted`.
  * **Tier-4 Social Escalation:** Triggered at `createdAt + 24h` (if `viewedAt IS NULL`) or `aiDeadlineAt` (if unresolved): checks Admin kill-switch (`CONFIG#GLOBAL`), hourly district rate cap (`max 10/hour/district`), and sets **idempotent `socialMediaEscalated` conditional lock** to prevent duplicate posts on SQS/EventBridge retries; attaches S3 media, posts via `tweepy`, and persists `socialMediaPostUrl` (`SOCIAL#<ts>`).
* **Data Ownership:** DynamoDB `ISSUE#<semanticId>` (`SOCIAL#<ts>`), rate buckets, and sparse `GSI-3` (`SLA#PENDING`).

### 3.10. Public Analytics & Map Service (`analytics-map-service` — Service 9)
* **Locked Tech Stack:** **Node.js 20 (TypeScript) + `supercluster` + AWS Lambda + Amazon CloudFront**.
* **Responsibilities:**
  * Queries `GSI-2` (`GEO#<geohash_5>`) and clusters 10,000+ GeoJSON markers in $<20\text{ms}$ via `supercluster`.
  * **Strict Active-Only Filter:** Drops `CLOSED` and `DISCARDED` issues; highlights `RED_FLAGGED` and `REOPENED` badges.
  * Computes ward/department SLA rankings for `/v1/public/scoreboard` and sets `Cache-Control: public, max-age=15` for CloudFront edge caching.
* **Data Ownership:** Read-only projections against `JanSetuMasterTable`.

---

## 4. The AI Perception, Dept/Office Prediction & Timeline Gateway (System Design Deep-Dive)

Following **Production AI System Design**, calling an LLM directly from business lambdas is forbidden. `ai-gateway-service` (Python 3.11 + FastAPI + Mangum + Pydantic v2) enforces safety guardrails, DynamoDB semantic caching, department/office asset prediction, and automatic model failover.

```mermaid
flowchart TD
    REQ["Inbound Photo or 5 Video Keyframes\n+ Citizen Note + Reverse Address"] --> GUARD_IN["1. Input Guardrails\n(Amazon Rekognition Moderation & Civic Check)"]

    GUARD_IN -->|"NSFW / Selfie / Food"| REJECT["Fast Reject 400\n(NON_CIVIC_IMAGE_REJECTED)"]
    GUARD_IN -->|"Safe Civic Visual"| CACHE_CHECK{"2. DynamoDB TTL Cache\n(Perceptual Hash Hit?)"}

    CACHE_CHECK -->|"Hit (24h TTL)"| OUT["Return Verified Dept Name,\nOffice Name & AI ETA"]
    CACHE_CHECK -->|"Miss"| PRIMARY["3. Primary Vision LLM\n(AWS Bedrock Claude 3 Haiku)"]

    PRIMARY -.->|"Timeout > 4.0s or 429"| FALLBACK["Circuit-Breaker Failover\n(Google Gemini 2.0 Flash)"]

    PRIMARY --> PREDICT["4. Pydantic v2 Structured Output\n(deptCode, deptName, assetHint,\npredictedOfficeType, severity, scale)"]
    FALLBACK --> PREDICT

    PREDICT --> TIMELINE["5. AI Timeline Engine &\nGIS Boundary Check"]
    TIMELINE -->|"Matched Polygon (GIS_EXACT)"| OUT
    TIMELINE -->|"Outside Pilot Polygons"| GEO_FALLBACK["6. AI Geographic Office Fallback\n(Infer Office Name from Reverse Address)"]
    GEO_FALLBACK --> OUT

    classDef ioStyle fill:#1d4ed8,stroke:#93c5fd,stroke-width:2px,color:#ffffff
    classDef guardStyle fill:#b45309,stroke:#fcd34d,stroke-width:2px,color:#ffffff
    classDef rejectStyle fill:#be123c,stroke:#fda4af,stroke-width:2px,color:#ffffff
    classDef cacheStyle fill:#047857,stroke:#6ee7b7,stroke-width:2px,color:#ffffff
    classDef primaryStyle fill:#6d28d9,stroke:#c4b5fd,stroke-width:2px,color:#ffffff
    classDef fallbackStyle fill:#c2410c,stroke:#fdba74,stroke-width:2px,color:#ffffff
    classDef processStyle fill:#0f766e,stroke:#5eead4,stroke-width:2px,color:#ffffff

    class REQ,OUT ioStyle
    class GUARD_IN guardStyle
    class REJECT rejectStyle
    class CACHE_CHECK cacheStyle
    class PRIMARY primaryStyle
    class FALLBACK,GEO_FALLBACK fallbackStyle
    class PREDICT,TIMELINE processStyle
```

### 4.1. The 5-Stage AI Gateway Pipeline

#### Stage 1: Input Safety Guardrails & Spam Filtration (`Amazon Rekognition`)
* **Moderation Filter:** Calls `detect_moderation_labels()` on the photo or keyframe[0] to block explicit, violent, or offensive media immediately.
* **Civic Validation Filter:** Calls `detect_labels()`. If labels contain `Selfie`, `Food`, `Document`, `Screenshot` with zero outdoor infrastructure labels (`Road`, `Asphalt`, `Water`, `Trash`, `Street`, `Pole`, `Pipe`), it throws `NON_CIVIC_IMAGE_REJECTED` (400) before incurring Bedrock LLM token spend.

#### Stage 2: DynamoDB TTL Perceptual-Hash Semantic Caching
* Computes perceptual hash of incoming visual evidence and checks DynamoDB (`PK = CACHE#PHASH#<hash>`, `TTL = 24 hours`).
* Common civic complaints hit cached department classifications and baseline timelines, cutting redundant LLM calls without requiring a paid vector database cluster.

#### Stage 3: Model Gateway, Dept/Asset Prediction & Circuit-Breaker Failover
* Evaluates either 1 photo or the batched **3–5 extracted video keyframes** alongside citizen text and reverse-geocoded street address.
* Invokes **Primary:** Amazon Bedrock (`anthropic.claude-3-haiku-20240307-v1:0`) with strict Pydantic v2 JSON parsing to output:
  * `departmentCode` (`RD|WS|DS|EL|SW|EN`) & human-readable **`departmentName`**
  * **`infrastructureAssetHint`** (e.g., `NATIONAL_HIGHWAY`, `MUNICIPAL_STREET`, `DISCOM_HT_GRID`, `MUNICIPAL_STREETLIGHT`, `RURAL_VILLAGE_ROAD`)
  * **`predictedOfficeType`** & 1-line `aiRoutingReasoning`
  * `severity` (`CRITICAL|HIGH|MEDIUM|LOW`), `visualScale` (`SMALL|MEDIUM|LARGE_INFRA`), and `confidence`.
* **Circuit Breaker Failover:** If Bedrock returns `ThrottlingException`, `ServiceUnavailableException`, or latency $>4.0\text{s}$, the gateway automatically routes the identical Pydantic prompt to **Google Gemini (`gemini-2.0-flash`)** via `google-genai`.

#### Stage 4: Dynamic AI Resolution Timeline Engine + AI Geographic Fallback
* Computes dynamic SLA deadline:
  $$\text{AI Estimated Hours} = \text{Baseline}_{\text{Dept, Severity}} \times \text{ScaleMultiplier} \times \text{JurisdictionMultiplier}$$
  * *Examples:* Open Manhole (`CRITICAL`) $\rightarrow$ **4 Hours**; Overflowing Garbage (`MEDIUM`) $\rightarrow$ **12 Hours**; Pothole (`HIGH`) $\rightarrow$ **48 Hours**; Major Road Cave-in (`LARGE_INFRA`) $\rightarrow$ **288 Hours (12 Days)**.
* **AI Geographic Office Fallback (`predict_fallback_office`):** If GPS coordinates fall outside bundled Mumbai/Satara pilot GeoJSON polygons during a live test anywhere else in India, the LLM infers the realistic local Department & Responsible Office Name (`resolutionSource = "AI_GEO_FALLBACK"`) from the reverse-geocoded locality/city address so submissions never fail.

#### Stage 5: Human-in-the-Loop (HITL) Safeguards
* Citizens see the AI-predicted **Department Name & Responsible Office Name** in `POST /v1/issues/preview-routing` and can confirm or override `departmentCode` before submitting.
* Officers hold on-site Red Flag review authority; Platform Admins hold Discard authority; Citizens hold final `>50%` resolution vote authority.

---

## 5. Asynchronous Event-Driven Choreography (Smart Endpoints, Dumb Pipes)

```mermaid
sequenceDiagram
    autonumber
    actor Citizen
    participant PWA as 0. React PWA
    participant APIGW as API GW + 1. IAM
    participant MediaSvc as 2. Media Svc
    participant S3 as Amazon S3
    participant CoreSvc as 5. Issue Core
    participant AISvc as 3. AI Gateway
    participant GISSvc as 4. GIS Svc
    participant EB as EventBridge
    participant NotifSvc as 8. Notif & Social

    rect rgba(37, 99, 235, 0.14)
        Note over Citizen,MediaSvc: Phase 1 - Live Camera Capture & Direct S3 Presigned Upload
        Citizen->>PWA: Capture Live Photo or <=15s Video + Pin GPS
        PWA->>APIGW: POST /v1/media/presign-upload
        APIGW->>MediaSvc: Validate ENVIRONMENT_CAMERA & return 180s URL
        MediaSvc-->>PWA: presignedUrl + trackingId
        PWA->>S3: Direct PUT media (Bypasses 6MB API GW Limit)
        S3-->>MediaSvc: ObjectCreated (Image WebP / Video 720p + 5 keyframes)
        PWA->>APIGW: Poll GET /v1/media/{trackingId} until status=READY
    end

    rect rgba(217, 119, 6, 0.14)
        Note over PWA,GISSvc: Phase 2 - AI Department/Office Prediction & Preview
        PWA->>APIGW: POST /v1/issues/preview-routing
        APIGW->>CoreSvc: Orchestrate Routing Preview
        CoreSvc->>AISvc: POST /internal/v1/ai/analyze (Cached on MEDIA#trackingId)
        AISvc-->>CoreSvc: Dept Name + AssetHint + AI ETA + Reasoning
        CoreSvc->>GISSvc: Resolve (lat, lng, deptCode, assetHint)
        GISSvc-->>CoreSvc: Exact Office Name + Heads (or AI Geo Fallback)
        CoreSvc-->>PWA: Preview Card (Confirm Dept, Office & ETA)
    end

    rect rgba(5, 150, 105, 0.14)
        Note over Citizen,NotifSvc: Phase 3 - Issue Persistence & Async Dual-Head Notification
        Citizen->>PWA: Confirm & Submit
        PWA->>APIGW: POST /v1/issues
        APIGW->>CoreSvc: Reuse Cached AI + 30m Dedup + Semantic ID + Transaction
        CoreSvc-->>PWA: 201 Created (MUM-KW-RD-2026-0042)
        CoreSvc-)EB: Emit "issue.reported"
        EB-)NotifSvc: Dual-Target SNS (ONLY Dept Head + Office Head)
        NotifSvc-)EB: Schedule 24h Unviewed & aiDeadlineAt Checks
    end
```

### Event Specification Catalog (EventBridge `jansetu-bus`)

| Event Name | Producing Service | Consuming Services / Targets | Payload Summary |
| :--- | :--- | :--- | :--- |
| `media.ready` | `media-service` | DynamoDB (`MEDIA#*` status) | `trackingId`, `processedUrl`, `thumbnailUrl`, `keyframeKeys[]` |
| `issue.reported` | `issue-core-service` | `notification-social-service` (SQS) | `semanticIssueId`, `lat`, `lng`, `deptCode`, `officeId`, `deptHeadUserId`, `officeHeadUserId`, `aiDeadlineAt` |
| `work.delegated` | `workforce-service` | `notification-social-service` (SQS) | `semanticIssueId`, `delegatedBy`, `delegatedToJeId`, `directiveNotes` |
| `work.redflagged`| `workforce-service` | `notification-social-service` (Admin Alert) | `semanticIssueId`, `flaggedByOfficerId`, `reasonCode`, `onSiteProofUrl` |
| `resolution.submitted`| `workforce-service` | `notification-social-service`, `voting-service` (Timer Scheduler) | `semanticIssueId`, `afterMediaUrl`, `geofenceDistanceMeters`, `votingDeadline` |
| `vote.concluded` | `voting-service` | `notification-social-service`, Map Projection (`CLOSED`/`REOPENED`) | `semanticIssueId`, `approvalRate`, `totalVotes`, `outcome` (`CLOSED` \| `REOPENED`) |
| `issue.purged` | `workforce-service` (Admin) | `notification-social-service` (Reporter Alert) | `semanticIssueId`, `discardReason`, `penalizeReporter` |
| `sla.breached` | EventBridge Scheduler | `notification-social-service` | `semanticIssueId`, `hoursPending`, `triggerType`, `handles` |

---

## 6. Decentralized Data Partitioning (Single-Table DynamoDB + Serverless Tier)

No microservice queries another service's partition keys directly. Cross-service workflows go through REST contracts or EventBridge events. Inside AWS Free Tier, JanSetu uses logical key partitioning in `JanSetuMasterTable` plus purpose-specific serverless stores:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                       SINGLE-PATH SERVERLESS STORAGE ALLOCATION                        │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

| Microservice | Owned Data Store / Logical Scope | Architectural Justification |
| :--- | :--- | :--- |
| **1. `iam-service`** | **Amazon Cognito (2 Pools)** + DynamoDB `USER#<uuid>` | Zero-cost auth (50K MAUs free) + salted SHA-256 PII masking & reputation tracking. |
| **2. `media-service`** | **Amazon S3 (`raw` & `processed`)** + DynamoDB `MEDIA#<trackingId>` | Presigned uploads + EXIF-stripped `.webp`/720p media + cached AI analysis state. |
| **3. `ai-gateway-service`** | DynamoDB `CACHE#PHASH#<hash>` (**TTL = 24h**) | Zero-cost deduplication cache cutting repeat Bedrock token usage without extra cache clusters. |
| **4. `gis-service`** | **Bundled In-Memory GeoJSON + `office_directory.json`** | `<50ms` Point-in-Polygon via `@turf/turf` inside Lambda; zero paid spatial DB servers. |
| **5. `issue-core-service`** | DynamoDB `ISSUE#<id>` (`METADATA`, `OFFICE_INDEX`, `SUPPORT#*`, `EVIDENCE#*`), `COUNTER#*`, `GSI-2` | Atomic Semantic ID counters, co-transacted `OFFICE_INDEX`, 30m spatial queries, sub-10ms On-Demand writes. |
| **6. `workforce-service`** | DynamoDB `ISSUE#<id>` (`RED_FLAG`, `DELEGATION#*`, `RESOLUTION#*`), `CONFIG#GLOBAL`, `GSI-1` | Partition-isolated Dept (`DEPT#*`), Office (`OFFICE#*`), and Admin (`ADMIN#FRAUD_QUEUE`) queries. |
| **7. `voting-service`** | DynamoDB `ISSUE#<id>` (`VOTE#<userId>`, atomic tally counters) | Conditional `attribute_not_exists(SK)` enforces 1-citizen-1-vote natively in DynamoDB. |
| **8. `notification-social-service`** | DynamoDB `ISSUE#<id>` (`SOCIAL#*`), rate buckets, sparse `GSI-3` (`SLA#PENDING`) | Idempotent auto-tweet audit log, hourly rate cap, and sparse SLA scanner (cleared once resolved). |
| **9. `analytics-map-service`** | Read-only views on `GSI-1` & `GSI-2` + **CloudFront Edge Cache** | Clustered viewport GeoJSON cached via `Cache-Control: public, max-age=15`. |

---

## 7. Security, Zero-Trust & Anti-Tampering Architecture

```
                       ┌──────────────────────────────────────────────┐
                       │          ZERO-TRUST SECURITY MODEL           │
                       └──────────────────────┬───────────────────────┘
                                              │
         ┌────────────────────────────────────┼────────────────────────────────────┐
         ▼                                    ▼                                    ▼
┌──────────────────┐                ┌──────────────────┐                ┌──────────────────┐
│ CLIENT INTEGRITY │                │ DATA PERIMETER   │                │ OPERATIONAL AUTH │
├──────────────────┤                ├──────────────────┤                ├──────────────────┤
│• In-app camera   │                │• Cognito RS256   │                │• Strict geofence │
│  hardware lock   │                │  JWT authorizer  │                │  (Haversine <=30m│
│  (no gallery)    │                │  with dept/office│                │  for After-media)│
│• Presigned S3    │                │  claims          │                │• Dept-only Red   │
│  180s size/type  │                │• Salted SHA-256  │                │  Flag permission │
│  validation      │                │  phone masking   │                │• Admin Discard   │
│• EXIF sanitizing │                │• No PII in public│                │  & Social Kill-  │
│  (-map_metadata) │                │  map GeoJSON     │                │  Switch control  │
└──────────────────┘                └──────────────────┘                └──────────────────┘
```

1. **Hardware-Enforced Live Camera Capture:** Web PWA mandates `capture="environment"` / live `MediaStream` tracks; gallery pickers and pre-recorded uploads are blocked at the edge and validated in `media-service`.
2. **Geofenced After-Photo Validation:** `workforce-service` executes Haversine distance verification; distances $>30\text{m}$ fail with `403 GEOFENCE_DISTANCE_EXCEEDED`.
3. **Strict Departmental Data Isolation:** `iam-service` extracts Cognito JWT claims (`custom:deptCode`, `custom:officeId`, `custom:role`), blocking cross-department reads with `403 CROSS_DEPARTMENT_FORBIDDEN`.
4. **Citizen PII Masking:** Phone numbers are hashed using salted SHA-256; public map pins and scoreboard payloads expose zero personal details.

---

## 8. Zero-Cost Production Observability, Monitoring & SRE Strategy

JanSetu achieves full distributed tracing and SRE alerting inside **AWS Free Tier** via **Amazon CloudWatch + AWS X-Ray + SQS DLQ**:

### 8.1. The 4 Golden Signals & AWS Free-Tier Thresholds

| Metric | Target Objective | AWS Free-Tier Implementation | Automated Remediation / Alert |
| :--- | :--- | :--- | :--- |
| **Map P95 Latency** | $\le 1.5\text{s}$ | CloudWatch `analytics-map-service` Duration P95 + CloudFront `max-age=15` | CloudFront edge cache absorbs bursts |
| **AI Perception P95**| $\le 3.8\text{s}$ | CloudWatch EMF metric + X-Ray subsegments on `ai-gateway-service` | Circuit breaker fails over to Gemini 2.0 Flash at `>4.0s` / `429` |
| **Error Rate (5xx)** | $< 0.1\%$ | CloudWatch Alarm on API Gateway `5XXError` & Lambda `Errors` | CloudWatch Alarm dispatches Amazon SNS SRE alert |
| **SQS DLQ Queue Depth** | $0$ Dead Letters | `ApproximateNumberOfMessagesVisible > 0` on SQS DLQ | CloudWatch Alarm notifies developer with `X-Correlation-ID` |
| **Log Storage Cap** | $< 5\text{ GB/mo}$ | Explicit `RetentionInDays: 7` on every SAM LogGroup | Keeps CloudWatch logging within 5 GB/month free tier |

### 8.2. Distributed Tracing Flow
Every API Gateway request injects or forwards `X-Correlation-ID`. Every Lambda runs with **`Tracing: Active` (AWS X-Ray)** and emits single-line structured JSON logs containing `correlationId`, allowing complete execution waterfall debugging in the **AWS X-Ray Service Map**.

### 8.3. Production Scalability & Capacity Simulation (10,000 DAU Scenario)
```text
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                      PRODUCTION SCALE & FREE-TIER CAPACITY BUDGET                      │
├───────────────────────────────────┬────────────────────────────────────────────────────┤
│ METRIC ASSUMPTION                 │ VALUE & SERVERLESS ARCHITECTURE MATH               │
├───────────────────────────────────┼────────────────────────────────────────────────────┤
│ Total Daily Active Users (DAU)    │ 10,000 Citizens & Officers                         │
│ Daily Operations Volume           │ 30,000 Map Viewport & Voting Requests / Day        │
│ New Issue Intake Rate             │ 1,000 Issues / Day (800 Photos + 200 Videos)       │
│ Peak Traffic Multiplier           │ 10x Monsoon Surge (~60 TPS)                        │
│ Raw Video Bypass (S3 Direct)      │ 200 Videos × 10 MB = 2.0 GB/day (0 KB via API GW)  │
│ Transcoded 720p H.264 Output      │ 200 Videos × 3.5 MB = 700 MB/day                   │
│ AI Vision Keyframes + Photos      │ 800 Photos + (200 × 4 Keyframes) = 1,600/day       │
│ DynamoDB TTL Cache Hit Rate       │ ~40% Cache Hits → ~960 LLM Invocations / Day       │
│ End-to-End P95 Map Latency        │ ~1.2s (Supercluster + CloudFront Cache-Control)    │
│ End-to-End P95 Video Processing   │ ~5.4s (Async Python FFmpeg Lambda Worker)          │
└───────────────────────────────────┴────────────────────────────────────────────────────┘
```

---

## 9. Locked Implementation Tech Stack (Single Source of Truth)

All 3 team members and all AI assistants follow this **one** official stack across every service — synchronized with [GEMINI.md](file:///d:/Aws%20Hackthon/GEMINI.md), [jansetu_service_wise_build_blueprint.md](file:///C:/Users/sourabh/.gemini/antigravity/brain/b3cb070e-4995-46ea-a1a0-aecc9ad77d60/jansetu_service_wise_build_blueprint.md), and [jansetu_services_low_level_design_and_api_spec.md](file:///C:/Users/sourabh/.gemini/antigravity/brain/b3cb070e-4995-46ea-a1a0-aecc9ad77d60/jansetu_services_low_level_design_and_api_spec.md):

| Service # & Name | Locked Tech Stack | Storage & Async Backbone |
| :--- | :--- | :--- |
| **0. Frontend PWA (`jansetu-web`)** | React 18 + Vite 5 + TypeScript 5 + TailwindCSS 3 + Leaflet.js (`react-leaflet`, `leaflet.markercluster`) + `axios` + `browser-image-compression` + Recharts | AWS Amplify Hosting + Amazon CloudFront |
| **1. `iam-service`** | Amazon Cognito (2 User Pools) + Node.js 20 (TypeScript) Lambda Authorizer (`aws-jwt-verify`) | Cognito Pools + `JanSetuMasterTable` (`USER#*`) |
| **2. `media-service`** | Node.js 20 (TS) Presigner (`@aws-sdk/s3-request-presigner`) + Python 3.11 + Static FFmpeg Lambda Layer | Amazon S3 (`raw` & `processed`) + `MEDIA#*` |
| **3. `ai-gateway-service`** | Python 3.11 + FastAPI + Mangum + Pydantic v2 + `boto3` (Rekognition & Bedrock Claude 3 Haiku) + `google-genai` (Gemini 2.0 Flash) | DynamoDB TTL Cache (`CACHE#PHASH#*`) |
| **4. `gis-service`** | Node.js 20 (TypeScript) + `@turf/turf` + `ngeohash` | Bundled GeoJSON + `office_directory.json` *(In-Memory)* |
| **5. `issue-core-service`** | Node.js 20 (TypeScript) + AWS SDK v3 (`@aws-sdk/lib-dynamodb`, `@aws-sdk/client-eventbridge`) | `JanSetuMasterTable` (`ISSUE#*`, `COUNTER#*`, `GSI-2`) + EventBridge |
| **6. `workforce-service`** | Java 21 + Spring Boot 3.3 + AWS Lambda Web Adapter + AWS Lambda SnapStart + Spring Security | `JanSetuMasterTable` (`GSI-1`, `ADMIN#FRAUD_QUEUE`, `CONFIG#GLOBAL`) + EventBridge |
| **7. `voting-service`** | Node.js 20 (TypeScript) + AWS SDK v3 DynamoDB + Amazon EventBridge Scheduler | `JanSetuMasterTable` (`VOTE#*` conditional writes) + EventBridge |
| **8. `notification-social-service`** | Python 3.11 Lambda + `boto3` (SNS, EventBridge Scheduler) + `tweepy` (Twitter/X API v2) + `requests` | SQS + DLQ + `JanSetuMasterTable` (`SOCIAL#*`, `GSI-3`) |
| **9. `analytics-map-service`** | Node.js 20 (TypeScript) + `supercluster` + CloudFront `Cache-Control` Headers | `JanSetuMasterTable` (`GSI-1`, `GSI-2` read-only) |
| **Shared Infra & SRE** | AWS SAM (`infra/template.yaml`) + HTTP API Gateway + Amazon CloudWatch (7-day retention) + AWS X-Ray (`Tracing: Active`) | \$0.00/mo AWS Free Tier Baseline |

*(Historical cost comparison against earlier rejected alternatives is archived in [jansetu_tech_stack_comparison.md](file:///C:/Users/sourabh/.gemini/antigravity/brain/b3cb070e-4995-46ea-a1a0-aecc9ad77d60/jansetu_tech_stack_comparison.md).)*
