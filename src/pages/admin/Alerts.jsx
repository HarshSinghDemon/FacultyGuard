/**
 * ADMIN / HOD SECURITY ALERTS
 * Filterable alert queue with SHAP/plain-English drawer, confirmation dialogs on Lock Account,
 * and semantic Light & Dark styling.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { ShieldAlert, CheckCircle2, XCircle, Lock, Eye, AlertCircle } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell.jsx';
import { RiskPill } from '../../components/common/RiskBadge.jsx';
import { ShapDrawer } from '../../components/common/ShapDrawer.jsx';
import { SearchField, Select } from '../../components/common/FormFields.jsx';
import { ConfirmDialog } from '../../components/common/ConfirmDialog.jsx';
import { EmptyState } from '../../components/common/FeedbackStates.jsx';
import { ShimmerText } from '../../components/transitions/index.jsx';
import { AlertDetailModal } from '../../components/security/AlertDetailModal.jsx';
import { apiClient } from '../../shared/api/client.js';

export function AdminAlertsPage() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [dossierAlertId, setDossierAlertId] = useState(null);
  const [confirmLock, setConfirmLock] = useState(null);
  const [acting, setActing] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadAlerts = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/alerts');
      setAlerts(res.data?.alerts || []);
    } catch {
      setFeedback({ type: 'error', text: 'Failed to load alerts queue.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAlerts();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return alerts.filter((a) => {
      const st = (a.status || 'Open').toLowerCase();
      if (statusFilter !== 'ALL' && st !== statusFilter.toLowerCase()) return false;
      const score = a.riskScore ?? 75;
      const sev = score >= 70 ? 'HIGH' : score >= 40 ? 'MEDIUM' : 'LOW';
      if (severityFilter !== 'ALL' && sev !== severityFilter) return false;
      if (q) {
        const hay = `${a.userName || ''} ${a.department || ''} ${a.item || ''} ${a.summary || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [alerts, statusFilter, severityFilter, search]);

  const handleAction = async (alertId, actionType) => {
    setActing(true);
    setFeedback(null);
    try {
      await apiClient.post(`/alerts/${alertId}/action`, { action: actionType });
      setFeedback({
        type: 'success',
        text:
          actionType === 'lock'
            ? 'Account paused and alert marked resolved.'
            : actionType === 'dismiss'
            ? 'Alert marked as verified activity.'
            : 'Alert acknowledged and recorded.',
      });
      setConfirmLock(null);
      await loadAlerts();
    } catch (err) {
      setConfirmLock(null);
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Action could not be completed.' });
    } finally {
      setActing(false);
    }
  };

  const openDrawerFor = (alert) => {
    setSelectedEvent({
      id: alert.id,
      userName: alert.userName || 'Faculty member',
      department: alert.department || 'Department',
      documentTitle: alert.item || alert.title || 'Document event',
      riskScore: alert.riskScore ?? 75,
      riskLevel: (alert.riskScore ?? 75) >= 70 ? 'Needs attention' : 'Unusual',
      timestamp: alert.time,
      status: alert.status || 'Open',
      action: alert.summary,
      shapFactors: alert.shapFeatures,
    });
    setDrawerOpen(true);
  };

  return (
    <AppShell role="admin" title="Security Alerts" breadcrumbs={['Security Alerts']}>
      <div className="space-y-6">
        <div className="pb-4 border-b border-[var(--ws-border)]">
          <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[var(--ws-text)]">
            Security alerts
          </h1>
          <p className="text-sm text-[var(--ws-text-secondary)] mt-1">
            Inspect flagged events inside your authorized scope, read plain-English context, and respond safely.
          </p>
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

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6">
            <SearchField
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClear={() => setSearch('')}
              placeholder="Search alerts by faculty, department, or file..."
            />
          </div>
          <div className="md:col-span-3">
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="ALL">All Statuses</option>
              <option value="open">Open</option>
              <option value="resolved">Resolved</option>
              <option value="dismissed">Dismissed</option>
            </Select>
          </div>
          <div className="md:col-span-3">
            <Select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)}>
              <option value="ALL">All Severities</option>
              <option value="HIGH">High Priority</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Routine</option>
            </Select>
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)] text-xs">
            <ShimmerText text="Checking institutional alerts..." />
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)]">
            <EmptyState
              icon={ShieldAlert}
              title="No matching alerts"
              description="No recorded alerts match your current filters."
            />
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((alert) => {
              const isOpen = (alert.status || 'Open').toLowerCase() === 'open';
              return (
                <div
                  key={alert.id}
                  className="rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[var(--ws-text)]">
                        {alert.item || alert.title}
                      </span>
                      <RiskPill level={(alert.riskScore ?? 75) >= 70 ? 'Needs attention' : 'Unusual'} />
                      <span className="px-2 py-0.5 rounded-md text-[11px] bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] text-[var(--ws-text-secondary)]">
                        {alert.status}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--ws-text-secondary)]">
                      {alert.userName || 'Faculty'} · {alert.department || 'Department'} · {alert.summary}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => openDrawerFor(alert)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface)] hover:bg-[var(--ws-surface-alt)] text-xs font-medium text-[var(--ws-text)] cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-[var(--ws-accent)]" /> Why flagged
                    </button>
                    <button
                      type="button"
                      onClick={() => setDossierAlertId(alert.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface-alt)] hover:bg-[var(--ws-surface-subtle)] text-xs font-medium text-[var(--ws-text)] cursor-pointer"
                    >
                      <ShieldAlert className="w-3.5 h-3.5 text-[#C96A4B]" /> Dossier
                    </button>
                    {isOpen && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleAction(alert.id, 'dismiss')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--status-safe-bg)] text-[var(--status-safe-text)] text-xs font-medium cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Mark verified
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmLock(alert)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--status-alert-bg)] text-[var(--status-alert-text)] text-xs font-medium cursor-pointer"
                        >
                          <Lock className="w-3.5 h-3.5" /> Protect account
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ShapDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        event={selectedEvent}
        onTakeAction={(ev, type) => handleAction(ev.id, type)}
      />

      <ConfirmDialog
        isOpen={Boolean(confirmLock)}
        title={`Confirm protective action on ${confirmLock?.userName || 'account'}?`}
        description="This logs the alert resolution and initiates account protection procedures."
        confirmLabel="Protect Account"
        variant="danger"
        loading={acting}
        onConfirm={() => handleAction(confirmLock.id, 'lock')}
        onCancel={() => setConfirmLock(null)}
      />

      <AlertDetailModal
        alertId={dossierAlertId}
        onClose={() => setDossierAlertId(null)}
        onActionComplete={loadAlerts}
      />
    </AppShell>
  );
}

export default AdminAlertsPage;
