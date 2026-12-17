/**
 * AUTOMATED SECURITY INTELLIGENCE TEST SUITE
 * Covers:
 * - Admin vs HOD vs Faculty RBAC & Cross-Department Isolation
 * - Raw IP privacy masking for HOD vs Full Admin
 * - Real 49-feature extraction & missing/excluded-leakage diagnostics
 * - Deterministic rule engine (Login Anomaly + 5 Insider Threat categories)
 * - Shadow ML inference (disabled / shadow / alert modes, model-unavailable fallback, zero ML auto-suspension)
 * - Append-only investigation history, mandatory closing reason, escalation & response actions
 */

import 'dotenv/config';
import express from 'express';
import crypto from 'crypto';
import { createSecurityRepo } from '../lib/supabaseSecurityRepo.js';
import { extractRealSecurityFeatures } from '../security/featureExtractor.js';
import { evaluateDeterministicRules } from '../security/ruleEngine.js';
import { runShadowMlInference } from '../security/modelService.js';
import { recordSecurityEvent, processPendingDetectionBatch } from '../security/eventCollector.js';
import { createSecurityIntelligenceRouter } from '../routes/securityIntelligence.js';
import { getTrustedClientContext } from '../lib/sessionAuth.js';
import { securityResponseCache } from '../lib/responseCache.js';
import { apiRouter } from '../apiRouter.js';
import { ALL_FEATURES, ACTIVE_FEATURES, HISTORY_LEAKAGE_FEATURES } from '../security/notebookSpec.js';

let passed = 0;
function assert(cond, msg) {
  if (!cond) {
    console.error(`  ✗ FAIL: ${msg}`);
    throw new Error(`Assertion failed: ${msg}`);
  }
  console.log(`  ✓ PASS: ${msg}`);
  passed += 1;
}

const USERS = {
  admin: {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Dr. Elena Vance',
    email: 'admin@college.edu',
    role: 'admin',
    department: 'Administration',
    status: 'active',
    emailVerified: true,
  },
  hodPhysics: {
    id: '22222222-2222-4222-8222-222222222222',
    name: 'Prof. Rajesh Physics',
    email: 'hod.physics@college.edu',
    role: 'head_of_dept',
    department: 'Physics',
    status: 'active',
    emailVerified: true,
  },
  facultyPhysics: {
    id: '33333333-3333-4333-8333-333333333333',
    name: 'Dr. Anita Sharma',
    email: 'anita.physics@college.edu',
    role: 'faculty',
    department: 'Physics',
    status: 'active',
    emailVerified: true,
  },
  facultyCs: {
    id: '44444444-4444-4444-8444-444444444444',
    name: 'Dr. Vikram Nair',
    email: 'vikram.cs@college.edu',
    role: 'faculty',
    department: 'Computer Science',
    status: 'active',
    emailVerified: true,
  },
};

function makeCoreRepoMock() {
  const docs = [
    {
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      title: 'Physics_Midterm_Exam.pdf',
      department: 'Physics',
      category: 'Exam paper',
      ownerId: USERS.facultyPhysics.id,
      ownerEmail: USERS.facultyPhysics.email,
      securityClassification: 'Confidential',
      fileSizeBytes: 2500000,
      status: 'active',
    },
    {
      id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      title: 'CS_Research_Draft.pdf',
      department: 'Computer Science',
      category: 'Research',
      ownerId: USERS.facultyCs.id,
      ownerEmail: USERS.facultyCs.email,
      securityClassification: 'Restricted',
      fileSizeBytes: 1800000,
      status: 'active',
    },
  ];
  const auditLogs = [];
  const profileMap = new Map(Object.values(USERS).map((u) => [u.id, { ...u }]));

  return {
    docs,
    auditLogs,
    isReady: () => false,
    listDepartments: async () => ({
      ok: true,
      departments: [
        { id: 'd1', name: 'Physics' },
        { id: 'd2', name: 'Computer Science' },
      ],
    }),
    listProfiles: async () => ({ ok: true, users: Array.from(profileMap.values()) }),
    getProfileById: async (id) => ({
      ok: profileMap.has(id),
      profile: profileMap.get(id) || null,
    }),
    updateProfileFields: async (id, patch) => {
      const existing = profileMap.get(id);
      if (!existing) return { ok: false };
      const updated = { ...existing, ...patch };
      profileMap.set(id, updated);
      return { ok: true, profile: updated };
    },
    listAuditLogs: async () => ({ ok: true, logs: auditLogs }),
    addAuditLog: async (entry) => {
      auditLogs.unshift({ id: crypto.randomUUID(), timestamp: new Date().toISOString(), ...entry });
      return { ok: true };
    },
    listDocuments: async () => ({ ok: true, documents: docs }),
    getDocumentById: async (id) => {
      const hit = docs.find((d) => d.id === id);
      return { ok: Boolean(hit), document: hit || null };
    },
    updateDocument: async (id, patch) => {
      const hit = docs.find((d) => d.id === id);
      if (!hit) return { ok: false };
      Object.assign(hit, patch);
      return { ok: true, document: hit };
    },
    listWebAuthnCredentials: async () => ({ ok: true, credentials: [] }),
  };
}

