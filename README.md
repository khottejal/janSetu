# JanSetu — AI-Powered & GIS-Enabled Civic Grievance Platform

[![AWS Serverless](https://img.shields.io/badge/Cloud-AWS%20Serverless-FF9900?style=flat-square&logo=amazonaws&logoColor=white)](https://aws.amazon.com/)
[![Frontend](https://img.shields.io/badge/Frontend-React%2018%20%7C%20TypeScript%20%7C%20Vite-2563EB?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![AI](https://img.shields.io/badge/AI-Bedrock%20%7C%20Gemini%20%7C%20Rekognition-059669?style=flat-square)](https://aws.amazon.com/bedrock/)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-AWS%20Amplify-0F172A?style=flat-square)](https://main.dezz54qem2gxz.amplifyapp.com/)

**JanSetu** (*"Bridge for Citizens"*) is an end-to-end civic grievance redressal and accountability platform that connects citizens with urban, rural, and highway government offices using **live camera verification**, **multimodal AI**, and **polygon GIS routing**.

### Why JanSetu?
Civic complaints often get lost in manual department routing, flooded with duplicate/fake reports, or closed on paper without real repair work. JanSetu closes this trust gap by ensuring every issue is **verified at capture, routed automatically to the right authority, repaired at the exact GPS location, and confirmed by both AI and citizens before final closure**.

---

## Quick Links

- **Live Citizen & Unified Hub:** https://main.dezz54qem2gxz.amplifyapp.com/
- **Live Operations Portal (Admin / Dept / Office / Field JE):** https://main.dezz54qem2gxz.amplifyapp.com/ops/login
- **End-to-End Testing Guide & Demo Credentials:** [docs/TESTING_GUIDE.md](docs/TESTING_GUIDE.md)

---

## Problem & Solution

| Traditional Civic Portals | JanSetu Solution |
| :--- | :--- |
| Manual department misrouting & delays | **Polygon GIS + AI Routing** automatically assigns Urban Wards, Rural Blocks, and PWD/NHAI Highways |
| Gallery uploads, spam & duplicate noise | **Live-Only Camera + AI Pre-Check** rejects selfies/non-civic frames and merges nearby duplicates |
| Unverified "paper closures" without real work | **3-Gate AI Fix Verification** enforces `<=30m` GPS geofence, anti-tamper pHash, and Before/After visual comparison |
| Zero citizen visibility after complaint | **48-Hour Citizen Dispute Window** lets citizens approve closure or submit a geofenced reopen proof |

---

## Production-Standard Microservices Architecture

JanSetu is built on a **production-standard, serverless microservices architecture** on AWS — decoupling authentication, media processing, spatial GIS routing, AI vision, core issue state, workforce operations, and async notifications into **9 independently deployable services** behind Amazon API Gateway with JWT role-based isolation, EventBridge/SQS event-driven pipelines, DynamoDB single-table design, and multi-provider AI failover.

```mermaid
flowchart LR
  C["Citizen PWA (React + Leaflet)"] -->|Live Photo + GPS| APIGW["Amazon API Gateway + JWT Authorizer"]
  O["4-Role Ops Portal (Admin / Dept / Office / JE)"] -->|Role-Scoped APIs| APIGW

  APIGW --> IAM["IAM & Auth Service (Cognito)"]
  APIGW --> MEDIA["Media Presigner & Worker (S3)"]
  APIGW --> GIS["GIS Service (Turf.js + GeoJSON + Nominatim)"]
  APIGW --> CORE["Issue Core Service (DynamoDB)"]
  APIGW --> WF["Workforce Ops Service (Admin / Dept / Office / JE)"]
  APIGW --> AI["AI Gateway (Bedrock + Gemini + Rekognition)"]

  CORE -->|EventBridge| WF
  WF -->|3-Gate Proof & Spam Check| AI
  CORE -->|Escalations & Alerts| NOTIF["Notification & Social Escalation (SQS/SNS)"]
```

---

## Conceptual Flows

### Visual Flow Diagrams
| Flow Diagram | Description | Link |
| :--- | :--- | :--- |
| **Citizen / User Flow** | End-to-end citizen live reporting, tracking, and 48h verification journey | [View User Flow](https://drive.google.com/file/d/1DwhnZ_C0UN7j6PCMrjvG4zBz4-LGJhFE/view?usp=sharing) |
| **Departmental & Operations Flow** | State Admin, Department Head, Office Head, and Field JE operational workflow | [View Departmental Flow](https://drive.google.com/file/d/1abpogxEYkFsWy1zl0O050FuSNRJpzY4C/view?usp=sharing) |
| **Agentic AI Verification Flow** | Autonomous 3-gate AI fix verification, framing hints, and spam detection pipeline | [View Agentic Verification Flow](https://drive.google.com/file/d/1odaVlG_NtTXmaqU1gWD91EPlskwIxzZf/view?usp=sharing) |

### End-to-End Conceptual Pipeline
| Flow | Pipeline Stages |
| :--- | :--- |
| **1. Citizen Live Capture & AI Gate** | Live Camera + GPS -> Real-time AI Civic Pre-Check & Duplicate Detection -> S3 Presigned Upload |
| **2. Precision GIS & AI Routing** | Polygon GIS (`Urban` / `Rural` / `Highway`) + Nominatim Reverse Geocoding -> EventBridge -> Target Office Queue |
| **3. Governance & Field Operations** | State Admin (Oversight) -> Dept Head (District Territory Map & Escalations) -> Office Head (JE Assignment & Dependencies) |
| **4. 3-Gate AI Fix & Spam Verification** | Field JE `<=30m` Rear-Camera Proof -> Gate 1 (GPS + pHash + Clarity) -> Gate 2 (Before/After AI Vision) -> Gate 3 (Confidence Policy) |
| **5. Citizen 48h Dispute & Closure** | Citizen Notification -> Before/After Comparison -> **Approve Fix** (`CLOSED`) or `<=30m` **Reopen Proof** |

---

## Key Features

### 1. Citizen PWA (`apps/jansetu-web`)
- **Live Camera Reporting:** Captures real-time photos/videos with instant AI civic pre-check and duplicate detection.
- **Interactive Live Map:** District-locked Leaflet map with category filters, severity pins, and community upvoting.
- **Real-Time Tracking & 48h Dispute Window:** Live 7-step timeline synced with Field JE updates, Before/After photo comparison, **Approve Fix**, and **Disagree (Reopen Photo)** within 30m.

### 2. 4-Role Operations Portal (`apps/jansetu-v2-ui`)
- **State Admin:** District-filtered department directory, department onboarding, **AI Monitor** (autonomous audit log & confidence metrics), SLA reports, and social escalation kill-switch.
- **Department Head:** District Territory Map with boundary spotlight mask, office management, SLA escalations, and unclaimed-issue routing.
- **Office Head:** Live issue queue, Field JE assignment, inter-departmental **Blocked Dependencies** resolution, and Field Officer SLA leaderboard with CSV export.
- **Field Junior Engineer (JE):** Mobile companion with `<=30m` geofenced rear-camera capture, **Ghost ON/OFF** landmark overlay, live AI angle guidance, **3-Gate Fix Verification**, and AI-backed **Report Spam / Fake Issue** workflow.

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, Leaflet, React-Leaflet, Framer Motion |
| **Backend Microservices** | Node.js 20 (TypeScript), Python 3.11 (FastAPI) |
| **AI & Computer Vision** | Amazon Bedrock, Google Gemini Flash, Amazon Rekognition |
| **GIS & Spatial** | Turf.js, GeoJSON Polygons (Urban/Rural/Highways), OpenStreetMap Nominatim |
| **AWS Infrastructure** | API Gateway, AWS Lambda, DynamoDB (Single-Table Design), Amazon S3, Cognito, EventBridge, SQS, SNS, AWS SAM, AWS Amplify |

---

## Microservices Overview

| Service | Path | Responsibility |
| :--- | :--- | :--- |
| `iam-service` | `services/iam-service` | Cognito auth, OTP/PIN login, JWT authorizer & role claims |
| `media-service` | `services/media-service` | S3 presigned uploads, image/video processing & keyframes |
| `ai-gateway-service` | `services/ai-gateway-service` | Civic pre-check, classification, duplicate check, live frame-hint, 3-gate fix/reopen/spam verification |
| `gis-service` | `services/gis-service` | Urban/rural/highway polygon matching & Nominatim fallback |
| `issue-core-service` | `services/issue-core-service` | Complaint creation, tracking timeline, citizen approve/reopen |
| `workforce-service` | `services/workforce-service` | Admin, Dept Head, Office Head, and Field JE operations + EventBridge consumer |
| `voting-service` | `services/voting-service` | Community verification & dispute window evaluation |
| `analytics-map-service` | `services/analytics-map-service` | Geospatial clustering & public scoreboard metrics |
| `notification-social-service` | `services/notification-social-service` | SLA breach alerts & social escalation workflows |

---

## Local Setup & Development

### Prerequisites
- Node.js 20+ & npm
- Python 3.11+
- AWS CLI & AWS SAM CLI (for backend deployment)

### 1. Clone the Repository
```bash
git clone https://github.com/khottejal/janSetu.git
cd janSetu
```

### 2. Run Frontend Apps
**Citizen PWA (`apps/jansetu-web`):**
```bash
cd apps/jansetu-web
npm install
npm run dev
```

**Operations Portal (`apps/jansetu-v2-ui`):**
```bash
cd apps/jansetu-v2-ui
npm install
npm run dev
```

### 3. Build & Test Backend Services
**Workforce Service (Node.js/TypeScript):**
```bash
cd services/workforce-service
npm install
npm run build
npm test
```

**AI Gateway Service (Python/FastAPI):**
```bash
cd services/ai-gateway-service
pip install -r requirements.txt
python -m pytest -q
```

> **Note:** Configure `.env` variables (API Gateway URL, Cognito IDs, S3 buckets, and AI keys) before running against live AWS resources. Never commit secrets or `.env` files to GitHub.

---

## Data Sources & External APIs

| Dataset / API | Source Link | Usage in JanSetu |
| :--- | :--- | :--- |
| **JanSetu Curated Civic & Governance Dataset** | [JanSetu Structured Dataset (Google Sheets)](https://docs.google.com/spreadsheets/d/1M71av6wpkoWMTht6grokWe3DJLEHWgHV/edit?usp=drive_link&ouid=117914118589593222418&rtpof=true&sd=true) | Synthetic governance hierarchy covering States, Districts, Talukas, Villages/Wards, Departments, Office Directories, and Civic Categories |
| **OpenStreetMap Nominatim API (Reverse & Search)** | [Nominatim API Docs](https://nominatim.org/release-docs/latest/api/Overview/) | Live GPS `(lat, lng)` reverse geocoding to State, District, Taluka, Village/City, and Urban/Rural detection |
| **OpenStreetMap & Tile / Spatial Data** | [openstreetmap.org](https://www.openstreetmap.org/) | Interactive map tiles, district boundary polygons, Urban Wards, Rural Blocks, and PWD/NHAI Highway corridors (`Turf.js`) |
| **Aaple Sarkar Portal (Taxonomy Reference)** | [aaplesarkar.mahaonline.gov.in](https://aaplesarkar.mahaonline.gov.in/) | Reference structure for Maharashtra civic departments, grievance subcategories, and SLA timelines |
| **Google Gemini API** | [ai.google.dev](https://ai.google.dev/) | Multimodal civic classification, live camera framing hints, duplicate comparison, and Before/After fix/spam verification |
| **Amazon Bedrock & Amazon Rekognition** | [aws.amazon.com/bedrock](https://aws.amazon.com/bedrock/) | Primary vision classification, content moderation, and non-civic image guardrails |

---

---

## Testing & Demo Walkthrough
See **[docs/TESTING_GUIDE.md](docs/TESTING_GUIDE.md)** for full step-by-step test flows and ready-to-use synthetic credentials across all 5 portals.

---

**JanSetu — Connecting Citizens, Technology, and Governance.**
