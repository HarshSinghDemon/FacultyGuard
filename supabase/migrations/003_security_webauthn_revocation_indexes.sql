-- ============================================================================
-- FACULTY GUARD — MIGRATION 003
-- WebAuthn Passkeys, Session Revocation, Suspension Reason, Query Indexes & RLS
-- Safe & Idempotent: Preserves all existing rows and tables.
-- ============================================================================

-- 1. PROFILE SECURITY & SUSPENSION METADATA
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS token_invalidated_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS suspension_reason TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS suspended_by TEXT,
  ADD COLUMN IF NOT EXISTS suspended_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS archived_by TEXT;

-- 2. REAL WEBAUTHN CREDENTIALS TABLE (One-to-many per user UUID)
CREATE TABLE IF NOT EXISTS public.webauthn_credentials (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  user_email TEXT NOT NULL,
  device_name TEXT NOT NULL DEFAULT 'Passkey',
  public_key_pem TEXT NOT NULL,
  algorithm INTEGER NOT NULL DEFAULT -7,
  sign_count BIGINT NOT NULL DEFAULT 0,
  transports JSONB NOT NULL DEFAULT '[]'::jsonb,
  aaguid TEXT DEFAULT '',
  backed_up BOOLEAN NOT NULL DEFAULT FALSE,
  last_used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_webauthn_user_id ON public.webauthn_credentials(user_id);
CREATE INDEX IF NOT EXISTS idx_webauthn_user_email ON public.webauthn_credentials(lower(user_email));

ALTER TABLE public.webauthn_credentials ENABLE ROW LEVEL SECURITY;

-- 3. QUERY PERFORMANCE INDEXES BASED ON OBSERVED APPLICATION FILTERS
CREATE INDEX IF NOT EXISTS idx_profiles_role_dept_status ON public.profiles(role, department_name, status);
CREATE INDEX IF NOT EXISTS idx_profiles_email_lower ON public.profiles(lower(email));

CREATE INDEX IF NOT EXISTS idx_documents_dept_status_created ON public.documents(department, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_documents_owner_created ON public.documents(owner_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_documents_owner_email_lower ON public.documents(lower(owner_email));

CREATE INDEX IF NOT EXISTS idx_doc_perms_grantee_email ON public.document_permissions(lower(grantee_email));
CREATE INDEX IF NOT EXISTS idx_doc_perms_grantee_dept ON public.document_permissions(lower(grantee_department));

CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_occurred ON public.audit_logs(actor_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_email_occurred ON public.audit_logs(lower(actor_email), occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_resource_occurred ON public.audit_logs(resource, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action_occurred ON public.audit_logs(action, occurred_at DESC);

CREATE INDEX IF NOT EXISTS idx_security_alerts_dept_status ON public.security_alerts(department, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_security_alerts_user_created ON public.security_alerts(user_id, created_at DESC);

-- 4. APPEND-ONLY AUDIT LOG PROTECTION (RLS + Trigger Guard)
-- Prevents accidental modification/deletion of historical audit trails by app clients.
CREATE OR REPLACE FUNCTION public.prevent_audit_log_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs is append-only; updates and deletes are prohibited.';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_audit_logs_no_update ON public.audit_logs;
CREATE TRIGGER trg_audit_logs_no_update
  BEFORE UPDATE ON public.audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_audit_log_mutation();

DROP TRIGGER IF EXISTS trg_audit_logs_no_delete ON public.audit_logs;
CREATE TRIGGER trg_audit_logs_no_delete
  BEFORE DELETE ON public.audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_audit_log_mutation();

-- Strict RLS on sensitive operational tables (Express service_role remains trusted backend gateway)
DROP POLICY IF EXISTS "Deny direct browser reads on audit_logs" ON public.audit_logs;
CREATE POLICY "Deny direct browser reads on audit_logs"
  ON public.audit_logs FOR SELECT
  TO anon
  USING (false);

DROP POLICY IF EXISTS "Deny direct browser reads on webauthn" ON public.webauthn_credentials;
CREATE POLICY "Deny direct browser reads on webauthn"
  ON public.webauthn_credentials FOR SELECT
  TO anon
  USING (false);

DROP POLICY IF EXISTS "Deny direct browser reads on documents" ON public.documents;
CREATE POLICY "Deny direct browser reads on documents"
  ON public.documents FOR SELECT
  TO anon
  USING (false);

-- 5. VERIFY PRIVATE STORAGE BUCKET REMAINS PRIVATE
DO $$
BEGIN
  UPDATE storage.buckets
  SET public = false
  WHERE id = 'academic-documents';
EXCEPTION
  WHEN insufficient_privilege THEN
    NULL;
END $$;
