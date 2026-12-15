/**
 * FACULTY PERSONAL REPORTS PAGE (PHASE 7)
 * Shows strictly personal document activity, uploads, downloads, storage usage,
 * date filters, responsive daily bar chart, CSV export, PDF print, and email dispatch.
 * Never fabricates prior-week percentages or shows unauthorized institutional data.
 */

import React, { useState, useEffect } from 'react';
import { Download, Mail, CheckCircle2, AlertCircle, FileText, RefreshCw, BarChart3 } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell.jsx';
import { SupabaseStatusBanner } from '../../components/common/SupabaseStatusBanner.jsx';
import { ShimmerText } from '../../components/transitions/index.jsx';
import { EmptyState } from '../../components/common/FeedbackStates.jsx';
import { Button } from '../../components/common/Button.jsx';
import { apiClient } from '../../shared/api/client.js';

function formatBytes(bytes = 0) {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function FacultyReportsPage() {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [analytics, setAnalytics] = useState(null);
  const [weeklyReport, setWeeklyReport] = useState(null);
  const [supabaseStatus, setSupabaseStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [exportingCsv, setExportingCsv] = useState(false);
  const [notificationMsg, setNotificationMsg] = useState(null);

  const loadReports = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const params = new URLSearchParams();
      if (dateFrom) params.set('dateFrom', dateFrom);
      if (dateTo) params.set('dateTo', dateTo);

      const [aRes, wRes] = await Promise.all([
        apiClient.get(`/reports/analytics?${params.toString()}`),
        apiClient.get('/reports/weekly?weekOffset=0'),
      ]);

      setAnalytics(aRes.data?.analytics || null);
      setWeeklyReport(wRes.data?.report || null);
      if (aRes.data?.storageUnavailable && aRes.data?.supabaseStatus) {
        setSupabaseStatus(aRes.data.supabaseStatus);
      } else {
        setSupabaseStatus(null);
      }
    } catch (err) {
      setLoadError(err.response?.data?.message || 'Unable to load your personal report.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, [dateFrom, dateTo]);

  const handleExportCsv = async () => {
    setExportingCsv(true);
    setNotificationMsg(null);
    try {
      const params = new URLSearchParams();
      if (dateFrom) params.set('dateFrom', dateFrom);
      if (dateTo) params.set('dateTo', dateTo);
      const res = await apiClient.get(`/reports/analytics/export?${params.toString()}`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(new Blob([res.data], { type: 'text/csv;charset=utf-8;' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `my-faculty-guard-report-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setNotificationMsg({ type: 'success', text: 'Personal activity CSV downloaded.' });
    } catch {
      setNotificationMsg({ type: 'error', text: 'Failed to export report CSV.' });
    } finally {
      setExportingCsv(false);
    }
  };

  const handleSendReportNow = async () => {
    setIsSending(true);
    setNotificationMsg(null);
    try {
      const res = await apiClient.post('/reports/weekly/send');
      setNotificationMsg({
        type: 'success',
        text: res.data?.message || 'Weekly report sent to your email.',
      });
    } catch (err) {
      setNotificationMsg({
        type: 'error',
        text: err.response?.data?.message || 'Email provider is not configured.',
      });
    } finally {
      setIsSending(false);
    }
  };

  const summary = analytics?.summary || {};
  const dailySeries = analytics?.dailySeries || [];
  const maxDayCount = Math.max(...dailySeries.map((d) => d.total), 1);

  return (
    <AppShell role="faculty" title="My Reports" breadcrumbs={['My Reports']}>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[var(--ws-border)]">
          <div>
            <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[var(--ws-text)]">
              My personal activity report
            </h1>
            <p className="text-sm text-[var(--ws-text-secondary)] mt-1">
              Personal document statistics for{' '}
              <span className="font-medium text-[var(--ws-text)]">
                {weeklyReport?.weekRange || 'recent activity'}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <Button variant="secondary" size="small" disabled={exportingCsv} onClick={handleExportCsv}>
              <Download className="w-3.5 h-3.5 mr-1.5" />
              {exportingCsv ? 'Exporting...' : 'CSV'}
            </Button>
            <Button variant="secondary" size="small" onClick={() => window.print()}>
              <Download className="w-3.5 h-3.5 mr-1.5" />
              Print / PDF
            </Button>
            <Button variant="primary" size="small" disabled={isSending} onClick={handleSendReportNow}>
              <Mail className="w-3.5 h-3.5 mr-1.5" />
              {isSending ? 'Sending...' : 'Email report'}
            </Button>
          </div>
        </div>

        <SupabaseStatusBanner status={supabaseStatus} onRetry={loadReports} />

        {/* DATE RANGE */}
        <div className="bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-12 gap-3 print:hidden">
          <div className="sm:col-span-5">
            <label className="block text-xs font-medium text-[var(--ws-text)] mb-1">From date</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] text-xs text-[var(--ws-text)]"
            />
          </div>
          <div className="sm:col-span-5">
            <label className="block text-xs font-medium text-[var(--ws-text)] mb-1">To date</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] text-xs text-[var(--ws-text)]"
            />
          </div>
          <div className="sm:col-span-2 flex items-end">
            {(dateFrom || dateTo) && (
              <button
                type="button"
                onClick={() => {
                  setDateFrom('');
                  setDateTo('');
                }}
                className="text-xs font-medium text-[var(--ws-accent)] hover:underline pb-2 cursor-pointer"
              >
                Clear dates
              </button>
            )}
          </div>
        </div>

        {notificationMsg && (
          <div
            className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 print:hidden ${
              notificationMsg.type === 'success'
                ? 'bg-[var(--status-safe-bg)] border-[var(--status-safe-border)] text-[var(--status-safe-text)]'
                : 'bg-[var(--status-alert-bg)] border-[var(--status-alert-border)] text-[var(--status-alert-text)]'
            }`}
          >
            {notificationMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
            )}
            <span>{notificationMsg.text}</span>
          </div>
        )}

        {loadError ? (
          <div className="p-8 rounded-2xl border border-[var(--status-alert-border)] bg-[var(--status-alert-bg)] text-center space-y-3">
            <p className="text-sm font-medium text-[var(--status-alert-text)]">{loadError}</p>
            <Button variant="secondary" size="small" onClick={loadReports}>
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
              Retry loading report
            </Button>
          </div>
        ) : loading ? (
          <div className="p-12 text-center bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-2xl text-xs">
            <ShimmerText text="Compiling your personal activity digest..." />
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-2xl p-5 space-y-1.5">
                <div className="text-xs text-[var(--ws-text-secondary)]">My Documents</div>
                <div className="font-editorial text-4xl font-medium text-[var(--ws-text)]">
                  {summary.storageFilesCount ?? 0}
                </div>
                <div className="text-[11px] text-[var(--ws-text-muted)]">{formatBytes(summary.storageBytes)} stored</div>
              </div>

              <div className="bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-2xl p-5 space-y-1.5">
                <div className="text-xs text-[var(--ws-text-secondary)]">Total Activity</div>
                <div className="font-editorial text-4xl font-medium text-[var(--ws-text)]">
                  {summary.totalEvents ?? 0}
                </div>
                <div className="text-[11px] text-[var(--ws-text-muted)]">{summary.uploadsCount ?? 0} uploads</div>
              </div>

              <div className="bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-2xl p-5 space-y-1.5">
                <div className="text-xs text-[var(--ws-text-secondary)]">Downloads &amp; Views</div>
                <div className="font-editorial text-4xl font-medium text-[var(--ws-text)]">
                  {(summary.downloadsCount ?? 0) + (summary.viewsCount ?? 0)}
                </div>
                <div className="text-[11px] text-[var(--ws-text-muted)]">
                  {summary.downloadsCount ?? 0} downloads · {summary.viewsCount ?? 0} views
                </div>
              </div>

              <div className="bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-2xl p-5 space-y-1.5">
                <div className="text-xs text-[var(--ws-text-secondary)]">Notices / Alerts</div>
                <div className="font-editorial text-4xl font-medium text-[var(--ws-text)]">
                  {summary.openAlertsCount ?? 0}
                </div>
                <div className="text-[11px] text-[var(--ws-text-muted)]">Open items on your files</div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-6 bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-2xl p-6 space-y-4">
                <h2 className="font-editorial text-xl font-medium text-[var(--ws-text)]">My most accessed files</h2>
                {!(analytics?.topDocuments?.length > 0) ? (
                  <EmptyState
                    icon={FileText}
                    title="No personal document activity"
                    description="Upload a document or select a wider date range to inspect access counts."
                  />
                ) : (
                  <div className="divide-y divide-[var(--ws-border)]">
                    {analytics.topDocuments.map((doc) => (
                      <div key={doc.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <FileText className="w-4 h-4 text-[var(--ws-accent)] flex-shrink-0 mt-0.5" />
                          <span className="font-medium text-[var(--ws-text)] [overflow-wrap:anywhere]" title={doc.title}>
                            {doc.title}
                          </span>
                        </div>
                        <span className="text-xs font-mono text-[var(--ws-text-secondary)] flex-shrink-0">
                          {doc.periodEvents + doc.openCount} opens
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="lg:col-span-6 bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-2xl p-6 space-y-4">
                <h2 className="font-editorial text-xl font-medium text-[var(--ws-text)]">Daily activity</h2>
                {dailySeries.length === 0 ? (
                  <EmptyState
                    icon={BarChart3}
                    title="No daily activity yet"
                    description="Recent document uploads and accesses appear here."
                  />
                ) : (
                  <div className="overflow-x-auto pb-1">
                    <div
                      className="min-w-[280px] grid gap-2 items-end h-40 pt-4"
                      style={{ gridTemplateColumns: `repeat(${dailySeries.length}, minmax(26px, 1fr))` }}
                    >
                      {dailySeries.map((day) => {
                        const heightPct = Math.max(8, Math.round((day.total / maxDayCount) * 100));
                        return (
                          <div key={day.date} className="flex flex-col items-center gap-1.5 h-full justify-end">
                            <span className="text-[11px] font-mono text-[var(--ws-text-secondary)] tabular-nums">{day.total}</span>
                            <div
                              className="w-full max-w-[32px] rounded-t-lg bg-[var(--ws-accent)]/85 transition-all"
                              style={{ height: `${heightPct}%` }}
                              title={`${day.date}: ${day.total} event(s)`}
                            />
                            <span className="text-[10px] font-mono text-[var(--ws-text-muted)]">{day.date.slice(5)}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default FacultyReportsPage;
