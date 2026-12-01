
# JanSetu – AI-Powered Civic Grievance Management Platform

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

### 2. Install Frontend Dependencies

```bash
cd apps/jansetu-web
npm install
```

### 3. Configure Environment Variables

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
