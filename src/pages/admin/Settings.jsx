/**
 * ADMIN / HOD SYSTEM, STORAGE & POLICY SETTINGS
 * Manages configurable document approval workflow (OFF by default), allowed upload formats,
 * max upload MB, retention days, sensitivity thresholds, emergency download freeze, passkeys & theme.
 * Requires confirmation for sensitive policy saves and restricts global writes to full Admins.
 */

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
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
  FolderCheck,
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell.jsx';
import { ToggleSwitch } from '../../components/transitions/index.jsx';
import { PasskeyModal } from '../../components/common/PasskeyModal.jsx';
import { ThemeToggle } from '../../components/common/ThemeToggle.jsx';
import { Button } from '../../components/common/Button.jsx';
import { Input, Select } from '../../components/common/FormFields.jsx';
import { ConfirmDialog } from '../../components/common/ConfirmDialog.jsx';
import { useAuthStore } from '../../shared/store/authStore.js';
import { apiClient } from '../../shared/api/client.js';

export function AdminSettingsPage() {
  const { user } = useAuthStore();
  const isFullAdmin = user?.role === 'admin';

  const [sensitivity, setSensitivity] = useState('Medium');
  const [burstWindowMinutes, setBurstWindowMinutes] = useState(10);
  const [burstThresholdCount, setBurstThresholdCount] = useState(5);
  const [allowedDomains, setAllowedDomains] = useState('college.edu');
  const [sessionTimeout, setSessionTimeout] = useState(60);
  const [emergencyLockdown, setEmergencyLockdown] = useState(false);

  // Storage & Workflow Policies (Prompt 2 & Decision 2: Approval OFF by default)
  const [approvalRequired, setApprovalRequired] = useState(false);
  const [allowedExtensions, setAllowedExtensions] = useState('pdf,doc,docx,xls,xlsx,ppt,pptx,png,jpg,jpeg,webp,txt,csv');
  const [maxUploadMb, setMaxUploadMb] = useState(25);
  const [retentionDays, setRetentionDays] = useState(365);

  const [passkeys, setPasskeys] = useState([]);
  const [storageSummary, setStorageSummary] = useState(null);
  const [showAdvancedControls, setShowAdvancedControls] = useState(false);
  const [showPasskeyModal, setShowPasskeyModal] = useState(false);
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const fetchPasskeys = () => {
    apiClient
      .get('/auth/passkey/list')
      .then((res) => setPasskeys(res.data?.passkeys || []))
      .catch(() => {});
  };

  useEffect(() => {
    apiClient
      .get('/admin/settings')
      .then((res) => {
        const s = res.data?.settings;
        if (s) {
          if (s.sensitivity) setSensitivity(s.sensitivity);
          if (s.burstWindowMinutes) setBurstWindowMinutes(s.burstWindowMinutes);
          if (s.burstThresholdCount) setBurstThresholdCount(s.burstThresholdCount);
          if (s.allowedDomains) setAllowedDomains(s.allowedDomains);
          if (s.sessionTimeout) setSessionTimeout(s.sessionTimeout);
          if (typeof s.emergencyLockdown === 'boolean') setEmergencyLockdown(s.emergencyLockdown);
          if (typeof s.approvalRequired === 'boolean') setApprovalRequired(s.approvalRequired);
          if (s.allowedExtensions) setAllowedExtensions(s.allowedExtensions);
          if (s.maxUploadMb) setMaxUploadMb(s.maxUploadMb);
          if (s.retentionDays) setRetentionDays(s.retentionDays);
        }
      })
      .catch(() => {});
    apiClient
      .get('/admin/storage-summary')
      .then((res) => setStorageSummary(res.data?.storage || null))
      .catch(() => {});
    fetchPasskeys();
  }, []);

  const executeSave = async () => {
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
        approvalRequired,
        allowedExtensions,
        maxUploadMb: Number(maxUploadMb),
        retentionDays: Number(retentionDays),
      });
      setConfirmSaveOpen(false);
      setFeedback({ type: 'success', text: 'Institutional settings saved and logged to the audit trail.' });
    } catch (err) {
      setConfirmSaveOpen(false);
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Unable to save settings right now.' });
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
      <div className="space-y-6 max-w-4xl">
        <div className="pb-4 border-b border-[var(--ws-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-editorial text-3xl font-medium text-[var(--ws-text)]">
              Storage &amp; security settings
            </h1>
            <p className="text-sm text-[var(--ws-text-secondary)] mt-1">
              {isFullAdmin
                ? 'Configure approval workflows, upload constraints, monitoring sensitivity, and biometric passkeys.'
                : 'HOD view: global institutional policies are read-only and governed by the institution administrator.'}
            </p>
          </div>

          {isFullAdmin && (
            <Button
              type="button"
              variant="executive"
              disabled={isSaving}
              onClick={() => setConfirmSaveOpen(true)}
            >
              <Save className="w-3.5 h-3.5 mr-1.5" />
              {isSaving ? 'Saving...' : 'Save Configuration'}
            </Button>
          )}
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

        {/* SIMPLIFIED STORAGE HEALTH & POLICY SUMMARY (PHASE 4D) */}
        <div className="rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)] p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[var(--ws-border)]">
            <div>
              <h2 className="text-sm font-semibold text-[var(--ws-text)]">Storage health &amp; file protection summary</h2>
              <p className="text-xs text-[var(--ws-text-secondary)]">
                Clear overview of current file storage, visibility defaults, and activity without exposing service keys.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-[var(--status-safe-bg)] text-[var(--status-safe-text)] border border-[var(--status-safe-border)]">
              Storage Health: {storageSummary?.storageHealth || 'Checking...'}
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)]">
              <div className="text-[var(--ws-text-muted)]">Storage usage</div>
              <div className="font-semibold text-[var(--ws-text)] mt-1">
                {storageSummary
                  ? `${(storageSummary.usedBytes / (1024 * 1024)).toFixed(2)} MB (${storageSummary.fileCount} files)`
                  : '—'}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)]">
              <div className="text-[var(--ws-text-muted)]">File visibility</div>
              <div className="font-semibold text-[var(--ws-text)] mt-1">Private signed links only</div>
            </div>
            <div className="p-3.5 rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)]">
              <div className="text-[var(--ws-text-muted)]">Download activity</div>
              <div className="font-semibold text-[var(--ws-text)] mt-1">
                {storageSummary?.recentDownloadsCount ?? 0} recent · {storageSummary?.accessGrantsCount ?? 0} shared grants
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)]">
              <div className="text-[var(--ws-text-muted)]">Failed uploads</div>
              <div className="font-semibold text-[var(--ws-text)] mt-1">
                {storageSummary?.failedUploadsCount ?? 0} failed
              </div>
            </div>
          </div>
        </div>

        {/* APPROVAL WORKFLOW & STORAGE POLICIES */}
        <div className="rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)] p-6 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--ws-border)]">
            <div className="flex items-center gap-2">
              <FolderCheck className="w-4 h-4 text-[var(--ws-accent)]" />
              <h2 className="text-sm font-semibold text-[var(--ws-text)]">Document storage &amp; approval workflow</h2>
            </div>
            {approvalRequired && (
              <Link to="/admin/approvals" className="text-xs font-medium text-[var(--ws-accent)] hover:underline">
                Open Review Queue
              </Link>
            )}
          </div>

          <div className="p-4 rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-[var(--ws-text)]">Require administrator approval before document publication</div>
              <p className="text-xs text-[var(--ws-text-secondary)] mt-0.5">
                Off by default (direct faculty upload). Enable to activate submission &amp; review queues for faculty and HODs.
              </p>
            </div>
            <ToggleSwitch
              checked={approvalRequired}
              onChange={(val) => isFullAdmin && setApprovalRequired(val)}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Input
              id="set-exts"
              label="Allowed extensions (comma-separated)"
              disabled={!isFullAdmin}
              value={allowedExtensions}
              onChange={(e) => setAllowedExtensions(e.target.value)}
            />
            <Input
              id="set-maxmb"
              type="number"
              min="1"
              max="25"
              label="Max upload size (MB)"
              disabled={!isFullAdmin}
              value={maxUploadMb}
              onChange={(e) => setMaxUploadMb(e.target.value)}
            />
            <Input
              id="set-retention"
              type="number"
              min="30"
              max="3650"
              label="Audit & file retention (days)"
              disabled={!isFullAdmin}
              value={retentionDays}
              onChange={(e) => setRetentionDays(e.target.value)}
            />
          </div>
        </div>

        {/* MONITORING SENSITIVITY */}
        <div className="rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)] p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[var(--ws-border)]">
            <SlidersHorizontal className="w-4 h-4 text-[var(--ws-accent)]" />
            <h2 className="text-sm font-semibold text-[var(--ws-text)]">Monitoring sensitivity &amp; timeouts</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Select
              id="set-sens"
              label="Alert sensitivity"
              disabled={!isFullAdmin}
              value={sensitivity}
              onChange={(e) => setSensitivity(e.target.value)}
            >
              <option value="Low">Low (Fewer alerts during busy periods)</option>
              <option value="Medium">Medium (Balanced campus protection)</option>
              <option value="High">High (Strict exam-week monitoring)</option>
            </Select>

            <Input
              id="set-timeout"
              type="number"
              min="15"
              max="480"
              label="Session timeout (minutes)"
              disabled={!isFullAdmin}
              value={sessionTimeout}
              onChange={(e) => setSessionTimeout(e.target.value)}
            />
          </div>
        </div>

        {/* ADVANCED TECHNICAL THRESHOLDS (COLLAPSIBLE FOR ADMIN CLARITY) */}
        <div className="rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)] overflow-hidden">
          <button
            type="button"
            onClick={() => setShowAdvancedControls((p) => !p)}
            className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-[var(--ws-surface-alt)] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[var(--ws-accent)]" />
              <div>
                <div className="text-sm font-semibold text-[var(--ws-text)]">Advanced threshold &amp; domain controls</div>
                <div className="text-xs text-[var(--ws-text-secondary)]">
                  Fine-tune burst windows, thresholds, and allowed academic email domains
                </div>
              </div>
            </div>
            <span className="text-xs font-medium text-[var(--ws-accent)]">
              {showAdvancedControls ? 'Hide' : 'Configure'}
            </span>
          </button>

          {showAdvancedControls && (
            <div className="px-6 pb-6 pt-3 border-t border-[var(--ws-border)] grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input
                id="set-win"
                type="number"
                min="1"
                max="60"
                label="Burst window (minutes)"
                disabled={!isFullAdmin}
                value={burstWindowMinutes}
                onChange={(e) => setBurstWindowMinutes(e.target.value)}
              />
              <Input
                id="set-cnt"
                type="number"
                min="1"
                max="100"
                label="Alert trigger count"
                disabled={!isFullAdmin}
                value={burstThresholdCount}
                onChange={(e) => setBurstThresholdCount(e.target.value)}
              />
              <Input
                id="set-domains"
                label="Trusted institutional domains"
                disabled={!isFullAdmin}
                value={allowedDomains}
                onChange={(e) => setAllowedDomains(e.target.value)}
              />
            </div>
          )}
        </div>

        {/* PASSKEYS */}
        <div className="rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)] p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--ws-border)]">
            <div>
              <h2 className="text-sm font-semibold text-[var(--ws-text)]">Registered Passkeys (WebAuthn)</h2>
              <p className="text-xs text-[var(--ws-text-secondary)]">
                Register a platform passkey on this device for administrator sign-in. Password login remains active.
              </p>
            </div>
            <Button type="button" variant="executive" size="small" onClick={() => setShowPasskeyModal(true)}>
              <Plus className="w-3.5 h-3.5 mr-1.5" />
              Register passkey on this device
            </Button>
          </div>

          {passkeys.length === 0 ? (
            <p className="text-xs text-[var(--ws-text-muted)]">No passkeys registered yet.</p>
          ) : (
            <div className="space-y-2">
              {passkeys.map((pk) => (
                <div
                  key={pk.id}
                  className="p-3.5 rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <Fingerprint className="w-4 h-4 text-[var(--ws-accent)]" />
                    <div>
                      <div className="text-xs font-semibold text-[var(--ws-text)]">{pk.name}</div>
                      <div className="text-[11px] text-[var(--ws-text-secondary)]">
                        {pk.device || 'This device'} · Last used {pk.lastUsed}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeletePasskey(pk.id)}
                    className="p-1.5 rounded-lg text-[var(--ws-text-muted)] hover:text-[var(--status-alert-text)] cursor-pointer"
                    aria-label="Remove passkey"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* APPEARANCE */}
        <div className="rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-[var(--ws-text)]">Workspace Appearance</h2>
            <p className="text-xs text-[var(--ws-text-secondary)] mt-0.5">
              Choose between Warm Ivory light mode or Dark Olive charcoal mode. Saved automatically per browser.
            </p>
          </div>
          <ThemeToggle variant="pill" />
        </div>

        {/* EMERGENCY FREEZE */}
        <div className="rounded-2xl border border-[var(--status-alert-border)] bg-[var(--status-alert-bg)] p-6 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Shield className="w-5 h-5 text-[var(--status-alert-text)] mt-0.5" />
            <div>
              <div className="text-sm font-semibold text-[var(--ws-text)]">Emergency download freeze</div>
              <p className="text-xs text-[var(--ws-text-secondary)] mt-0.5">
                Temporarily block non-administrator file downloads across all departments.
              </p>
            </div>
          </div>
          <ToggleSwitch
            checked={emergencyLockdown}
            onChange={(val) => isFullAdmin && setEmergencyLockdown(val)}
          />
        </div>
      </div>

      <PasskeyModal
        isOpen={showPasskeyModal}
        onClose={() => setShowPasskeyModal(false)}
        mode="register"
        userEmail={user?.email || ''}
        onSuccess={() => {
          fetchPasskeys();
          setFeedback({ type: 'success', text: 'Passkey registered on this device.' });
        }}
      />

      <ConfirmDialog
        isOpen={confirmSaveOpen}
        title="Save institutional policy configuration?"
        description="Storage limits, approval workflow status, and security freeze settings apply across the entire institution and are permanently recorded in the audit log."
        confirmLabel="Apply Policy"
        variant={emergencyLockdown ? 'danger' : 'primary'}
        loading={isSaving}
        onConfirm={executeSave}
        onCancel={() => setConfirmSaveOpen(false)}
      />
    </AppShell>
  );
}

export default AdminSettingsPage;
