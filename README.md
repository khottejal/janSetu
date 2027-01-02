
# JanSetu – AI-Powered Civic Grievance Management Platform

---

## Live Demo

- **Citizen & Unified Portal Hub:** https://main.dezz54qem2gxz.amplifyapp.com/
- **Operations Portal (Department Head / Office Head / Admin / Field JE):** https://main.dezz54qem2gxz.amplifyapp.com/ops/login

> **Note:** All preloaded governance accounts, sample issues, and OTPs below are **clearly labelled synthetic demo data** (no real personal data or live SMS/payment charges).

### Demo Credentials (Sangli / Miraj & Mumbai)

| Portal | Login Identifier | OTP / PIN |
| :--- | :--- | :--- |
| **Citizen** | Any 10-digit Indian mobile number (e.g. `9876543210`) | OTP: `482910` |
| **Field JE (Sangli Roads)** | Employee ID: `MH-SAN-JE-042` (`amit.kulkarni@maharashtra.gov.in`) | PIN: `1234` |
| **Field JE (Sangli Water)** | Employee ID: `MH-SAN-WS-012` (`v.jadhav@maharashtra.gov.in`) | PIN: `1234` |
| **Office Head (Sangli Roads)** | `pravin.shinde@maharashtra.gov.in` | OTP: `482910` |
| **Office Head (Sangli Water)** | `sunita.patil@maharashtra.gov.in` | OTP: `482910` |
| **Department Head (Roads)** | `rajesh.deshmukh@maharashtra.gov.in` | OTP: `482910` |
| **State Admin** | `ankita.mehta@jansetu.in` | OTP: `482910` |

---

## Project Overview

JanSetu is an AI-powered, GIS-enabled civic grievance management platform that simplifies complaint registration, department allocation, and resolution verification.

Citizens can report civic issues using live camera evidence. AI automatically classifies complaints, GIS identifies the responsible authority, and nearby citizens verify completed work through voting.

## Key Features

- **Live Camera Reporting:** Capture real-time evidence directly through the device camera.
- **AI Classification:** Automatically identifies issue categories, departments, and severity.
- **GIS Integration:** Identifies districts, local bodies, and responsible offices using GPS.
- **Smart Allocation:** Routes complaints to the appropriate department.
- **Geofenced Resolution:** Validates resolution evidence within a 30-metre radius.
- **Citizen Voting:** Enables citizens to verify completed complaints.
- **Admin Dashboard:** Supports monitoring, fraud detection, and escalation.

## Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React 18, Vite, TypeScript, Tailwind CSS |
| Maps | Leaflet, React Leaflet |
| Backend | Node.js 20, Python 3.11, Java 21 |
| AI | Amazon Bedrock, Google Gemini, Rekognition |
| Database | Amazon DynamoDB |
| Storage | Amazon S3 |
| Authentication | Amazon Cognito |
| API | AWS API Gateway |
| Compute | AWS Lambda |
| Messaging | EventBridge, SQS, SNS |
| Hosting | AWS Amplify |

## Microservices Architecture

| Microservice | Responsibility |
|---|---|
| IAM Service | Authentication and authorization |
| Media Service | Evidence upload and processing |
| AI Gateway | AI classification and moderation |
| GIS Service | Location and jurisdiction identification |
| Issue Core | Complaint creation and tracking |
| Workforce Service | Department allocation and resolution |
| Voting Service | Citizen verification |
| Analytics Map | Map visualization and analytics |
| Notification Social | Alerts and SLA escalation |

## Application Workflow

1. Citizen captures live photographic evidence.
2. GPS identifies the geographical location.
3. AI classifies the complaint.
4. GIS identifies the responsible department and office.
5. Complaint is assigned to the appropriate authority.
6. Field personnel upload resolution evidence.
7. Nearby citizens vote on the resolution.
8. Approved complaints are closed; rejected complaints are reopened.

## Getting Started

### Prerequisites

Install the following tools:

- Git
- Node.js 20+
- npm
- Python 3.11
- Java 21
- AWS CLI
- AWS SAM CLI

### 1. Clone the Repository

```bash
git clone https://github.com/khottejal/janSetu.git
cd janSetu
```

### 2. Install & Run Frontend Apps

**Citizen PWA (`apps/jansetu-web`):**
```bash
cd apps/jansetu-web
npm install
npm run dev
```

