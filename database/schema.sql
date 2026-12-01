-- ============================================================================
-- SEVA AI - Supabase PostgreSQL Schema
-- ============================================================================
-- Run this script in your Supabase SQL Editor to create all tables, indexes,
-- constraints, triggers, Row Level Security (RLS) policies, and storage bucket.
-- ============================================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- Helper function for updated_at timestamps
-- ============================================================================
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 1. USERS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'citizen' CHECK (role IN ('citizen', 'admin')),
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'hi')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON public.users (lower(email));

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================================
-- 2. USER PROFILES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
  state TEXT,
  district TEXT,
  age INTEGER CHECK (age IS NULL OR (age >= 0 AND age <= 120)),
  gender TEXT CHECK (gender IS NULL OR gender IN ('male', 'female', 'other', 'prefer_not_to_say')),
  education_level TEXT,
  employment_category TEXT,
  annual_family_income NUMERIC(14, 2) CHECK (annual_family_income IS NULL OR annual_family_income >= 0),
  social_category TEXT,
  is_student BOOLEAN DEFAULT FALSE,
  is_farmer BOOLEAN DEFAULT FALSE,
  is_bpl BOOLEAN DEFAULT FALSE,
  has_disability BOOLEAN DEFAULT FALSE,
  family_size INTEGER CHECK (family_size IS NULL OR family_size >= 1),
  additional_attributes JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_profiles_user_id ON public.user_profiles (user_id);
CREATE INDEX IF NOT EXISTS idx_user_profiles_state ON public.user_profiles (state);

CREATE TRIGGER trg_user_profiles_updated_at
  BEFORE UPDATE ON public.user_profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================================
-- 3. AGENT SESSIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.agent_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  goal TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'hi')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'running', 'completed', 'failed', 'waiting_for_input', 'awaiting_approval')
  ),
  current_agent TEXT,
  current_step TEXT,
  clarification_question TEXT,
  clarification_fields JSONB NOT NULL DEFAULT '[]'::jsonb,
  conversation_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  profile_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  discovered_schemes JSONB NOT NULL DEFAULT '[]'::jsonb,
  eligibility_results JSONB NOT NULL DEFAULT '[]'::jsonb,
  document_results JSONB NOT NULL DEFAULT '{}'::jsonb,
  final_response TEXT,
  error_message TEXT,
  retry_count INTEGER NOT NULL DEFAULT 0,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_agent_sessions_user_id ON public.agent_sessions (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_agent_sessions_status ON public.agent_sessions (status);

CREATE TRIGGER trg_agent_sessions_updated_at
  BEFORE UPDATE ON public.agent_sessions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================================
-- 4. AGENT PLANS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.agent_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL UNIQUE REFERENCES public.agent_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  summary TEXT NOT NULL,
  steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_approved BOOLEAN NOT NULL DEFAULT FALSE,
  edited_by_user BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_agent_plans_session_id ON public.agent_plans (session_id);
CREATE INDEX IF NOT EXISTS idx_agent_plans_user_id ON public.agent_plans (user_id);

CREATE TRIGGER trg_agent_plans_updated_at
  BEFORE UPDATE ON public.agent_plans
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================================
-- 5. AGENT STEPS (Execution Trace Timeline)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.agent_steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.agent_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  step_index INTEGER NOT NULL DEFAULT 0,
  event_type TEXT NOT NULL,
  agent_name TEXT NOT NULL,
  step_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'running', 'completed', 'failed', 'waiting_for_input', 'awaiting_approval')
  ),
  input_summary TEXT,
  observation TEXT,
  error_details TEXT,
  retry_count INTEGER NOT NULL DEFAULT 0,
  duration_ms INTEGER,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_agent_steps_session_id ON public.agent_steps (session_id, executed_at ASC);
CREATE INDEX IF NOT EXISTS idx_agent_steps_user_id ON public.agent_steps (user_id);

CREATE TRIGGER trg_agent_steps_updated_at
  BEFORE UPDATE ON public.agent_steps
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================================
-- 6. TOOL LOGS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.tool_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.agent_sessions(id) ON DELETE CASCADE,
  step_id UUID REFERENCES public.agent_steps(id) ON DELETE SET NULL,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  agent_name TEXT NOT NULL,
  tool_name TEXT NOT NULL,
  input_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  output_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'completed', 'failed')),
  error_message TEXT,
  retry_attempt INTEGER NOT NULL DEFAULT 0,
  duration_ms INTEGER,
  executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tool_logs_session_id ON public.tool_logs (session_id, executed_at ASC);
