/**
 * LAYER 3 — TWO-LAYER EVENT COLLECTOR & DURABLE ASYNC DETECTION WORKER
 *
 * Layer A (Fast Request Path):
 * - Extracts verified server-side IP + Vercel geo + requestId (`getTrustedClientContext`)
 * - Evaluates lightweight, non-blocking Layer-A rules from bounded actor ring counters
 * - Persists the essential `security_events` row with `detectionStatus: 'pending'` in 1 DB call
 * - NEVER delays logins, uploads, previews, or downloads waiting on heavy historical scans or ML!
 *
 * Layer B (Durable Background Worker — `processPendingDetectionBatch`):
 * - Consumes `detectionStatus = 'pending'` events durably from Supabase/store
 * - Computes full 49-feature vectors + canonical `score_event_final` Shadow ML output
 * - Creates or enriches alerts safely without ever auto-suspending accounts from ML predictions.
 */

import crypto from 'crypto';
import { getTrustedClientContext } from '../lib/sessionAuth.js';
import { supabaseRepo } from '../lib/supabaseRepo.js';
import { securityRepo as defaultSecurityRepo } from '../lib/supabaseSecurityRepo.js';
import { extractRealSecurityFeatures } from './featureExtractor.js';
import { evaluateDeterministicRules } from './ruleEngine.js';
import { runShadowMlInference } from './modelService.js';
import { MODEL_VERSION } from './notebookSpec.js';

// Micro-fast bounded in-memory sliding window per actor for Layer-A real-time counters only
// (does NOT replace durable database queue — merely accelerates Layer A response without DB scan)
const MAX_RING_ACTORS = 300;
const fastRingCounters = new Map();

function recordFastRing(actorKey, eventType, nowMs, extra = {}) {
  if (!actorKey) return [];
  if (!fastRingCounters.has(actorKey)) {
    if (fastRingCounters.size >= MAX_RING_ACTORS) {
      const oldest = fastRingCounters.keys().next().value;
      if (oldest !== undefined) fastRingCounters.delete(oldest);
    }
    fastRingCounters.set(actorKey, []);
  }
  const arr = fastRingCounters.get(actorKey);
  arr.push({ eventType, ts: nowMs, ...extra });
  const cutoff = nowMs - 24 * 60 * 60 * 1000;
  while (arr.length > 0 && (arr[0].ts < cutoff || arr.length > 60)) {
    arr.shift();
  }
  return arr;
}

function getSubnetPrefix(ip = '') {
  const clean = String(ip || '').trim();
  if (!clean || clean === '—' || clean === '127.0.0.1' || clean === '::1') return '';
  if (clean.includes('.')) {
    const parts = clean.split('.');
    return parts.length >= 3 ? `${parts[0]}.${parts[1]}.${parts[2]}.0/24` : clean;
  }
  return clean.split(':').slice(0, 4).join(':') || clean;
}

function buildPrivacyConsciousDeviceHash(req, userAgent = '') {
  const lang = req?.get?.('accept-language') || '';
  const chUa = req?.get?.('sec-ch-ua') || '';
  const raw = `${userAgent}|${chUa}|${lang.split(',')[0] || ''}`;
  return crypto.createHash('sha256').update(raw).digest('hex').slice(0, 16);
}

const EVENT_CATEGORY_MAP = {
  login_success: 'auth',
  login_failed: 'auth',
  logout: 'auth',
  session_created: 'auth',
  session_revoked: 'auth',
  device_network_change: 'auth',
  file_preview: 'document',
  download_request: 'document',
  signed_url_issued: 'document',
  download_completed: 'document',
  upload: 'document',
  file_replace: 'document',
  archive: 'document',
  delete: 'document',
  permission_granted: 'permission',
  permission_revoked: 'permission',
  access_allowed: 'document',
  access_denied: 'permission',
  role_change: 'admin',
  department_change: 'admin',
  user_suspended: 'admin',
  approval_reviewed: 'admin',
};

