/**
 * LAYER 2 — SECURITY INTELLIGENCE CENTRE API ROUTES
 * Provides Executive Overview, Login Anomalies, Insider Threats,
 * 4-Part Alert Investigation Detail, Append-Only Investigation Workflow,
 * User Security Profiles, Response Actions, and Admin Detection Settings.
 * Enforces strict Admin vs HOD vs Faculty RBAC and IP privacy controls.
 */

import express from 'express';
import {
  resolveVerifiedUserFromRequest,
  isFullAdmin,
  isAdminOrHod,
  canManageDepartmentScope,
  canMutateTargetAccount,
  recordUserSessionInvalidation,
  getTrustedClientContext,
  formatIpForUi,
} from '../lib/sessionAuth.js';
import { supabaseRepo } from '../lib/supabaseRepo.js';
import { securityRepo } from '../lib/supabaseSecurityRepo.js';
import { securityResponseCache } from '../lib/responseCache.js';
import { revokeFirebaseUserSessions } from '../lib/firebaseAdmin.js';
import { recordSecurityEvent, processPendingDetectionBatch } from '../security/eventCollector.js';
import { runShadowMlInference, inspectModelArtifacts } from '../security/modelService.js';
import {
  ALL_FEATURES,
  ACTIVE_FEATURES,
  HISTORY_LEAKAGE_FEATURES,
  FEATURE_LABELS,
  MODEL_VERSION,
} from '../security/notebookSpec.js';
import {
  translateAlertStatus,
  translateInvestigationStatusLabel,
  translateLoginEventPlain,
  translateFileEventPlain,
  translateAnyEventPlain,
  translateRawEventDescription,
} from '../security/plainPresenter.js';

function getStaticFeatureStatus(featureName) {
  if (HISTORY_LEAKAGE_FEATURES.includes(featureName)) return 'excluded_leakage';
  if (['asn_changed', 'geo_distance_km_from_last', 'impossible_travel_velocity_kmh', 'is_vpn_proxy_tor', 'is_campus_network'].includes(featureName)) {
    return 'missing';
  }
  if (['hours_since_last_login', 'docs_opened_zscore_user', 'docs_opened_zscore_dept', 'download_bytes_zscore_user'].includes(featureName)) {
    return 'partial';
  }
  return 'available';
}

