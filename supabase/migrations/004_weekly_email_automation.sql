-- ============================================================================
-- FACULTY GUARD — MIGRATION 004
-- Free Weekly Email Report Automation (Google Apps Script + Gmail + Supabase)
-- Safe & Idempotent: Preserves all existing tables and rows.
-- ============================================================================

-- 1. WEEKLY REPORT GLOBAL CONFIGURATION (Single institutional config row)
CREATE TABLE IF NOT EXISTS public.weekly_report_config (
  id TEXT PRIMARY KEY DEFAULT 'default',
  enabled BOOLEAN NOT NULL DEFAULT FALSE,
  schedule_day TEXT NOT NULL DEFAULT 'Monday',
  schedule_hour_ist INTEGER NOT NULL DEFAULT 8 CHECK (schedule_hour_ist BETWEEN 0 AND 23),
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  include_admin_reports BOOLEAN NOT NULL DEFAULT TRUE,
  include_hod_reports BOOLEAN NOT NULL DEFAULT TRUE,
  include_faculty_reports BOOLEAN NOT NULL DEFAULT TRUE,
  batch_size INTEGER NOT NULL DEFAULT 15 CHECK (batch_size BETWEEN 1 AND 50),
  test_recipient_email TEXT DEFAULT '',
  dry_run_mode BOOLEAN NOT NULL DEFAULT FALSE,
  last_execution_at TIMESTAMPTZ,
  last_successful_run_at TIMESTAMPTZ,
  last_quota_remaining INTEGER,
  last_quota_checked_at TIMESTAMPTZ,
  last_error TEXT DEFAULT '',
  updated_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.weekly_report_config (id)
VALUES ('default')
ON CONFLICT (id) DO NOTHING;

-- 2. WEEKLY REPORT RUNS (One row per prepared run / test run)
CREATE TABLE IF NOT EXISTS public.weekly_report_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  period_key TEXT NOT NULL,
  period_start TIMESTAMPTZ NOT NULL,
  period_end TIMESTAMPTZ NOT NULL,
  period_label TEXT NOT NULL,
  trigger_type TEXT NOT NULL DEFAULT 'scheduled' CHECK (trigger_type IN ('scheduled', 'manual', 'test')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'partial_quota_paused', 'failed')),
  triggered_by TEXT NOT NULL DEFAULT 'apps_script',
  total_eligible INTEGER NOT NULL DEFAULT 0,
  submitted_count INTEGER NOT NULL DEFAULT 0,
  failed_count INTEGER NOT NULL DEFAULT 0,
  pending_count INTEGER NOT NULL DEFAULT 0,
  needs_review_count INTEGER NOT NULL DEFAULT 0,
  quota_remaining INTEGER,
  last_error TEXT DEFAULT '',
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- Prevent duplicate scheduled weekly runs for the exact same Monday-Sunday period
CREATE UNIQUE INDEX IF NOT EXISTS uq_weekly_runs_scheduled_period
  ON public.weekly_report_runs(period_key)
  WHERE trigger_type = 'scheduled';

CREATE INDEX IF NOT EXISTS idx_weekly_runs_started_at
  ON public.weekly_report_runs(started_at DESC);

-- 3. DURABLE WEEKLY EMAIL JOBS QUEUE
CREATE TABLE IF NOT EXISTS public.weekly_email_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id UUID NOT NULL REFERENCES public.weekly_report_runs(id) ON DELETE CASCADE,
  period_key TEXT NOT NULL,
  recipient_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  recipient_email TEXT NOT NULL,
  recipient_name TEXT NOT NULL DEFAULT '',
  recipient_role TEXT NOT NULL CHECK (recipient_role IN ('faculty', 'head_of_dept', 'admin')),
  recipient_department TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'claimed', 'sending', 'submitted_to_gmail', 'failed', 'needs_review')),
  claim_token TEXT,
  claimed_by TEXT,
  claimed_at TIMESTAMPTZ,
  claim_expires_at TIMESTAMPTZ,
  attempts INTEGER NOT NULL DEFAULT 0,
  subject TEXT NOT NULL,
  report_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  error_code TEXT DEFAULT '',
  error_message TEXT DEFAULT '',
  submitted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Guarantee at most ONE weekly report job per recipient per reporting period
CREATE UNIQUE INDEX IF NOT EXISTS uq_weekly_jobs_period_recipient
  ON public.weekly_email_jobs(period_key, lower(recipient_email));

CREATE INDEX IF NOT EXISTS idx_weekly_jobs_run_status
  ON public.weekly_email_jobs(run_id, status, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_weekly_jobs_claim_expiry
  ON public.weekly_email_jobs(status, claim_expires_at);

-- 4. PER-JOB ATTEMPT & ERROR HISTORY
CREATE TABLE IF NOT EXISTS public.weekly_email_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES public.weekly_email_jobs(id) ON DELETE CASCADE,
  attempt_number INTEGER NOT NULL DEFAULT 1,
  worker_id TEXT NOT NULL DEFAULT 'apps_script',
  outcome TEXT NOT NULL CHECK (outcome IN ('claimed', 'sending', 'submitted_to_gmail', 'failed', 'needs_review')),
  error_message TEXT DEFAULT '',
  quota_remaining INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_weekly_attempts_job
  ON public.weekly_email_attempts(job_id, created_at DESC);

-- 5. HMAC REQUEST REPLAY PROTECTION NONCES
CREATE TABLE IF NOT EXISTS public.weekly_report_request_nonces (
  request_id TEXT PRIMARY KEY,
  operation TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_weekly_nonces_expires
  ON public.weekly_report_request_nonces(expires_at);

-- 6. ATOMIC BATCH CLAIMING RPC (Prevents double-claiming by simultaneous workers)
CREATE OR REPLACE FUNCTION public.claim_weekly_email_batch(
  p_run_id UUID,
  p_limit INTEGER,
  p_worker_id TEXT,
  p_claim_token TEXT,
  p_lease_seconds INTEGER DEFAULT 180
)
RETURNS SETOF public.weekly_email_jobs
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_now TIMESTAMPTZ := NOW();
  v_expires TIMESTAMPTZ := NOW() + make_interval(secs => GREATEST(30, p_lease_seconds));
BEGIN
  RETURN QUERY
  WITH next_jobs AS (
    SELECT j.id
    FROM public.weekly_email_jobs j
    WHERE j.run_id = p_run_id
      AND (
        j.status = 'pending'
        OR (j.status = 'claimed' AND j.claim_expires_at IS NOT NULL AND j.claim_expires_at < v_now)
      )
    ORDER BY j.created_at ASC
    LIMIT GREATEST(1, LEAST(p_limit, 50))
    FOR UPDATE SKIP LOCKED
  )
  UPDATE public.weekly_email_jobs j
  SET
    status = 'claimed',
    claim_token = p_claim_token,
    claimed_by = p_worker_id,
    claimed_at = v_now,
    claim_expires_at = v_expires,
    attempts = j.attempts + 1,
    updated_at = v_now
  FROM next_jobs
  WHERE j.id = next_jobs.id
  RETURNING j.*;
END;
$$;

-- 7. USER PREFERENCE INDEX (profiles.notification_preferences already exists in 001)
CREATE INDEX IF NOT EXISTS idx_profiles_weekly_eligible
  ON public.profiles(role, status, email_verified)
  WHERE email_verified = TRUE AND status = 'active';

-- 8. STRICT RLS LOCKDOWN (Inaccessible to ordinary browser anon/authenticated JWTs)
ALTER TABLE public.weekly_report_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_report_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_email_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_email_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_report_request_nonces ENABLE ROW LEVEL SECURITY;