function buildAlertTitle({ eventType, ruleResult, actor, doc }) {
  const top = ruleResult.triggers?.[0];
  if (top) {
    if (top.category === 'login_anomaly') return `Unusual sign-in: ${top.explanation}`;
    if (top.category === 'department_boundary') return `Restricted department boundary attempt: ${top.explanation}`;
    if (top.category === 'permission_misuse') return `Unusual permission activity: ${top.explanation}`;
    if (top.category === 'destructive_activity') return `Unusual file modification or removal: ${top.explanation}`;
    if (top.category === 'sensitive_document') return `Sensitive document activity: ${top.explanation}`;
    return `Unusual document volume: ${top.explanation}`;
  }
  return `Unusual ${eventType.replace(/_/g, ' ')} on ${doc?.title || actor?.email || 'account'}`;
}

function buildFastLayerAFeatures(baseEvent, ringList = []) {
  const nowMs = Date.now();
  const win15m = nowMs - 15 * 60 * 1000;
  const win1h = nowMs - 60 * 60 * 1000;
  const win24h = nowMs - 24 * 60 * 60 * 1000;

  const failed15m = ringList.filter((r) => r.eventType === 'login_failed' && r.ts >= win15m).length;
  const failed24h = ringList.filter((r) => r.eventType === 'login_failed' && r.ts >= win24h).length;
  const denied1h = ringList.filter((r) => (r.eventType === 'access_denied' || r.outcome === 'denied') && r.ts >= win1h).length;
  const downloads15m = ringList.filter(
    (r) => (r.eventType === 'download_completed' || r.eventType === 'signed_url_issued') && r.ts >= win15m
  ).length;
  const downloads24h = ringList.filter(
    (r) => (r.eventType === 'download_completed' || r.eventType === 'signed_url_issued') && r.ts >= win24h
  ).length;
  const archiveDelete24h = ringList.filter((r) => (r.eventType === 'archive' || r.eventType === 'delete') && r.ts >= win24h).length;
  const replace24h = ringList.filter((r) => r.eventType === 'file_replace' && r.ts >= win24h).length;
  const grants24h = ringList.filter((r) => r.eventType === 'permission_granted' && r.ts >= win24h).length;

  return {
    failed_logins_last_15m: failed15m,
    failed_logins_last_24h: failed24h,
    denied_access_attempts_1h: denied1h,
    docs_downloaded_15m: downloads15m,
    docs_downloaded_24h: downloads24h,
    archive_or_delete_burst_24h: archiveDelete24h,
    file_replace_count_24h: replace24h,
    permission_grants_made_24h: grants24h,
    role_or_dept_tamper_attempts: baseEvent.eventMetadata?.tamperAttempt ? 1 : 0,
    broad_or_external_share_flag: baseEvent.eventMetadata?.crossDepartment || baseEvent.eventMetadata?.accessLevel === 'Institution' ? 1 : 0,
    ip_address_is_new: 0,
    device_fingerprint_is_new: 0,
  };
}

/**
 * Layer A (Fast Capture + Instant Lightweight Rules + Durable Pending Enqueue).
 * Never runs heavy ML or scans full history synchronously unless `processSynchronously: true` is passed in tests.
 */
