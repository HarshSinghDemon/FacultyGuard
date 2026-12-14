-- ============================================================================
-- FACULTY GUARD — INITIAL SUPABASE POSTGRESQL SCHEMA & PRIVATE STORAGE BUCKET
-- Migration: 001_faculty_guard_schema.sql
-- Safe & Idempotent: Preserves all existing data; never drops existing tables.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. INSTITUTIONAL DEPARTMENTS
CREATE TABLE IF NOT EXISTS public.departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  code TEXT,
  description TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. USER PROFILES (Linked to Firebase Auth UID / Email)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firebase_uid TEXT UNIQUE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
  department_name TEXT NOT NULL DEFAULT 'Physics',
  role TEXT NOT NULL DEFAULT 'faculty' CHECK (role IN ('faculty', 'head_of_dept', 'admin')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'pending_verification', 'suspended', 'locked')),
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  avatar_url TEXT,
  notification_preferences JSONB NOT NULL DEFAULT '{"weekly_report": true, "high_risk_alert": true, "daily_burst_alert": false}'::jsonb,
  last_active_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. DOCUMENT CATEGORIES
CREATE TABLE IF NOT EXISTS public.document_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  description TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. DOCUMENT FOLDERS
CREATE TABLE IF NOT EXISTS public.document_folders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  department TEXT NOT NULL DEFAULT 'General',
  category TEXT NOT NULL DEFAULT 'General',
  description TEXT DEFAULT '',
  created_by_email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(name, department)
);

-- 5. DOCUMENTS METADATA (Binary content stored in private Storage bucket)
CREATE TABLE IF NOT EXISTS public.documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  owner_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  owner_name TEXT NOT NULL,
  owner_email TEXT NOT NULL,
  department TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Exam paper',
  folder TEXT DEFAULT '',
  file_format TEXT NOT NULL DEFAULT 'PDF',
  mime_type TEXT DEFAULT 'application/octet-stream',
  file_size_bytes BIGINT NOT NULL DEFAULT 0,
  file_size_label TEXT DEFAULT '0 KB',
  academic_year TEXT DEFAULT '2025-2026',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'quarantined', 'archived')),
  security_classification TEXT NOT NULL DEFAULT 'Restricted',
  access_level TEXT NOT NULL DEFAULT 'Only me' CHECK (access_level IN ('Only me', 'My department', 'Institution', 'Chosen people')),
  chosen_people JSONB NOT NULL DEFAULT '[]'::jsonb,
  storage_bucket TEXT NOT NULL DEFAULT 'academic-documents',
  storage_path TEXT NOT NULL,
  checksum TEXT,
  open_count INTEGER NOT NULL DEFAULT 0,
  thresholds JSONB NOT NULL DEFAULT '{"maxDownloadsPerDay": 5, "maxSizeMB": 25, "allowedHours": "08:00 - 20:00"}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_documents_department ON public.documents(department);
CREATE INDEX IF NOT EXISTS idx_documents_owner_email ON public.documents(owner_email);
CREATE INDEX IF NOT EXISTS idx_documents_category ON public.documents(category);

-- 6. GRANULAR DOCUMENT PERMISSIONS
CREATE TABLE IF NOT EXISTS public.document_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  grantee_email TEXT,
  grantee_department TEXT,
  grantee_role TEXT,
  permission_level TEXT NOT NULL DEFAULT 'view' CHECK (permission_level IN ('view', 'download', 'manage')),
  granted_by_email TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_doc_perms_document ON public.document_permissions(document_id);

-- 7. AUDIT LOGS (Immutable record of accesses, uploads, downloads, permission changes)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_name TEXT NOT NULL,
  actor_email TEXT,
  actor_role TEXT NOT NULL DEFAULT 'faculty',
  action TEXT NOT NULL,
  item TEXT NOT NULL,
  resource TEXT,
  document_id UUID REFERENCES public.documents(id) ON DELETE SET NULL,
  ip_address TEXT,
  outcome TEXT NOT NULL DEFAULT 'Success',
  risk_score INTEGER NOT NULL DEFAULT 0,
  risk_level TEXT NOT NULL DEFAULT 'Normal',
  details JSONB DEFAULT '{}'::jsonb,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_occurred_at ON public.audit_logs(occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_document ON public.audit_logs(document_id);

-- 8. SECURITY ALERTS
CREATE TABLE IF NOT EXISTS public.security_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID REFERENCES public.documents(id) ON DELETE SET NULL,
  document_title TEXT,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  user_name TEXT,
  department TEXT,
  title TEXT NOT NULL,
  plain_summary TEXT NOT NULL,
  technical_summary TEXT,
  risk_score INTEGER NOT NULL DEFAULT 0,
  risk_level TEXT NOT NULL DEFAULT 'Normal',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'dismissed')),
  shap_features JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

-- 9. FACULTY NOTICES
CREATE TABLE IF NOT EXISTS public.faculty_notices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_email TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'security_notice',
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'normal',
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. INSTITUTIONAL SETTINGS
CREATE TABLE IF NOT EXISTS public.institutional_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  sensitivity TEXT NOT NULL DEFAULT 'Medium',
  burst_window_minutes INTEGER NOT NULL DEFAULT 10,
  burst_threshold_count INTEGER NOT NULL DEFAULT 5,
  allowed_domains TEXT NOT NULL DEFAULT 'college.edu, univ.ac.in, iit.ac.in',
  session_timeout_minutes INTEGER NOT NULL DEFAULT 60,
  emergency_lockdown BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- ROW LEVEL SECURITY (Defense-in-depth alongside trusted Express service layer)
-- ============================================================================
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_folders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faculty_notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.institutional_settings ENABLE ROW LEVEL SECURITY;

-- Note: Service role bypasses RLS automatically.
-- Optional read access for departments so registration dropdown works cleanly if queried directly:
DROP POLICY IF EXISTS "Departments readable by authenticated or anon" ON public.departments;
CREATE POLICY "Departments readable by authenticated or anon"
  ON public.departments FOR SELECT
  USING (true);

-- ============================================================================
-- PRIVATE SUPABASE STORAGE BUCKET FOR ACADEMIC DOCUMENTS
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'academic-documents',
  'academic-documents',
  false,
  26214400, -- 25 MB
  ARRAY[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'image/png',
    'image/jpeg',
    'image/webp',
    'text/plain',
    'text/csv'
  ]
)
ON CONFLICT (id) DO UPDATE SET public = false;

-- ============================================================================
-- BASELINE INSTITUTIONAL REFERENCE DATA (Inserted only if absent)
-- ============================================================================
INSERT INTO public.departments (name, code, description) VALUES
  ('Physics', 'PHY', 'Department of Physics'),
  ('Chemistry', 'CHM', 'Department of Chemistry'),
  ('Mathematics', 'MTH', 'Department of Mathematics'),
  ('Computer Science', 'CSE', 'Department of Computer Science'),
  ('Biology', 'BIO', 'Department of Biological Sciences'),
  ('English', 'ENG', 'Department of English Literature'),
  ('Administration', 'ADM', 'Registrar and Institutional Administration')
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.document_categories (name, description) VALUES
  ('Exam paper', 'Semester exams, midterms, question banks, and answer rubrics'),
  ('Research', 'Research drafts, grant proposals, and experimental data'),
  ('Curriculum & Syllabus', 'Course outlines, lecture notes, and syllabi'),
  ('Lab Manual', 'Laboratory procedures and safety guides'),
  ('Administrative', 'Departmental minutes and official academic notices')
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.institutional_settings (id) VALUES ('default')
ON CONFLICT (id) DO NOTHING;
