/**
 * LAYER 4 — SECURITY INTELLIGENCE SUPABASE REPOSITORY
 * Manages security_events, extended security_alerts, security_investigations,
 * append-only security_investigation_actions, and security_detection_settings.
 * Supports an isolated in-memory store for deterministic automated tests and
 * degrades cleanly with `migrationRequired: true` if Migration 005 is not yet applied.
 */

import crypto from 'crypto';
import { supabaseClient } from './supabase.js';
import { formatIpForUi } from './sessionAuth.js';
import { securityResponseCache } from './responseCache.js';

function isMissingRelation(error) {
  const msg = (error?.message || '').toLowerCase();
  return (
    msg.includes('does not exist') ||
    msg.includes('schema cache') ||
    msg.includes('could not find the')
  );
}

const DEFAULT_DETECTION_SETTINGS = {
  id: 'default',
  deploymentMode: 'shadow',
  modelVersion: 'fg-sec-v1.0-shadow-ensemble',
  loginSensitivity: 'medium',
  fileSensitivity: 'medium',
  privilegeSensitivity: 'medium',
  mediumRiskThreshold: 40,
  highRiskThreshold: 70,
  criticalRiskThreshold: 85,
  noveltyThreshold: 1.0,
  useHistoryFeatures: false,
  retentionDays: 180,
  monitoringEnabled: true,
  loginMonitoringEnabled: true,
  fileMonitoringEnabled: true,
  emailNotificationsEnabled: true,
  sensitivityPreset: 'balanced',
  alertRouting: {
    notifyAdminOnCritical: true,
    notifyHodOnDepartmentAlert: true,
    autoCreateInvestigationOnCritical: false,
    monitoringEnabled: true,
    loginMonitoringEnabled: true,
    fileMonitoringEnabled: true,
    emailNotificationsEnabled: true,
  },
  lastEvaluationAt: null,
  lastError: '',
  updatedBy: null,
  updatedAt: new Date().toISOString(),
};

function deriveSensitivityPreset(loginSens, fileSens) {
  if (loginSens === 'low' && fileSens === 'low') return 'low';
  if (loginSens === 'high' && fileSens === 'high') return 'high';
  return 'balanced';
}

function mapDetectionSettings(row) {
  if (!row) return { ...DEFAULT_DETECTION_SETTINGS };
  const routing = { ...DEFAULT_DETECTION_SETTINGS.alertRouting, ...(row.alert_routing || {}) };
  const loginSensitivity = row.login_sensitivity || 'medium';
  const fileSensitivity = row.file_sensitivity || 'medium';
  return {
    id: row.id || 'default',
    deploymentMode: row.deployment_mode || 'shadow',
    modelVersion: row.model_version || 'fg-sec-v1.0-shadow-ensemble',
    loginSensitivity,
    fileSensitivity,
    privilegeSensitivity: row.privilege_sensitivity || 'medium',
    sensitivityPreset: deriveSensitivityPreset(loginSensitivity, fileSensitivity),
    monitoringEnabled: routing.monitoringEnabled !== false,
    loginMonitoringEnabled: routing.loginMonitoringEnabled !== false,
    fileMonitoringEnabled: routing.fileMonitoringEnabled !== false,
    emailNotificationsEnabled: routing.emailNotificationsEnabled !== false,
    mediumRiskThreshold: Number(row.medium_risk_threshold ?? 40),
    highRiskThreshold: Number(row.high_risk_threshold ?? 70),
    criticalRiskThreshold: Number(row.critical_risk_threshold ?? 85),
    noveltyThreshold: Number(row.novelty_threshold ?? 1.0),
    useHistoryFeatures: Boolean(row.use_history_features),
    retentionDays: Number(row.retention_days ?? 180),
    alertRouting: routing,
    lastEvaluationAt: row.last_evaluation_at || null,
    lastError: row.last_error || '',
    updatedBy: row.updated_by || null,
    updatedAt: row.updated_at || null,
  };
}

function mapSecurityEvent(row) {
  if (!row) return null;
  const rawIp = row.ip_address || null;
  const meta = row.event_metadata || {};
  return {
    id: row.id,
    eventType: row.event_type,
    category: row.category,
    actorId: row.actor_id || null,
    actorEmail: row.actor_email || '',
    actorName: row.actor_name || '',
    actorRole: row.actor_role || 'faculty',
    department: row.department || '',
    targetUserId: row.target_user_id || null,
    documentId: row.document_id || null,
    documentTitle: row.document_title || '',
    documentCategory: row.document_category || '',
    outcome: row.outcome || 'success',
    ipAddress: rawIp || '',
    ipDisplay: formatIpForUi(rawIp),
    ipSubnet: row.ip_subnet || '',
    geoLocation: row.geo_location || meta.geoLocation || null,
    requestId: row.request_id || meta.requestId || null,
    detectionStatus: row.detection_status || 'processed',
    processedAt: row.processed_at || null,
    asnHint: row.asn_hint || '',
    userAgent: row.user_agent || '',
    deviceHash: row.device_hash || '',
    isCampusNetwork: row.is_campus_network,
    isVpnProxyTor: row.is_vpn_proxy_tor,
    geoDistanceKm: row.geo_distance_km === null || row.geo_distance_km === undefined ? null : Number(row.geo_distance_km),
    bytesTransferred: Number(row.bytes_transferred || 0),
    eventMetadata: meta,
    featureVector: row.feature_vector || {},
    featureCoverage: row.feature_coverage || {},
    mlOutput: row.ml_output || {},
    occurredAt: row.occurred_at,
  };
}

