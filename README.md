JanSetu – AI-Powered Civic Grievance Management Platform

Team: Team Mixologists | Event: AWS Hackathon
Live Application: https://main.dezz54qem2gxz.amplifyapp.com

1. Project Overview

JanSetu is an AI-powered, GIS-enabled civic grievance management platform that simplifies complaint registration, department allocation, and resolution verification.

Citizens can report civic issues using live camera evidence. AI automatically classifies complaints, GIS identifies the responsible administrative authority, and nearby citizens verify completed work through voting.

2. Key Features
Live Camera Reporting: Capture real-time evidence without gallery uploads.
AI Classification: Automatically identifies issue categories, departments, and severity.
GIS Integration: Determines district, local body, and responsible office using GPS.
Smart Allocation: Routes complaints to the appropriate department.
Geofenced Resolution: Verifies field-level resolution within a 30-metre radius.
Citizen Voting: Enables citizens to verify completed complaints.
Admin Dashboard: Supports monitoring, fraud detection, and escalation.
3. Development Process

The project was developed through four phases:

Architecture & API Contracts: Defined shared API responses, DynamoDB schemas, and standardized service architecture.
Parallel Development: Distributed frontend, infrastructure, and microservice development across three team members.
GIS & Data Integration: Integrated Maharashtra grievance records, GeoJSON boundaries, and department directories.
Integration & Deployment: Connected AWS services, implemented AI fallback mechanisms, and deployed the application using AWS Amplify.
4. System Architecture

JanSetu follows a serverless microservices architecture.

Infrastructure:

Frontend: React 18, Vite, TypeScript, Tailwind CSS, Leaflet
API: AWS API Gateway
Authentication: Amazon Cognito
Compute: AWS Lambda
Database: Amazon DynamoDB
Storage: Amazon S3
AI: Amazon Bedrock, Google Gemini, Amazon Rekognition
Messaging: EventBridge, SQS, SNS
Hosting: AWS Amplify
5. Microservices
Service	Responsibility
IAM Service	Authentication and authorization
Media Service	Evidence upload and processing
AI Gateway	AI classification and moderation
GIS Service	Location and jurisdiction identification
Issue Core	Complaint creation and tracking
Workforce Service	Department allocation and resolution
Voting Service	Citizen verification
Analytics Map	Map visualization and analytics
Notification Social	Alerts and SLA escalation
6. Application Workflow
Citizen captures live evidence.
GPS identifies the geographical location.
AI classifies the complaint.
GIS identifies the responsible department.
Complaint is assigned to the appropriate authority.
Field personnel upload resolution evidence.
Nearby citizens vote on the resolution.
Approved complaints are closed; rejected complaints are reopened.
7. Getting Started
Prerequisites

Install the following tools:

Node.js 20+
npm
Git
Python 3.11 (for Python services)
Java 21 (for Java services)
AWS CLI (for AWS integration and deployment)
AWS SAM CLI (for infrastructure deployment)
Clone the Repository
bash
git clone https://github.com/khottejal/janSetu.git
cd janSetu

Install Dependencies

Install frontend dependencies:

bash
cd apps/jansetu-web
npm install

Configure Environment Variables

Create a .env file using the project's environment variable template, if available.

Configure the required values for:

API Gateway endpoint
Amazon Cognito
AWS service configuration
Application environment

Never commit actual credentials, secret keys, or production environment files.

8. Running the Application Locally

Start the frontend development server:

bash
cd apps/jansetu-web
npm run dev


Open the local URL displayed in your terminal, typically:

text
http://localhost:5173


Note: The frontend may require the deployed AWS API endpoints or locally running backend services. Start the required backend services and configure their environment variables before testing complete application workflows.

For individual backend services, refer to their respective README files and package configuration.

9. AWS Deployment

The application uses AWS serverless infrastructure.

Deployment components include:

AWS Amplify for frontend hosting.
API Gateway for API management.
Lambda for microservice execution.
DynamoDB for application data.
S3 for media storage.
Cognito for authentication.
EventBridge and SQS for asynchronous processing.

Infrastructure deployment is managed through AWS SAM templates in the infra/ directory.

Refer to the infrastructure configuration and AWS SAM deployment scripts for environment-specific deployment instructions.

10. Security & Reliability
JWT-based authentication and role-based authorization.
Department and office-level access isolation.
Presigned URLs for secure media uploads.
DynamoDB TTL-based AI caching.
AI provider fallback mechanisms.
SQS dead-letter queues for failed asynchronous tasks.
Geofenced resolution verification.
Admin-controlled fraud review and escalation.
11. Future Enhancements
Expand GIS coverage across Maharashtra.
Onboard additional municipal and rural departments.
Improve department-wise dashboards and reporting.
Optimize SLA monitoring and citizen voting mechanisms.
Expand AI-based complaint classification.
12. Team Contributions

Team Mixologists – AWS Hackathon

Member	Responsibilities
Member A	Frontend PWA, Analytics Map, Voting Service
Member B	AWS Infrastructure, IAM, GIS, Issue Core, Workforce
Member C	Media Processing, AI Gateway, Notifications

JanSetu – Connecting Citizens, Technology, and Governance.
