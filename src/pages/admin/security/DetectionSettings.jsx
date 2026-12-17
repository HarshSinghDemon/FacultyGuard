/**
 * SECURITY CENTRE — SETTINGS (FULL ADMIN ONLY)
 * Clean everyday toggles & plain sensitivity choices for Administrators:
 *   - Security monitoring: On / Off
 *   - Login monitoring: On / Off
 *   - File activity monitoring: On / Off
 *   - Email notifications: On / Off
 *   - Sensitivity: Low / Balanced / High (with plain explanations)
 *   - Detection status, Last successful analysis, Data collection status
 * Keeps technical ML deployment mode, thresholds & 51-feature matrix inside a restricted collapsible section.
 */

import React, { useEffect, useState } from 'react';
import {
  Save,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
  Activity,
} from 'lucide-react';
import { AppShell } from '../../../components/layout/AppShell.jsx';
import { Select } from '../../../components/common/FormFields.jsx';
import { Button } from '../../../components/common/Button.jsx';
import { ErrorState, Skeleton } from '../../../components/common/FeedbackStates.jsx';
import { apiClient } from '../../../shared/api/client.js';
import { useAuthStore } from '../../../shared/store/authStore.js';

const SENSITIVITY_OPTIONS = [
  {
    id: 'low',
    title: 'Low',
    description: 'Only highlights major unusual bursts (fewer items to review).',
  },
  {
    id: 'balanced',
    title: 'Balanced (Recommended)',
    description: 'Catches clear unusual sign-ins and file spikes without noisy alerts.',
  },
  {
    id: 'high',
    title: 'High',
    description: 'Flags smaller changes earlier; creates more items for staff to check.',
  },
];

function SettingSwitch({ label, description, checked, onChange }) {
  return (
    <label className="flex items-start justify-between gap-4 p-4 rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] cursor-pointer">
      <div className="space-y-0.5">
        <div className="text-sm font-semibold text-[var(--ws-text)]">{label}</div>
        <div className="text-xs text-[var(--ws-text-secondary)]">{description}</div>
      </div>
      <input
        type="checkbox"
        checked={Boolean(checked)}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 h-4 w-4 accent-[var(--ws-accent)] cursor-pointer flex-shrink-0"
      />
    </label>
  );
}