function mapAlertRow(row) {
  if (!row) return null;
  const mlInf = row.ml_inference || {};
  const rawIp = row.ip_address || mlInf.ipAddress || null;
  return {
    id: row.id,
    documentId: row.document_id || null,
    documentTitle: row.document_title || '',
    item: row.document_title || row.title,
    title: row.title,
    userId: row.user_id || null,
    userName: row.user_name || '',
    department: row.department || 'General',
    ipAddress: rawIp || '',
    ipDisplay: formatIpForUi(rawIp),
    geoLocation: row.geo_location || mlInf.geoLocation || null,
    requestId: row.request_id || mlInf.requestId || null,
    summary: row.plain_summary,
    technicalSummary: row.technical_summary || '',
    riskScore: Number(row.risk_score || 0),
    riskLevel: row.risk_level || 'Normal',
    status: row.status || 'open',
    category: row.category || 'insider_threat',
    subcategory: row.subcategory || 'general',
    severity: row.severity || (Number(row.risk_score || 0) >= 85 ? 'critical' : Number(row.risk_score || 0) >= 70 ? 'high' : Number(row.risk_score || 0) >= 40 ? 'medium' : 'low'),
    alertSource: row.alert_source || 'rule_engine',
    investigationStatus: row.investigation_status || (row.status === 'resolved' ? 'resolved' : row.status === 'dismissed' ? 'false_positive' : 'new'),
    ruleTriggers: Array.isArray(row.rule_triggers) ? row.rule_triggers : [],
    mlInference: mlInf,
    relatedEventIds: Array.isArray(row.related_event_ids) ? row.related_event_ids : [],
    affectedResourceIds: Array.isArray(row.affected_resource_ids) ? row.affected_resource_ids : [],
    investigationId: row.investigation_id || null,
    modelVersion: row.model_version || 'fg-sec-v2.0-canonical-final',
    shapFeatures: Array.isArray(row.shap_features) ? row.shap_features : [],
    createdAt: row.created_at,
    resolvedAt: row.resolved_at || null,
  };
}

function mapInvestigationRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    severity: row.severity,
    department: row.department,
    subjectUserId: row.subject_user_id || null,
    subjectUserEmail: row.subject_user_email || '',
    subjectUserName: row.subject_user_name || '',
    status: row.status,
    assignedToId: row.assigned_to_id || null,
    assignedToEmail: row.assigned_to_email || '',
    assignedToName: row.assigned_to_name || '',
    linkedAlertIds: Array.isArray(row.linked_alert_ids) ? row.linked_alert_ids : [],
    linkedEventIds: Array.isArray(row.linked_event_ids) ? row.linked_event_ids : [],
    resolutionReason: row.resolution_reason || '',
    escalatedToAdmin: Boolean(row.escalated_to_admin),
    createdById: row.created_by_id || null,
    createdByEmail: row.created_by_email,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    closedAt: row.closed_at || null,
  };
}

function mapInvestigationAction(row) {
  if (!row) return null;
  return {
    id: row.id,
    investigationId: row.investigation_id,
    actorId: row.actor_id || null,
    actorEmail: row.actor_email,
    actorName: row.actor_name,
    actorRole: row.actor_role,
    actionType: row.action_type,
    fromStatus: row.from_status || null,
    toStatus: row.to_status || null,
    notes: row.notes || '',
    metadata: row.metadata || {},
    createdAt: row.created_at,
  };
}