export async function recordSecurityEvent({
  req = null,
  repo = defaultSecurityRepo,
  eventType,
  outcome = 'success',
  actor = null,
  targetUser = null,
  document = null,
  bytesTransferred = 0,
  metadata = {},
  preloadedUserEvents = null,
  preloadedDocuments = null,
  processSynchronously = false,
} = {}) {
  try {
    const clientCtx = req
      ? getTrustedClientContext(req)
      : { ipAddress: null, ipDisplay: 'IP unavailable in local development.', geoLocation: null, requestId: crypto.randomUUID(), userAgent: '' };

    const ipAddress = clientCtx.ipAddress || null;
    const geoLocation = clientCtx.geoLocation || null;
    const requestId = clientCtx.requestId || crypto.randomUUID();
    const userAgent = clientCtx.userAgent || '';
    const deviceHash = req ? buildPrivacyConsciousDeviceHash(req, userAgent) : '';

    const resolvedActor = actor || {
      id: targetUser?.id || null,
      email: targetUser?.email || metadata.attemptedEmail || '',
      name: targetUser?.name || metadata.attemptedEmail || 'Unknown actor',
      role: targetUser?.role || 'faculty',
      department: targetUser?.department || metadata.department || 'General',
    };

    const department =
      document?.department ||
      resolvedActor.department ||
      targetUser?.department ||
      metadata.department ||
      'General';

    const actorKey = resolvedActor.id || (resolvedActor.email || '').toLowerCase() || requestId;
    const nowMs = Date.now();
    const ringList = recordFastRing(actorKey, eventType, nowMs, {
      outcome,
      ipAddress,
      deviceHash,
    });

    const settingsRes = await repo.getDetectionSettings();
    const settings = settingsRes.settings;

    const baseEvent = {
      id: crypto.randomUUID(),
      eventType,
      category: EVENT_CATEGORY_MAP[eventType] || 'system',
      actorId: resolvedActor.id || null,
      actorEmail: (resolvedActor.email || '').toLowerCase(),
      actorName: resolvedActor.name || resolvedActor.email || '',
      actorRole: resolvedActor.role || 'faculty',
      department,
      targetUserId: targetUser?.id || null,
      documentId: document?.id || null,
      documentTitle: document?.title || metadata.item || '',
      documentCategory: document?.category || metadata.documentCategory || '',
      outcome,
      ipAddress,
      ipSubnet: getSubnetPrefix(ipAddress),
      geoLocation,
      requestId,
      userAgent: userAgent.slice(0, 300),
      deviceHash,
      isCampusNetwork: null,
      isVpnProxyTor: null,
      geoDistanceKm: null,
      bytesTransferred: Number(bytesTransferred || document?.fileSizeBytes || 0),
      eventMetadata: metadata,
      detectionStatus: processSynchronously ? 'processed' : 'pending',
      processedAt: processSynchronously ? new Date().toISOString() : null,
      occurredAt: new Date(nowMs).toISOString(),
    };

    const monitoringAllowed =
      settings.monitoringEnabled !== false &&
      (baseEvent.category === 'auth'
        ? settings.loginMonitoringEnabled !== false
        : baseEvent.category === 'document' || baseEvent.category === 'permission'
          ? settings.fileMonitoringEnabled !== false
          : true);

    // ── FAST ASYNC DEFAULT PATH (Layer A + Durable Pending Queue) ──────────
    if (!processSynchronously) {
      const fastFeatures = buildFastLayerAFeatures(baseEvent, ringList);
      const fastRules = evaluateDeterministicRules({
        event: baseEvent,
        features: fastFeatures,
        coverage: {},
        settings,
        metadata: {},
      });

      const savedEvtRes = await repo.addSecurityEvent({
        ...baseEvent,
        detectionStatus: 'pending',
        featureVector: fastFeatures,
        featureCoverage: {},
        mlOutput: { status: 'queued', canonicalPipeline: 'score_event_final' },
      });
      const storedEvent = savedEvtRes.event || baseEvent;

      let createdAlert = null;
      const medThreshold = Number(settings.mediumRiskThreshold ?? 40);
      if (monitoringAllowed && fastRules.triggered && fastRules.ruleScore >= medThreshold) {
        const highThreshold = Number(settings.highRiskThreshold ?? 70);
        const critThreshold = Number(settings.criticalRiskThreshold ?? 85);
        const severity =
          fastRules.ruleScore >= critThreshold
            ? 'critical'
            : fastRules.ruleScore >= highThreshold
              ? 'high'
              : 'medium';

        const alertRes = await repo.createSecurityAlert({
          documentId: document?.id || null,
          documentTitle: document?.title || metadata.item || '',
          userId: resolvedActor.id || targetUser?.id || null,
          userName: resolvedActor.name || resolvedActor.email || targetUser?.name || 'Account',
          department,
          ipAddress,
          geoLocation,
          requestId,
          title: buildAlertTitle({ eventType, ruleResult: fastRules, actor: resolvedActor, doc: document }),
          summary: fastRules.triggers.map((t) => t.explanation).join(' '),
          technicalSummary: `Layer-A Rules: ${fastRules.triggers.map((t) => t.ruleId).join(', ')}`,
          riskScore: fastRules.ruleScore,
          riskLevel: severity === 'critical' ? 'Critical attention' : severity === 'high' ? 'High attention' : 'Elevated',
          category: fastRules.primaryCategory || (baseEvent.category === 'auth' ? 'login_anomaly' : 'bulk_document'),
          subcategory: fastRules.primarySubcategory || eventType,
          severity,
          alertSource: 'rule_engine',
          ruleTriggers: fastRules.triggers,
          mlInference: { status: 'queued_for_layer_b', deploymentMode: settings.deploymentMode || 'shadow' },
          relatedEventIds: [storedEvent.id],
          affectedResourceIds: document?.id ? [document.id] : [],
          modelVersion: MODEL_VERSION,
          shapFeatures: [],
        });
        if (alertRes.ok) createdAlert = alertRes.alert;
      }

      return {
        ok: true,
        queued: true,
        event: storedEvent,
        features: fastFeatures,
        coverage: {},
        missingFeatures: [],
        ruleResult: fastRules,
        mlResult: { status: 'queued', deploymentMode: settings.deploymentMode || 'shadow' },
        alert: createdAlert,
      };
    }

    // ── SYNCHRONOUS PIPELINE (Used by tests & background Layer-B processor) ─
    let userEvents = preloadedUserEvents;
    if (!userEvents) {
      if (resolvedActor.id) {
        const evRes = await repo.listSecurityEvents({ actorId: resolvedActor.id, limit: 150 });
        userEvents = evRes.ok ? evRes.events : [];
      } else {
        userEvents = [];
      }
    }

    let documents = preloadedDocuments || [];
    if (!preloadedDocuments && supabaseRepo.isReady()) {
      const docsRes = await supabaseRepo.listDocuments();
      documents = docsRes.ok ? docsRes.documents : [];
    }

    const extracted = extractRealSecurityFeatures({
      currentEvent: baseEvent,
      actor: resolvedActor,
      userEvents,
      documents,
    });

    const ruleResult = evaluateDeterministicRules({
      event: baseEvent,
      features: extracted.features,
      coverage: extracted.coverage,
      settings,
      metadata: extracted.metadata,
    });

    const mlResult = runShadowMlInference({
      rawFeatures: extracted.features,
      coverage: extracted.coverage,
      missingFeatures: extracted.missingFeatures,
      settings,
      includeShap: true,
    });

    const savedEvtRes = await repo.addSecurityEvent({
      ...baseEvent,
      featureVector: extracted.features,
      featureCoverage: extracted.coverage,
      mlOutput: mlResult,
    });
    const storedEvent = savedEvtRes.event || baseEvent;

    let createdAlert = null;
    const mode = settings.deploymentMode || 'shadow';
    const medThreshold = Number(settings.mediumRiskThreshold ?? 40);
    const highThreshold = Number(settings.highRiskThreshold ?? 70);

    const shouldCreateFromRules =
      monitoringAllowed && ruleResult.triggered && ruleResult.ruleScore >= medThreshold;
    const shouldCreateFromAlertMl =
      monitoringAllowed &&
      mode === 'alert' &&
      mlResult.status === 'ok' &&
      (mlResult.anomalyIndicator >= highThreshold || mlResult.noveltyFlag);

    if (shouldCreateFromRules || shouldCreateFromAlertMl) {
      const effectiveScore = shouldCreateFromRules
        ? ruleResult.ruleScore
        : Number(mlResult.anomalyIndicator || 50);

      const severity =
        effectiveScore >= Number(settings.criticalRiskThreshold ?? 85)
          ? 'critical'
          : effectiveScore >= highThreshold
          ? 'high'
          : effectiveScore >= medThreshold
          ? 'medium'
          : 'low';

      const sourceLabel =
        shouldCreateFromRules && mlResult.status === 'ok' && mode === 'shadow'
          ? 'rule_engine'
          : shouldCreateFromRules && mode === 'alert'
          ? 'hybrid'
          : shouldCreateFromRules
          ? 'rule_engine'
          : 'shadow_ml';

      const summaryText =
        ruleResult.triggers.length > 0
          ? ruleResult.triggers.map((t) => t.explanation).join(' ')
          : mlResult.shapDrivers.map((d) => d.label).join('; ') || 'Unusual pattern flagged by model.';

      const alertRes = await repo.createSecurityAlert({
        documentId: document?.id || null,
        documentTitle: document?.title || metadata.item || '',
        userId: resolvedActor.id || targetUser?.id || null,
        userName: resolvedActor.name || resolvedActor.email || targetUser?.name || 'Account',
        department,
        ipAddress,
        geoLocation,
        requestId,
        title: buildAlertTitle({ eventType, ruleResult, actor: resolvedActor, doc: document }),
        summary: summaryText,
        technicalSummary: `Rules: ${ruleResult.triggers.map((t) => t.ruleId).join(', ') || 'None'} | Shadow ML: ${
          mlResult.anomalyIndicator ?? 'N/A'
        } (${mlResult.deploymentMode})`,
        riskScore: effectiveScore,
        riskLevel: severity === 'critical' ? 'Critical attention' : severity === 'high' ? 'High attention' : 'Elevated',
        category: ruleResult.primaryCategory || (baseEvent.category === 'auth' ? 'login_anomaly' : 'bulk_document'),
        subcategory: ruleResult.primarySubcategory || eventType,
        severity,
        alertSource: sourceLabel,
        ruleTriggers: ruleResult.triggers,
        mlInference: mlResult,
        relatedEventIds: [storedEvent.id],
        affectedResourceIds: document?.id ? [document.id] : [],
        modelVersion: MODEL_VERSION,
        shapFeatures: mlResult.shapDrivers || [],
      });

      if (alertRes.ok) createdAlert = alertRes.alert;
    }

    return {
      ok: true,
      queued: false,
      event: storedEvent,
      features: extracted.features,
      coverage: extracted.coverage,
      missingFeatures: extracted.missingFeatures,
      ruleResult,
      mlResult,
      alert: createdAlert,
    };
  } catch (err) {
    console.warn('[Security Event Collector] Non-fatal telemetry error:', err.message);
    return { ok: false, error: err.message };
  }
}

