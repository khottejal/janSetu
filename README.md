# JanSetu — AI-Powered & GIS-Enabled Civic Grievance Platform

[![AWS Serverless](https://img.shields.io/badge/Cloud-AWS%20Serverless-FF9900?style=flat-square&logo=amazonaws&logoColor=white)](https://aws.amazon.com/)
[![Frontend](https://img.shields.io/badge/Frontend-React%2018%20%7C%20TypeScript%20%7C%20Vite-2563EB?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![AI](https://img.shields.io/badge/AI-Bedrock%20%7C%20Gemini%20%7C%20Rekognition-059669?style=flat-square)](https://aws.amazon.com/bedrock/)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-AWS%20Amplify-0F172A?style=flat-square)](https://main.dezz54qem2gxz.amplifyapp.com/)

**JanSetu** is an end-to-end civic grievance redressal and accountability platform that connects citizens with urban, rural, and highway government offices using **live camera verification**, **multimodal AI**, and **polygon GIS routing**.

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

## System Architecture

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
| **Backend Microservices** | Node.js 20 (TypeScript), Python 3.11 (FastAPI), Java 21 |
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
- Java 21 (for `voting-service` / `notification-social-service` if running locally)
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

## Data Sources & Synthetic Datasets

| Dataset / Service | Source / API Link | Repository Reference | Usage in JanSetu |
| :--- | :--- | :--- | :--- |
| **Reverse Geocoding & Address Lookup** | [OpenStreetMap Nominatim API](https://nominatim.openstreetmap.org/) | `apps/jansetu-web/src/services/geocodeApi.ts`, `services/gis-service` | Converts live GPS `(lat, lng)` into State, District, Taluka, Village/Ward, and Urban/Rural classification |
| **Administrative & District Boundaries** | [OpenStreetMap](https://www.openstreetmap.org/) / Public Census References | [`infra/seed-data/district_boundaries.json`](infra/seed-data/district_boundaries.json), [`infra/seed-data/districts.json`](infra/seed-data/districts.json) | District spotlight masks & territory map boundaries |
| **Urban Wards, Rural Blocks & Highways** | Public Municipal / Panchayat / NHAI Spatial References | [`urban_wards.geojson`](infra/seed-data/urban_wards.geojson), [`rural_blocks.geojson`](infra/seed-data/rural_blocks.geojson), [`highways_nhai_pwd.geojson`](infra/seed-data/highways_nhai_pwd.geojson) | Polygon GIS point-in-polygon jurisdiction routing (`Turf.js`) |
| **Districts, Talukas & Villages Directory** | Public Maharashtra Revenue & Civic Structure | [`infra/seed-data/areas/`](infra/seed-data/areas/) | Cascading State -> District -> Taluka -> Village/City filters |
| **Departments & Civic Categories** | Modeled on [Aaple Sarkar Portal](https://aaplesarkar.mahaonline.gov.in/) | [`infra/seed-data/aaple_sarkar/`](infra/seed-data/aaple_sarkar/), [`issue_map.json`](infra/seed-data/issue_map.json) | Department codes, subcategories, and SLA mapping |
| **Officers, JEs, Issues & Audit Logs** | Clearly Labelled **Synthetic Demo Data** | [`office_directory.json`](infra/seed-data/office_directory.json), [`docs/TESTING_GUIDE.md`](docs/TESTING_GUIDE.md) | Mock government accounts (`*.maharashtra.gov.in`, `*.jansetu.in`), sandbox OTP (`482910`) / PIN (`1234`), and sample tickets (no real PII or payments) |

---

---

## Testing & Demo Walkthrough
See **[docs/TESTING_GUIDE.md](docs/TESTING_GUIDE.md)** for full step-by-step test flows and ready-to-use synthetic credentials across all 5 portals.

---

**JanSetu — Connecting Citizens, Technology, and Governance.**
