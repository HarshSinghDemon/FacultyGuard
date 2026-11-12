/**
 * LAYER 1 — PRESENTATION FACULTY OVERVIEW DASHBOARD
 * Institutional Intelligence Aesthetic — Quiet Luxury × Academic Authority × Modern Enterprise SaaS
 * Layout: Pale sage sidebar (role="faculty") + main content area with Forest & Sage palette.
 */

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Activity,
  ShieldAlert,
  Bell,
  ArrowUpRight,
  ChevronRight,
  ArrowRight,
  Compass
} from 'lucide-react';
import { Sidebar } from '../../components/Sidebar.jsx';
import { RiskScoreGauge } from '../../components/common/RiskScoreGauge.jsx';
import { RiskPill, RiskMark } from '../../components/common/RiskBadge.jsx';
import { ShapDrawer } from '../../components/common/ShapDrawer.jsx';
import { PlainEnglishGuideModal, PlainEnglishButton } from '../../components/common/PlainEnglishGuide.jsx';
import { useAuthStore } from '../../shared/store/authStore.js';
import { apiClient } from '../../shared/api/client.js';

export function FacultyOverviewPage() {
  const { user } = useAuthStore();
  const [documents, setDocuments] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [docsRes, alertsRes] = await Promise.all([
          apiClient.get('/documents'),
          apiClient.get('/alerts')
        ]);
        setDocuments(docsRes.data.documents || []);
        setAlerts(alertsRes.data.alerts || []);
      } catch (err) {
        console.error('Error loading faculty overview:', err);
      }
    };
    fetchData();
  }, []);

  const facultyDocsCount = documents.length || 6;
  const accessesTodayCount = 14;
  const highRiskCount = alerts.filter(a => a.riskLevel === 'High risk').length;
  const pendingNoticesCount = 1;

  const recentAccesses = [
    { time: '10:31 am', document: 'Physics Sem 3 paper.pdf', action: 'Uploaded', riskScore: 6, riskLevel: 'Normal', user: 'Dr. Ananya Roy', ip: '192.168.1.45' },
    { time: '10:14 am', document: 'Thin film study draft.pdf', action: 'Opened', riskScore: 12, riskLevel: 'Normal', user: 'Dr. Meera Nair', ip: '192.168.1.88' },
    { time: '9:50 am', document: 'Sem 2 question bank.xlsx', action: 'Downloaded', riskScore: 18, riskLevel: 'Normal', user: 'Dr. Imran Sheikh', ip: '192.168.1.32' },
    { time: 'Yesterday', document: 'Physics Sem 3 answer key.pdf', action: 'Opened', riskScore: 8, riskLevel: 'Normal', user: 'Dr. Ananya Roy', ip: '192.168.1.45' },
    { time: 'Yesterday', document: 'Grant proposal 2026.docx', action: 'Opened', riskScore: 15, riskLevel: 'Normal', user: 'Prof. Rahul Sen', ip: '192.168.1.102' }
  ];

  const handleRowClick = (item) => {
    setSelectedEvent(item);
    setIsDrawerOpen(true);
  };

  return (
    <div className="flex min-h-screen bg-[#F0ECE5] dark:bg-[#111318] text-[#111318] dark:text-[#F0ECE5] transition-colors">
      <Sidebar role="faculty" />

      <main className="flex-1 p-6 sm:p-10 max-w-6xl overflow-y-auto t-page-enter">
        {/* Header Greeting */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-8">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8E4DA] dark:bg-[#1B2026] text-[#111318] dark:text-[#F0ECE5] text-[10px] font-bold uppercase tracking-wider mb-1 border border-[#DDD8CE] dark:border-[#30383A]">
              <Compass className="w-3.5 h-3.5 text-[#263B37] dark:text-[#7AA88E]" />
              <span>Academic Workspace</span>
            </div>
            <h1 className="font-heading font-bold text-3xl sm:text-4xl font-bold tracking-tight text-[#111318] dark:text-[#F0ECE5]">
              Good morning, {user?.name ? user.name.split(' ')[0] : 'Professor'}
            </h1>
            <p className="text-sm text-[#555D59] dark:text-[#BBB9B0]">
              You have <span className="font-semibold text-[#111318] dark:text-[#F0ECE5]">{facultyDocsCount} protected documents</span>. {accessesTodayCount} access events were recorded today across your department.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <PlainEnglishButton onClick={() => setIsGuideOpen(true)} />
          </div>
        </div>

        {/* 4 Summary Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-[#FFFFFF] dark:bg-[#1B2026] p-5 rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] shadow-xs space-y-2 t-lift">
            <div className="flex items-center justify-between text-[#555D59] dark:text-[#BBB9B0]">
              <span className="text-[10px] font-bold uppercase tracking-wider">Your documents</span>
              <div className="p-1.5 rounded-lg bg-[#E8E4DA] dark:bg-[#232A30] text-[#263B37] dark:text-[#7AA88E]">
                <FileText className="w-4 h-4" />
              </div>
            </div>
            <div className="font-heading font-bold text-3xl font-bold text-[#111318] dark:text-[#F0ECE5]">
              {facultyDocsCount}
            </div>
            <div className="text-[0.75rem] text-[#555D59] dark:text-[#BBB9B0]">
              Safely encrypted in private vault
            </div>
          </div>

          <div className="bg-[#FFFFFF] dark:bg-[#1B2026] p-5 rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] shadow-xs space-y-2 t-lift">
            <div className="flex items-center justify-between text-[#555D59] dark:text-[#BBB9B0]">
              <span className="text-[10px] font-bold uppercase tracking-wider">Accesses today</span>
              <div className="p-1.5 rounded-lg bg-[#E8E4DA] dark:bg-[#232A30] text-[#263B37] dark:text-[#7AA88E]">
                <Activity className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-heading font-bold text-3xl font-bold text-[#111318] dark:text-[#F0ECE5]">
                {accessesTodayCount}
              </span>
              <span className="text-xs font-semibold text-[#237A53] dark:text-[#4ADE80] flex items-center">
                +12% <ArrowUpRight className="w-3 h-3" />
              </span>
            </div>
            <div className="text-[0.75rem] text-[#555D59] dark:text-[#BBB9B0]">
              Colleagues viewing your files
            </div>
          </div>

          <div className="bg-[#FFFFFF] dark:bg-[#1B2026] p-5 rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] shadow-xs space-y-2 t-lift">
            <div className="flex items-center justify-between text-[#555D59] dark:text-[#BBB9B0]">
              <span className="text-[10px] font-bold uppercase tracking-wider">High-risk events</span>
              <div className={`p-1.5 rounded-lg ${highRiskCount > 0 ? 'bg-[#FCE9E7] text-[#B3261E] dark:bg-[#3A1A18] dark:text-[#F87171]' : 'bg-[#E8E4DA] text-[#555D59] dark:bg-[#232A30] dark:text-[#BBB9B0]'}`}>
                <ShieldAlert className="w-4 h-4" />
              </div>
            </div>
            <div className={`font-heading font-bold text-3xl font-bold ${
              highRiskCount > 0 ? 'text-[#B3261E] dark:text-[#F87171]' : 'text-[#111318] dark:text-[#F0ECE5]'
            }`}>
              {highRiskCount}
            </div>
            <div className="text-[0.75rem] text-[#555D59] dark:text-[#BBB9B0]">
              Anomalous access (Score ≥ 70)
            </div>
          </div>

          <div className="bg-[#FFFFFF] dark:bg-[#1B2026] p-5 rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] shadow-xs space-y-2 t-lift">
            <div className="flex items-center justify-between text-[#555D59] dark:text-[#BBB9B0]">
              <span className="text-[10px] font-bold uppercase tracking-wider">Notices pending</span>
              <div className="p-1.5 rounded-lg bg-[#E8E4DA] dark:bg-[#232A30] text-[#263B37] dark:text-[#7AA88E]">
                <Bell className="w-4 h-4" />
              </div>
            </div>
            <div className="font-heading font-bold text-3xl font-bold text-[#111318] dark:text-[#F0ECE5]">
              {pendingNoticesCount}
            </div>
            <Link to="/faculty/notices" className="text-[0.75rem] text-[#263B37] dark:text-[#7AA88E] font-semibold hover:underline inline-flex items-center gap-1">
              Confirm or report <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        {/* Recent Activity Table */}
        <section className="bg-[#FFFFFF] dark:bg-[#1B2026] rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] shadow-xs overflow-hidden mb-8">
          <div className="p-5 border-b border-[#DDD8CE] dark:border-[#30383A] flex items-center justify-between">
            <div>
              <h2 className="font-heading font-bold text-lg font-bold text-[#111318] dark:text-[#F0ECE5]">
                Recent document activity
              </h2>
              <p className="text-xs text-[#555D59] dark:text-[#BBB9B0]">Last 5 accesses across your protected vault files.</p>
            </div>
            <Link
              to="/faculty/access-history"
              className="text-xs font-semibold text-[#263B37] dark:text-[#7AA88E] hover:underline"
            >
              View full audit history →
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F0ECE5] dark:bg-[#1C2721] text-[#555D59] dark:text-[#BBB9B0] font-semibold border-b border-[#DDD8CE] dark:border-[#30383A] uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-5 py-3">Time</th>
                  <th className="px-5 py-3">Document</th>
                  <th className="px-5 py-3">Academic Personnel</th>
                  <th className="px-5 py-3">Action</th>
                  <th className="px-5 py-3 text-right">Risk Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8CE]/50 dark:divide-[#30383A]/60">
                {recentAccesses.map((item, idx) => (
                  <tr
                    key={idx}
                    onClick={() => handleRowClick(item)}
                    className="hover:bg-[#F0ECE5] dark:hover:bg-[#111318]/50 cursor-pointer transition-colors"
                  >
                    <td className="px-5 py-3.5 text-[#555D59] dark:text-[#BBB9B0] font-mono whitespace-nowrap">{item.time}</td>
                    <td className="px-5 py-3.5 font-semibold text-[#111318] dark:text-[#F0ECE5] whitespace-nowrap">{item.document}</td>
                    <td className="px-5 py-3.5 text-[#555D59] dark:text-[#BBB9B0] whitespace-nowrap">{item.user}</td>
                    <td className="px-5 py-3.5 text-[#111318] dark:text-[#F0ECE5] whitespace-nowrap">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#E8E4DA] dark:bg-[#232A30] text-[#263B37] dark:text-[#7AA88E] font-mono text-[0.7rem] border border-[#DDD8CE] dark:border-[#30383A]">
                        {item.action}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <span className="font-mono font-bold text-[#111318] dark:text-[#F0ECE5]">{item.riskScore}</span>
                        <RiskMark type={item.riskScore >= 70 ? 'high' : item.riskScore >= 40 ? 'elevated' : 'normal'} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Live Alerts Scoped to Faculty */}
        <section className="bg-[#FFFFFF] dark:bg-[#1B2026] rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] shadow-xs p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#DDD8CE] dark:border-[#30383A]">
            <div>
              <h2 className="font-heading font-bold text-lg font-bold text-[#111318] dark:text-[#F0ECE5]">
                Departmental anomaly queue
              </h2>
              <p className="text-xs text-[#555D59] dark:text-[#BBB9B0]">Calibrated detections for your department.</p>
            </div>
            <span className="text-xs font-mono text-[#555D59] dark:text-[#BBB9B0]">
              {alerts.length} active monitor(s)
            </span>
          </div>

          <div className="space-y-3">
            {alerts.slice(0, 2).map((alert) => (
              <div
                key={alert.id}
                onClick={() => handleRowClick(alert)}
                className="p-4 rounded-xl border border-[#DDD8CE] dark:border-[#30383A] hover:border-[#263B37] dark:hover:border-[#7AA88E] hover:bg-[#F0ECE5] dark:hover:bg-[#111318]/50 transition-all cursor-pointer flex items-center justify-between gap-4 t-lift"
              >
                <div className="flex items-center gap-3.5">
                  <RiskScoreGauge score={alert.riskScore} size={48} />
                  <div>
                    <div className="text-xs font-bold text-[#111318] dark:text-[#F0ECE5]">{alert.title}</div>
                    <div className="text-[0.75rem] text-[#555D59] dark:text-[#BBB9B0]">{alert.subtitle}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <RiskPill level={alert.riskLevel} />
                  <span className="text-xs text-[#263B37] dark:text-[#7AA88E] font-semibold flex items-center gap-1">
                    Explain <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* SHAP Slide-in Drawer */}
      <ShapDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        event={selectedEvent}
      />

      {/* Plain English Guide Modal */}
      <PlainEnglishGuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
      />
    </div>
  );
}

export default FacultyOverviewPage;
