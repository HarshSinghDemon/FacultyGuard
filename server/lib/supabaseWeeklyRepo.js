/**
 * LAYER 4 — DURABLE WEEKLY EMAIL AUTOMATION REPOSITORY
 * Manages weekly_report_config, weekly_report_runs, weekly_email_jobs,
 * and weekly_email_attempts in Supabase Postgres, with an explicit isolated
 * in-memory backend available for deterministic unit/integration testing.
 */

import crypto from 'crypto';
import { supabaseClient } from './supabase.js';

function isMissingWeeklyTable(error) {
  const msg = (error?.message || '').toLowerCase();
  return (
    msg.includes('does not exist') ||
    msg.includes('schema cache') ||
    msg.includes('could not find the')
  );
}

const DEFAULT_CONFIG = {
  id: 'default',
  enabled: false,
  scheduleDay: 'Monday',
  scheduleHourIst: 8,
  timezone: 'Asia/Kolkata',
  includeAdminReports: true,
  includeHodReports: true,
  includeFacultyReports: true,
  batchSize: 15,
  testRecipientEmail: '',
  dryRunMode: false,
  lastExecutionAt: null,
  lastSuccessfulRunAt: null,
  lastQuotaRemaining: null,
  lastQuotaCheckedAt: null,
  lastError: '',
  updatedBy: null,
  updatedAt: new Date().toISOString(),
};

function mapConfigRow(row) {
  if (!row) return { ...DEFAULT_CONFIG };
  return {
    id: row.id || 'default',
    enabled: Boolean(row.enabled),
    scheduleDay: row.schedule_day || 'Monday',
    scheduleHourIst: Number(row.schedule_hour_ist ?? 8),
    timezone: row.timezone || 'Asia/Kolkata',
    includeAdminReports: row.include_admin_reports !== false,
    includeHodReports: row.include_hod_reports !== false,
    includeFacultyReports: row.include_faculty_reports !== false,
    batchSize: Number(row.batch_size || 15),
    testRecipientEmail: row.test_recipient_email || '',
    dryRunMode: Boolean(row.dry_run_mode),
    lastExecutionAt: row.last_execution_at || null,
    lastSuccessfulRunAt: row.last_successful_run_at || null,
    lastQuotaRemaining:
      row.last_quota_remaining === null || row.last_quota_remaining === undefined
        ? null
        : Number(row.last_quota_remaining),
    lastQuotaCheckedAt: row.last_quota_checked_at || null,
    lastError: row.last_error || '',
    updatedBy: row.updated_by || null,
    updatedAt: row.updated_at || null,
  };
}

function mapRunRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    periodKey: row.period_key,
    periodStart: row.period_start,
    periodEnd: row.period_end,
    periodLabel: row.period_label,
    triggerType: row.trigger_type,
    status: row.status,
    triggeredBy: row.triggered_by,
    totalEligible: Number(row.total_eligible || 0),
    submittedCount: Number(row.submitted_count || 0),
    failedCount: Number(row.failed_count || 0),
    pendingCount: Number(row.pending_count || 0),
    needsReviewCount: Number(row.needs_review_count || 0),
    quotaRemaining:
      row.quota_remaining === null || row.quota_remaining === undefined
        ? null
        : Number(row.quota_remaining),
    lastError: row.last_error || '',
    startedAt: row.started_at,
    completedAt: row.completed_at || null,
  };
}

function mapJobRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    runId: row.run_id,
    periodKey: row.period_key,
    recipientId: row.recipient_id || null,
    recipientEmail: row.recipient_email,
    recipientName: row.recipient_name || '',
    recipientRole: row.recipient_role,
    recipientDepartment: row.recipient_department || '',
    status: row.status,
    claimToken: row.claim_token || null,
    claimedBy: row.claimed_by || null,
    claimedAt: row.claimed_at || null,
    claimExpiresAt: row.claim_expires_at || null,
    attempts: Number(row.attempts || 0),
    subject: row.subject,
    reportSnapshot: row.report_snapshot || {},
    errorCode: row.error_code || '',
    errorMessage: row.error_message || '',
    submittedAt: row.submitted_at || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Creates a repository instance backed by Supabase Postgres,
 * or an in-memory transactional store when `memoryStore` is supplied for testing.
 */