export function createSecurityIntelligenceRouter({
  database,
  revokedTokens,
  repo = securityRepo,
  coreRepo = supabaseRepo,
  resolveUserOverride = null,
}) {
  const router = express.Router();

  async function resolveUser(req) {
    if (typeof resolveUserOverride === 'function') {
      return resolveUserOverride(req);
    }
    return resolveVerifiedUserFromRequest(req, {
      supabaseRepo: coreRepo,
      database,
      revokedTokens,
    });
  }

  async function requireAdminOrHod(req, res) {
    const user = await resolveUser(req);
    if (!user) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return null;
    }
    if (!isAdminOrHod(user)) {
      await recordSecurityEvent({
        req,
        repo,
        eventType: 'access_denied',
        outcome: 'denied',
        actor: user,
        metadata: {
          tamperAttempt: true,
          route: req.originalUrl || req.path,
          reason: 'Faculty member attempted to access Security Intelligence endpoint.',
        },
      });
      res.status(403).json({
        success: false,
        message: 'Security Intelligence Centre requires Administrator or HOD access.',
      });
      return null;
    }
    return user;
  }

  function formatAuthorizedIp(ipAddress) {
    return formatIpForUi(ipAddress);
  }

  function sanitizeEventForViewer(ev, viewer) {
    if (!ev) return null;
    if (!canManageDepartmentScope(viewer, ev.department)) return null;
    const isAdmin = isFullAdmin(viewer);
    const meta = { ...(ev.eventMetadata || {}) };
    if (!isAdmin && meta.rawIp) delete meta.rawIp;
    const ipDisplay = formatAuthorizedIp(ev.ipAddress);
    return {
      ...ev,
      createdAt: ev.occurredAt || ev.createdAt,
      ipAddress: ipDisplay,
      geoLocation: ev.geoLocation || meta.geoLocation || null,
      ipMasked: false,
      eventMetadata: meta,
    };
  }

  function sanitizeAlertForViewer(alert, viewer, linkedEvent = null) {
    if (!alert) return null;
    const isAdmin = isFullAdmin(viewer);
    const ml = alert.mlInference || {};
    const triggers = Array.isArray(alert.ruleTriggers) ? alert.ruleTriggers : [];
    const rawIp = linkedEvent?.ipAddress || alert.ipAddress || ml.ipAddress || '';
    const ipAddr = formatAuthorizedIp(rawIp);
    const geoLocation = linkedEvent?.geoLocation || alert.geoLocation || ml.geoLocation || null;

    return {
      ...alert,
      targetUserId: alert.userId || null,
      ipAddress: ipAddr,
      geoLocation,
      ipMasked: false,
      evidence: {
        ipAddress: ipAddr,
        geoLocation,
        ipSubnet: isAdmin ? (linkedEvent?.ipSubnet || ml.ipSubnet || '') : '',
        deviceHash: isAdmin ? (linkedEvent?.deviceHash || '') : '',
        userAgent: linkedEvent?.userAgent || '',
        triggers,
      },
    };
  }

  function formatInvestigation(inv) {
    if (!inv) return null;
    return {
      ...inv,
      plainStatus: translateInvestigationStatusLabel(inv.status),
      targetUserId: inv.subjectUserId || null,
      targetUserEmail: inv.subjectUserEmail || '',
      targetUserName: inv.subjectUserName || '',
      assignedTo: inv.assignedToEmail || '',
      openedBy: inv.createdByEmail || '',
      escalated: Boolean(inv.escalatedToAdmin || inv.status === 'escalated'),
    };
  }

  function matchesDateRange(isoDate, dateFrom, dateTo, days) {
    const ts = new Date(isoDate || 0).getTime();
    if (!ts || Number.isNaN(ts)) return true;
    if (dateFrom) {
      const f = new Date(dateFrom).getTime();
      if (!Number.isNaN(f) && ts < f) return false;
    } else if (days && Number(days) > 0) {
      const cutoff = Date.now() - Number(days) * 24 * 60 * 60 * 1000;
      if (ts < cutoff) return false;
    }
    if (dateTo) {
      const t = new Date(dateTo);
      if (!Number.isNaN(t.getTime())) {
        t.setHours(23, 59, 59, 999);
        if (ts > t.getTime()) return false;
      }
    }
    return true;
  }

  function classifyAlertBucket(alert) {
    const cat = String(alert.category || '').toLowerCase();
    const sub = String(alert.subcategory || '').toLowerCase();
    if (cat === 'login_anomaly' || sub.startsWith('login_') || sub.includes('travel') || sub.includes('failed_login')) {
      return 'login_anomaly';
    }
    if (sub === 'bulk_document' || cat.includes('bulk')) return 'bulk_document';
    if (sub === 'sensitive_document' || cat.includes('sensitive')) return 'sensitive_document';
    if (sub === 'department_boundary' || cat.includes('boundary')) return 'department_boundary';
    if (sub === 'permission_misuse' || cat.includes('permission') || cat.includes('privilege')) {
      return 'permission_misuse';
    }
    if (sub === 'destructive_activity' || cat.includes('destructive')) return 'destructive_activity';
    return 'bulk_document';
  }

  // ── 1. SECURITY OVERVIEW (FAST AGGREGATES + LATEST EVENTS) ─────────────────
  router.get('/overview', async (req, res) => {
    const viewer = await requireAdminOrHod(req, res);
    if (!viewer) return;

    const { dateFrom, dateTo, days = '14', department, status } = req.query;
    const scopedDeptFilter = isFullAdmin(viewer)
      ? department && department !== 'All'
        ? department
        : null
      : viewer.department || 'Unassigned';

    const cacheKey = `overview:${days}:${scopedDeptFilter || 'all'}:${status || 'all'}:${dateFrom || ''}:${dateTo || ''}`;
    const cached = securityResponseCache.get(viewer, cacheKey);
    if (cached) return res.json(cached);

    // Non-blocking background flush of durable pending queue (bounded to 10 items)
    processPendingDetectionBatch({ repo, coreRepo, limit: 10 }).catch(() => {});

    const [alertsRes, eventsPageRes, deptsRes, settingsRes] = await Promise.all([
      repo.listOverviewAlerts({ department: scopedDeptFilter, limit: 60 }),
      repo.listPagedSecurityEvents({ department: scopedDeptFilter, page: 1, limit: 20 }),
      coreRepo.listDepartments(),
      repo.getDetectionSettings(),
    ]);

    const rawAlerts = alertsRes.alerts || [];
    const rawEvents = eventsPageRes.events || [];
    const settings = settingsRes.settings;
    const eventById = new Map(rawEvents.map((e) => [e.id, e]));

    const scopedAlerts = rawAlerts.filter((a) => {
      if (!canManageDepartmentScope(viewer, a.department)) return false;
      if (status && status !== 'All') {
        const { plainStatus } = translateAlertStatus(a);
        if (plainStatus !== status && (a.status || '').toLowerCase() !== status.toLowerCase()) return false;
      }
      return matchesDateRange(a.createdAt, dateFrom, dateTo, days);
    });

    const needsAttentionCount = scopedAlerts.filter((a) => {
      const { plainStatus } = translateAlertStatus(a);
      return plainStatus === 'Needs Review' || plainStatus === 'Under Review';
    }).length;
    const reviewedCount = scopedAlerts.filter((a) => {
      const { plainStatus } = translateAlertStatus(a);
      return plainStatus === 'Resolved' || plainStatus === 'Marked as Normal';
    }).length;

    const mapOverviewEvent = (a) => {
      const linkedEv = eventById.get(a.relatedEventIds?.[0]);
      const sanitized = sanitizeAlertForViewer(a, viewer, linkedEv);
      const plain = translateAnyEventPlain(a, linkedEv);
      return {
        id: a.id,
        title: plain.plainTitle,
        userName: a.userName || linkedEv?.actorName || 'Staff Member',
        userUuid: a.userId || linkedEv?.actorId || '—',
        department: a.department || 'General',
        occurredAt: a.createdAt,
        explanation: plain.plainExplanation,
        whatHappened: plain.plainExplanation,
        ipAddress: sanitized.ipAddress,
        geoLocation: sanitized.geoLocation,
        status: plain.plainStatus,
        statusTone: plain.plainTone,
        isLogin: plain.isLogin,
        documentId: a.documentId || null,
        documentTitle: a.documentTitle || '',
      };
    };

    const mappedEvents = scopedAlerts.map(mapOverviewEvent);
    const recentSignIns = mappedEvents.filter((e) => e.isLogin).slice(0, 10);
    const recentFileActivity = mappedEvents.filter((e) => !e.isLogin).slice(0, 10);

    const deptNames = Array.from(
      new Set([
        ...(deptsRes.ok ? deptsRes.departments.map((d) => d.name) : []),
        ...scopedAlerts.map((a) => a.department).filter(Boolean),
      ])
    ).filter((deptName) => canManageDepartmentScope(viewer, deptName));

    const payload = {
      success: true,
      migrationRequired: Boolean(alertsRes.migrationRequired || eventsPageRes.migrationRequired),
      viewerScope: isFullAdmin(viewer) ? 'institution' : viewer.department,
      summary: {
        needsAttentionCount,
        reviewedCount,
      },
      recentSignIns,
      recentFileActivity,
      recentEvents: mappedEvents.slice(0, 15),
      collectionHealth: {
        totalEventsCaptured: eventsPageRes.total ?? rawEvents.length,
        lastEventAt: rawEvents[0]?.occurredAt || null,
        monitoringEnabled: settings.monitoringEnabled !== false,
      },
      departments: deptNames,
    };

    securityResponseCache.set(viewer, cacheKey, payload, 15000);
    return res.json(payload);
  });

  // ── 2. SIGN-IN ACTIVITY (PAGINATED LIGHTWEIGHT QUERIES) ────────────────────
  router.get('/login-anomalies', async (req, res) => {
    const viewer = await requireAdminOrHod(req, res);
    if (!viewer) return;

    const { department, status, page = '1', limit = '20', search = '' } = req.query;
    const scopedDeptFilter = isFullAdmin(viewer)
      ? department && department !== 'All'
        ? department
        : null
      : viewer.department || 'Unassigned';

    const cacheKey = `signin:${scopedDeptFilter || 'all'}:${status || 'all'}:${page}:${limit}:${search}`;
    const cached = securityResponseCache.get(viewer, cacheKey);
    if (cached) return res.json(cached);

    const [alertsRes, eventsPageRes] = await Promise.all([
      repo.listOverviewAlerts({ department: scopedDeptFilter, limit: 80 }),
      repo.listPagedSecurityEvents({
        department: scopedDeptFilter,
        category: 'auth',
        page: Number(page) || 1,
        limit: Math.min(30, Number(limit) || 20),
      }),
    ]);

    const authEvents = eventsPageRes.events || [];
    const eventById = new Map(authEvents.map((e) => [e.id, e]));
    const q = search.trim().toLowerCase();

    const anomalies = (alertsRes.alerts || [])
      .filter((a) => {
        if (!canManageDepartmentScope(viewer, a.department)) return false;
        if (classifyAlertBucket(a) !== 'login_anomaly') return false;
        const { plainStatus } = translateAlertStatus(a);
        if (status && status !== 'All' && plainStatus !== status) return false;
        if (q) {
          const linkedEv = eventById.get(a.relatedEventIds?.[0]);
          const hay = `${a.title || ''} ${a.userName || ''} ${linkedEv?.actorEmail || ''} ${a.userId || ''} ${a.ipAddress || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .map((a) => {
        const linkedEvId = a.relatedEventIds?.[0];
        const linkedEv = linkedEvId ? eventById.get(linkedEvId) : null;
        const userEmail = linkedEv?.actorEmail || '';
        const alertTimeMs = new Date(a.createdAt).getTime();

        const userLogins = authEvents
          .filter(
            (e) =>
              e.eventType === 'login_success' &&
              ((a.userId && e.actorId === a.userId) ||
                (userEmail && e.actorEmail.toLowerCase() === userEmail.toLowerCase())) &&
              e.id !== linkedEvId &&
              new Date(e.occurredAt).getTime() < alertTimeMs
          )
          .sort((x, y) => new Date(y.occurredAt) - new Date(x.occurredAt));

        const prevLogin = userLogins[0] ? sanitizeEventForViewer(userLogins[0], viewer) : null;
        const sanitized = sanitizeAlertForViewer(a, viewer, linkedEv);
        const plain = translateLoginEventPlain(a, linkedEv);
        const { plainStatus, plainTone } = translateAlertStatus(a);

        return {
          ...sanitized,
          userEmail,
          targetUserUuid: a.userId || linkedEv?.actorId || 'Unresolved UUID',
          userRole: linkedEv?.actorRole || 'faculty',
          ipEvidence: sanitized.ipAddress,
          geoLocation: sanitized.geoLocation,
          deviceInfo: linkedEv?.userAgent || 'Browser session',
          plainTitle: plain.plainTitle,
          whatHappened: plain.plainExplanation,
          plainStatus,
          plainTone,
          recommendedNextStep: plain.recommendedNextStep,
          previousRelevantLogin: prevLogin
            ? {
                createdAt: prevLogin.occurredAt,
                ipAddress: prevLogin.ipAddress,
                geoLocation: prevLogin.geoLocation,
                userAgent: prevLogin.userAgent,
              }
            : null,
        };
      });

    const signInEvents = authEvents
      .map((e) => sanitizeEventForViewer(e, viewer))
      .filter((e) => {
        if (!e) return false;
        if (!q) return true;
        return `${e.actorName} ${e.actorEmail} ${e.actorId} ${e.department} ${e.ipAddress} ${e.eventType}`
          .toLowerCase()
          .includes(q);
      })
      .map((e) => ({
        id: e.id,
        userName: e.actorName || e.actorEmail || 'Unverified Attempt',
        userUuid: e.actorId || e.targetUserId || 'Unverified session',
        userEmail: e.actorEmail || '',
        department: e.department || 'General',
        whatHappened: translateRawEventDescription(e),
        outcome: e.outcome,
        occurredAt: e.occurredAt,
        ipAddress: e.ipAddress,
        geoLocation: e.geoLocation,
        deviceInfo: e.userAgent || 'Browser client',
        status: e.outcome === 'failed' ? 'Needs Review' : 'Marked as Normal',
      }));

    const payload = {
      success: true,
      migrationRequired: Boolean(alertsRes.migrationRequired || eventsPageRes.migrationRequired),
      anomalies,
      signInEvents,
      pagination: {
        page: eventsPageRes.page || 1,
        limit: eventsPageRes.limit || 20,
        total: eventsPageRes.total || signInEvents.length,
      },
      total: anomalies.length,
    };

    securityResponseCache.set(viewer, cacheKey, payload, 15000);
    return res.json(payload);
  });

  // ── 3. FILE ACTIVITY (PAGINATED LIGHTWEIGHT QUERIES) ───────────────────────
  router.get('/insider-threats', async (req, res) => {
    const viewer = await requireAdminOrHod(req, res);
    if (!viewer) return;

    const { category, department, status, page = '1', limit = '20', search = '' } = req.query;
    const scopedDeptFilter = isFullAdmin(viewer)
      ? department && department !== 'All'
        ? department
        : null
      : viewer.department || 'Unassigned';

    const cacheKey = `fileact:${category || 'all'}:${scopedDeptFilter || 'all'}:${status || 'all'}:${page}:${limit}:${search}`;
    const cached = securityResponseCache.get(viewer, cacheKey);
    if (cached) return res.json(cached);

    const [alertsRes, eventsPageRes] = await Promise.all([
      repo.listOverviewAlerts({ department: scopedDeptFilter, limit: 80 }),
      repo.listPagedSecurityEvents({
        department: scopedDeptFilter,
        category: 'document',
        page: Number(page) || 1,
        limit: Math.min(30, Number(limit) || 20),
      }),
    ]);

    const docEvents = eventsPageRes.events || [];
    const eventById = new Map(docEvents.map((e) => [e.id, e]));
    const q = search.trim().toLowerCase();

    const categories = {
      bulk_document: [],
      sensitive_document: [],
      department_boundary: [],
      permission_misuse: [],
      destructive_activity: [],
    };

    const alerts = (alertsRes.alerts || [])
      .filter((a) => {
        if (!canManageDepartmentScope(viewer, a.department)) return false;
        const bucket = classifyAlertBucket(a);
        if (bucket === 'login_anomaly') return false;
        if (category && category !== 'All' && bucket !== category) return false;
        const { plainStatus } = translateAlertStatus(a);
        if (status && status !== 'All' && plainStatus !== status) return false;
        if (q) {
          const hit =
            (a.title || '').toLowerCase().includes(q) ||
            (a.userName || '').toLowerCase().includes(q) ||
            (a.documentTitle || '').toLowerCase().includes(q) ||
            (a.summary || '').toLowerCase().includes(q);
          if (!hit) return false;
        }
        return true;
      })
      .map((a) => {
        const linkedEv = eventById.get(a.relatedEventIds?.[0]);
        const sanitized = sanitizeAlertForViewer(a, viewer, linkedEv);
        const bucket = classifyAlertBucket(a);
        const filePlain = translateFileEventPlain(a, linkedEv);
        const { plainStatus, plainTone } = translateAlertStatus(a);
        if (categories[bucket]) categories[bucket].push(sanitized);
        return {
          ...sanitized,
          userUuid: a.userId || linkedEv?.actorId || '—',
          insiderCategory: bucket,
          fileCategoryKey: filePlain.fileCategoryKey,
          fileCategoryLabel: filePlain.fileCategoryLabel,
          plainTitle: filePlain.plainTitle,
          whatHappened: filePlain.plainExplanation,
          accessOutcome: filePlain.accessOutcome,
          recommendedNextStep: filePlain.recommendedNextStep,
          plainStatus,
          plainTone,
        };
      });

    const fileEvents = docEvents
      .map((e) => sanitizeEventForViewer(e, viewer))
      .filter((e) => {
        if (!e) return false;
        if (!q) return true;
        return `${e.actorName} ${e.documentTitle} ${e.department} ${e.ipAddress} ${e.eventType}`
          .toLowerCase()
          .includes(q);
      })
      .map((e) => ({
        id: e.id,
        userName: e.actorName || e.actorEmail || 'Staff Member',
        userUuid: e.actorId || '—',
        department: e.department || 'General',
        affectedFile: e.documentTitle || 'Document',
        documentId: e.documentId || null,
        whatHappened: translateRawEventDescription(e),
        accessOutcome: e.outcome === 'denied' ? 'Denied' : 'Allowed',
        occurredAt: e.occurredAt,
        ipAddress: e.ipAddress,
        geoLocation: e.geoLocation,
        status: e.outcome === 'denied' ? 'Needs Review' : 'Marked as Normal',
      }));

    const payload = {
      success: true,
      migrationRequired: Boolean(alertsRes.migrationRequired || eventsPageRes.migrationRequired),
      categories,
      counts: {
        bulk_document: categories.bulk_document.length,
        sensitive_document: categories.sensitive_document.length,
        department_boundary: categories.department_boundary.length,
        permission_misuse: categories.permission_misuse.length,
        destructive_activity: categories.destructive_activity.length,
        total: alerts.length,
      },
      alerts,
      fileEvents,
      pagination: {
        page: eventsPageRes.page || 1,
        limit: eventsPageRes.limit || 20,
        total: eventsPageRes.total || fileEvents.length,
      },
    };

    securityResponseCache.set(viewer, cacheKey, payload, 15000);
    return res.json(payload);
  });

  // ── 4. ALERT INVESTIGATION DETAIL (4-PART STRUCTURE) ───────────────────────
  router.get('/alerts/:id', async (req, res) => {
    const viewer = await requireAdminOrHod(req, res);
    if (!viewer) return;

    const alertRes = await repo.getAlertById(req.params.id);
    if (!alertRes.ok || !alertRes.alert) {
      return res.status(404).json({ success: false, message: 'Security alert not found.' });
    }
    const alert = alertRes.alert;
    if (!canManageDepartmentScope(viewer, alert.department)) {
      await recordSecurityEvent({
        req,
        repo,
        eventType: 'access_denied',
        outcome: 'denied',
        actor: viewer,
        metadata: { tamperAttempt: true, route: `/security/alerts/${req.params.id}`, targetDepartment: alert.department },
      });
      return res.status(403).json({
        success: false,
        message: 'Cannot view security alert outside your assigned department.',
      });
    }

    const [profileRes, eventsRes, invRes, settingsRes, auditRes] = await Promise.all([
      alert.userId ? coreRepo.getProfileById(alert.userId) : Promise.resolve({ ok: false, profile: null }),
      repo.listSecurityEvents({ actorId: alert.userId || undefined, limit: 120 }),
      repo.listInvestigations({ limit: 100 }),
      repo.getDetectionSettings(),
      coreRepo.listAuditLogs({ limit: 100 }),
    ]);

    const userProf = profileRes.ok && profileRes.profile ? profileRes.profile : null;
    const settings = settingsRes.settings;

    const triggerEventId = alert.relatedEventIds?.[0] || null;
    const triggerEvent =
      (eventsRes.events || []).find((e) => e.id === triggerEventId) ||
      (eventsRes.events || []).find((e) => e.documentId && e.documentId === alert.documentId) ||
      null;

    const alertTime = new Date(alert.createdAt).getTime();
    const timelineEvents = (eventsRes.events || [])
      .filter((e) => {
        const diffHours = Math.abs(alertTime - new Date(e.occurredAt).getTime()) / 3600000;
        return diffHours <= 48;
      })
      .map((e) => ({
        id: e.id,
        timestamp: e.occurredAt,
        source: 'security_events',
        eventType: e.eventType,
        outcome: e.outcome,
        documentTitle: e.documentTitle || '',
        networkLabel: formatAuthorizedIp(e.ipAddress),
        deviceHash: e.deviceHash || '',
        bytesTransferred: e.bytesTransferred || 0,
        metadata: e.eventMetadata || {},
      }));

    const auditItems = (auditRes.ok ? auditRes.logs : [])
      .filter((l) => {
        const matchActor =
          (alert.userId && l.actorId === alert.userId) ||
          (userProf?.email && (l.actorEmail || '').toLowerCase() === userProf.email.toLowerCase());
        if (!matchActor) return false;
        const diffHours = Math.abs(alertTime - new Date(l.timestamp).getTime()) / 3600000;
        return diffHours <= 48;
      })
      .slice(0, 20)
      .map((l) => ({
        id: `audit_${l.id}`,
        timestamp: l.timestamp,
        source: 'audit_logs',
        eventType: l.action,
        outcome: l.outcome || 'Recorded',
        documentTitle: l.item || '',
        networkLabel: formatAuthorizedIp(l.ipAddress),
        deviceHash: '',
        bytesTransferred: 0,
        metadata: l.details || {},
      }));

    const timeline = [...timelineEvents, ...auditItems].sort(
      (a, b) => new Date(a.timestamp) - new Date(b.timestamp)
    );

    const linkedInv = (invRes.investigations || []).find(
      (inv) =>
        inv.id === alert.investigationId ||
        (Array.isArray(inv.linkedAlertIds) && inv.linkedAlertIds.includes(alert.id))
    );

    const featureVector = triggerEvent?.featureVector || {};
    const featureCoverage = triggerEvent?.featureCoverage || {};

    const contributingFeatures = Object.entries(featureVector)
      .filter(([, val]) => val !== null && val !== undefined && Number(val) > 0)
      .slice(0, 12)
      .map(([key, value]) => ({
        feature: key,
        label: FEATURE_LABELS[key] || key,
        value,
        coverage: featureCoverage[key] || getStaticFeatureStatus(key),
      }));

    let mlInf = alert.mlInference || {};
    const viewerIsFullAdmin = isFullAdmin(viewer);

    // Lazily compute SHAP explanations strictly on demand when an Admin inspects this alert
    if (
      viewerIsFullAdmin &&
      triggerEvent &&
      Object.keys(featureVector).length > 0 &&
      (!Array.isArray(mlInf.shapDrivers) || mlInf.shapDrivers.length === 0)
    ) {
      mlInf = runShadowMlInference({
        rawFeatures: featureVector,
        coverage: featureCoverage,
        missingFeatures: [],
        settings,
        includeShap: true,
      });
    }

    const sanitizedAlert = sanitizeAlertForViewer(alert, viewer, triggerEvent);
    const plainMeta = translateAnyEventPlain(alert, triggerEvent);

    const technicalDetails = {
      rulesTriggered: (alert.ruleTriggers || []).map((r) => ({
        code: r.ruleId || r.code || 'RULE',
        explanation: r.explanation || r.description || alert.summary,
        points: r.points ?? r.weight ?? 0,
      })),
      contributingFeatures,
      mlAnalysis: {
        modelVersion: alert.modelVersion || mlInf.modelVersion || settings.modelVersion || MODEL_VERSION,
        canonicalPipeline: mlInf.canonicalPipeline || 'score_event_final',
        deploymentMode: mlInf.deploymentMode || settings.deploymentMode,
        validationStatus: mlInf.validationStatus || 'unvalidated_synthetic_baseline',
        shadowModeOnly: settings.deploymentMode !== 'alert',
        artifactsPresent: inspectModelArtifacts().allArtifactsPresent,
        prediction: mlInf.status === 'disabled' ? 'disabled' : mlInf.riskLevel || mlInf.mlPrediction || 'normal',
        anomalyScore: mlInf.anomalyIndicator ?? null,
        aeNoveltyScore: mlInf.noveltyScore ?? null,
        aeThreshold: settings.noveltyThreshold,
        topDrivers: [
          ...(mlInf.shapDrivers || []).map((d) => ({
            feature: d.label,
            label: d.label,
            value: `${d.direction === 'down' ? '-' : '+'}${d.weight}%`,
            contribution: `${d.weight}%`,
            source: 'shap',
          })),
          ...(mlInf.noveltyDrivers || []).map((d) => ({
            feature: d.label,
            label: d.label,
            value: `+${d.weight}%`,
            contribution: `${d.weight}%`,
            source: 'ae_novelty',
          })),
        ],
        missingFeatures: mlInf.missingFeatures || [],
        excludedLeakageFeatures: HISTORY_LEAKAGE_FEATURES,
        scoreDisclaimer:
          mlInf.note ||
          'Risk and ML anomaly scores are investigative ranking signals from a synthetic notebook baseline, not calibrated probabilities or proof of guilt.',
      },
    };

    const authorizedIp = sanitizedAlert.ipAddress;
    const geoLoc = sanitizedAlert.geoLocation;

    return res.json({
      success: true,
      detail: {
        viewerIsFullAdmin,
        simpleSummary: {
          title: plainMeta.plainTitle,
          whatHappened: plainMeta.plainExplanation,
          whyFlaggedPlain: `${plainMeta.plainExplanation} ${plainMeta.uncertainNote}`,
          recommendedNextStep: plainMeta.recommendedNextStep,
          plainStatus: plainMeta.plainStatus,
          plainTone: plainMeta.plainTone,
          affectedFile: alert.documentTitle || null,
          affectedFileId: alert.documentId || null,
          accessOutcome: plainMeta.accessOutcome || null,
          occurredAt: alert.createdAt,
          deviceInfo: triggerEvent?.userAgent || null,
          ipAddress: authorizedIp,
          geoLocation: geoLoc,
          ipPrivacyNote: 'An IP address is technical network evidence and is not standalone proof of physical identity or location.',
        },
        userInfo: {
          id: userProf?.id || alert.userId || null,
          name: userProf?.name || alert.userName || triggerEvent?.actorName || 'Unknown User',
          email: userProf?.email || triggerEvent?.actorEmail || '—',
          role: userProf?.role || triggerEvent?.actorRole || 'faculty',
          department: userProf?.department || alert.department || 'Unassigned',
          status: userProf?.status || 'active',
        },
        alertSummary: sanitizedAlert,
        evidenceTimeline: timeline,
        whyFlagged: viewerIsFullAdmin
          ? technicalDetails
          : {
              rulesTriggered: [],
              contributingFeatures: [],
              mlAnalysis: {
                shadowModeOnly: true,
                scoreDisclaimer: plainMeta.uncertainNote,
              },
            },
        advancedDetails: viewerIsFullAdmin ? technicalDetails : null,
        investigation: linkedInv ? formatInvestigation(linkedInv) : null,
      },
    });
  });

  router.post('/alerts/:id/status', async (req, res) => {
    const viewer = await requireAdminOrHod(req, res);
    if (!viewer) return;

    const alertRes = await repo.getAlertById(req.params.id);
    if (!alertRes.ok || !alertRes.alert) {
      return res.status(404).json({ success: false, message: 'Security alert not found.' });
    }
    if (!canManageDepartmentScope(viewer, alertRes.alert.department)) {
      return res.status(403).json({ success: false, message: 'Alert belongs to another department.' });
    }

    const { status, reason = '' } = req.body;
    const allowed = ['open', 'investigating', 'resolved', 'false_positive', 'acknowledged', 'dismissed'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid alert status.' });
    }
    if ((status === 'resolved' || status === 'false_positive' || status === 'dismissed') && reason.trim().length < 4) {
      return res.status(400).json({
        success: false,
        message: 'A brief reason is required when resolving or marking an alert as false positive.',
      });
    }

    const dbStatus = status === 'false_positive' ? 'dismissed' : status === 'investigating' ? 'open' : status;
    const invStatus =
      status === 'false_positive'
        ? 'false_positive'
        : status === 'resolved'
          ? 'resolved'
          : status === 'investigating'
            ? 'investigating'
            : undefined;

    const updated = await repo.updateAlertInvestigationState(req.params.id, {
      status: dbStatus,
      investigationStatus: invStatus,
    });
    if (!updated.ok) return res.status(502).json({ success: false, message: updated.error || 'Update failed.' });
    securityResponseCache.invalidateAll();

    const clientCtx = getTrustedClientContext(req);
    await coreRepo.addAuditLog({
      actorId: viewer.id,
      actorName: viewer.name,
      actorEmail: viewer.email,
      actorRole: viewer.role,
      action: `Security alert marked ${status}`,
      item: alertRes.alert.title,
      resource: alertRes.alert.department,
      ipAddress: clientCtx.ipAddress,
      outcome: 'Recorded',
      details: { alertId: req.params.id, status, reason },
    });

    return res.json({ success: true, alert: sanitizeAlertForViewer(updated.alert, viewer) });
  });

  // ── 5. INVESTIGATIONS & APPEND-ONLY HISTORY ────────────────────────────────
  router.get('/investigations', async (req, res) => {
    const viewer = await requireAdminOrHod(req, res);
    if (!viewer) return;

    const { department, status, severity } = req.query;
    const listRes = await repo.listInvestigations({ limit: 300 });
    const investigations = (listRes.investigations || [])
      .filter((inv) => {
        if (!canManageDepartmentScope(viewer, inv.department)) return false;
        if (department && department !== 'All' && (inv.department || '').toLowerCase() !== department.toLowerCase()) {
          return false;
        }
        if (status && status !== 'All' && (inv.status || '').toLowerCase() !== status.toLowerCase()) {
          return false;
        }
        if (severity && severity !== 'All' && (inv.severity || '').toLowerCase() !== severity.toLowerCase()) {
          return false;
        }
        return true;
      })
      .map(formatInvestigation);

    return res.json({
      success: true,
      migrationRequired: Boolean(listRes.migrationRequired),
      investigations,
    });
  });

  router.post('/investigations', async (req, res) => {
    const viewer = await requireAdminOrHod(req, res);
    if (!viewer) return;

    const {
      title,
      summary = '',
      severity = 'medium',
      category = 'insider_threat',
      department,
      targetUserId = null,
      targetUserEmail = '',
      targetUserName = '',
      linkedAlertId = null,
      note = '',
    } = req.body;

    let resolvedDept = department || viewer.department || 'General';
    if (!isFullAdmin(viewer)) {
      resolvedDept = viewer.department;
    }

    if (linkedAlertId) {
      const aRes = await repo.getAlertById(linkedAlertId);
      if (aRes.ok && aRes.alert) {
        if (!canManageDepartmentScope(viewer, aRes.alert.department)) {
          return res.status(403).json({ success: false, message: 'Cannot open investigation for another department.' });
        }
        resolvedDept = aRes.alert.department || resolvedDept;
      }
    }

    const created = await repo.createInvestigation({
      title: title?.trim() || 'Security Investigation Case',
      category,
      severity,
      department: resolvedDept,
      subjectUser: {
        id: targetUserId,
        email: targetUserEmail,
        name: targetUserName,
      },
      linkedAlertIds: linkedAlertId ? [linkedAlertId] : [],
      notes: note || summary || 'Investigation case opened from Security Intelligence Centre.',
      actor: viewer,
    });

    if (!created.ok) return res.status(400).json({ success: false, message: created.error });

    const clientCtx = getTrustedClientContext(req);
    await coreRepo.addAuditLog({
      actorId: viewer.id,
      actorName: viewer.name,
      actorEmail: viewer.email,
      actorRole: viewer.role,
      action: 'Opened security investigation',
      item: created.investigation.title,
      resource: resolvedDept,
      ipAddress: clientCtx.ipAddress,
      outcome: 'Success',
      details: { investigationId: created.investigation.id, linkedAlertId },
    });

    return res.status(201).json({ success: true, investigation: formatInvestigation(created.investigation) });
  });

  router.get('/investigations/:id', async (req, res) => {
    const viewer = await requireAdminOrHod(req, res);
    if (!viewer) return;

    const invRes = await repo.getInvestigationDetail(req.params.id);
    if (!invRes.ok || !invRes.investigation) {
      return res.status(404).json({ success: false, message: 'Investigation not found.' });
    }
    if (!canManageDepartmentScope(viewer, invRes.investigation.department)) {
      return res.status(403).json({ success: false, message: 'Investigation belongs to another department.' });
    }

    return res.json({
      success: true,
      investigation: formatInvestigation(invRes.investigation),
      actions: invRes.actions || [],
    });
  });

  router.patch('/investigations/:id', async (req, res) => {
    const viewer = await requireAdminOrHod(req, res);
    if (!viewer) return;

    const invRes = await repo.getInvestigationDetail(req.params.id);
    if (!invRes.ok || !invRes.investigation) {
      return res.status(404).json({ success: false, message: 'Investigation not found.' });
    }
    if (!canManageDepartmentScope(viewer, invRes.investigation.department)) {
      return res.status(403).json({ success: false, message: 'Investigation belongs to another department.' });
    }

    const { status, resolutionReason } = req.body;
    const closingStatuses = new Set(['resolved', 'false_positive']);
    if (status && closingStatuses.has(status) && (!resolutionReason || resolutionReason.trim().length < 4)) {
      return res.status(400).json({
        success: false,
        message: 'A closing explanation is required when resolving or closing a false-positive investigation.',
      });
    }

    const updated = await repo.appendInvestigationAction({
      investigationId: req.params.id,
      actor: viewer,
      actionType: status ? `status:${status}` : 'updated',
      nextStatus: status || null,
      resolutionReason: resolutionReason || '',
      notes: resolutionReason || `Updated workflow status to ${status || invRes.investigation.status}.`,
    });
    if (!updated.ok) return res.status(502).json({ success: false, message: updated.error });

    return res.json({ success: true, investigation: formatInvestigation(updated.investigation) });
  });

  router.post('/investigations/:id/notes', async (req, res) => {
    const viewer = await requireAdminOrHod(req, res);
    if (!viewer) return;

    const invRes = await repo.getInvestigationDetail(req.params.id);
    if (!invRes.ok || !invRes.investigation) {
      return res.status(404).json({ success: false, message: 'Investigation not found.' });
    }
    if (!canManageDepartmentScope(viewer, invRes.investigation.department)) {
      return res.status(403).json({ success: false, message: 'Investigation belongs to another department.' });
    }

    const note = (req.body?.note || '').trim();
    if (!note) return res.status(400).json({ success: false, message: 'Investigation note cannot be empty.' });

    const appended = await repo.appendInvestigationAction({
      investigationId: req.params.id,
      actor: viewer,
      actionType: 'note',
      notes: note,
    });
    if (!appended.ok) return res.status(502).json({ success: false, message: appended.error });

    return res.status(201).json({ success: true, action: appended.action });
  });

  router.post('/investigations/:id/link-alert', async (req, res) => {
    const viewer = await requireAdminOrHod(req, res);
    if (!viewer) return;

    const invRes = await repo.getInvestigationDetail(req.params.id);
    if (!invRes.ok || !invRes.investigation) {
      return res.status(404).json({ success: false, message: 'Investigation not found.' });
    }
    if (!canManageDepartmentScope(viewer, invRes.investigation.department)) {
      return res.status(403).json({ success: false, message: 'Investigation belongs to another department.' });
    }

    const { alertId } = req.body;
    if (!alertId) return res.status(400).json({ success: false, message: 'alertId is required.' });

    const updated = await repo.appendInvestigationAction({
      investigationId: req.params.id,
      actor: viewer,
      actionType: 'linked_alert',
      linkAlertId: alertId,
      notes: `Linked security alert ${alertId} to case.`,
      metadata: { alertId },
    });

    return res.json({ success: true, investigation: formatInvestigation(updated.investigation) });
  });

  router.post('/investigations/:id/escalate', async (req, res) => {
    const viewer = await requireAdminOrHod(req, res);
    if (!viewer) return;

    const invRes = await repo.getInvestigationDetail(req.params.id);
    if (!invRes.ok || !invRes.investigation) {
      return res.status(404).json({ success: false, message: 'Investigation not found.' });
    }
    if (!canManageDepartmentScope(viewer, invRes.investigation.department)) {
      return res.status(403).json({ success: false, message: 'Investigation belongs to another department.' });
    }

    const reason = (req.body?.reason || '').trim();
    if (reason.length < 4) {
      return res.status(400).json({ success: false, message: 'Please provide an escalation justification.' });
    }

    const updated = await repo.appendInvestigationAction({
      investigationId: req.params.id,
      actor: viewer,
      actionType: 'escalated',
      nextStatus: 'escalated',
      escalatedToAdmin: true,
      notes: reason,
    });
    if (!updated.ok) return res.status(502).json({ success: false, message: updated.error });

    const clientCtx = getTrustedClientContext(req);
    await coreRepo.addAuditLog({
      actorId: viewer.id,
      actorName: viewer.name,
      actorEmail: viewer.email,
      actorRole: viewer.role,
      action: 'Escalated security investigation',
      item: invRes.investigation.title,
      resource: invRes.investigation.department,
      ipAddress: clientCtx.ipAddress,
      outcome: 'Escalated',
      details: { investigationId: req.params.id, reason },
    });

    return res.json({ success: true, investigation: formatInvestigation(updated.investigation) });
  });

  // ── 6. USER SECURITY PROFILE & LOGIN HISTORY ───────────────────────────────
  router.get('/users/:id/profile', async (req, res) => {
    const viewer = await requireAdminOrHod(req, res);
    if (!viewer) return;

    const [targetRes, allUsersRes] = await Promise.all([
      coreRepo.getProfileById(req.params.id),
      coreRepo.listProfiles(),
    ]);
    if (!targetRes.ok || !targetRes.profile) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    const target = targetRes.profile;
    if (!canManageDepartmentScope(viewer, target.department)) {
      await recordSecurityEvent({
        req,
        repo,
        eventType: 'access_denied',
        outcome: 'denied',
        actor: viewer,
        targetUser: target,
        metadata: { tamperAttempt: true, route: `/security/users/${req.params.id}/profile` },
      });
      return res.status(403).json({
        success: false,
        message: 'Cannot view security profile of a user outside your department.',
      });
    }

    const [eventsRes, alertsRes, invRes, passkeysRes] = await Promise.all([
      repo.listSecurityEvents({ actorId: target.id, limit: 300 }),
      repo.listSecurityAlerts(200),
      repo.listInvestigations({ limit: 100 }),
      coreRepo.listWebAuthnCredentials({ userId: target.id, email: target.email }),
    ]);

    const userEvents = eventsRes.events || [];
    const loginHistory = userEvents
      .filter((e) => ['login_success', 'login_failed', 'session_created', 'session_revoked', 'logout'].includes(e.eventType))
      .slice(0, 40)
      .map((e) => sanitizeEventForViewer(e, viewer));

    const devicesMap = new Map();
    for (const ev of userEvents) {
      if (!ev.deviceHash && !ev.userAgent) continue;
      const key = `${ev.deviceHash || 'ua'}|${ev.ipSubnet || ''}`;
      if (!devicesMap.has(key)) {
        devicesMap.set(key, {
          deviceHash: ev.deviceHash || '—',
          userAgent: ev.userAgent || 'Unknown browser',
          ipAddress: formatAuthorizedIp(ev.ipAddress),
          geoLocation: ev.geoLocation || null,
          lastSeen: ev.occurredAt,
          eventsCount: 0,
        });
      }
      devicesMap.get(key).eventsCount += 1;
    }

    const failedLogins = userEvents.filter((e) => e.eventType === 'login_failed').length;
    const recentDocumentActivity = userEvents
      .filter((e) => e.category === 'document' || e.category === 'permission')
      .slice(0, 35)
      .map((e) => sanitizeEventForViewer(e, viewer));

    const userAlerts = (alertsRes.alerts || [])
      .filter((a) => a.userId === target.id)
      .map((a) => sanitizeAlertForViewer(a, viewer));
    const userInvestigations = (invRes.investigations || [])
      .filter(
        (inv) =>
          inv.subjectUserId === target.id ||
          (inv.subjectUserEmail && inv.subjectUserEmail.toLowerCase() === target.email.toLowerCase())
      )
      .map(formatInvestigation);

    const mutateGuard = canMutateTargetAccount(viewer, target, allUsersRes.ok ? allUsersRes.users : []);

    return res.json({
      success: true,
      profile: target,
      canMutateAccount: mutateGuard.allowed,
      mutateGuardMessage: mutateGuard.message || '',
      securitySummary: {
        totalEvents: userEvents.length,
        failedLogins,
        knownDevicesCount: devicesMap.size,
        registeredPasskeys: (passkeysRes.ok ? passkeysRes.credentials : []).length,
        openAlertsCount: userAlerts.filter((a) => ['open', 'investigating', 'pending'].includes((a.status || '').toLowerCase())).length,
        investigationsCount: userInvestigations.length,
        tokenInvalidatedAt: target.tokenInvalidatedAt || null,
      },
      loginHistory,
      knownDevices: Array.from(devicesMap.values()),
      recentDocumentActivity,
      alerts: userAlerts,
      investigations: userInvestigations,
    });
  });

  router.get('/users/:id/login-history', async (req, res) => {
    const viewer = await requireAdminOrHod(req, res);
    if (!viewer) return;

    const targetRes = await coreRepo.getProfileById(req.params.id);
    if (!targetRes.ok || !targetRes.profile) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    if (!canManageDepartmentScope(viewer, targetRes.profile.department)) {
      return res.status(403).json({ success: false, message: 'Cannot inspect login history outside your department.' });
    }

    const eventsRes = await repo.listSecurityEvents({ actorId: targetRes.profile.id, category: 'auth', limit: 200 });
    return res.json({
      success: true,
      user: {
        id: targetRes.profile.id,
        name: targetRes.profile.name,
        email: targetRes.profile.email,
        department: targetRes.profile.department,
        role: targetRes.profile.role,
      },
      history: (eventsRes.events || []).map((e) => sanitizeEventForViewer(e, viewer)),
    });
  });

  // ── 7. ADMIN / HOD RESPONSE ACTIONS ────────────────────────────────────────
  router.post('/response-action', async (req, res) => {
    const viewer = await requireAdminOrHod(req, res);
    if (!viewer) return;

    const {
      action,
      targetUserId = null,
      documentId = null,
      alertId = null,
      investigationId = null,
      reason = '',
      confirmed = false,
    } = req.body;

    const allowedActions = [
      'require_fresh_auth',
      'revoke_sessions',
      'suspend_account',
      'escalate_investigation',
      'restrict_file',
    ];
    if (!allowedActions.includes(action)) {
      return res.status(400).json({ success: false, message: 'Unsupported response action.' });
    }
    if (!confirmed) {
      return res.status(400).json({ success: false, message: 'Explicit administrator confirmation is required.' });
    }
    const cleanReason = String(reason || '').trim();
    if (cleanReason.length < 4 || (action === 'suspend_account' && cleanReason.length < 6)) {
      return res.status(400).json({
        success: false,
        message: 'A clear operational justification is required before executing security response actions.',
      });
    }

    const clientCtx = getTrustedClientContext(req);
    let outcomeSummary = '';

    if (action === 'require_fresh_auth' || action === 'revoke_sessions' || action === 'suspend_account') {
      if (!targetUserId) return res.status(400).json({ success: false, message: 'targetUserId is required.' });
      const [targetRes, allRes] = await Promise.all([
        coreRepo.getProfileById(targetUserId),
        coreRepo.listProfiles(),
      ]);
      if (!targetRes.ok || !targetRes.profile) {
        return res.status(404).json({ success: false, message: 'Target account not found.' });
      }
      const target = targetRes.profile;
      const guard = canMutateTargetAccount(viewer, target, allRes.ok ? allRes.users : []);
      if (!guard.allowed) {
        return res.status(403).json({ success: false, message: guard.message });
      }

      const nowMs = Date.now();
      const nowIso = new Date(nowMs).toISOString();
      const shouldSuspend = action === 'suspend_account';

      recordUserSessionInvalidation(target, nowMs);
      try {
        await revokeFirebaseUserSessions(
          { uid: target.firebaseUid, email: target.email },
          shouldSuspend ? { disableAccount: true } : {}
        );
      } catch (err) {
        console.warn('[Security Response] Firebase revocation warning:', err.message);
      }

      await coreRepo.updateProfileFields(target.id, {
        tokenInvalidatedAt: nowIso,
        suspensionReason: cleanReason,
        ...(shouldSuspend
          ? { status: 'suspended', suspendedBy: viewer.email, suspendedAt: nowIso }
          : {}),
      });

      await recordSecurityEvent({
        req,
        repo,
        eventType: shouldSuspend ? 'user_suspended' : 'session_revoked',
        outcome: 'success',
        actor: viewer,
        targetUser: target,
        metadata: { action, reason: cleanReason, alertId, investigationId },
      });

      outcomeSummary = shouldSuspend
        ? `Suspended ${target.email} and terminated active sessions.`
        : action === 'require_fresh_auth'
          ? `Required fresh authentication for ${target.email}.`
          : `Revoked active sessions for ${target.email}.`;
    } else if (action === 'restrict_file') {
      if (!documentId) return res.status(400).json({ success: false, message: 'documentId is required.' });
      const docRes = await coreRepo.getDocumentById(documentId);
      if (!docRes.ok || !docRes.document) {
        return res.status(404).json({ success: false, message: 'Document not found.' });
      }
      if (!canManageDepartmentScope(viewer, docRes.document.department)) {
        return res.status(403).json({ success: false, message: 'Document belongs to another department.' });
      }
      await coreRepo.updateDocument(documentId, { status: 'quarantined' });
      outcomeSummary = `Restricted document "${docRes.document.title}" (quarantined).`;
    } else if (action === 'escalate_investigation') {
      if (investigationId) {
        await repo.appendInvestigationAction({
          investigationId,
          actor: viewer,
          actionType: 'escalated',
          nextStatus: 'escalated',
          escalatedToAdmin: true,
          notes: cleanReason,
        });
        outcomeSummary = `Escalated investigation ${investigationId}.`;
      } else {
        const alertObj = alertId ? (await repo.getAlertById(alertId)).alert : null;
        const created = await repo.createInvestigation({
          title: alertObj ? `Escalated: ${alertObj.title}` : 'Escalated Security Incident',
          severity: 'critical',
          department: alertObj?.department || viewer.department || 'General',
          subjectUser: {
            id: alertObj?.userId || targetUserId,
            email: '',
            name: alertObj?.userName || '',
          },
          linkedAlertIds: alertId ? [alertId] : [],
          notes: cleanReason,
          actor: viewer,
        });
        if (created.ok) {
          await repo.appendInvestigationAction({
            investigationId: created.investigation.id,
            actor: viewer,
            actionType: 'escalated',
            nextStatus: 'escalated',
            escalatedToAdmin: true,
            notes: cleanReason,
          });
          outcomeSummary = `Created & escalated investigation ${created.investigation.id}.`;
        }
      }
    }

    if (investigationId && action !== 'escalate_investigation') {
      await repo.appendInvestigationAction({
        investigationId,
        actor: viewer,
        actionType: `response:${action}`,
        notes: `${outcomeSummary} Reason: ${cleanReason}`,
        metadata: { targetUserId, documentId, alertId },
      });
    }

    if (alertId) {
      await repo.updateAlertInvestigationState(alertId, {
        investigationStatus: 'investigating',
      });
    }

    await coreRepo.addAuditLog({
      actorId: viewer.id,
      actorName: viewer.name,
      actorEmail: viewer.email,
      actorRole: viewer.role,
      action: `Security response: ${action}`,
      item: outcomeSummary,
      resource: viewer.department,
      ipAddress: clientCtx.ipAddress,
      outcome: 'Executed',
      details: { action, targetUserId, documentId, alertId, investigationId, reason: cleanReason },
    });

    return res.json({ success: true, message: outcomeSummary });
  });

  // ── 8. DETECTION SETTINGS (FULL ADMIN ONLY) ────────────────────────────────
  router.get('/settings', async (req, res) => {
    const viewer = await requireAdminOrHod(req, res);
    if (!viewer) return;

    if (!isFullAdmin(viewer)) {
      await recordSecurityEvent({
        req,
        repo,
        eventType: 'access_denied',
        outcome: 'denied',
        actor: viewer,
        metadata: { tamperAttempt: true, route: 'GET /security/settings' },
      });
      return res.status(403).json({
        success: false,
        message: 'Detection settings and model configuration are restricted to institution administrators.',
      });
    }

    const [settingsRes, eventsRes] = await Promise.all([
      repo.getDetectionSettings(),
      repo.listSecurityEvents({ limit: 5 }),
    ]);

    const sampleCov = eventsRes.events?.[0]?.featureCoverage || {};
    const featureCatalog = ALL_FEATURES.map((f) => ({
      name: f,
      label: FEATURE_LABELS[f] || f,
      status: HISTORY_LEAKAGE_FEATURES.includes(f)
        ? 'excluded_leakage'
        : sampleCov[f] || getStaticFeatureStatus(f),
      inActive49: ACTIVE_FEATURES.includes(f),
    }));

    return res.json({
      success: true,
      migrationRequired: Boolean(settingsRes.migrationRequired),
      settings: settingsRes.settings,
      modelHealth: {
        modelVersion: settingsRes.settings.modelVersion || MODEL_VERSION,
        validationStatus: 'unvalidated_synthetic_baseline',
        artifacts: inspectModelArtifacts(),
        lastEvaluationAt: settingsRes.settings.lastEvaluationAt || eventsRes.events?.[0]?.occurredAt || null,
        lastError: settingsRes.settings.lastError || '',
        totalFeaturesInNotebook: ALL_FEATURES.length,
        activeFeatures: ACTIVE_FEATURES.length,
        excludedLeakageFeatures: HISTORY_LEAKAGE_FEATURES,
      },
      featureCatalog,
    });
  });

  router.put('/settings', async (req, res) => {
    const viewer = await requireAdminOrHod(req, res);
    if (!viewer) return;

    if (!isFullAdmin(viewer)) {
      await recordSecurityEvent({
        req,
        repo,
        eventType: 'access_denied',
        outcome: 'denied',
        actor: viewer,
        metadata: { tamperAttempt: true, route: 'PUT /security/settings' },
      });
      return res.status(403).json({
        success: false,
        message: 'Only full institution administrators may modify security detection settings.',
      });
    }

    const body = req.body || {};
    const validModes = ['disabled', 'shadow', 'alert'];
    const validSens = ['low', 'medium', 'high'];
    const validPresets = ['low', 'balanced', 'high'];

    if (body.deploymentMode && !validModes.includes(body.deploymentMode)) {
      return res.status(400).json({ success: false, message: 'Invalid ML deployment mode.' });
    }
    if (body.sensitivityPreset && !validPresets.includes(body.sensitivityPreset)) {
      return res.status(400).json({ success: false, message: 'Invalid sensitivity preset.' });
    }
    for (const k of ['loginSensitivity', 'fileSensitivity', 'privilegeSensitivity']) {
      if (body[k] && !validSens.includes(body[k])) {
        return res.status(400).json({ success: false, message: `Invalid ${k}.` });
      }
    }

    const saved = await repo.updateDetectionSettings(body, viewer.email);
    if (!saved.ok) return res.status(502).json({ success: false, message: saved.error });

    const clientCtx = getTrustedClientContext(req);
    await coreRepo.addAuditLog({
      actorId: viewer.id,
      actorName: viewer.name,
      actorEmail: viewer.email,
      actorRole: viewer.role,
      action: 'Updated detection settings',
      item: `Mode: ${saved.settings.deploymentMode}`,
      resource: 'Institution Security',
      ipAddress: clientCtx.ipAddress,
      outcome: 'Success',
      details: {
        deploymentMode: saved.settings.deploymentMode,
        loginSensitivity: saved.settings.loginSensitivity,
        fileSensitivity: saved.settings.fileSensitivity,
        privilegeSensitivity: saved.settings.privilegeSensitivity,
      },
    });

    return res.json({ success: true, settings: saved.settings });
  });

  return router;
}
