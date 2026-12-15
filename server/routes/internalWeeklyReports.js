/**
 * LAYER 2 — INTERNAL HMAC-PROTECTED WEEKLY REPORT WORKER ROUTES
 * Called exclusively by Google Apps Script using HMAC-SHA256 signatures.
 * Never exposes Supabase service-role credentials or raw private logs.
 */

import express from 'express';
import { requireWeeklyHmacAuth } from '../lib/hmacAuth.js';
import { weeklyRepo as defaultWeeklyRepo } from '../lib/supabaseWeeklyRepo.js';
import {
  loadAutomationSourceData,
  prepareWeeklyReportRun,
  prepareSingleTestEmailJob,
} from '../lib/weeklyReportAutomation.js';
import { supabaseRepo } from '../lib/supabaseRepo.js';

export function createInternalWeeklyReportsRouter({
  database = {},
  repo = defaultWeeklyRepo,
  sourceLoader = null,
} = {}) {
  const router = express.Router();

  const resolveAppBaseUrl = (req) => {
    if (process.env.APP_URL) return process.env.APP_URL.replace(/\/+$/, '');
    const host = req.get('host') || 'localhost:3000';
    const proto = req.get('x-forwarded-proto')?.split(',')[0].trim() || req.protocol || 'https';
    return `${proto}://${host}`;
  };

  const getSource = async () =>
    typeof sourceLoader === 'function'
      ? sourceLoader()
      : loadAutomationSourceData(database);

  // 1. Prepare weekly report run for previous completed Monday-Sunday (IST)
  router.post('/prepare', requireWeeklyHmacAuth('prepare_run'), async (req, res) => {
    try {
      const { triggerType = 'scheduled', triggeredBy = 'apps_script', forceManual = false } =
        req.body || {};
      const sourceData = await getSource();
      const result = await prepareWeeklyReportRun({
        repo,
        sourceData,
        triggerType: triggerType === 'manual' ? 'manual' : 'scheduled',
        triggeredBy,
        forceManual: Boolean(forceManual),
        appBaseUrl: resolveAppBaseUrl(req),
      });

      if (result.migrationRequired) {
        return res.status(503).json({
          success: false,
          code: 'MIGRATION_REQUIRED',
          message: result.message,
        });
      }
      if (!result.ok) {
        return res.status(400).json({ success: false, message: result.error || 'Could not prepare weekly run.' });
      }

      return res.json({
        success: true,
        skipped: Boolean(result.skipped),
        alreadyCompleted: Boolean(result.alreadyCompleted),
        reason: result.reason || null,
        message: result.message || 'Weekly run ready.',
        run: result.run || null,
        inserted: result.inserted || 0,
        deduplicated: result.deduplicated || 0,
      });
    } catch (err) {
      return res.status(500).json({ success: false, message: err.message || 'Internal preparation error.' });
    }
  });

  // 2. Atomically claim next safe batch respecting Google Mail daily quota
  router.post('/claim-batch', requireWeeklyHmacAuth('claim_batch'), async (req, res) => {
    try {
      const { runId, batchSize, workerId = 'apps_script', remainingQuota } = req.body || {};
      const cfgRes = await repo.getConfig();
      if (cfgRes.migrationRequired) {
        return res.status(503).json({ success: false, code: 'MIGRATION_REQUIRED', message: 'Migration 004 required.' });
      }
      const config = cfgRes.config;

      let targetRunId = runId;
      if (!targetRunId) {
        const runsRes = await repo.listRuns(10);
        const activeRun = (runsRes.runs || []).find(
          (r) =>
            (r.status === 'pending' || r.status === 'in_progress' || r.status === 'partial_quota_paused') &&
            Number(r.pendingCount || 0) > 0
        );
        if (!activeRun) {
          return res.json({ success: true, jobs: [], hasMore: false, quotaExhausted: false });
        }
        targetRunId = activeRun.id;
      }

      const parsedQuota =
        remainingQuota === undefined || remainingQuota === null
          ? 100
          : Math.max(0, Number(remainingQuota) || 0);

      await repo.updateConfig(
        {
          lastQuotaRemaining: parsedQuota,
          lastQuotaCheckedAt: new Date().toISOString(),
        },
        workerId
      );

      if (parsedQuota <= 0) {
        const paused = await repo.markRunPausedForQuota(
          targetRunId,
          0,
          'Daily Google Mail quota exhausted; unsent jobs remain queued safely.'
        );
        return res.json({
          success: true,
          runId: targetRunId,
          run: paused.run,
          jobs: [],
          hasMore: true,
          quotaExhausted: true,
          message: 'Gmail daily recipient quota exhausted; remaining jobs stay queued.',
        });
      }

      const requestedBatch = Math.max(1, Math.min(25, Number(batchSize || config.batchSize || 15)));
      const effectiveLimit = Math.min(requestedBatch, parsedQuota);

      const claimRes = await repo.claimBatch({
        runId: targetRunId,
        limit: effectiveLimit,
        workerId,
        leaseSeconds: 180,
      });

      if (!claimRes.ok) {
        return res.status(500).json({ success: false, message: claimRes.error || 'Failed to claim email batch.' });
      }

      const safeJobs = claimRes.jobs.map((j) => {
        const rendered = j.reportSnapshot?.renderedEmail || {};
        return {
          id: j.id,
          runId: j.runId,
          claimToken: j.claimToken,
          recipientEmail: j.recipientEmail,
          recipientName: j.recipientName,
          recipientRole: j.recipientRole,
          subject: j.subject,
          htmlBody: rendered.html || '',
          textBody: rendered.text || '',
          attempts: j.attempts,
        };
      });

      const refreshedRun = await repo.refreshRunCounters(targetRunId);
      const pendingRemaining = Number(refreshedRun?.run?.pendingCount || 0);

      return res.json({
        success: true,
        runId: targetRunId,
        jobs: safeJobs,
        hasMore: pendingRemaining > 0,
        pendingRemaining,
        quotaExhausted: false,
      });
    } catch (err) {
      return res.status(500).json({ success: false, message: err.message || 'Batch claim error.' });
    }
  });

  // 3. Record MailApp submission result or ambiguous state
  router.post('/record-result', requireWeeklyHmacAuth('record_result'), async (req, res) => {
    try {
      const {
        jobId,
        claimToken,
        status,
        workerId = 'apps_script',
        errorCode = '',
        errorMessage = '',
        quotaRemaining = null,
      } = req.body || {};

      if (!jobId || !status) {
        return res.status(400).json({ success: false, message: 'jobId and status are required.' });
      }

      const recRes = await repo.recordJobResult({
        jobId,
        claimToken,
        status,
        workerId,
        errorCode,
        errorMessage,
        quotaRemaining,
      });

      if (!recRes.ok) {
        const httpCode = recRes.code === 'NOT_FOUND' ? 404 : recRes.code === 'CLAIM_MISMATCH' ? 409 : 400;
        return res.status(httpCode).json({ success: false, message: recRes.error });
      }

      const configPatch = {
        lastExecutionAt: new Date().toISOString(),
      };
      if (quotaRemaining !== null && quotaRemaining !== undefined) {
        configPatch.lastQuotaRemaining = Number(quotaRemaining);
        configPatch.lastQuotaCheckedAt = new Date().toISOString();
      }
      if (status === 'submitted_to_gmail' && recRes.run?.status === 'completed') {
        configPatch.lastSuccessfulRunAt = new Date().toISOString();
        configPatch.lastError = '';
      } else if (status === 'failed' || status === 'needs_review') {
        configPatch.lastError = String(errorMessage || `Job marked ${status}`).slice(0, 300);
      }

      await repo.updateConfig(configPatch, workerId);

      if (status === 'submitted_to_gmail' || status === 'failed' || status === 'needs_review') {
        if (supabaseRepo.isReady()) {
          await supabaseRepo.addAuditLog({
            actorName: workerId,
            actorRole: 'admin',
            action:
              status === 'submitted_to_gmail'
                ? 'Submitted weekly report to Gmail'
                : status === 'needs_review'
                ? 'Weekly report job flagged needs_review'
                : 'Weekly report submission failed',
            item: recRes.job?.recipientRole || 'weekly_email',
            resource: 'Weekly Email Automation',
            outcome: status === 'submitted_to_gmail' ? 'Success' : 'Flagged',
            details: {
              jobId,
              runId: recRes.job?.runId,
              status,
              errorCode: errorCode || undefined,
            },
          });
        }
      }

      return res.json({
        success: true,
        alreadyFinalized: Boolean(recRes.alreadyFinalized),
        jobStatus: recRes.job?.status,
        run: recRes.run || null,
      });
    } catch (err) {
      return res.status(500).json({ success: false, message: err.message || 'Result recording error.' });
    }
  });

  // 4. Execution status summary for Apps Script & health inspection
  router.get('/status', requireWeeklyHmacAuth('get_status'), async (_req, res) => {
    try {
      const cfgRes = await repo.getConfig();
      if (cfgRes.migrationRequired) {
        return res.status(503).json({ success: false, code: 'MIGRATION_REQUIRED', message: 'Migration 004 required.' });
      }
      const runsRes = await repo.listRuns(5);
      const runs = runsRes.runs || [];
      const latestRun = runs[0] || null;
      const pendingRun =
        runs.find(
          (r) =>
            (r.status === 'pending' || r.status === 'in_progress' || r.status === 'partial_quota_paused') &&
            Number(r.pendingCount || 0) > 0
        ) || null;

      return res.json({
        success: true,
        config: {
          enabled: cfgRes.config.enabled,
          timezone: cfgRes.config.timezone,
          scheduleDay: cfgRes.config.scheduleDay,
          scheduleHourIst: cfgRes.config.scheduleHourIst,
          batchSize: cfgRes.config.batchSize,
          dryRunMode: cfgRes.config.dryRunMode,
          lastExecutionAt: cfgRes.config.lastExecutionAt,
          lastSuccessfulRunAt: cfgRes.config.lastSuccessfulRunAt,
          lastQuotaRemaining: cfgRes.config.lastQuotaRemaining,
          lastError: cfgRes.config.lastError,
        },
        latestRun,
        pendingRun,
      });
    } catch (err) {
      return res.status(500).json({ success: false, message: err.message || 'Status fetch error.' });
    }
  });

  // 5. Safe single-recipient test email preparation for Apps Script verification
  router.post('/test', requireWeeklyHmacAuth('test_report'), async (req, res) => {
    try {
      const cfgRes = await repo.getConfig();
      if (cfgRes.migrationRequired) {
        return res.status(503).json({ success: false, code: 'MIGRATION_REQUIRED', message: 'Migration 004 required.' });
      }
      const requestedEmail = (req.body?.testEmail || cfgRes.config.testRecipientEmail || '').trim().toLowerCase();
      if (!requestedEmail) {
        return res.status(400).json({
          success: false,
          message: 'No test recipient email configured. Set one in Admin Weekly Email Reports or pass testEmail.',
        });
      }

      const sourceData = await getSource();
      const testRes = await prepareSingleTestEmailJob({
        repo,
        sourceData,
        testEmail: requestedEmail,
        triggeredBy: 'apps_script_test',
        appBaseUrl: resolveAppBaseUrl(req),
      });

      if (!testRes.ok) {
        return res.status(400).json({ success: false, message: testRes.error });
      }

      // Immediately claim the 1 test job so Apps Script can send via MailApp in a single roundtrip
      const claimRes = await repo.claimBatch({
        runId: testRes.run.id,
        limit: 1,
        workerId: 'apps_script_test',
        leaseSeconds: 180,
      });

      const job = claimRes.jobs?.[0] || null;
      return res.json({
        success: true,
        run: testRes.run,
        job: job
          ? {
              id: job.id,
              claimToken: job.claimToken,
              recipientEmail: job.recipientEmail,
              subject: job.subject,
              htmlBody: testRes.emailPreview.html,
              textBody: testRes.emailPreview.text,
            }
          : null,
      });
    } catch (err) {
      return res.status(500).json({ success: false, message: err.message || 'Test report failed.' });
    }
  });

  return router;
}

export default createInternalWeeklyReportsRouter;
