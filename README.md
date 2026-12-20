# ❄️ WinterAid

### Connecting Winter Resources with Communities in Need

**Winter Hacks | Built with AWS Amplify Gen 3**

WinterAid is a winter relief coordination platform designed to help NGOs manage donations, monitor inventory, prioritize shelter requests, allocate essential resources and track deliveries through a centralized dashboard.

## 🌍 The Problem

During winter, vulnerable communities face shortages of essential resources such as blankets, jackets, sweaters and winter kits.

NGOs often rely on spreadsheets, phone calls and manual records to coordinate relief operations. This can lead to:

- Delayed resource distribution.
- Inaccurate inventory records.
- Difficulty prioritizing urgent shelter requests.
- Poor visibility into delivery progress.
- Inefficient coordination between relief operations.

## 💡 Our Solution

WinterAid brings the entire winter relief management workflow into one digital platform.

It helps authorized NGO staff make informed decisions using database-backed information, reducing manual coordination and improving resource visibility.

## ✨ Key Features

| Module | Functionality |
|---|---|
| NGO Dashboard | Dynamic statistics, charts and operational overview |
| Authentication | Authorized staff login and session management |
| Donations | Record donated winter essentials |
| Inventory | Automatically update and monitor available resources |
| Shelter Requests | Create, review and prioritize shelter requirements |
| Resource Allocation | Allocate available resources to approved requests |
| Deliveries | Track delivery stages, completion and milestone timestamps |
| Recent Activity | View recorded operational activities |
| Responsive Design | Desktop and mobile-friendly dashboard |

## 🔄 How WinterAid Works

1. Authorized NGO staff log in.
2. Donations are recorded in the system.
3. Inventory quantities update automatically.
4. Shelter requests are created and prioritized.
5. Approved requests receive resource allocations.
6. Allocated resources are deducted from inventory.
7. Deliveries progress through their recorded workflow stages.
8. Completed deliveries update the corresponding allocation and shelter request when fulfillment conditions are met.
9. Dashboard statistics reflect recorded database information.

## ☁️ Built with AWS

WinterAid uses AWS Amplify Gen 3 as its local full-stack backend development environment.

The AWS integration supports:

- Authentication and session management.
- Backend client integration.
- PostgreSQL database access.
- Database migrations.
- Data access policies.
- Local full-stack development.

The application uses a functional local AWS Amplify backend rather than relying exclusively on static demonstration data.

No AWS cloud deployment has been performed.

## 🏗️ System Architecture

```mermaid
flowchart TD
    A[Authorized NGO Staff] --> B[React and Vite Frontend]
    B --> C[AWS Amplify Gen 3 Backend Client]
    C --> D[Authentication]
    C --> E[Database API]
    E --> F[Row-Level Security Policies]
    F --> G[PostgreSQL Database]
    G --> H[Database Triggers and Business Logic]
    H --> G
    G --> I[Donations and Inventory]
    G --> J[Shelter Requests and Allocations]
    G --> K[Deliveries and Activity Logs]
```

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| React | User interface |
| Vite | Frontend development and build |
| JavaScript | Application logic |
| CSS | Responsive styling |
| AWS Amplify Gen 3 | Local backend development |
| PostgreSQL | Persistent relational database |
| SQL | Database migrations and business logic |
| Docker | Local backend containers |
| Git and GitHub | Version control and collaboration |

## 🗄️ Database Design

WinterAid uses six primary application tables:

- `donations`
- `inventory`
- `shelter_requests`
- `allocations`
- `deliveries`
- `activity_logs`

Database triggers and constraints enforce important business rules, including inventory updates, allocation quantities, delivery status transitions and request fulfillment.

Five version-controlled SQL migrations define the database schema, business logic and security policies.

## 🔐 Security

WinterAid implements:

- Staff authentication.
- Authorized staff access checks.
- PostgreSQL row-level security.
- Restricted database permissions.
- Input validation.
- Database-enforced inventory constraints.
- Controlled allocation and delivery status transitions.
- Git exclusion rules for local credentials and sensitive configuration.

Local secrets and account passwords are intentionally excluded from this repository.