**Operations Portal (`apps/jansetu-v2-ui` — Admin, Dept Head, Office Head, Field JE):**
```bash
cd apps/jansetu-v2-ui
npm install
npm run dev
```

### 3. Install & Test Backend Services

Each Node.js/TypeScript microservice (`services/workforce-service`, `services/issue-core-service`, `services/gis-service`, `services/iam-service`, etc.) can be built and tested independently:
```bash
cd services/workforce-service
npm install
npm run build
npm test
```

For the Python AI Gateway (`services/ai-gateway-service`):
```bash
cd services/ai-gateway-service
pip install -r requirements.txt
python -m pytest -q
```

### 4. Configure Environment Variables

Create a `.env` file using the environment variable template provided in the project, if available.

Configure the required application settings:

- API Gateway endpoint
- Amazon Cognito configuration
- AWS service configuration
- Application environment

**Note:** Never commit credentials, secret keys, or production environment files to GitHub.

## Running the Application

Navigate to the frontend directory:

```bash
cd apps/jansetu-web
```

Start the development server:

```bash
npm run dev
```

Open the URL displayed in your terminal, typically:

```text
http://localhost:5173
```

**Note:** Complete application functionality requires the dependent backend services, AWS resources, authentication configuration, and AI integrations to be available.

For individual backend services, refer to their respective configuration and dependency files.

## AWS Deployment

JanSetu uses AWS serverless infrastructure.

- **AWS Amplify:** Frontend hosting.
- **API Gateway:** API management.
- **AWS Lambda:** Microservice execution.
- **DynamoDB:** Application database.
- **Amazon S3:** Media storage.
- **Amazon Cognito:** Authentication.
- **EventBridge and SQS:** Asynchronous processing.

Infrastructure deployment is managed through AWS SAM templates in the `infra/` directory.

## Security and Reliability

- JWT-based authentication and role-based authorization.
- Department and office-level access isolation.
- Secure S3 presigned URLs.
- DynamoDB TTL-based AI caching.
- AI provider fallback mechanisms.
- SQS Dead Letter Queues.
- Geofenced resolution verification.
- Admin-controlled fraud review and escalation.

## Data Sources, Synthetic Data & Limitations

### Data Sources & Generation
- **Public GIS & Geographic Data:** District boundaries (`infra/seed-data/district_boundaries.json`), urban wards (`urban_wards.geojson`), rural blocks (`rural_blocks.geojson`), highway corridors (`highways_nhai_pwd.geojson`), and village/city lookups (`infra/seed-data/areas/`) were compiled from public administrative/OpenStreetMap references. Runtime reverse geocoding uses **OpenStreetMap Nominatim**.
- **Synthetic Governance & Operational Data:** Department catalogs, office directories (`office_directory.json`, `infra/seed-data/aaple_sarkar/`), officer/Field JE profiles (`*.maharashtra.gov.in`, `*.jansetu.in`), and seeded civic complaints/audit logs are **synthetic datasets** generated for testing and demonstration. **No real citizen PII, real government credentials, or real payment/SMS transactions are used.**

### Known Limitations
- **Geographic Scope:** Seeded GIS polygons and office directories currently focus on selected Maharashtra districts (Sangli, Pune, Satara, Kolhapur, Mumbai City, and Mumbai Suburban), with Nominatim + AI fallback for other coordinates.
- **Sandbox OTP & PIN:** Citizen and officer authentication uses demo OTP (`482910`) and PIN (`1234`) in sandbox mode rather than a paid live SMS gateway.
- **AI Provider Quotas:** Multimodal vision checks (Amazon Bedrock / Google Gemini) depend on external API rate limits and fall back automatically between providers.

## Future Enhancements

- Expand GIS coverage across Maharashtra.
- Onboard additional municipal and rural departments.
- Improve department-wise dashboards and reporting.
- Optimize SLA monitoring and citizen voting.
- Enhance AI-based complaint classification.

## Project Contributions

| Member | Responsibilities |
|---|---|
| Member A | Frontend PWA, Analytics Map, Voting Service |
| Member B | AWS Infrastructure, IAM, GIS, Issue Core, Workforce |
| Member C | Media Processing, AI Gateway, Notifications |

---

**JanSetu – Connecting Citizens, Technology, and Governance.**
