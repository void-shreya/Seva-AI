# SEVA AI

### Find government benefits. Prepare with confidence.

SEVA AI helps people in India discover relevant welfare schemes, understand preliminary eligibility, organize supporting documents, and prepare for an application. Citizens use the official government portal for account sign-in and final submission.

<p align="center"><strong>Discover schemes · Check readiness · Continue on official portals</strong></p>

---

## Contents

- [What SEVA AI does](#what-seva-ai-does)
- [Architecture](#architecture)
- [How a discovery works](#how-a-discovery-works)
- [Technology](#technology)
- [Run locally](#run-locally)
- [Deploy](#deploy)
- [Project structure](#project-structure)
- [API overview](#api-overview)
- [Troubleshooting](#troubleshooting)
- [Privacy and application boundaries](#privacy-and-application-boundaries)

## What SEVA AI does

| Capability | Description |
|---|---|
| Scheme discovery | Search scheme records using a citizen's goal and available profile information. |
| Eligibility guidance | Compare profile details with stored criteria and identify information that still needs confirmation. |
| Document readiness | Store PDF documents privately, analyze them, and show which requested items may be available or missing. |
| Agent assistance | Coordinate profile, research, eligibility, document, and reporting workflows. |
| Readiness reports | Save findings, questions, document gaps, and official portal links for a session. |
| Accessible interface | Responsive dashboard with light/dark themes and English/Hindi support. |

Eligibility and document analysis are preliminary guidance. Government authorities determine official eligibility and benefits.

## Architecture

The frontend talks to the Node.js API. The API owns authentication, database access, and private file operations; it calls the Python agent service for discovery and document workflows. The agent service uses Gemini when configured and reads scheme data and criteria from Supabase.

```mermaid
flowchart LR
    Citizen([Citizen]) --> Web[React and Vite frontend<br/>Vercel]
    Web -->|HTTPS REST and SSE| API[Express API<br/>Render]
    API -->|Private authenticated requests| Agent[FastAPI and Google ADK<br/>Render]
    API --> DB[(Supabase PostgreSQL)]
    API --> Files[(Private Supabase Storage)]
    Agent --> DB
    Agent -. optional model access .-> Gemini[Gemini API]
    Agent --> Sources[Scheme records and official sources]
    Web -->|Official portal link| Portal[Government portal]
    Citizen -->|Reviews and submits| Portal
```

The browser must use the **Node API URL**. The Python agent URL is internal and does not provide browser authentication or the `/api/*` routes. Keep service-role keys, JWT secrets, Gemini keys, and the agent secret on the server.

## How a discovery works

```mermaid
flowchart TD
    A[Citizen describes a goal] --> B[Review profile and answer clarifying questions]
    B --> C[Create or edit the agent plan]
    C --> D[Find relevant schemes]
    D --> E[Compare profile with eligibility criteria]
    E --> F[Check document readiness]
    F --> G[Review results and readiness report]
    G --> H[Open the official scheme portal]
    H --> I[Citizen completes portal steps and submits]
```

### Document flow

```mermaid
sequenceDiagram
    actor Citizen
    participant Web as SEVA AI frontend
    participant API as Express API
    participant Store as Supabase Storage and database
    participant Agent as Python agent service

    Citizen->>Web: Select a PDF to upload
    Web->>API: Send PDF with authenticated request
    API->>Store: Save file privately and record metadata
    API->>Agent: Request PDF analysis
    Agent-->>API: Return extracted summary and readiness notes
    API-->>Web: Return analysis for review
    Web-->>Citizen: Show extracted details and missing information
```

## Technology

- **Frontend:** React 19, Vite, React Router, Tailwind CSS, Axios, Lucide
- **Backend:** Node.js, Express, Supabase JS, Zod, JWT, bcrypt
- **Agent service:** Python, FastAPI, Google ADK, Gemini, Pydantic, `pypdf`
- **Data and files:** Supabase PostgreSQL, Row Level Security (RLS), private Supabase Storage
- **Hosting:** Vercel for the frontend; Render for the backend and agent service

## Run locally

### Requirements

- Node.js and npm
- Python 3.11 or later
- A Supabase project
- A Google API key for Gemini-powered agent responses

### 1. Prepare the Supabase project

In the Supabase Dashboard, open **SQL Editor** and run these files in order:

1. [`database/schema.sql`](database/schema.sql) creates the tables, policies, triggers, indexes, and private document bucket.
2. [`database/seed.sql`](database/seed.sql) inserts the initial scheme records and eligibility criteria.

Confirm that the project URL and keys you use below belong to this same Supabase project.

### 2. Create environment files

Create `backend/.env`, `agent-service/.env`, and `frontend/.env` locally. Replace example values with your own. These files are ignored by Git.

**`backend/.env`**

```env
PORT=5000
NODE_ENV=development
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
SUPABASE_ANON_KEY=your-supabase-anon-key
JWT_SECRET=use-a-long-random-secret
JWT_EXPIRES_IN=7d
AGENT_SERVICE_URL=http://localhost:8000
AGENT_SERVICE_SECRET=use-the-same-random-secret-in-both-services
FRONTEND_URL=http://localhost:5173
MAX_FILE_SIZE_MB=10
```

**`agent-service/.env`**

```env
PORT=8000
GOOGLE_API_KEY=your-google-api-key
GOOGLE_GENAI_USE_VERTEXAI=FALSE
GEMINI_MODEL=gemini-3.5-flash
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
AGENT_SERVICE_SECRET=use-the-same-random-secret-as-the-backend
```

**`frontend/.env`**

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

Use the same strong `AGENT_SERVICE_SECRET` in the backend and agent service. Never put a service-role key, Gemini key, JWT secret, or agent secret in a frontend variable or commit it to Git.

### 3. Install dependencies

Run from the repository root. These commands are shown for PowerShell:

```powershell
cd backend
npm install

cd ..\frontend
npm install

cd ..\agent-service
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

### 4. Start the three services

Open three terminals from the repository root.

**Terminal 1 — agent service**

```powershell
cd agent-service
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000
```

**Terminal 2 — backend**

```powershell
cd backend
npm run dev
```

**Terminal 3 — frontend**

```powershell
cd frontend
npm run dev
```

Open **[http://localhost:5173](http://localhost:5173)**.

| Service | Local address |
|---|---|
| Frontend | [http://localhost:5173](http://localhost:5173) |
| Backend health | [http://localhost:5000/api/health](http://localhost:5000/api/health) |
| Agent health | [http://localhost:8000/health](http://localhost:8000/health) |

## Deploy

### Render — backend and agent

Use [`render.yaml`](render.yaml) as a Render Blueprint. It defines the Express backend and Python agent service. Set private keys in the services' Render environment settings; do not put them in the repository.

| Service | Environment values |
|---|---|
| `seva-ai-backend` | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY`, `JWT_SECRET`, `AGENT_SERVICE_URL`, `AGENT_SERVICE_SECRET`, `FRONTEND_URL` |
| `seva-ai-agent-service` | `GOOGLE_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `AGENT_SERVICE_SECRET` |

When using the Blueprint, the backend's `AGENT_SERVICE_URL` and `AGENT_SERVICE_SECRET` are linked to the agent service. If configuring services manually, use the agent's deployed base URL (not `localhost`) and set the same `AGENT_SERVICE_SECRET` on both services. Set `FRONTEND_URL` to the Vercel origin(s), comma-separated if needed.

### Vercel — frontend

Import the repository into Vercel and set **Root Directory** to `frontend`. The production API base is the Node backend URL configured in [`frontend/src/services/api.js`](frontend/src/services/api.js); `VITE_API_BASE_URL` is for local development. If you change the backend hostname, update the production URL in that file and redeploy. Do not set the frontend API URL to the Python agent service.

[`frontend/vercel.json`](frontend/vercel.json) rewrites client-side routes to `index.html`. After pushing to `main`, confirm both Vercel and Render deployments finish successfully before using the updated app.

## Project structure

```text
Seva AI/
├── agent-service/            # FastAPI app, ADK agents, tools, and workflows
│   ├── agents/               # Coordinator and specialist agents
│   ├── tools/                # Scheme search, eligibility, and PDF tools
│   └── workflows/            # Discovery, readiness, and grounded chat flows
├── backend/                  # Express API, auth, validation, and persistence
│   └── src/
│       ├── config/           # Environment and Supabase setup
│       ├── controllers/      # API request handlers
│       ├── routes/           # REST endpoint definitions
│       └── services/         # Agent and data access services
├── database/                 # Supabase schema, seed data, and setup guide
├── frontend/                 # React app, pages, components, and Vercel config
├── render.yaml               # Render service Blueprint
└── README.md
```

## API overview

The Express API is mounted under `/api`:

| Feature | Route group |
|---|---|
| Authentication | `/api/auth` |
| Citizen profile | `/api/users` |
| Scheme directory | `/api/schemes` |
| Agent sessions and execution | `/api/agent` |
| Documents | `/api/documents` |
| Readiness reports | `/api/reports` |
| Approval checkpoints | `/api/approvals` |
| Chat | `/api/chat` |

The Python service provides internal planning, execution, chat, and PDF parsing endpoints. The backend authenticates these service-to-service calls with `AGENT_SERVICE_SECRET`.

## Troubleshooting

| Symptom | Check |
|---|---|
| Browser cannot reach the API | Confirm the production API URL in `frontend/src/services/api.js` points to the Node backend and that the Render backend is Live. |
| CORS error in the browser | Set Render `FRONTEND_URL` to the exact Vercel origin, including `https://` and no path. |
| Registration says database tables are missing | Run `database/schema.sql` in the SQL Editor for the exact Supabase project configured in Render. |
| Agent request returns 503 | Confirm the Python agent service is Live, backend `AGENT_SERVICE_URL` points to it, and both services have the same `AGENT_SERVICE_SECRET`. Free services may take time to wake. |
| Document upload fails | Confirm the schema created the private `seva-documents` bucket and that the PDF is within the 10 MB limit. |

## Privacy and application boundaries

- Keep privileged credentials in server-side environment variables only.
- Citizen PDFs are stored in a private Supabase Storage bucket. Access is scoped to the authenticated citizen.
- Extracted document details are previews and may be incomplete; citizens should review them.
- Eligibility results are guidance based on available profile information and scheme criteria.
- SEVA AI prepares citizens for applications. It does not sign into government accounts or submit applications on a citizen's behalf. Citizens complete login, OTP/CAPTCHA, declarations, document submission, and final submission on the official portal.

---

<p align="center"><strong>SEVA AI · Making government benefits easier to discover and prepare for</strong></p>
