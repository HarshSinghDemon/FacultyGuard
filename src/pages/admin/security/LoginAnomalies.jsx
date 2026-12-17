/**
 * SECURITY CENTRE — SIGN-IN ACTIVITY
 * Shows flagged unusual sign-ins and recent paginated sign-in events (success, failed, passkey, logout)
 * with User name, UUID, Department, What happened, Date/Time, IP address + Copy button, and Status.
 */

import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  RefreshCw,
  AlertCircle,
  Clock,
  CheckCircle2,
  History,
  X,
} from 'lucide-react';
import { AppShell } from '../../../components/layout/AppShell.jsx';
import { SearchField, Select } from '../../../components/common/FormFields.jsx';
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

export function LoginAnomaliesPage() {
  const { user } = useAuthStore();
  const isHod = user?.role === 'head_of_dept';

  const [anomalies, setAnomalies] = useState([]);
  const [signInEvents, setSignInEvents] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedAlertId, setSelectedAlertId] = useState(null);

  const [historyModal, setHistoryModal] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const loadSignIns = async (signal) => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get('/security/login-anomalies', {
        params: {
          status: statusFilter,
          search: debouncedSearch.trim() || undefined,
          page,
          limit: 20,
        },
        signal,
      });
      setAnomalies(res.data?.anomalies || []);
      setSignInEvents(res.data?.signInEvents || []);
      setPagination(res.data?.pagination || { page: 1, limit: 20, total: 0 });
    } catch (err) {
      if (err.name === 'CanceledError' || err.code === 'ERR_CANCELED') return;
      setError(err.response?.data?.message || 'Could not load sign-in activity.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    loadSignIns(controller.signal);
    return () => controller.abort();
  }, [statusFilter, debouncedSearch, page]);

  const openLoginHistory = async (e, userId, fallbackName) => {
    e.stopPropagation();
    if (!userId || userId === 'Unresolved UUID' || userId === 'Unverified session') return;
    setHistoryLoading(true);
    setHistoryModal({ user: { name: fallbackName || 'Account', id: userId }, history: [] });
    try {
      const res = await apiClient.get(`/security/users/${userId}/login-history`);
      setHistoryModal({ user: res.data?.user, history: res.data?.history || [] });
    } catch {
      setHistoryModal((prev) => ({ ...prev, error: 'Could not retrieve sign-in history.' }));
    } finally {
      setHistoryLoading(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil((pagination.total || 0) / (pagination.limit || 20)));

  return (
    <AppShell
      role="admin"
      title="Sign-in Activity"
      subtitle={
        isHod
          ? `Unusual and recent sign-in events within ${user?.department || 'your department'}`
          : 'Unusual sign-ins needing review alongside recent verified authentication history'
      }
      actions={
        <Button type="button" variant="secondary" size="small" onClick={() => loadSignIns()} disabled={loading}>
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </Button>
      }
    >
      <div className="space-y-6 max-w-6xl">
        {/* Search & Status Filter */}
        <div className="rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-end">
          <div className="flex-1">
            <SearchField
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by user name, email, department or IP..."
            />
          </div>
          <Select id="us-stat" label="Status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="All">All Statuses</option>
            <option value="Needs Review">Needs Review</option>
            <option value="Under Review">Under Review</option>
            <option value="Resolved">Resolved</option>
            <option value="Marked as Normal">Marked as Normal</option>
          </Select>
        </div>

        {error ? (
          <ErrorState title="Could not load Sign-in Activity" message={error} onRetry={() => loadSignIns()} />
        ) : loading ? (
          <Skeleton className="h-44 w-full rounded-2xl" />
        ) : (
          <>
            {/* Flagged Unusual Sign-ins */}
            <div className="rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[var(--ws-border)] bg-[var(--ws-surface-alt)] flex items-center justify-between">
                <h2 className="font-editorial text-base font-medium text-[var(--ws-text)]">
                  Unusual Sign-ins ({anomalies.length})
                </h2>
                <span className="text-[11px] text-[var(--ws-text-muted)]">Click any row to review</span>
              </div>

              {anomalies.length === 0 ? (
                <EmptyState
                  icon={ShieldCheck}
                  title="No unusual sign-ins found"
                  description="No sign-in activity currently requires review."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-[var(--ws-surface-alt)] text-[var(--ws-text-muted)] border-b border-[var(--ws-border)]">
                      <tr>
                        <th className="text-left px-4 py-3 font-medium">User</th>
                        <th className="text-left px-4 py-3 font-medium">Department</th>
                        <th className="text-left px-4 py-3 font-medium">What happened</th>
                        <th className="text-left px-4 py-3 font-medium">IP address</th>
                        <th className="text-left px-4 py-3 font-medium">Time</th>
                        <th className="text-left px-4 py-3 font-medium">Status</th>
                        <th className="text-right px-4 py-3 font-medium">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--ws-border)]">
                      {anomalies.map((row) => (
                        <tr
                          key={row.id}
                          onClick={() => setSelectedAlertId(row.id)}
                          className="hover:bg-[var(--ws-surface-alt)] cursor-pointer transition-colors"
                        >
                          <td className="px-4 py-3.5">
                            <div className="font-semibold text-[var(--ws-text)]">{row.userName || 'Staff Member'}</div>
                            <div className="text-[10px] font-mono text-[var(--ws-text-muted)] truncate max-w-[140px]">
                              {row.targetUserUuid}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-[var(--ws-text-secondary)] whitespace-nowrap">
                            {row.department || 'General'}
                          </td>
                          <td className="px-4 py-3.5 max-w-sm">
                            <div className="font-medium text-[var(--ws-text)]">{row.plainTitle}</div>
                            <div className="text-[11px] text-[var(--ws-text-secondary)] mt-0.5">{row.whatHappened}</div>
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <IpAddressBadge ip={row.ipEvidence} geoLocation={row.geoLocation} />
                          </td>
                          <td className="px-4 py-3.5 text-[var(--ws-text-secondary)] whitespace-nowrap">
                            {row.createdAt ? new Date(row.createdAt).toLocaleString() : '—'}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${statusBadgeStyle(
                                row.plainTone
                              )}`}
                            >
                              <StatusIcon tone={row.plainTone} />
                              <span>{row.plainStatus}</span>
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              {row.targetUserId && (
                                <Button
                                  type="button"
                                  variant="secondary"
                                  size="small"
                                  onClick={(e) => openLoginHistory(e, row.targetUserId, row.userName)}
                                >
                                  <History className="w-3.5 h-3.5" />
                                  <span>History</span>
                                </Button>
                              )}
                              <Button
                                type="button"
                                variant="executive"
                                size="small"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedAlertId(row.id);
                                }}
                              >
                                View Details
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Recent Sign-in Events Stream (Paginated) */}
            <div className="rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[var(--ws-border)] flex items-center justify-between">
                <h2 className="font-editorial text-base font-medium text-[var(--ws-text)]">
                  Recent Sign-in &amp; Failed Login Events
                </h2>
                <span className="text-[11px] text-[var(--ws-text-muted)]">
                  Page {pagination.page} of {totalPages}
                </span>
              </div>
              {signInEvents.length === 0 ? (
                <EmptyState
                  title="No sign-in telemetry captured yet"
                  description="Successful and failed sign-in attempts appear here with captured server IPs."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-[var(--ws-surface-alt)] text-[var(--ws-text-muted)] border-b border-[var(--ws-border)]">
                      <tr>
                        <th className="text-left px-4 py-2.5 font-medium">User &amp; UUID</th>
                        <th className="text-left px-4 py-2.5 font-medium">Department</th>
                        <th className="text-left px-4 py-2.5 font-medium">Event</th>
                        <th className="text-left px-4 py-2.5 font-medium">IP address</th>
                        <th className="text-left px-4 py-2.5 font-medium">Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--ws-border)]">
                      {signInEvents.map((ev) => (
                        <tr key={ev.id} className="hover:bg-[var(--ws-surface-alt)]">
                          <td className="px-4 py-2.5">
                            <div className="font-medium text-[var(--ws-text)]">{ev.userName}</div>
                            <div className="text-[10px] font-mono text-[var(--ws-text-muted)] truncate max-w-[160px]">
                              {ev.userUuid}
                            </div>
                          </td>
                          <td className="px-4 py-2.5 text-[var(--ws-text-secondary)]">{ev.department}</td>
                          <td className="px-4 py-2.5 text-[var(--ws-text)]">
                            {ev.whatHappened}
                            {ev.outcome === 'failed' && (
                              <span className="ml-2 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[var(--status-alert-bg)] text-[var(--status-alert-text)]">
                                Failed
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-2.5">
                            <IpAddressBadge ip={ev.ipAddress} geoLocation={ev.geoLocation} />
                          </td>
                          <td className="px-4 py-2.5 text-[var(--ws-text-secondary)] whitespace-nowrap">
                            {ev.occurredAt ? new Date(ev.occurredAt).toLocaleString() : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {totalPages > 1 && (
                <div className="px-5 py-3 border-t border-[var(--ws-border)] flex items-center justify-end gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="small"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="small"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Sign-In History Modal */}
      {historyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141812]/55 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] shadow-xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-[var(--ws-border)] pb-3">
              <div>
                <h2 className="font-editorial text-lg font-medium text-[var(--ws-text)]">
                  Sign-in History · {historyModal.user?.name}
                </h2>
                <div className="text-xs font-mono text-[var(--ws-text-muted)] mt-0.5">
                  UUID: {historyModal.user?.id} {historyModal.user?.department ? `· ${historyModal.user.department}` : ''}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHistoryModal(null)}
                className="p-1.5 rounded-lg text-[var(--ws-text-muted)] hover:text-[var(--ws-text)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {historyLoading ? (
              <Skeleton className="h-40 w-full" />
            ) : historyModal.error ? (
              <div className="text-xs text-[var(--status-alert-text)]">{historyModal.error}</div>
            ) : (historyModal.history || []).length === 0 ? (
              <EmptyState title="No recent sign-in history recorded" description="Future sign-ins appear here automatically." />
            ) : (
              <div className="max-h-72 overflow-y-auto divide-y divide-[var(--ws-border)] text-xs">
                {historyModal.history.map((ev) => (
                  <div key={ev.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-medium text-[var(--ws-text)]">
                        {ev.eventType === 'login_failed'
                          ? 'Failed sign-in attempt'
                          : ev.eventType === 'logout'
                            ? 'Signed out'
                            : ev.eventType === 'session_revoked'
                              ? 'Session signed out by Admin'
                              : 'Successful sign-in'}
                      </div>
                      <IpAddressBadge ip={ev.ipAddress} geoLocation={ev.geoLocation} compact />
                    </div>
                    <div className="text-[11px] text-[var(--ws-text-muted)] whitespace-nowrap">
                      {new Date(ev.createdAt).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <AlertDetailModal
        alertId={selectedAlertId}
        onClose={() => setSelectedAlertId(null)}
        onActionComplete={() => loadSignIns()}
      />
    </AppShell>
  );
}
