# KIIT ShareRide

A smart, verified student carpooling platform built for **KIIT University** students using **AWS Serverless & Cloud Services**. Students travelling along similar campus, hostel, railway station, and airport routes can offer rides or book available seats in real time—reducing travel costs, campus congestion, and carbon emissions.

---

## Core Architecture & AWS Services

| AWS Service | Role in KIIT ShareRide |
|---|---|
| **AWS Amplify** | Continuous deployment & global CDN hosting for the React + Vite frontend (`aws/amplify/amplify.yml`) |
| **Amazon Cognito** | Student authentication, JWT authorization, and `@kiit.ac.in` university email verification (`aws/cognito/`) |
| **Amazon API Gateway** | REST API routing, Cognito JWT Authorizer, throttling, and CORS (`aws/api-gateway/openapi.yaml`) |
| **AWS Lambda** | Serverless Node.js 20 compute for rides, smart route matching, bookings, cancellations, and notifications (`backend/functions/`) |
| **Amazon DynamoDB** | NoSQL persistence for `Users`, `Rides`, and `Bookings` with GSIs and atomic seat-count transactions (`backend/database/`, `aws/dynamodb/`) |
| **Amazon SNS** | Real-time SMS/email/push alerts to drivers and passengers on booking requests, approvals, and cancellations (`aws/sns/`) |
| **Amazon EventBridge & CloudWatch** | Scheduled ride-departure reminders & structured observability (`aws/lambda/template.yaml`) |

---

## Project Structure

```text
KIIT-ShareRide/
├── README.md
├── LICENSE
├── .gitignore
├── .env.example
├── docs/
│   ├── project-overview.md
│   ├── architecture.md
│   ├── features.md
│   ├── database-design.md
│   └── screenshots/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   └── package.json
├── backend/
│   ├── functions/
│   │   ├── createRide/index.js
│   │   ├── searchRides/index.js
│   │   ├── bookRide/index.js
│   │   ├── manageBooking/index.js
│   │   ├── cancelRide/index.js
│   │   └── notifications/index.js
│   ├── database/
│   ├── api/routes.md
│   ├── shared/
│   ├── local-server.js
│   └── package.json
├── aws/
│   ├── amplify/
│   ├── cognito/
│   ├── dynamodb/
│   ├── api-gateway/
│   ├── lambda/
│   └── sns/
└── tests/
    ├── frontend/
    └── backend/
```

---

## Quick Start (Local Development)

You can run the full stack locally without deploying to AWS first—the backend includes a local DynamoDB/SNS/Cognito-compatible adapter that invokes the exact same Lambda handlers (`backend/functions/*/index.js`).

### 1. Configure Environment
```bash
cp .env.example .env
```

### 2. Start Backend API Server
```bash
cd backend
npm install
npm run dev
```
The local API gateway runs on `http://localhost:4000` and seeds realistic KIIT campus routes (Campus 15, Patia, Master Canteen, Bhubaneswar Airport, Cuttack, etc.).

### 3. Start Frontend Web App
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. You can sign in using demo `@kiit.ac.in` accounts or register a new student account.

### 4. Run Tests
```bash
# Backend tests
cd backend && npm test

# Frontend tests
cd frontend && npm test
```

---

## Deploying to AWS

1. **Provision Infrastructure (SAM / CloudFormation):**
   ```bash
   cd aws/lambda
   sam build
   sam deploy --guided
   ```
2. **Initialize DynamoDB Tables (if deploying standalone):**
   ```bash
   bash aws/dynamodb/create-tables.sh
   ```
3. **Configure Frontend Environment:**
   Update `VITE_API_BASE_URL`, `VITE_COGNITO_USER_POOL_ID`, and `VITE_COGNITO_CLIENT_ID` in Amplify Console or `.env` with the SAM stack outputs.
4. **Connect Repository to AWS Amplify:**
   Amplify automatically detects `aws/amplify/amplify.yml` and deploys `frontend/dist`.

---

## Documentation
- [Project Overview](docs/project-overview.md)
- [System Architecture](docs/architecture.md)
- [Features & Smart Matching](docs/features.md)
- [Database Design](docs/database-design.md)
- [API Routes Reference](backend/api/routes.md)
Live project demo url - https://preview-3csb--kiit-shareride.amplify.app/