export function createSecurityRepo({ client = supabaseClient, memoryStore = null } = {}) {
  const mem = memoryStore
    ? {
        settings: { ...DEFAULT_DETECTION_SETTINGS, ...(memoryStore.settings || {}) },
        events: memoryStore.events || [],
        alerts: memoryStore.alerts || [],
        investigations: memoryStore.investigations || [],
        investigationActions: memoryStore.investigationActions || [],
      }
    : null;

  return {
    isMemoryMode() {
      return Boolean(mem);
    },

    async getDetectionSettings() {
      if (mem) return { ok: true, settings: { ...mem.settings } };
      if (!client) return { ok: false, settings: { ...DEFAULT_DETECTION_SETTINGS } };

      const { data, error } = await client
        .from('security_detection_settings')
        .select('*')
        .eq('id', 'default')
        .maybeSingle();

      if (error) {
        if (isMissingRelation(error)) {
          return { ok: false, migrationRequired: true, settings: { ...DEFAULT_DETECTION_SETTINGS } };
        }
        return { ok: false, error: error.message, settings: { ...DEFAULT_DETECTION_SETTINGS } };
      }
      if (!data) {
        await client.from('security_detection_settings').insert({ id: 'default' }).select().maybeSingle();
        return { ok: true, settings: { ...DEFAULT_DETECTION_SETTINGS } };
      }
      return { ok: true, settings: mapDetectionSettings(data) };
    },

    async updateDetectionSettings(patch = {}, actorEmail = 'admin') {
      const currentSettings = mem ? mem.settings : (await this.getDetectionSettings()).settings;
      const normalizedSensitivity =
        patch.sensitivityPreset === 'low'
          ? 'low'
          : patch.sensitivityPreset === 'high'
            ? 'high'
            : patch.sensitivityPreset === 'balanced'
              ? 'medium'
              : null;

      const resolvedLoginSens = normalizedSensitivity || patch.loginSensitivity;
      const resolvedFileSens = normalizedSensitivity || patch.fileSensitivity;
      const resolvedPrivSens = normalizedSensitivity || patch.privilegeSensitivity;

      const mergedRouting = {
        ...DEFAULT_DETECTION_SETTINGS.alertRouting,
        ...(currentSettings?.alertRouting || {}),
        ...(patch.alertRouting && typeof patch.alertRouting === 'object' ? patch.alertRouting : {}),
      };
      if (patch.monitoringEnabled !== undefined) mergedRouting.monitoringEnabled = Boolean(patch.monitoringEnabled);
      if (patch.loginMonitoringEnabled !== undefined) {
        mergedRouting.loginMonitoringEnabled = Boolean(patch.loginMonitoringEnabled);
      }
      if (patch.fileMonitoringEnabled !== undefined) {
        mergedRouting.fileMonitoringEnabled = Boolean(patch.fileMonitoringEnabled);
      }
      if (patch.emailNotificationsEnabled !== undefined) {
        mergedRouting.emailNotificationsEnabled = Boolean(patch.emailNotificationsEnabled);
      }

      if (mem) {
        mem.settings = {
          ...mem.settings,
          ...patch,
          ...(resolvedLoginSens ? { loginSensitivity: resolvedLoginSens } : {}),
          ...(resolvedFileSens ? { fileSensitivity: resolvedFileSens } : {}),
          ...(resolvedPrivSens ? { privilegeSensitivity: resolvedPrivSens } : {}),
          alertRouting: mergedRouting,
          monitoringEnabled: mergedRouting.monitoringEnabled,
          loginMonitoringEnabled: mergedRouting.loginMonitoringEnabled,
          fileMonitoringEnabled: mergedRouting.fileMonitoringEnabled,
          emailNotificationsEnabled: mergedRouting.emailNotificationsEnabled,
          sensitivityPreset: deriveSensitivityPreset(
            resolvedLoginSens || mem.settings.loginSensitivity,
            resolvedFileSens || mem.settings.fileSensitivity
          ),
          useHistoryFeatures: false, // Hard leakage guard preserved
          updatedBy: actorEmail,
          updatedAt: new Date().toISOString(),
        };
        securityResponseCache.invalidateAll();
        return { ok: true, settings: { ...mem.settings } };
      }
      if (!client) return { ok: false, reason: 'NOT_CONFIGURED' };

      const payload = {
        id: 'default',
        updated_by: actorEmail,
        updated_at: new Date().toISOString(),
        alert_routing: mergedRouting,
      };
      if (patch.deploymentMode && ['disabled', 'shadow', 'alert'].includes(patch.deploymentMode)) {
        payload.deployment_mode = patch.deploymentMode;
      }
      if (resolvedLoginSens && ['low', 'medium', 'high'].includes(resolvedLoginSens)) {
        payload.login_sensitivity = resolvedLoginSens;
      }
      if (resolvedFileSens && ['low', 'medium', 'high'].includes(resolvedFileSens)) {
        payload.file_sensitivity = resolvedFileSens;
      }
      if (resolvedPrivSens && ['low', 'medium', 'high'].includes(resolvedPrivSens)) {
        payload.privilege_sensitivity = resolvedPrivSens;
      }
      if (patch.mediumRiskThreshold !== undefined) {
        payload.medium_risk_threshold = Math.max(10, Math.min(80, Number(patch.mediumRiskThreshold)));
      }
      if (patch.highRiskThreshold !== undefined) {
        payload.high_risk_threshold = Math.max(40, Math.min(95, Number(patch.highRiskThreshold)));
      }
      if (patch.criticalRiskThreshold !== undefined) {
        payload.critical_risk_threshold = Math.max(60, Math.min(99, Number(patch.criticalRiskThreshold)));
      }
      if (patch.noveltyThreshold !== undefined) {
        payload.novelty_threshold = Math.max(0.5, Math.min(3.0, Number(patch.noveltyThreshold)));
      }
      if (patch.retentionDays !== undefined) {
        payload.retention_days = Math.max(30, Math.min(3650, Number(patch.retentionDays)));
      }
      if (patch.alertRouting && typeof patch.alertRouting === 'object') {
        payload.alert_routing = patch.alertRouting;
      }
      if (patch.lastEvaluationAt !== undefined) payload.last_evaluation_at = patch.lastEvaluationAt;
      if (patch.lastError !== undefined) payload.last_error = String(patch.lastError || '').slice(0, 400);

      const { data, error } = await client
        .from('security_detection_settings')
        .upsert(payload, { onConflict: 'id' })
        .select('*')
        .single();

      if (error) {
        if (isMissingRelation(error)) return { ok: false, migrationRequired: true, error: error.message };
        return { ok: false, error: error.message };
      }
      securityResponseCache.invalidateAll();
      return { ok: true, settings: mapDetectionSettings(data) };
    },

    async addSecurityEvent(evt) {
      securityResponseCache.invalidateAll();
      const storedIp = evt.ipAddress && evt.ipAddress !== '127.0.0.1' && evt.ipAddress !== '::1' ? evt.ipAddress : null;
      const detectionStatus = evt.detectionStatus || 'pending';
      const enrichedMeta = {
        ...(evt.eventMetadata || {}),
        ...(evt.geoLocation ? { geoLocation: evt.geoLocation } : {}),
        ...(evt.requestId ? { requestId: evt.requestId } : {}),
      };

      if (mem) {
        const record = {
          id: evt.id || crypto.randomUUID(),
          occurredAt: evt.occurredAt || new Date().toISOString(),
          ...evt,
          ipAddress: storedIp || '',
          ipDisplay: formatIpForUi(storedIp),
          geoLocation: evt.geoLocation || null,
          requestId: evt.requestId || null,
          detectionStatus,
          eventMetadata: enrichedMeta,
        };
        mem.events.unshift(record);
        return { ok: true, event: record };
      }
      if (!client) return { ok: false, reason: 'NOT_CONFIGURED' };

      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      const validUuid = (v) => (v && uuidRegex.test(String(v)) ? String(v) : null);

      const baseRow = {
        event_type: evt.eventType,
        category: evt.category || 'auth',
        actor_id: validUuid(evt.actorId),
        actor_email: evt.actorEmail || null,
        actor_name: evt.actorName || null,
        actor_role: evt.actorRole || 'faculty',
        department: evt.department || '',
        target_user_id: validUuid(evt.targetUserId),
        document_id: validUuid(evt.documentId),
        document_title: evt.documentTitle || '',
        document_category: evt.documentCategory || '',
        outcome: evt.outcome || 'success',
        ip_address: storedIp,
        ip_subnet: evt.ipSubnet || null,
        asn_hint: evt.asnHint || null,
        user_agent: evt.userAgent || null,
        device_hash: evt.deviceHash || null,
        is_campus_network: evt.isCampusNetwork ?? null,
        is_vpn_proxy_tor: evt.isVpnProxyTor ?? null,
        geo_distance_km: evt.geoDistanceKm ?? null,
        bytes_transferred: Number(evt.bytesTransferred || 0),
        event_metadata: enrichedMeta,
        feature_vector: evt.featureVector || {},
        feature_coverage: evt.featureCoverage || {},
        ml_output: evt.mlOutput || {},
        occurred_at: evt.occurredAt || new Date().toISOString(),
      };

      let { data, error } = await client
        .from('security_events')
        .insert({
          ...baseRow,
          geo_location: evt.geoLocation || null,
          request_id: evt.requestId || null,
          detection_status: detectionStatus,
          processed_at: evt.processedAt || null,
        })
        .select('*')
        .single();

      if (error && (error.message || '').toLowerCase().includes('detection_status')) {
        ({ data, error } = await client.from('security_events').insert(baseRow).select('*').single());
      }

      if (error) {
        if (isMissingRelation(error)) return { ok: false, migrationRequired: true, error: error.message };
        return { ok: false, error: error.message };
      }
      return { ok: true, event: mapSecurityEvent(data) };
    },

    async listPendingDetectionEvents(limit = 25) {
      if (mem) {
        return {
          ok: true,
          events: mem.events.filter((e) => e.detectionStatus === 'pending').slice(0, limit),
        };
      }
      if (!client) return { ok: false, events: [] };
      const { data, error } = await client
        .from('security_events')
        .select('*')
        .eq('detection_status', 'pending')
        .order('occurred_at', { ascending: true })
        .limit(limit);
      if (error) {
        if (isMissingRelation(error) || (error.message || '').toLowerCase().includes('detection_status')) {
          return { ok: false, migrationRequired: true, events: [] };
        }
        return { ok: false, events: [], error: error.message };
      }
      return { ok: true, events: (data || []).map(mapSecurityEvent) };
    },

    async markEventDetectionProcessed(eventId, { status = 'processed', featureVector, featureCoverage, mlOutput } = {}) {
      if (mem) {
        const hit = mem.events.find((e) => e.id === eventId);
        if (hit) {
          hit.detectionStatus = status;
          hit.processedAt = new Date().toISOString();
          if (featureVector) hit.featureVector = featureVector;
          if (featureCoverage) hit.featureCoverage = featureCoverage;
          if (mlOutput) hit.mlOutput = mlOutput;
        }
        return { ok: true };
      }
      if (!client || !eventId) return { ok: false };
      const patch = {
        detection_status: status,
        processed_at: new Date().toISOString(),
        ...(featureVector ? { feature_vector: featureVector } : {}),
        ...(featureCoverage ? { feature_coverage: featureCoverage } : {}),
        ...(mlOutput ? { ml_output: mlOutput } : {}),
      };
      const { error } = await client.from('security_events').update(patch).eq('id', eventId);
      if (error) return { ok: false, error: error.message };
      return { ok: true };
    },

    async listPagedSecurityEvents({ actorId = null, department = null, category = null, eventType = null, page = 1, limit = 20 } = {}) {
      const safePage = Math.max(1, Number(page) || 1);
      const safeLimit = Math.min(50, Math.max(1, Number(limit) || 20));
      const offset = (safePage - 1) * safeLimit;
      if (mem) {
        let list = [...mem.events];
        if (actorId) list = list.filter((e) => e.actorId === actorId);
        if (department) list = list.filter((e) => (e.department || '').toLowerCase() === department.toLowerCase());
        if (category) list = list.filter((e) => e.category === category);
        if (eventType) list = list.filter((e) => e.eventType === eventType);
        return {
          ok: true,
          total: list.length,
          page: safePage,
          limit: safeLimit,
          events: list.slice(offset, offset + safeLimit),
        };
      }
      if (!client) return { ok: false, total: 0, events: [] };

      const lightCols =
        'id,event_type,category,actor_id,actor_email,actor_name,actor_role,department,target_user_id,document_id,document_title,outcome,ip_address,ip_subnet,user_agent,device_hash,event_metadata,occurred_at';
      let q = client
        .from('security_events')
        .select(lightCols, { count: 'exact' })
        .order('occurred_at', { ascending: false })
        .range(offset, offset + safeLimit - 1);
      if (actorId) q = q.eq('actor_id', actorId);
      if (department) q = q.ilike('department', department);
      if (category) q = q.eq('category', category);
      if (eventType) q = q.eq('event_type', eventType);

      const { data, count, error } = await q;
      if (error) {
        if (isMissingRelation(error)) return { ok: false, migrationRequired: true, total: 0, events: [] };
        return { ok: false, total: 0, events: [], error: error.message };
      }
      return {
        ok: true,
        total: count ?? (data || []).length,
        page: safePage,
        limit: safeLimit,
        events: (data || []).map(mapSecurityEvent),
      };
    },

    async listOverviewAlerts({ department = null, limit = 60 } = {}) {
      if (mem) {
        let list = [...mem.alerts];
        if (department) list = list.filter((a) => (a.department || '').toLowerCase() === department.toLowerCase());
        return { ok: true, alerts: list.slice(0, limit) };
      }
      if (!client) return { ok: false, alerts: [] };
      const lightCols =
        'id,document_id,document_title,user_id,user_name,department,title,plain_summary,risk_score,risk_level,status,category,subcategory,severity,investigation_status,rule_triggers,ml_inference,related_event_ids,created_at,resolved_at';
      let q = client
        .from('security_alerts')
        .select(lightCols)
        .order('created_at', { ascending: false })
        .limit(limit);
      if (department) q = q.ilike('department', department);
      const { data, error } = await q;
      if (error) {
        if (isMissingRelation(error)) {
          // Fallback to Migration 001 legacy columns only
          let lq = client
            .from('security_alerts')
            .select('id,document_id,document_title,user_id,user_name,department,title,plain_summary,risk_score,risk_level,status,shap_features,created_at,resolved_at')
            .order('created_at', { ascending: false })
            .limit(limit);
          if (department) lq = lq.ilike('department', department);
          const leg = await lq;
          if (leg.error) return { ok: false, alerts: [], error: leg.error.message };
          return { ok: true, migrationRequired: true, alerts: (leg.data || []).map(mapAlertRow) };
        }
        return { ok: false, alerts: [], error: error.message };
      }
      return { ok: true, alerts: (data || []).map(mapAlertRow) };
    },

    async listSecurityEvents({ actorId = null, department = null, eventType = null, category = null, limit = 500 } = {}) {
      if (mem) {
        let list = [...mem.events];
        if (actorId) list = list.filter((e) => e.actorId === actorId);
        if (department) list = list.filter((e) => (e.department || '').toLowerCase() === department.toLowerCase());
        if (eventType) list = list.filter((e) => e.eventType === eventType);
        if (category) list = list.filter((e) => e.category === category);
        return { ok: true, events: list.slice(0, limit) };
      }
      if (!client) return { ok: false, events: [] };

      let q = client.from('security_events').select('*').order('occurred_at', { ascending: false }).limit(limit);
      if (actorId) q = q.eq('actor_id', actorId);
      if (department) q = q.ilike('department', department);
      if (eventType) q = q.eq('event_type', eventType);
      if (category) q = q.eq('category', category);

      const { data, error } = await q;
      if (error) {
        if (isMissingRelation(error)) return { ok: false, migrationRequired: true, events: [] };
        return { ok: false, events: [], error: error.message };
      }
      return { ok: true, events: (data || []).map(mapSecurityEvent) };
    },

    async createSecurityAlert(alert) {
      securityResponseCache.invalidateAll();
      const storedIp = alert.ipAddress && alert.ipAddress !== '127.0.0.1' && alert.ipAddress !== '::1' ? alert.ipAddress : null;
      const enrichedMl = {
        ...(alert.mlInference || {}),
        ...(storedIp ? { ipAddress: storedIp } : {}),
        ...(alert.geoLocation ? { geoLocation: alert.geoLocation } : {}),
        ...(alert.requestId ? { requestId: alert.requestId } : {}),
      };
      if (mem) {
        const record = {
          id: crypto.randomUUID(),
          createdAt: new Date().toISOString(),
          status: 'open',
          investigationStatus: 'new',
          ...alert,
          ipAddress: storedIp || '',
          ipDisplay: formatIpForUi(storedIp),
          geoLocation: alert.geoLocation || null,
          requestId: alert.requestId || null,
          mlInference: enrichedMl,
        };
        mem.alerts.unshift(record);
        return { ok: true, alert: record };
      }
      if (!client) return { ok: false, reason: 'NOT_CONFIGURED' };

      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      const validUuid = (v) => (v && uuidRegex.test(String(v)) ? String(v) : null);

      const baseInsert = {
        document_id: validUuid(alert.documentId),
        document_title: alert.documentTitle || '',
        user_id: validUuid(alert.userId),
        user_name: alert.userName || '',
        department: alert.department || 'General',
        title: alert.title,
        plain_summary: alert.summary,
        technical_summary: alert.technicalSummary || '',
        risk_score: Number(alert.riskScore || 0),
        risk_level: alert.riskLevel || 'Elevated',
        status: 'open',
        shap_features: alert.shapFeatures || [],
        category: alert.category || 'insider_threat',
        subcategory: alert.subcategory || 'general',
        severity: alert.severity || 'medium',
        alert_source: alert.alertSource || 'rule_engine',
        investigation_status: 'new',
        rule_triggers: alert.ruleTriggers || [],
        ml_inference: enrichedMl,
        related_event_ids: alert.relatedEventIds || [],
        affected_resource_ids: alert.affectedResourceIds || [],
        model_version: alert.modelVersion || 'fg-sec-v2.0-canonical-final',
      };

      let { data, error } = await client
        .from('security_alerts')
        .insert({
          ...baseInsert,
          ip_address: storedIp,
          geo_location: alert.geoLocation || null,
          request_id: alert.requestId || null,
        })
        .select('*')
        .single();

      if (error && (error.message || '').toLowerCase().includes('ip_address')) {
        ({ data, error } = await client.from('security_alerts').insert(baseInsert).select('*').single());
      }

      if (error) {
        if (isMissingRelation(error)) {
          const { data: legacy, error: legErr } = await client
            .from('security_alerts')
            .insert({
              document_id: validUuid(alert.documentId),
              document_title: alert.documentTitle || '',
              user_id: validUuid(alert.userId),
              user_name: alert.userName || '',
              department: alert.department || 'General',
              title: alert.title,
              plain_summary: alert.summary,
              technical_summary: alert.technicalSummary || '',
              risk_score: Number(alert.riskScore || 0),
              risk_level: alert.riskLevel || 'Elevated',
              status: 'open',
              shap_features: alert.shapFeatures || [],
            })
            .select('*')
            .single();
          if (legErr) return { ok: false, error: legErr.message };
          return { ok: true, alert: mapAlertRow(legacy), migrationRequired: true };
        }
        return { ok: false, error: error.message };
      }
      return { ok: true, alert: mapAlertRow(data) };
    },

    async listSecurityAlerts(limit = 300) {
      if (mem) return { ok: true, alerts: mem.alerts.slice(0, limit) };
      if (!client) return { ok: false, alerts: [] };
      const { data, error } = await client
        .from('security_alerts')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);
      if (error) return { ok: false, alerts: [], error: error.message };
      return { ok: true, alerts: (data || []).map(mapAlertRow) };
    },

    async getAlertById(id) {
      if (mem) {
        const hit = mem.alerts.find((a) => a.id === id);
        return { ok: Boolean(hit), alert: hit || null };
      }
      if (!client || !id) return { ok: false, alert: null };
      const { data, error } = await client.from('security_alerts').select('*').eq('id', id).maybeSingle();
      if (error || !data) return { ok: false, alert: null };
      return { ok: true, alert: mapAlertRow(data) };
    },

    async updateAlertInvestigationState(alertId, { status, investigationStatus, investigationId }) {
      securityResponseCache.invalidateAll();
      if (mem) {
        const hit = mem.alerts.find((a) => a.id === alertId);
        if (!hit) return { ok: false };
        if (status) hit.status = status;
        if (investigationStatus) hit.investigationStatus = investigationStatus;
        if (investigationId) hit.investigationId = investigationId;
        return { ok: true, alert: hit };
      }
      if (!client) return { ok: false };
      const patch = {};
      if (status) {
        patch.status = status;
        if (status === 'resolved' || status === 'dismissed') patch.resolved_at = new Date().toISOString();
      }
      if (investigationStatus) patch.investigation_status = investigationStatus;
      if (investigationId) patch.investigation_id = investigationId;
      const { data, error } = await client
        .from('security_alerts')
        .update(patch)
        .eq('id', alertId)
        .select('*')
        .single();
      if (error) return { ok: false, error: error.message };
      return { ok: true, alert: mapAlertRow(data) };
    },

    async createInvestigation({
      title,
      category = 'insider_threat',
      severity = 'medium',
      department = 'General',
      subjectUser = null,
      linkedAlertIds = [],
      linkedEventIds = [],
      notes = '',
      actor,
    }) {
      securityResponseCache.invalidateAll();
      if (mem) {
        const inv = {
          id: crypto.randomUUID(),
          title,
          category,
          severity,
          department,
          subjectUserId: subjectUser?.id || null,
          subjectUserEmail: subjectUser?.email || '',
          subjectUserName: subjectUser?.name || '',
          status: 'new',
          assignedToId: null,
          assignedToEmail: '',
          assignedToName: '',
          linkedAlertIds,
          linkedEventIds,
          resolutionReason: '',
          escalatedToAdmin: false,
          createdById: actor.id || null,
          createdByEmail: actor.email,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          closedAt: null,
        };
        mem.investigations.unshift(inv);
        mem.investigationActions.push({
          id: crypto.randomUUID(),
          investigationId: inv.id,
          actorId: actor.id || null,
          actorEmail: actor.email,
          actorName: actor.name,
          actorRole: actor.role,
          actionType: 'created',
          fromStatus: null,
          toStatus: 'new',
          notes: notes || 'Investigation opened.',
          metadata: { linkedAlertIds },
          createdAt: new Date().toISOString(),
        });
        for (const aid of linkedAlertIds) {
          await this.updateAlertInvestigationState(aid, { investigationStatus: 'investigating', investigationId: inv.id });
        }
        return { ok: true, investigation: inv };
      }
      if (!client) return { ok: false, reason: 'NOT_CONFIGURED' };

      const { data, error } = await client
        .from('security_investigations')
        .insert({
          title,
          category,
          severity,
          department,
          subject_user_id: subjectUser?.id || null,
          subject_user_email: subjectUser?.email || '',
          subject_user_name: subjectUser?.name || '',
          status: 'new',
          linked_alert_ids: linkedAlertIds,
          linked_event_ids: linkedEventIds,
          created_by_id: actor.id || null,
          created_by_email: actor.email,
        })
        .select('*')
        .single();

      if (error) {
        if (isMissingRelation(error)) return { ok: false, migrationRequired: true, error: error.message };
        return { ok: false, error: error.message };
      }

      await client.from('security_investigation_actions').insert({
        investigation_id: data.id,
        actor_id: actor.id || null,
        actor_email: actor.email,
        actor_name: actor.name,
        actor_role: actor.role,
        action_type: 'created',
        to_status: 'new',
        notes: notes || 'Investigation opened.',
        metadata: { linkedAlertIds },
      });

      for (const aid of linkedAlertIds) {
        await this.updateAlertInvestigationState(aid, {
          investigationStatus: 'investigating',
          investigationId: data.id,
        });
      }

      return { ok: true, investigation: mapInvestigationRow(data) };
    },

    async listInvestigations({ department = null, status = null, limit = 100 } = {}) {
      if (mem) {
        let list = [...mem.investigations];
        if (department) list = list.filter((i) => i.department.toLowerCase() === department.toLowerCase());
        if (status) list = list.filter((i) => i.status === status);
        return { ok: true, investigations: list.slice(0, limit) };
      }
      if (!client) return { ok: false, investigations: [] };
      let q = client.from('security_investigations').select('*').order('updated_at', { ascending: false }).limit(limit);
      if (department) q = q.ilike('department', department);
      if (status) q = q.eq('status', status);
      const { data, error } = await q;
      if (error) {
        if (isMissingRelation(error)) return { ok: false, migrationRequired: true, investigations: [] };
        return { ok: false, investigations: [], error: error.message };
      }
      return { ok: true, investigations: (data || []).map(mapInvestigationRow) };
    },

    async getInvestigationDetail(id) {
      if (mem) {
        const inv = mem.investigations.find((i) => i.id === id);
        if (!inv) return { ok: false, investigation: null, actions: [] };
        const actions = mem.investigationActions.filter((a) => a.investigationId === id);
        return { ok: true, investigation: inv, actions };
      }
      if (!client || !id) return { ok: false, investigation: null, actions: [] };
      const [{ data: inv, error }, { data: actions }] = await Promise.all([
        client.from('security_investigations').select('*').eq('id', id).maybeSingle(),
        client.from('security_investigation_actions').select('*').eq('investigation_id', id).order('created_at', { ascending: true }),
      ]);
      if (error) {
        if (isMissingRelation(error)) return { ok: false, migrationRequired: true, investigation: null, actions: [] };
        return { ok: false, investigation: null, actions: [] };
      }
      if (!inv) return { ok: false, investigation: null, actions: [] };
      return {
        ok: true,
        investigation: mapInvestigationRow(inv),
        actions: (actions || []).map(mapInvestigationAction),
      };
    },

    async appendInvestigationAction({
      investigationId,
      actor,
      actionType,
      nextStatus = null,
      assignedTo = null,
      linkAlertId = null,
      notes = '',
      resolutionReason = '',
      escalatedToAdmin = null,
      metadata = {},
    }) {
      if (mem) {
        const inv = mem.investigations.find((i) => i.id === investigationId);
        if (!inv) return { ok: false, error: 'Investigation not found.' };
        const prevStatus = inv.status;
        if (nextStatus) {
          inv.status = nextStatus;
          if (nextStatus === 'resolved' || nextStatus === 'false_positive') {
            inv.closedAt = new Date().toISOString();
            inv.resolutionReason = resolutionReason;
          }
        }
        if (assignedTo) {
          inv.assignedToId = assignedTo.id || null;
          inv.assignedToEmail = assignedTo.email || '';
          inv.assignedToName = assignedTo.name || '';
        }
        if (linkAlertId && !inv.linkedAlertIds.includes(linkAlertId)) {
          inv.linkedAlertIds.push(linkAlertId);
        }
        if (escalatedToAdmin !== null) inv.escalatedToAdmin = Boolean(escalatedToAdmin);
        inv.updatedAt = new Date().toISOString();

        const act = {
          id: crypto.randomUUID(),
          investigationId,
          actorId: actor.id || null,
          actorEmail: actor.email,
          actorName: actor.name,
          actorRole: actor.role,
          actionType,
          fromStatus: prevStatus,
          toStatus: nextStatus || prevStatus,
          notes,
          metadata,
          createdAt: new Date().toISOString(),
        };
        mem.investigationActions.push(act);
        for (const aid of inv.linkedAlertIds) {
          await this.updateAlertInvestigationState(aid, {
            investigationStatus: inv.status,
            status: inv.status === 'resolved' ? 'resolved' : inv.status === 'false_positive' ? 'dismissed' : undefined,
          });
        }
        return { ok: true, investigation: inv, action: act };
      }

      if (!client) return { ok: false, reason: 'NOT_CONFIGURED' };
      const detail = await this.getInvestigationDetail(investigationId);
      if (!detail.ok || !detail.investigation) {
        return { ok: false, migrationRequired: detail.migrationRequired, error: 'Investigation not found.' };
      }
      const inv = detail.investigation;
      const nowIso = new Date().toISOString();
      const updatePatch = { updated_at: nowIso };
      if (nextStatus) {
        updatePatch.status = nextStatus;
        if (nextStatus === 'resolved' || nextStatus === 'false_positive') {
          updatePatch.closed_at = nowIso;
          updatePatch.resolution_reason = resolutionReason;
        }
      }
      if (assignedTo) {
        updatePatch.assigned_to_id = assignedTo.id || null;
        updatePatch.assigned_to_email = assignedTo.email || '';
        updatePatch.assigned_to_name = assignedTo.name || '';
      }
      if (linkAlertId && !inv.linkedAlertIds.includes(linkAlertId)) {
        updatePatch.linked_alert_ids = [...inv.linkedAlertIds, linkAlertId];
      }
      if (escalatedToAdmin !== null) {
        updatePatch.escalated_to_admin = Boolean(escalatedToAdmin);
      }

      const { data: updatedInv, error: upErr } = await client
        .from('security_investigations')
        .update(updatePatch)
        .eq('id', investigationId)
        .select('*')
        .single();
      if (upErr) return { ok: false, error: upErr.message };

      const { data: act, error: actErr } = await client
        .from('security_investigation_actions')
        .insert({
          investigation_id: investigationId,
          actor_id: actor.id || null,
          actor_email: actor.email,
          actor_name: actor.name,
          actor_role: actor.role,
          action_type: actionType,
          from_status: inv.status,
          to_status: nextStatus || inv.status,
          notes,
          metadata,
        })
        .select('*')
        .single();
      if (actErr) return { ok: false, error: actErr.message };

      const linkedIds = updatePatch.linked_alert_ids || inv.linkedAlertIds;
      for (const aid of linkedIds) {
        await this.updateAlertInvestigationState(aid, {
          investigationStatus: updatedInv.status,
          status:
            updatedInv.status === 'resolved'
              ? 'resolved'
              : updatedInv.status === 'false_positive'
              ? 'dismissed'
              : undefined,
        });
      }

      return {
        ok: true,
        investigation: mapInvestigationRow(updatedInv),
        action: mapInvestigationAction(act),
      };
    },
  };
}

export const securityRepo = createSecurityRepo();
export default securityRepo;
