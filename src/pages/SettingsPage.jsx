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
        <div className="pb-4 border-b border-[#E5DDD0]">
          <h1 className="font-editorial text-3xl font-medium text-[#353528]">Account settings</h1>
          <p className="text-sm text-[#716F5C] mt-1">
            Manage your profile, password, passkeys, and weekly report emails.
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
                    ? 'bg-[#68744E] text-white border-[#68744E]'
                    : 'bg-[#FFFCF6] text-[#716F5C] border-[#E5DDD0] hover:text-[#353528]'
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
                ? 'bg-[#E9EBDD] border-[#68744E]/25 text-[#445B3C]'
                : 'bg-[#FAEBE6] border-[#C96A4B]/30 text-[#A84E32]'
            }`}
          >
            {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span>{feedback.text}</span>
          </div>
        )}

        {activeTab === 'personal' && (
          <div className="rounded-2xl border border-[#E5DDD0] bg-[#FFFCF6] p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#353528]">Personal information</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-[#F9F6EF] border border-[#E5DDD0]">
                <div className="text-[#928A79]">Name</div>
                <div className="text-sm font-medium text-[#353528] mt-1">{user?.name}</div>
              </div>
              <div className="p-4 rounded-xl bg-[#F9F6EF] border border-[#E5DDD0]">
                <div className="text-[#928A79]">Department</div>
                <div className="text-sm font-medium text-[#353528] mt-1">{user?.department}</div>
              </div>
            </div>
            <Link
              to="/faculty/profile"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#68744E] hover:bg-[#56603F] text-white text-xs font-semibold"
            >
              Edit Profile Details
            </Link>
          </div>
        )}

        {activeTab === 'security' && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-[#E5DDD0] bg-[#FFFCF6] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-[#353528]">Password</h2>
                <p className="text-xs text-[#716F5C]">
                  Send a secure password reset email to {user?.email}.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSendPasswordReset}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#E5DDD0] bg-[#F9F6EF] hover:bg-[#E9EBDD] text-xs font-medium text-[#353528] cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5 text-[#68744E]" />
                <span>Send Reset Email</span>
              </button>
            </div>

            <div className="rounded-2xl border border-[#E5DDD0] bg-[#FFFCF6] p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E5DDD0]">
                <div>
                  <h2 className="text-base font-semibold text-[#353528]">Passkeys &amp; Phone Sign-In</h2>
                  <p className="text-xs text-[#716F5C]">
                    Sign in quickly using your phone camera or computer biometrics.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPasskeyModal(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#68744E] hover:bg-[#56603F] text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Pair Phone Passkey</span>
                </button>
              </div>

              {passkeys.length === 0 ? (
                <p className="text-xs text-[#928A79]">No passkeys paired yet.</p>
              ) : (
                <div className="space-y-2">
                  {passkeys.map((pk) => (
                    <div
                      key={pk.id}
                      className="p-3.5 rounded-xl bg-[#F9F6EF] border border-[#E5DDD0] flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <Fingerprint className="w-4 h-4 text-[#68744E]" />
                        <div>
                          <div className="text-xs font-semibold text-[#353528]">{pk.name}</div>
                          <div className="text-[11px] text-[#716F5C]">
                            {pk.device} · Last used {pk.lastUsed}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeletePasskey(pk.id)}
                        className="p-1.5 rounded-lg text-[#928A79] hover:text-[#A84E32] hover:bg-[#FAEBE6] cursor-pointer"
                        aria-label="Remove passkey"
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
          <div className="rounded-2xl border border-[#E5DDD0] bg-[#FFFCF6] p-6 space-y-5">
            <h2 className="text-base font-semibold text-[#353528]">Email notifications</h2>

            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4 py-2 border-b border-[#E5DDD0]">
                <div>
                  <div className="text-sm font-medium text-[#353528]">Weekly summary report</div>
                  <div className="text-xs text-[#716F5C]">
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
                  <div className="text-sm font-medium text-[#353528]">Important security notices</div>
                  <div className="text-xs text-[#716F5C]">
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
          <div className="rounded-2xl border border-[#E5DDD0] bg-[#FFFCF6] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#353528]">Session</h2>
              <p className="text-xs text-[#716F5C] mt-0.5">
                Signed in as {user?.email}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#C96A4B]/40 text-[#A84E32] hover:bg-[#FAEBE6] text-xs font-semibold cursor-pointer"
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
