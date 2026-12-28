/**
 * AUTOMATED TEST SUITE: FREE WEEKLY EMAIL REPORT AUTOMATION (PHASES 1-14)
 * Exercises HMAC-SHA256 auth, replay/expiry checks, Asia/Kolkata Monday-Sunday date math,
 * Admin/HOD/Faculty RBAC & data isolation, duplicate prevention, atomic concurrent claiming,
 * dynamic Gmail quota caps, partial failures, needs_review handling, and dry-run/test flows.
 */

import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';

// Ensure non-secret ephemeral test HMAC secret if not set in local .env
if (!process.env.WEEKLY_REPORT_HMAC_SECRET) {
  process.env.WEEKLY_REPORT_HMAC_SECRET = 'test_only_hmac_secret_' + crypto.randomBytes(16).toString('hex');
}

import { createWeeklyRepo } from '../lib/supabaseWeeklyRepo.js';
import { signWeeklyReportRequest } from '../lib/hmacAuth.js';
import {
  getCompletedWeekRangeIst,
  filterEligibleWeeklyRecipients,
  buildRoleScopedReportPayload,
  loadAutomationSourceData,
  prepareWeeklyReportRun,
} from '../lib/weeklyReportAutomation.js';
import { generateRoleWeeklyReportEmail } from '../lib/weeklyReportEmail.js';
import { createInternalWeeklyReportsRouter } from '../routes/internalWeeklyReports.js';
import { createAdminWeeklyReportsRouter } from '../routes/adminWeeklyReports.js';
import { issueSignedSessionToken } from '../lib/sessionAuth.js';

let passed = 0;
function assert(cond, msg) {
  if (!cond) {
    console.error(`  ✗ FAIL: ${msg}`);
    throw new Error(`Assertion failed: ${msg}`);
  }
  console.log(`  ✓ PASS: ${msg}`);
  passed += 1;
}

function buildSignedHeaders(operation, method, rawBody = '', overrides = {}) {
  const secret = process.env.WEEKLY_REPORT_HMAC_SECRET;
  const timestamp = overrides.timestamp ?? String(Math.floor(Date.now() / 1000));
  const requestId = overrides.requestId ?? `req_${crypto.randomBytes(12).toString('hex')}`;
  const signature =
    overrides.signature ??
    signWeeklyReportRequest({
      secret,
      timestamp,
      requestId,
      operation: overrides.signOp ?? operation,
      method,
      rawBody,
    });
  return {
    'x-fg-timestamp': timestamp,
    'x-fg-request-id': requestId,
    'x-fg-operation': operation,
    'x-fg-signature': signature,
  };
}