/**
 * Layer B — Durable Background Worker
 * Processes pending events (`detection_status = 'pending'`) in bounded batches,
 * computes 49 features + canonical `score_event_final` Shadow ML output WITHOUT
 * delaying user logins or downloads, and creates Shadow/Alert records when needed.
 */
export async function processPendingDetectionBatch({
  repo = defaultSecurityRepo,
  coreRepo = supabaseRepo,
  limit = 25,
} = {}) {
  const pendingRes = await repo.listPendingDetectionEvents(limit);
  if (!pendingRes.ok || !pendingRes.events?.length) {
    return { ok: true, processedCount: 0, alertsCreated: 0 };
  }

  const [settingsRes, docsRes, existingAlertsRes] = await Promise.all([
    repo.getDetectionSettings(),
    coreRepo.isReady() ? coreRepo.listDocuments() : Promise.resolve({ ok: true, documents: [] }),
    repo.listOverviewAlerts({ limit: 80 }),
  ]);

  const settings = settingsRes.settings;
  const documents = docsRes.ok ? docsRes.documents : [];
  const existingEventIds = new Set(
    (existingAlertsRes.alerts || []).flatMap((a) => a.relatedEventIds || [])
  );

  let processedCount = 0;
  let alertsCreated = 0;

  // Group history queries by actorId cleanly to prevent N+1 scans
  const historyByActor = new Map();

  for (const ev of pendingRes.events) {
    try {
      let userEvents = [];
      if (ev.actorId) {
        if (!historyByActor.has(ev.actorId)) {
          const hist = await repo.listSecurityEvents({ actorId: ev.actorId, limit: 100 });
          historyByActor.set(ev.actorId, hist.ok ? hist.events : []);
        }
        userEvents = historyByActor.get(ev.actorId);
      }

      const extracted = extractRealSecurityFeatures({
        currentEvent: ev,
        actor: {
          id: ev.actorId,
          email: ev.actorEmail,
          name: ev.actorName,
          role: ev.actorRole,
          department: ev.department,
        },
        userEvents,
        documents,
      });

      const ruleResult = evaluateDeterministicRules({
        event: ev,
        features: extracted.features,
        coverage: extracted.coverage,
        settings,
        metadata: extracted.metadata,
      });

      // Avoid computing heavy SHAP arrays on background batch; calculated on demand when opening alert
      const mlResult = runShadowMlInference({
        rawFeatures: extracted.features,
        coverage: extracted.coverage,
        missingFeatures: extracted.missingFeatures,
        settings,
        includeShap: false,
      });

      await repo.markEventDetectionProcessed(ev.id, {
        status: 'processed',
        featureVector: extracted.features,
        featureCoverage: extracted.coverage,
        mlOutput: mlResult,
      });
      processedCount += 1;

      const mode = settings.deploymentMode || 'shadow';
      const medThreshold = Number(settings.mediumRiskThreshold ?? 40);
      const highThreshold = Number(settings.highRiskThreshold ?? 70);
      const alreadyHasAlert = existingEventIds.has(ev.id);

      const monitoringAllowed =
        settings.monitoringEnabled !== false &&
        (ev.category === 'auth'
          ? settings.loginMonitoringEnabled !== false
          : ev.category === 'document' || ev.category === 'permission'
            ? settings.fileMonitoringEnabled !== false
            : true);

      const shouldAlert =
        !alreadyHasAlert &&
        monitoringAllowed &&
        ((ruleResult.triggered && ruleResult.ruleScore >= medThreshold) ||
          (mode === 'alert' &&
            mlResult.status === 'ok' &&
            (mlResult.anomalyIndicator >= highThreshold || mlResult.noveltyFlag)));

      if (shouldAlert) {
        const effectiveScore = ruleResult.triggered
          ? ruleResult.ruleScore
          : Number(mlResult.anomalyIndicator || 50);
        const severity =
          effectiveScore >= Number(settings.criticalRiskThreshold ?? 85)
            ? 'critical'
            : effectiveScore >= highThreshold
              ? 'high'
              : 'medium';

        const created = await repo.createSecurityAlert({
          documentId: ev.documentId,
          documentTitle: ev.documentTitle,
          userId: ev.actorId || ev.targetUserId,
          userName: ev.actorName || ev.actorEmail || 'Account',
          department: ev.department || 'General',
          ipAddress: ev.ipAddress || null,
          geoLocation: ev.geoLocation || null,
          requestId: ev.requestId || null,
          title: buildAlertTitle({
            eventType: ev.eventType,
            ruleResult,
            actor: { email: ev.actorEmail },
            doc: { title: ev.documentTitle },
          }),
          summary:
            ruleResult.triggers.length > 0
              ? ruleResult.triggers.map((t) => t.explanation).join(' ')
              : 'Unusual behaviour pattern highlighted for review.',
          technicalSummary: `Layer-B Batch | Rules: ${ruleResult.triggers.map((t) => t.ruleId).join(', ') || 'None'} | Shadow ML: ${mlResult.anomalyIndicator ?? 'N/A'}`,
          riskScore: effectiveScore,
          riskLevel: severity === 'critical' ? 'Critical attention' : severity === 'high' ? 'High attention' : 'Elevated',
          category: ruleResult.primaryCategory || (ev.category === 'auth' ? 'login_anomaly' : 'bulk_document'),
          subcategory: ruleResult.primarySubcategory || ev.eventType,
          severity,
          alertSource: ruleResult.triggered ? 'rule_engine' : 'shadow_ml',
          ruleTriggers: ruleResult.triggers,
          mlInference: mlResult,
          relatedEventIds: [ev.id],
          affectedResourceIds: ev.documentId ? [ev.documentId] : [],
          modelVersion: MODEL_VERSION,
          shapFeatures: [],
        });
        if (created.ok) {
          alertsCreated += 1;
          existingEventIds.add(ev.id);
        }
      }
    } catch (err) {
      await repo.markEventDetectionProcessed(ev.id, { status: 'failed' });
    }
  }

  return { ok: true, processedCount, alertsCreated };
}