CREATE INDEX IF NOT EXISTS idx_tool_logs_step_id ON public.tool_logs (step_id);
CREATE INDEX IF NOT EXISTS idx_tool_logs_tool_name ON public.tool_logs (tool_name);

-- ============================================================================
-- 7. SCHEMES (Verified / Retrieved Government Schemes Registry)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.schemes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  name_hi TEXT,
  ministry_or_department TEXT NOT NULL,
  level TEXT NOT NULL CHECK (level IN ('central', 'state')),
  state_applicability TEXT NOT NULL DEFAULT 'All India',
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  target_beneficiaries TEXT NOT NULL,
  benefits_summary TEXT NOT NULL,
  application_process TEXT NOT NULL,
  required_documents JSONB NOT NULL DEFAULT '[]'::jsonb,
  official_url TEXT NOT NULL,
  source_portal TEXT NOT NULL,
  is_verified_source BOOLEAN NOT NULL DEFAULT TRUE,
  last_retrieved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_schemes_category ON public.schemes (category);
CREATE INDEX IF NOT EXISTS idx_schemes_state ON public.schemes (state_applicability);
CREATE INDEX IF NOT EXISTS idx_schemes_level ON public.schemes (level);

CREATE TRIGGER trg_schemes_updated_at
  BEFORE UPDATE ON public.schemes
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================================
-- 8. SCHEME CRITERIA (Deterministic Eligibility Rules)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.scheme_criteria (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_id UUID NOT NULL REFERENCES public.schemes(id) ON DELETE CASCADE,
  criterion_key TEXT NOT NULL,
  label TEXT NOT NULL,
  operator TEXT NOT NULL CHECK (
    operator IN ('eq', 'neq', 'lte', 'gte', 'lt', 'gt', 'in', 'contains', 'boolean_true', 'boolean_false')
  ),
  expected_value JSONB NOT NULL,
  is_mandatory BOOLEAN NOT NULL DEFAULT TRUE,
  source_reference TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (scheme_id, criterion_key, operator)
);

CREATE INDEX IF NOT EXISTS idx_scheme_criteria_scheme_id ON public.scheme_criteria (scheme_id);

