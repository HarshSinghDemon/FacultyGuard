/**
 * ADMINISTRATOR SECURITY ALERTS — Theme C (Warm Editorial)
 * Real security queue from /alerts, filtering, confirm/dismiss/protect account actions,
 * and plain-English + SHAP technical explanation inside ShapDrawer.
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Lock,
  Eye,
  AlertCircle,
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell.jsx';
import { RiskPill } from '../../components/common/RiskBadge.jsx';
import { ShapDrawer } from '../../components/common/ShapDrawer.jsx';
import { InputClearWithDissolve, ShimmerText } from '../../components/transitions/index.jsx';
import { apiClient } from '../../shared/api/client.js';

export function AdminAlertsPage() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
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
      if (statusFilter !== 'ALL' && (a.status || 'Pending') !== statusFilter) return false;
      const score = a.riskScore ?? 75;
      const sev = score >= 70 ? 'HIGH' : score >= 40 ? 'MEDIUM' : 'LOW';
      if (severityFilter !== 'ALL' && sev !== severityFilter) return false;
      if (q) {
        const hay = `${a.userName || ''} ${a.department || ''} ${a.documentTitle || ''} ${a.summary || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [alerts, statusFilter, severityFilter, search]);

  const handleAction = async (alertId, actionType) => {
    setFeedback(null);
    try {
      await apiClient.post(`/alerts/${alertId}/action`, { action: actionType });
      setFeedback({
        type: 'success',
        text:
          actionType === 'lock'
            ? 'Account temporarily protected and alert updated.'
            : actionType === 'dismiss'
            ? 'Alert marked as verified activity.'
            : 'Alert acknowledged and recorded.',
      });
      await loadAlerts();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Action could not be completed.',
      });
    }
  };

  const openDrawerFor = (alert) => {
    setSelectedEvent({
      id: alert.id,
      userName: alert.userName || 'Faculty member',
      department: alert.department || 'Department',
      documentTitle: alert.documentTitle || alert.summary || 'Document event',
      riskScore: alert.riskScore ?? 75,
      riskLevel: (alert.riskScore ?? 75) >= 70 ? 'Needs attention' : 'Unusual',
      timestamp: alert.createdAt || alert.timestamp,
      status: alert.status || 'Pending',
      action: alert.action || alert.summary,
      reasons: alert.reasons,
      shapFactors: alert.shapFactors,
    });
    setDrawerOpen(true);
  };

  return (
    <AppShell role="admin" title="Security Alerts" breadcrumbs={['Security Alerts']}>
      <div className="space-y-6">
        <div className="pb-4 border-b border-[#E5DDD0]">
          <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[#353528]">
            Security alerts
          </h1>
          <p className="text-sm text-[#716F5C] mt-1">
            Review unusual file activity, verify legitimate faculty sessions, or protect accounts.
          </p>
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

        {/* FILTERS */}
        <div className="bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl p-4 flex flex-col md:flex-row md:items-center gap-3">
          <div className="flex-1">
            <InputClearWithDissolve
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClear={() => setSearch('')}
              placeholder="Search alerts by faculty member, document, or department..."
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-[#E5DDD0] bg-[#FFFFFF] text-xs text-[#353528]"
            >
              <option value="ALL">All statuses</option>
              <option value="Pending">Pending review</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Dismissed">Verified safe</option>
            </select>
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-[#E5DDD0] bg-[#FFFFFF] text-xs text-[#353528]"
            >
              <option value="ALL">All levels</option>
              <option value="HIGH">Needs attention</option>
              <option value="MEDIUM">Unusual</option>
              <option value="LOW">Routine</option>
            </select>
          </div>
        </div>

        {/* ALERTS LIST */}
        <div className="space-y-3">
          {loading ? (
            <div className="p-12 text-center bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl text-xs">
              <ShimmerText text="Loading security queue..." />
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl space-y-1">
              <ShieldAlert className="w-6 h-6 text-[#68744E] mx-auto mb-2" />
              <div className="text-sm font-medium text-[#353528]">No matching security alerts</div>
              <p className="text-xs text-[#716F5C]">
                {alerts.length === 0
                  ? 'No unusual activity has been flagged across your institution.'
                  : 'Adjust the search or status filters to see other records.'}
              </p>
            </div>
          ) : (
            filtered.map((alert) => {
              const score = alert.riskScore ?? 75;
              const pillLabel = score >= 70 ? 'Needs attention' : score >= 40 ? 'Unusual' : 'Routine';
              return (
                <div
                  key={alert.id}
                  className="bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <RiskPill level={pillLabel} />
                      <span className="text-xs font-medium px-2 py-0.5 rounded bg-[#F9F6EF] border border-[#E5DDD0] text-[#716F5C]">
                        {alert.status || 'Pending'}
                      </span>
                      <span className="font-mono text-[11px] text-[#928A79]">#{alert.id}</span>
                    </div>
                    <div className="text-base font-medium text-[#353528]">
                      {alert.documentTitle || alert.summary || 'Unusual document activity'}
                    </div>
                    <div className="text-xs text-[#716F5C]">
                      {alert.userName || 'Faculty member'} · {alert.department || 'Department'} ·{' '}
                      {alert.createdAt ? new Date(alert.createdAt).toLocaleString() : 'Recent'}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => openDrawerFor(alert)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E5DDD0] bg-[#FFFFFF] hover:bg-[#F9F6EF] text-xs font-medium text-[#353528] cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#68744E]" />
                      <span>Why flagged</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAction(alert.id, 'dismiss')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#E9EBDD] hover:bg-[#DCE0CE] text-[#445B3C] text-xs font-medium cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Mark verified</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAction(alert.id, 'lock')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#C96A4B] hover:bg-[#B45A3D] text-white text-xs font-semibold cursor-pointer"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>Protect account</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <ShapDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        event={selectedEvent}
        onTakeAction={(evt, actionType) => handleAction(evt.id, actionType)}
      />
    </AppShell>
  );
}