export function createWeeklyRepo({ client = supabaseClient, memoryStore = null } = {}) {
  const mem = memoryStore
    ? {
        config: { ...DEFAULT_CONFIG, ...(memoryStore.config || {}) },
        runs: memoryStore.runs || [],
        jobs: memoryStore.jobs || [],
        attempts: memoryStore.attempts || [],
        claimingLock: false,
      }
    : null;

  async function refreshRunCountsMem(runId) {
    const run = mem.runs.find((r) => r.id === runId);
    if (!run) return null;
    const jobs = mem.jobs.filter((j) => j.runId === runId);
    run.totalEligible = jobs.length;
    run.submittedCount = jobs.filter((j) => j.status === 'submitted_to_gmail').length;
    run.failedCount = jobs.filter((j) => j.status === 'failed').length;
    run.needsReviewCount = jobs.filter((j) => j.status === 'needs_review').length;
    run.pendingCount = jobs.filter((j) =>
      j.status === 'pending' || j.status === 'claimed' || j.status === 'sending'
    ).length;

    if (jobs.length === 0 || run.pendingCount === 0) {
      if (run.status !== 'partial_quota_paused') {
        run.status =
          run.failedCount > 0 && run.submittedCount === 0 && run.needsReviewCount === 0
            ? 'failed'
            : 'completed';
        run.completedAt = run.completedAt || new Date().toISOString();
      }
    } else if (run.status === 'pending') {
      run.status = 'in_progress';
    }
    return { ...run };
  }

  return {
    isMemoryMode() {
      return Boolean(mem);
    },

    async getConfig() {
      if (mem) return { ok: true, config: { ...mem.config } };
      if (!client) return { ok: false, reason: 'NOT_CONFIGURED', config: { ...DEFAULT_CONFIG } };

      const { data, error } = await client
        .from('weekly_report_config')
        .select('*')
        .eq('id', 'default')
        .maybeSingle();

      if (error) {
        if (isMissingWeeklyTable(error)) {
          return { ok: false, migrationRequired: true, config: { ...DEFAULT_CONFIG } };
        }
        return { ok: false, error: error.message, config: { ...DEFAULT_CONFIG } };
      }

      if (!data) {
        await client.from('weekly_report_config').insert({ id: 'default' }).select().maybeSingle();
        return { ok: true, config: { ...DEFAULT_CONFIG } };
      }
      return { ok: true, config: mapConfigRow(data) };
    },

    async updateConfig(patch = {}, actorEmail = 'admin') {
      if (mem) {
        mem.config = {
          ...mem.config,
          ...patch,
          updatedBy: actorEmail,
          updatedAt: new Date().toISOString(),
        };
        return { ok: true, config: { ...mem.config } };
      }
      if (!client) return { ok: false, reason: 'NOT_CONFIGURED' };

      const payload = {
        id: 'default',
        updated_by: actorEmail,
        updated_at: new Date().toISOString(),
      };
      if (patch.enabled !== undefined) payload.enabled = Boolean(patch.enabled);
      if (patch.includeAdminReports !== undefined) payload.include_admin_reports = Boolean(patch.includeAdminReports);
      if (patch.includeHodReports !== undefined) payload.include_hod_reports = Boolean(patch.includeHodReports);
      if (patch.includeFacultyReports !== undefined) payload.include_faculty_reports = Boolean(patch.includeFacultyReports);
      if (patch.batchSize !== undefined) {
        payload.batch_size = Math.max(1, Math.min(50, Number(patch.batchSize) || 15));
      }
      if (patch.testRecipientEmail !== undefined) {
        payload.test_recipient_email = String(patch.testRecipientEmail || '').trim().toLowerCase();
      }
      if (patch.dryRunMode !== undefined) payload.dry_run_mode = Boolean(patch.dryRunMode);
      if (patch.lastExecutionAt !== undefined) payload.last_execution_at = patch.lastExecutionAt;
      if (patch.lastSuccessfulRunAt !== undefined) payload.last_successful_run_at = patch.lastSuccessfulRunAt;
      if (patch.lastQuotaRemaining !== undefined) payload.last_quota_remaining = patch.lastQuotaRemaining;
      if (patch.lastQuotaCheckedAt !== undefined) payload.last_quota_checked_at = patch.lastQuotaCheckedAt;
      if (patch.lastError !== undefined) payload.last_error = String(patch.lastError || '').slice(0, 500);

      const { data, error } = await client
        .from('weekly_report_config')
        .upsert(payload, { onConflict: 'id' })
        .select('*')
        .single();

      if (error) {
        if (isMissingWeeklyTable(error)) {
          return { ok: false, migrationRequired: true, error: 'Migration 004 required.' };
        }
        return { ok: false, error: error.message };
      }
      return { ok: true, config: mapConfigRow(data) };
    },

    async findScheduledRunByPeriod(periodKey) {
      if (mem) {
        const hit = mem.runs.find((r) => r.periodKey === periodKey && r.triggerType === 'scheduled');
        return { ok: true, run: hit ? { ...hit } : null };
      }
      if (!client) return { ok: false, run: null };
      const { data, error } = await client
        .from('weekly_report_runs')
        .select('*')
        .eq('period_key', periodKey)
        .eq('trigger_type', 'scheduled')
        .maybeSingle();
      if (error) {
        if (isMissingWeeklyTable(error)) return { ok: false, migrationRequired: true, run: null };
        return { ok: false, error: error.message, run: null };
      }
      return { ok: true, run: mapRunRow(data) };
    },

    async createOrGetRun({
      periodKey,
      periodStart,
      periodEnd,
      periodLabel,
      triggerType = 'scheduled',
      triggeredBy = 'apps_script',
    }) {
      if (mem) {
        if (triggerType === 'scheduled') {
          const existing = mem.runs.find(
            (r) => r.periodKey === periodKey && r.triggerType === 'scheduled'
          );
          if (existing) return { ok: true, existing: true, run: { ...existing } };
        }
        const run = {
          id: crypto.randomUUID(),
          periodKey,
          periodStart,
          periodEnd,
          periodLabel,
          triggerType,
          status: 'pending',
          triggeredBy,
          totalEligible: 0,
          submittedCount: 0,
          failedCount: 0,
          pendingCount: 0,
          needsReviewCount: 0,
          quotaRemaining: null,
          lastError: '',
          startedAt: new Date().toISOString(),
          completedAt: null,
        };
        mem.runs.unshift(run);
        return { ok: true, existing: false, run: { ...run } };
      }

      if (!client) return { ok: false, reason: 'NOT_CONFIGURED' };

      if (triggerType === 'scheduled') {
        const existing = await this.findScheduledRunByPeriod(periodKey);
        if (existing.migrationRequired) return existing;
        if (existing.run) return { ok: true, existing: true, run: existing.run };
      }

      const { data, error } = await client
        .from('weekly_report_runs')
        .insert({
          period_key: periodKey,
          period_start: periodStart,
          period_end: periodEnd,
          period_label: periodLabel,
          trigger_type: triggerType,
          status: 'pending',
          triggered_by: triggeredBy,
        })
        .select('*')
        .single();

      if (error) {
        if (error.code === '23505' && triggerType === 'scheduled') {
          const retry = await this.findScheduledRunByPeriod(periodKey);
          if (retry.run) return { ok: true, existing: true, run: retry.run };
        }
        if (isMissingWeeklyTable(error)) return { ok: false, migrationRequired: true, error: error.message };
        return { ok: false, error: error.message };
      }
      return { ok: true, existing: false, run: mapRunRow(data) };
    },

    async enqueueJobs(runId, jobsList = []) {
      if (mem) {
        let inserted = 0;
        let deduplicated = 0;
        for (const j of jobsList) {
          const emailLower = j.recipientEmail.toLowerCase();
          const exists = mem.jobs.some(
            (x) => x.periodKey === j.periodKey && x.recipientEmail.toLowerCase() === emailLower
          );
          if (exists) {
            deduplicated += 1;
            continue;
          }
          mem.jobs.push({
            id: crypto.randomUUID(),
            runId,
            periodKey: j.periodKey,
            recipientId: j.recipientId || null,
            recipientEmail: emailLower,
            recipientName: j.recipientName || '',
            recipientRole: j.recipientRole,
            recipientDepartment: j.recipientDepartment || '',
            status: 'pending',
            claimToken: null,
            claimedBy: null,
            claimedAt: null,
            claimExpiresAt: null,
            attempts: 0,
            subject: j.subject,
            reportSnapshot: j.reportSnapshot || {},
            errorCode: '',
            errorMessage: '',
            submittedAt: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
          inserted += 1;
        }
        const run = await refreshRunCountsMem(runId);
        return { ok: true, inserted, deduplicated, run };
      }

      if (!client) return { ok: false, reason: 'NOT_CONFIGURED' };
      if (jobsList.length === 0) {
        const run = await this.refreshRunCounters(runId);
        return { ok: true, inserted: 0, deduplicated: 0, run: run.run };
      }

      const rows = jobsList.map((j) => ({
        run_id: runId,
        period_key: j.periodKey,
        recipient_id: j.recipientId || null,
        recipient_email: j.recipientEmail.toLowerCase().trim(),
        recipient_name: j.recipientName || '',
        recipient_role: j.recipientRole,
        recipient_department: j.recipientDepartment || '',
        status: 'pending',
        subject: j.subject,
        report_snapshot: j.reportSnapshot || {},
      }));

      // Idempotent insert preserving unique (period_key, lower(recipient_email))
      let inserted = 0;
      let deduplicated = 0;
      for (const row of rows) {
        const { error } = await client.from('weekly_email_jobs').insert(row);
        if (!error) {
          inserted += 1;
        } else if (error.code === '23505') {
          deduplicated += 1;
        } else if (isMissingWeeklyTable(error)) {
          return { ok: false, migrationRequired: true, error: error.message };
        }
      }

      const refreshed = await this.refreshRunCounters(runId);
      return { ok: true, inserted, deduplicated, run: refreshed.run };
    },

    async claimBatch({ runId, limit = 15, workerId = 'apps_script', leaseSeconds = 180 }) {
      const safeLimit = Math.max(1, Math.min(50, Number(limit) || 15));
      const claimToken = `clm_${crypto.randomBytes(12).toString('hex')}`;

      if (mem) {
        // Atomic synchronous claim lock in JS event loop
        while (mem.claimingLock) {
          await new Promise((r) => setTimeout(r, 1));
        }
        mem.claimingLock = true;
        try {
          const nowMs = Date.now();
          const expiresIso = new Date(nowMs + Math.max(30, leaseSeconds) * 1000).toISOString();
          const eligible = mem.jobs
            .filter(
              (j) =>
                j.runId === runId &&
                (j.status === 'pending' ||
                  (j.status === 'claimed' &&
                    j.claimExpiresAt &&
                    new Date(j.claimExpiresAt).getTime() < nowMs))
            )
            .slice(0, safeLimit);

          const claimed = [];
          for (const job of eligible) {
            job.status = 'claimed';
            job.claimToken = claimToken;
            job.claimedBy = workerId;
            job.claimedAt = new Date(nowMs).toISOString();
            job.claimExpiresAt = expiresIso;
            job.attempts += 1;
            job.updatedAt = new Date(nowMs).toISOString();
            mem.attempts.push({
              id: crypto.randomUUID(),
              jobId: job.id,
              attemptNumber: job.attempts,
              workerId,
              outcome: 'claimed',
              errorMessage: '',
              createdAt: new Date(nowMs).toISOString(),
            });
            claimed.push({ ...job });
          }
          await refreshRunCountsMem(runId);
          return { ok: true, claimToken, jobs: claimed };
        } finally {
          mem.claimingLock = false;
        }
      }

      if (!client) return { ok: false, reason: 'NOT_CONFIGURED', jobs: [] };

      const { data, error } = await client.rpc('claim_weekly_email_batch', {
        p_run_id: runId,
        p_limit: safeLimit,
        p_worker_id: workerId,
        p_claim_token: claimToken,
        p_lease_seconds: leaseSeconds,
      });

      if (error) {
        if (isMissingWeeklyTable(error)) {
          return { ok: false, migrationRequired: true, jobs: [], error: error.message };
        }
        return { ok: false, jobs: [], error: error.message };
      }

      const jobs = (data || []).map(mapJobRow);
      if (jobs.length > 0) {
        await client.from('weekly_email_attempts').insert(
          jobs.map((j) => ({
            job_id: j.id,
            attempt_number: j.attempts,
            worker_id: workerId,
            outcome: 'claimed',
          }))
        );
      }

      await this.refreshRunCounters(runId);
      return { ok: true, claimToken, jobs };
    },

    async recordJobResult({
      jobId,
      claimToken,
      status,
      workerId = 'apps_script',
      errorCode = '',
      errorMessage = '',
      quotaRemaining = null,
    }) {
      const allowedStatuses = new Set(['sending', 'submitted_to_gmail', 'failed', 'needs_review']);
      if (!allowedStatuses.has(status)) {
        return { ok: false, error: `Invalid job status: ${status}` };
      }

      if (mem) {
        const job = mem.jobs.find((j) => j.id === jobId);
        if (!job) return { ok: false, code: 'NOT_FOUND', error: 'Job not found.' };
        if (job.claimToken && claimToken && job.claimToken !== claimToken) {
          return { ok: false, code: 'CLAIM_MISMATCH', error: 'Claim token mismatch.' };
        }
        if (job.status === 'submitted_to_gmail') {
          return { ok: true, alreadyFinalized: true, job: { ...job } };
        }
        job.status = status;
        job.errorCode = String(errorCode || '').slice(0, 80);
        job.errorMessage = String(errorMessage || '').slice(0, 400);
        job.updatedAt = new Date().toISOString();
        if (status === 'submitted_to_gmail') {
          job.submittedAt = new Date().toISOString();
          job.claimExpiresAt = null;
        }
        mem.attempts.push({
          id: crypto.randomUUID(),
          jobId: job.id,
          attemptNumber: job.attempts,
          workerId,
          outcome: status,
          errorMessage: job.errorMessage,
          quotaRemaining,
          createdAt: new Date().toISOString(),
        });
        const run = await refreshRunCountsMem(job.runId);
        return { ok: true, job: { ...job }, run };
      }

      if (!client) return { ok: false, reason: 'NOT_CONFIGURED' };

      const { data: existing, error: fetchErr } = await client
        .from('weekly_email_jobs')
        .select('*')
        .eq('id', jobId)
        .maybeSingle();

      if (fetchErr || !existing) {
        return { ok: false, code: 'NOT_FOUND', error: fetchErr?.message || 'Job not found.' };
      }
      if (existing.claim_token && claimToken && existing.claim_token !== claimToken) {
        return { ok: false, code: 'CLAIM_MISMATCH', error: 'Claim token mismatch.' };
      }
      if (existing.status === 'submitted_to_gmail') {
        return { ok: true, alreadyFinalized: true, job: mapJobRow(existing) };
      }

      const nowIso = new Date().toISOString();
      const updatePayload = {
        status,
        error_code: String(errorCode || '').slice(0, 80),
        error_message: String(errorMessage || '').slice(0, 400),
        updated_at: nowIso,
      };
      if (status === 'submitted_to_gmail') {
        updatePayload.submitted_at = nowIso;
        updatePayload.claim_expires_at = null;
      }

      const { data: updated, error: updateErr } = await client
        .from('weekly_email_jobs')
        .update(updatePayload)
        .eq('id', jobId)
        .select('*')
        .single();

      if (updateErr) {
        return { ok: false, error: updateErr.message };
      }

      await client.from('weekly_email_attempts').insert({
        job_id: jobId,
        attempt_number: Number(existing.attempts || 1),
        worker_id: workerId,
        outcome: status,
        error_message: String(errorMessage || '').slice(0, 400),
        quota_remaining:
          quotaRemaining === null || quotaRemaining === undefined ? null : Number(quotaRemaining),
      });

      const refreshed = await this.refreshRunCounters(existing.run_id);
      return { ok: true, job: mapJobRow(updated), run: refreshed.run };
    },

    async markRunPausedForQuota(runId, quotaRemaining = 0, note = '') {
      if (mem) {
        const run = mem.runs.find((r) => r.id === runId);
        if (run) {
          run.status = 'partial_quota_paused';
          run.quotaRemaining = quotaRemaining;
          run.lastError = note || 'Paused safely because daily Gmail quota was reached.';
        }
        return { ok: true, run: run ? { ...run } : null };
      }
      if (!client) return { ok: false };
      const { data, error } = await client
        .from('weekly_report_runs')
        .update({
          status: 'partial_quota_paused',
          quota_remaining: Number(quotaRemaining || 0),
          last_error: String(note || 'Paused safely because daily Gmail quota was reached.').slice(0, 400),
        })
        .eq('id', runId)
        .select('*')
        .single();
      return { ok: !error, run: mapRunRow(data) };
    },

    async refreshRunCounters(runId) {
      if (mem) {
        return { ok: true, run: await refreshRunCountsMem(runId) };
      }
      if (!client || !runId) return { ok: false, run: null };

      const { data: jobs, error } = await client
        .from('weekly_email_jobs')
        .select('id, status')
        .eq('run_id', runId);

      if (error) return { ok: false, run: null };
      const list = jobs || [];
      const submittedCount = list.filter((j) => j.status === 'submitted_to_gmail').length;
      const failedCount = list.filter((j) => j.status === 'failed').length;
      const needsReviewCount = list.filter((j) => j.status === 'needs_review').length;
      const pendingCount = list.filter(
        (j) => j.status === 'pending' || j.status === 'claimed' || j.status === 'sending'
      ).length;

      const { data: currentRun } = await client
        .from('weekly_report_runs')
        .select('status, completed_at')
        .eq('id', runId)
        .maybeSingle();

      let nextStatus = currentRun?.status || 'in_progress';
      let completedAt = currentRun?.completed_at || null;
      if (list.length === 0 || pendingCount === 0) {
        if (nextStatus !== 'partial_quota_paused') {
          nextStatus =
            failedCount > 0 && submittedCount === 0 && needsReviewCount === 0
              ? 'failed'
              : 'completed';
          completedAt = completedAt || new Date().toISOString();
        }
      } else if (nextStatus === 'pending') {
        nextStatus = 'in_progress';
      }

      const { data: updated } = await client
        .from('weekly_report_runs')
        .update({
          total_eligible: list.length,
          submitted_count: submittedCount,
          failed_count: failedCount,
          pending_count: pendingCount,
          needs_review_count: needsReviewCount,
          status: nextStatus,
          completed_at: completedAt,
        })
        .eq('id', runId)
        .select('*')
        .single();

      return { ok: true, run: mapRunRow(updated) };
    },

    async listRuns(limit = 12) {
      if (mem) {
        return {
          ok: true,
          runs: mem.runs.slice(0, limit).map((r) => ({ ...r })),
        };
      }
      if (!client) return { ok: false, runs: [] };
      const { data, error } = await client
        .from('weekly_report_runs')
        .select('*')
        .order('started_at', { ascending: false })
        .limit(limit);
      if (error) {
        if (isMissingWeeklyTable(error)) return { ok: false, migrationRequired: true, runs: [] };
        return { ok: false, runs: [], error: error.message };
      }
      return { ok: true, runs: (data || []).map(mapRunRow) };
    },

    async listJobsForRun(runId, limit = 100) {
      if (mem) {
        return {
          ok: true,
          jobs: mem.jobs
            .filter((j) => (!runId ? true : j.runId === runId))
            .slice(0, limit)
            .map((j) => ({ ...j })),
        };
      }
      if (!client) return { ok: false, jobs: [] };
      let q = client
        .from('weekly_email_jobs')
        .select('*')
        .order('updated_at', { ascending: false })
        .limit(limit);
      if (runId) q = q.eq('run_id', runId);
      const { data, error } = await q;
      if (error) {
        if (isMissingWeeklyTable(error)) return { ok: false, migrationRequired: true, jobs: [] };
        return { ok: false, jobs: [], error: error.message };
      }
      return { ok: true, jobs: (data || []).map(mapJobRow) };
    },
  };
}

export const weeklyRepo = createWeeklyRepo();
export default weeklyRepo;