CREATE TRIGGER trg_scheme_criteria_updated_at
  BEFORE UPDATE ON public.scheme_criteria
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================================
-- 9. DOCUMENTS (Private Uploaded Citizen PDFs)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  storage_path TEXT NOT NULL UNIQUE,
  mime_type TEXT NOT NULL CHECK (mime_type IN ('application/pdf')),
  file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes > 0 AND file_size_bytes <= 10485760),
  document_category TEXT NOT NULL DEFAULT 'other' CHECK (
    document_category IN (
      'identity_proof',
      'income_certificate',
      'domicile_certificate',
      'caste_certificate',
      'academic_marksheet',
      'bonafide_certificate',
      'bank_passbook',
      'land_record',
      'disability_certificate',
      'bpl_card',
      'other'
    )
  ),
  processing_status TEXT NOT NULL DEFAULT 'uploaded' CHECK (
    processing_status IN ('uploaded', 'processing', 'analyzed', 'failed', 'unsupported')
  ),
  extracted_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  readiness_notes TEXT,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_documents_user_id ON public.documents (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_documents_category ON public.documents (document_category);

CREATE TRIGGER trg_documents_updated_at
  BEFORE UPDATE ON public.documents
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================================
-- 10. REPORTS (Personalized Application-Readiness Reports)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.agent_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  discovered_schemes JSONB NOT NULL DEFAULT '[]'::jsonb,
  eligibility_assessments JSONB NOT NULL DEFAULT '[]'::jsonb,
  document_checklist JSONB NOT NULL DEFAULT '[]'::jsonb,
  missing_information JSONB NOT NULL DEFAULT '[]'::jsonb,
  official_links JSONB NOT NULL DEFAULT '[]'::jsonb,
  source_citations JSONB NOT NULL DEFAULT '[]'::jsonb,
  next_steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  disclaimer TEXT NOT NULL DEFAULT 'Preliminary AI-assisted readiness report. Official eligibility and approval are determined solely by the respective government authority.',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reports_user_id ON public.reports (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_session_id ON public.reports (session_id);

CREATE TRIGGER trg_reports_updated_at
  BEFORE UPDATE ON public.reports
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================================
-- 11. APPROVALS (Human-in-the-Loop Checkpoints)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.agent_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL,
  proposed_action TEXT NOT NULL,
  reason TEXT NOT NULL,
  data_involved JSONB NOT NULL DEFAULT '{}'::jsonb,
  consequences TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  decision_note TEXT,
  decided_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_approvals_user_id ON public.approvals (user_id, status);
CREATE INDEX IF NOT EXISTS idx_approvals_session_id ON public.approvals (session_id);

CREATE TRIGGER trg_approvals_updated_at
  BEFORE UPDATE ON public.approvals
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
-- Express backend uses SUPABASE_SERVICE_ROLE_KEY (which bypasses RLS while
-- strictly enforcing user_id ownership in backend middleware/controllers).
-- Enabling RLS ensures no direct anon/authenticated PostgREST query can ever
-- read or mutate another user's private records.
-- ============================================================================

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tool_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schemes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scheme_criteria ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.approvals ENABLE ROW LEVEL SECURITY;

-- Helper expression: supports standard Supabase Auth UUID or custom JWT claim sub
CREATE OR REPLACE FUNCTION public.current_actor_id()
RETURNS UUID AS $$
  SELECT COALESCE(
    auth.uid(),
    NULLIF(current_setting('request.jwt.claims', true)::jsonb ->> 'sub', '')::uuid
  );
$$ LANGUAGE sql STABLE;

-- Users: users can only read/update their own row
CREATE POLICY users_select_own ON public.users
  FOR SELECT USING (id = public.current_actor_id());
CREATE POLICY users_update_own ON public.users
  FOR UPDATE USING (id = public.current_actor_id());

-- User Profiles
CREATE POLICY user_profiles_all_own ON public.user_profiles
  FOR ALL USING (user_id = public.current_actor_id())
  WITH CHECK (user_id = public.current_actor_id());

-- Agent Sessions
CREATE POLICY agent_sessions_all_own ON public.agent_sessions
  FOR ALL USING (user_id = public.current_actor_id())
  WITH CHECK (user_id = public.current_actor_id());

-- Agent Plans
CREATE POLICY agent_plans_all_own ON public.agent_plans
  FOR ALL USING (user_id = public.current_actor_id())
  WITH CHECK (user_id = public.current_actor_id());

-- Agent Steps
CREATE POLICY agent_steps_all_own ON public.agent_steps
  FOR ALL USING (user_id = public.current_actor_id())
  WITH CHECK (user_id = public.current_actor_id());

-- Tool Logs
CREATE POLICY tool_logs_all_own ON public.tool_logs
  FOR ALL USING (user_id = public.current_actor_id())
  WITH CHECK (user_id = public.current_actor_id());

-- Documents
CREATE POLICY documents_all_own ON public.documents
  FOR ALL USING (user_id = public.current_actor_id())
  WITH CHECK (user_id = public.current_actor_id());

-- Reports
CREATE POLICY reports_all_own ON public.reports
  FOR ALL USING (user_id = public.current_actor_id())
  WITH CHECK (user_id = public.current_actor_id());

-- Approvals
CREATE POLICY approvals_all_own ON public.approvals
  FOR ALL USING (user_id = public.current_actor_id())
  WITH CHECK (user_id = public.current_actor_id());

-- Schemes & Scheme Criteria: readable by everyone, writable only by service_role
CREATE POLICY schemes_public_read ON public.schemes
  FOR SELECT USING (TRUE);
CREATE POLICY scheme_criteria_public_read ON public.scheme_criteria
  FOR SELECT USING (TRUE);

-- ============================================================================
-- PRIVATE SUPABASE STORAGE BUCKET FOR CITIZEN DOCUMENTS
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'seva-documents',
  'seva-documents',
  FALSE,
  10485760,
  ARRAY['application/pdf']
)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS: users can only access objects inside their own user_id/ folder
CREATE POLICY storage_documents_select_own ON storage.objects
  FOR SELECT USING (
    bucket_id = 'seva-documents'
    AND (storage.foldername(name))[1] = public.current_actor_id()::text
  );

CREATE POLICY storage_documents_insert_own ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'seva-documents'
    AND (storage.foldername(name))[1] = public.current_actor_id()::text
  );

CREATE POLICY storage_documents_delete_own ON storage.objects
  FOR DELETE USING (
    bucket_id = 'seva-documents'
    AND (storage.foldername(name))[1] = public.current_actor_id()::text
  );

-- Make newly created/changed tables visible immediately through Supabase REST.
NOTIFY pgrst, 'reload schema';
