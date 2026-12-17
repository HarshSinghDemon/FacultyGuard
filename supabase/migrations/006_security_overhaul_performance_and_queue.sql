-- ============================================================================
-- FACULTY GUARD — MIGRATION 006
-- IP Capture & Geolocation Columns, Durable Pending Detection Queue,
-- and Query Performance Indexes across audit_logs, security_events, security_alerts.
-- Safe & Idempotent: Preserves all historical rows without fabricating IPs.
-- ============================================================================

-- 1. Extend security_events with geo, correlation, and durable queue state
ALTER TABLE public.security_events
  ADD COLUMN IF NOT EXISTS geo_location TEXT,
  ADD COLUMN IF NOT EXISTS request_id TEXT,
  ADD COLUMN IF NOT EXISTS detection_status TEXT NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS processed_at TIMESTAMPTZ;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_security_events_detection_status'
  ) THEN
    ALTER TABLE public.security_events
      ADD CONSTRAINT chk_security_events_detection_status
      CHECK (detection_status IN ('pending', 'processing', 'processed', 'failed'));
  END IF;
END$$;

-- Partial index for the durable pending detection queue worker
CREATE INDEX IF NOT EXISTS idx_sec_events_pending_queue
  ON public.security_events(occurred_at DESC)
  WHERE detection_status = 'pending';

CREATE INDEX IF NOT EXISTS idx_sec_events_actor_type_occurred
  ON public.security_events(actor_id, event_type, occurred_at DESC);

CREATE INDEX IF NOT EXISTS idx_sec_events_dept_cat_occurred
  ON public.security_events(department, category, occurred_at DESC);

-- 2. Extend security_alerts with explicit IP, geo, and correlation reference
ALTER TABLE public.security_alerts
  ADD COLUMN IF NOT EXISTS ip_address TEXT,
  ADD COLUMN IF NOT EXISTS geo_location TEXT,
  ADD COLUMN IF NOT EXISTS request_id TEXT;

CREATE INDEX IF NOT EXISTS idx_sec_alerts_status_created
  ON public.security_alerts(status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_sec_alerts_dept_status_created
  ON public.security_alerts(department, status, created_at DESC);

-- 3. Extend audit_logs with geo + request correlation + targeted query indexes
ALTER TABLE public.audit_logs
  ADD COLUMN IF NOT EXISTS geo_location TEXT,
  ADD COLUMN IF NOT EXISTS request_id TEXT,
  ADD COLUMN IF NOT EXISTS correlation_id TEXT;

CREATE INDEX IF NOT EXISTS idx_audit_logs_occurred_at
  ON public.audit_logs(occurred_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_occurred
  ON public.audit_logs(actor_id, occurred_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_logs_doc_occurred
  ON public.audit_logs(document_id, occurred_at DESC);
