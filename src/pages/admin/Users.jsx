/**
 * ADMINISTRATOR FACULTY & DEPARTMENTS MANAGEMENT — Theme C (Warm Editorial)
 * Real Faculty directory (/users), Role & Account Lock management, Invite Faculty,
 * and persistent Department CRUD (/api/departments) feeding the Signup department selector.
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  Users,
  Building2,
  UserPlus,
  Lock,
  Unlock,
  Plus,
  Trash2,
  X,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell.jsx';
import { SupabaseStatusBanner } from '../../components/common/SupabaseStatusBanner.jsx';
import { InputClearWithDissolve, ShimmerText } from '../../components/transitions/index.jsx';
import { apiClient } from '../../shared/api/client.js';

export function AdminUsersPage() {
  const [activeTab, setActiveTab] = useState('faculty'); // 'faculty' | 'departments'
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [supabaseStatus, setSupabaseStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteForm, setInviteForm] = useState({ name: '', email: '', department: '', role: 'faculty' });
  const [deptForm, setDeptForm] = useState({ name: '', code: '', description: '' });
  const [deptModalOpen, setDeptModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [usersRes, deptRes] = await Promise.all([
        apiClient.get('/users').catch(() => ({ data: { users: [] } })),
        apiClient.get('/departments').catch(() => ({ data: { departments: [] } })),
      ]);
      setUsers(usersRes.data?.users || []);
      setDepartments(deptRes.data?.departments || []);
      if (deptRes.data?.storageUnavailable && deptRes.data?.supabaseStatus) {
        setSupabaseStatus(deptRes.data.supabaseStatus);
      } else {
        setSupabaseStatus(null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) => {
      const hay = `${u.name || ''} ${u.email || ''} ${u.department || ''} ${u.role || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [users, search]);

  const handleToggleLock = async (member) => {
    const nextStatus = member.status === 'Locked' ? 'Active' : 'Locked';
    setFeedback(null);
    try {
      await apiClient.patch(`/users/${member.id}/status`, { status: nextStatus });
      setFeedback({
        type: 'success',
        text: `${member.name || member.email} account is now ${nextStatus === 'Locked' ? 'temporarily protected' : 'active'}.`,
      });
      await loadAll();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Unable to update account status.' });
    }
  };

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

  const handleInviteSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      await apiClient.post('/admin/invite', {
        ...inviteForm,
        department: inviteForm.department || departments[0]?.name || 'General',
      });
      setInviteOpen(false);
      setInviteForm({ name: '', email: '', department: '', role: 'faculty' });
      setFeedback({ type: 'success', text: 'Invitation saved and onboarding prepared.' });
      await loadAll();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to invite member.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateDept = async (e) => {
    e.preventDefault();
    if (!deptForm.name.trim()) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await apiClient.post('/departments', deptForm);
      setDeptModalOpen(false);
      setDeptForm({ name: '', code: '', description: '' });
      setFeedback({ type: 'success', text: 'Department added.' });
      await loadAll();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Unable to add department.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteDept = async (dept) => {
    setFeedback(null);
    try {
      await apiClient.delete(`/departments/${dept.id}`);
      setFeedback({ type: 'success', text: `Removed ${dept.name}.` });
      await loadAll();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Could not remove department.' });
    }
  };

  return (
    <AppShell role="admin" title="Faculty & Departments" breadcrumbs={['Faculty & Departments']}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#E5DDD0]">
          <div>
            <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[#353528]">
              Faculty & departments
            </h1>
            <p className="text-sm text-[#716F5C] mt-1">
              Manage institutional accounts, roles, and active academic departments.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {activeTab === 'faculty' ? (
              <button
                type="button"
                onClick={() => {
                  setInviteForm({
                    name: '',
                    email: '',
                    department: departments[0]?.name || '',
                    role: 'faculty',
                  });
                  setInviteOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#68744E] hover:bg-[#56603F] text-white text-xs font-semibold cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Invite member</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setDeptForm({ name: '', code: '', description: '' });
                  setDeptModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#68744E] hover:bg-[#56603F] text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add department</span>
              </button>
            )}
          </div>
        </div>

        <SupabaseStatusBanner status={supabaseStatus} onRetry={loadAll} />

        {feedback && (
          <div
            className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
              feedback.type === 'success'
                ? 'bg-[#E9EBDD] border-[#68744E]/25 text-[#445B3C]'
                : 'bg-[#FAEBE6] border-[#C96A4B]/30 text-[#A84E32]'
            }`}
          >
            {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* TABS */}
        <div className="flex items-center gap-2 border-b border-[#E5DDD0]">
          <button
            type="button"
            onClick={() => setActiveTab('faculty')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              activeTab === 'faculty'
                ? 'border-[#68744E] text-[#353528]'
                : 'border-transparent text-[#716F5C] hover:text-[#353528]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Faculty directory ({users.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('departments')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              activeTab === 'departments'
                ? 'border-[#68744E] text-[#353528]'
                : 'border-transparent text-[#716F5C] hover:text-[#353528]'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Departments ({departments.length})</span>
          </button>
        </div>

        {activeTab === 'faculty' ? (
          <div className="space-y-4">
            <div className="bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl p-4">
              <InputClearWithDissolve
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onClear={() => setSearch('')}
                placeholder="Search faculty by name, email, or department..."
              />
            </div>

            <div className="bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl overflow-hidden">
              {loading ? (
                <div className="p-12 text-center text-xs">
                  <ShimmerText text="Loading faculty directory..." />
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="p-12 text-center text-xs text-[#716F5C]">
                  No faculty accounts matched your search.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E5DDD0] bg-[#F9F6EF] text-[11px] uppercase tracking-wider text-[#716F5C]">
                        <th className="py-3 px-5 font-semibold">Member</th>
                        <th className="py-3 px-4 font-semibold">Department</th>
                        <th className="py-3 px-4 font-semibold">Role</th>
                        <th className="py-3 px-4 font-semibold">Account status</th>
                        <th className="py-3 px-5 font-semibold text-right">Controls</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5DDD0] text-sm">
                      {filteredUsers.map((m) => {
                        const locked = m.status === 'Locked' || m.status === 'Suspended';
                        return (
                          <tr key={m.id} className="hover:bg-[#F9F6EF]/60">
                            <td className="py-3.5 px-5">
                              <div className="font-medium text-[#353528]">{m.name || 'Unnamed member'}</div>
                              <div className="text-xs text-[#716F5C]">{m.email}</div>
                            </td>
                            <td className="py-3.5 px-4 text-xs text-[#535346]">
                              {m.department || 'Unassigned'}
                            </td>
                            <td className="py-3.5 px-4">
                              <select
                                value={m.role || 'faculty'}
                                onChange={(e) => handleRoleChange(m, e.target.value)}
                                className="px-2.5 py-1 rounded-lg border border-[#E5DDD0] bg-[#FFFFFF] text-xs text-[#353528]"
                              >
                                <option value="faculty">Faculty</option>
                                <option value="admin">Administrator</option>
                              </select>
                            </td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                                  locked
                                    ? 'bg-[#FAEBE6] text-[#A84E32] border border-[#C96A4B]/30'
                                    : 'bg-[#E9EBDD] text-[#445B3C] border border-[#68744E]/25'
                                }`}
                              >
                                {locked ? 'Temporarily protected' : 'Active'}
                              </span>
                            </td>
                            <td className="py-3.5 px-5 text-right">
                              <button
                                type="button"
                                onClick={() => handleToggleLock(m)}
                                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                                  locked
                                    ? 'bg-[#E9EBDD] text-[#445B3C] hover:bg-[#DCE0CE]'
                                    : 'bg-[#FAEBE6] text-[#A84E32] hover:bg-[#F5DDD5]'
                                }`}
                              >
                                {locked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                                <span>{locked ? 'Restore' : 'Protect'}</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl overflow-hidden">
            {loading ? (
              <div className="p-12 text-center text-xs">
                <ShimmerText text="Loading institutional departments..." />
              </div>
            ) : departments.length === 0 ? (
              <div className="p-12 text-center space-y-2">
                <div className="text-sm font-medium text-[#353528]">No departments loaded</div>
                <p className="text-xs text-[#716F5C]">
                  Once Supabase is configured and migrated, departments created here appear automatically in Signup and Profile settings.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#E5DDD0]">
                {departments.map((d) => (
                  <div key={d.id} className="p-5 flex items-center justify-between gap-4 hover:bg-[#F9F6EF]/60">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[#353528]">{d.name}</span>
                        {d.code && (
                          <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-[#E9EBDD] text-[#445B3C]">
                            {d.code}
                          </span>
                        )}
                      </div>
                      {d.description && (
                        <p className="text-xs text-[#716F5C] mt-1">{d.description}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteDept(d)}
                      title="Remove department"
                      className="p-2 rounded-lg text-[#928A79] hover:text-[#A84E32] hover:bg-[#FAEBE6] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* INVITE MODAL */}
      {inviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#353528]/35 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-[#FFFCF6] border border-[#E5DDD0] shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-editorial text-2xl font-medium text-[#353528]">Invite member</h3>
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="p-1 rounded-lg text-[#716F5C] hover:bg-[#F9F6EF] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleInviteSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#353528] mb-1">Full name</label>
                <input
                  type="text"
                  required
                  value={inviteForm.name}
                  onChange={(e) => setInviteForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5DDD0] bg-[#FFFFFF] text-sm text-[#353528]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#353528] mb-1">Academic email</label>
                <input
                  type="email"
                  required
                  value={inviteForm.email}
                  onChange={(e) => setInviteForm((p) => ({ ...p, email: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5DDD0] bg-[#FFFFFF] text-sm text-[#353528]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#353528] mb-1">Department</label>
                  <input
                    type="text"
                    required
                    value={inviteForm.department}
                    onChange={(e) => setInviteForm((p) => ({ ...p, department: e.target.value }))}
                    placeholder="Department name"
                    className="w-full px-3 py-2 rounded-xl border border-[#E5DDD0] bg-[#FFFFFF] text-xs text-[#353528]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#353528] mb-1">Role</label>
                  <select
                    value={inviteForm.role}
                    onChange={(e) => setInviteForm((p) => ({ ...p, role: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5DDD0] bg-[#FFFFFF] text-xs text-[#353528]"
                  >
                    <option value="faculty">Faculty</option>
                    <option value="admin">Administrator</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setInviteOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#E5DDD0] bg-[#FFFCF6] text-xs font-medium text-[#353528]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-[#68744E] hover:bg-[#56603F] text-white text-xs font-semibold disabled:opacity-50"
                >
                  {submitting ? 'Inviting...' : 'Send invite'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD DEPARTMENT MODAL */}
      {deptModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#353528]/35 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-[#FFFCF6] border border-[#E5DDD0] shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-editorial text-2xl font-medium text-[#353528]">Add department</h3>
              <button
                type="button"
                onClick={() => setDeptModalOpen(false)}
                className="p-1 rounded-lg text-[#716F5C] hover:bg-[#F9F6EF] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateDept} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#353528] mb-1">Department name</label>
                <input
                  type="text"
                  required
                  value={deptForm.name}
                  onChange={(e) => setDeptForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Physics & Astronomy"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5DDD0] bg-[#FFFFFF] text-sm text-[#353528]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#353528] mb-1">Short code (optional)</label>
                <input
                  type="text"
                  value={deptForm.code}
                  onChange={(e) => setDeptForm((p) => ({ ...p, code: e.target.value }))}
                  placeholder="e.g. PHYS"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5DDD0] bg-[#FFFFFF] text-sm font-mono text-[#353528]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#353528] mb-1">Description (optional)</label>
                <input
                  type="text"
                  value={deptForm.description}
                  onChange={(e) => setDeptForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Academic division description"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5DDD0] bg-[#FFFFFF] text-sm text-[#353528]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDeptModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#E5DDD0] bg-[#FFFCF6] text-xs font-medium text-[#353528]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-[#68744E] hover:bg-[#56603F] text-white text-xs font-semibold disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : 'Save department'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
