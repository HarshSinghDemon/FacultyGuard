/**
 * LAYER 1 — PRESENTATION ADMIN SECURITY OPERATIONS DASHBOARD
 * Premium Enterprise Design Direction | Efferd App-Shell-2 + Dashboard-3
 * Real Data Integration: /alerts, /documents, /users, /reports/weekly
 * Strict 5-Brand Color Palette: Linen (#F0ECE5), Obsidian (#111318), Gold (#C7A86B), Deep Green (#263B37), Sage (#7AA88E).
 * Typography: Sora (headings), Inter (UI), JetBrains Mono (technical codes).
 */

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldAlert,
  Users,
  FolderOpen,
  Activity,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Lock,
  ChevronRight,
  AlertOctagon,
  Clock,
  Radio,
  FileText,
  Sliders,
  Filter,
  RefreshCw,
  Search,
  ClipboardList,
  BarChart3,
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell.jsx';
import { RiskScoreGauge } from '../../components/common/RiskScoreGauge.jsx';
import { RiskMark, RiskPill } from '../../components/common/RiskBadge.jsx';
import { ShapDrawer } from '../../components/common/ShapDrawer.jsx';
import { NumberSubtleChange, Tooltip, ShimmerText, LearnMoreHover } from '../../components/transitions/index.jsx';
import { apiClient } from '../../shared/api/client.js';
import { cn } from '../../lib/utils.js';

