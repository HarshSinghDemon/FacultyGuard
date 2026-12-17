/**
 * SECURITY CENTRE — SECURITY OVERVIEW (PHASE 3 & PHASE 8)
 * Clean overview displaying ONLY:
 *   - Needs Attention card
 *   - Reviewed card
 *   - Recent Unusual Sign-ins
 *   - Recent Unusual File Activity
 * Uses efficient database aggregates, AbortController request cancellation,
 * plain statuses (Needs Review | Under Review | Resolved | Marked as Normal),
 * and readable IP addresses with 1-click Copy.
 */

import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  ArrowRight,
  Clock,
  ShieldCheck,
  Activity,
  FileText,
} from 'lucide-react';
import { AppShell } from '../../../components/layout/AppShell.jsx';
import { Select } from '../../../components/common/FormFields.jsx';
import { Button } from '../../../components/common/Button.jsx';
import { EmptyState, ErrorState, Skeleton } from '../../../components/common/FeedbackStates.jsx';
import { IpAddressBadge } from '../../../components/common/IpAddressBadge.jsx';
import { AlertDetailModal } from '../../../components/security/AlertDetailModal.jsx';
import { apiClient } from '../../../shared/api/client.js';
import { useAuthStore } from '../../../shared/store/authStore.js';

function statusBadgeStyle(tone = 'warn') {
  if (tone === 'alert') {
    return 'bg-[var(--status-alert-bg)] text-[var(--status-alert-text)] border-[var(--status-alert-border)]';
  }
  if (tone === 'warn') {
    return 'bg-[var(--status-warn-bg)] text-[var(--status-warn-text)] border-[var(--status-warn-border)]';
  }
  return 'bg-[var(--status-safe-bg)] text-[var(--status-safe-text)] border-[var(--status-safe-border)]';
}

function StatusIcon({ tone }) {
  if (tone === 'alert') return <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />;
  if (tone === 'warn') return <Clock className="w-3.5 h-3.5 flex-shrink-0" />;
  return <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />;
}

