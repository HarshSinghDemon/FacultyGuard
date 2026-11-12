/**
 * LAYER 1 — PRESENTATION ADMIN ALL USERS PAGE
 * Quiet Luxury × Academic Authority × Modern Enterprise SaaS
 * Full institutional faculty directory, invite modal, role assignment, and immediate account suspension.
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  UserPlus,
  CheckCircle2,
  X,
  Search,
} from 'lucide-react';
import { Sidebar } from '../../components/Sidebar.jsx';
import { apiClient } from '../../shared/api/client.js';

export function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [selectedDept, setSelectedDept] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteDept, setInviteDept] = useState('Physics');
  const [inviteRole, setInviteRole] = useState('faculty');
  const [feedback, setFeedback] = useState('');
  const navigate = useNavigate();

  const loadUsers = async () => {
    try {
      const res = await apiClient.get('/users');
      setUsers(res.data.users || []);
    } catch (err) {
      console.error('Error fetching users:', err);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const departments = ['All', 'Physics', 'Chemistry', 'Mathematics', 'Biology', 'English', 'Computer Science'];

  const filteredUsers = users.filter((u) => {
    if (selectedDept !== 'All' && u.department !== selectedDept) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      const matchName = u.name?.toLowerCase().includes(q);
      const matchEmail = u.email?.toLowerCase().includes(q);
      if (!matchName && !matchEmail) return false;
    }
    return true;
  });

  const handleToggleLock = async (userId, currentStatus) => {
    const newStatus = currentStatus === 'suspended' ? 'active' : 'suspended';
    try {
      await apiClient.patch(`/users/${userId}/status`, { status: newStatus });
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, status: newStatus } : u))
      );
      setFeedback(
        newStatus === 'suspended'
          ? 'Faculty account locked. Active security tokens invalidated.'
          : 'Faculty account unlocked and institutional privileges restored.'
      );
      setTimeout(() => setFeedback(''), 4000);
    } catch (err) {
      console.error('Error updating status:', err);
    }
  };

  const handleChangeRole = async (userId, newRole) => {
    try {
      await apiClient.patch(`/users/${userId}/role`, { role: newRole });
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
      );
      setFeedback(`Institutional clearance role updated to ${newRole}.`);
      setTimeout(() => setFeedback(''), 3000);
    } catch (err) {
      console.error('Error changing role:', err);
    }
  };

  const handleSendInvite = async (e) => {
    e.preventDefault();
    if (!inviteEmail) return;

    try {
      await apiClient.post('/admin/invite', {
        email: inviteEmail,
        department: inviteDept,
        role: inviteRole,
      });
      setShowInviteModal(false);
      setInviteEmail('');
      setFeedback(`Cryptographic credential invitation dispatched to ${inviteEmail}.`);
      setTimeout(() => setFeedback(''), 5000);
      loadUsers();
    } catch (err) {
      console.error('Error sending invite:', err);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#F5F7F3] dark:bg-[#151B18] text-[#17251E] dark:text-[#F0F4EE] transition-colors">
      <Sidebar role="admin" />

      <main className="flex-1 p-6 sm:p-10 max-w-7xl overflow-y-auto t-page-enter">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF0E7] dark:bg-[#222E27] text-[#17251E] dark:text-[#F0F4EE] text-[10px] font-bold uppercase tracking-wider mb-2 border border-[#DCE5DA] dark:border-[#35443A]">
              <Users className="w-3.5 h-3.5 text-[#245B45] dark:text-[#78A88B]" />
              <span>Campus Directory</span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-[#17251E] dark:text-[#F0F4EE]">
              Faculty members & permissions
            </h1>
            <p className="text-sm text-[#5B6B60] dark:text-[#B2C0B5] mt-1.5">
              Manage verified college staff, clearance roles, department assignments, and session lockouts.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowInviteModal(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#245B45] hover:bg-[#194735] dark:bg-[#78A88B] dark:text-[#151B18] text-white text-xs font-semibold shadow-xs transition-all cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Invite new faculty</span>
          </button>
        </div>

        {feedback && (
          <div className="mb-6 p-4 rounded-2xl bg-[#E5F4EB] dark:bg-[#163023] border border-[#237A53]/30 text-xs font-semibold text-[#237A53] dark:text-[#4ADE80] flex items-center gap-2.5 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 text-[#237A53] flex-shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        {/* Search & Department Filter Tabs */}
        <div className="bg-[#FFFFFF] dark:bg-[#222E27] p-4 rounded-2xl border border-[#DCE5DA] dark:border-[#35443A] shadow-xs mb-6 space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-[#87948A] dark:text-[#849489] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by faculty name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-full border border-[#DCE5DA] dark:border-[#35443A] text-xs bg-[#F5F7F3] dark:bg-[#1C2721] text-[#17251E] dark:text-[#F0F4EE] focus:outline-none focus:border-[#245B45]"
              />
            </div>
            <div className="text-xs text-[#5B6B60] dark:text-[#B2C0B5]">
              Showing <span className="font-semibold text-[#17251E] dark:text-[#F0F4EE]">{filteredUsers.length}</span> verified personnel
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1 border-t border-[#DCE5DA]/60 dark:border-[#35443A]">
            {departments.map((dept) => (
              <button
                key={dept}
                type="button"
                onClick={() => setSelectedDept(dept)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                  selectedDept === dept
                    ? 'bg-[#245B45] text-white dark:bg-[#78A88B] dark:text-[#151B18] shadow-xs'
                    : 'bg-[#F5F7F3] dark:bg-[#1C2721] border border-[#DCE5DA] dark:border-[#35443A] text-[#5B6B60] dark:text-[#B2C0B5] hover:bg-[#EAF0E7]'
                }`}
              >
                {dept}
              </button>
            ))}
          </div>
        </div>

        {/* Users Table */}
        <div className="bg-[#FFFFFF] dark:bg-[#222E27] rounded-2xl border border-[#DCE5DA] dark:border-[#35443A] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F5F7F3] dark:bg-[#1C2721] text-[#5B6B60] dark:text-[#B2C0B5] font-semibold border-b border-[#DCE5DA] dark:border-[#35443A] uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-5 py-3.5">Faculty Member</th>
                  <th className="px-5 py-3.5">Department</th>
                  <th className="px-5 py-3.5">Assigned Role</th>
                  <th className="px-5 py-3.5">Access State</th>
                  <th className="px-5 py-3.5">Protected Files</th>
                  <th className="px-5 py-3.5">Last Active</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE5DA]/50 dark:divide-[#35443A]/60">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-[#F5F7F3] dark:hover:bg-[#151B18]/50 transition-colors">
                    <td className="px-5 py-4 whitespace-nowrap">
                      <div className="font-semibold text-[#17251E] dark:text-[#F0F4EE]">{u.name}</div>
                      <div className="text-[0.7rem] text-[#5B6B60] dark:text-[#B2C0B5] font-mono">{u.email}</div>
                    </td>
                    <td className="px-5 py-4 text-[#5B6B60] dark:text-[#B2C0B5] whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EAF0E7] dark:bg-[#2B3A31] text-[#245B45] dark:text-[#78A88B] font-medium text-[11px]">
                        {u.department}
                      </span>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <select
                        value={u.role}
                        onChange={(e) => handleChangeRole(u.id, e.target.value)}
                        className="px-2.5 py-1 rounded-lg border border-[#DCE5DA] dark:border-[#35443A] text-xs text-[#17251E] dark:text-[#F0F4EE] bg-[#F5F7F3] dark:bg-[#1C2721] focus:outline-none focus:border-[#245B45] cursor-pointer"
                      >
                        <option value="faculty">Faculty Member</option>
                        <option value="head_of_dept">Head of Dept</option>
                        <option value="admin">Administrator</option>
                      </select>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[0.7rem] font-semibold border ${
                          u.status === 'suspended'
                            ? 'bg-[#FCE9E7] text-[#B3261E] dark:bg-[#3A1A18] dark:text-[#F87171] border-[#B3261E]/30'
                            : u.status === 'pending'
                            ? 'bg-[#FFF3DD] text-[#A15C07] dark:bg-[#36250F] dark:text-[#FBBF24] border-[#A15C07]/30'
                            : 'bg-[#E5F4EB] text-[#237A53] dark:bg-[#163023] dark:text-[#4ADE80] border-[#237A53]/30'
                        }`}
                      >
                        {u.status === 'suspended' ? 'Suspended' : u.status === 'pending' ? 'Pending' : 'Active'}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-[#17251E] dark:text-[#F0F4EE] font-semibold whitespace-nowrap">
                      {u.docCount || 3} documents
                    </td>
                    <td className="px-5 py-4 text-[#5B6B60] dark:text-[#B2C0B5] whitespace-nowrap font-mono text-[11px]">
                      {u.lastActive || 'Today, 10:42 am'}
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => navigate(`/admin/audit-log?user=${encodeURIComponent(u.name)}`)}
                        className="px-3 py-1 rounded-lg border border-[#DCE5DA] dark:border-[#35443A] bg-[#F5F7F3] dark:bg-[#1C2721] hover:bg-[#EAF0E7] text-xs text-[#17251E] dark:text-[#F0F4EE] font-medium transition-colors cursor-pointer"
                      >
                        Audit Trail
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleLock(u.id, u.status)}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                          u.status === 'suspended'
                            ? 'bg-[#EAF0E7] text-[#245B45] hover:bg-[#DCE5DA] dark:bg-[#2B3A31] dark:text-[#78A88B]'
                            : 'bg-[#B3261E] hover:opacity-90 text-white'
                        }`}
                      >
                        {u.status === 'suspended' ? 'Unlock Account' : 'Lock Account'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* INVITE FACULTY MODAL */}
        {showInviteModal && (
          <div className="fixed inset-0 z-50 bg-[#17251E]/60 dark:bg-[#000000]/75 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-[#FFFFFF] dark:bg-[#222E27] rounded-2xl max-w-md w-full p-6 border border-[#DCE5DA] dark:border-[#35443A] shadow-2xl space-y-5 animate-fadeIn">
              <div className="flex items-center justify-between pb-3 border-b border-[#DCE5DA] dark:border-[#35443A]">
                <div className="flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-[#245B45] dark:text-[#78A88B]" />
                  <h3 className="font-serif text-lg font-bold text-[#17251E] dark:text-[#F0F4EE]">
                    Invite Faculty Member
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowInviteModal(false)}
                  className="text-[#87948A] hover:text-[#17251E] dark:hover:text-[#F0F4EE] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSendInvite} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#17251E] dark:text-[#F0F4EE] mb-1">
                    Institutional Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="professor@college.edu"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE5DA] dark:border-[#35443A] text-xs text-[#17251E] dark:text-[#F0F4EE] bg-[#F5F7F3] dark:bg-[#1C2721] focus:outline-none focus:border-[#245B45]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#17251E] dark:text-[#F0F4EE] mb-1">
                    Department
                  </label>
                  <select
                    value={inviteDept}
                    onChange={(e) => setInviteDept(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE5DA] dark:border-[#35443A] text-xs text-[#17251E] dark:text-[#F0F4EE] bg-[#F5F7F3] dark:bg-[#1C2721] focus:outline-none focus:border-[#245B45] cursor-pointer"
                  >
                    {departments.filter(d => d !== 'All').map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#17251E] dark:text-[#F0F4EE] mb-1">
                    Clearance Role
                  </label>
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE5DA] dark:border-[#35443A] text-xs text-[#17251E] dark:text-[#F0F4EE] bg-[#F5F7F3] dark:bg-[#1C2721] focus:outline-none focus:border-[#245B45] cursor-pointer"
                  >
                    <option value="faculty">Faculty Member</option>
                    <option value="head_of_dept">Head of Department (HoD)</option>
                    <option value="admin">System Administrator</option>
                  </select>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowInviteModal(false)}
                    className="px-4 py-2 rounded-full border border-[#DCE5DA] dark:border-[#35443A] text-xs font-medium text-[#5B6B60] dark:text-[#B2C0B5] hover:bg-[#F5F7F3] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-full bg-[#245B45] hover:bg-[#194735] text-white dark:bg-[#78A88B] dark:text-[#151B18] text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                  >
                    Dispatch Invitation
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default AdminUsersPage;
