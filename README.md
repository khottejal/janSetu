# JanSetu — Location-First Civic Intelligence Platform

> 1. Problem & Solution Overview

Maharashtra's existing civic grievance portal (grievances.maharashtra.gov.in) requires citizens to manually identify administrative boundaries, select a department and grievance subtype from long dropdowns, and write a structured complaint. Many citizens drop off or misroute complaints.

JanSetu replaces that manual form with a camera-first, AI- and GIS-automated Progressive Web App (PWA):

Citizen captures live camera evidence on-site (no gallery uploads).
GPS coordinates + in-memory GeoJSON boundary checks resolve the exact district, local body, and responsible office.
Multimodal AI classifies the department, issue subcategory, asset type, severity, and drafts the complaint summary automatically.
Once resolved within a strict 30m geofence, nearby citizens verify the before/after proof by voting before the issue is closed and cleared from the active map.

---

## Monorepo Structure

```text
jansetu/
├── GEMINI.md                     # Locked tech stack, AWS Lead & 3-tier branch rules
├── README.md                     # Repository setup & branch workflow guide
├── amplify.yml                   # AWS Amplify build spec pointing to apps/jansetu-web
├── .env.aws.example              # Shared Step Zero CloudFormation outputs template
├── infra/
│   ├── template.yaml             # Single shared AWS SAM template (ONLY Member B deploys)
│   ├── seed_aws.py               # Cognito + DynamoDB demo users & CONFIG#GLOBAL seeder
│   └── seed-data/                # Pilot GeoJSON boundaries + 6-dept office_directory.json
├── shared/
│   ├── contracts/                # Frozen TypeScript contracts (errorCodes, envelope, dynamoKeys, logger, types)
│   ├── contracts_py/             # Frozen Python equivalents for Media, AI & Notification services
│   └── sync_contracts.ps1        # Syncs shared contracts & GIS seed data into every service cleanly
├── apps/
│   └── jansetu-web/              # Service 0: React 18 + Vite 5 + TS + Tailwind + Leaflet PWA
└── services/
    ├── iam-service/              # Service 1: Node 20 TS + Cognito + Lambda Authorizer
    ├── media-service/            # Service 2: api-presigner-ts (Node 20 TS) + video-worker-py (Py 3.11 + FFmpeg)
    ├── ai-gateway-service/       # Service 3: Python 3.11 + FastAPI + Mangum + Bedrock/Gemini
    ├── gis-service/              # Service 4: Node 20 TS + @turf/turf + ngeohash
    ├── issue-core-service/       # Service 5: Node 20 TS + DynamoDB Transactions + EventBridge
    ├── workforce-service/        # Service 6: Java 21 + Spring Boot 3.3 + SnapStart (Sprint 2)
    ├── voting-service/           # Service 7: Node 20 TS + EventBridge Scheduler (Sprint 2)
    ├── notification-social-service/ # Service 8: Python 3.11 + SNS + Tweepy (Sprint 2)
    └── analytics-map-service/    # Service 9: Node 20 TS + supercluster
```

---

## 3-Tier Branch Hierarchy (`main -> integration -> member-*/sprint*`)

```text
main                                    # Protected production baseline (promotes ONLY from integration after all E2E checkpoints pass)
└── integration                         # Active staging & AWS integration branch (Member B deploys SAM & runs E2E checks here)
    ├── member-a/sprint1-map-camera     # Member A Sprint 1: amplify.yml, apps/jansetu-web/, services/analytics-map-service/
    ├── member-b/sprint1-auth-gis-core  # Member B Sprint 1: iam-service, gis-service, issue-core-service, infra/template.yaml
    ├── member-c/sprint1-media-ai       # Member C Sprint 1: media-service, ai-gateway-service
    ├── member-a/sprint2-voting         # Member A Sprint 2: services/voting-service/
    ├── member-b/sprint2-workforce-java # Member B Sprint 2: workforce-service, infra/template.yaml
    └── member-c/sprint2-notifications  # Member C Sprint 2: notification-social-service
```

| Member | Sprint 1 Branch | Sprint 2 Branch | Owned Services & Folders |
| :--- | :--- | :--- | :--- |
| **Member A** | `member-a/sprint1-map-camera` | `member-a/sprint2-voting` | `amplify.yml`, `apps/jansetu-web/`, `services/analytics-map-service/`, `services/voting-service/` |
| **Member B** | `member-b/sprint1-auth-gis-core` | `member-b/sprint2-workforce-java` | `services/iam-service/`, `gis-service/`, `issue-core-service/`, `workforce-service/`, **`infra/template.yaml`** |
| **Member C** | `member-c/sprint1-media-ai` | `member-c/sprint2-notifications` | `services/media-service/`, `ai-gateway-service/`, `notification-social-service/` |

---

## First-Time Team Setup (Branch From `integration`)

```powershell
# Always branch sprint feature work from origin/integration (NEVER push unverified code directly to main)
git fetch origin
git checkout -b member-<a|b|c>/sprint<N>-<feature> origin/integration

# Sync frozen TS/Python contracts and GIS seed data into all service folders
cd "d:\Aws Hackthon\jansetu\shared"
.\sync_contracts.ps1
```

> **CRITICAL RULES:**
> 1. Only **Member B** edits AWS infra (`infra/template.yaml`, `infra/seed_aws.py`), runs `sam build && sam deploy`, configures AWS Amplify, or checks CloudWatch/X-Ray.
> 2. Members A & C push their `member-*/sprint*` branches -> merge into **`integration`** -> Member B deploys & verifies E2E -> **`integration`** promotes cleanly into **`main`**.
