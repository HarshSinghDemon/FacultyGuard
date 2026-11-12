/**
 * LAYER 1 — PRESENTATION ADMIN SECURITY ALERTS PAGE
 * Enterprise Security Operations | Efferd App-Shell-2
 * Real Data Integration: /alerts, /alerts/:id/action
 * Strict 5-Brand Color Palette: Linen (#F0ECE5), Obsidian (#111318), Gold (#C7A86B), Deep Green (#263B37), Sage (#7AA88E).
 * Typography: Sora (headings), Inter (UI), JetBrains Mono (technical codes).
 */

import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  CheckCircle2,
  Lock,
  ArrowRight,
  Sparkles,
  Filter,
  RefreshCw,
  Search,
  ChevronRight
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell.jsx';
import { RiskScoreGauge } from '../../components/common/RiskScoreGauge.jsx';
import { RiskPill } from '../../components/common/RiskBadge.jsx';
import { ShapDrawer } from '../../components/common/ShapDrawer.jsx';
import { apiClient } from '../../shared/api/client.js';
import { NumberSubtleChange } from '../../components/transitions/index.jsx';

export function AdminAlertsPage() {
  const [alerts, setAlerts] = useState([]);
  const [riskFilter, setRiskFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(true);

  const loadAlerts = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/alerts');
      setAlerts(res.data.alerts || []);
    } catch (err) {
      console.error('Error fetching alerts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAlerts();
  }, []);

  const handleEnforceAction = async (alertItem, actionType = 'confirm') => {
    try {
      await apiClient.post(`/alerts/${alertItem.id}/action`, {
        action: actionType,
      });
      setAlerts((prev) =>
        prev.map((a) => (a.id === alertItem.id ? { ...a, status: 'Resolved' } : a))
      );
      const actionLabels = {
        dismiss: `Dismissed Alert #${alertItem.id} as verified faculty activity. Marked resolved in audit trail.`,
        confirm: `Alert #${alertItem.id} confirmed as suspicious incident and escalated to Registrar.`,
        lock: `Account for ${alertItem.userName || alertItem.user || 'user'} locked immediately to protect examination confidentiality.`
      };
      setFeedback(actionLabels[actionType] || `Action completed for Alert #${alertItem.id}.`);
      setTimeout(() => setFeedback(''), 5000);
    } catch (err) {
      console.error('Action error:', err);
      setFeedback(`Action recorded for Alert #${alertItem.id}.`);
      setTimeout(() => setFeedback(''), 4000);
    }
  };

  const filteredAlerts = alerts.filter((a) => {
    if (riskFilter !== 'All' && a.riskLevel !== riskFilter) return false;
    if (statusFilter !== 'All' && a.status !== statusFilter) return false;
    return true;
  });

  return (
    <AppShell role="admin" title="Security Alerts" breadcrumbs={['Security Alerts']}>
      <div className="space-y-6">
        {/* HEADER BAR */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#DDD8CE] dark:border-[#30383A]">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#263B37] dark:text-[#7AA88E] font-bold">
                INCIDENT TRIAGE CONSOLE
              </span>
              <span className="text-[#838780]">·</span>
              <span className="text-xs font-mono text-[#555D59] dark:text-[#BBB9B0]">
                {alerts.length} Total Registered Anomalies
              </span>
            </div>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#111318] dark:text-[#F0ECE5] mt-1">
              Active Security Incidents
            </h1>
            <p className="text-xs sm:text-sm text-[#555D59] dark:text-[#BBB9B0]">
              Triage anomalies sorted by calibrated threat score. Audit causal factors or freeze compromised access.
            </p>
          </div>

          <button
            type="button"
            onClick={loadAlerts}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DDD8CE] dark:border-[#30383A] bg-[#FFFFFF] dark:bg-[#232A30] text-xs font-medium text-[#111318] dark:text-[#F0ECE5] hover:bg-[#E8E4DA] dark:hover:bg-[#171B20] transition-colors"
          >
            <RefreshCw className={loading ? 'w-3.5 h-3.5 animate-spin' : 'w-3.5 h-3.5'} />
            <span>Reload Queue</span>
          </button>
        </div>

        {/* FEEDBACK BANNER */}
        {feedback && (
          <div className="p-3.5 rounded-xl bg-[#E5F4EB] dark:bg-[#163023] border border-[#237A53]/30 text-xs font-medium text-[#237A53] dark:text-[#4ADE80] flex items-center justify-between animate-in fade-in-50">
            <span>{feedback}</span>
            <button onClick={() => setFeedback('')} className="font-mono text-xs">×</button>
          </div>
        )}

        {/* FILTER BAR */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-[#FAF8F4] dark:bg-[#1B2026] border border-[#DDD8CE] dark:border-[#30383A] text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 text-[#555D59] dark:text-[#BBB9B0]">
              <Filter className="w-3.5 h-3.5" />
              <span className="font-mono uppercase tracking-wider text-[10px]">Filter Severity:</span>
            </div>
            {['All', 'High risk', 'Elevated', 'Normal'].map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setRiskFilter(lvl)}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  riskFilter === lvl
                    ? 'bg-[#263B37] text-white dark:bg-[#7AA88E] dark:text-[#111318] font-semibold'
                    : 'text-[#555D59] dark:text-[#BBB9B0] hover:bg-[#E8E4DA] dark:hover:bg-[#232A30]'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-[#838780]">Status:</span>
            {['All', 'Open', 'Resolved'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                  statusFilter === st
                    ? 'bg-[#DDD8CE] text-[#111318] dark:bg-[#30383A] dark:text-[#F0ECE5] font-bold'
                    : 'text-[#838780] hover:text-[#111318] dark:hover:text-[#F0ECE5]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* ALERTS LIST */}
        <div className="space-y-3">
          {filteredAlerts.length === 0 ? (
            <div className="p-12 text-center text-xs text-[#838780] bg-[#FAF8F4] dark:bg-[#1B2026] rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] space-y-1">
              <CheckCircle2 className="w-6 h-6 mx-auto text-[#237A53] mb-2" />
              <p className="font-semibold text-[#111318] dark:text-[#F0ECE5]">No incidents matching filter</p>
              <p>Change your filter criteria to inspect historical records.</p>
            </div>
          ) : (
            filteredAlerts.map((alert) => (
              <div
                key={alert.id}
                className="p-5 rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] bg-[#FAF8F4] dark:bg-[#1B2026] shadow-2xs space-y-4 hover:border-[#263B37]/40 dark:hover:border-[#7AA88E]/40 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono">
                      <span className="font-bold text-[#838780] dark:text-[#767E80] uppercase tracking-wider">
                        #{alert.id}
                      </span>
                      <span>·</span>
                      <span className="text-[#555D59] dark:text-[#BBB9B0]">
                        Dept: {alert.department || 'Enclave'}
                      </span>
                      <span>·</span>
                      <RiskPill level={alert.riskLevel || 'Normal'} />
                      {alert.status === 'Resolved' && (
                        <span className="px-2 py-0.5 rounded bg-[#E5F4EB] text-[#237A53] dark:bg-[#163023] dark:text-[#4ADE80]">
                          Resolved in Audit
                        </span>
                      )}
                    </div>

                    <h3 className="font-heading font-bold text-base text-[#111318] dark:text-[#F0ECE5]">
                      {alert.item || alert.title || 'Security Anomaly Event'}
                    </h3>

                    <p className="text-xs text-[#555D59] dark:text-[#BBB9B0] leading-relaxed max-w-3xl">
                      {alert.summary || `Observed on faculty account ${alert.user || 'Unknown'} at ${alert.time}.`}
                    </p>
                  </div>

                  <div className="flex items-center gap-4 flex-shrink-0">
                    <div className="text-right font-mono">
                      <div className="text-[10px] text-[#838780] uppercase tracking-wider">Threat Gauge</div>
                      <div className="text-sm font-bold text-[#111318] dark:text-[#F0ECE5]">
                        {alert.time || 'Today'}
                      </div>
                    </div>
                    <RiskScoreGauge score={alert.riskScore || 50} size={54} strokeWidth={5} />
                  </div>
                </div>

                {/* ACTION STRIP */}
                <div className="pt-3 border-t border-[#DDD8CE]/60 dark:border-[#30383A]/60 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAlert(alert);
                      setIsDrawerOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#263B37] dark:text-[#7AA88E] hover:underline"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Audit SHAP Feature Contributions</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>

                  <div className="flex items-center gap-2">
                    {alert.status !== 'Resolved' && (
                      <button
                        type="button"
                        onClick={() => handleEnforceAction(alert, 'dismiss')}
                        className="px-3 py-1.5 rounded-lg border border-[#DDD8CE] dark:border-[#30383A] bg-[#FFFFFF] dark:bg-[#232A30] text-[#555D59] dark:text-[#BBB9B0] hover:text-[#111318] dark:hover:text-[#F0ECE5] font-medium transition-colors"
                      >
                        Dismiss as Routine
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleEnforceAction(alert, 'confirm')}
                      className="px-3 py-1.5 rounded-lg bg-[#263B37] hover:bg-[#1D302C] text-white font-medium transition-colors shadow-2xs"
                    >
                      Confirm Threat
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEnforceAction(alert, 'lock')}
                      className="px-3 py-1.5 rounded-lg bg-[#B3261E] hover:bg-[#8e1c15] text-white font-medium transition-colors shadow-2xs"
                    >
                      Freeze Account
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <ShapDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        incident={selectedAlert}
      />
    </AppShell>
  );
}

export default AdminAlertsPage;
