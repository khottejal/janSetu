# JanSetu Project Memory & Locked Engineering Rules

> **PERSISTENT PROJECT DECISION:** Every AI assistant, agent, and developer working in this repository MUST treat this file as the single source of truth for technology selection. Other architecture files contain alternative HLD options (`Option A`, `Option B`, `Option C`) for historical reference — **IGNORE THOSE OPTIONS.** Only use the locked **Service-Wise Build Blueprint Tech Stack** below.

---

## 1. Locked Tech Stack (Service-Wise Build Blueprint ONLY)

**Budget Constraint:** Strictly **$0.00 / month AWS Free Tier Serverless** (zero EC2, zero RDS, zero NAT Gateways).

| Service # & Name | Locked Tech Stack | Notes / Rules |
| :--- | :--- | :--- |
| **0. Frontend PWA (`jansetu-web`)** | **React 18 + Vite 5 + TypeScript 5 + TailwindCSS 3 + Leaflet.js (`react-leaflet`, `leaflet.markercluster`) + `axios` + `browser-image-compression` + Recharts** | Hosted on **AWS Amplify**. Camera-only capture via `getUserMedia` / `MediaRecorder` (15s video cap) and `capture="environment"`. Never use Mapbox (paid) or React Native. |
| **1. `iam-service`** | **Amazon Cognito (2 User Pools) + Node.js 20 (TypeScript) Lambda Authorizer** | Uses `@aws-sdk/client-cognito-identity-provider` and `aws-jwt-verify`. Injects `userId`, `role`, `deptCode`, `officeId`, `districtCode` into API Gateway context. |
| **2. `media-service`** | **Split Runtime:** **Node.js 20 (TypeScript)** Presigner (`@aws-sdk/s3-request-presigner`) + **Python 3.11 + Static FFmpeg Lambda Layer** Async Worker | Direct client-to-S3 presigned uploads (`jansetu-media-raw` -> `jansetu-media-processed`). Python FFmpeg scales videos to 720p, strips EXIF (`-map_metadata -1`), extracts `.webp` thumbnail and 1-fps keyframes (max 5). |
| **3. `ai-gateway-service`** | **Python 3.11 + FastAPI + Mangum + Pydantic v2 + `boto3` + `google-genai`** | Stage 1: Amazon Rekognition moderation + civic label check. Stage 2: DynamoDB TTL perceptual-hash semantic cache. Stage 3: AWS Bedrock (`anthropic.claude-3-haiku-20240307-v1:0`) with circuit-breaker failover (`>4.0s` / `429`) to Google Gemini (`gemini-2.0-flash`) predicting `departmentCode`, `departmentName`, `infrastructureAssetHint`, `predictedOfficeType`, plus AI geographic office-name fallback when outside pilot polygons. |
| **4. `gis-service`** | **Node.js 20 (TypeScript) + `@turf/turf` + `ngeohash`** | Runs 100% in-memory inside AWS Lambda against bundled GeoJSON files (`urban_wards.geojson`, `rural_blocks.geojson`, `highways_nhai_pwd.geojson`, `office_directory.json`). Resolves **non-uniform Department -> Office** territories (combining GPS + AI `infrastructureAssetHint` for NHAI/PWD/DISCOM/Ward/Gram Panchayat overrides). **NEVER suggest PostgreSQL/PostGIS/Aurora.** |
| **5. `issue-core-service`** | **Node.js 20 (TypeScript) + AWS SDK v3 (`@aws-sdk/lib-dynamodb`, `@aws-sdk/client-eventbridge`)** | Atomic `ADD` counters for Semantic IDs (`{DIST}-{OFFICE}-{DEPT}-{YEAR}-{SEQ}`), 30m Haversine duplicate check on `GSI-2`, transactional `+1 Support`. |
| **6. `workforce-service`** | **Java 21 + Spring Boot 3.3 (AWS Lambda Web Adapter + SnapStart) + Spring Security** | Enforces strict Dept/Office isolation (`403 CROSS_DEPARTMENT_FORBIDDEN`), Haversine `<= 30m` resolution geofence (`403 GEOFENCE_DISTANCE_EXCEEDED`), Department-only Red Flag, and Admin Discard/Kill-Switch. |
| **7. `voting-service`** | **Node.js 20 (TypeScript) + AWS SDK v3 DynamoDB + Amazon EventBridge Scheduler** | Conditional DynamoDB writes (`attribute_not_exists(SK)`) enforce 1-citizen-1-vote; EventBridge 48h evaluation (`>50%` approval with min quorum -> `CLOSED` & purged from map; `<=50%` -> `REOPENED`). |
| **8. `notification-social-service`** | **Python 3.11 Lambda + `boto3` (SNS, EventBridge) + `tweepy` (Twitter/X API v2) + `requests`** | Dual-target intake routing strictly to **Dept Head + Responsible Office Head**. SLA breach & 24h unviewed checks trigger Tier-4 auto-tweet with photo/tag lookup and Admin kill-switch check. |
| **9. `analytics-map-service`** | **Node.js 20 (TypeScript) + `supercluster` + AWS Lambda + CloudFront** | Excludes `CLOSED` and `DISCARDED` statuses. Returns clustered GeoJSON with `Cache-Control: public, max-age=15`. |

---

## 2. Forbidden / Rejected Technologies (Do NOT Suggest or Generate)

