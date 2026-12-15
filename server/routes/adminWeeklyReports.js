/**
 * LAYER 2 — ADMIN WEEKLY EMAIL AUTOMATION API ROUTES
 * Exposes configuration, run history, queue inspection, safe sample preview,
 * single-recipient test queuing, and explicitly confirmed manual run preparation.
 * Strictly blocks Faculty (403); restricts settings & dispatch mutations to Full Admin.
 */

import express from 'express';
import {
  resolveVerifiedUserFromRequest,
  isAdminOrHod,
  isFullAdmin,
} from '../lib/sessionAuth.js';
import { supabaseRepo } from '../lib/supabaseRepo.js';
import { weeklyRepo as defaultWeeklyRepo } from '../lib/supabaseWeeklyRepo.js';
import {
  getCompletedWeekRangeIst,
  filterEligibleWeeklyRecipients,
  buildRoleScopedReportPayload,
  loadAutomationSourceData,
  prepareWeeklyReportRun,
  prepareSingleTestEmailJob,
} from '../lib/weeklyReportAutomation.js';
import { generateRoleWeeklyReportEmail } from '../lib/weeklyReportEmail.js';

export function createAdminWeeklyReportsRouter({
  database = {},
  revokedTokens = null,
  repo = defaultWeeklyRepo,
} = {}) {
  const router = express.Router();

  const resolveAppBaseUrl = (req) => {
    if (process.env.APP_URL) return process.env.APP_URL.replace(/\/+$/, '');
    const host = req.get('host') || 'localhost:3000';
    const proto = req.get('x-forwarded-proto')?.split(',')[0].trim() || req.protocol || 'https';
    return `${proto}://${host}`;
  };

  async function requireAdminFamily(req, res, { requireFull = false } = {}) {
    const user = await resolveVerifiedUserFromRequest(req, {
      supabaseRepo,
      database,
      revokedTokens,
    });
    if (!user) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return null;
    }
    if (!isAdminOrHod(user)) {
      res.status(403).json({ success: false, message: 'Administrator authorization required.' });
      return null;
    }
    if (requireFull && !isFullAdmin(user)) {
      res.status(403).json({
        success: false,
        message: 'Only Full Institutional Administrators can modify weekly email automation settings or trigger dispatches.',
      });
      return null;
    }
    return user;
  }

  // 1. Overview: configuration, eligible counts, run history, and individual job statuses
  router.get('/overview', async (req, res) => {
    const user = await requireAdminFamily(req, res);
    if (!user) return;

    const [cfgRes, runsRes, sourceData] = await Promise.all([
      repo.getConfig(),
      repo.listRuns(15),
      loadAutomationSourceData(database),
    ]);

    const migrationRequired = Boolean(cfgRes.migrationRequired || runsRes.migrationRequired);
    const config = cfgRes.config;
    const runs = runsRes.runs || [];
    const latestRun = runs[0] || null;
    const selectedRunId = (req.query.runId || latestRun?.id || '').trim();
    const jobsRes = selectedRunId ? await repo.listJobsForRun(selectedRunId, 100) : { ok: true, jobs: [] };

    const eligibleUsers = filterEligibleWeeklyRecipients(sourceData.users || [], config);
    const nextPeriod = getCompletedWeekRangeIst(new Date(), 0);
    const hmacConfigured = Boolean(
      process.env.WEEKLY_REPORT_HMAC_SECRET && process.env.WEEKLY_REPORT_HMAC_SECRET.trim().length >= 16
    );

    const sanitizedJobs = (jobsRes.jobs || []).map((j) => ({
      id: j.id,
      runId: j.runId,
      recipientEmail: j.recipientEmail,
      recipientName: j.recipientName,
      recipientRole: j.recipientRole,
      recipientDepartment: j.recipientDepartment,
      status: j.status,
      attempts: j.attempts,
      errorCode: j.errorCode,
      errorMessage: j.errorMessage,
      submittedAt: j.submittedAt,
      updatedAt: j.updatedAt,
    }));

    return res.json({
      success: true,
      canManage: isFullAdmin(user),
      migrationRequired,
      hmacConfigured,
      config,
      scheduleSummary: {
        day: config.scheduleDay || 'Monday',
        approximateTimeIst: '8:00 AM',
        timezone: config.timezone || 'Asia/Kolkata',
        reportingPeriod: nextPeriod.periodLabel,
        periodKey: nextPeriod.periodKey,
      },
      eligibleSummary: {
        totalEligible: eligibleUsers.length,
        admins: eligibleUsers.filter((u) => u.role === 'admin').length,
        hods: eligibleUsers.filter((u) => u.role === 'head_of_dept').length,
        faculty: eligibleUsers.filter((u) => u.role === 'faculty').length,
      },
      latestRun,
      runs,
      jobs: sanitizedJobs,
    });
  });

  // 2. Update Weekly Email Reports configuration (Full Admin only)
  router.put('/config', async (req, res) => {
    const user = await requireAdminFamily(req, res, { requireFull: true });
    if (!user) return;

    const {
      enabled,
      includeAdminReports,
      includeHodReports,
      includeFacultyReports,
      batchSize,
      testRecipientEmail,
      dryRunMode,
    } = req.body || {};

    const updateRes = await repo.updateConfig(
      {
        enabled,
        includeAdminReports,
        includeHodReports,
        includeFacultyReports,
        batchSize,
        testRecipientEmail,
        dryRunMode,
      },
      user.email
    );

    if (updateRes.migrationRequired) {
      return res.status(503).json({
        success: false,
        migrationRequired: true,
        message: 'Run supabase/migrations/004_weekly_email_automation.sql in Supabase SQL Editor first.',
      });
    }
    if (!updateRes.ok) {
      return res.status(400).json({ success: false, message: updateRes.error || 'Could not update configuration.' });
    }

    if (supabaseRepo.isReady()) {
      await supabaseRepo.addAuditLog({
        actorId: user.id,
        actorName: user.name,
        actorEmail: user.email,
        actorRole: user.role,
        action: 'Updated weekly email settings',
        item: updateRes.config.enabled ? 'Automation Enabled' : 'Automation Paused',
        resource: 'Weekly Email Automation',
        outcome: 'Success',
        details: {
          enabled: updateRes.config.enabled,
          includeAdminReports: updateRes.config.includeAdminReports,
          includeHodReports: updateRes.config.includeHodReports,
          includeFacultyReports: updateRes.config.includeFacultyReports,
          batchSize: updateRes.config.batchSize,
          dryRunMode: updateRes.config.dryRunMode,
        },
      });
    }

    return res.json({ success: true, config: updateRes.config });
  });

  // 3. Preview live role-specific HTML sample report (strictly scoped for HODs)
  router.get('/preview', async (req, res) => {
    const user = await requireAdminFamily(req, res);
    if (!user) return;

    const requestedRole = String(req.query.role || user.role || 'admin');
    // HODs may only preview HOD or Faculty scope inside their assigned department
    const effectiveRole =
      !isFullAdmin(user) && requestedRole === 'admin'
        ? 'head_of_dept'
        : ['admin', 'head_of_dept', 'faculty'].includes(requestedRole)
        ? requestedRole
        : 'faculty';

    const sourceData = await loadAutomationSourceData(database);
    const range = getCompletedWeekRangeIst(new Date(), 0);
    const sampleUser =
      effectiveRole === user.role
        ? user
        : (sourceData.users || []).find(
            (u) =>
              u.role === effectiveRole &&
              (isFullAdmin(user) || u.department === user.department)
          ) || {
            ...user,
            role: effectiveRole,
          };

    const payload = buildRoleScopedReportPayload(sampleUser, range, sourceData);
    const rendered = generateRoleWeeklyReportEmail({
      user: sampleUser,
      role: effectiveRole,
      reportPayload: payload,
      appBaseUrl: resolveAppBaseUrl(req),
      isTest: false,
    });

    return res.json({
      success: true,
      role: effectiveRole,
      recipientEmail: sampleUser.email,
      periodLabel: range.periodLabel,
      subject: rendered.subject,
      html: rendered.html,
    });
  });

  // 4. Queue a single-recipient safe test email (never sends institution-wide!)
  router.post('/test-prepare', async (req, res) => {
    const user = await requireAdminFamily(req, res, { requireFull: true });
    if (!user) return;

    const cfgRes = await repo.getConfig();
    if (cfgRes.migrationRequired) {
      return res.status(503).json({
        success: false,
        migrationRequired: true,
        message: 'Run supabase/migrations/004_weekly_email_automation.sql in Supabase SQL Editor first.',
      });
    }

    const targetEmail = (req.body?.testEmail || cfgRes.config.testRecipientEmail || user.email || '')
      .trim()
      .toLowerCase();

    const sourceData = await loadAutomationSourceData(database);
    const testRes = await prepareSingleTestEmailJob({
      repo,
      sourceData,
      testEmail: targetEmail,
      triggeredBy: user.email,
      appBaseUrl: resolveAppBaseUrl(req),
    });

    if (!testRes.ok) {
      return res.status(400).json({ success: false, message: testRes.error || 'Could not queue test email.' });
    }

    return res.json({
      success: true,
      message: `Single-recipient test report queued for ${targetEmail}. Run sendTestWeeklyReport() in Google Apps Script to submit it via MailApp.`,
      run: testRes.run,
      preview: testRes.emailPreview,
    });
  });

  // 5. Manually confirmed weekly run preparation (enqueues pending jobs for Apps Script processing)
  router.post('/run-manual', async (req, res) => {
    const user = await requireAdminFamily(req, res, { requireFull: true });
    if (!user) return;

    if (req.body?.confirmed !== true) {
      return res.status(400).json({
        success: false,
        message: 'Explicit confirmation is required before preparing a manual weekly report run.',
      });
    }

    const sourceData = await loadAutomationSourceData(database);
    const runRes = await prepareWeeklyReportRun({
      repo,
      sourceData,
      triggerType: 'manual',
      triggeredBy: user.email,
      forceManual: true,
      appBaseUrl: resolveAppBaseUrl(req),
    });

    if (runRes.migrationRequired) {
      return res.status(503).json({
        success: false,
        migrationRequired: true,
        message: 'Run supabase/migrations/004_weekly_email_automation.sql in Supabase SQL Editor first.',
      });
    }
    if (!runRes.ok) {
      return res.status(400).json({ success: false, message: runRes.error || 'Could not queue weekly report run.' });
    }

    return res.json({
      success: true,
      message: `Prepared manual run (${runRes.inserted} job(s) queued, ${runRes.deduplicated} deduplicated). Google Apps Script will submit batches via MailApp.`,
      run: runRes.run,
      inserted: runRes.inserted,
      deduplicated: runRes.deduplicated,
    });
  });

  return router;
}

export default createAdminWeeklyReportsRouter;
