# Supabase Database & Storage Setup Instructions

## 1. Create a Supabase Project
1. Go to [https://supabase.com](https://supabase.com) and create a new project.
2. Once provisioned, open **Project Settings -> API** and copy:
   - **Project URL** (`SUPABASE_URL`)
   - **anon / public key** (`SUPABASE_ANON_KEY`)
   - **service_role / secret key** (`SUPABASE_SERVICE_ROLE_KEY`)

> **Security Warning:** Never expose `SUPABASE_SERVICE_ROLE_KEY` in the React frontend or commit `.env` files to Git.

For local development, put the Project URL and service-role key in both `backend/.env` and `agent-service/.env`. The backend and agent service run independently, so configuring only one will leave the other reporting Supabase as unavailable. Start each service from its documented command; the agent loads `agent-service/.env` by file path.

## 2. Run Schema & Seed SQL
1. In the Supabase Dashboard, open **SQL Editor -> New Query**.
2. Paste the contents of `database/schema.sql` and click **Run**.
3. Open a second query, paste `database/seed.sql`, and click **Run** to load the initial verified government scheme records and deterministic eligibility rules.

## 3. Verify Tables & RLS
1. Open **Table Editor** and confirm all 11 tables exist:
   - `users`, `user_profiles`, `agent_sessions`, `agent_plans`, `agent_steps`, `tool_logs`, `schemes`, `scheme_criteria`, `documents`, `reports`, `approvals`
2. Open **Authentication -> Policies** (or **Database -> Tables**) and confirm **RLS Enabled** is active on all 11 tables.
3. Open **Storage** and verify the private bucket `seva-documents` exists with `Public = false` and `10 MB` PDF limit.

## 4. How Ownership & RLS Work Together
- The Express backend authenticates citizens using `bcrypt` password hashes and signed `JWT` tokens, deriving `req.user.id` strictly from the verified JWT payload.
- Express queries Supabase using `SUPABASE_SERVICE_ROLE_KEY` and includes explicit `.eq('user_id', req.user.id)` filters on every user-owned resource.
- Row Level Security (`RLS`) provides defense-in-depth at the PostgreSQL layer so direct client or `anon` key requests cannot access any user's private records or documents.
- Uploaded PDFs are stored in the private `seva-documents` bucket under `<user_id>/<uuid>.pdf` and accessed only via short-lived backend-generated signed URLs after ownership verification.
