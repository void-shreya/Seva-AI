# SEVA AI

### Making government benefits easier to find and prepare for

SEVA AI is an AI-assisted benefits discovery and application-readiness platform for people in India. Describe the support you need, review relevant schemes, check eligibility guidance, organize documents, and continue to the linked official government portal.

<p align="center">
  <strong>Discover clearly. Prepare confidently. Apply on official portals.</strong>
</p>

<p align="center">
  <a href="#highlights">Highlights</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#get-started">Get started</a> ·
  <a href="#deployment">Deployment</a>
</p>

---

## Highlights

| | Capability | What it does |
|---|---|---|
| 🔎 | Scheme discovery | Search curated government scheme records using a natural-language goal. |
| 🧭 | Eligibility guidance | Compare available profile information with stored scheme criteria and show what still needs confirmation. |
| 📄 | Document readiness | Upload PDFs, review extracted information, and see which requested document types are available or missing. |
| 🤖 | Agent assistance | Coordinate profile, research, eligibility, document, and reporting steps through a Google ADK agent service. |
| 🧾 | Readiness reports | Save a checklist of findings, missing information, and official links for a discovery session. |
| 🌗 | Accessible interface | Use the responsive interface in light or dark mode, with English and Hindi support. |
| 🔐 | Private data flow | Keep service credentials on the server and store citizen documents in a private Supabase bucket. |

> **Application handoff:** SEVA AI helps prepare an application. The citizen reviews details and completes any required login, OTP/CAPTCHA, declarations, document upload, and final submission on the official portal.

## How it works

### System architecture

```mermaid
flowchart LR
    Citizen([Citizen]) --> UI[React + Vite frontend]
    UI -->|REST API / SSE| API[Express backend]
    API -->|Authenticated agent requests| ADK[FastAPI + Google ADK]
    API --> DB[(Supabase PostgreSQL)]
    ADK --> DB
    API -->|Private document access| Storage[(Supabase Storage)]
    ADK -->|Grounded research| Sources[Official scheme sources]
    UI -->|Official portal link| Portal[Government portal]
    Citizen -->|Reviews and submits| Portal
```

The browser calls the Express API. Supabase service-role credentials and the internal agent secret stay in server-side environment variables; they are not used by the frontend.

### Citizen discovery flow

```mermaid
flowchart TD
    A[Describe a benefit goal] --> B[Review profile and answer clarifying questions]
    B --> C[Create an editable agent plan]
    C --> D[Search scheme records and official sources]
    D --> E[Evaluate stored eligibility criteria]
    E --> F[Compare required documents with uploaded PDFs]
    F --> G[Review findings, gaps, and report]
    G --> H[Open the official scheme portal]
    H --> I[Citizen reviews and submits on the government site]
```

### Document readiness flow

```mermaid
sequenceDiagram
    actor Citizen
    participant Web as SEVA AI frontend
    participant API as Express API
    participant DB as Supabase
    participant Agent as Google ADK service

    Citizen->>Web: Upload a supporting PDF
    Web->>API: Send PDF with authenticated request
    API->>DB: Store document record and private file
    API->>Agent: Request document analysis
    Agent-->>API: Return extracted text summary
    API-->>Web: Show extracted details and readiness notes
    Web-->>Citizen: Let the citizen review the result
```

## Technology

- **Frontend:** React 19, Vite, React Router, Tailwind CSS, Axios, Lucide
- **Backend:** Node.js, Express, Supabase JS, Zod, JWT, bcrypt
- **Agent service:** Python, FastAPI, Google ADK, Gemini, Pydantic, `pypdf`
- **Data and files:** Supabase PostgreSQL, Row Level Security, private Supabase Storage
- **Hosting configuration:** Render Blueprint for backend and agent; Vercel rewrite for the frontend

## Get started

### Requirements

- Node.js and npm
- Python 3.11 or later
- A Supabase project
- A Google API key for the agent service

### 1. Set up Supabase

In the Supabase SQL Editor, run these files in order:

1. [`database/schema.sql`](database/schema.sql) — tables, indexes, policies, triggers, and the private documents bucket.
2. [`database/seed.sql`](database/seed.sql) — the initial scheme records and eligibility criteria.