The application is a hackathon prototype and has not undergone a comprehensive production security audit.

## 🚀 Getting Started

### Prerequisites

- Node.js and npm
- Git
- Docker Desktop
- AWS CLI with Amplify Gen 3 local development support

### Clone the repository

```bash
git clone https://github.com/khushi101dev/winteraid.git
cd winteraid
```

### Install dependencies

```bash
npm ci
```

### Initialize the local backend

```bash
aws amplifygen3 local init --type fullstack --app winteraid
```

Start Docker Desktop before running the local backend.

```bash
aws amplifygen3 local run
```

### Apply database migrations

In a separate terminal, apply the included migrations if they have not already been applied:

```bash
aws amplifygen3 local migration apply
```

### Configure authorized staff

Create a local authentication user:

```bash
aws amplifygen3 local backend user create --email "admin@winteraid.example" --name "WinterAid Admin" --email-verified
```

Set a private password when prompted.

Using the local database administration interface, add the generated authentication user ID to the authorized staff table:

```sql
INSERT INTO winteraid_internal.authorized_staff
    (user_id, display_name, active)
VALUES
    ('YOUR_GENERATED_USER_ID', 'WinterAid Admin', true);
```

Replace the placeholder with the actual local authentication user ID.

### Open the application

If the frontend is not already running, start it in a separate terminal:

```bash
npm run dev
```

Open:

http://localhost:5173

The application requires a running local backend and an authorized staff account.

### Build the frontend

```bash
npm run build
```

## 📂 Project Structure

```text
winteraid/
├── migrations/
├── public/
├── src/
│   ├── lib/
│   │   ├── amplify.js
│   │   └── winteraidApi.js
│   ├── App.jsx
│   ├── App.css
│   ├── Login.jsx
│   ├── Login.css
│   ├── NGODashboard.jsx
│   ├── NGODashboard.css
│   ├── index.css
│   └── main.jsx
├── amplify.jsonc
├── package.json
├── package-lock.json
├── .gitignore
└── README.md
```

## 🧪 Testing

The following workflows were tested during development:

- Staff login and logout.
- Unauthorized account rejection.
- Session restoration after page refresh.
- Donation recording and inventory updates.
- Shelter request management.
- Resource allocation creation, editing and cancellation.
- Inventory restoration after allocation cancellation.
- Delivery status transitions.
- Automatic request fulfillment.
- Dashboard statistics and activity updates.
- Responsive delivery dashboard layout.

The final frontend production build completed successfully with 321 modules transformed.

## ❤️ Social Impact

WinterAid aims to help NGOs:

- Reduce resource wastage.
- Improve winter relief coordination.
- Identify urgent shelter requirements.
- Maintain accurate inventory records.
- Improve visibility into relief distribution.
- Deliver essential winter resources more efficiently.

Our goal is to help relief organizations reach vulnerable communities through better resource management.

## 📌 Current Status and Limitations

WinterAid is a functional hackathon prototype running in a local development environment.

- Cloud deployment has not been performed.
- Local staff accounts must be configured separately.
- Delivery progress represents recorded operational stages, not GPS tracking.
- Advanced concurrency, failure recovery and production security testing remain pending.
- Fresh-machine setup requires further verification.

## 🔮 Future Scope

- AWS cloud deployment.
- Public donation portal.
- Shelter self-service request submission.
- Location-based delivery tracking.
- Automated notifications.
- Multi-NGO collaboration.
- Advanced reporting and demand forecasting.

## 🎥 Demo Video

Watch the complete WinterAid project demonstration:

[▶ Watch WinterAid Demo Video on YouTube](https://youtu.be/gpPt96EJLLE)

The demonstration showcases the complete donation-to-delivery workflow, including inventory updates, shelter request approval, resource allocation, delivery tracking, and local AWS Amplify Gen 3 backend integration.

## 👥 Team WinterAid

Developed collaboratively for Winter Hacks.

**Team Leader:** Pallavi Kumari

**Team Member:** Khushi Kumari

## ❄️ Our Vision

Technology should help warmth reach the people who need it most.

**WinterAid — Bringing warmth through better coordination.**