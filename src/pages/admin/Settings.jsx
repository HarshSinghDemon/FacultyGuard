/**
 * ADMIN SETTINGS PAGE — Theme C (@efferd/settings-2 pattern)
 * Clean institutional policy controls, passkeys, and personal account settings.
 */

import React, { useState, useEffect } from 'react';
import {
  Save,
  CheckCircle2,
  AlertCircle,
  Clock,
  Shield,
  Fingerprint,
  Trash2,
  Plus,
  SlidersHorizontal,
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell.jsx';
import { ToggleSwitch } from '../../components/transitions/index.jsx';
import { PasskeyModal } from '../../components/common/PasskeyModal.jsx';
import { useAuthStore } from '../../shared/store/authStore.js';
import { apiClient } from '../../shared/api/client.js';

export function AdminSettingsPage() {
  const { user } = useAuthStore();
  const [sensitivity, setSensitivity] = useState('Medium');
  const [burstWindowMinutes, setBurstWindowMinutes] = useState(10);
  const [burstThresholdCount, setBurstThresholdCount] = useState(5);
  const [allowedDomains, setAllowedDomains] = useState('college.edu');
  const [sessionTimeout, setSessionTimeout] = useState(60);
  const [emergencyLockdown, setEmergencyLockdown] = useState(false);
  const [passkeys, setPasskeys] = useState([]);
  const [showPasskeyModal, setShowPasskeyModal] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const fetchPasskeys = async () => {
    try {
      const res = await apiClient.get('/auth/passkey/list');
      if (res.data?.passkeys) setPasskeys(res.data.passkeys);
    } catch {}
  };

  useEffect(() => {
    fetchPasskeys();
    apiClient
      .get('/admin/settings')
      .then((res) => {
        if (res.data?.settings) {
          const s = res.data.settings;
          setSensitivity(s.sensitivity || 'Medium');
          setBurstWindowMinutes(s.burstWindowMinutes || 10);
          setBurstThresholdCount(s.burstThresholdCount || 5);
          setAllowedDomains(s.allowedDomains || 'college.edu');
          setSessionTimeout(s.sessionTimeout || 60);
          setEmergencyLockdown(Boolean(s.emergencyLockdown));
        }
      })
      .catch(() => {});
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setFeedback(null);
    try {
      await apiClient.post('/admin/settings', {
        sensitivity,
        burstWindowMinutes: Number(burstWindowMinutes),
        burstThresholdCount: Number(burstThresholdCount),
        allowedDomains,
        sessionTimeout: Number(sessionTimeout),
        emergencyLockdown,
      });
      setFeedback({ type: 'success', text: 'Institutional security settings saved.' });
      setTimeout(() => setFeedback(null), 4000);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Unable to save settings — verify database connection.',
      });
    } finally {
      setIsSaving(false);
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

  return (
    <AppShell role="admin" title="Settings" breadcrumbs={['Settings']}>
      <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
        <div className="pb-4 border-b border-[#E5DDD0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-editorial text-3xl font-medium text-[#353528]">
              Security settings
            </h1>
            <p className="text-sm text-[#716F5C] mt-1">
              Configure institution-wide monitoring thresholds, allowed email domains, and biometric passkeys.
            </p>
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#68744E] hover:bg-[#56603F] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSaving ? 'Saving...' : 'Save Configuration'}</span>
          </button>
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

        <div className="rounded-2xl border border-[#E5DDD0] bg-[#FFFCF6] p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#E5DDD0]">
            <SlidersHorizontal className="w-4 h-4 text-[#68744E]" />
            <h2 className="text-sm font-semibold text-[#353528]">Monitoring sensitivity</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
            <div className="space-y-1.5">
              <label className="block font-medium text-[#353528]">Alert sensitivity</label>
              <select
                value={sensitivity}
                onChange={(e) => setSensitivity(e.target.value)}
                className="w-full bg-[#FFFFFF] border border-[#E5DDD0] text-[#353528] rounded-xl px-3 py-2.5 focus:outline-none focus:border-[#68744E]"
              >
                <option value="Low">Low (Fewer alerts during busy periods)</option>
                <option value="Medium">Medium (Balanced campus protection)</option>
                <option value="High">High (Strict exam-week monitoring)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block font-medium text-[#353528]">Session timeout (minutes)</label>
              <input
                type="number"
                min="15"
                max="480"
                value={sessionTimeout}
                onChange={(e) => setSessionTimeout(e.target.value)}
                className="w-full bg-[#FFFFFF] border border-[#E5DDD0] text-[#353528] rounded-xl px-3 py-2.5 focus:outline-none focus:border-[#68744E]"
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5DDD0] bg-[#FFFCF6] p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#E5DDD0]">
            <Clock className="w-4 h-4 text-[#68744E]" />
            <h2 className="text-sm font-semibold text-[#353528]">Rapid download thresholds &amp; domains</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
            <div className="space-y-1.5">
              <label className="block font-medium text-[#353528]">Time window (minutes)</label>
              <input
                type="number"
                min="1"
                max="60"
                value={burstWindowMinutes}
                onChange={(e) => setBurstWindowMinutes(e.target.value)}
                className="w-full bg-[#FFFFFF] border border-[#E5DDD0] text-[#353528] rounded-xl px-3 py-2.5 focus:outline-none focus:border-[#68744E]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block font-medium text-[#353528]">Max downloads per window</label>
              <input
                type="number"
                min="2"
                max="50"
                value={burstThresholdCount}
                onChange={(e) => setBurstThresholdCount(e.target.value)}
                className="w-full bg-[#FFFFFF] border border-[#E5DDD0] text-[#353528] rounded-xl px-3 py-2.5 focus:outline-none focus:border-[#68744E]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block font-medium text-[#353528]">Allowed email domains</label>
              <input
                type="text"
                value={allowedDomains}
                onChange={(e) => setAllowedDomains(e.target.value)}
                placeholder="college.edu, univ.ac.in"
                className="w-full bg-[#FFFFFF] border border-[#E5DDD0] text-[#353528] rounded-xl px-3 py-2.5 focus:outline-none focus:border-[#68744E]"
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5DDD0] bg-[#FFFCF6] p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E5DDD0]">
            <div>
              <h2 className="text-sm font-semibold text-[#353528]">Biometric Passkeys &amp; Phone Sign-In</h2>
              <p className="text-xs text-[#716F5C]">
                Pair your phone or computer for passwordless administrator sign-in.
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
            <p className="text-xs text-[#928A79]">No passkeys registered yet.</p>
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

        <div className="rounded-2xl border border-[#C96A4B]/35 bg-[#FAEBE6]/60 p-6 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Shield className="w-5 h-5 text-[#C96A4B] mt-0.5" />
            <div>
              <div className="text-sm font-semibold text-[#353528]">Emergency download freeze</div>
              <p className="text-xs text-[#716F5C] mt-0.5">
                Temporarily pause non-administrator downloads across all departments.
              </p>
            </div>
          </div>
          <ToggleSwitch checked={emergencyLockdown} onChange={setEmergencyLockdown} />
        </div>
      </form>

      <PasskeyModal
        isOpen={showPasskeyModal}
        onClose={() => setShowPasskeyModal(false)}
        mode="register"
        userEmail={user?.email || ''}
        onSuccess={() => {
          fetchPasskeys();
          setFeedback({ type: 'success', text: 'Passkey paired successfully.' });
        }}
      />
    </AppShell>
  );
}

export default AdminSettingsPage;
