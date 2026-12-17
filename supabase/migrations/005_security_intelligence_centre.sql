-- ============================================================================
-- FACULTY GUARD — MIGRATION 005
-- Security Intelligence Centre: Telemetry Events, Investigations, Actions,
-- Detection Settings (Shadow Mode Default), Alert Extensions & Strict RLS
-- Safe & Idempotent: Preserves all existing tables and rows.
-- ============================================================================

-- 1. SERVER-SIDE TELEMETRY EVENT LOG (Append-Only)
CREATE TABLE IF NOT EXISTS public.security_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL CHECK (event_type IN (
    'login_success',
    'login_failed',
    'logout',
    'session_created',
    'session_revoked',
    'device_network_change',
    'file_preview',
    'download_request',
    'signed_url_issued',
    'download_completed',
    'upload',
    'file_replace',
    'archive',
    'delete',
    'permission_granted',
    'permission_revoked',
    'access_allowed',
    'access_denied',
    'role_change',
    'department_change',
    'user_suspended',
    'approval_reviewed'
  )),
  category TEXT NOT NULL DEFAULT 'auth' CHECK (category IN ('auth', 'document', 'permission', 'admin', 'system')),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_email TEXT,
  actor_name TEXT,
  actor_role TEXT DEFAULT 'faculty',
  department TEXT DEFAULT '',
  target_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  document_id UUID REFERENCES public.documents(id) ON DELETE SET NULL,
  document_title TEXT DEFAULT '',
  document_category TEXT DEFAULT '',
  outcome TEXT NOT NULL DEFAULT 'success' CHECK (outcome IN ('success', 'denied', 'failed')),
  ip_address TEXT,
  ip_subnet TEXT,
  asn_hint TEXT,
  user_agent TEXT,
  device_hash TEXT,
  is_campus_network BOOLEAN,
  is_vpn_proxy_tor BOOLEAN,
  geo_distance_km NUMERIC,
  bytes_transferred BIGINT DEFAULT 0,
  event_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  feature_vector JSONB NOT NULL DEFAULT '{}'::jsonb,
  feature_coverage JSONB NOT NULL DEFAULT '{}'::jsonb,
  ml_output JSONB NOT NULL DEFAULT '{}'::jsonb,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sec_events_occurred ON public.security_events(occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_sec_events_actor_occurred ON public.security_events(actor_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_sec_events_dept_occurred ON public.security_events(department, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_sec_events_type_occurred ON public.security_events(event_type, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_sec_events_doc_occurred ON public.security_events(document_id, occurred_at DESC);

-- 2. EXTEND SECURITY_ALERTS SAFELY (Preserves 001 data)
ALTER TABLE public.security_alerts
  ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'insider_threat',
  ADD COLUMN IF NOT EXISTS subcategory TEXT DEFAULT 'general',
  ADD COLUMN IF NOT EXISTS severity TEXT DEFAULT 'medium',
  ADD COLUMN IF NOT EXISTS alert_source TEXT DEFAULT 'rule_engine',
  ADD COLUMN IF NOT EXISTS investigation_status TEXT DEFAULT 'new',
  ADD COLUMN IF NOT EXISTS rule_triggers JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS ml_inference JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS related_event_ids JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS affected_resource_ids JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS investigation_id UUID,
  ADD COLUMN IF NOT EXISTS model_version TEXT DEFAULT 'fg-sec-v1.0-shadow-ensemble';

CREATE INDEX IF NOT EXISTS idx_sec_alerts_dept_sev ON public.security_alerts(department, severity, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sec_alerts_cat_status ON public.security_alerts(category, investigation_status, created_at DESC);

-- 3. SECURITY INVESTIGATIONS CASE MANAGEMENT
CREATE TABLE IF NOT EXISTS public.security_investigations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'insider_threat',
  severity TEXT NOT NULL DEFAULT 'medium' CHECK (severity IN ('critical', 'high', 'medium', 'low')),
  department TEXT NOT NULL DEFAULT 'General',
  subject_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  subject_user_email TEXT,
  subject_user_name TEXT,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'acknowledged', 'investigating', 'escalated', 'resolved', 'false_positive')),
  assigned_to_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  assigned_to_email TEXT,
  assigned_to_name TEXT,
  linked_alert_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  linked_event_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  resolution_reason TEXT DEFAULT '',
  escalated_to_admin BOOLEAN NOT NULL DEFAULT FALSE,
  created_by_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_by_email TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  closed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_sec_inv_dept_status ON public.security_investigations(department, status, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_sec_inv_subject ON public.security_investigations(subject_user_id, updated_at DESC);

-- 4. APPEND-ONLY INVESTIGATION AUDIT TRAIL
CREATE TABLE IF NOT EXISTS public.security_investigation_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  investigation_id UUID NOT NULL REFERENCES public.security_investigations(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_email TEXT NOT NULL,
  actor_name TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action_type TEXT NOT NULL CHECK (action_type IN (
    'created',
    'note_added',
    'status_changed',
    'assigned',
    'alert_linked',
    'escalated',
    'resolved',
    'response_action'
  )),
  from_status TEXT,
  to_status TEXT,
  notes TEXT DEFAULT '',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sec_inv_actions_inv ON public.security_investigation_actions(investigation_id, created_at ASC);

-- 5. DETECTION & SHADOW ML SETTINGS (Admin-only, Shadow Mode by default)
CREATE TABLE IF NOT EXISTS public.security_detection_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  deployment_mode TEXT NOT NULL DEFAULT 'shadow' CHECK (deployment_mode IN ('disabled', 'shadow', 'alert')),
  model_version TEXT NOT NULL DEFAULT 'fg-sec-v1.0-shadow-ensemble',
  login_sensitivity TEXT NOT NULL DEFAULT 'medium' CHECK (login_sensitivity IN ('low', 'medium', 'high')),
  file_sensitivity TEXT NOT NULL DEFAULT 'medium' CHECK (file_sensitivity IN ('low', 'medium', 'high')),
  privilege_sensitivity TEXT NOT NULL DEFAULT 'medium' CHECK (privilege_sensitivity IN ('low', 'medium', 'high')),
  medium_risk_threshold INTEGER NOT NULL DEFAULT 40 CHECK (medium_risk_threshold BETWEEN 10 AND 80),
  high_risk_threshold INTEGER NOT NULL DEFAULT 70 CHECK (high_risk_threshold BETWEEN 40 AND 95),
  critical_risk_threshold INTEGER NOT NULL DEFAULT 85 CHECK (critical_risk_threshold BETWEEN 60 AND 99),
  novelty_threshold NUMERIC NOT NULL DEFAULT 1.0,
  use_history_features BOOLEAN NOT NULL DEFAULT FALSE,
  retention_days INTEGER NOT NULL DEFAULT 180 CHECK (retention_days BETWEEN 30 AND 3650),
  alert_routing JSONB NOT NULL DEFAULT '{"notifyAdminOnCritical": true, "notifyHodOnDepartmentAlert": true, "autoCreateInvestigationOnCritical": false}'::jsonb,
  last_evaluation_at TIMESTAMPTZ,
  last_error TEXT DEFAULT '',
  updated_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.security_detection_settings (id)
VALUES ('default')
ON CONFLICT (id) DO NOTHING;

-- 6. APPEND-ONLY TRIGGERS FOR EVENTS & INVESTIGATION ACTIONS
CREATE OR REPLACE FUNCTION public.prevent_security_evidence_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Security evidence logs are append-only; updates and deletes are prohibited.';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sec_events_immutable ON public.security_events;
CREATE TRIGGER trg_sec_events_immutable
  BEFORE UPDATE OR DELETE ON public.security_events
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_security_evidence_mutation();

DROP TRIGGER IF EXISTS trg_sec_inv_actions_immutable ON public.security_investigation_actions;
CREATE TRIGGER trg_sec_inv_actions_immutable
  BEFORE UPDATE OR DELETE ON public.security_investigation_actions
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_security_evidence_mutation();

-- 7. STRICT ROW LEVEL SECURITY (Server service_role only; invisible to browser anon/jwt)
ALTER TABLE public.security_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_investigations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_investigation_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_detection_settings ENABLE ROW LEVEL SECURITY;
