/**
 * ADMIN / HOD FACULTY & USER DIRECTORY
 * Real institutional user management (/users), department & status filters, pagination,
 * account inspection with recent activity, invite faculty, edit fields/department,
 * role assignment (admin only), lock/activate toggle, and password reset trigger.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Building2,
  UserPlus,
  Lock,
  Unlock,
  KeyRound,
  Pencil,
  Eye,
  LogOut,
  X,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell.jsx';
import { SupabaseStatusBanner } from '../../components/common/SupabaseStatusBanner.jsx';
import { Button } from '../../components/common/Button.jsx';
import { Input, Select, SearchField } from '../../components/common/FormFields.jsx';
import { DataTable, Pagination } from '../../components/common/DataTable.jsx';
import { ConfirmDialog } from '../../components/common/ConfirmDialog.jsx';
import { Avatar, EmptyState } from '../../components/common/FeedbackStates.jsx';
import { IpAddressBadge } from '../../components/common/IpAddressBadge.jsx';
import { useAuthStore } from '../../shared/store/authStore.js';
import { apiClient } from '../../shared/api/client.js';

export function AdminUsersPage() {
  const { user: currentUser } = useAuthStore();
  const isFullAdmin = currentUser?.role === 'admin';

  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [supabaseStatus, setSupabaseStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteForm, setInviteForm] = useState({ name: '', email: '', department: '', role: 'faculty' });
  const [editUser, setEditUser] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', designation: '', department: '' });
  const [inspectUser, setInspectUser] = useState(null);
  const [inspectTab, setInspectTab] = useState('overview');
  const [securityProfile, setSecurityProfile] = useState(null);
  const [securityProfileLoading, setSecurityProfileLoading] = useState(false);

  const loadUserSecurityProfile = async (userId) => {
    setSecurityProfileLoading(true);
    try {
      const res = await apiClient.get(`/security/users/${userId}/profile`);
      setSecurityProfile(res.data || null);
    } catch {
      setSecurityProfile({ error: 'Could not load security profile for this account.' });
    } finally {
      setSecurityProfileLoading(false);
    }
  };

  useEffect(() => {
    if (inspectUser) {
      setInspectTab('overview');
      setSecurityProfile(null);
      loadUserSecurityProfile(inspectUser.id);
    }
  }, [inspectUser?.id]);

  const [confirmState, setConfirmState] = useState(null); // { type: 'status' | 'reset' | 'revoke', member, nextStatus? }
  const [actionReason, setActionReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [usersRes, deptRes, logsRes] = await Promise.all([
        apiClient.get('/users').catch(() => ({ data: { users: [] } })),
        apiClient.get('/departments').catch(() => ({ data: { departments: [] } })),
        apiClient.get('/admin/audit-logs').catch(() => ({ data: { logs: [] } })),
      ]);
      setUsers(usersRes.data?.users || []);
      let deptList = deptRes.data?.departments || [];
      if (!isFullAdmin && currentUser?.department) {
        deptList = deptList.filter((d) => d.name.toLowerCase() === currentUser.department.toLowerCase());
      }
      setDepartments(deptList);
      setAuditLogs(logsRes.data?.logs || []);
      setSupabaseStatus(deptRes.data?.storageUnavailable ? deptRes.data.supabaseStatus : null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [currentUser?.role, currentUser?.department]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (deptFilter !== 'ALL' && (u.department || '').toLowerCase() !== deptFilter.toLowerCase()) {
        return false;
      }
      if (statusFilter !== 'ALL' && (u.status || 'active').toLowerCase() !== statusFilter.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      const hay = `${u.name || ''} ${u.email || ''} ${u.department || ''} ${u.role || ''} ${u.designation || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [users, search, deptFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize));
  const pagedUsers = filteredUsers.slice((page - 1) * pageSize, page * pageSize);

  const handleRoleChange = async (member, nextRole) => {
    setFeedback(null);
    try {
      await apiClient.patch(`/users/${member.id}/role`, { role: nextRole });
      setFeedback({ type: 'success', text: `Updated role for ${member.name || member.email} to ${nextRole}.` });
      await loadAll();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Unable to change role.' });
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmState) return;
    const needsReason =
      confirmState.type === 'revoke' ||
      (confirmState.type === 'status' && ['locked', 'suspended', 'archived'].includes(confirmState.nextStatus));
    if (needsReason && actionReason.trim().length < 4) {
      setFeedback({ type: 'error', text: 'Please enter a brief operational reason (at least 4 characters).' });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      if (confirmState.type === 'status') {
        await apiClient.patch(`/users/${confirmState.member.id}/status`, {
          status: confirmState.nextStatus,
          reason: actionReason.trim() || 'Account reactivated',
        });
        setFeedback({
          type: 'success',
          text: `${confirmState.member.name} updated to ${confirmState.nextStatus}${
            ['locked', 'suspended', 'archived'].includes(confirmState.nextStatus)
              ? ' and active sessions terminated.'
              : '.'
          }`,
        });
      } else if (confirmState.type === 'revoke') {
        const res = await apiClient.post(`/users/${confirmState.member.id}/revoke-sessions`, {
          reason: actionReason.trim(),
          suspendAccount: false,
        });
        setFeedback({
          type: 'success',
          text: res.data?.message || `Active sessions terminated for ${confirmState.member.name}.`,
        });
      } else if (confirmState.type === 'reset') {
        const res = await apiClient.post(`/users/${confirmState.member.id}/reset-password`);
        setFeedback({
          type: 'success',
          text: res.data?.message || `Password reset initiated for ${confirmState.member.email}.`,
        });
      }
      setConfirmState(null);
      setActionReason('');
      await loadAll();
    } catch (err) {
      setConfirmState(null);
      setActionReason('');
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Action failed.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleInviteSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      await apiClient.post('/admin/users/invite', {
        ...inviteForm,
        department: inviteForm.department || currentUser?.department || departments[0]?.name || 'Physics',
      });
      setInviteOpen(false);
      setInviteForm({ name: '', email: '', department: '', role: 'faculty' });
      setFeedback({ type: 'success', text: 'Invitation saved and onboarding account prepared.' });
      await loadAll();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to invite member.' });
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (member) => {
    setEditUser(member);
    setEditForm({
      name: member.name || '',
      designation: member.designation || '',
      department: member.department || 'Physics',
    });
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editUser) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await apiClient.patch(`/users/${editUser.id}`, editForm);
      setEditUser(null);
      setFeedback({ type: 'success', text: `Updated profile details for ${editForm.name}.` });
      await loadAll();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Could not update member details.' });
    } finally {
      setSubmitting(false);
    }
  };

  const inspectActivity = useMemo(() => {
    if (!inspectUser) return [];
    const targetEmail = (inspectUser.email || '').toLowerCase();
    return auditLogs
      .filter((l) => (l.actorEmail || '').toLowerCase() === targetEmail)
      .slice(0, 8);
  }, [inspectUser, auditLogs]);

  const columns = [
    {
      key: 'name',
      label: 'Faculty / Member',
      render: (m) => (
        <div className="flex items-center gap-3 min-w-0">
          <Avatar name={m.name} src={m.avatarUrl} size="sm" />
          <div className="min-w-0">
            <div className="font-medium text-[var(--ws-text)] truncate">{m.name}</div>
            <div className="text-xs text-[var(--ws-text-secondary)] truncate">{m.email}</div>
            <div className="text-[10px] font-mono text-[var(--ws-text-muted)] truncate" title={m.id}>
              UUID: {m.id?.slice(0, 12)}…
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'department',
      label: 'Department',
      render: (m) => (
        <div className="text-xs">
          <div className="font-medium text-[var(--ws-text)]">{m.department}</div>
          {m.designation && <div className="text-[var(--ws-text-muted)]">{m.designation}</div>}
        </div>
      ),
    },
    {
      key: 'role',
      label: 'Role',
      render: (m) =>
        isFullAdmin ? (
          <select
            aria-label={`Role for ${m.name}`}
            value={m.role || 'faculty'}
            onChange={(e) => handleRoleChange(m, e.target.value)}
            className="px-2.5 py-1 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface)] text-xs text-[var(--ws-text)] cursor-pointer"
          >
            <option value="faculty">Faculty</option>
            <option value="head_of_dept">HOD</option>
            <option value="admin">Admin</option>
          </select>
        ) : (
          <span className="px-2 py-0.5 rounded-md text-xs bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] text-[var(--ws-text)]">
            {m.role === 'head_of_dept' ? 'HOD' : m.role}
          </span>
        ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (m) => {
        const s = (m.status || 'active').toLowerCase();
        const tone =
          s === 'locked' || s === 'suspended'
            ? 'bg-[var(--status-alert-bg)] text-[var(--status-alert-text)] border-[var(--status-alert-border)]'
            : s === 'pending_verification'
            ? 'bg-[var(--status-warn-bg)] text-[var(--status-warn-text)] border-[var(--status-warn-border)]'
            : 'bg-[var(--status-safe-bg)] text-[var(--status-safe-text)] border-[var(--status-safe-border)]';
        return (
          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${tone}`}>
            {s.replace('_', ' ')}
          </span>
        );
      },
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (m) => {
        const isLocked = ['locked', 'suspended', 'archived'].includes((m.status || '').toLowerCase());
        const isSelf = currentUser?.id === m.id || currentUser?.email?.toLowerCase() === m.email?.toLowerCase();
        const hodBlockedTarget = !isFullAdmin && (m.role === 'admin' || m.role === 'head_of_dept');
        const guardDisabled = isSelf || hodBlockedTarget;
        return (
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => setInspectUser(m)}
              title="Inspect profile & activity"
              aria-label={`Inspect ${m.name}`}
              className="p-1.5 rounded-lg border border-[var(--ws-border)] text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => openEditModal(m)}
              disabled={hodBlockedTarget}
              title="Edit details & department"
              aria-label={`Edit ${m.name}`}
              className="p-1.5 rounded-lg border border-[var(--ws-border)] text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setConfirmState({ type: 'reset', member: m })}
              disabled={hodBlockedTarget}
              title="Send password reset link"
              aria-label={`Reset password for ${m.name}`}
              className="p-1.5 rounded-lg border border-[var(--ws-border)] text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <KeyRound className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={guardDisabled}
              onClick={() => {
                setActionReason('');
                setConfirmState({ type: 'revoke', member: m });
              }}
              title={guardDisabled ? 'Protected account' : 'Force sign-out all active sessions'}
              aria-label={`Force sign-out ${m.name}`}
              className="p-1.5 rounded-lg border border-[var(--ws-border)] text-[var(--status-warn-text)] hover:bg-[var(--status-warn-bg)] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={guardDisabled}
              onClick={() => {
                setActionReason('');
                setConfirmState({
                  type: 'status',
                  member: m,
                  nextStatus: isLocked ? 'active' : 'suspended',
                });
              }}
              title={
                guardDisabled
                  ? 'Protected account'
                  : isLocked
                  ? 'Reactivate account'
                  : 'Suspend account & revoke sessions'
              }
              aria-label={isLocked ? `Reactivate ${m.name}` : `Suspend ${m.name}`}
              className={`p-1.5 rounded-lg border border-[var(--ws-border)] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                isLocked
                  ? 'text-[var(--status-safe-text)] hover:bg-[var(--status-safe-bg)]'
                  : 'text-[var(--status-alert-text)] hover:bg-[var(--status-alert-bg)]'
              }`}
            >
              {isLocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <AppShell role="admin" title="Faculty & Users" breadcrumbs={['Faculty & Users']}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[var(--ws-border)]">
          <div>
            <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[var(--ws-text)]">
              Faculty &amp; users
            </h1>
            <p className="text-sm text-[var(--ws-text-secondary)] mt-1">
              Manage authorized academic accounts, department assignments, verification status, and credentials.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/admin/departments">
              <Button variant="secondary" size="small">
                <Building2 className="w-3.5 h-3.5 mr-1.5" />
                Departments
              </Button>
            </Link>
            <Button
              variant="executive"
              size="small"
              onClick={() => {
                setInviteForm({
                  name: '',
                  email: '',
                  department: departments[0]?.name || currentUser?.department || 'Physics',
                  role: 'faculty',
                });
                setInviteOpen(true);
              }}
            >
              <UserPlus className="w-3.5 h-3.5 mr-1.5" />
              Invite Faculty
            </Button>
          </div>
        </div>

        <SupabaseStatusBanner status={supabaseStatus} onRetry={loadAll} />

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

        {/* FILTERS */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6">
            <SearchField
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              onClear={() => setSearch('')}
              placeholder="Search faculty by name, email, designation, or department..."
            />
          </div>
          <div className="md:col-span-3">
            <Select
              aria-label="Filter by department"
              value={deptFilter}
              onChange={(e) => {
                setDeptFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="ALL">All Authorized Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.name}>{d.name}</option>
              ))}
            </Select>
          </div>
          <div className="md:col-span-3">
            <Select
              aria-label="Filter by account status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="ALL">All Statuses</option>
              <option value="active">Active</option>
              <option value="pending_verification">Pending Verification</option>
              <option value="locked">Paused / Locked</option>
              <option value="suspended">Suspended</option>
            </Select>
          </div>
        </div>

        <DataTable
          columns={columns}
          rows={pagedUsers}
          loading={loading}
          emptyState={
            <EmptyState
              icon={Users}
              title="No matching faculty accounts"
              description="Adjust filters or invite a new faculty member into your institution."
            />
          }
        />

        <Pagination
          page={page}
          totalPages={totalPages}
          totalItems={filteredUsers.length}
          pageSize={pageSize}
          onPageChange={setPage}
        />
      </div>

      {/* INVITE FACULTY MODAL */}
      {inviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141812]/50 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-xl font-medium text-[var(--ws-text)]">Invite faculty member</h2>
              <button type="button" onClick={() => setInviteOpen(false)} className="text-[var(--ws-text-muted)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleInviteSubmit} className="space-y-4">
              <Input
                id="inv-name"
                label="Full name"
                required
                value={inviteForm.name}
                onChange={(e) => setInviteForm({ ...inviteForm, name: e.target.value })}
                placeholder="Dr. Ananya Rao"
              />
              <Input
                id="inv-email"
                type="email"
                label="Institutional email"
                required
                value={inviteForm.email}
                onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
                placeholder="name@college.edu"
              />
              <div className="grid grid-cols-2 gap-3">
                <Select
                  id="inv-dept"
                  label="Department"
                  disabled={!isFullAdmin}
                  value={inviteForm.department}
                  onChange={(e) => setInviteForm({ ...inviteForm, department: e.target.value })}
                >
                  {departments.map((d) => (
                    <option key={d.id} value={d.name}>{d.name}</option>
                  ))}
                </Select>
                <Select
                  id="inv-role"
                  label="Role"
                  disabled={!isFullAdmin}
                  value={inviteForm.role}
                  onChange={(e) => setInviteForm({ ...inviteForm, role: e.target.value })}
                >
                  <option value="faculty">Faculty</option>
                  {isFullAdmin && <option value="head_of_dept">HOD</option>}
                  {isFullAdmin && <option value="admin">Admin</option>}
                </Select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="secondary" size="small" onClick={() => setInviteOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="executive" size="small" disabled={submitting}>
                  {submitting ? 'Sending...' : 'Create & Invite'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT USER MODAL */}
      {editUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141812]/50 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-xl font-medium text-[var(--ws-text)]">Edit member record</h2>
              <button type="button" onClick={() => setEditUser(null)} className="text-[var(--ws-text-muted)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <Input
                id="edit-name"
                label="Full name"
                required
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              />
              <Input
                id="edit-designation"
                label="Academic designation"
                value={editForm.designation}
                onChange={(e) => setEditForm({ ...editForm, designation: e.target.value })}
                placeholder="e.g. Associate Professor"
              />
              <Select
                id="edit-dept"
                label="Assigned Department"
                disabled={!isFullAdmin}
                value={editForm.department}
                onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.name}>{d.name}</option>
                ))}
              </Select>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="secondary" size="small" onClick={() => setEditUser(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="executive" size="small" disabled={submitting}>
                  {submitting ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* INSPECT PROFILE & SECURITY MODAL */}
      {inspectUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141812]/50 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] shadow-xl p-6 space-y-4 max-h-[90vh] flex flex-col">
            <div className="flex items-start justify-between gap-4 border-b border-[var(--ws-border)] pb-3">
              <div className="flex items-center gap-3">
                <Avatar name={inspectUser.name} src={inspectUser.avatarUrl} size="md" />
                <div>
                  <h2 className="font-editorial text-xl font-medium text-[var(--ws-text)]">{inspectUser.name}</h2>
                  <div className="text-xs text-[var(--ws-text-secondary)]">
                    {inspectUser.email} · {inspectUser.department}
                  </div>
                </div>
              </div>
              <button type="button" onClick={() => setInspectUser(null)} className="text-[var(--ws-text-muted)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="flex items-center gap-2 border-b border-[var(--ws-border)] pb-2 text-xs">
              <button
                type="button"
                onClick={() => setInspectTab('overview')}
                className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer ${
                  inspectTab === 'overview'
                    ? 'bg-[var(--ws-accent)] text-[var(--ws-accent-fg)]'
                    : 'text-[var(--ws-text-secondary)] hover:bg-[var(--ws-surface-alt)]'
                }`}
              >
                Account Overview
              </button>
              <button
                type="button"
                onClick={() => setInspectTab('security')}
                className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer ${
                  inspectTab === 'security'
                    ? 'bg-[var(--ws-accent)] text-[var(--ws-accent-fg)]'
                    : 'text-[var(--ws-text-secondary)] hover:bg-[var(--ws-surface-alt)]'
                }`}
              >
                {(() => {
                  const n = securityProfile?.securitySummary?.openAlertsCount ?? 0;
                  return `Security Profile (${n} ${n === 1 ? 'Alert' : 'Alerts'})`;
                })()}
              </button>
            </div>

            <div className="overflow-y-auto flex-1 space-y-4 pr-1">
              {inspectTab === 'overview' ? (
                <>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] col-span-2">
                      <div className="text-[var(--ws-text-muted)]">User UUID</div>
                      <div className="font-mono text-[11px] text-[var(--ws-text)] mt-0.5 break-all">{inspectUser.id}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)]">
                      <div className="text-[var(--ws-text-muted)]">Role &amp; Status</div>
                      <div className="font-semibold text-[var(--ws-text)] mt-0.5">
                        {inspectUser.role} · {inspectUser.status}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)]">
                      <div className="text-[var(--ws-text-muted)]">Registered &amp; Last Active</div>
                      <div className="font-semibold text-[var(--ws-text)] mt-0.5">
                        {inspectUser.createdAt ? new Date(inspectUser.createdAt).toLocaleDateString() : '—'} ·{' '}
                        {inspectUser.lastActive || 'Recently'}
                      </div>
                    </div>
                    {inspectUser.suspensionReason && (
                      <div className="p-3 rounded-xl bg-[var(--status-alert-bg)] border border-[var(--status-alert-border)] col-span-2">
                        <div className="text-[var(--status-alert-text)] font-medium">Suspension / Revocation Note</div>
                        <div className="text-[var(--ws-text)] mt-0.5">{inspectUser.suspensionReason}</div>
                      </div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-[var(--ws-text)]">Recent Account Activity</div>
                    {inspectActivity.length === 0 ? (
                      <p className="text-xs text-[var(--ws-text-muted)] py-3">No recent activity logged for this account.</p>
                    ) : (
                      <div className="divide-y divide-[var(--ws-border)] max-h-56 overflow-y-auto text-xs">
                        {inspectActivity.map((log) => (
                          <div key={log.id} className="py-2 flex justify-between gap-3">
                            <span className="text-[var(--ws-text)] truncate">{log.action} · {log.item}</span>
                            <span className="text-[var(--ws-text-muted)] flex-shrink-0">{log.time}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              ) : securityProfileLoading ? (
                <p className="text-xs text-[var(--ws-text-muted)] py-6 text-center">Loading security telemetry...</p>
              ) : securityProfile?.error ? (
                <p className="text-xs text-[var(--status-alert-text)]">{securityProfile.error}</p>
              ) : (
                securityProfile && (
                  <div className="space-y-4 text-xs">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <div className="p-2.5 rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)]">
                        <div className="text-[var(--ws-text-muted)]">Events</div>
                        <div className="font-mono font-semibold text-sm text-[var(--ws-text)]">{securityProfile.securitySummary?.totalEvents ?? 0}</div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)]">
                        <div className="text-[var(--ws-text-muted)]">Failed Logins</div>
                        <div className="font-mono font-semibold text-sm text-[var(--ws-text)]">{securityProfile.securitySummary?.failedLogins ?? 0}</div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)]">
                        <div className="text-[var(--ws-text-muted)]">Devices / Passkeys</div>
                        <div className="font-mono font-semibold text-sm text-[var(--ws-text)]">
                          {securityProfile.securitySummary?.knownDevicesCount ?? 0} / {securityProfile.securitySummary?.registeredPasskeys ?? 0}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)]">
                        <div className="text-[var(--ws-text-muted)]">Open Alerts / Cases</div>
                        <div className="font-mono font-semibold text-sm text-[var(--ws-text)]">
                          {securityProfile.securitySummary?.openAlertsCount ?? 0} / {securityProfile.securitySummary?.investigationsCount ?? 0}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="font-semibold text-[var(--ws-text)]">Recent Logins &amp; Network Sessions</div>
                      {(securityProfile.loginHistory || []).length === 0 ? (
                        <p className="text-[var(--ws-text-muted)]">No login history recorded yet.</p>
                      ) : (
                        <div className="divide-y divide-[var(--ws-border)] border border-[var(--ws-border)] rounded-xl max-h-40 overflow-y-auto">
                          {securityProfile.loginHistory.slice(0, 10).map((ev) => (
                            <div key={ev.id} className="p-2.5 flex justify-between gap-2">
                              <div>
                                <span className="font-mono font-medium text-[var(--ws-text)] mr-2">{ev.eventType}</span>
                                <span className="text-[var(--ws-text-secondary)]">{ev.outcome}</span>
                                <div className="flex flex-wrap items-center gap-2 mt-0.5">
                                  <IpAddressBadge ip={ev.ipDisplay || ev.ipAddress} geoLocation={ev.geoLocation} compact />
                                  <span className="font-mono text-[10px] text-[var(--ws-text-muted)]">· Device {ev.deviceHash || '—'}</span>
                                </div>
                              </div>
                              <div className="text-[10px] text-[var(--ws-text-muted)] whitespace-nowrap">
                                {new Date(ev.createdAt).toLocaleString()}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <div className="font-semibold text-[var(--ws-text)]">Recent Document &amp; Permission Activity</div>
                      {(securityProfile.recentDocumentActivity || []).length === 0 ? (
                        <p className="text-[var(--ws-text-muted)]">No document telemetry recorded yet.</p>
                      ) : (
                        <div className="divide-y divide-[var(--ws-border)] border border-[var(--ws-border)] rounded-xl max-h-40 overflow-y-auto">
                          {securityProfile.recentDocumentActivity.slice(0, 10).map((ev) => (
                            <div key={ev.id} className="p-2.5 flex justify-between gap-2">
                              <div className="truncate">
                                <span className="font-mono font-medium text-[var(--ws-text)] mr-2">{ev.eventType}</span>
                                <span className="text-[var(--ws-text-secondary)]">{ev.documentTitle || 'Account action'}</span>
                              </div>
                              <div className="text-[10px] text-[var(--ws-text-muted)] whitespace-nowrap">
                                {new Date(ev.createdAt).toLocaleString()}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {securityProfile.canMutateAccount && (
                      <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-[var(--ws-border)]">
                        <Button
                          type="button"
                          variant="secondary"
                          size="small"
                          onClick={() => {
                            setInspectUser(null);
                            setConfirmState({ type: 'revoke', member: inspectUser });
                          }}
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>Revoke Sessions</span>
                        </Button>
                        <Button
                          type="button"
                          variant="danger"
                          size="small"
                          onClick={() => {
                            setInspectUser(null);
                            setConfirmState({ type: 'status', member: inspectUser, nextStatus: 'suspended' });
                          }}
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>Suspend Account</span>
                        </Button>
                      </div>
                    )}
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      )}

      {confirmState && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141812]/50 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] shadow-xl p-6 space-y-4">
            <h2 className="font-editorial text-xl font-medium text-[var(--ws-text)]">
              {confirmState.type === 'reset'
                ? `Send password reset to ${confirmState.member?.name}?`
                : confirmState.type === 'revoke'
                ? `Force sign-out all sessions for ${confirmState.member?.name}?`
                : confirmState.nextStatus === 'active'
                ? `Reactivate ${confirmState.member?.name}?`
                : `Suspend account for ${confirmState.member?.name}?`}
            </h2>
            <p className="text-xs text-[var(--ws-text-secondary)] leading-relaxed">
              {confirmState.type === 'reset'
                ? 'A secure password reset link will be prepared via Firebase and logged in the institutional audit trail.'
                : confirmState.type === 'revoke'
                ? 'Immediately revokes active Firebase refresh tokens and signed Faculty Guard session tokens.'
                : confirmState.nextStatus === 'active'
                ? 'Re-enables account sign-in and authorized document access.'
                : 'Suspends account login, disables Firebase account access, and forces immediate session termination.'}
            </p>
            {(confirmState.type === 'revoke' ||
              (confirmState.type === 'status' &&
                ['locked', 'suspended', 'archived'].includes(confirmState.nextStatus))) && (
              <div>
                <label className="block text-xs font-medium text-[var(--ws-text)] mb-1">
                  Operational reason (required &amp; logged)
                </label>
                <input
                  type="text"
                  value={actionReason}
                  onChange={(e) => setActionReason(e.target.value)}
                  placeholder="e.g. Compromised session alert / semester leave"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] text-xs text-[var(--ws-text)] focus:outline-none focus:border-[var(--ws-accent)]"
                />
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                size="small"
                onClick={() => {
                  setConfirmState(null);
                  setActionReason('');
                }}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant={
                  confirmState.type === 'revoke' ||
                  (confirmState.type === 'status' && confirmState.nextStatus !== 'active')
                    ? 'danger'
                    : 'executive'
                }
                size="small"
                disabled={submitting}
                onClick={handleConfirmAction}
              >
                {submitting
                  ? 'Executing...'
                  : confirmState.type === 'reset'
                  ? 'Initiate Reset'
                  : confirmState.type === 'revoke'
                  ? 'Terminate Sessions'
                  : confirmState.nextStatus === 'active'
                  ? 'Reactivate'
                  : 'Suspend & Revoke'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default AdminUsersPage;