function EventRow({ ev, onInspect }) {
  return (
    <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[var(--ws-surface-alt)] transition-colors">
      <div className="space-y-1.5 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-[var(--ws-text)]">{ev.title}</span>
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${statusBadgeStyle(
              ev.statusTone
            )}`}
          >
            <StatusIcon tone={ev.statusTone} />
            <span>{ev.status}</span>
          </span>
        </div>
        <p className="text-xs text-[var(--ws-text-secondary)] leading-relaxed">{ev.explanation}</p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--ws-text-muted)]">
          <span>
            User: <strong className="text-[var(--ws-text)] font-medium">{ev.userName}</strong>
          </span>
          <span className="font-mono">UUID: {ev.userUuid}</span>
          <span>Department: {ev.department}</span>
          <span>{ev.occurredAt ? new Date(ev.occurredAt).toLocaleString() : '—'}</span>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-[var(--ws-text-muted)]">
          <span>IP:</span>
          <IpAddressBadge ip={ev.ipAddress} geoLocation={ev.geoLocation} compact />
        </div>
      </div>

      <div className="flex-shrink-0">
        <Button type="button" variant="secondary" size="small" onClick={() => onInspect(ev.id)}>
          <span>View Details</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Button>
      </div>
    </div>
  );
}

export function SecurityOverviewPage() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const isHod = user?.role === 'head_of_dept';

  const [days, setDays] = useState('14');
  const [department, setDepartment] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedEventId, setSelectedEventId] = useState(null);

  const loadOverview = async (signal) => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get('/security/overview', {
        params: { days, department, status: statusFilter },
        signal,
      });
      setData(res.data);
    } catch (err) {
      if (err.name === 'CanceledError' || err.code === 'ERR_CANCELED') return;
      setError(err.response?.data?.message || 'Could not load Security Overview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    loadOverview(controller.signal);
    return () => controller.abort();
  }, [days, department, statusFilter]);

  const summary = data?.summary || { needsAttentionCount: 0, reviewedCount: 0 };
  const recentSignIns = data?.recentSignIns || [];
  const recentFileActivity = data?.recentFileActivity || [];

  return (
    <AppShell
      role="admin"
      title="Security Overview"
      subtitle={
        isHod
          ? `Recent unusual sign-ins and file activity in ${user?.department || 'your department'}`
          : 'Unusual sign-in and file activity requiring attention across the institution'
      }
      actions={
        <Button type="button" variant="secondary" size="small" onClick={() => loadOverview()} disabled={loading}>
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </Button>
      }
    >
      <div className="space-y-6 max-w-6xl">
        {/* Compact Filter Row */}
        <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] p-4">
          <div className="flex flex-wrap gap-3">
            <Select id="sc-days" label="Time Period" value={days} onChange={(e) => setDays(e.target.value)}>
              <option value="7">Last 7 days</option>
              <option value="14">Last 14 days</option>
              <option value="30">Last 30 days</option>
            </Select>
            <Select
              id="sc-dept"
              label="Department"
              value={isHod ? user?.department || 'All' : department}
              disabled={isHod}
              onChange={(e) => setDepartment(e.target.value)}
            >
              {!isHod && <option value="All">All Departments</option>}
              {(data?.departments || (user?.department ? [user.department] : [])).map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
            <Select
              id="sc-status"
              label="Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="Needs Review">Needs Review</option>
              <option value="Under Review">Under Review</option>
              <option value="Resolved">Resolved</option>
              <option value="Marked as Normal">Marked as Normal</option>
            </Select>
          </div>
        </div>

        {error ? (
          <ErrorState title="Could not load Security Overview" message={error} onRetry={() => loadOverview()} />
        ) : loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Skeleton className="h-32 w-full rounded-2xl" />
            <Skeleton className="h-32 w-full rounded-2xl" />
          </div>
        ) : (
          <>
            {/* ONLY TWO MAIN SUMMARY CARDS */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="rounded-2xl border border-[var(--ws-border)] p-6 bg-[var(--ws-surface)]">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--ws-text)]">
                    <AlertCircle className="w-4 h-4 text-[#C96A4B]" />
                    <span>Needs Attention</span>
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] text-[var(--ws-text-secondary)]">
                    Needs Review / Under Review
                  </span>
                </div>
                <div className="font-editorial text-4xl font-semibold text-[var(--ws-text)] mt-3 tabular-nums">
                  {summary.needsAttentionCount}
                </div>
                <p className="text-xs text-[var(--ws-text-secondary)] mt-2">
                  Unusual events waiting to be checked or currently under review.
                </p>
              </div>

              <div className="rounded-2xl border border-[var(--ws-border)] p-6 bg-[var(--ws-surface)]">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--ws-text)]">
                    <CheckCircle2 className="w-4 h-4 text-[var(--status-safe-text)]" />
                    <span>Reviewed</span>
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] text-[var(--ws-text-secondary)]">
                    Resolved / Marked as Normal
                  </span>
                </div>
                <div className="font-editorial text-4xl font-semibold text-[var(--ws-text)] mt-3 tabular-nums">
                  {summary.reviewedCount}
                </div>
                <p className="text-xs text-[var(--ws-text-secondary)] mt-2">
                  Recent events checked and closed by department or central reviewers.
                </p>
              </div>
            </div>

            {/* RECENT UNUSUAL SIGN-INS */}
            <div className="rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] overflow-hidden">
              <div className="px-5 py-4 border-b border-[var(--ws-border)] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[var(--ws-accent)]" />
                  <h2 className="font-editorial text-lg font-medium text-[var(--ws-text)]">
                    Recent Unusual Sign-ins
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/admin/security/signin-activity')}
                  className="text-xs font-medium text-[var(--ws-accent)] hover:underline cursor-pointer"
                >
                  Open Sign-in Activity →
                </button>
              </div>
              {recentSignIns.length === 0 ? (
                <EmptyState
                  icon={ShieldCheck}
                  title="No unusual sign-ins detected"
                  description="Sign-in activity matches expected account patterns."
                />
              ) : (
                <div className="divide-y divide-[var(--ws-border)]">
                  {recentSignIns.map((ev) => (
                    <EventRow key={ev.id} ev={ev} onInspect={setSelectedEventId} />
                  ))}
                </div>
              )}
            </div>

            {/* RECENT UNUSUAL FILE ACTIVITY */}
            <div className="rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] overflow-hidden">
              <div className="px-5 py-4 border-b border-[var(--ws-border)] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[var(--ws-accent)]" />
                  <h2 className="font-editorial text-lg font-medium text-[var(--ws-text)]">
                    Recent Unusual File Activity
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/admin/security/file-activity')}
                  className="text-xs font-medium text-[var(--ws-accent)] hover:underline cursor-pointer"
                >
                  Open File Activity →
                </button>
              </div>
              {recentFileActivity.length === 0 ? (
                <EmptyState
                  icon={ShieldCheck}
                  title="No unusual file activity detected"
                  description="Document downloads, opens, and sharing permissions currently match normal activity."
                />
              ) : (
                <div className="divide-y divide-[var(--ws-border)]">
                  {recentFileActivity.map((ev) => (
                    <EventRow key={ev.id} ev={ev} onInspect={setSelectedEventId} />
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <AlertDetailModal
        alertId={selectedEventId}
        onClose={() => setSelectedEventId(null)}
        onActionComplete={() => loadOverview()}
      />
    </AppShell>
  );
}
