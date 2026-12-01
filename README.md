# Seva-AI

**"Making Government Benefits Accessible to Everyone."**<br>
**Category:** Theme 12 – Agents for Social Good

SEVA AI is an agentic government benefits discovery and application-readiness platform built for Indian citizens. Citizens describe their goals in natural English or Hindi, and a coordinated multi-agent Google ADK pipeline plans the workflow, asks minimal clarification questions, searches official scheme registries, evaluates deterministic eligibility rules, analyzes uploaded PDFs for document readiness, and generates a personalized readiness report with verified official portal links.

> **Responsible AI Disclaimer:** SEVA AI provides preliminary AI-assisted eligibility assessments and readiness checklists. Official eligibility, approval, and benefit disbursal are determined solely by the respective government authority. SEVA AI never fabricates schemes or submits applications automatically without explicit user approval.

---

## Key Features

- **Natural-Language Discovery (English & Hindi):** Submit goals like *"Find scholarships for students in Madhya Pradesh"* or Hindi queries.
- **Multi-Agent Google ADK Architecture:** Six collaborating agents (`Coordinator`, `User Profile`, `Government Scheme Research`, `Eligibility Assessment`, `Document Verification`, `Report Generation`) using genuine tools (`search_government_schemes`, `check_eligibility`, `analyze_documents`, plus `google_search` grounding).
- **Editable Execution Plans & Live Trace Monitor:** Inspect generated plans, stream live Server-Sent Events (SSE) execution traces, tool inputs/observations, retry counts, and durations persisted in PostgreSQL.
- **Deterministic Eligibility Evaluation:** Rule-based criteria comparison (`Potentially eligible`, `Potentially ineligible`, `More information required`, `Unable to verify`) separated cleanly from AI explanations.
- **Private PDF Document Center:** Upload supporting PDFs privately to Supabase Storage (`seva-documents`), parse text via `pypdf`, and receive a missing-document checklist.
- **Human-in-the-Loop Approval Checkpoints:** Backend-enforced approval gates pause consequential actions (external portal handoff / data sharing) until approved or rejected by the user.

---

## System Architecture

```
+-------------------------------+       HTTPS REST + SSE        +-----------------------------------+
|  SERVICE 1: FRONTEND          |  <------------------------->  |  SERVICE 2: NODE.JS BACKEND       |
|  React 19 + Vite + Tailwind   |   (JWT Bearer Auth; Zero Keys) |  Express + Zod + bcrypt + Multer  |
+-------------------------------+                               +-----------------+-----------------+
                                                                                  |
                                            +-------------------------------------+-------------------------------------+
                                            | Authenticated HTTP (X-Agent-Secret)                                       | Service-Role Client
                                            v                                                                           v
                            +---------------------------------------+                                  +----------------------------------+
                            |  SERVICE 3: PYTHON GOOGLE ADK SERVICE |                                  |  DATABASE & STORAGE: SUPABASE    |
                            |  FastAPI + Google ADK + Gemini API    |  <---------------------------->  |  PostgreSQL + RLS + Private S3   |
                            |  6 Specialist & Coordinator Agents    |                                  |  11 Tables + seva-documents      |
                            +---------------------------------------+                                  +----------------------------------+
```

### Communication Flow
1. **React Frontend <-> Express Backend:** All browser requests go strictly to Express (`/api/*`) over REST and SSE (`fetch` stream with `Authorization: Bearer <token>`). No Gemini or Supabase service-role secrets exist in Vite or browser bundles.
2. **Express Backend <-> Python Google ADK Service:** Express validates JWT claims (`req.user.id`), loads user profile/documents from Supabase, and invokes FastAPI (`/agents/execute`, `/agents/plan`, `/tools/parse-pdf`) authenticated via `X-Agent-Secret`.
3. **Express + Python ADK <-> Supabase:** Express persists sessions, plans, trace steps, tool logs, reports, and approvals; Python ADK tools query `schemes` / `scheme_criteria` and analyze private PDFs from `seva-documents`.

---

## Technology Stack

