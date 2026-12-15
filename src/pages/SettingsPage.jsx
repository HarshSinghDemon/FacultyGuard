/**
 * ACCOUNT SETTINGS PAGE (FACULTY) — Theme C (@efferd/settings-2 pattern)
 * Clean sections: Personal Information, Security (Password Reset + Passkeys), Notifications, Account.
 */

import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import {
  User,
  Shield,
  Bell,
  KeyRound,
  Fingerprint,
  Trash2,
  Plus,
  CheckCircle2,
  AlertCircle,
  LogOut,
  Mail,
} from 'lucide-react';
import { AppShell } from '../components/layout/AppShell.jsx';
import { ToggleSwitch } from '../components/transitions/index.jsx';
import { PasskeyModal } from '../components/common/PasskeyModal.jsx';
import { ThemeToggle } from '../components/common/ThemeToggle.jsx';
import { useAuthStore } from '../shared/store/authStore.js';
import { apiClient } from '../shared/api/client.js';
import { auth, sendPasswordResetEmail, getPasswordResetActionCodeSettings } from '../shared/firebase/config.js';

export function SettingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'personal';
  const navigate = useNavigate();

  const { user, clearAuth } = useAuthStore();
  const [prefs, setPrefs] = useState({
    weekly_report: true,
    high_risk_alert: true,
    daily_burst_alert: false,
  });
  const [passkeys, setPasskeys] = useState([]);
  const [showPasskeyModal, setShowPasskeyModal] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    apiClient
      .get('/reports/preferences')
      .then((res) => {
        if (res.data?.preferences) setPrefs(res.data.preferences);
      })
      .catch(() => {});

    apiClient
      .get('/auth/passkey/list')
      .then((res) => {
        if (res.data?.passkeys) setPasskeys(res.data.passkeys);
      })
      .catch(() => {});
  }, []);

  const handleTogglePref = async (key, value) => {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    try {
      await apiClient.put('/reports/preferences', next);
      setFeedback({ type: 'success', text: 'Notification preference saved.' });
      setTimeout(() => setFeedback(null), 3000);
    } catch {
      setFeedback({ type: 'error', text: 'Could not save notification preference.' });
    }
  };

  const handleSendPasswordReset = async () => {
    if (!user?.email) return;
    try {
      if (auth) {
        await sendPasswordResetEmail(auth, user.email, getPasswordResetActionCodeSettings(user.email)).catch(() => {});
      }
      await apiClient.post('/auth/forgot-password', { email: user.email });
      setFeedback({
        type: 'success',
        text: `Password reset instructions sent to ${user.email}.`,
      });
    } catch {
      setFeedback({ type: 'error', text: 'Unable to send password reset email right now.' });
    }
  };

  const handleDeletePasskey = async (id) => {
    try {
      await apiClient.delete(`/auth/passkey/${id}`);
      setPasskeys((prev) => prev.filter((p) => p.id !== id));
      setFeedback({ type: 'success', text: 'Passkey removed.' });
    } catch {
      setFeedback({ type: 'error', text: 'Could not remove passkey.' });
    }
  };

  const handleSignOut = async () => {
    await clearAuth();
    navigate('/login', { replace: true });
  };

  const tabs = [
    { id: 'personal', label: 'Personal information', icon: User },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'account', label: 'Account', icon: KeyRound },
  ];

  return (
    <AppShell role="faculty" title="Account Settings" breadcrumbs={['Settings']}>
      <div className="max-w-4xl space-y-6">
        <div className="pb-4 border-b border-[var(--ws-border)]">
          <h1 className="font-editorial text-3xl font-medium text-[var(--ws-text)]">Account settings</h1>
          <p className="text-sm text-[var(--ws-text-secondary)] mt-1">
            Manage your profile, password, WebAuthn passkeys, and weekly report emails.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSearchParams({ tab: tab.id })}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[var(--ws-accent)] text-[var(--ws-accent-fg)] border-[var(--ws-accent)]'
                    : 'bg-[var(--ws-surface)] text-[var(--ws-text-secondary)] border-[var(--ws-border)] hover:text-[var(--ws-text)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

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

        {activeTab === 'personal' && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)] p-6 space-y-4">
              <h2 className="text-base font-semibold text-[var(--ws-text)]">Personal information</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)]">
                  <div className="text-[var(--ws-text-muted)]">Name</div>
                  <div className="text-sm font-medium text-[var(--ws-text)] mt-1">{user?.name}</div>
                </div>
                <div className="p-4 rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)]">
                  <div className="text-[var(--ws-text-muted)]">Department</div>
                  <div className="text-sm font-medium text-[var(--ws-text)] mt-1">{user?.department}</div>
                </div>
              </div>
              <Link
                to="/faculty/profile"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--ws-accent)] hover:bg-[var(--ws-accent-hover)] text-[var(--ws-accent-fg)] text-xs font-semibold transition-colors"
              >
                Edit Profile Details
              </Link>
            </div>

            <div className="rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-[var(--ws-text)]">Workspace appearance</h2>
                <p className="text-xs text-[var(--ws-text-secondary)] mt-0.5">
                  Switch between Warm Ivory Light mode and Sage Charcoal Dark mode.
                </p>
              </div>
              <ThemeToggle variant="pill" />
            </div>
          </div>
        )}

        {activeTab === 'security' && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-[var(--ws-text)]">Password</h2>
                <p className="text-xs text-[var(--ws-text-secondary)]">
                  Send a secure password reset email to {user?.email}.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSendPasswordReset}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface-alt)] hover:border-[var(--ws-accent)] text-xs font-medium text-[var(--ws-text)] cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5 text-[var(--ws-accent)]" />
                <span>Send Reset Email</span>
              </button>
            </div>

            <div className="rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)] p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--ws-border)]">
                <div>
                  <h2 className="text-base font-semibold text-[var(--ws-text)]">Registered Passkeys (WebAuthn)</h2>
                  <p className="text-xs text-[var(--ws-text-secondary)]">
                    Use Windows Hello, Touch ID, or this device&apos;s biometric lock. Password login remains active.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPasskeyModal(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--ws-accent)] hover:bg-[var(--ws-accent-hover)] text-[var(--ws-accent-fg)] text-xs font-semibold cursor-pointer flex-shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Register passkey on this device</span>
                </button>
              </div>

              {passkeys.length === 0 ? (
                <p className="text-xs text-[var(--ws-text-muted)]">No passkeys registered on this account yet.</p>
              ) : (
                <div className="space-y-2">
                  {passkeys.map((pk) => (
                    <div
                      key={pk.id}
                      className="p-3.5 rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Fingerprint className="w-4 h-4 text-[var(--ws-accent)] flex-shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[var(--ws-text)] truncate">{pk.name}</div>
                          <div className="text-[11px] text-[var(--ws-text-secondary)] truncate">
                            ID {pk.id.slice(0, 12)}… · Last used {pk.lastUsed || 'Registered'}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeletePasskey(pk.id)}
                        className="p-1.5 rounded-lg text-[var(--ws-text-muted)] hover:text-[var(--status-alert-text)] hover:bg-[var(--status-alert-bg)] cursor-pointer flex-shrink-0"
                        aria-label={`Remove ${pk.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'notifications' && (
          <div className="rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)] p-6 space-y-5">
            <h2 className="text-base font-semibold text-[var(--ws-text)]">Email notifications</h2>

            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4 py-2 border-b border-[var(--ws-border)]">
                <div>
                  <div className="text-sm font-medium text-[var(--ws-text)]">Weekly summary report</div>
                  <div className="text-xs text-[var(--ws-text-secondary)]">
                    Receive a plain-language summary of file activity every Monday morning.
                  </div>
                </div>
                <ToggleSwitch
                  checked={prefs.weekly_report}
                  onChange={(val) => handleTogglePref('weekly_report', val)}
                />
              </div>

              <div className="flex items-center justify-between gap-4 py-2">
                <div>
                  <div className="text-sm font-medium text-[var(--ws-text)]">Important security notices</div>
                  <div className="text-xs text-[var(--ws-text-secondary)]">
                    Get notified immediately if your documents experience unusual access.
                  </div>
                </div>
                <ToggleSwitch
                  checked={prefs.high_risk_alert}
                  onChange={(val) => handleTogglePref('high_risk_alert', val)}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'account' && (
          <div className="rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[var(--ws-text)]">Session</h2>
              <p className="text-xs text-[var(--ws-text-secondary)] mt-0.5">
                Signed in as {user?.email}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[var(--status-alert-border)] text-[var(--status-alert-text)] hover:bg-[var(--status-alert-bg)] text-xs font-semibold cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        )}
      </div>

      <PasskeyModal
        isOpen={showPasskeyModal}
        onClose={() => setShowPasskeyModal(false)}
        mode="register"
        userEmail={user?.email || ''}
        onSuccess={() => {
          apiClient
            .get('/auth/passkey/list')
            .then((res) => res.data?.passkeys && setPasskeys(res.data.passkeys))
            .catch(() => {});
          setFeedback({ type: 'success', text: 'Passkey added.' });
        }}
      />
    </AppShell>
  );
}

export default SettingsPage;