export function DetectionSettingsPage() {
  const { user } = useAuthStore();
  const isFullAdmin = user?.role === 'admin';

  const [settings, setSettings] = useState(null);
  const [modelHealth, setModelHealth] = useState(null);
  const [featureCatalog, setFeatureCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [showAdvancedModel, setShowAdvancedModel] = useState(false);

  const loadSettings = async () => {
    if (!isFullAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get('/security/settings');
      setSettings(res.data?.settings || null);
      setModelHealth(res.data?.modelHealth || null);
      setFeatureCatalog(res.data?.featureCatalog || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load security settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, [isFullAdmin]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await apiClient.put('/security/settings', settings);
      setSettings(res.data?.settings || settings);
      setFeedback({ type: 'success', text: 'Security Centre settings saved and logged.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Could not save settings.' });
    } finally {
      setSaving(false);
    }
  };

  if (!isFullAdmin) {
    return (
      <AppShell role="admin" title="Security Settings" subtitle="Restricted Administrator Settings">
        <div className="rounded-2xl border border-[var(--status-alert-border)] bg-[var(--status-alert-bg)] p-6 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-[var(--status-alert-text)] mt-0.5" />
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-[var(--status-alert-text)]">
              Institution Administrator Access Required
            </h2>
            <p className="text-xs text-[var(--ws-text-secondary)]">
              Heads of Department can review activity within their own department, while global Security Centre settings can only be changed by a full institution Administrator.
            </p>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      role="admin"
      title="Security Settings"
      subtitle="Control monitoring switches, alert sensitivity, and review notifications in plain terms"
    >
      {loading ? (
        <div className="space-y-4 max-w-5xl">
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-56 w-full rounded-2xl" />
        </div>
      ) : error ? (
        <ErrorState title="Could not load settings" message={error} onRetry={loadSettings} />
      ) : (
        settings && (
          <form onSubmit={handleSave} className="space-y-6 max-w-5xl">
            {feedback && (
              <div
                className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                  feedback.type === 'error'
                    ? 'bg-[var(--status-alert-bg)] border-[var(--status-alert-border)] text-[var(--status-alert-text)]'
                    : 'bg-[var(--status-safe-bg)] border-[var(--status-safe-border)] text-[var(--status-safe-text)]'
                }`}
              >
                {feedback.type === 'error' ? <AlertTriangle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                <span>{feedback.text}</span>
              </div>
            )}

            {/* Plain System Status Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] p-4">
                <div className="text-xs text-[var(--ws-text-muted)]">Detection Status</div>
                <div className="text-sm font-semibold text-[var(--ws-text)] mt-1 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[var(--status-safe-text)]" />
                  <span>{settings.monitoringEnabled !== false ? 'Active' : 'Paused'}</span>
                </div>
              </div>
              <div className="rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] p-4">
                <div className="text-xs text-[var(--ws-text-muted)]">Last Successful Analysis</div>
                <div className="text-sm font-semibold text-[var(--ws-text)] mt-1">
                  {modelHealth?.lastEvaluationAt
                    ? new Date(modelHealth.lastEvaluationAt).toLocaleString()
                    : 'Waiting for first sign-in or file event'}
                </div>
              </div>
              <div className="rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] p-4">
                <div className="text-xs text-[var(--ws-text-muted)]">Data Collection Status</div>
                <div className="text-sm font-semibold text-[var(--ws-text)] mt-1">
                  {modelHealth?.lastError ? 'Attention needed' : 'Collecting normally'}
                </div>
              </div>
            </div>

            {/* Monitoring Toggles */}
            <div className="rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] p-5 space-y-3">
              <h2 className="font-editorial text-lg font-medium text-[var(--ws-text)]">Monitoring Switches</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <SettingSwitch
                  label="Security monitoring"
                  description="Master switch for highlighting unusual sign-ins and file activity."
                  checked={settings.monitoringEnabled !== false}
                  onChange={(val) => setSettings({ ...settings, monitoringEnabled: val })}
                />
                <SettingSwitch
                  label="Login monitoring"
                  description="Check for unfamiliar devices, networks, and repeated failed sign-ins."
                  checked={settings.loginMonitoringEnabled !== false}
                  onChange={(val) => setSettings({ ...settings, loginMonitoringEnabled: val })}
                />
                <SettingSwitch
                  label="File activity monitoring"
                  description="Watch for large download bursts, permission changes, and blocked access attempts."
                  checked={settings.fileMonitoringEnabled !== false}
                  onChange={(val) => setSettings({ ...settings, fileMonitoringEnabled: val })}
                />
                <SettingSwitch
                  label="Email notifications"
                  description="Include urgent security review summaries in institutional Admin notifications."
                  checked={settings.emailNotificationsEnabled !== false}
                  onChange={(val) => setSettings({ ...settings, emailNotificationsEnabled: val })}
                />
              </div>
            </div>

            {/* Understandable Sensitivity Preset */}
            <div className="rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] p-5 space-y-4">
              <div>
                <h2 className="font-editorial text-lg font-medium text-[var(--ws-text)]">Alert Sensitivity</h2>
                <p className="text-xs text-[var(--ws-text-secondary)]">
                  Choose how cautious the system should be before asking you to check an event.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {SENSITIVITY_OPTIONS.map((opt) => {
                  const active = (settings.sensitivityPreset || 'balanced') === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setSettings({
                          ...settings,
                          sensitivityPreset: opt.id,
                          loginSensitivity: opt.id === 'balanced' ? 'medium' : opt.id,
                          fileSensitivity: opt.id === 'balanced' ? 'medium' : opt.id,
                          privilegeSensitivity: opt.id === 'balanced' ? 'medium' : opt.id,
                        })
                      }
                      className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--ws-accent)] text-[var(--ws-accent-fg)] border-[var(--ws-accent)]'
                          : 'bg-[var(--ws-surface-alt)] text-[var(--ws-text)] border-[var(--ws-border)] hover:border-[var(--ws-accent)]'
                      }`}
                    >
                      <div className="text-sm font-semibold">{opt.title}</div>
                      <p className={`text-xs mt-1 ${active ? 'opacity-90' : 'text-[var(--ws-text-secondary)]'}`}>
                        {opt.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" variant="executive" size="small" disabled={saving}>
                  <Save className="w-3.5 h-3.5" />
                  <span>{saving ? 'Saving...' : 'Save Settings'}</span>
                </Button>
              </div>
            </div>

            {/* RESTRICTED COLLAPSIBLE ADVANCED MODEL CONFIGURATION (ADMINS ONLY) */}
            <div className="rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] overflow-hidden">
              <button
                type="button"
                onClick={() => setShowAdvancedModel(!showAdvancedModel)}
                className="w-full px-5 py-4 flex items-center justify-between text-xs font-semibold text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] cursor-pointer"
              >
                <span>Advanced Model Configuration &amp; Technical Diagnostics (Admins Only)</span>
                {showAdvancedModel ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>

              {showAdvancedModel && (
                <div className="p-5 pt-2 border-t border-[var(--ws-border)] space-y-5 text-xs">
                  <div className="p-3 rounded-xl bg-[var(--status-warn-bg)] border border-[var(--status-warn-border)] text-[var(--status-warn-text)]">
                    ML model ({modelHealth?.modelVersion}) runs on a synthetic baseline and remains in{' '}
                    <strong>Shadow Mode</strong> by default until real-world campus data validation is completed. ML predictions never auto-suspend user accounts.
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Select
                      id="ml-mode"
                      label="ML Deployment Mode"
                      value={settings.deploymentMode}
                      onChange={(e) => setSettings({ ...settings, deploymentMode: e.target.value })}
                    >
                      <option value="shadow">Shadow Mode (Recommended)</option>
                      <option value="disabled">Disabled (Rules Only)</option>
                      <option value="alert">Alert Mode</option>
                    </Select>
                    <div>
                      <label className="block font-medium text-[var(--ws-text)] mb-1">High Alert Score Threshold</label>
                      <input
                        type="number"
                        min={50}
                        max={84}
                        value={settings.highRiskThreshold}
                        onChange={(e) => setSettings({ ...settings, highRiskThreshold: Number(e.target.value) })}
                        className="w-full rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface-alt)] px-3 py-2 text-[var(--ws-text)]"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[var(--ws-text)] mb-1">Event Retention (Days)</label>
                      <input
                        type="number"
                        min={30}
                        max={730}
                        value={settings.retentionDays}
                        onChange={(e) => setSettings({ ...settings, retentionDays: Number(e.target.value) })}
                        className="w-full rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface-alt)] px-3 py-2 text-[var(--ws-text)]"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="font-semibold text-[var(--ws-text)] mb-2">
                      Feature Readiness ({featureCatalog.length} Total / {modelHealth?.activeFeatures} Active)
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2 max-h-60 overflow-y-auto">
                      {featureCatalog.map((f) => (
                        <div
                          key={f.name}
                          className="p-2 rounded-lg bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] flex items-center justify-between gap-2"
                        >
                          <span className="font-mono text-[10px] truncate text-[var(--ws-text)]">{f.name}</span>
                          <span className="text-[10px] uppercase text-[var(--ws-text-muted)] flex-shrink-0">
                            {f.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </form>
        )
      )}
    </AppShell>
  );
}