- **Frontend:** React, Vite, React Router DOM, Tailwind CSS, Axios, Lucide React, Recharts
- **Backend:** Node.js, Express.js, JWT (`jsonwebtoken`), `bcrypt`, Zod, Helmet, CORS, Express Rate Limit, Multer
- **Agent Service:** Python 3.13, FastAPI, Uvicorn, Google Agent Development Kit (`google-adk`), Google GenAI (`google-genai`), Pydantic, `pypdf`, `httpx`, BeautifulSoup4
- **Database & Storage:** Supabase PostgreSQL, Row Level Security (RLS), Private Supabase Storage

---

## Folder Structure

```text
Seva AI/
├── agent-service/
│   ├── agents/                 # 6 Google ADK LlmAgent & SequentialAgent definitions
│   ├── middleware/             # X-Agent-Secret internal auth verification
│   ├── schemas/                # Pydantic request/response & trace models
│   ├── services/               # Gemini config, Supabase client, source verification
│   ├── tools/                  # search_government_schemes, check_eligibility, analyze_documents
│   ├── workflows/              # Discovery & Application Readiness orchestration
│   ├── tests/                  # Pytest suite for ADK agents, tools & gates
│   ├── main.py                 # FastAPI entrypoint
│   ├── requirements.txt
├── backend/
│   ├── src/
│   │   ├── config/             # Environment & Supabase admin client
│   │   ├── controllers/        # Auth, User, Agent, Scheme, Document, Report, Approval
│   │   ├── middleware/         # JWT auth, Zod validation, rate limiting, error handler
│   │   ├── routes/             # Modular Express routers
│   │   ├── services/           # Supabase CRUD, ADK HTTP client & SSE bus, PDF/Report services
│   │   ├── validators/         # Zod schemas
│   │   ├── utils/              # Structured logger (secret redaction) & API responses
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/                  # Vitest + Supertest integration suite
│   ├── package.json
├── database/
│   ├── schema.sql              # 11 tables, triggers, indexes, RLS policies, private bucket
│   ├── seed.sql                # Verified GOI & MP schemes + deterministic criteria
│   └── SETUP.md
├── frontend/
│   ├── src/
│   │   ├── components/         # Reusable SaaS UI components
│   │   ├── context/            # AuthContext
│   │   ├── pages/              # Landing, Register, Login, Dashboard, Assistant, Monitor, Schemes, Documents, Reports, Profile
│   │   ├── services/           # Axios client & API wrappers
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── vercel.json
│   ├── package.json
├── render.yaml                 # Render Blueprint for Backend & Agent Service
├── .gitignore
└── README.md
```

---

## Installation & Environment Setup

### Prerequisites
- Node.js 20+ and npm
- Python 3.11+
- Supabase account & project
- Google Gemini API key (`GOOGLE_API_KEY`)

### 1. Database Setup (Supabase)
Follow [database/SETUP.md](database/SETUP.md):
1. Create a Supabase project.
2. Run `database/schema.sql` in the Supabase SQL Editor.
3. Run `database/seed.sql` in the Supabase SQL Editor.
4. Confirm RLS is enabled on all 11 tables and the private `seva-documents` storage bucket exists.

### 2. Configure Environment Variables
The backend and Python agent are separate processes, and **both need their own `.env` file**. Create `backend/.env`, `agent-service/.env`, and `frontend/.env` locally using the variable blocks below as templates. Replace the placeholders with your values. Use the same `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in the backend and agent files. Put the Gemini key only in `agent-service/.env`. Do not put Supabase service keys in `frontend/.env`, and never commit real `.env` files.

**`backend/.env`**
```env
PORT=5000
NODE_ENV=development
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
SUPABASE_ANON_KEY=your-supabase-anon-key
JWT_SECRET=your-64-char-random-jwt-secret
JWT_EXPIRES_IN=7d
AGENT_SERVICE_URL=http://localhost:8000
AGENT_SERVICE_SECRET=your-shared-internal-agent-secret
FRONTEND_URL=http://localhost:5173
MAX_FILE_SIZE_MB=10
```

**`agent-service/.env`**
```env
GOOGLE_API_KEY=your-google-gemini-api-key
GOOGLE_GENAI_USE_VERTEXAI=FALSE
GEMINI_MODEL=gemini-3.5-flash
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
AGENT_SERVICE_SECRET=your-shared-internal-agent-secret
PORT=8000
```

**`frontend/.env`**
```env
VITE_API_BASE_URL=http://localhost:5000/api
```

### 3. Install Dependencies
```bash
# Backend
cd backend && npm install && cd ..