Unless the user explicitly asks to migrate post-hackathon, **NEVER** generate configs, Dockerfiles, or code for:
- ❌ **Amazon Aurora Serverless / PostgreSQL / PostGIS / RDS** (Use `@turf/turf` in-memory + DynamoDB)
- ❌ **Amazon ElastiCache / Redis / Qdrant** (Use DynamoDB TTL cache + CloudFront headers + API Gateway throttling)
- ❌ **Apache Kafka / RabbitMQ / Debezium** (Use Amazon EventBridge + Amazon SQS)
- ❌ **Kubernetes (EKS) / ECS / EC2 / Kong / Traefik / Docker Compose production infra** (Use AWS API Gateway HTTP APIs + AWS Lambda + AWS SAM)
- ❌ **Grafana / Loki / Prometheus / ELK Stack** (Use Amazon CloudWatch + AWS X-Ray)

---

## 3. Mandatory Architectural & API Standards

Every backend service MUST follow:
1. **3-Layer Pattern:** `Controller -> Service (interface + impl) -> Repository (interface + impl)`. Zero business logic in Controllers or Repositories.
2. **4-Tier Model Separation:** `POJO.req -> DTO -> Entity -> DTO -> POJO.res`. Never return raw DynamoDB Entity items to API clients.
3. **Universal REST Response Envelope (`/v1/*`):**
   - `success` (boolean), `statusCode` (int), `message` (string), `data` (object|null), `error` (`{ errorCode, details, fieldErrors }` | null), `metadata` (`{ timestamp, correlationId, path, version }`).
4. **Shared Database (`JanSetuMasterTable` Single-Table DynamoDB):**
   - Primary Key: `PK`, `SK`
   - `GSI-1` (`GSI1_PK`, `GSI1_SK`): `METADATA` indexes Dept Head (`DEPT#<dept>#<district>`), a co-transacted lightweight `SK=OFFICE_INDEX` item indexes Office Head (`OFFICE#<officeId>`, `SK=<dept>#<status>#<ts>`), and `SK=RED_FLAG` indexes Admin Fraud Queue (`ADMIN#FRAUD_QUEUE`). Note: `officeId` values MUST NOT include an `OFFICE#` prefix (use `"MUM_KW"`, not `"OFFICE#MUM_KW"`).
   - `GSI-2` (`GSI2_PK`, `GSI2_SK`): Spatial Geohash (`GEO#<geohash_5>`).
   - `GSI-3` (`GSI3_PK`, `GSI3_SK`): Sparse SLA Pending Scanner (`SLA#PENDING`, epoch deadline) — attached ONLY when `REPORTED` or `REOPENED` and removed on `PENDING_CITIZEN_VOTE`, `RED_FLAGGED`, `CLOSED`, or `DISCARDED`.
5. **Core Feature Guardrails:**
   - **AI Department & Office Prediction:** `ai-gateway-service` predicts `departmentCode`, `departmentName`, `infrastructureAssetHint`, and `predictedOfficeType` from media + description; `gis-service` maps `(district, department, territory + assetHint)` to the exact non-uniform Responsible Office Name & Dual Heads, with AI geographic fallback if outside pilot GeoJSON boundaries.
   - Notifications on `issue.reported` go ONLY to **Department Head + Responsible Office Head** (never raw intake spam to JEs), with idempotent tweet flags (`socialMediaEscalated`) preventing duplicate Tier-4 posts.
   - Live camera-only capture (`captureMode === "ENVIRONMENT_CAMERA"`), video max 15s / 25MB, photo max 2MB; presigned URLs valid 180s.
   - Officer resolution requires Haversine distance `<= 30` meters (`403 GEOFENCE_DISTANCE_EXCEEDED`).
   - Voting enforces `role === "CITIZEN"` and configurable `VOTE_MIN_QUORUM` (default `1` for hackathon demo, `2` for production); `CLOSED` and `DISCARDED` issues are strictly excluded from active map pin feeds.

---

## 4. Reference Specifications

All detailed schemas, endpoints, and pseudocode live in the conversation brain directory (accessible when needed):
- **Primary Build Guide:** `jansetu_service_wise_build_blueprint.md`
- **API & DB Contracts:** `jansetu_services_low_level_design_and_api_spec.md`
- **Requirements & Semantic IDs:** `jansetu_functional_nonfunctional_requirements.md`
- **Personas, State Machine & Scenarios:** `jansetu_scenarios_workflows_personas.md`
- **Team Division & Sprint Plan:** `jansetu_team_execution_plan.md`

---

## 5. Locked Team AWS Infrastructure Ownership (All Sprints)

- **Member B (Exclusive AWS Lead):** Owns ALL AWS infrastructure, IAM/Cognito, `infra/template.yaml`, `infra/seed_aws.py`, `sam build && sam deploy`, AWS Amplify frontend hosting/deployment, and CloudWatch/X-Ray observability checks across every sprint.
- **Member A & Member C (Application Code Only):** Do NOT assign AWS Console setup, `infra/template.yaml`, `sam deploy`, AWS Amplify hosting, IAM/S3/DynamoDB ops, or CloudWatch/X-Ray verification to Member A or Member C in any sprint. Members A & C focus strictly on local service code, frontend/backend logic, and local unit tests (`npm test`, `pytest`).

---

## 6. Locked 3-Tier Git Branch Structure (`main -> integration -> member-*/sprint*`)

- **`main`:** Clean production/demo baseline; ONLY updated by merging verified **`integration`**.
- **`integration`:** Team staging & live AWS integration branch; all sprint branches merge here for Member B's unified `sam deploy` and E2E Sprint checkpoint verification.
- **`member-{a|b|c}/sprint{1|2|3}-*`:** Individual member sprint feature branches created off `integration` (or `main` when initializing `integration`) with strict folder isolation.
