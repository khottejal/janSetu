# JanSetu — Build Summary & Development Process

**Team:** Team Mixologists · **Event:** AWS Hackathon · **Live App:** https://main.dezz54qem2gxz.amplifyapp.com

---

## 1. Problem & Solution Overview

Maharashtra's existing civic grievance portal (`grievances.maharashtra.gov.in`) requires citizens to manually identify administrative boundaries, select a department and grievance subtype from long dropdowns, and write a structured complaint. Many citizens drop off or misroute complaints.

**JanSetu** replaces that manual form with a **camera-first, AI- and GIS-automated Progressive Web App (PWA)**:
1. Citizen captures live camera evidence on-site (no gallery uploads).
2. GPS coordinates + in-memory GeoJSON boundary checks resolve the exact district, local body, and responsible office.
3. Multimodal AI classifies the department, issue subcategory, asset type, severity, and drafts the complaint summary automatically.
4. Once resolved within a strict 30m geofence, nearby citizens verify the before/after proof by voting before the issue is closed and cleared from the active map.

---

## 2. Development Process (How We Built It)

### Phase 1: Contract-First Architecture & Frozen Schemas
Before writing service code, the team locked:
- **Universal API Envelope & Error Codes** in [`shared/contracts/envelope.ts`](file:///c:/Users/HP/Desktop/janSetu/shared/contracts/envelope.ts) and [`shared/contracts/errorCodes.ts`](file:///c:/Users/HP/Desktop/janSetu/shared/contracts/errorCodes.ts) so all `/v1/*` endpoints return a consistent `{ success, statusCode, message, data, error, metadata }` contract.
- **Single-Table DynamoDB Key Schema** in [`shared/contracts/dynamoKeys.ts`](file:///c:/Users/HP/Desktop/janSetu/shared/contracts/dynamoKeys.ts) (`PK`, `SK`, `GSI-1` for department/office/fraud queues, `GSI-2` for 5-char geohash spatial queries, and sparse `GSI-3` for SLA tracking).
- **3-Layer Service Standard** across every microservice: `Controller -> Service (interface + impl) -> Repository (interface + impl)` with strict `Request -> DTO -> Entity -> DTO -> Response` separation.

### Phase 2: Parallel Sprint Execution & Branch Isolation
Work was divided across three team members with strict folder isolation and a 3-tier Git branching model (`main` <- `integration` <- `member-*/sprint*`):

| Member | Ownership |
| :--- | :--- |
| **Member A** | Frontend PWA (`apps/jansetu-web`), `analytics-map-service`, `voting-service` |
| **Member B** | AWS SAM infrastructure (`infra/`), `iam-service`, `gis-service`, `issue-core-service`, `workforce-service` |
| **Member C** | `media-service` (TS presigner + Python FFmpeg worker), `ai-gateway-service`, `notification-social-service` |

### Phase 3: Real Grievance & GIS Data Integration
- Audited and structured real Maharashtra grievance records across **Sangli (`SAN`)**, **Kolhapur (`KOL`)**, **Mumbai (`MUM`)**, and **Pune (`PUN`)**.
- Built GIS boundary datasets (`urban_wards.geojson`, `rural_blocks.geojson`, `highways_nhai_pwd.geojson`) and `office_directory.json` in `infra/seed-data/` and bundled them into `gis-service/data/` for fast zero-DB spatial lookups.
- Partitioned cleaned Aaple Sarkar directory files (`infra/seed-data/aaple_sarkar/{DIST}_{DEPT}.json`) by district and department for S3 retrieval and AI-assisted office fallback outside pilot polygons.

### Phase 4: Integration, Resilience Hardening & AWS Deployment
- Connected all 9 Lambda microservices through **API Gateway HTTP API**, **EventBridge**, **SQS + DLQ**, and **EventBridge Scheduler**, hosted frontend via **AWS Amplify**.
- Hardened the AI pipeline after live deployment testing:
  - Added **DynamoDB TTL perceptual-hash caching** to avoid duplicate LLM calls on repeated evidence.
  - Configured an **AI circuit-breaker failover** in [`msi_router_helper.py`](file:///c:/Users/HP/Desktop/janSetu/services/ai-gateway-service/app/service/helper/msi_router_helper.py) from Amazon Bedrock to Google Gemini (`gemini-3.5-flash-lite` primary with `gemini-3.1-flash-lite` backup) when Bedrock model access or upstream Gemini capacity returns errors.
  - Added S3 read permissions and signed URL generation in `analytics-map-service` so map pin thumbnails render cleanly.

---

## 3. Serverless Architecture & Cost Model ($0/Month Free Tier)

Designed to run strictly on **AWS Free Tier Serverless** — zero EC2, zero RDS/PostGIS, zero Redis/ElastiCache, and zero NAT Gateways:

- **Frontend & Edge:** React 18 + Vite 5 + TypeScript + TailwindCSS + Leaflet (`react-leaflet`, `leaflet.markercluster`) + Recharts on **AWS Amplify** + CloudFront caching.
- **API & Auth:** **API Gateway HTTP API** with custom Node.js 20 Lambda Authorizer validating **Amazon Cognito** JWTs across separate Citizen and Officer pools.
- **Compute:** 9 polyglot **AWS Lambda** services (Node.js 20 TypeScript, Python 3.11 + FastAPI/Mangum + FFmpeg layer, Java 21 Spring Boot 3.3 with Lambda Web Adapter + SnapStart).
- **Storage & Database:** Single-table **Amazon DynamoDB** (`JanSetuMasterTable-dev`) + two **Amazon S3** buckets (`jansetu-media-raw` and `jansetu-media-processed`).
- **Async & Observability:** **Amazon EventBridge**, **EventBridge Scheduler**, **Amazon SQS + DLQ**, **Amazon SNS**, **AWS CloudWatch**, and **AWS X-Ray**.

---

## 4. Microservices Built

| Service | Runtime | Core Responsibility |
| :--- | :--- | :--- |
| **`iam-service`** | Node.js 20 (TS) | Citizen OTP + Officer Cognito login, JWT authorizer injecting `userId`, `role`, `deptCode`, `officeId`, `districtCode` |
| **`media-service`** | Node.js 20 (TS) + Python 3.11 | Live camera presigned URLs (180s), 2MB/15s caps, FFmpeg EXIF stripping, 720p scaling, `.webp` thumbnail & max-5 keyframes |
| **`ai-gateway-service`** | Python 3.11 (FastAPI + Mangum) | Rekognition content moderation, perceptual-hash DynamoDB cache, Bedrock -> Gemini classification & geo fallback |
| **`gis-service`** | Node.js 20 (TS) + `@turf/turf` | In-memory point-in-polygon resolution across wards, rural blocks, and NHAI/PWD highways |
| **`issue-core-service`** | Node.js 20 (TS) | Atomic counter Semantic IDs (`{DIST}-{OFFICE}-{DEPT}-{YEAR}-{SEQ}`), 30m duplicate check on `GSI-2`, transactional `+1` support |
| **`workforce-service`** | Java 21 (Spring Boot 3.3 + SnapStart) | Dept/office isolation, team delegation, `<= 30m` Haversine resolution geofence, red-flagging, Admin discard/kill-switch |
| **`voting-service`** | Node.js 20 (TS) | Conditional-write 1-citizen-1-vote, 48h EventBridge Scheduler evaluation (`>50%` closes & purges pin; else reopens) |
| **`analytics-map-service`** | Node.js 20 (TS) + `supercluster` | Clustered active map GeoJSON (`CLOSED` / `DISCARDED` excluded), signed thumbnails, public scoreboard |
| **`notification-social-service`** | Python 3.11 | Dual-target alerts strictly to Dept Head + Responsible Office Head, SLA monitoring, admin-gated social escalation |

---

## 5. End-to-End Civic Accountability Workflow

1. **Auto-Classified Reporting:** Live photo -> S3 upload -> FFmpeg keyframes -> AI classification + GIS office resolution -> 30m duplicate check -> Semantic ID created (`REPORTED`).
2. **Targeted Delegation:** Only Dept Head and Responsible Office Head are notified; Dept Head delegates to a Field JE (`WORK_ASSIGNED` -> `WORK_IN_PROGRESS`).
3. **Geofenced Proof:** Field JE must upload live "after" evidence within `<= 30m` of the reported GPS coordinates (`PENDING_CITIZEN_VOTE`).
4. **Citizen Verification:** Citizens inspect before/after proof and vote over a 48h window. Majority approval moves the issue to `CLOSED` and removes it from the active map; rejection returns it to `REOPENED`.
5. **Fraud & Escalation Guardrails:** Departments can red-flag spam/duplicates for Admin review (`RED_FLAGGED` -> `DISCARDED`), and unaddressed SLA breaches trigger escalation governed by an Admin kill-switch.

---

## 6. Next Steps

- Expand GIS GeoJSON boundary coverage beyond the pilot districts so fewer locations require AI geographic fallback.
- Onboard real municipal/rural department test accounts per district (`MUM`, `SAN`, `KOL`, `PUN`) and align district-wide vs. district-scoped inbox views.
- Tune SLA thresholds, voting quorum, and social escalation rules with municipal administrators.