async function runSuite() {
  console.log('\n=============================================================');
  console.log('🧪 RUNNING WEEKLY EMAIL REPORT AUTOMATION TEST SUITE');
  console.log('=============================================================\n');

  // 1. Date Range Calculation (Asia/Kolkata Monday-Sunday)
  console.log('--- 1. Reporting Period & IST Window Tests ---');
  // Monday Dec 14, 2026 at 08:00 AM IST = Dec 14 02:30 UTC
  const monIst = new Date('2026-12-14T02:30:00.000Z');
  const range1 = getCompletedWeekRangeIst(monIst, 0);
  assert(range1.periodKey === '2026-12-07_2026-12-13', `Previous completed Mon-Sun IST key is ${range1.periodKey}`);
  assert(range1.timezone === 'Asia/Kolkata', 'Timezone defaults to Asia/Kolkata');
  // Rollover check: Monday Dec 14, 2026 at 00:05 AM IST = Dec 13 18:35 UTC (still Sunday in UTC, Monday in IST!)
  const justAfterIstMidnight = new Date('2026-12-13T18:35:00.000Z');
  const range2 = getCompletedWeekRangeIst(justAfterIstMidnight, 0);
  assert(
    range2.periodKey === '2026-12-07_2026-12-13',
    `IST rollover at 00:05 AM IST uses IST Monday correctly (${range2.periodKey})`
  );

  // Fixture dataset within 2026-12-07..2026-12-13 IST
  const adminUser = {
    id: '00000000-0000-4000-8000-000000000001',
    email: 'admin@college.edu',
    name: 'Dr. Admin',
    role: 'admin',
    department: 'Administration',
    status: 'active',
    emailVerified: true,
    notification_preferences: { weekly_report: true },
  };
  const hodPhysics = {
    id: '00000000-0000-4000-8000-000000000002',
    email: 'hod.phy@college.edu',
    name: 'Prof. Physics HOD',
    role: 'head_of_dept',
    department: 'Physics',
    status: 'active',
    emailVerified: true,
    notification_preferences: { weekly_report: true },
  };
  const facPhysics = {
    id: '00000000-0000-4000-8000-000000000003',
    email: 'fac.phy@college.edu',
    name: 'Dr. Alice Physics',
    role: 'faculty',
    department: 'Physics',
    status: 'active',
    emailVerified: true,
    notification_preferences: { weekly_report: true },
  };
  const facChemistry = {
    id: '00000000-0000-4000-8000-000000000004',
    email: 'fac.chem@college.edu',
    name: 'Dr. Bob Chemistry',
    role: 'faculty',
    department: 'Chemistry',
    status: 'active',
    emailVerified: true,
    notification_preferences: { weekly_report: true },
  };
  const unverifiedUser = {
    id: '00000000-0000-4000-8000-000000000005',
    email: 'unverified@college.edu',
    name: 'Unverified',
    role: 'faculty',
    department: 'Physics',
    status: 'active',
    emailVerified: false,
    notification_preferences: { weekly_report: true },
  };
  const suspendedUser = {
    id: '00000000-0000-4000-8000-000000000006',
    email: 'suspended@college.edu',
    name: 'Suspended',
    role: 'faculty',
    department: 'Physics',
    status: 'suspended',
    emailVerified: true,
    notification_preferences: { weekly_report: true },
  };
  const optedOutUser = {
    id: '00000000-0000-4000-8000-000000000007',
    email: 'optout@college.edu',
    name: 'Opted Out',
    role: 'faculty',
    department: 'Physics',
    status: 'active',
    emailVerified: true,
    notification_preferences: { weekly_report: false },
  };

  const sampleSource = {
    users: [adminUser, hodPhysics, facPhysics, facChemistry, unverifiedUser, suspendedUser, optedOutUser],
    documents: [
      {
        id: 'doc-phy-1',
        title: 'Quantum Midterm Confidential.pdf',
        ownerId: facPhysics.id,
        ownerEmail: facPhysics.email,
        ownerName: facPhysics.name,
        department: 'Physics',
        status: 'active',
        accessLevel: 'Only me',
        fileSizeBytes: 102400,
      },
      {
        id: 'doc-chem-secret',
        title: 'Organic Synthesis Secret Exam.pdf',
        ownerId: facChemistry.id,
        ownerEmail: facChemistry.email,
        ownerName: facChemistry.name,
        department: 'Chemistry',
        status: 'active',
        accessLevel: 'Only me',
        fileSizeBytes: 204800,
      },
    ],
    logs: [
      {
        id: 'log-1',
        actorId: facPhysics.id,
        actorEmail: facPhysics.email,
        actorName: facPhysics.name,
        documentId: 'doc-phy-1',
        item: 'Quantum Midterm Confidential.pdf',
        resource: 'Physics',
        action: 'Uploaded document',
        ipAddress: '192.168.99.77',
        occurred_at: '2026-12-09T10:00:00.000Z',
        risk_score: 0.1,
      },
      {
        id: 'log-2',
        actorId: facChemistry.id,
        actorEmail: facChemistry.email,
        actorName: facChemistry.name,
        documentId: 'doc-chem-secret',
        item: 'Organic Synthesis Secret Exam.pdf',
        resource: 'Chemistry',
        action: 'Downloaded document',
        ipAddress: '10.22.11.44',
        occurred_at: '2026-12-10T11:00:00.000Z',
        risk_score: 0.85,
      },
    ],
    alerts: [
      {
        id: 'al-1',
        title: 'Chemistry bulk download burst',
        department: 'Chemistry',
        status: 'Open',
        createdAt: '2026-12-10T11:05:00.000Z',
      },
    ],
    permissions: [],
    submissions: [],
    announcements: [
      { id: 'ann-1', title: 'Physics Lab Safety Audit', scope: 'department', department: 'Physics', priority: 'important', createdAt: '2026-12-08T09:00:00.000Z' },
      { id: 'ann-2', title: 'Chemistry Chemical Storage Notice', scope: 'department', department: 'Chemistry', priority: 'normal', createdAt: '2026-12-08T09:00:00.000Z' },
    ],
    approvalRequired: false,
  };

  // 2. Recipient Eligibility Filtering Tests
  console.log('\n--- 2. Recipient Eligibility & Preference Filtering ---');
  const eligible = filterEligibleWeeklyRecipients(sampleSource.users, {
    includeAdminReports: true,
    includeHodReports: true,
    includeFacultyReports: true,
  });
  const eligibleEmails = eligible.map((u) => u.email);
  assert(eligibleEmails.length === 4, `Filtered exactly 4 eligible active verified opted-in users (got ${eligibleEmails.length})`);
  assert(!eligibleEmails.includes(unverifiedUser.email), 'Excluded unverified user');
  assert(!eligibleEmails.includes(suspendedUser.email), 'Excluded suspended user');
  assert(!eligibleEmails.includes(optedOutUser.email), 'Excluded weekly_report=false opted-out user');

  const noFaculty = filterEligibleWeeklyRecipients(sampleSource.users, {
    includeAdminReports: true,
    includeHodReports: false,
    includeFacultyReports: false,
  });
  assert(noFaculty.length === 1 && noFaculty[0].role === 'admin', 'Group toggles exclude disabled HOD & Faculty roles');

  // 3. Role-Specific Report Generation & Isolation Tests
  console.log('\n--- 3. Admin, HOD & Faculty Isolation + Zero Raw IP Leakage ---');
  const adminPayload = buildRoleScopedReportPayload(adminUser, range1, sampleSource);
  const adminEmail = generateRoleWeeklyReportEmail({
    user: adminUser,
    role: 'admin',
    reportPayload: adminPayload,
    appBaseUrl: 'https://faculty-guard-qa.vercel.app',
  });
  assert(adminPayload.totals.totalActivities === 2, 'Admin sees all 2 institutional activities');
  assert(adminEmail.html.includes('Physics') && adminEmail.html.includes('Chemistry'), 'Admin report includes multi-department summary');
  assert(!adminEmail.html.includes('192.168.99.77') && !adminEmail.html.includes('10.22.11.44'), 'Admin email omits raw IP tracking data');
  assert(adminEmail.html.includes('https://faculty-guard-qa.vercel.app/admin/reports'), 'Admin email links to authenticated Admin dashboard');

  const hodPayload = buildRoleScopedReportPayload(hodPhysics, range1, sampleSource);
  const hodEmail = generateRoleWeeklyReportEmail({
    user: hodPhysics,
    role: 'head_of_dept',
    reportPayload: hodPayload,
    appBaseUrl: 'https://faculty-guard-qa.vercel.app',
  });
  assert(hodPayload.totals.totalActivities === 1, 'Physics HOD sees strictly 1 Physics activity');
  assert(
    !hodEmail.html.includes('Organic Synthesis Secret Exam') && !hodEmail.html.includes('Dr. Bob Chemistry'),
    'Physics HOD email strictly excludes Chemistry private documents and faculty'
  );

  const facPayload = buildRoleScopedReportPayload(facPhysics, range1, sampleSource);
  const facEmail = generateRoleWeeklyReportEmail({
    user: facPhysics,
    role: 'faculty',
    reportPayload: facPayload,
    appBaseUrl: 'https://faculty-guard-qa.vercel.app',
  });
  assert(facPayload.totals.totalActivities === 1, 'Faculty Alice sees only her 1 personal event');
  assert(
    !facEmail.html.includes('Organic Synthesis Secret Exam') && !facEmail.html.includes('Chemistry Chemical Storage Notice'),
    'Faculty email strictly excludes other faculty private files and unrelated department notices'
  );
  assert(facEmail.html.includes('Physics Lab Safety Audit'), 'Faculty email includes relevant department notice');

  // 4. Spin up Express test server for HMAC, Queue, Concurrency, Quota & Admin RBAC tests
  console.log('\n--- 4. HMAC, Replay, Duplicate Prevention, Atomic Claim, Quota & Partial Failure Tests ---');
  const memoryRepo = createWeeklyRepo({
    memoryStore: {
      config: {
        enabled: false,
        includeAdminReports: true,
        includeHodReports: true,
        includeFacultyReports: true,
        batchSize: 15,
        testRecipientEmail: 'admin@college.edu',
        dryRunMode: false,
      },
    },
  });

  const mockDb = { users: sampleSource.users };
  const app = express();
  app.use(
    express.json({
      verify: (req, _res, buf) => {
        req.rawBody = buf.toString('utf8');
      },
    })
  );
  app.use(
    '/api/internal/weekly-reports',
    createInternalWeeklyReportsRouter({
      database: mockDb,
      repo: memoryRepo,
      sourceLoader: async () => sampleSource,
    })
  );
  app.use(
    '/api/admin/weekly-reports',
    createAdminWeeklyReportsRouter({
      database: mockDb,
      repo: memoryRepo,
    })
  );

  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    // 4a. Reject unauthenticated, tampered signature, wrong operation, expired timestamp, and replay
    const prepBody = JSON.stringify({ triggerType: 'scheduled' });
    const noHdrRes = await fetch(`${baseUrl}/api/internal/weekly-reports/prepare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: prepBody,
    });
    assert(noHdrRes.status === 401, 'Rejects missing HMAC headers (401)');

    const badSigRes = await fetch(`${baseUrl}/api/internal/weekly-reports/prepare`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...buildSignedHeaders('prepare_run', 'POST', prepBody, { signature: '0'.repeat(64) }),
      },
      body: prepBody,
    });
    assert(badSigRes.status === 401, 'Rejects invalid HMAC signature (401)');

    const expiredTs = String(Math.floor(Date.now() / 1000) - 900);
    const expiredRes = await fetch(`${baseUrl}/api/internal/weekly-reports/prepare`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...buildSignedHeaders('prepare_run', 'POST', prepBody, { timestamp: expiredTs }),
      },
      body: prepBody,
    });
    assert(expiredRes.status === 401, 'Rejects expired HMAC timestamp (401)');

    const wrongOpRes = await fetch(`${baseUrl}/api/internal/weekly-reports/prepare`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...buildSignedHeaders('claim_batch', 'POST', prepBody, { signOp: 'claim_batch' }),
      },
      body: prepBody,
    });
    assert(wrongOpRes.status === 403, 'Rejects mismatched allowed operation header (403)');

    // Valid call when disabled -> skipped cleanly + replay rejection
    const fixedReqId = `req_replay_${crypto.randomBytes(8).toString('hex')}`;
    const validDisabledHeaders = buildSignedHeaders('prepare_run', 'POST', prepBody, { requestId: fixedReqId });
    const disabledRes = await fetch(`${baseUrl}/api/internal/weekly-reports/prepare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...validDisabledHeaders },
      body: prepBody,
    });
    const disabledJson = await disabledRes.json();
    assert(disabledRes.status === 200 && disabledJson.skipped === true && disabledJson.reason === 'DISABLED', 'Skips scheduled prepare safely when disabled');

    const replayRes = await fetch(`${baseUrl}/api/internal/weekly-reports/prepare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...validDisabledHeaders },
      body: prepBody,
    });
    assert(replayRes.status === 409, 'Rejects replayed request ID with HTTP 409');

    // 4b. Admin RBAC + Enable Automation
    const facultyTok = issueSignedSessionToken(facPhysics);
    const hodTok = issueSignedSessionToken(hodPhysics);
    const adminTok = issueSignedSessionToken(adminUser);

    const facAdminTry = await fetch(`${baseUrl}/api/admin/weekly-reports/overview`, {
      headers: { Authorization: `Bearer ${facultyTok}` },
    });
    assert(facAdminTry.status === 403, 'Faculty blocked from Admin Weekly Email Reports overview (403)');

    const hodMutateTry = await fetch(`${baseUrl}/api/admin/weekly-reports/config`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${hodTok}` },
      body: JSON.stringify({ enabled: true }),
    });
    assert(hodMutateTry.status === 403, 'HOD blocked from modifying global Weekly Email automation settings (403)');

    const enableRes = await fetch(`${baseUrl}/api/admin/weekly-reports/config`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminTok}` },
      body: JSON.stringify({ enabled: true, batchSize: 15, testRecipientEmail: 'admin@college.edu' }),
    });
    assert(enableRes.status === 200, 'Full Admin enables weekly email automation cleanly (200)');

    // 4c. Duplicate Prevention on Scheduled Prepare
    const prep1 = await fetch(`${baseUrl}/api/internal/weekly-reports/prepare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...buildSignedHeaders('prepare_run', 'POST', prepBody) },
      body: prepBody,
    });
    const prep1Json = await prep1.json();
    assert(prep1.status === 200 && prep1Json.inserted === 4, `Prepared initial run with 4 unique jobs (got ${prep1Json.inserted})`);

    const prep2 = await fetch(`${baseUrl}/api/internal/weekly-reports/prepare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...buildSignedHeaders('prepare_run', 'POST', prepBody) },
      body: prepBody,
    });
    const prep2Json = await prep2.json();
    assert(
      prep2.status === 200 && prep2Json.inserted === 0 && prep2Json.deduplicated === 4,
      'Duplicate trigger execution creates 0 new jobs and deduplicates all 4 existing period recipients'
    );

    const runId = prep1Json.run.id;

    // 4d. Concurrent Claiming & Quota Limit (2 simultaneous workers claiming batchSize=2, quota=50 -> strictly disjoint)
    const claimBodyA = JSON.stringify({ runId, batchSize: 2, workerId: 'worker_A', remainingQuota: 50 });
    const claimBodyB = JSON.stringify({ runId, batchSize: 2, workerId: 'worker_B', remainingQuota: 1 }); // quota=1 caps B to 1 job!

    const [claimARes, claimBRes] = await Promise.all([
      fetch(`${baseUrl}/api/internal/weekly-reports/claim-batch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...buildSignedHeaders('claim_batch', 'POST', claimBodyA) },
        body: claimBodyA,
      }),
      fetch(`${baseUrl}/api/internal/weekly-reports/claim-batch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...buildSignedHeaders('claim_batch', 'POST', claimBodyB) },
        body: claimBodyB,
      }),
    ]);

    const claimAJson = await claimARes.json();
    const claimBJson = await claimBRes.json();
    const idsA = new Set((claimAJson.jobs || []).map((j) => j.id));
    const idsB = new Set((claimBJson.jobs || []).map((j) => j.id));
    const overlap = [...idsA].filter((id) => idsB.has(id));
    assert(idsA.size === 2 && idsB.size === 1 && overlap.length === 0, 'Concurrent workers claimed disjoint jobs and remainingQuota=1 strictly capped batch B to 1 job');
    assert(claimAJson.hasMore === true || claimBJson.hasMore === true, 'Continuation flag hasMore=true reported while pending jobs remain');

    // 4e. Partial Failure, Needs Review, & Idempotency
    const [job1, job2] = claimAJson.jobs;
    const [job3] = claimBJson.jobs;

    const okRecBody = JSON.stringify({
      jobId: job1.id,
      claimToken: job1.claimToken,
      status: 'submitted_to_gmail',
      quotaRemaining: 48,
    });
    const okRecRes = await fetch(`${baseUrl}/api/internal/weekly-reports/record-result`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...buildSignedHeaders('record_result', 'POST', okRecBody) },
      body: okRecBody,
    });
    assert(okRecRes.status === 200, 'Recorded submitted_to_gmail cleanly');

    // Attempt to overwrite already-finalized job -> idempotent preservation
    const dupRecBody = JSON.stringify({ jobId: job1.id, claimToken: job1.claimToken, status: 'failed' });
    const dupRecRes = await fetch(`${baseUrl}/api/internal/weekly-reports/record-result`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...buildSignedHeaders('record_result', 'POST', dupRecBody) },
      body: dupRecBody,
    });
    const dupRecJson = await dupRecRes.json();
    assert(dupRecJson.alreadyFinalized === true && dupRecJson.jobStatus === 'submitted_to_gmail', 'Finalized submitted_to_gmail job cannot be accidentally overwritten');

    const failRecBody = JSON.stringify({
      jobId: job2.id,
      claimToken: job2.claimToken,
      status: 'failed',
      errorCode: 'MAILAPP_ERROR',
      errorMessage: 'Simulated recipient error',
    });
    await fetch(`${baseUrl}/api/internal/weekly-reports/record-result`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...buildSignedHeaders('record_result', 'POST', failRecBody) },
      body: failRecBody,
    });

    const reviewRecBody = JSON.stringify({
      jobId: job3.id,
      claimToken: job3.claimToken,
      status: 'needs_review',
      errorCode: 'AMBIGUOUS_RECORDING',
      errorMessage: 'Uncertain confirmation; held for admin inspection.',
    });
    await fetch(`${baseUrl}/api/internal/weekly-reports/record-result`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...buildSignedHeaders('record_result', 'POST', reviewRecBody) },
      body: reviewRecBody,
    });

    // Simulate quota=0 pause on remaining 4th pending job
    const zeroQuotaBody = JSON.stringify({ runId, batchSize: 10, remainingQuota: 0 });
    const zeroQuotaRes = await fetch(`${baseUrl}/api/internal/weekly-reports/claim-batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...buildSignedHeaders('claim_batch', 'POST', zeroQuotaBody) },
      body: zeroQuotaBody,
    });
    const zeroQuotaJson = await zeroQuotaRes.json();
    assert(
      zeroQuotaJson.quotaExhausted === true &&
        zeroQuotaJson.jobs.length === 0 &&
        zeroQuotaJson.run?.status === 'partial_quota_paused' &&
        zeroQuotaJson.run?.pendingCount === 1,
      'Zero Gmail quota safely pauses run as partial_quota_paused keeping 1 unsent job queued'
    );

    // 4f. Safe single-recipient test endpoint (never bulk)
    const testBody = JSON.stringify({ testEmail: 'admin@college.edu' });
    const testRes = await fetch(`${baseUrl}/api/internal/weekly-reports/test`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...buildSignedHeaders('test_report', 'POST', testBody) },
      body: testBody,
    });
    const testJson = await testRes.json();
    assert(
      testRes.status === 200 &&
        testJson.run?.triggerType === 'test' &&
        testJson.run?.totalEligible === 1 &&
        testJson.job?.recipientEmail === 'admin@college.edu' &&
        testJson.job?.subject?.startsWith('[TEST]'),
      'Test report endpoint generates strictly 1 [TEST] email job without triggering bulk delivery'
    );

    // 4g. Retry / Stale Claim Lease Reclamation vs Never-Auto-Retry sending/needs_review
    const leaseRepo = createWeeklyRepo({
      memoryStore: {
        config: { enabled: true },
        runs: [{
          id: '11111111-1111-4111-8111-111111111111',
          periodKey: '2026-12-07_2026-12-13',
          periodStart: range1.periodStart,
          periodEnd: range1.periodEnd,
          periodLabel: range1.periodLabel,
          triggerType: 'manual',
          status: 'in_progress',
          triggeredBy: 'admin',
        }],
        jobs: [
          {
            id: '22222222-2222-4222-8222-222222222221',
            runId: '11111111-1111-4111-8111-111111111111',
            periodKey: '2026-12-07_2026-12-13',
            recipientEmail: 'expired.claim@college.edu',
            recipientRole: 'faculty',
            status: 'claimed',
            claimExpiresAt: new Date(Date.now() - 60000).toISOString(),
            attempts: 1,
            subject: 'Expired lease',
          },
          {
            id: '22222222-2222-4222-8222-222222222222',
            runId: '11111111-1111-4111-8111-111111111111',
            periodKey: '2026-12-07_2026-12-13',
            recipientEmail: 'ambiguous.send@college.edu',
            recipientRole: 'faculty',
            status: 'sending',
            claimExpiresAt: new Date(Date.now() - 60000).toISOString(),
            attempts: 1,
            subject: 'Ambiguous sending',
          },
        ],
      },
    });
    const leaseClaim = await leaseRepo.claimBatch({
      runId: '11111111-1111-4111-8111-111111111111',
      limit: 10,
      workerId: 'worker_retry',
    });
    assert(
      leaseClaim.jobs.length === 1 && leaseClaim.jobs[0].recipientEmail === 'expired.claim@college.edu',
      'Reclaims expired claimed lease while never auto-retrying ambiguous sending jobs'
    );

    // 4h. Admin manual run confirmation requirement
    const unconfirmedManual = await fetch(`${baseUrl}/api/admin/weekly-reports/run-manual`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminTok}` },
      body: JSON.stringify({ confirmed: false }),
    });
    assert(unconfirmedManual.status === 400, 'Manual weekly run rejects requests missing confirmed: true (400)');
  } finally {
    server.close();
  }

  // 5. Security & Vercel Deployment Checks
  console.log('\n--- 5. Secret Hygiene & Production Compatibility Checks ---');
  const vercelCfg = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'vercel.json'), 'utf8'));
  const hasEntryApi = fs.existsSync(path.join(process.cwd(), 'api', 'index.js'));
  const hasIncludedServerFiles = vercelCfg.functions?.['api/index.js']?.includeFiles === 'server/**';
  const spaRewriteExcludesApi =
    Array.isArray(vercelCfg.rewrites) &&
    vercelCfg.rewrites.some((r) => r.source.includes('(?!api') && r.destination === '/index.html') &&
    vercelCfg.rewrites.some((r) => r.source === '/api/(.*)' && r.destination === '/api/index?__fg_path=$1');
  assert(
    hasEntryApi && hasIncludedServerFiles && spaRewriteExcludesApi,
    'vercel.json and api/index.js route /api/* cleanly via ?__fg_path=$1 without stripping subpaths'
  );
  const srcFiles = fs.readdirSync(path.join(process.cwd(), 'src'), { recursive: true });
  const leakedViteSecret = srcFiles.some((rel) => {
    const p = path.join(process.cwd(), 'src', String(rel));
    if (!fs.statSync(p).isFile()) return false;
    const text = fs.readFileSync(p, 'utf8');
    return text.includes('VITE_WEEKLY_REPORT') || text.includes('WEEKLY_REPORT_HMAC_SECRET') || text.includes('SUPABASE_SERVICE_ROLE_KEY');
  });
  assert(!leakedViteSecret, 'Private HMAC and Supabase service-role secrets never appear in frontend browser src/ files');

  const gasFiles = ['Code.gs', 'appsscript.json', 'README.md'];
  const gasLeak = gasFiles.some((f) =>
    fs.readFileSync(path.join(process.cwd(), 'google-apps-script', f), 'utf8').includes('SUPABASE_SERVICE_ROLE_KEY')
  );
  assert(!gasLeak, 'Supabase service-role key never appears in Google Apps Script directory');

  // Verify prepareWeeklyReportRun direct helper cleanly handles dryRunMode allowlist
  const dryRepo = createWeeklyRepo({
    memoryStore: {
      config: { enabled: true, dryRunMode: true, testRecipientEmail: 'fac.phy@college.edu' },
    },
  });
  const dryRes = await prepareWeeklyReportRun({
    repo: dryRepo,
    sourceData: sampleSource,
    triggerType: 'scheduled',
    referenceDate: monIst,
  });
  assert(dryRes.ok && dryRes.inserted === 1, 'Dry-run mode restricts prepared jobs solely to testRecipientEmail allowlist');

  // Verify live loadAutomationSourceData() executes cleanly against Supabase without method errors
  const liveSource = await loadAutomationSourceData({});
  assert(
    Array.isArray(liveSource.documents) && Array.isArray(liveSource.users) && Array.isArray(liveSource.logs),
    'loadAutomationSourceData() resolves live Supabase documents, users, logs, and settings cleanly'
  );

  console.log('\n=============================================================');
  console.log(`🎉 WEEKLY AUTOMATION TESTS COMPLETED: ${passed}/${passed} PASSED`);
  console.log('=============================================================\n');
}

runSuite().catch((err) => {
  console.error('\n❌ WEEKLY AUTOMATION TEST SUITE FAILED:', err);
  process.exit(1);
});
