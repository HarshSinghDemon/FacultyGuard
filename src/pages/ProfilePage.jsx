/**
 * USER PROFILE PAGE — Workspace-Aware Personal Details
 * Allows editing permitted personal fields (Display Name, Designation; Department editable by full Admin only).
 * Strictly prevents faculty self-service role or department reassignment.
 */

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  User,
  Mail,
  Building2,
  Shield,
  Calendar,
  Briefcase,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Save,
} from 'lucide-react';
import { AppShell } from '../components/layout/AppShell.jsx';
import { SupabaseStatusBanner } from '../components/common/SupabaseStatusBanner.jsx';
import { Button } from '../components/common/Button.jsx';
import { Avatar } from '../components/common/FeedbackStates.jsx';
import { useAuthStore } from '../shared/store/authStore.js';
import { apiClient } from '../shared/api/client.js';

export function ProfilePage({ role = 'faculty' }) {
  const { user, updateUser } = useAuthStore();
  const isFullAdmin = user?.role === 'admin';

  const [name, setName] = useState(user?.name || '');
  const [designation, setDesignation] = useState(user?.designation || '');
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
        setDesignation(p.designation || '');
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
    } catch {
      // Handled gracefully
    }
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
      const payload = {
        name: name.trim(),
        designation: designation.trim(),
      };
      if (isFullAdmin && department.trim()) {
        payload.department = department.trim();
      }

      const res = await apiClient.patch('/profile', payload);

      if (res.data?.success && res.data.profile) {
        updateUser(res.data.profile);
        setFeedback({ type: 'success', text: 'Profile updated.' });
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
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--ws-border)]">
          <div>
            <h1 className="font-editorial text-3xl font-medium text-[var(--ws-text)]">My profile</h1>
            <p className="text-sm text-[var(--ws-text-secondary)] mt-1">
              Review your institutional details and update your display name or academic designation.
            </p>
          </div>
          <Link to={settingsLink}>
            <Button variant="secondary" size="small">Account Settings</Button>
          </Link>
        </div>

        <SupabaseStatusBanner status={supabaseStatus} onRetry={loadProfileAndDepts} />

        {feedback && (
          <div
            className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
              feedback.type === 'success'
                ? 'bg-[var(--status-safe-bg)] border-[var(--status-safe-border)] text-[var(--status-safe-text)]'
                : 'bg-[var(--status-alert-bg)] border-[var(--status-alert-border)] text-[var(--status-alert-text)]'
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

        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)] p-6 sm:p-7 space-y-6"
        >
          <div className="flex items-center gap-4 pb-5 border-b border-[var(--ws-border)]">
            <Avatar name={name || user?.name} src={user?.avatarUrl} size="lg" />
            <div>
              <div className="text-base font-semibold text-[var(--ws-text)]">{name || user?.name}</div>
              <div className="text-xs text-[var(--ws-text-secondary)]">{user?.email}</div>
              {designation && (
                <div className="text-[11px] text-[var(--ws-accent)] mt-0.5">{designation}</div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label htmlFor="profile-name" className="flex items-center gap-1.5 text-xs font-medium text-[var(--ws-text)]">
                <User className="w-3.5 h-3.5 text-[var(--ws-text-muted)]" />
                <span>Display name</span>
              </label>
              <input
                id="profile-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] text-sm text-[var(--ws-text)] focus:outline-none focus:border-[var(--ws-accent)]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="profile-designation" className="flex items-center gap-1.5 text-xs font-medium text-[var(--ws-text)]">
                <Briefcase className="w-3.5 h-3.5 text-[var(--ws-text-muted)]" />
                <span>Academic designation</span>
              </label>
              <input
                id="profile-designation"
                type="text"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                placeholder="e.g. Assistant Professor"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] text-sm text-[var(--ws-text)] placeholder:text-[var(--ws-text-muted)] focus:outline-none focus:border-[var(--ws-accent)]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="profile-dept" className="flex items-center gap-1.5 text-xs font-medium text-[var(--ws-text)]">
                <Building2 className="w-3.5 h-3.5 text-[var(--ws-text-muted)]" />
                <span>Assigned department</span>
              </label>
              {isFullAdmin && departments.length > 0 ? (
                <select
                  id="profile-dept"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] text-sm text-[var(--ws-text)] focus:outline-none focus:border-[var(--ws-accent)]"
                >
                  {departments.map((d) => (
                    <option key={d.id || d.name} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              ) : (
                <>
                  <input
                    id="profile-dept"
                    type="text"
                    disabled
                    value={department || 'Assigned Department'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-disabled-bg)] text-sm text-[var(--ws-disabled-fg)] cursor-not-allowed"
                  />
                  <p className="text-[11px] text-[var(--ws-text-muted)]">
                    Department assignment is governed by your institution administrator.
                  </p>
                </>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-medium text-[var(--ws-text)]">
                <Shield className="w-3.5 h-3.5 text-[var(--ws-text-muted)]" />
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
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-disabled-bg)] text-sm text-[var(--ws-disabled-fg)] cursor-not-allowed"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="flex items-center gap-1.5 text-xs font-medium text-[var(--ws-text)]">
                <Mail className="w-3.5 h-3.5 text-[var(--ws-text-muted)]" />
                <span>Email address</span>
              </label>
              <input
                type="email"
                disabled
                value={user?.email || ''}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-disabled-bg)] text-sm text-[var(--ws-disabled-fg)] cursor-not-allowed"
              />
            </div>
          </div>

          {createdAt && (
            <div className="flex items-center gap-2 text-xs text-[var(--ws-text-secondary)] pt-2 border-t border-[var(--ws-border)]">
              <Calendar className="w-3.5 h-3.5 text-[var(--ws-text-muted)]" />
              <span>
                Account created{' '}
                {new Date(createdAt).toLocaleDateString('en-US', {
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </span>
            </div>
          )}

          <div className="flex justify-end pt-2">
            <Button type="submit" variant={role === 'admin' ? 'executive' : 'primary'} disabled={saving}>
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> : <Save className="w-3.5 h-3.5 mr-1.5" />}
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}

export default ProfilePage;