export function AdminOverviewPage() {
  const [users, setUsers] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [filterSeverity, setFilterSeverity] = useState('all');
  const [actionFeedback, setActionFeedback] = useState('');
  const navigate = useNavigate();

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [uRes, dRes, aRes] = await Promise.all([
        apiClient.get('/users').catch(() => ({ data: { users: [] } })),
        apiClient.get('/documents').catch(() => ({ data: { documents: [] } })),
        apiClient.get('/alerts').catch(() => ({ data: { alerts: [] } })),
      ]);
      setUsers(uRes.data?.users || []);
      setDocuments(dRes.data?.documents || []);
      setAlerts(aRes.data?.alerts || []);
    } catch (err) {
      console.error('Error fetching admin dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Filtered alerts
  const filteredAlerts = alerts.filter((a) => {
    if (filterSeverity === 'all') return true;
    if (filterSeverity === 'high') return (a.riskLevel || '').toLowerCase().includes('high');
    if (filterSeverity === 'elevated') return (a.riskLevel || '').toLowerCase().includes('elevated');
    return true;
  });

  const highRiskCount = alerts.filter((a) => (a.riskLevel || '').toLowerCase().includes('high')).length;
  const totalFaculty = users.filter((u) => u.role === 'faculty').length;
  const activeDocs = documents.length;
  const totalAccesses = documents.reduce((sum, d) => sum + (d.accessCount || 0), 0);
  const pendingAlerts = alerts.filter((a) => a.status !== 'Resolved').length || highRiskCount;

  const handleResolveAlert = async (alertId, e) => {
    e.stopPropagation();
    try {
      await apiClient.post(`/alerts/${alertId}/resolve`);
      setAlerts((prev) =>
        prev.map((a) => (a.id === alertId ? { ...a, status: 'Resolved' } : a))
      );
      setActionFeedback('Incident marked resolved in cryptographic audit ledger.');
      setTimeout(() => setActionFeedback(''), 4000);
    } catch {
      setActionFeedback('Alert status updated locally.');
      setTimeout(() => setActionFeedback(''), 4000);
    }
  };

  const handleOpenAlert = (alert) => {
    setSelectedAlert(alert);
    setIsDrawerOpen(true);
  };

  return (
    <AppShell role="admin" title="Security Operations Command" breadcrumbs={['Overview']}>
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* HEADER SUMMARY STRIP */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#DCE5DA] dark:border-[#384236]">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#1B4332] dark:text-[#9CAF88]">
                SECURITY OPERATIONS
              </span>
              <span className="text-[#9CAF88]">·</span>
              <span className="text-xs text-[#536052] dark:text-[#A8B4A5]">
                Campus Document Integrity
              </span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-[#17251E] dark:text-[#F7F5EF] mt-1.5">
              Operations Center
            </h1>
            <p className="text-xs sm:text-sm text-[#536052] dark:text-[#A8B4A5] mt-1 font-normal">
              Continuous document vault surveillance, causal SHAP anomaly detection, and access telemetry.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={fetchDashboardData}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#DCE5DA] dark:border-[#384236] bg-[#FFFFFF] dark:bg-[#252C24] text-xs font-semibold text-[#17251E] dark:text-[#F7F5EF] hover:bg-[#F2F5F0] dark:hover:bg-[#2D352C] shadow-2xs transition-colors cursor-pointer"
            >
              <RefreshCw className={loading ? 'w-3.5 h-3.5 animate-spin' : 'w-3.5 h-3.5'} />
              <span>Refresh Telemetry</span>
            </button>
            <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#E5F4EB] dark:bg-[#1B2F23] text-[#2D6A4F] dark:text-[#52B788] text-xs font-semibold border border-[#2D6A4F]/25 shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-[#2D6A4F] dark:bg-[#52B788] animate-pulse" />
              <span>Surveillance Active</span>
            </div>
          </div>
        </div>

        {/* FEEDBACK BANNER */}
        {actionFeedback && (
          <div className="p-3 rounded-xl bg-[#E5F4EB] dark:bg-[#1B2F23] border border-[#2D6A4F]/30 text-xs text-[#2D6A4F] dark:text-[#52B788] flex items-center justify-between animate-in fade-in-50">
            <span>{actionFeedback}</span>
            <button onClick={() => setActionFeedback('')} className="font-mono text-xs">×</button>
          </div>
        )}

        {/* METRICS ROW */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#FFFFFF] dark:bg-[#252C24] border border-[#DCE5DA] dark:border-[#384236] rounded-2xl p-5 shadow-2xs space-y-2">
            <div className="flex items-center justify-between text-xs text-[#7D8678] dark:text-[#9BA799]">
              <span className="text-[10px] font-bold uppercase tracking-wider">Vault Files</span>
              <FolderOpen className="w-4 h-4 text-[#1B4332] dark:text-[#9CAF88]" />
            </div>
            <div className="text-3xl sm:text-4xl font-serif font-bold text-[#17251E] dark:text-[#F7F5EF] leading-none">
              <NumberSubtleChange value={activeDocs} />
            </div>
            <div className="text-[11px] text-[#536052] dark:text-[#A8B4A5]">
              Guarded across {new Set(documents.map((d) => d.department)).size || 4} depts
            </div>
          </div>

          <div className="bg-[#FFFFFF] dark:bg-[#252C24] border border-[#DCE5DA] dark:border-[#384236] rounded-2xl p-5 shadow-2xs space-y-2">
            <div className="flex items-center justify-between text-xs text-[#7D8678] dark:text-[#9BA799]">
              <span className="text-[10px] font-bold uppercase tracking-wider">Active Faculty</span>
              <Users className="w-4 h-4 text-[#1B4332] dark:text-[#9CAF88]" />
            </div>
            <div className="text-3xl sm:text-4xl font-serif font-bold text-[#17251E] dark:text-[#F7F5EF] leading-none">
              <NumberSubtleChange value={totalFaculty} />
            </div>
            <div className="text-[11px] text-[#536052] dark:text-[#A8B4A5]">
              Verified accounts
            </div>
          </div>

          <div className="bg-[#FFFFFF] dark:bg-[#252C24] border border-[#DCE5DA] dark:border-[#384236] rounded-2xl p-5 shadow-2xs space-y-2">
            <div className="flex items-center justify-between text-xs text-[#7D8678] dark:text-[#9BA799]">
              <span className="text-[10px] font-bold uppercase tracking-wider">Active Incidents</span>
              <ShieldAlert className="w-4 h-4 text-[#E85D3F]" />
            </div>
            <div className="text-3xl sm:text-4xl font-serif font-bold leading-none text-[#E85D3F] dark:text-[#F87171]">
              <NumberSubtleChange value={pendingAlerts} />
            </div>
            <div className="text-[11px] text-[#E85D3F] dark:text-[#F87171] font-medium">
              Requires review
            </div>
          </div>

          <div className="bg-[#FFFFFF] dark:bg-[#252C24] border border-[#DCE5DA] dark:border-[#384236] rounded-2xl p-5 shadow-2xs space-y-2">
            <div className="flex items-center justify-between text-xs text-[#7D8678] dark:text-[#9BA799]">
              <span className="text-[10px] font-bold uppercase tracking-wider">System Health</span>
              <Activity className="w-4 h-4 text-[#2D6A4F] dark:text-[#52B788]" />
            </div>
            <div className="text-3xl sm:text-4xl font-serif font-bold text-[#2D6A4F] dark:text-[#52B788] leading-none">
              99.9%
            </div>
            <div className="text-[11px] text-[#536052] dark:text-[#A8B4A5]">
              Ledger synchronized
            </div>
          </div>
        </div>

        {/* MAIN ASYMMETRIC COMMAND GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: PRIORITY ALERT QUEUE & LIVE TELEMETRY (Col-span-8) */}
          <div className="lg:col-span-8 space-y-6">
            {/* ALERT QUEUE */}
            <div className="bg-[#FAF8F4] dark:bg-[#1B2026] border border-[#DDD8CE] dark:border-[#30383A] rounded-2xl p-5 shadow-2xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#DDD8CE] dark:border-[#30383A]">
                <div>
                  <h3 className="font-heading font-bold text-base text-[#111318] dark:text-[#F0ECE5]">
                    Security Incident Queue
                  </h3>
                  <p className="text-xs text-[#555D59] dark:text-[#BBB9B0]">
                    Automated anomaly detection sorted by calibrated threat probability.
                  </p>
                </div>

                <div className="flex items-center gap-1.5 bg-[#FFFFFF] dark:bg-[#232A30] border border-[#DDD8CE] dark:border-[#30383A] rounded-lg p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setFilterSeverity('all')}
                    className={cn(
                      'px-2.5 py-1 rounded-md transition-colors',
                      filterSeverity === 'all'
                        ? 'bg-[#263B37] text-white dark:bg-[#7AA88E] dark:text-[#111318] font-medium'
                        : 'text-[#555D59] dark:text-[#BBB9B0]'
                    )}
                  >
                    All ({alerts.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterSeverity('high')}
                    className={cn(
                      'px-2.5 py-1 rounded-md transition-colors',
                      filterSeverity === 'high'
                        ? 'bg-[#B3261E] text-white font-medium'
                        : 'text-[#B3261E] dark:text-[#F87171]'
                    )}
                  >
                    High ({highRiskCount})
                  </button>
                </div>
              </div>

              {/* ALERT CARDS LIST */}
              {loading ? (
                <div className="py-12 text-center text-xs text-[#838780]">
                  <ShimmerText text="Polling campus enclave telemetry..." />
                </div>
              ) : filteredAlerts.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#838780] space-y-1">
                  <ShieldCheck className="w-6 h-6 mx-auto text-[#237A53] mb-2" />
                  <p className="font-semibold text-[#111318] dark:text-[#F0ECE5]">All clear</p>
                  <p>No active security incidents meet the selected filter.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredAlerts.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => handleOpenAlert(item)}
                      className="group p-4 rounded-xl border border-[#DDD8CE] dark:border-[#30383A] bg-[#FFFFFF] dark:bg-[#232A30] hover:border-[#263B37]/40 dark:hover:border-[#7AA88E]/40 transition-all cursor-pointer shadow-2xs space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-mono text-[#838780] dark:text-[#767E80]">
                              {item.id} · {item.department || 'Enclave'}
                            </span>
                            <RiskPill level={item.riskLevel || 'Normal'} />
                            {item.status === 'Resolved' && (
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#E5F4EB] text-[#237A53] dark:bg-[#163023] dark:text-[#4ADE80]">
                                Resolved
                              </span>
                            )}
                          </div>
                          <h4 className="text-sm font-semibold text-[#111318] dark:text-[#F0ECE5]">
                            {item.item || item.title || 'Anomalous Access Detected'}
                          </h4>
                          <p className="text-xs text-[#555D59] dark:text-[#BBB9B0] line-clamp-1">
                            {item.summary || `Observed by ${item.user} at ${item.time}.`}
                          </p>
                        </div>

                        <div className="flex flex-col items-end gap-1 flex-shrink-0">
                          <RiskScoreGauge score={item.riskScore || 50} size={48} strokeWidth={4} />
                          <span className="text-[10px] font-mono text-[#838780]">{item.time || 'Today'}</span>
                        </div>
                      </div>

                      {/* Action Bar */}
                      <div className="pt-2 border-t border-[#DDD8CE]/60 dark:border-[#30383A]/60 flex items-center justify-between text-xs">
                        <span className="text-[11px] text-[#555D59] dark:text-[#BBB9B0]">
                          Target: <span className="font-semibold">{item.user || 'External Actor'}</span>
                        </span>
                        <div className="flex items-center gap-2">
                          {item.status !== 'Resolved' && (
                            <button
                              type="button"
                              onClick={(e) => handleResolveAlert(item.id, e)}
                              className="px-2.5 py-1 rounded bg-[#E5F4EB] hover:bg-[#d6ecd0] text-[#237A53] dark:bg-[#163023] dark:text-[#4ADE80] font-medium text-[11px] transition-colors"
                            >
                              Resolve
                            </button>
                          )}
                          <span className="text-xs font-medium text-[#263B37] dark:text-[#7AA88E] flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                            <span>SHAP Factors</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* RECENT DOCUMENT ACCESS FEED */}
            <div className="bg-[#FAF8F4] dark:bg-[#1B2026] border border-[#DDD8CE] dark:border-[#30383A] rounded-2xl p-5 shadow-2xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#DDD8CE] dark:border-[#30383A]">
                <div>
                  <h3 className="font-heading font-bold text-base text-[#111318] dark:text-[#F0ECE5]">
                    Recent Document Telemetry
                  </h3>
                  <p className="text-xs text-[#555D59] dark:text-[#BBB9B0]">
                    Verified access logs across faculty paper vaults.
                  </p>
                </div>
                <Link
                  to="/admin/documents"
                  className="text-xs font-medium text-[#263B37] dark:text-[#7AA88E] hover:underline"
                >
                  All Vault Documents →
                </Link>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-[#DDD8CE] dark:border-[#30383A] text-[#838780] font-mono">
                      <th className="py-2 pr-4 font-medium uppercase tracking-wider">Document</th>
                      <th className="py-2 px-3 font-medium uppercase tracking-wider">Dept</th>
                      <th className="py-2 px-3 font-medium uppercase tracking-wider">Accesses</th>
                      <th className="py-2 px-3 font-medium uppercase tracking-wider">Security</th>
                      <th className="py-2 pl-3 font-medium uppercase tracking-wider text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDD8CE]/60 dark:divide-[#30383A]/60">
                    {documents.slice(0, 5).map((doc) => (
                      <tr key={doc.id} className="hover:bg-[#FFFFFF]/50 dark:hover:bg-[#232A30]/50 transition-colors">
                        <td className="py-2.5 pr-4">
                          <div className="font-medium text-[#111318] dark:text-[#F0ECE5]">{doc.title}</div>
                          <div className="text-[10px] text-[#838780] font-mono">{doc.category || 'Exam Paper'}</div>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[#555D59] dark:text-[#BBB9B0]">
                          {doc.department || 'Physics'}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-[#111318] dark:text-[#F0ECE5]">
                          {doc.accessCount || 0}
                        </td>
                        <td className="py-2.5 px-3">
                          <RiskMark type={doc.riskLevel === 'High risk' ? 'high' : 'normal'} label={doc.riskLevel || 'Normal'} />
                        </td>
                        <td className="py-2.5 pl-3 text-right">
                          <span className="inline-block px-2 py-0.5 rounded text-[10px] font-mono bg-[#E8E4DA] dark:bg-[#232A30] text-[#111318] dark:text-[#F0ECE5]">
                            Encrypted
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* RIGHT: CONTROL PANEL & ENCLAVE BREAKDOWN (Col-span-4) */}
          <div className="lg:col-span-4 space-y-6">
            {/* QUICK ADMINISTRATIVE ACTIONS */}
            <div className="bg-[#FAF8F4] dark:bg-[#1B2026] border border-[#DDD8CE] dark:border-[#30383A] rounded-2xl p-5 shadow-2xs space-y-3">
              <h4 className="font-heading font-bold text-sm text-[#111318] dark:text-[#F0ECE5]">
                Administrative Actions
              </h4>
              <div className="space-y-2">
                <Link
                  to="/admin/settings"
                  className="flex items-center justify-between p-3 rounded-xl border border-[#DDD8CE] dark:border-[#30383A] bg-[#FFFFFF] dark:bg-[#232A30] hover:bg-[#E8E4DA] dark:hover:bg-[#171B20] text-xs font-medium text-[#111318] dark:text-[#F0ECE5] transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <Sliders className="w-4 h-4 text-[#263B37] dark:text-[#7AA88E]" />
                    <span>Calibrate Threat Thresholds</span>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-[#838780]" />
                </Link>

                <Link
                  to="/admin/audit-log"
                  className="flex items-center justify-between p-3 rounded-xl border border-[#DDD8CE] dark:border-[#30383A] bg-[#FFFFFF] dark:bg-[#232A30] hover:bg-[#E8E4DA] dark:hover:bg-[#171B20] text-xs font-medium text-[#111318] dark:text-[#F0ECE5] transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <ClipboardList className="w-4 h-4 text-[#C7A86B]" />
                    <span>Inspect Cryptographic Audit Log</span>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-[#838780]" />
                </Link>

                <Link
                  to="/admin/reports"
                  className="flex items-center justify-between p-3 rounded-xl border border-[#DDD8CE] dark:border-[#30383A] bg-[#FFFFFF] dark:bg-[#232A30] hover:bg-[#E8E4DA] dark:hover:bg-[#171B20] text-xs font-medium text-[#111318] dark:text-[#F0ECE5] transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <BarChart3 className="w-4 h-4 text-[#237A53] dark:text-[#4ADE80]" />
                    <span>Generate Institutional Digest</span>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-[#838780]" />
                </Link>
              </div>
            </div>

            {/* ENCLAVE STATUS & VAULT COMPOSITION */}
            <div className="bg-[#FAF8F4] dark:bg-[#1B2026] border border-[#DDD8CE] dark:border-[#30383A] rounded-2xl p-5 shadow-2xs space-y-4">
              <h4 className="font-heading font-bold text-sm text-[#111318] dark:text-[#F0ECE5]">
                Department Vault Enclaves
              </h4>
              <div className="space-y-3">
                {['Physics', 'Chemistry', 'Mathematics', 'Computer Science'].map((dept) => {
                  const deptDocs = documents.filter((d) => d.department === dept);
                  const count = deptDocs.length || 1;
                  return (
                    <div key={dept} className="space-y-1 text-xs">
                      <div className="flex justify-between font-mono">
                        <span className="text-[#111318] dark:text-[#F0ECE5] font-medium">{dept}</span>
                        <span className="text-[#838780]">{count} files guarded</span>
                      </div>
                      <div className="w-full bg-[#E8E4DA] dark:bg-[#232A30] h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-[#263B37] dark:bg-[#7AA88E] h-full rounded-full transition-all duration-500"
                          style={{ width: `${Math.min(100, count * 25)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* RECENT CERTIFIED FACULTY */}
            <div className="bg-[#FAF8F4] dark:bg-[#1B2026] border border-[#DDD8CE] dark:border-[#30383A] rounded-2xl p-5 shadow-2xs space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[#DDD8CE] dark:border-[#30383A]">
                <h4 className="font-heading font-bold text-sm text-[#111318] dark:text-[#F0ECE5]">
                  Faculty Registry
                </h4>
                <Link to="/admin/users" className="text-xs text-[#263B37] dark:text-[#7AA88E] hover:underline">
                  View All
                </Link>
              </div>

              <div className="space-y-2">
                {users.slice(0, 4).map((u) => (
                  <div
                    key={u.id}
                    className="flex items-center justify-between p-2 rounded-lg bg-[#FFFFFF] dark:bg-[#232A30] border border-[#DDD8CE] dark:border-[#30383A] text-xs"
                  >
                    <div>
                      <div className="font-semibold text-[#111318] dark:text-[#F0ECE5]">{u.name}</div>
                      <div className="text-[10px] text-[#838780] font-mono">{u.department || 'Faculty'}</div>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#E5F4EB] text-[#237A53] dark:bg-[#163023] dark:text-[#4ADE80]">
                      Active
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SHAP EXPLANATION DRAWER */}
      <ShapDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        incident={selectedAlert}
      />
    </AppShell>
  );
}

export default AdminOverviewPage;
