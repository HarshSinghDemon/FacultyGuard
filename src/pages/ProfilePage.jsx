/**
 * USER PROFILE PAGE — Theme C (@efferd/settings-2 pattern)
 * View & update Full Name and Department; displays Email, Role, Account Created Date.
 * Persists changes to Supabase and refreshes authStore profile immediately.
 */

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  User,
  Mail,
  Building2,
  Shield,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Save,
} from 'lucide-react';
import { AppShell } from '../components/layout/AppShell.jsx';
import { SupabaseStatusBanner } from '../components/common/SupabaseStatusBanner.jsx';
import { useAuthStore } from '../shared/store/authStore.js';
import { apiClient } from '../shared/api/client.js';

export function ProfilePage({ role = 'faculty' }) {
  const { user, updateUser } = useAuthStore();
  const [name, setName] = useState(user?.name || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [departments, setDepartments] = useState([]);
  const [createdAt, setCreatedAt] = useState(user?.createdAt || null);
  const [supabaseStatus, setSupabaseStatus] = useState(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadProfileAndDepts = async () => {
    try {
      const [profRes, deptRes] = await Promise.all([
        apiClient.get('/profile').catch(() => null),
        apiClient.get('/departments').catch(() => null),
      ]);

      if (profRes?.data?.profile) {
        const p = profRes.data.profile;
        setName(p.name || '');
        setDepartment(p.department || '');
        setCreatedAt(p.createdAt || null);
        updateUser(p);
      }
      if (profRes?.data?.supabaseStatus) {
        setSupabaseStatus(profRes.data.supabaseStatus);
      }
      if (deptRes?.data?.departments) {
        setDepartments(deptRes.data.departments);
      }
      if (deptRes?.data?.supabaseStatus && !profRes?.data?.supabaseStatus) {
        setSupabaseStatus(deptRes.data.supabaseStatus);
      }
    } catch {}
  };

  useEffect(() => {
    loadProfileAndDepts();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setFeedback(null);
    if (!name.trim()) {
      setFeedback({ type: 'error', text: 'Full name is required.' });
      return;
    }

    setSaving(true);
    try {
      const res = await apiClient.patch('/profile', {
        name: name.trim(),
        department: department.trim() || undefined,
      });

      if (res.data?.success && res.data.profile) {
        updateUser(res.data.profile);
        setFeedback({ type: 'success', text: 'Profile saved.' });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Unable to save profile changes right now.',
      });
    } finally {
      setSaving(false);
    }
  };

  const settingsLink = role === 'admin' ? '/admin/settings' : '/faculty/settings';

  return (
    <AppShell role={role} title="My Profile" breadcrumbs={['My Profile']}>
      <div className="max-w-3xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E5DDD0]">
          <div>
            <h1 className="font-editorial text-3xl font-medium text-[#353528]">My profile</h1>
            <p className="text-sm text-[#716F5C] mt-1">
              Review your institutional details and update your display name or department.
            </p>
          </div>
          <Link
            to={settingsLink}
            className="px-4 py-2 rounded-xl border border-[#E5DDD0] bg-[#FFFCF6] text-xs font-medium text-[#353528] hover:bg-[#F9F6EF]"
          >
            Account Settings
          </Link>
        </div>

        <SupabaseStatusBanner status={supabaseStatus} onRetry={loadProfileAndDepts} />

        {feedback && (
          <div
            className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
              feedback.type === 'success'
                ? 'bg-[#E9EBDD] border-[#68744E]/25 text-[#445B3C]'
                : 'bg-[#FAEBE6] border-[#C96A4B]/30 text-[#A84E32]'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="rounded-2xl border border-[#E5DDD0] bg-[#FFFCF6] p-6 sm:p-7 space-y-6">
          <div className="flex items-center gap-4 pb-5 border-b border-[#E5DDD0]">
            <div className="w-14 h-14 rounded-full bg-[#E9EBDD] text-[#445B3C] text-lg font-semibold flex items-center justify-center">
              {(name || user?.name || 'FG')
                .split(' ')
                .filter(Boolean)
                .map((n) => n[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div>
              <div className="text-base font-semibold text-[#353528]">{name || user?.name}</div>
              <div className="text-xs text-[#716F5C]">{user?.email}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label htmlFor="profile-name" className="flex items-center gap-1.5 text-xs font-medium text-[#353528]">
                <User className="w-3.5 h-3.5 text-[#928A79]" />
                <span>Full name</span>
              </label>
              <input
                id="profile-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5DDD0] bg-[#FFFFFF] text-sm text-[#353528] focus:outline-none focus:border-[#68744E]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="profile-dept" className="flex items-center gap-1.5 text-xs font-medium text-[#353528]">
                <Building2 className="w-3.5 h-3.5 text-[#928A79]" />
                <span>Department</span>
              </label>
              {departments.length > 0 ? (
                <select
                  id="profile-dept"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5DDD0] bg-[#FFFFFF] text-sm text-[#353528] focus:outline-none focus:border-[#68744E]"
                >
                  {departments.map((d) => (
                    <option key={d.id || d.name} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id="profile-dept"
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5DDD0] bg-[#FFFFFF] text-sm text-[#353528] focus:outline-none focus:border-[#68744E]"
                />
              )}
            </div>

            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-medium text-[#353528]">
                <Mail className="w-3.5 h-3.5 text-[#928A79]" />
                <span>Email address</span>
              </label>
              <input
                type="email"
                disabled
                value={user?.email || ''}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5DDD0] bg-[#F9F6EF] text-sm text-[#716F5C] cursor-not-allowed"
              />
              <p className="text-[11px] text-[#928A79]">
                Email updates require re-verification through your institution account.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-medium text-[#353528]">
                <Shield className="w-3.5 h-3.5 text-[#928A79]" />
                <span>Account role</span>
              </label>
              <input
                type="text"
                disabled
                value={
                  user?.role === 'admin'
                    ? 'Administrator'
                    : user?.role === 'head_of_dept'
                    ? 'Head of Department'
                    : 'Faculty Member'
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5DDD0] bg-[#F9F6EF] text-sm text-[#716F5C] cursor-not-allowed"
              />
            </div>
          </div>

          {createdAt && (
            <div className="flex items-center gap-2 text-xs text-[#716F5C] pt-2 border-t border-[#E5DDD0]">
              <Calendar className="w-3.5 h-3.5 text-[#928A79]" />
              <span>
                Account created {new Date(createdAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
              </span>
            </div>
          )}

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#68744E] hover:bg-[#56603F] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}

export default ProfilePage;