# Frontend
cd frontend && npm install && cd ..

# Python Agent Service
python -m venv agent-service/.venv
# Windows PowerShell:
agent-service\.venv\Scripts\pip install -r agent-service\requirements.txt
# macOS/Linux:
# source agent-service/.venv/bin/activate && pip install -r agent-service/requirements.txt
```

---

## Running Locally

Open three terminals:

```bash
# Terminal 1: Python Google ADK Agent Service (port 8000)
cd agent-service
.venv\Scripts\python -m uvicorn main:app --reload --port 8000

# Terminal 2: Express Backend (port 5000)
cd backend
npm run dev

# Terminal 3: React Frontend (port 5173)
cd frontend
npm run dev
```

Visit `http://localhost:5173`.

---

## API Documentation

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register citizen (`fullName`, `email`, `password`, `confirmPassword`, `preferredLanguage`)
- `POST /api/auth/login` — Authenticate and receive JWT
- `GET /api/auth/me` — Get current authenticated user (Bearer JWT)
- `POST /api/auth/logout` — Logout acknowledgement

### User Profile (`/api/users`)
- `GET /api/users/profile` — Get user & demographic profile
- `PUT /api/users/profile` — Update state, district, income, education, category, language

### Agent Sessions & Execution (`/api/agent`)
- `POST /api/agent/sessions` — Create a new goal session
- `POST /api/agent/sessions/:sessionId/execute` — Run/continue/approve plan execution via Python ADK
- `PUT /api/agent/sessions/:sessionId/plan` — Save edited execution plan steps
- `GET /api/agent/sessions` — List citizen's sessions
- `GET /api/agent/sessions/:sessionId` — Get session details and plan
- `GET /api/agent/sessions/:sessionId/events` — Fetch persisted execution trace events
- `GET /api/agent/sessions/:sessionId/stream` — Live Server-Sent Events (SSE) trace stream

### Schemes (`/api/schemes`)
- `GET /api/schemes` — List schemes
- `GET /api/schemes/search` — Filter schemes by `q`, `state`, `category`, `level`
- `GET /api/schemes/:schemeId` — Get scheme details & deterministic rules

### Documents, Reports & Approvals
- `POST /api/documents/upload` — Upload PDF (max 10 MB, magic-byte verified) to private storage
- `GET /api/documents` | `GET /api/documents/:documentId` (signed URL) | `DELETE /api/documents/:documentId`
- `GET /api/reports` | `GET /api/reports/:reportId`
- `GET /api/approvals` | `POST /api/approvals/:approvalId/approve` | `POST /api/approvals/:approvalId/reject`

---

## Testing

```bash
# Backend Vitest + Supertest integration tests (12 tests)
npm --prefix backend test

# Python Google ADK + tool pytest suite (6 tests)
agent-service\.venv\Scripts\python -m pytest agent-service/tests -v

# Frontend production build check
npm --prefix frontend run build
```

---

## Deployment Instructions

1. **Supabase:** Run `database/schema.sql` and `database/seed.sql` in production Supabase.
2. **Render (Backend & Agent Service):** Connect this repository using `render.yaml`. Fill in all `sync: false` secrets (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY`, `GOOGLE_API_KEY`, `AGENT_SERVICE_SECRET`, `AGENT_SERVICE_URL`, `FRONTEND_URL`).
3. **Vercel (Frontend):** Import the repo in Vercel with root directory `frontend`, build command `npm run build`, output directory `dist`, and environment variable `VITE_API_BASE_URL=https://<your-render-backend>.onrender.com/api`. (`frontend/vercel.json` handles SPA routing.)

---

## Known Limitations & Honest Verification Status

- **Live External Credentials:** Live Gemini API calls (`GOOGLE_API_KEY`) and live Supabase cloud writes require configuring valid project credentials in `backend/.env` and `agent-service/.env` and executing `database/schema.sql` + `database/seed.sql` in Supabase.
- **Document Parsing:** Initial release supports digital text-based PDFs via `pypdf`. Scanned/image-only PDFs are flagged with `ocr_recommended: true` so OCR can be plugged in cleanly later.
- **No Automatic Government Submission:** By design, SEVA AI never submits applications directly on government portals; citizens review the readiness report and apply through official portal links.
