/**
 * ADMIN / HOD USER-FIRST AUDIT CONSOLE & FILE ACCESS HISTORY (PHASES 5 & 6)
 * - Default view shows a clean searchable directory of users (`Total Actions`, `Last Active`, `UUID`, `Role`, `Department`).
 * - Clicking any user opens an in-depth audit drill-down drawer with search, date & event filters, pagination,
 *   IP addresses, file UUIDs, details JSON, and CSV export.
 * - Tab 2 displays scoped File Access History (`User | User ID | Department | Action | File | IP Address | Date`).
 * - Strictly append-only: no edit/delete controls exist in UI or API.
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  Download,
  ClipboardList,
  CheckCircle2,
  AlertCircle,
  Users,
  FileClock,
  ChevronRight,
  X,
  Lock,
  RefreshCw,
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell.jsx';
import { Button } from '../../components/common/Button.jsx';
import { Select, SearchField } from '../../components/common/FormFields.jsx';
import { DataTable, Pagination } from '../../components/common/DataTable.jsx';
import { Avatar, EmptyState } from '../../components/common/FeedbackStates.jsx';
import { Tabs } from '../../components/common/Tabs.jsx';
import { IpAddressBadge } from '../../components/common/IpAddressBadge.jsx';
import { useAuthStore } from '../../shared/store/authStore.js';
import { apiClient } from '../../shared/api/client.js';

export function AdminAuditLogPage() {
  const { user: currentUser } = useAuthStore();
  const isFullAdmin = currentUser?.role === 'admin';

  const [activeTab, setActiveTab] = useState('users'); // 'users' | 'files'
  const [userSummaries, setUserSummaries] = useState([]);
  const [accessEvents, setAccessEvents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Overview filters
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 15;

  // User Drill-Down state
  const [selectedUser, setSelectedUser] = useState(null);
  const [drillLogs, setDrillLogs] = useState([]);
  const [drillLoading, setDrillLoading] = useState(false);
  const [drillSearch, setDrillSearch] = useState('');
  const [drillAction, setDrillAction] = useState('ALL');
  const [drillDateFrom, setDrillDateFrom] = useState('');
  const [drillDateTo, setDrillDateTo] = useState('');
  const [drillPage, setDrillPage] = useState(1);
  const drillPageSize = 12;

  const [exporting, setExporting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadData = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [usersRes, accessRes, deptRes] = await Promise.all([
        apiClient.get('/audit/users-summary'),
        apiClient.get('/access-history'),
        apiClient.get('/departments').catch(() => ({ data: { departments: [] } })),
      ]);
      setUserSummaries(usersRes.data?.users || []);
      setAccessEvents(accessRes.data?.events || []);
      setDepartments(deptRes.data?.departments || []);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Unable to load institutional audit records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openUserDrillDown = async (u) => {
    setSelectedUser(u);
    setDrillLoading(true);
    setDrillSearch('');
    setDrillAction('ALL');
    setDrillDateFrom('');
    setDrillDateTo('');
    setDrillPage(1);
    try {
      const res = await apiClient.get(`/audit/users/${u.id}`);
      setDrillLogs(res.data?.logs || []);
    } catch {
      setDrillLogs([]);
      setFeedback({ type: 'error', text: `Failed to load detailed activity for ${u.name}.` });
    } finally {
      setDrillLoading(false);
    }
  };

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return userSummaries.filter((u) => {
      if (deptFilter !== 'ALL' && (u.department || '').toLowerCase() !== deptFilter.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      return `${u.name} ${u.email} ${u.id} ${u.role} ${u.department}`.toLowerCase().includes(q);
    });
  }, [userSummaries, search, deptFilter]);

  const filteredAccess = useMemo(() => {
    const q = search.trim().toLowerCase();
    return accessEvents.filter((ev) => {
      if (deptFilter !== 'ALL' && (ev.department || '').toLowerCase() !== deptFilter.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      return `${ev.userName} ${ev.userId} ${ev.department} ${ev.action} ${ev.fileTitle} ${ev.ipAddress}`
        .toLowerCase()
        .includes(q);
    });
  }, [accessEvents, search, deptFilter]);

  const drillActions = useMemo(
    () => Array.from(new Set(drillLogs.map((l) => l.action).filter(Boolean))).sort(),
    [drillLogs]
  );

  const filteredDrillLogs = useMemo(() => {
    const q = drillSearch.trim().toLowerCase();
    return drillLogs.filter((l) => {
      if (drillAction !== 'ALL' && l.action !== drillAction) return false;
      if (drillDateFrom && l.timestamp && new Date(l.timestamp) < new Date(drillDateFrom)) return false;
      if (drillDateTo && l.timestamp) {
        const end = new Date(drillDateTo);
        end.setHours(23, 59, 59, 999);
        if (new Date(l.timestamp) > end) return false;
      }
      if (q) {
        const hay = `${l.action} ${l.item} ${l.resource} ${l.ipAddress} ${l.documentId || ''} ${l.outcome}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [drillLogs, drillSearch, drillAction, drillDateFrom, drillDateTo]);

  const activeRows = activeTab === 'users' ? filteredUsers : filteredAccess;
  const totalPages = Math.max(1, Math.ceil(activeRows.length / pageSize));
  const pagedRows = activeRows.slice((page - 1) * pageSize, page * pageSize);

  const drillTotalPages = Math.max(1, Math.ceil(filteredDrillLogs.length / drillPageSize));
  const pagedDrillLogs = filteredDrillLogs.slice(
    (drillPage - 1) * drillPageSize,
    drillPage * drillPageSize
  );

  const handleExportCsv = async () => {
    setExporting(true);
    setFeedback(null);
    try {
      const res = await apiClient.get('/admin/audit-logs/export', { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `faculty-guard-audit-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setFeedback({ type: 'success', text: 'Scoped audit trail CSV exported.' });
    } catch {
      setFeedback({ type: 'error', text: 'Failed to export audit CSV.' });
    } finally {
      setExporting(false);
    }
  };

  const handleExportDrillCsv = () => {
    if (!selectedUser || filteredDrillLogs.length === 0) return;
    const header = 'Timestamp,Actor,UserUUID,Action,Resource,DocumentUUID,IP,Outcome\n';
    const csvRows = filteredDrillLogs
      .map(
        (l) =>
          `"${l.timestamp}","${selectedUser.name}","${selectedUser.id}","${l.action}","${(l.item || '').replace(/"/g, '""')}","${l.documentId || ''}","${l.ipAddress || ''}","${l.outcome}"`
      )
      .join('\n');
    const blob = new Blob([header + csvRows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-${selectedUser.email?.split('@')[0] || 'user'}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const userColumns = [
    {
      key: 'name',
      label: 'User',
      render: (u) => (
        <div className="flex items-center gap-3 min-w-0">
          <Avatar name={u.name} size="sm" />
          <div className="min-w-0">
            <div className="font-medium text-[var(--ws-text)] truncate">{u.name}</div>
            <div className="text-[11px] font-mono text-[var(--ws-text-muted)] truncate" title={u.id}>
              UUID: {u.id?.slice(0, 13)}…
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      label: 'Role',
      render: (u) => (
        <span className="px-2 py-0.5 rounded-md text-xs bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] text-[var(--ws-text)]">
          {u.role === 'head_of_dept' ? 'HOD' : u.role}
        </span>
      ),
    },
    { key: 'department', label: 'Department' },
    {
      key: 'totalActions',
      label: 'Total Actions',
      align: 'right',
      render: (u) => (
        <span className="font-mono text-xs font-semibold text-[var(--ws-text)] tabular-nums">
          {u.totalActions}
        </span>
      ),
    },
    {
      key: 'lastActive',
      label: 'Last Active',
      render: (u) => <span className="text-xs text-[var(--ws-text-secondary)] whitespace-nowrap">{u.lastActive}</span>,
    },
    {
      key: 'inspect',
      label: 'Activity',
      align: 'right',
      render: (u) => (
        <button
          type="button"
          onClick={() => openUserDrillDown(u)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface)] hover:border-[var(--ws-accent)] text-xs font-medium text-[var(--ws-text)] cursor-pointer"
        >
          <span>Inspect</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      ),
    },
  ];

  const accessColumns = [
    {
      key: 'userName',
      label: 'User & ID',
      render: (ev) => (
        <div className="min-w-0">
          <div className="font-medium text-[var(--ws-text)] truncate">{ev.userName}</div>
          <div className="text-[10px] font-mono text-[var(--ws-text-muted)] truncate" title={ev.userId}>
            {ev.userId}
          </div>
        </div>
      ),
    },
    { key: 'department', label: 'Department' },
    { key: 'action', label: 'Action' },
    {
      key: 'fileTitle',
      label: 'File',
      render: (ev) => (
        <div className="min-w-0 max-w-[260px]">
          <div className="text-xs font-medium text-[var(--ws-text)] [overflow-wrap:anywhere]" title={ev.fileTitle}>
            {ev.fileTitle}
          </div>
          {ev.documentId && ev.documentId !== '—' && (
            <div className="text-[10px] font-mono text-[var(--ws-text-muted)] truncate">
              Doc: {ev.documentId.slice(0, 12)}…
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'ipAddress',
      label: 'IP Address',
      render: (ev) => (
        <IpAddressBadge
          ip={ev.ipDisplay || ev.ipAddress}
          geoLocation={ev.geoLocation || ev.details?.geoLocation}
          compact
        />
      ),
    },
    {
      key: 'timeLabel',
      label: 'Date',
      render: (ev) => <span className="font-mono text-xs text-[var(--ws-text-secondary)] whitespace-nowrap">{ev.timeLabel}</span>,
    },
  ];

  return (
    <AppShell role="admin" title="Audit & Access History" breadcrumbs={['Audit Log']}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[var(--ws-border)]">
          <div>
            <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[var(--ws-text)]">
              Audit &amp; access oversight
            </h1>
            <p className="text-sm text-[var(--ws-text-secondary)] mt-1">
              User-first chronological activity across{' '}
              <span className="font-medium text-[var(--ws-text)]">
                {isFullAdmin ? 'all institutional departments' : `${currentUser?.department || 'your department'}`}
              </span>
              . Records are append-only.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface-alt)] text-[11px] font-medium text-[var(--ws-text-secondary)]">
              <Lock className="w-3 h-3 text-[var(--ws-accent)]" />
              Append-only log
            </span>
            <Button variant="secondary" size="small" disabled={exporting} onClick={handleExportCsv}>
              <Download className="w-3.5 h-3.5 mr-1.5" />
              {exporting ? 'Exporting...' : 'Export CSV'}
            </Button>
          </div>
        </div>

        <Tabs
          activeTab={activeTab}
          onChange={(id) => {
            setActiveTab(id);
            setPage(1);
          }}
          tabs={[
            { id: 'users', label: 'User Activity Directory', count: filteredUsers.length, icon: Users },
            { id: 'files', label: 'File Access History', count: filteredAccess.length, icon: FileClock },
          ]}
        />

        {feedback && (
          <div
            className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
              feedback.type === 'success'
                ? 'bg-[var(--status-safe-bg)] border-[var(--status-safe-border)] text-[var(--status-safe-text)]'
                : 'bg-[var(--status-alert-bg)] border-[var(--status-alert-border)] text-[var(--status-alert-text)]'
            }`}
          >
            {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span>{feedback.text}</span>
          </div>
        )}

        {errorMsg && (
          <div className="p-4 rounded-xl border border-[var(--status-alert-border)] bg-[var(--status-alert-bg)] flex items-center justify-between gap-3 text-xs text-[var(--status-alert-text)]">
            <span>{errorMsg}</span>
            <Button variant="secondary" size="small" onClick={loadData}>
              <RefreshCw className="w-3.5 h-3.5 mr-1" />
              Retry
            </Button>
          </div>
        )}

        <div className="bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-2xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className={isFullAdmin ? 'md:col-span-8' : 'md:col-span-12'}>
            <SearchField
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              onClear={() => {
                setSearch('');
                setPage(1);
              }}
              placeholder={
                activeTab === 'users'
                  ? 'Search users by name, UUID, email, role, or department...'
                  : 'Search file access events by user, file title, action, or IP address...'
              }
            />
          </div>
          {isFullAdmin && (
            <div className="md:col-span-4">
              <Select
                aria-label="Filter by department"
                value={deptFilter}
                onChange={(e) => {
                  setDeptFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="ALL">All Departments</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.name}>{d.name}</option>
                ))}
              </Select>
            </div>
          )}
        </div>

        <DataTable
          rows={pagedRows}
          columns={activeTab === 'users' ? userColumns : accessColumns}
          loading={loading}
          onRowClick={activeTab === 'users' ? openUserDrillDown : undefined}
          emptyState={
            <EmptyState
              icon={ClipboardList}
              title={activeTab === 'users' ? 'No matching user records' : 'No file access events recorded'}
              description="Matching scoped activity will appear here once database events are recorded."
            />
          }
        />

        <Pagination page={page} totalPages={totalPages} totalItems={activeRows.length} onPageChange={setPage} />
      </div>

      {/* USER AUDIT DRILL-DOWN MODAL / PANEL */}
      {selectedUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141812]/55 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="drilldown-user-title"
        >
          <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] shadow-2xl overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-[var(--ws-border)] flex items-start justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar name={selectedUser.name} size="md" />
                <div className="min-w-0">
                  <h2 id="drilldown-user-title" className="font-editorial text-2xl font-medium text-[var(--ws-text)] truncate">
                    {selectedUser.name}
                  </h2>
                  <p className="text-xs text-[var(--ws-text-secondary)] truncate">
                    {selectedUser.role === 'head_of_dept' ? 'HOD' : selectedUser.role} · {selectedUser.department} ·{' '}
                    <span className="font-mono">{selectedUser.id}</span>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <Button variant="secondary" size="small" onClick={handleExportDrillCsv} disabled={filteredDrillLogs.length === 0}>
                  <Download className="w-3.5 h-3.5 mr-1.5" />
                  Export User CSV
                </Button>
                <button
                  type="button"
                  onClick={() => setSelectedUser(null)}
                  aria-label="Close audit drill-down"
                  className="p-1.5 rounded-lg text-[var(--ws-text-muted)] hover:text-[var(--ws-text)] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-4 border-b border-[var(--ws-border)] bg-[var(--ws-surface-alt)] grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-5">
                <SearchField
                  value={drillSearch}
                  onChange={(e) => {
                    setDrillSearch(e.target.value);
                    setDrillPage(1);
                  }}
                  onClear={() => {
                    setDrillSearch('');
                    setDrillPage(1);
                  }}
                  placeholder="Search actions, files, IP, file ID..."
                />
              </div>
              <div className="sm:col-span-3">
                <Select
                  aria-label="Filter user actions"
                  value={drillAction}
                  onChange={(e) => {
                    setDrillAction(e.target.value);
                    setDrillPage(1);
                  }}
                >
                  <option value="ALL">All events</option>
                  {drillActions.map((act) => (
                    <option key={act} value={act}>{act}</option>
                  ))}
                </Select>
              </div>
              <div className="sm:col-span-2">
                <input
                  type="date"
                  aria-label="From date"
                  value={drillDateFrom}
                  onChange={(e) => {
                    setDrillDateFrom(e.target.value);
                    setDrillPage(1);
                  }}
                  className="w-full px-2.5 py-2 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] text-xs text-[var(--ws-text)]"
                />
              </div>
              <div className="sm:col-span-2">
                <input
                  type="date"
                  aria-label="To date"
                  value={drillDateTo}
                  onChange={(e) => {
                    setDrillDateTo(e.target.value);
                    setDrillPage(1);
                  }}
                  className="w-full px-2.5 py-2 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] text-xs text-[var(--ws-text)]"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {drillLoading ? (
                <p className="text-xs text-[var(--ws-text-secondary)] py-8 text-center">Loading recorded user events...</p>
              ) : pagedDrillLogs.length === 0 ? (
                <EmptyState
                  icon={ClipboardList}
                  title="No matching audit actions"
                  description="No recorded events match the selected filters for this user."
                />
              ) : (
                <div className="divide-y divide-[var(--ws-border)] border border-[var(--ws-border)] rounded-xl bg-[var(--ws-surface)]">
                  {pagedDrillLogs.map((l) => (
                    <div key={l.id} className="p-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3 text-xs">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-[var(--ws-text)]">{l.action}</span>
                          <span className="px-2 py-0.5 rounded-md bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] text-[10px] font-medium">
                            {l.outcome}
                          </span>
                        </div>
                        <div className="text-[var(--ws-text-secondary)] [overflow-wrap:anywhere]">
                          Resource: <span className="text-[var(--ws-text)] font-medium">{l.item}</span>
                          {l.documentId && (
                            <span className="ml-2 font-mono text-[10px] text-[var(--ws-text-muted)]">
                              File UUID: {l.documentId}
                            </span>
                          )}
                        </div>
                        {l.details && Object.keys(l.details).length > 0 && (
                          <div className="text-[11px] font-mono text-[var(--ws-text-muted)] [overflow-wrap:anywhere] bg-[var(--ws-surface-alt)] px-2.5 py-1.5 rounded-lg border border-[var(--ws-border)]">
                            {l.details.previousStatus && l.details.nextStatus
                              ? `status: ${l.details.previousStatus} -> ${l.details.nextStatus}`
                              : l.details.reason
                              ? `reason: ${l.details.reason}`
                              : l.details.grantee
                              ? `grantee: ${l.details.grantee} (${l.details.permissionLevel || 'view'})`
                              : l.details.userAgent
                              ? `client: ${l.details.userAgent.slice(0, 72)}`
                              : JSON.stringify(l.details)}
                          </div>
                        )}
                      </div>
                      <div className="flex-shrink-0 text-right space-y-1">
                        <div className="font-mono text-[var(--ws-text)]">{l.time}</div>
                        <div className="flex justify-end">
                          <IpAddressBadge
                            ip={l.ipDisplay || l.ipAddress}
                            geoLocation={l.geoLocation || l.details?.geoLocation}
                            compact
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <Pagination
                page={drillPage}
                totalPages={drillTotalPages}
                totalItems={filteredDrillLogs.length}
                onPageChange={setDrillPage}
              />
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default AdminAuditLogPage;