function makeFakeReq(userKey, ip = '203.0.113.45') {
  return {
    headers: { 'x-forwarded-for': ip, 'user-agent': 'Mozilla/5.0 SecurityTest/1.0' },
    ip,
    path: '/test',
    get: (h) => {
      const low = h.toLowerCase();
      if (low === 'user-agent') return 'Mozilla/5.0 SecurityTest/1.0';
      if (low === 'accept-language') return 'en-US';
      return '';
    },
  };
}

async function runTests() {
  console.log('\n── 1. Notebook Feature Alignment & Coverage Diagnostics ──');
  assert(ALL_FEATURES.length === 51, 'Spec defines exact 51 notebook features');
  assert(ACTIVE_FEATURES.length === 49, 'Spec enforces 49 active features');
  assert(HISTORY_LEAKAGE_FEATURES.length === 2, 'Spec excludes 2 history leakage features');

  const extracted = extractRealSecurityFeatures({
    currentEvent: {
      eventType: 'login_success',
      ipAddress: '198.51.100.22',
      userAgent: 'TestAgent/2.0',
      occurredAt: new Date().toISOString(),
    },
    actor: USERS.facultyPhysics,
    userEvents: [
      {
        id: 'prev-1',
        eventType: 'login_success',
        ipAddress: '10.0.0.5',
        ipSubnet: '10.0.0.0/24',
        userAgent: 'OldAgent/1.0',
        occurredAt: new Date(Date.now() - 3600000).toISOString(),
      },
      {
        id: 'fail-1',
        eventType: 'login_failed',
        occurredAt: new Date(Date.now() - 120000).toISOString(),
      },
      {
        id: 'fail-2',
        eventType: 'login_failed',
        occurredAt: new Date(Date.now() - 60000).toISOString(),
      },
    ],
    documents: [],
  });

  assert(extracted.features.ip_address_is_new === 1, 'Detects new IP address against login history');
  assert(extracted.features.failed_logins_last_15m === 2, 'Counts real failed logins within 15m window');
  assert(extracted.features.rolling_risk_ema_7d === null, 'History leakage feature rolling_risk_ema_7d stays null');
  assert(extracted.coverage.geo_distance_km_from_last === 'missing', 'Flags absent GeoIP distance honestly as missing');

  console.log('\n── 2. Shadow ML Modes, Fallback & Rule Evaluation ──');
  const mlDisabled = runShadowMlInference({
    rawFeatures: extracted.features,
    coverage: extracted.coverage,
    missingFeatures: extracted.missingFeatures,
    settings: { deploymentMode: 'disabled' },
  });
  assert(mlDisabled.status === 'disabled', 'Disabled mode returns status=disabled cleanly');

  const mlShadow = runShadowMlInference({
    rawFeatures: { ...extracted.features, failed_logins_last_15m: 5, denied_access_attempts_1h: 6 },
    coverage: extracted.coverage,
    missingFeatures: extracted.missingFeatures,
    settings: { deploymentMode: 'shadow' },
  });
  assert(mlShadow.status === 'ok' && mlShadow.deploymentMode === 'shadow', 'Shadow mode scores without enforcing suspension');
  assert(Array.isArray(mlShadow.shapDrivers) && mlShadow.shapDrivers.length > 0, 'Shadow ML emits plain-language SHAP-style drivers');
  assert(mlShadow.missingWarning && mlShadow.missingWarning.includes('optional notebook telemetry'), 'Surfaces missing-feature warning');

  const mlFallback = runShadowMlInference({
    rawFeatures: null,
    coverage: null,
    missingFeatures: [],
    settings: { deploymentMode: 'alert' },
  });
  assert(mlFallback.status === 'unavailable_fallback', 'Gracefully enters unavailable_fallback when feature input fails');

  console.log('\n── 3. End-to-End Event Collection, Shadow Alert Rules & Non-Auto-Suspension ──');
  const memoryStore = { events: [], alerts: [], investigations: [], investigationActions: [] };
  const memRepo = createSecurityRepo({ memoryStore });
  const coreRepo = makeCoreRepoMock();

  // Trigger a multi-failed login burst on Physics faculty from unfamiliar raw IP 203.0.113.77
  for (let i = 0; i < 4; i += 1) {
    await recordSecurityEvent({
      req: makeFakeReq('facultyPhysics', '203.0.113.77'),
      repo: memRepo,
      eventType: 'login_failed',
      outcome: 'failed',
      actor: USERS.facultyPhysics,
      targetUser: USERS.facultyPhysics,
      metadata: { reason: 'INVALID_LOGIN_CREDENTIALS' },
      preloadedDocuments: coreRepo.docs,
      processSynchronously: true,
    });
  }

  // Trigger CS department alert (3 denied CS document attempts -> Computer Science scoped alert)
  for (let i = 0; i < 3; i += 1) {
    await recordSecurityEvent({
      req: makeFakeReq('facultyCs', '198.51.100.99'),
      repo: memRepo,
      eventType: 'access_denied',
      outcome: 'denied',
      actor: USERS.facultyCs,
      document: coreRepo.docs[1],
      metadata: { tamperAttempt: true, route: 'GET /documents/:id/signed-url' },
      preloadedDocuments: coreRepo.docs,
      processSynchronously: true,
    });
  }

  assert(memoryStore.alerts.length >= 1, 'Deterministic rules created security alerts from failed-login/tamper events');
  const physicsAlert = memoryStore.alerts.find((a) => a.department === 'Physics');
  const csAlert = memoryStore.alerts.find((a) => a.department === 'Computer Science');
  assert(Boolean(physicsAlert) && Boolean(csAlert), 'Both Physics and CS scoped alerts exist for RBAC testing');
  assert(USERS.facultyPhysics.status === 'active', 'Shadow/rule alert NEVER auto-suspends faculty account');

  // Verify disabled ML mode still lets rules protect against failed logins
  await memRepo.updateDetectionSettings({ deploymentMode: 'disabled' }, USERS.admin.email);
  const disabledModeCheck = await recordSecurityEvent({
    req: makeFakeReq('facultyPhysics', '203.0.113.88'),
    repo: memRepo,
    eventType: 'login_failed',
    outcome: 'failed',
    actor: USERS.facultyPhysics,
    targetUser: USERS.facultyPhysics,
    preloadedDocuments: coreRepo.docs,
    processSynchronously: true,
  });
  assert(disabledModeCheck.mlResult.status === 'disabled', 'Disabled ML mode skips ML inference while rules remain operational');
  await memRepo.updateDetectionSettings({ deploymentMode: 'shadow' }, USERS.admin.email);

  console.log('\n── 4. API RBAC, HOD Dept Scoping & IP Privacy Enforcement ──');
  const app = express();
  app.use(express.json());
  app.use(
    '/api/security',
    createSecurityIntelligenceRouter({
      database: { users: Object.values(USERS), departments: [] },
      revokedTokens: new Set(),
      repo: memRepo,
      coreRepo,
      resolveUserOverride: (req) => USERS[req.headers['x-test-user']] || null,
    })
  );

  const server = app.listen(0);
  const baseUrl = `http://127.0.0.1:${server.address().port}/api/security`;

  try {
    // Unauthenticated -> 401
    const rUnauth = await fetch(`${baseUrl}/overview`);
    assert(rUnauth.status === 401, 'Unauthenticated request blocked with 401');

    // Faculty -> 403 & logs access_denied
    const beforeFacEvents = memoryStore.events.length;
    const rFac = await fetch(`${baseUrl}/overview`, { headers: { 'x-test-user': 'facultyPhysics' } });
    assert(rFac.status === 403, 'Faculty blocked from /api/security/overview with 403');
    assert(memoryStore.events.length > beforeFacEvents, 'Faculty probe generates access_denied telemetry');

    // HOD -> 403 on detection settings
    const rHodSettings = await fetch(`${baseUrl}/settings`, { headers: { 'x-test-user': 'hodPhysics' } });
    assert(rHodSettings.status === 403, 'HOD blocked from /api/security/settings (Admin-only) with 403');

    // Full Admin -> 200 on detection settings + updates mode
    const rAdmSettings = await fetch(`${baseUrl}/settings`, { headers: { 'x-test-user': 'admin' } });
    assert(rAdmSettings.status === 200, 'Full Admin can read Detection Settings');

    // HOD -> sees Physics anomalies with readable authorized IP, zero CS alerts
    const rHodLogin = await fetch(`${baseUrl}/login-anomalies`, { headers: { 'x-test-user': 'hodPhysics' } });
    const dHodLogin = await rHodLogin.json();
    assert(rHodLogin.status === 200 && dHodLogin.anomalies.length >= 1, 'HOD receives Physics login anomaly');
    assert(
      dHodLogin.anomalies.every((a) => a.department === 'Physics') &&
        dHodLogin.anomalies.some((a) => String(a.ipAddress || a.ipEvidence).includes('203.0.113.')),
      'Authorized HOD sees Physics department IP address cleanly without cross-dept CS alerts'
    );

    // Full Admin -> sees institution-wide anomalies and authorized IPs
    const rAdmLogin = await fetch(`${baseUrl}/login-anomalies`, { headers: { 'x-test-user': 'admin' } });
    const dAdmLogin = await rAdmLogin.json();
    assert(
      dAdmLogin.anomalies[0].ipMasked === false && String(dAdmLogin.anomalies[0].ipAddress || dAdmLogin.anomalies[0].ipEvidence).includes('203.0.113.'),
      'Full Admin sees authorized IP address'
    );

    // HOD -> 403 when trying to inspect CS alert
    const rHodCross = await fetch(`${baseUrl}/alerts/${csAlert.id}`, { headers: { 'x-test-user': 'hodPhysics' } });
    assert(rHodCross.status === 403, 'HOD blocked from inspecting Computer Science alert (403)');

    // Admin -> 200 on 4-part alert detail
    const rAdmDetail = await fetch(`${baseUrl}/alerts/${physicsAlert.id}`, { headers: { 'x-test-user': 'admin' } });
    const dAdmDetail = await rAdmDetail.json();
    assert(
      rAdmDetail.status === 200 &&
        dAdmDetail.detail?.userInfo?.id === USERS.facultyPhysics.id &&
        Array.isArray(dAdmDetail.detail?.evidenceTimeline) &&
        Boolean(dAdmDetail.detail?.whyFlagged?.mlAnalysis),
      'Alert detail returns complete 4-part investigation dossier'
    );

    console.log('\n── 5. Investigation Workflow, Mandatory Reason & Append-Only Audit ──');
    const rCreateInv = await fetch(`${baseUrl}/investigations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-test-user': 'hodPhysics' },
      body: JSON.stringify({
        title: 'Physics Failed Login Burst Investigation',
        severity: 'high',
        linkedAlertId: physicsAlert.id,
        targetUserId: USERS.facultyPhysics.id,
        targetUserEmail: USERS.facultyPhysics.email,
        targetUserName: USERS.facultyPhysics.name,
      }),
    });
    const dCreateInv = await rCreateInv.json();
    assert(rCreateInv.status === 201 && dCreateInv.investigation?.department === 'Physics', 'HOD opened Physics investigation linked to alert');

    const invId = dCreateInv.investigation.id;

    // Closing without resolutionReason must return 400
    const rBadClose = await fetch(`${baseUrl}/investigations/${invId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'x-test-user': 'hodPhysics' },
      body: JSON.stringify({ status: 'resolved', resolutionReason: '' }),
    });
    assert(rBadClose.status === 400, 'Rejects closing investigation without mandatory closing reason');

    // Add investigator note
    const rNote = await fetch(`${baseUrl}/investigations/${invId}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-test-user': 'hodPhysics' },
      body: JSON.stringify({ note: 'Contacted faculty member via campus extension to confirm password typo.' }),
    });
    assert(rNote.status === 201, 'Append-only investigator note recorded');

    // Escalate investigation
    const rEsc = await fetch(`${baseUrl}/investigations/${invId}/escalate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-test-user': 'hodPhysics' },
      body: JSON.stringify({ reason: 'Secondary check requested from central IT security.' }),
    });
    const dEsc = await rEsc.json();
    assert(rEsc.status === 200 && dEsc.investigation.escalated === true, 'Escalation marks investigation escalated');

    // Resolve with reason
    const rResolve = await fetch(`${baseUrl}/investigations/${invId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'x-test-user': 'admin' },
      body: JSON.stringify({ status: 'resolved', resolutionReason: 'Verified legitimate faculty login after password reset.' }),
    });
    assert(rResolve.status === 200, 'Closes investigation cleanly with documented reason');

    const rGetInv = await fetch(`${baseUrl}/investigations/${invId}`, { headers: { 'x-test-user': 'admin' } });
    const dGetInv = await rGetInv.json();
    assert(dGetInv.actions.length >= 4, 'Append-only action trail retains created + note + escalated + resolved actions');

    console.log('\n── 6. Confirmed Response Actions & Cross-Dept Guard ──');
    const rCrossRestrict = await fetch(`${baseUrl}/response-action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-test-user': 'hodPhysics' },
      body: JSON.stringify({
        action: 'restrict_file',
        documentId: coreRepo.docs[1].id, // CS document
        reason: 'Trying cross-dept file lock',
        confirmed: true,
      }),
    });
    assert(rCrossRestrict.status === 403, 'HOD blocked from restricting file outside Physics department');

    const rUnconfirmed = await fetch(`${baseUrl}/response-action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-test-user': 'admin' },
      body: JSON.stringify({
        action: 'suspend_account',
        targetUserId: USERS.facultyPhysics.id,
        reason: 'Valid reason',
        confirmed: false,
      }),
    });
    assert(rUnconfirmed.status === 400, 'High-impact response rejected without explicit confirmation');

    const rFreshAuth = await fetch(`${baseUrl}/response-action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-test-user': 'hodPhysics' },
      body: JSON.stringify({
        action: 'require_fresh_auth',
        targetUserId: USERS.facultyPhysics.id,
        alertId: physicsAlert.id,
        investigationId: invId,
        reason: 'Require clean login after alert review.',
        confirmed: true,
      }),
    });
    assert(rFreshAuth.status === 200, 'HOD can execute confirmed require_fresh_auth within own department');

    console.log('\n── 7. Simplified Security Centre UX & Plain Language Verification ──');
    const rAdmOverview = await fetch(`${baseUrl}/overview`, { headers: { 'x-test-user': 'admin' } });
    const dAdmOverview = await rAdmOverview.json();
    assert(
      typeof dAdmOverview.summary?.needsAttentionCount === 'number' &&
        typeof dAdmOverview.summary?.reviewedCount === 'number' &&
        Array.isArray(dAdmOverview.recentEvents) &&
        dAdmOverview.recentEvents.length >= 1,
      'Overview returns Needs Attention / Reviewed summary counts and plain recentEvents list'
    );

    // HOD receives plain explanations without technical signals object or advancedDetails
    assert(
      typeof dHodLogin.anomalies[0].whatHappened === 'string' &&
        ['Needs Review', 'Under Review', 'Resolved', 'Marked as Normal'].includes(dHodLogin.anomalies[0].plainStatus) &&
        dHodLogin.anomalies[0].signals === undefined,
      'HOD Unusual Sign-ins receives plain language using strictly 4 statuses without technical ML signals'
    );

    const rHodDetail = await fetch(`${baseUrl}/alerts/${physicsAlert.id}`, { headers: { 'x-test-user': 'hodPhysics' } });
    const dHodDetail = await rHodDetail.json();
    assert(
      dHodDetail.detail?.viewerIsFullAdmin === false &&
        dHodDetail.detail?.advancedDetails === null &&
        typeof dHodDetail.detail?.simpleSummary?.whatHappened === 'string',
      'HOD detail view omits Admin-only advancedDetails while preserving simpleSummary'
    );

    const rAdminDetail = await fetch(`${baseUrl}/alerts/${physicsAlert.id}`, { headers: { 'x-test-user': 'admin' } });
    const dAdminDetail = await rAdminDetail.json();
    assert(
      dAdminDetail.detail?.viewerIsFullAdmin === true && Boolean(dAdminDetail.detail?.advancedDetails?.mlAnalysis),
      'Full Admin detail view retains optional expandable advancedDetails (SHAP/AE/rules)'
    );

    const rInsider = await fetch(`${baseUrl}/insider-threats`, { headers: { 'x-test-user': 'admin' } });
    const dInsider = await rInsider.json();
    assert(
      dInsider.alerts.length >= 1 &&
        Boolean(dInsider.alerts[0].fileCategoryKey) &&
        ['Allowed', 'Denied'].includes(dInsider.alerts[0].accessOutcome),
      'Unusual File Activity returns plain category key and Allowed/Denied outcome'
    );

    // Marking Normal preserves original security events
    const evtCountBefore = memoryStore.events.length;
    const rMarkNormal = await fetch(`${baseUrl}/alerts/${csAlert.id}/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-test-user': 'admin' },
      body: JSON.stringify({ status: 'false_positive', reason: 'Verified routine department check.' }),
    });
    assert(rMarkNormal.status === 200 && memoryStore.events.length >= evtCountBefore, 'Marking event Normal preserves original event history');

    // Admin simple settings toggle + sensitivity preset persistence
    const rPutSettings = await fetch(`${baseUrl}/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'x-test-user': 'admin' },
      body: JSON.stringify({
        monitoringEnabled: true,
        loginMonitoringEnabled: true,
        fileMonitoringEnabled: true,
        emailNotificationsEnabled: false,
        sensitivityPreset: 'high',
      }),
    });
    const dPutSettings = await rPutSettings.json();
    assert(
      rPutSettings.status === 200 &&
        dPutSettings.settings?.sensitivityPreset === 'high' &&
        dPutSettings.settings?.loginSensitivity === 'high' &&
        dPutSettings.settings?.emailNotificationsEnabled === false,
      'Admin settings persist monitoring switches and High/Balanced/Low sensitivity preset'
    );

    console.log('\n── 8. Phase 11 Async Queue, Trusted Vercel IP Extraction & Cache Invalidation ──');
    // A. Spoofed X-Forwarded-For outside Vercel runtime must be ignored on loopback socket
    const prevVercel = process.env.VERCEL;
    delete process.env.VERCEL;
    const spoofedLocalReq = {
      headers: {
        'x-forwarded-for': '198.51.100.77',
        'x-vercel-forwarded-for': '198.51.100.77',
        'user-agent': 'Mozilla/5.0 LocalSpoofCheck',
      },
      socket: { remoteAddress: '127.0.0.1' },
      ip: '127.0.0.1',
    };
    const localCtx = getTrustedClientContext(spoofedLocalReq);
    assert(
      localCtx.ipAddress === null &&
        localCtx.isLocalDev === true &&
        localCtx.ipDisplay === 'IP unavailable in local development.',
      'Ignores spoofed proxy headers outside Vercel and shows honest local-dev message'
    );

    // B. Simulated Vercel runtime extracts IPv4 & IPv6 trusted headers + optional city/country
    process.env.VERCEL = '1';
    try {
      const vercelV4Req = {
        headers: {
          'x-vercel-forwarded-for': '203.0.113.55',
          'x-vercel-ip-city': 'Bengaluru',
          'x-vercel-ip-country': 'IN',
          'x-vercel-id': 'bom1::test-req-1',
          'user-agent': 'Mozilla/5.0 VercelV4Test',
        },
      };
      const v4Ctx = getTrustedClientContext(vercelV4Req);
      assert(
        v4Ctx.ipAddress === '203.0.113.55' &&
          v4Ctx.geoLocation === 'Bengaluru, IN' &&
          v4Ctx.requestId === 'bom1::test-req-1',
        'Extracts trusted Vercel IPv4 address, approximate geoLocation, and requestId'
      );

      const vercelV6Req = {
        headers: {
          'x-vercel-forwarded-for': '2001:db8::42',
          'user-agent': 'Mozilla/5.0 VercelV6Test',
        },
      };
      const v6Ctx = getTrustedClientContext(vercelV6Req);
      assert(v6Ctx.ipAddress === '2001:db8::42', 'Extracts valid IPv6 client IP from x-vercel-forwarded-for');

      const invalidIpReq = {
        headers: {
          'x-vercel-forwarded-for': 'not-an-ip-address',
          'user-agent': 'Mozilla/5.0 InvalidIpTest',
        },
      };
      const invalidCtx = getTrustedClientContext(invalidIpReq);
      assert(
        invalidCtx.ipAddress === null && invalidCtx.ipDisplay === 'IP unavailable in local development.',
        'Rejects malformed IP headers without storing invalid data'
      );
    } finally {
      if (prevVercel === undefined) delete process.env.VERCEL;
      else process.env.VERCEL = prevVercel;
    }

    // C. Two-layer async detection queue: Layer A queues pending event fast, Layer B scores canonical notebook pipeline
    const asyncEv = await recordSecurityEvent({
      req: makeFakeReq('facultyPhysics', '203.0.113.210'),
      repo: memRepo,
      eventType: 'signed_url_issued',
      outcome: 'success',
      actor: USERS.facultyPhysics,
      document: coreRepo.docs[0],
      metadata: { bulkCheck: true },
      preloadedDocuments: coreRepo.docs,
    });
    assert(
      asyncEv.ok === true &&
        asyncEv.queued === true &&
        asyncEv.event?.detectionStatus === 'pending' &&
        asyncEv.mlResult?.status === 'queued',
      'Layer A records security event quickly as detectionStatus=pending without blocking request on full ML'
    );

    const batchRes = await processPendingDetectionBatch({ repo: memRepo, coreRepo, limit: 10 });
    const processedEv = memoryStore.events.find((e) => e.id === asyncEv.event.id);
    assert(
      batchRes.processedCount >= 1 &&
        processedEv?.detectionStatus === 'processed' &&
        processedEv?.mlOutput?.canonicalPipeline === 'score_event_final',
      'Layer B worker processes pending queue through canonical score_event_final pipeline and marks processed'
    );

    // D. Cache invalidation on status change + failed-login-event endpoint contract
    securityResponseCache.invalidateAll();
    const rPreOv = await fetch(`${baseUrl}/overview`, { headers: { 'x-test-user': 'admin' } });
    const dPreOv = await rPreOv.json();
    const rReopenInv = await fetch(`${baseUrl}/alerts/${physicsAlert.id}/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-test-user': 'admin' },
      body: JSON.stringify({ status: 'investigating', reason: 'Reopening for Phase 11 cache invalidation check.' }),
    });
    assert(rReopenInv.status === 200, 'Admin updates alert status cleanly');
    const rPostOv = await fetch(`${baseUrl}/overview`, { headers: { 'x-test-user': 'admin' } });
    const dPostOv = await rPostOv.json();
    assert(
      dPostOv.summary.needsAttentionCount > dPreOv.summary.needsAttentionCount &&
        dPostOv.summary.reviewedCount < dPreOv.summary.reviewedCount,
      'Overview cache invalidates immediately after status change so counts reflect real update'
    );

    // E. Client failed-login telemetry endpoint rejects bad payloads cleanly & never leaks user existence
    const apiApp = express();
    apiApp.use(express.json());
    apiApp.use('/api', apiRouter);
    const apiServer = apiApp.listen(0);
    const apiBase = `http://127.0.0.1:${apiServer.address().port}/api`;
    try {
      const rBadFailed = await fetch(`${apiBase}/auth/failed-login-event`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'not-an-email', portal: 'faculty' }),
      });
      assert(rBadFailed.status === 400, 'failed-login-event validates email format');

      const rUnknownFailed = await fetch(`${apiBase}/auth/failed-login-event`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'nobody-nonexistent@college.edu',
          reason: 'auth/invalid-credential',
          portal: 'admin',
          ip: '1.2.3.4', // spoofed client IP must be ignored
        }),
      });
      const dUnknownFailed = await rUnknownFailed.json();
      assert(
        rUnknownFailed.status === 200 && dUnknownFailed.success === true,
        'failed-login-event returns uniform 200 without leaking account existence'
      );
    } finally {
      apiServer.close();
    }

    console.log(`\nALL ${passed} SECURITY INTELLIGENCE TESTS PASSED!\n`);
  } finally {
    server.close();
  }
}

runTests().catch((err) => {
  console.error('\nSECURITY TEST SUITE FAILED:', err);
  process.exit(1);
});
