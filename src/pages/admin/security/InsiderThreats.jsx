/**
 * SECURITY CENTRE — FILE ACTIVITY
 * Plain-language view of unusual file activity & recent paginated document events
 * showing who acted, UUID, affected file, department, allowed/denied outcome,
 * IP address + copy action, status, and View Details.
 */

import React, { useEffect, useState } from 'react';
import {
  FileText,
  RefreshCw,
  ShieldCheck,
  AlertCircle,
  Clock,
  CheckCircle2,
  Download,
  FolderOpen,
  Lock,
  Share2,
  Trash2,
  Eye,
} from 'lucide-react';
import { AppShell } from '../../../components/layout/AppShell.jsx';
import { SearchField, Select } from '../../../components/common/FormFields.jsx';
import { Button } from '../../../components/common/Button.jsx';
import { EmptyState, ErrorState, Skeleton } from '../../../components/common/FeedbackStates.jsx';
import { IpAddressBadge } from '../../../components/common/IpAddressBadge.jsx';
import { AlertDetailModal } from '../../../components/security/AlertDetailModal.jsx';
import { apiClient } from '../../../shared/api/client.js';
import { useAuthStore } from '../../../shared/store/authStore.js';

const FILE_CATEGORIES = [
  { id: 'All', label: 'All File Activity', icon: FileText },
  { id: 'too_many_downloads', label: 'Too many files downloaded', icon: Download },
  { id: 'rapid_opens', label: 'Many documents opened quickly', icon: FolderOpen },
  { id: 'sensitive_access', label: 'Sensitive document access', icon: Eye },
  { id: 'cross_dept_denied', label: 'Other department access attempt', icon: Lock },
  { id: 'permission_change', label: 'Suspicious permission changes', icon: Lock },
  { id: 'replace_or_delete', label: 'File replacement or deletion', icon: Trash2 },
  { id: 'unusual_sharing', label: 'Unusual sharing activity', icon: Share2 },
];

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

