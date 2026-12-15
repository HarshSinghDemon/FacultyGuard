/**
 * ADMIN / HOD INSTITUTIONAL REPORTS & ANALYTICS (PHASE 7)
 * Repaired end-to-end with real /api/reports/analytics + /api/reports/weekly queries,
 * date range, department scope filter, report category tabs, mobile-friendly charts,
 * storage/permission/approval breakdown, error retry state, CSV export & PDF print.
 */

import React, { useEffect, useState } from 'react';
import {
  Download,
  Mail,
  CheckCircle2,
  AlertCircle,
  FileText,
  Printer,
  RefreshCw,
  BarChart3,
  HardDrive,
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell.jsx';
import { SupabaseStatusBanner } from '../../components/common/SupabaseStatusBanner.jsx';
import { ShimmerText } from '../../components/transitions/index.jsx';
import { Button } from '../../components/common/Button.jsx';
import { Select } from '../../components/common/FormFields.jsx';
import { DataTable } from '../../components/common/DataTable.jsx';
import { EmptyState } from '../../components/common/FeedbackStates.jsx';
import { useAuthStore } from '../../shared/store/authStore.js';
import { apiClient } from '../../shared/api/client.js';

function formatBytes(bytes = 0) {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function AdminReportsPage() {
  const { user } = useAuthStore();
  const isFullAdmin = user?.role === 'admin';

  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [departments, setDepartments] = useState([]);

  const [analytics, setAnalytics] = useState(null);
  const [supabaseStatus, setSupabaseStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [exportingCsv, setExportingCsv] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadReports = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const params = new URLSearchParams();
      if (dateFrom) params.set('dateFrom', dateFrom);
      if (dateTo) params.set('dateTo', dateTo);
      if (isFullAdmin && deptFilter !== 'ALL') params.set('department', deptFilter);
      params.set('category', categoryFilter);

      const [analyticsRes, deptsRes] = await Promise.all([
        apiClient.get(`/reports/analytics?${params.toString()}`),
        apiClient.get('/departments').catch(() => ({ data: { departments: [] } })),
      ]);

      setAnalytics(analyticsRes.data?.analytics || null);
      setSupabaseStatus(analyticsRes.data?.storageUnavailable ? analyticsRes.data.supabaseStatus : null);
      setDepartments(deptsRes.data?.departments || []);
    } catch (err) {
      setLoadError(err.response?.data?.message || 'Unable to load reports from database.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, [dateFrom, dateTo, deptFilter, categoryFilter]);

  const handleExportCsv = async () => {
    setExportingCsv(true);
    setFeedback(null);
    try {
      const params = new URLSearchParams();
      if (dateFrom) params.set('dateFrom', dateFrom);
      if (dateTo) params.set('dateTo', dateTo);
      if (isFullAdmin && deptFilter !== 'ALL') params.set('department', deptFilter);
      const res = await apiClient.get(`/reports/analytics/export?${params.toString()}`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(new Blob([res.data], { type: 'text/csv;charset=utf-8;' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `faculty-guard-report-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setFeedback({ type: 'success', text: 'Report CSV exported cleanly.' });
    } catch {
      setFeedback({ type: 'error', text: 'Failed to download CSV export.' });
    } finally {
      setExportingCsv(false);
    }
  };

  const handleSendEmailReport = async () => {
    setIsSending(true);
    setFeedback(null);
    try {
      const res = await apiClient.post('/reports/weekly/send');
      setFeedback({ type: 'success', text: res.data?.message || 'Weekly report dispatched.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Email provider is not configured.' });
    } finally {
      setIsSending(false);
    }
  };

  const summary = analytics?.summary || {};
  const dailySeries = analytics?.dailySeries || [];
  const maxDayTotal = Math.max(...dailySeries.map((d) => d.total), 1);

  return (
    <AppShell role="admin" title="Reports & Analytics" breadcrumbs={['Reports']}>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[var(--ws-border)]">
          <div>
            <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[var(--ws-text)]">
              Reports &amp; analytics
            </h1>
            <p className="text-sm text-[var(--ws-text-secondary)] mt-1">
              Scope:{' '}
              <span className="font-medium text-[var(--ws-text)]">
                {analytics?.scope || (isFullAdmin ? 'Institution-wide' : `Department (${user?.department})`)}
              </span>{' '}
              · Live metrics from PostgreSQL records
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <Button variant="secondary" size="small" disabled={exportingCsv} onClick={handleExportCsv}>
              <Download className="w-3.5 h-3.5 mr-1.5" />
              {exportingCsv ? 'Exporting...' : 'Export CSV'}
            </Button>
            <Button variant="secondary" size="small" onClick={() => window.print()}>
              <Printer className="w-3.5 h-3.5 mr-1.5" />
              Print / PDF
            </Button>
            <Button variant="executive" size="small" disabled={isSending} onClick={handleSendEmailReport}>
              <Mail className="w-3.5 h-3.5 mr-1.5" />
              {isSending ? 'Sending...' : 'Email Digest'}
            </Button>
          </div>
        </div>

        <SupabaseStatusBanner status={supabaseStatus} onRetry={loadReports} />

        {/* REPORT FILTERS */}
        <div className="bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 print:hidden">
          <div className="lg:col-span-3">
            <Select
              aria-label="Report category"
              label="Category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="all">All report categories</option>
              <option value="activity">Activity &amp; Uploads</option>
              <option value="access">Downloads &amp; Previews</option>
              <option value="permissions">Permissions &amp; Approvals</option>
              <option value="storage">Storage Usage</option>
              <option value="security">Users &amp; Security Events</option>
            </Select>
          </div>
          {isFullAdmin && (
            <div className="lg:col-span-3">
              <Select
                aria-label="Filter department"
                label="Department"
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
              >
                <option value="ALL">All Departments</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.name}>{d.name}</option>
                ))}
              </Select>
            </div>
          )}
          <div className={isFullAdmin ? 'lg:col-span-3' : 'lg:col-span-4'}>
            <label className="block text-xs font-medium text-[var(--ws-text)] mb-1">From date</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] text-xs text-[var(--ws-text)]"
            />
          </div>
          <div className={isFullAdmin ? 'lg:col-span-3' : 'lg:col-span-5'}>
            <label className="block text-xs font-medium text-[var(--ws-text)] mb-1">To date</label>
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] text-xs text-[var(--ws-text)]"
              />
              {(dateFrom || dateTo || deptFilter !== 'ALL' || categoryFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setDateFrom('');
                    setDateTo('');
                    setDeptFilter('ALL');
                    setCategoryFilter('all');
                  }}
                  className="text-xs font-medium text-[var(--ws-accent)] hover:underline whitespace-nowrap cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>

        {feedback && (
          <div
            className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 print:hidden ${
              feedback.type === 'success'
                ? 'bg-[var(--status-safe-bg)] border-[var(--status-safe-border)] text-[var(--status-safe-text)]'
                : 'bg-[var(--status-alert-bg)] border-[var(--status-alert-border)] text-[var(--status-alert-text)]'
            }`}
          >
            {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span>{feedback.text}</span>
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
            <ShimmerText text="Aggregating verified institutional telemetry..." />
          </div>
        ) : !analytics ? (
          <EmptyState
            icon={BarChart3}
            title="No report data available"
            description="Activity summaries will appear once database events exist in your authorized scope."
          />
        ) : (
          <div className="space-y-6">
            {/* SUMMARY KPI GRID */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
              {[
                { label: 'Total Events', value: summary.totalEvents ?? 0, sub: 'In selected window' },
                { label: 'Uploads', value: summary.uploadsCount ?? 0, sub: 'Stored files added' },
                { label: 'Downloads', value: summary.downloadsCount ?? 0, sub: 'Signed downloads' },
                { label: 'Previews', value: summary.viewsCount ?? 0, sub: 'Inline reads' },
                { label: 'Perm Changes', value: summary.permissionChangesCount ?? 0, sub: `${summary.activePermissionsCount ?? 0} active grants` },
                { label: 'Storage Used', value: formatBytes(summary.storageBytes), sub: `${summary.storageFilesCount ?? 0} files` },
              ].map((kpi) => (
                <div key={kpi.label} className="bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-2xl p-4 space-y-1">
                  <div className="text-[11px] text-[var(--ws-text-secondary)]">{kpi.label}</div>
                  <div className="font-editorial text-2xl sm:text-3xl font-medium text-[var(--ws-text)] tabular-nums">
                    {kpi.value}
                  </div>
                  <div className="text-[11px] text-[var(--ws-text-muted)]">{kpi.sub}</div>
                </div>
              ))}
            </div>

            {/* DAILY ACTIVITY CHART + TOP FILES */}
            {(categoryFilter === 'all' || categoryFilter === 'activity' || categoryFilter === 'access' || categoryFilter === 'storage') && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-6 bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="font-editorial text-xl font-medium text-[var(--ws-text)]">Daily activity timeline</h2>
                      <p className="text-xs text-[var(--ws-text-secondary)]">Recorded uploads, downloads &amp; previews</p>
                    </div>
                  </div>
                  {dailySeries.length === 0 ? (
                    <EmptyState
                      icon={BarChart3}
                      title="No activity in selected dates"
                      description="Adjust the date filters or perform file operations to view daily trends."
                    />
                  ) : (
                    <div className="overflow-x-auto pb-1">
                      <div className="min-w-[320px] grid gap-2 items-end h-44 pt-4" style={{ gridTemplateColumns: `repeat(${dailySeries.length}, minmax(26px, 1fr))` }}>
                        {dailySeries.map((day) => {
                          const pct = Math.max(8, Math.round((day.total / maxDayTotal) * 100));
                          return (
                            <div key={day.date} className="flex flex-col items-center gap-1.5 h-full justify-end">
                              <span className="text-[10px] font-mono text-[var(--ws-text-secondary)] tabular-nums">{day.total}</span>
                              <div
                                className="w-full max-w-[32px] rounded-t-md bg-[var(--ws-accent)]/85 transition-all"
                                style={{ height: `${pct}%` }}
                                title={`${day.date}: ${day.uploads} upload(s), ${day.downloads} download(s), ${day.views} preview(s)`}
                              />
                              <span className="text-[10px] font-mono text-[var(--ws-text-muted)]">{day.date.slice(5)}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                <div className="lg:col-span-6 bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-editorial text-xl font-medium text-[var(--ws-text)]">Most active documents</h2>
                    <span className="text-xs text-[var(--ws-text-muted)]">{analytics.topDocuments.length} files</span>
                  </div>
                  {analytics.topDocuments.length === 0 ? (
                    <EmptyState
                      icon={FileText}
                      title="No documents found"
                      description="No documents match your active filter scope."
                    />
                  ) : (
                    <div className="divide-y divide-[var(--ws-border)]">
                      {analytics.topDocuments.slice(0, 6).map((doc) => (
                        <div key={doc.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                          <div className="flex items-start gap-2.5 min-w-0">
                            <FileText className="w-4 h-4 text-[var(--ws-accent)] flex-shrink-0 mt-0.5" />
                            <div className="min-w-0">
                              <div className="font-medium text-[var(--ws-text)] [overflow-wrap:anywhere]" title={doc.title}>
                                {doc.title}
                              </div>
                              <div className="text-[11px] text-[var(--ws-text-muted)]">
                                {doc.department} · {formatBytes(doc.fileSizeBytes)}
                              </div>
                            </div>
                          </div>
                          <span className="font-mono text-[var(--ws-text-secondary)] flex-shrink-0">
                            {doc.periodEvents + doc.openCount} opens
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* DEPARTMENT BREAKDOWN */}
            {(categoryFilter === 'all' || categoryFilter === 'storage' || categoryFilter === 'activity') && (
              <div className="space-y-3">
                <h2 className="font-editorial text-xl font-medium text-[var(--ws-text)]">Department activity &amp; storage breakdown</h2>
                <DataTable
                  rows={analytics.departmentBreakdown}
                  columns={[
                    { key: 'department', label: 'Department', render: (d) => <span className="font-medium">{d.department}</span> },
                    { key: 'usersCount', label: 'Members' },
                    { key: 'filesCount', label: 'Files' },
                    { key: 'storageBytes', label: 'Storage', render: (d) => <span className="font-mono text-xs">{formatBytes(d.storageBytes)}</span> },
                    { key: 'uploadsCount', label: 'Uploads' },
                    { key: 'downloadsCount', label: 'Downloads' },
                    { key: 'totalEvents', label: 'Total Events' },
                  ]}
                  emptyState={
                    <EmptyState icon={HardDrive} title="No department telemetry" description="Department rows will appear when academic units contain records." />
                  }
                />
              </div>
            )}

            {/* APPROVALS & USER ACTIVITY */}
            {(categoryFilter === 'all' || categoryFilter === 'permissions' || categoryFilter === 'security') && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                  <div className="bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-2xl p-4">
                    <div className="text-[11px] text-[var(--ws-text-secondary)]">Active Accounts</div>
                    <div className="font-editorial text-2xl font-medium text-[var(--ws-text)] mt-1">
                      {summary.activeUsersCount ?? 0} / {summary.totalUsersCount ?? 0}
                    </div>
                  </div>
                  <div className="bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-2xl p-4">
                    <div className="text-[11px] text-[var(--ws-text-secondary)]">Open Security Alerts</div>
                    <div className="font-editorial text-2xl font-medium text-[var(--status-alert-text)] mt-1">
                      {summary.openAlertsCount ?? 0}
                    </div>
                  </div>
                  <div className="bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-2xl p-4">
                    <div className="text-[11px] text-[var(--ws-text-secondary)]">Approvals Pending</div>
                    <div className="font-editorial text-2xl font-medium text-[var(--ws-text)] mt-1">
                      {summary.approvalsStats?.pending ?? 0}
                    </div>
                  </div>
                  <div className="bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-2xl p-4">
                    <div className="text-[11px] text-[var(--ws-text-secondary)]">Approved / Rejected</div>
                    <div className="font-editorial text-2xl font-medium text-[var(--ws-text)] mt-1">
                      {summary.approvalsStats?.approved ?? 0} / {summary.approvalsStats?.rejected ?? 0}
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <h2 className="font-editorial text-xl font-medium text-[var(--ws-text)]">Faculty &amp; user activity summary</h2>
                  <DataTable
                    rows={analytics.userActivity}
                    columns={[
                      {
                        key: 'name',
                        label: 'User',
                        render: (u) => (
                          <div className="min-w-0">
                            <div className="font-medium text-[var(--ws-text)]">{u.name}</div>
                            <div className="text-[11px] text-[var(--ws-text-muted)]">{u.department} · {u.role}</div>
                          </div>
                        ),
                      },
                      { key: 'actionsCount', label: 'Total Actions' },
                      { key: 'uploadsCount', label: 'Uploads' },
                      { key: 'downloadsCount', label: 'Downloads' },
                      { key: 'lastActivity', label: 'Last Activity' },
                    ]}
                    emptyState={
                      <EmptyState icon={BarChart3} title="No user activity" description="User telemetry appears once faculty sign in or manage files." />
                    }
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default AdminReportsPage;
