/**
 * ADMIN WEEKLY EMAIL REPORTS PAGE
 * Configures free automated Monday weekly digests via Google Apps Script + Gmail MailApp.
 * Displays honest Gmail submission statuses (`submitted_to_gmail` vs failed/pending/needs_review),
 * remaining quota diagnostics, role-specific live report previews, and single-recipient test triggers.
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  Mail,
  Clock,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Loader2,
  Eye,
  Send,
  Play,
  RefreshCw,
  ShieldCheck,
  Info,
  X,
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell.jsx';
import { Button } from '../../components/common/Button.jsx';
import { ConfirmDialog } from '../../components/common/ConfirmDialog.jsx';
import { ToggleSwitch } from '../../components/transitions/index.jsx';
import { apiClient } from '../../shared/api/client.js';

function formatTimestamp(iso) {
  if (!iso) return 'Not yet recorded';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Not yet recorded';
  return d.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function JobStatusBadge({ status }) {
  const styles = {
    submitted_to_gmail: {
      label: 'Submitted to Gmail',
      cls: 'bg-[var(--status-safe-bg)] text-[var(--status-safe-text)] border-[var(--status-safe-border)]',
    },
    failed: {
      label: 'Failed',
      cls: 'bg-[var(--status-alert-bg)] text-[var(--status-alert-text)] border-[var(--status-alert-border)]',
    },
    needs_review: {
      label: 'Needs review',
      cls: 'bg-[var(--status-warn-bg)] text-[var(--status-warn-text)] border-[var(--status-warn-border)]',
    },
    sending: {
      label: 'Sending',
      cls: 'bg-[var(--ws-surface-alt)] text-[var(--ws-text)] border-[var(--ws-border)]',
    },
    claimed: {
      label: 'Claimed',
      cls: 'bg-[var(--ws-surface-alt)] text-[var(--ws-text)] border-[var(--ws-border)]',
    },
    pending: {
      label: 'Pending',
      cls: 'bg-[var(--ws-surface-alt)] text-[var(--ws-text-secondary)] border-[var(--ws-border)]',
    },
  };
  const spec = styles[status] || styles.pending;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${spec.cls}`}>
      {spec.label}
    </span>
  );
}

function RunStatusBadge({ status }) {
  if (status === 'completed') {
    return (
      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--status-safe-bg)] text-[var(--status-safe-text)] border border-[var(--status-safe-border)]">
        Completed
      </span>
    );
  }
  if (status === 'partial_quota_paused') {
    return (
      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--status-warn-bg)] text-[var(--status-warn-text)] border border-[var(--status-warn-border)]">
        Paused (Quota)
      </span>
    );
  }
  if (status === 'failed') {
    return (
      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--status-alert-bg)] text-[var(--status-alert-text)] border border-[var(--status-alert-border)]">
        Failed
      </span>
    );
  }
  return (
    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--ws-surface-alt)] text-[var(--ws-text-secondary)] border border-[var(--ws-border)]">
      {status === 'in_progress' ? 'In progress' : 'Pending'}
    </span>
  );
}

export function AdminWeeklyReportsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const [canManage, setCanManage] = useState(false);
  const [migrationRequired, setMigrationRequired] = useState(false);
  const [hmacConfigured, setHmacConfigured] = useState(false);
  const [scheduleSummary, setScheduleSummary] = useState(null);
  const [eligibleSummary, setEligibleSummary] = useState({ totalEligible: 0, admins: 0, hods: 0, faculty: 0 });
  const [latestRun, setLatestRun] = useState(null);
  const [runs, setRuns] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [selectedRunId, setSelectedRunId] = useState('');

  // Editable config fields
  const [enabled, setEnabled] = useState(false);
  const [includeAdminReports, setIncludeAdminReports] = useState(true);
  const [includeHodReports, setIncludeHodReports] = useState(true);
  const [includeFacultyReports, setIncludeFacultyReports] = useState(true);
  const [batchSize, setBatchSize] = useState(15);
  const [testRecipientEmail, setTestRecipientEmail] = useState('');
  const [dryRunMode, setDryRunMode] = useState(false);
  const [lastExecutionAt, setLastExecutionAt] = useState(null);
  const [lastSuccessfulRunAt, setLastSuccessfulRunAt] = useState(null);
  const [lastQuotaRemaining, setLastQuotaRemaining] = useState(null);
  const [lastError, setLastError] = useState('');

  // Preview & action dialogs
  const [previewRole, setPreviewRole] = useState('admin');
  const [previewData, setPreviewData] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);

  const [testQueuing, setTestQueuing] = useState(false);
  const [manualConfirmOpen, setManualConfirmOpen] = useState(false);
  const [manualSubmitting, setManualSubmitting] = useState(false);

  const fetchOverview = useCallback(async (runIdParam = '') => {
    setLoading(true);
    try {
      const url = runIdParam
        ? `/admin/weekly-reports/overview?runId=${encodeURIComponent(runIdParam)}`
        : '/admin/weekly-reports/overview';
      const res = await apiClient.get(url);
      if (res.data?.success) {
        const d = res.data;
        setCanManage(Boolean(d.canManage));
        setMigrationRequired(Boolean(d.migrationRequired));
        setHmacConfigured(Boolean(d.hmacConfigured));
        setScheduleSummary(d.scheduleSummary || null);
        setEligibleSummary(d.eligibleSummary || { totalEligible: 0, admins: 0, hods: 0, faculty: 0 });
        setLatestRun(d.latestRun || null);
        setRuns(d.runs || []);
        setJobs(d.jobs || []);
        if (!runIdParam && d.latestRun?.id) {
          setSelectedRunId(d.latestRun.id);
        }

        const cfg = d.config || {};
        setEnabled(Boolean(cfg.enabled));
        setIncludeAdminReports(cfg.includeAdminReports !== false);
        setIncludeHodReports(cfg.includeHodReports !== false);
        setIncludeFacultyReports(cfg.includeFacultyReports !== false);
        setBatchSize(Number(cfg.batchSize || 15));
        setTestRecipientEmail(cfg.testRecipientEmail || '');
        setDryRunMode(Boolean(cfg.dryRunMode));
        setLastExecutionAt(cfg.lastExecutionAt || null);
        setLastSuccessfulRunAt(cfg.lastSuccessfulRunAt || null);
        setLastQuotaRemaining(
          cfg.lastQuotaRemaining === null || cfg.lastQuotaRemaining === undefined
            ? null
            : Number(cfg.lastQuotaRemaining)
        );
        setLastError(cfg.lastError || '');
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Could not load weekly email automation status.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const handleSaveConfig = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await apiClient.put('/admin/weekly-reports/config', {
        enabled,
        includeAdminReports,
        includeHodReports,
        includeFacultyReports,
        batchSize: Number(batchSize) || 15,
        testRecipientEmail: testRecipientEmail.trim(),
        dryRunMode,
      });
      if (res.data?.success) {
        setFeedback({ type: 'success', text: 'Weekly email automation configuration saved.' });
        fetchOverview(selectedRunId);
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to save weekly email configuration.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleOpenPreview = async (role = 'admin') => {
    setPreviewRole(role);
    setPreviewOpen(true);
    setPreviewLoading(true);
    try {
      const res = await apiClient.get(`/admin/weekly-reports/preview?role=${encodeURIComponent(role)}`);
      if (res.data?.success) {
        setPreviewData(res.data);
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Unable to render report preview.',
      });
      setPreviewOpen(false);
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleQueueTestEmail = async () => {
    setTestQueuing(true);
    setFeedback(null);
    try {
      const res = await apiClient.post('/admin/weekly-reports/test-prepare', {
        testEmail: testRecipientEmail.trim() || undefined,
      });
      if (res.data?.success) {
        setFeedback({ type: 'success', text: res.data.message });
        if (res.data.run?.id) {
          setSelectedRunId(res.data.run.id);
          await fetchOverview(res.data.run.id);
        }
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to queue single-recipient test email.',
      });
    } finally {
      setTestQueuing(false);
    }
  };

  const handleManualConfirmedRun = async () => {
    setManualSubmitting(true);
    setFeedback(null);
    try {
      const res = await apiClient.post('/admin/weekly-reports/run-manual', { confirmed: true });
      if (res.data?.success) {
        setFeedback({ type: 'success', text: res.data.message });
        setManualConfirmOpen(false);
        if (res.data.run?.id) {
          setSelectedRunId(res.data.run.id);
          await fetchOverview(res.data.run.id);
        } else {
          await fetchOverview();
        }
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Manual weekly report run failed.',
      });
    } finally {
      setManualSubmitting(false);
    }
  };

  const quotaWarning =
    lastQuotaRemaining !== null && eligibleSummary.totalEligible > lastQuotaRemaining;

  return (
    <AppShell
      role="admin"
      title="Weekly Email Reports"
      breadcrumbs={['Operations', 'Weekly Email Reports']}
      action={
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="secondary" size="small" onClick={() => fetchOverview(selectedRunId)}>
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button type="button" variant="secondary" size="small" onClick={() => handleOpenPreview(canManage ? 'admin' : 'head_of_dept')}>
            <Eye className="w-3.5 h-3.5 mr-1.5" />
            Preview report
          </Button>
          {canManage && (
            <Button type="button" variant="executive" size="small" disabled={saving} onClick={handleSaveConfig}>
              {saving ? 'Saving...' : 'Save settings'}
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-6 max-w-6xl">
        {/* Honest Gmail Status & Migration Notices */}
        {migrationRequired && (
          <div className="rounded-xl p-4 border border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] text-[var(--status-warn-text)] text-xs flex items-start gap-3">
            <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <div>
              <strong>Supabase Migration 004 Required:</strong> Run{' '}
              <code>supabase/migrations/004_weekly_email_automation.sql</code> in the Supabase SQL Editor to activate durable job tracking and run history.
            </div>
          </div>
        )}

        {!hmacConfigured && (
          <div className="rounded-xl p-4 border border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] text-[var(--status-warn-text)] text-xs flex items-start gap-3">
            <ShieldCheck className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <div>
              <strong>HMAC Secret Pending:</strong> Configure your shared HMAC signing secret in your backend environment variables and Google Apps Script Script Properties before triggering Google Apps Script.
            </div>
          </div>
        )}

        {quotaWarning && (
          <div className="rounded-xl p-4 border border-[var(--status-alert-border)] bg-[var(--status-alert-bg)] text-[var(--status-alert-text)] text-xs flex items-start gap-3">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <div>
              <strong>Daily Gmail Quota Notice:</strong> Eligible recipients ({eligibleSummary.totalEligible}) exceed the last reported Apps Script daily MailApp quota ({lastQuotaRemaining}). Unsent jobs remain safely queued and resume when quota resets.
            </div>
          </div>
        )}

        {feedback && (
          <div
            className={`rounded-xl p-4 border text-xs font-medium flex items-center justify-between gap-3 ${
              feedback.type === 'success'
                ? 'bg-[var(--status-safe-bg)] border-[var(--status-safe-border)] text-[var(--status-safe-text)]'
                : 'bg-[var(--status-alert-bg)] border-[var(--status-alert-border)] text-[var(--status-alert-text)]'
            }`}
          >
            <span>{feedback.text}</span>
            <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer opacity-70 hover:opacity-100">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Top KPI / Schedule Telemetry Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)] p-5 space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ws-text-muted)]">
              Automation status
            </div>
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${enabled ? 'bg-[var(--status-safe-text)]' : 'bg-[var(--ws-text-muted)]'}`} />
              <span className="font-editorial text-xl font-medium text-[var(--ws-text)]">
                {enabled ? 'Enabled' : 'Disabled'}
              </span>
            </div>
            <div className="text-xs text-[var(--ws-text-secondary)]">
              {scheduleSummary?.day || 'Monday'} ~{scheduleSummary?.approximateTimeIst || '8:00 AM'} ({scheduleSummary?.timezone || 'Asia/Kolkata'})
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)] p-5 space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ws-text-muted)]">
              Eligible recipients
            </div>
            <div className="font-editorial text-2xl font-medium text-[var(--ws-text)] tabular-nums">
              {eligibleSummary.totalEligible}
            </div>
            <div className="text-xs text-[var(--ws-text-secondary)]">
              {eligibleSummary.admins} Admin · {eligibleSummary.hods} HOD · {eligibleSummary.faculty} Faculty
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)] p-5 space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ws-text-muted)]">
              Latest run summary
            </div>
            <div className="text-sm font-semibold text-[var(--ws-text)]">
              {latestRun ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span>{latestRun.submittedCount} Gmail</span>
                  <span className="text-[var(--ws-text-muted)]">·</span>
                  <span>{latestRun.pendingCount} Pending</span>
                  {latestRun.failedCount > 0 && (
                    <>
                      <span className="text-[var(--ws-text-muted)]">·</span>
                      <span className="text-[var(--status-alert-text)]">{latestRun.failedCount} Failed</span>
                    </>
                  )}
                </div>
              ) : (
                'No runs recorded yet'
              )}
            </div>
            <div className="text-xs text-[var(--ws-text-secondary)]">
              Last success: {formatTimestamp(lastSuccessfulRunAt)}
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)] p-5 space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ws-text-muted)]">
              Gmail MailApp quota
            </div>
            <div className="font-editorial text-2xl font-medium text-[var(--ws-text)] tabular-nums">
              {lastQuotaRemaining !== null ? `${lastQuotaRemaining} left` : 'Unchecked'}
            </div>
            <div className="text-xs text-[var(--ws-text-secondary)]">
              Last execution: {formatTimestamp(lastExecutionAt)}
            </div>
          </div>
        </div>

        {/* Configuration + Actions Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)] p-6 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-[var(--ws-border)] pb-4">
              <div>
                <h2 className="text-base font-semibold text-[var(--ws-text)]">Weekly Schedule &amp; Recipient Rules</h2>
                <p className="text-xs text-[var(--ws-text-secondary)] mt-0.5">
                  Reporting period: <strong>{scheduleSummary?.reportingPeriod || 'Previous Monday – Sunday'}</strong> (Asia/Kolkata). Sends only to verified, active, opted-in accounts.
                </p>
              </div>
              {!canManage && (
                <span className="text-[11px] px-2.5 py-1 rounded-full bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] text-[var(--ws-text-secondary)]">
                  Read-only (Full Admin manages automation)
                </span>
              )}
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4 py-1">
                <div>
                  <div className="text-sm font-medium text-[var(--ws-text)]">Enable automated Monday weekly reports</div>
                  <div className="text-xs text-[var(--ws-text-secondary)]">
                    When disabled, Google Apps Script Monday triggers skip safely without sending emails.
                  </div>
                </div>
                <ToggleSwitch
                  checked={enabled}
                  onChange={(val) => canManage && setEnabled(val)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[var(--ws-border)]">
                <label className="flex items-center justify-between p-3 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface-alt)] cursor-pointer">
                  <span className="text-xs font-medium text-[var(--ws-text)]">Admin digests</span>
                  <ToggleSwitch checked={includeAdminReports} onChange={(v) => canManage && setIncludeAdminReports(v)} />
                </label>
                <label className="flex items-center justify-between p-3 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface-alt)] cursor-pointer">
                  <span className="text-xs font-medium text-[var(--ws-text)]">HOD digests</span>
                  <ToggleSwitch checked={includeHodReports} onChange={(v) => canManage && setIncludeHodReports(v)} />
                </label>
                <label className="flex items-center justify-between p-3 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface-alt)] cursor-pointer">
                  <span className="text-xs font-medium text-[var(--ws-text)]">Faculty digests</span>
                  <ToggleSwitch checked={includeFacultyReports} onChange={(v) => canManage && setIncludeFacultyReports(v)} />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--ws-border)]">
                <div>
                  <label htmlFor="weekly-test-email" className="block text-xs font-medium text-[var(--ws-text)] mb-1">
                    Authorized Admin test email
                  </label>
                  <input
                    id="weekly-test-email"
                    type="email"
                    disabled={!canManage}
                    value={testRecipientEmail}
                    onChange={(e) => setTestRecipientEmail(e.target.value)}
                    placeholder="admin@college.edu"
                    className="w-full px-3.5 py-2 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] text-xs text-[var(--ws-text)] focus:outline-none focus:border-[var(--ws-accent)] disabled:opacity-60"
                  />
                </div>
                <div>
                  <label htmlFor="weekly-batch-size" className="block text-xs font-medium text-[var(--ws-text)] mb-1">
                    Emails per Apps Script batch (10–20 recommended)
                  </label>
                  <input
                    id="weekly-batch-size"
                    type="number"
                    min="1"
                    max="50"
                    disabled={!canManage}
                    value={batchSize}
                    onChange={(e) => setBatchSize(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] text-xs text-[var(--ws-text)] focus:outline-none focus:border-[var(--ws-accent)] disabled:opacity-60"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 pt-2 border-t border-[var(--ws-border)]">
                <div>
                  <div className="text-xs font-medium text-[var(--ws-text)]">Dry-run allowlist mode</div>
                  <div className="text-[11px] text-[var(--ws-text-secondary)]">
                    Restrict scheduled runs strictly to the Authorized Admin test email above during verification.
                  </div>
                </div>
                <ToggleSwitch
                  checked={dryRunMode}
                  onChange={(v) => canManage && setDryRunMode(v)}
                />
              </div>
            </div>
          </div>

          {/* Right Panel: Test, Manual Trigger, Honest Status Note */}
          <div className="rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)] p-6 space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <h2 className="text-base font-semibold text-[var(--ws-text)]">Verification &amp; Controls</h2>

              <div className="space-y-2">
                <div className="text-xs font-medium text-[var(--ws-text-secondary)]">Role-scoped live sample preview</div>
                <div className="flex flex-wrap gap-2">
                  {canManage && (
                    <Button type="button" variant="secondary" size="small" onClick={() => handleOpenPreview('admin')}>
                      Admin sample
                    </Button>
                  )}
                  <Button type="button" variant="secondary" size="small" onClick={() => handleOpenPreview('head_of_dept')}>
                    HOD sample
                  </Button>
                  <Button type="button" variant="secondary" size="small" onClick={() => handleOpenPreview('faculty')}>
                    Faculty sample
                  </Button>
                </div>
              </div>

              {canManage && (
                <div className="space-y-2.5 pt-3 border-t border-[var(--ws-border)]">
                  <Button
                    type="button"
                    variant="secondary"
                    className="w-full justify-center"
                    disabled={testQueuing}
                    onClick={handleQueueTestEmail}
                  >
                    <Send className="w-3.5 h-3.5 mr-2" />
                    {testQueuing ? 'Queuing test email...' : 'Queue single test email'}
                  </Button>
                  <p className="text-[11px] text-[var(--ws-text-secondary)] leading-relaxed">
                    Queues 1 test report only for your authorized test email. It never sends an institutional bulk run.
                  </p>

                  <Button
                    type="button"
                    variant="executive"
                    className="w-full justify-center mt-2"
                    onClick={() => setManualConfirmOpen(true)}
                  >
                    <Play className="w-3.5 h-3.5 mr-2" />
                    Run confirmed weekly report
                  </Button>
                </div>
              )}

              {lastError && (
                <div className="p-3 rounded-xl bg-[var(--status-alert-bg)] border border-[var(--status-alert-border)] text-[11px] text-[var(--status-alert-text)]">
                  <strong>Latest error:</strong> {lastError}
                </div>
              )}
            </div>

            <div className="p-3.5 rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] text-[11px] text-[var(--ws-text-secondary)] leading-relaxed flex items-start gap-2.5">
              <Info className="w-4 h-4 text-[var(--ws-accent)] flex-shrink-0 mt-0.5" />
              <span>
                <strong>Honest Gmail tracking:</strong> <em>Submitted to Gmail</em> indicates Google MailApp accepted the send request—not confirmed recipient inbox delivery or opens. Uncertain sends move to <em>Needs review</em> to avoid duplicates.
              </span>
            </div>
          </div>
        </div>

        {/* Historical Runs & Individual Recipient Statuses */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[var(--ws-text)] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[var(--ws-accent)]" />
              <span>Report run history</span>
            </h2>
            {runs.length === 0 ? (
              <p className="text-xs text-[var(--ws-text-muted)] py-4">No weekly report runs executed yet.</p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                {runs.map((run) => (
                  <button
                    key={run.id}
                    type="button"
                    onClick={() => {
                      setSelectedRunId(run.id);
                      fetchOverview(run.id);
                    }}
                    className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                      selectedRunId === run.id
                        ? 'bg-[var(--ws-surface-alt)] border-[var(--ws-accent)]'
                        : 'bg-[var(--ws-surface)] border-[var(--ws-border)] hover:bg-[var(--ws-surface-alt)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--ws-text)]">{run.periodLabel}</span>
                      <RunStatusBadge status={run.status} />
                    </div>
                    <div className="text-[11px] text-[var(--ws-text-secondary)] mt-1">
                      {run.triggerType} · {run.submittedCount}/{run.totalEligible} submitted to Gmail
                    </div>
                    <div className="text-[10px] text-[var(--ws-text-muted)] mt-0.5">
                      {formatTimestamp(run.startedAt)}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-2 rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[var(--ws-text)] flex items-center gap-2">
                <Mail className="w-4 h-4 text-[var(--ws-accent)]" />
                <span>Recipient submission statuses</span>
              </h2>
              <span className="text-[11px] text-[var(--ws-text-muted)]">
                Showing {jobs.length} queued job(s)
              </span>
            </div>

            {jobs.length === 0 ? (
              <p className="text-xs text-[var(--ws-text-muted)] py-6 text-center">
                Select a run or queue a test email to view individual processing states.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[var(--ws-border)] text-[11px] uppercase tracking-wider text-[var(--ws-text-muted)]">
                      <th className="py-2 pr-3 font-semibold">Recipient</th>
                      <th className="py-2 px-3 font-semibold">Scope</th>
                      <th className="py-2 px-3 font-semibold">Status</th>
                      <th className="py-2 px-3 font-semibold">Attempts</th>
                      <th className="py-2 pl-3 font-semibold">Updated</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--ws-border)]">
                    {jobs.map((job) => (
                      <tr key={job.id}>
                        <td className="py-2.5 pr-3">
                          <div className="font-medium text-[var(--ws-text)]">{job.recipientName || job.recipientEmail}</div>
                          <div className="text-[11px] text-[var(--ws-text-secondary)]">{job.recipientEmail}</div>
                          {job.errorMessage && (
                            <div className="text-[11px] text-[var(--status-alert-text)] mt-0.5">{job.errorMessage}</div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-[var(--ws-text-secondary)] capitalize">
                          {job.recipientRole.replace('_', ' ')} {job.recipientDepartment ? `· ${job.recipientDepartment}` : ''}
                        </td>
                        <td className="py-2.5 px-3">
                          <JobStatusBadge status={job.status} />
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[var(--ws-text-secondary)]">{job.attempts}</td>
                        <td className="py-2.5 pl-3 text-[11px] text-[var(--ws-text-muted)]">
                          {formatTimestamp(job.submittedAt || job.updatedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Role Report Live HTML Preview Modal */}
      {previewOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141812]/55 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Weekly email preview"
        >
          <div className="w-full max-w-3xl rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-5 py-3.5 border-b border-[var(--ws-border)] flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-[var(--ws-text)]">
                  Sample Email Preview ({previewRole.replace('_', ' ')})
                </div>
                {previewData?.subject && (
                  <div className="text-xs text-[var(--ws-text-secondary)]">{previewData.subject}</div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="p-1.5 rounded-lg text-[var(--ws-text-secondary)] hover:bg-[var(--ws-surface-alt)] cursor-pointer"
                aria-label="Close preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 bg-[#F6F1E8] overflow-auto p-4">
              {previewLoading ? (
                <div className="h-72 flex items-center justify-center text-xs text-[#716F5C] gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Rendering role-scoped HTML report...</span>
                </div>
              ) : (
                <iframe
                  title="Weekly Report Email Preview"
                  sandbox=""
                  srcDoc={previewData?.html || ''}
                  className="w-full h-[540px] rounded-xl border border-[#E5DDD0] bg-white"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Explicit Confirmation for Manual Bulk Run */}
      <ConfirmDialog
        isOpen={manualConfirmOpen}
        title="Prepare confirmed weekly report run?"
        description={`This will enqueue personalized weekly report jobs for ${
          dryRunMode && testRecipientEmail
            ? `only the dry-run allowlist (${testRecipientEmail})`
            : `${eligibleSummary.totalEligible} verified, opted-in recipient(s)`
        } covering ${scheduleSummary?.reportingPeriod || 'the previous completed Monday–Sunday'} (IST). Unsent duplicates for the same period are automatically skipped.`}
        confirmLabel="Confirm & queue run"
        variant="primary"
        loading={manualSubmitting}
        onConfirm={handleManualConfirmedRun}
        onCancel={() => setManualConfirmOpen(false)}
      />
    </AppShell>
  );
}

export default AdminWeeklyReportsPage;