export function InsiderThreatsPage() {
  const { user } = useAuthStore();
  const isHod = user?.role === 'head_of_dept';

  const [activeCat, setActiveCat] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);

  const [alerts, setAlerts] = useState([]);
  const [fileEvents, setFileEvents] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedAlertId, setSelectedAlertId] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const loadFileActivity = async (signal) => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get('/security/insider-threats', {
        params: {
          status: statusFilter,
          search: debouncedSearch.trim() || undefined,
          page,
          limit: 20,
        },
        signal,
      });
      setAlerts(res.data?.alerts || []);
      setFileEvents(res.data?.fileEvents || []);
      setPagination(res.data?.pagination || { page: 1, limit: 20, total: 0 });
    } catch (err) {
      if (err.name === 'CanceledError' || err.code === 'ERR_CANCELED') return;
      setError(err.response?.data?.message || 'Could not load file activity.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    loadFileActivity(controller.signal);
    return () => controller.abort();
  }, [statusFilter, debouncedSearch, page]);

  const countForCat = (catId) => {
    if (catId === 'All') return alerts.length;
    return alerts.filter((a) => a.fileCategoryKey === catId).length;
  };

  const visibleAlerts = alerts.filter((a) => {
    if (activeCat !== 'All' && a.fileCategoryKey !== activeCat) return false;
    if (statusFilter !== 'All' && a.plainStatus !== statusFilter) return false;
    return true;
  });

  const totalPages = Math.max(1, Math.ceil((pagination.total || 0) / (pagination.limit || 20)));

  return (
    <AppShell
      role="admin"
      title="File Activity"
      subtitle={
        isHod
          ? `Document downloads, sharing changes, and blocked file requests in ${user?.department || 'your department'}`
          : 'Unusual file activity needing review alongside recent document downloads and previews'
      }
      actions={
        <Button type="button" variant="secondary" size="small" onClick={() => loadFileActivity()} disabled={loading}>
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </Button>
      }
    >
      <div className="space-y-6 max-w-6xl">
        {/* Understandable Category Selector */}
        <div className="flex flex-wrap gap-2">
          {FILE_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const active = activeCat === cat.id;
            const c = countForCat(cat.id);
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCat(cat.id)}
                className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--ws-accent)] text-[var(--ws-accent-fg)] border-[var(--ws-accent)]'
                    : 'bg-[var(--ws-surface)] text-[var(--ws-text)] border-[var(--ws-border)] hover:border-[var(--ws-accent)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 opacity-80" />
                <span>{cat.label}</span>
                <span className="font-mono text-[11px] opacity-80">({c})</span>
              </button>
            );
          })}
        </div>

        {/* Search & Status Row */}
        <div className="rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-end">
          <div className="flex-1">
            <SearchField
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by user name, file name, department or IP..."
            />
          </div>
          <Select id="uf-stat" label="Status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="All">All Statuses</option>
            <option value="Needs Review">Needs Review</option>
            <option value="Under Review">Under Review</option>
            <option value="Resolved">Resolved</option>
            <option value="Marked as Normal">Marked as Normal</option>
          </Select>
        </div>

        {error ? (
          <ErrorState title="Could not load File Activity" message={error} onRetry={() => loadFileActivity()} />
        ) : loading ? (
          <Skeleton className="h-44 w-full rounded-2xl" />
        ) : (
          <>
            {/* Unusual File Activity */}
            <div className="rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[var(--ws-border)] bg-[var(--ws-surface-alt)] flex items-center justify-between">
                <h2 className="font-editorial text-base font-medium text-[var(--ws-text)]">
                  Unusual File Activity ({visibleAlerts.length})
                </h2>
                <span className="text-[11px] text-[var(--ws-text-muted)]">Click any row to review details</span>
              </div>

              {visibleAlerts.length === 0 ? (
                <EmptyState
                  icon={ShieldCheck}
                  title="No unusual file activity detected"
                  description="Document downloads, opens, and sharing permissions match normal patterns."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-[var(--ws-surface-alt)] text-[var(--ws-text-muted)] border-b border-[var(--ws-border)]">
                      <tr>
                        <th className="text-left px-3 py-2.5 font-medium">User</th>
                        <th className="text-left px-3 py-2.5 font-medium">File / Dept</th>
                        <th className="text-left px-3 py-2.5 font-medium">What happened</th>
                        <th className="text-left px-3 py-2.5 font-medium">IP address</th>
                        <th className="text-left px-3 py-2.5 font-medium">Time</th>
                        <th className="text-left px-3 py-2.5 font-medium">Status</th>
                        <th className="text-right px-3 py-2.5 font-medium">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--ws-border)]">
                      {visibleAlerts.map((item) => (
                        <tr
                          key={item.id}
                          onClick={() => setSelectedAlertId(item.id)}
                          className="hover:bg-[var(--ws-surface-alt)] cursor-pointer transition-colors"
                        >
                          <td className="px-3 py-3">
                            <div className="font-semibold text-[var(--ws-text)]">{item.userName || 'Staff Member'}</div>
                            <div className="text-[10px] font-mono text-[var(--ws-text-muted)] truncate max-w-[115px]">
                              {item.userUuid || '—'}
                            </div>
                          </td>
                          <td className="px-3 py-3 max-w-[155px]" title={item.documentTitle}>
                            <div className="text-[var(--ws-text)] font-medium truncate">
                              {item.documentTitle || 'Account / Permissions'}
                            </div>
                            <div className="text-[10px] text-[var(--ws-text-muted)] truncate">
                              {item.department || 'General'}
                            </div>
                          </td>
                          <td className="px-3 py-3 max-w-[230px]">
                            <div className="font-medium text-[var(--ws-text)]">{item.plainTitle}</div>
                            <div className="text-[11px] text-[var(--ws-text-secondary)] mt-0.5 line-clamp-2">
                              {item.whatHappened}
                            </div>
                            <span
                              className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                                item.accessOutcome === 'Denied'
                                  ? 'bg-[var(--status-alert-bg)] text-[var(--status-alert-text)] border-[var(--status-alert-border)]'
                                  : 'bg-[var(--ws-surface-alt)] text-[var(--ws-text)] border-[var(--ws-border)]'
                              }`}
                            >
                              {item.accessOutcome || 'Allowed'}
                            </span>
                          </td>
                          <td className="px-3 py-3 max-w-[165px]">
                            <IpAddressBadge ip={item.ipAddress} geoLocation={item.geoLocation} />
                          </td>
                          <td className="px-3 py-3 text-[var(--ws-text-secondary)] whitespace-nowrap">
                            {item.createdAt ? new Date(item.createdAt).toLocaleString() : '—'}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${statusBadgeStyle(
                                item.plainTone
                              )}`}
                            >
                              <StatusIcon tone={item.plainTone} />
                              <span>{item.plainStatus}</span>
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right whitespace-nowrap">
                            <Button
                              type="button"
                              variant="executive"
                              size="small"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedAlertId(item.id);
                              }}
                            >
                              View Details
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Recent File Activity Stream (Paginated) */}
            <div className="rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[var(--ws-border)] flex items-center justify-between">
                <h2 className="font-editorial text-base font-medium text-[var(--ws-text)]">
                  Recent Document &amp; File Activity
                </h2>
                <span className="text-[11px] text-[var(--ws-text-muted)]">
                  Page {pagination.page} of {totalPages}
                </span>
              </div>
              {fileEvents.length === 0 ? (
                <EmptyState
                  title="No file activity telemetry captured yet"
                  description="Uploads, previews, downloads, and sharing changes appear here automatically."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-[var(--ws-surface-alt)] text-[var(--ws-text-muted)] border-b border-[var(--ws-border)]">
                      <tr>
                        <th className="text-left px-4 py-2.5 font-medium">User &amp; UUID</th>
                        <th className="text-left px-4 py-2.5 font-medium">File</th>
                        <th className="text-left px-4 py-2.5 font-medium">Department</th>
                        <th className="text-left px-4 py-2.5 font-medium">Activity</th>
                        <th className="text-left px-4 py-2.5 font-medium">IP address</th>
                        <th className="text-left px-4 py-2.5 font-medium">Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--ws-border)]">
                      {fileEvents.map((ev) => (
                        <tr key={ev.id} className="hover:bg-[var(--ws-surface-alt)]">
                          <td className="px-4 py-2.5">
                            <div className="font-medium text-[var(--ws-text)]">{ev.userName}</div>
                            <div className="text-[10px] font-mono text-[var(--ws-text-muted)] truncate max-w-[150px]">
                              {ev.userUuid}
                            </div>
                          </td>
                          <td className="px-4 py-2.5 text-[var(--ws-text)] max-w-[160px] truncate">{ev.affectedFile}</td>
                          <td className="px-4 py-2.5 text-[var(--ws-text-secondary)]">{ev.department}</td>
                          <td className="px-4 py-2.5 text-[var(--ws-text)]">
                            {ev.whatHappened}
                            {ev.accessOutcome === 'Denied' && (
                              <span className="ml-2 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[var(--status-alert-bg)] text-[var(--status-alert-text)]">
                                Denied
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

      <AlertDetailModal
        alertId={selectedAlertId}
        onClose={() => setSelectedAlertId(null)}
        onActionComplete={() => loadFileActivity()}
      />
    </AppShell>
  );
}