### 2. Create local environment files

Create `backend/.env`, `agent-service/.env`, and `frontend/.env`. Use these templates and replace the example values with your own. The `.env` files are ignored by Git.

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

Generate a strong `AGENT_SERVICE_SECRET` and use the same value in the backend and agent service. Keep Supabase service-role keys, Gemini keys, JWT secrets, and the agent secret out of the frontend and out of Git.

### 3. Install dependencies

Run each command from the repository root:

```bash
cd backend && npm install
cd ../frontend && npm install
cd ../agent-service && python -m venv .venv
```

Install the Python packages:

```powershell
# Windows PowerShell
agent-service\.venv\Scripts\pip install -r agent-service\requirements.txt
```

```bash
# macOS / Linux
source agent-service/.venv/bin/activate
pip install -r agent-service/requirements.txt
```

### 4. Start the services

Open three terminals from the repository root:

```bash
# Terminal 1 — agent service
cd agent-service
.venv/Scripts/python -m uvicorn main:app --reload --port 8000
```

```bash
# Terminal 2 — backend
cd backend
npm run dev
```

```bash
# Terminal 3 — frontend
cd frontend
npm run dev
```

Open **[http://localhost:5173](http://localhost:5173)**.

| Local service | Address |
|---|---|
| Frontend | `http://localhost:5173` |
| Backend health | `http://localhost:5000/api/health` |
| Agent service health | `http://localhost:8000/health` |

## Deployment

### Render: backend and agent service

Use the repository’s [`render.yaml`](render.yaml) Blueprint to create the Express backend and Python agent service. Add the required secrets in each service’s Render environment settings.

| Render service | Important environment values |
|---|---|
| `seva-ai-backend` | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY`, `JWT_SECRET`, `AGENT_SERVICE_URL`, `AGENT_SERVICE_SECRET`, `FRONTEND_URL` |
| `seva-ai-agent-service` | `GOOGLE_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `AGENT_SERVICE_SECRET` |

Set the backend’s `AGENT_SERVICE_URL` to the agent service’s deployed base URL, not `localhost`. Set `AGENT_SERVICE_SECRET` to the same strong value in both Render services. Set `FRONTEND_URL` to the deployed Vercel origin, such as `https://your-app.vercel.app`.

### Vercel: frontend

Import the repository into Vercel and set the **Root Directory** to `frontend`. If you use a different backend deployment, set this environment variable:

| Name | Value |
|---|---|
| `VITE_BACKEND_API_URL` | `https://your-backend.onrender.com/api` |

Replace the example hostname with the actual **Node backend** URL, then redeploy the frontend. Do not use the Python agent-service URL here. `frontend/vercel.json` rewrites client-side routes to `index.html`.

## Project layout

```text
Seva AI/
├── agent-service/       # FastAPI app, agents, tools, and workflows
├── backend/             # Express API, authentication, and persistence
├── database/            # Supabase schema, seed data, and setup notes
├── frontend/            # React application and Vercel configuration
├── render.yaml          # Render services blueprint
└── README.md
```

## API overview

The Express API is mounted under `/api`:

| Area | Routes |
|---|---|
| Authentication | `/api/auth` |
| Citizen profile | `/api/users` |
| Scheme directory | `/api/schemes` |
| Agent sessions | `/api/agent` |
| Documents | `/api/documents` |
| Reports | `/api/reports` |
| Approvals | `/api/approvals` |

The agent service exposes internal endpoints for planning, execution, grounded chat, and PDF parsing. Calls from the backend are authenticated with `AGENT_SERVICE_SECRET`.

## Privacy and application boundaries

- Keep privileged credentials in backend or agent environment settings only.
- Citizen PDFs are stored in a private Supabase Storage bucket with row-level policies.
- Extracted document details are previews for citizen review and may be incomplete.
- Eligibility results are guidance based on available profile information and stored criteria; government authorities decide official eligibility and benefits.
- SEVA AI does not log in to a government account or submit an application on a citizen’s behalf. The citizen completes the official portal steps.

---

<p align="center"><strong>SEVA AI · Making government benefits easier to discover and prepare for</strong></p>
