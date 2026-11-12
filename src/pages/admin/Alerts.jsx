/**
 * LAYER 1 — PRESENTATION ADMIN ALL ALERTS PAGE
 * Direction: Quiet Luxury × Academic Authority × Modern Enterprise SaaS
 * Palette: Forest Green (#1F4D3A), Pale Sage (#E8EFE5 / #D5E6D8), Off-White (#F4F7F2 / #FFFFFF)
 */

import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  CheckCircle2,
  Lock,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { Sidebar } from '../../components/Sidebar.jsx';
import { RiskScoreGauge } from '../../components/common/RiskScoreGauge.jsx';
import { RiskPill } from '../../components/common/RiskBadge.jsx';
import { ShapDrawer } from '../../components/common/ShapDrawer.jsx';
import { PlainEnglishGuideModal, PlainEnglishButton } from '../../components/common/PlainEnglishGuide.jsx';
import { apiClient } from '../../shared/api/client.js';

export function AdminAlertsPage() {
  const [alerts, setAlerts] = useState([]);
  const [riskFilter, setRiskFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [feedback, setFeedback] = useState('');

  const loadAlerts = async () => {
    try {
      const res = await apiClient.get('/alerts');
      setAlerts(res.data.alerts || []);
    } catch (err) {
      console.error('Error fetching alerts:', err);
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
        dismiss: `Dismissed Alert #${alertItem.id} as verified faculty activity. Marked as resolved in audit trail.`,
        confirm: `Alert #${alertItem.id} confirmed as suspicious incident and escalated to Registrar.`,
        lock: `Account for ${alertItem.userName || 'user'} locked immediately to protect examination confidentiality.`
      };
      setFeedback(actionLabels[actionType] || `Action completed for Alert #${alertItem.id}.`);
      setTimeout(() => setFeedback(''), 5000);
    } catch (err) {
      console.error('Action error:', err);
    }
  };

  const filteredAlerts = alerts.filter((a) => {
    if (riskFilter !== 'All' && a.riskLevel !== riskFilter) return false;
    if (statusFilter !== 'All' && (a.status || 'Open') !== statusFilter) return false;
    return true;
  });

  return (
    <div className="flex min-h-screen bg-[#F0ECE5] dark:bg-[#111318] text-[#111318] dark:text-[#F0ECE5] transition-colors">
      <Sidebar role="admin" />

      <main className="flex-1 p-6 sm:p-10 max-w-7xl overflow-y-auto t-page-enter">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-8 pb-6 border-b border-[#DDD8CE] dark:border-[#30383A]">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#263B37] dark:text-[#7AA88E] font-bold">
                SECURITY QUEUE
              </span>
            </div>
            <h1 className="font-heading font-bold text-3xl font-bold tracking-tight text-[#111318] dark:text-[#F0ECE5]">
              Security Alerts &amp; Threat Queue
            </h1>
            <p className="text-sm text-[#555D59] dark:text-[#BBB9B0] mt-1 max-w-2xl">
              Unusual campus file activities sorted by suspicion level (0 to 100). Click any incident to audit its SHAP explanation and enforce access restrictions.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <PlainEnglishButton onClick={() => setIsGuideOpen(true)} />
          </div>
        </div>

        {/* Feedback message banner */}
        {feedback && (
          <div className="mb-6 p-4 rounded-xl bg-[#E5F4EB] dark:bg-[#163023] border border-[#237A53]/30 text-xs font-semibold text-[#237A53] dark:text-[#4ADE80] flex items-center gap-2 shadow-xs">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        {/* Friendly Quick-Explainer Bar */}
        <div className="mb-6 p-4 rounded-xl bg-[#FFFFFF] dark:bg-[#1B2026] border border-[#DDD8CE] dark:border-[#30383A] shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-[#555D59] dark:text-[#BBB9B0]">
            <Sparkles className="w-4 h-4 text-[#263B37] dark:text-[#7AA88E] flex-shrink-0" />
            <span>
              <strong className="text-[#111318] dark:text-[#F0ECE5]">Security Threshold:</strong> High-risk events (score &ge; 70) indicate urgent statistical deviations. You can <strong>Dismiss</strong>, <strong>Escalate</strong>, or <strong>Freeze Vaults</strong>.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsGuideOpen(true)}
            className="text-xs font-heading font-bold font-bold text-[#263B37] dark:text-[#7AA88E] hover:underline cursor-pointer"
          >
            Review risk methodology &rarr;
          </button>
        </div>

        {/* Filters Toolbar */}
        <div className="bg-[#FFFFFF] dark:bg-[#1B2026] p-4 rounded-xl border border-[#DDD8CE] dark:border-[#30383A] shadow-xs mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div>
              <select
                value={riskFilter}
                onChange={(e) => setRiskFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#DDD8CE] dark:border-[#30383A] text-xs text-[#111318] dark:text-[#F0ECE5] bg-[#F0ECE5] dark:bg-[#1C2721] focus:outline-none focus:border-[#263B37]"
              >
                <option value="All">All Risk Levels</option>
                <option value="High risk">High risk (Score &ge; 70 — Urgent)</option>
                <option value="Elevated">Elevated (Score 40-69 — Review)</option>
                <option value="Normal">Normal (Score &lt; 40 — Routine)</option>
              </select>
            </div>

            <div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#DDD8CE] dark:border-[#30383A] text-xs text-[#111318] dark:text-[#F0ECE5] bg-[#F0ECE5] dark:bg-[#1C2721] focus:outline-none focus:border-[#263B37]"
              >
                <option value="All">All Statuses</option>
                <option value="Open">Open (Needs review)</option>
                <option value="Investigating">Investigating</option>
                <option value="Resolved">Resolved (Addressed)</option>
              </select>
            </div>
          </div>

          <div className="text-xs text-[#555D59] dark:text-[#BBB9B0]">
            Displaying <span className="font-semibold text-[#111318] dark:text-[#F0ECE5]">{filteredAlerts.length}</span> alert(s)
          </div>
        </div>

        {/* Alerts Table */}
        <div className="bg-[#FFFFFF] dark:bg-[#1B2026] rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F0ECE5] dark:bg-[#1C2721] text-[#555D59] dark:text-[#BBB9B0] font-semibold border-b border-[#DDD8CE] dark:border-[#30383A]">
                <tr>
                  <th className="px-5 py-3.5">Time</th>
                  <th className="px-5 py-3.5">Suspicion Gauge</th>
                  <th className="px-5 py-3.5">Flagged Incident</th>
                  <th className="px-5 py-3.5">Target Document</th>
                  <th className="px-5 py-3.5">User</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Audit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8CE]/50 dark:divide-[#30383A]/60">
                {filteredAlerts.map((alert) => (
                  <tr
                    key={alert.id}
                    onClick={() => {
                      setSelectedAlert(alert);
                      setIsDrawerOpen(true);
                    }}
                    className="hover:bg-[#F0ECE5] dark:hover:bg-[#111318]/50 cursor-pointer transition-colors"
                  >
                    <td className="px-5 py-4 text-[#555D59] dark:text-[#BBB9B0] whitespace-nowrap font-mono text-[11px]">
                      {alert.time}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <RiskScoreGauge score={alert.riskScore} size={32} strokeWidth={3.5} />
                        <span className="font-mono font-bold text-[#111318] dark:text-[#F0ECE5]">
                          {alert.riskScore}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4 font-semibold text-[#111318] dark:text-[#F0ECE5]">
                      {alert.title}
                    </td>
                    <td className="px-5 py-4 text-[#555D59] dark:text-[#BBB9B0]">
                      {alert.targetDocument || alert.subtitle}
                    </td>
                    <td className="px-5 py-4 text-[#111318] dark:text-[#F0ECE5] whitespace-nowrap font-medium">
                      {alert.userName || 'Faculty'}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <RiskPill level={alert.status || 'Open'} />
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <span className="text-xs font-semibold text-[#263B37] dark:text-[#7AA88E] hover:underline">
                        Audit &rarr;
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* SHAP Slide-in Explanation Drawer */}
      <ShapDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        event={selectedAlert}
        onTakeAction={handleEnforceAction}
      />

      {/* Plain English Guide Modal */}
      <PlainEnglishGuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
      />
    </div>
  );
}

export default AdminAlertsPage;
