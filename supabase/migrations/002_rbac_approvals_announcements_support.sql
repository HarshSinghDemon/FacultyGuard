-- ============================================================================
-- FACULTY GUARD — RBAC HARDENING, INSTITUTIONS, APPROVALS, ANNOUNCEMENTS,
-- SUPPORT TICKETS, GRANULAR PERMISSIONS & RLS POLICIES
-- Migration: 002_rbac_approvals_announcements_support.sql
-- Safe & Idempotent: Preserves all existing records and tables.
-- ============================================================================

-- 1. INSTITUTIONS (Single-institution model with schema support for expansion)
CREATE TABLE IF NOT EXISTS public.institutions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  domain TEXT DEFAULT 'college.edu',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.institutions (name, slug, domain)
VALUES ('Faculty Guard Institution', 'default-institution', 'college.edu')
ON CONFLICT (slug) DO NOTHING;

-- 2. SAFE COLUMN ADDITIONS ON EXISTING CORE TABLES
ALTER TABLE public.departments
  ADD COLUMN IF NOT EXISTS institution_id UUID REFERENCES public.institutions(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS archived_by TEXT;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS institution_id UUID REFERENCES public.institutions(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS designation TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;

-- Expand allowed profile statuses to allow safe archiving
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_status_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_status_check
  CHECK (status IN ('active', 'pending_verification', 'suspended', 'locked', 'archived'));

ALTER TABLE public.documents
  ADD COLUMN IF NOT EXISTS institution_id UUID REFERENCES public.institutions(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS approval_status TEXT NOT NULL DEFAULT 'not_required',
  ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;

ALTER TABLE public.documents DROP CONSTRAINT IF EXISTS documents_approval_status_check;
ALTER TABLE public.documents
  ADD CONSTRAINT documents_approval_status_check
  CHECK (approval_status IN ('not_required', 'pending', 'approved', 'rejected', 'changes_requested'));

ALTER TABLE public.document_permissions
  ADD COLUMN IF NOT EXISTS can_view BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS can_download BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS can_edit BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ;

ALTER TABLE public.institutional_settings
  ADD COLUMN IF NOT EXISTS approval_required BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS allowed_extensions TEXT NOT NULL DEFAULT 'pdf,doc,docx,xls,xlsx,ppt,pptx,png,jpg,jpeg,webp,txt,csv',
  ADD COLUMN IF NOT EXISTS max_upload_mb INTEGER NOT NULL DEFAULT 25,
  ADD COLUMN IF NOT EXISTS retention_days INTEGER NOT NULL DEFAULT 365,
  ADD COLUMN IF NOT EXISTS notification_policy TEXT NOT NULL DEFAULT 'digest_and_alerts';

-- 3. CONFIGURABLE DOCUMENT SUBMISSIONS & APPROVAL REVIEWS
CREATE TABLE IF NOT EXISTS public.document_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  document_title TEXT NOT NULL,
  department TEXT NOT NULL,
  submitter_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  submitter_email TEXT NOT NULL,
  submitter_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'changes_requested')),
  submission_notes TEXT DEFAULT '',
  reviewer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewer_email TEXT,
  reviewer_name TEXT,
  decision_notes TEXT DEFAULT '',
  version_number INTEGER NOT NULL DEFAULT 1,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_doc_submissions_status ON public.document_submissions(status);
CREATE INDEX IF NOT EXISTS idx_doc_submissions_dept ON public.document_submissions(department);

-- 4. ADMINISTRATIVE ANNOUNCEMENTS & DELIVERY TRACKING
CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID REFERENCES public.institutions(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  scope TEXT NOT NULL DEFAULT 'institution' CHECK (scope IN ('institution', 'department')),
  department TEXT,
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('normal', 'important')),
  author_email TEXT NOT NULL,
  author_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.announcement_reads (
  announcement_id UUID NOT NULL REFERENCES public.announcements(id) ON DELETE CASCADE,
  user_email TEXT NOT NULL,
  read_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (announcement_id, user_email)
);

-- 5. SUPPORT TICKETS & ACCESS REQUESTS
CREATE TABLE IF NOT EXISTS public.support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  user_email TEXT NOT NULL,
  user_name TEXT NOT NULL,
  department TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'upload_issue' CHECK (category IN ('upload_issue', 'access_request', 'document_problem', 'account_issue', 'general')),
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  related_document_id UUID REFERENCES public.documents(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_review', 'resolved', 'closed')),
  resolution_notes TEXT DEFAULT '',
  resolved_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- ROW LEVEL SECURITY POLICIES (Defense-in-depth alongside API authorization)
-- ============================================================================
ALTER TABLE public.institutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcement_reads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

-- Profiles: authenticated users can read own row only (admin/service handles directory)
DROP POLICY IF EXISTS "Users read own profile" ON public.profiles;
CREATE POLICY "Users read own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (lower(email) = lower(auth.jwt() ->> 'email'));

-- Documents: owner, explicit grantee, or same-department non-quarantined visibility
DROP POLICY IF EXISTS "Authorized document read" ON public.documents;
CREATE POLICY "Authorized document read"
  ON public.documents FOR SELECT
  TO authenticated
  USING (
    lower(owner_email) = lower(auth.jwt() ->> 'email')
    OR (
      status = 'active'
      AND (
        access_level = 'Institution'
        OR EXISTS (
          SELECT 1 FROM public.document_permissions p
          WHERE p.document_id = documents.id
            AND lower(p.grantee_email) = lower(auth.jwt() ->> 'email')
            AND (p.expires_at IS NULL OR p.expires_at > NOW())
        )
      )
    )
  );

-- Audit Logs: immutable (no client/authenticated UPDATE or DELETE allowed)
DROP POLICY IF EXISTS "Audit logs read own" ON public.audit_logs;
CREATE POLICY "Audit logs read own"
  ON public.audit_logs FOR SELECT
  TO authenticated
  USING (lower(actor_email) = lower(auth.jwt() ->> 'email'));

-- Storage objects: keep private bucket closed to anonymous/public URLs (safe if postgres lacks storage.objects ownership)
DO $$
BEGIN
  DROP POLICY IF EXISTS "Deny anon read on academic-documents" ON storage.objects;
  CREATE POLICY "Deny anon read on academic-documents"
    ON storage.objects FOR SELECT
    TO anon
    USING (false);
EXCEPTION
  WHEN insufficient_privilege THEN
    NULL;
END $$;
