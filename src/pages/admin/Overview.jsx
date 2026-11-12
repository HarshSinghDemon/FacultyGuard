/**
 * LAYER 1 — PRESENTATION ADMIN GLOBAL OVERVIEW DASHBOARD
 * Institutional Intelligence Aesthetic — Quiet Luxury × Academic Authority × Modern Enterprise SaaS
 * Palette: Forest Green (#263B37), Pale Sage (#E8E4DA / #DDD8CE), Card (#FFFFFF / #1B2026), Canvas (#F0ECE5 / #111318)
 * Layout: Asymmetric command centre, prominent critical security incidents, subdued baseline telemetry.
 */

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users,
  FolderOpen,
  ShieldAlert,
  Building,
  Activity,
  ArrowRight,
  CheckCircle2,
  Lock,
  ChevronRight,
  TrendingUp,
  FileText,
  Clock,
  Radio,
  Sliders,
  Compass
} from 'lucide-react';
import { Sidebar } from '../../components/Sidebar.jsx';
import { RiskScoreGauge } from '../../components/common/RiskScoreGauge.jsx';
import { RiskMark, RiskPill } from '../../components/common/RiskBadge.jsx';
import { ShapDrawer } from '../../components/common/ShapDrawer.jsx';
import { PlainEnglishGuideModal, PlainEnglishButton } from '../../components/common/PlainEnglishGuide.jsx';
import { apiClient } from '../../shared/api/client.js';

export function AdminOverviewPage() {
  const [users, setUsers] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [uRes, dRes, aRes] = await Promise.all([
          apiClient.get('/users'),
          apiClient.get('/documents'),
          apiClient.get('/alerts')
        ]);
        setUsers(uRes.data.users || []);
        setDocuments(dRes.data.documents || []);
        setAlerts(aRes.data.alerts || []);
      } catch (err) {
        console.error('Error fetching admin overview:', err);
      }
    };
    fetchData();
  }, []);

  const totalFaculty = users.filter(u => u.role === 'faculty').length || 6;
  const activeDocsCount = documents.length || 6;
  const alertsTodayCount = alerts.length || 4;
  const highRiskIncidents = alerts.filter(a => a.riskLevel === 'High risk');
  const highRiskCount = highRiskIncidents.length || 2;
  const mostActiveDept = 'Physics';

  const topFlaggedEvents = [
    {
      id: 'tf_1',
      user: 'Prof. Rahul Sen',
      department: 'English',
      item: '41 exam papers opened in 6 minutes',
      time: '10:42 am',
      riskScore: 91,
      riskLevel: 'High risk',
      status: 'Open',
      summary: 'Rapid sequential examination access across non-affiliated departments.',
      shapFeatures: [
        { label: '41 papers opened in 6 minutes', weight: 0.34, direction: 'positive' },
        { label: 'Papers from 4 other departments', weight: 0.21, direction: 'positive' },
        { label: 'Usual pace is 2 papers a day', weight: 0.18, direction: 'positive' },
        { label: 'Same device as always', weight: -0.06, direction: 'negative' }
      ]
    },
    {
      id: 'tf_2',
      user: 'Imran Sheikh (Impersonated)',
      department: 'Mathematics',
      item: 'Registrar dispatch credential header mismatch',
      time: '10:24 am',
      riskScore: 74,
      riskLevel: 'High risk',
      status: 'Open',
      summary: 'External email header mismatch attempting urgent administrative change of examination dispatch credentials.'
    },
    {
      id: 'tf_3',
      user: 'Dr. Meera Nair',
      department: 'Chemistry',
      item: 'Login from unfamiliar Linux workstation',
      time: '10:37 am',
      riskScore: 58,
      riskLevel: 'Elevated',
      status: 'Open',
      summary: 'Authentication from unfamiliar Linux workstation with distinct IP subnet during lecture hours.'
    },
    {
      id: 'tf_4',
      user: 'Dr. Sana Khan',
      department: 'Computer Science',
      item: '1.8 GB benchmark dataset transfer',
      time: '9:58 am',
      riskScore: 47,
      riskLevel: 'Elevated',
      status: 'Investigating',
      summary: 'Bulk transfer of confidential ML benchmark datasets to external USB mount.'
    },
    {
      id: 'tf_5',
      user: 'Dev Mukherjee',
      department: 'Biology',
      item: 'Off-hours question bank permission escalation',
      time: 'Yesterday',
      riskScore: 42,
      riskLevel: 'Elevated',
      status: 'Resolved',
      summary: 'Late night permission modification on departmental question bank.'
    }
  ];

  const recentSignups = [
    { name: 'Dr. Tanya Verma', dept: 'Mathematics', date: 'Today, 9:15 am', status: 'Pending verification' },
    { name: 'Prof. Arvind Joshi', dept: 'Physics', date: 'Yesterday', status: 'Approved' },
    { name: 'Dr. Sunita Rao', dept: 'English', date: '15 Sep', status: 'Approved' }
  ];

  const handleOpenAlert = (item) => {
    setSelectedAlert(item);
    setIsDrawerOpen(true);
  };

  return (
    <div className="flex min-h-screen bg-[#F0ECE5] dark:bg-[#111318] text-[#111318] dark:text-[#F0ECE5] transition-colors">
      <Sidebar role="admin" />

      <main className="flex-1 p-6 sm:p-10 max-w-7xl overflow-y-auto t-page-enter">
        {/* EDITORIAL COMMAND HEADER */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 pb-6 border-b border-[#DDD8CE] dark:border-[#30383A]">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#263B37] dark:text-[#7AA88E] font-bold">
                SECURITY OPERATIONS COMMAND
              </span>
              <span className="text-[#838780] dark:text-[#767E80]">·</span>
              <span className="text-[11px] font-mono text-[#555D59] dark:text-[#BBB9B0]">
                Kolkata Campus Enclave
              </span>
            </div>
            <h1 className="font-heading font-bold text-3xl sm:text-4xl font-bold tracking-tight text-[#111318] dark:text-[#F0ECE5]">
              Institutional Command Overview
            </h1>
            <p className="text-sm text-[#555D59] dark:text-[#BBB9B0]">
              Real-time anomaly telemetry, examination vault integrity, and confidential document oversight.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <PlainEnglishButton onClick={() => setIsGuideOpen(true)} />
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FFFFFF] dark:bg-[#1B2026] border border-[#DDD8CE] dark:border-[#30383A] text-xs font-semibold shadow-xs">
              <span className="w-2 h-2 rounded-full bg-[#237A53] dark:bg-[#4ADE80] animate-pulse" />
              <span>Enclaves: Optimal</span>
            </div>
          </div>
        </div>

        {/* ASYMMETRIC COMMAND GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
          {/* URGENT ATTENTION SPOTLIGHT CARD */}
          <div className="lg:col-span-8 bg-[#FFFFFF] dark:bg-[#1B2026] rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] p-6 shadow-xs flex flex-col justify-between relative overflow-hidden t-lift">
            {/* Top Risk Accent Stripe */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-[#B3261E]" />

            <div>
              <div className="flex items-center justify-between pb-4 border-b border-[#DDD8CE] dark:border-[#30383A]">
                <div className="flex items-center gap-2.5">
                  <span className="p-2 rounded-xl bg-[#FCE9E7] dark:bg-[#3A1A18] text-[#B3261E] dark:text-[#F87171]">
                    <ShieldAlert className="w-5 h-5" />
                  </span>
                  <div>
                    <h2 className="font-heading font-bold text-lg font-bold text-[#111318] dark:text-[#F0ECE5]">
                      Priority Security Alert
                    </h2>
                    <span className="text-[11px] text-[#555D59] dark:text-[#BBB9B0]">
                      Ensemble model flagged anomalous exam access spike
                    </span>
                  </div>
                </div>
                <RiskPill level="High risk" />
              </div>

              {/* Event highlight breakdown */}
              <div className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                <div className="sm:col-span-4 flex items-center justify-center p-4 bg-[#F0ECE5] dark:bg-[#111318] rounded-xl border border-[#DDD8CE] dark:border-[#30383A]">
                  <div className="text-center space-y-1">
                    <RiskScoreGauge score={91} size={84} strokeWidth={7} />
                    <span className="block text-[11px] text-[#555D59] dark:text-[#BBB9B0] font-medium pt-1">
                      Critical Threshold Exceeded
                    </span>
                  </div>
                </div>

                <div className="sm:col-span-8 space-y-3">
                  <div>
                    <span className="text-xs font-mono text-[#B3261E] dark:text-[#F87171] font-semibold uppercase">
                      Incident #EV-4402
                    </span>
                    <h3 className="font-heading font-bold text-xl font-bold text-[#111318] dark:text-[#F0ECE5] mt-0.5">
                      41 exam papers opened in 6 minutes
                    </h3>
                    <p className="text-xs text-[#555D59] dark:text-[#BBB9B0] mt-1 leading-relaxed">
                      Prof. Rahul Sen (English Dept) accessed Physics, Chemistry, and Math final examination papers sequentially from an unfamiliar IP range.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="px-2.5 py-1 rounded-md bg-[#E8E4DA] dark:bg-[#232A30] text-[#263B37] dark:text-[#7AA88E] text-[11px] font-medium border border-[#DDD8CE] dark:border-[#30383A]">
                      Multi-Department Access
                    </span>
                    <span className="px-2.5 py-1 rounded-md bg-[#E5F4EB] text-[#237A53] dark:bg-[#163023] dark:text-[#4ADE80] text-[11px] font-medium border border-[#237A53]/20">
                      Device Fingerprint Matched
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#DDD8CE] dark:border-[#30383A] flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#555D59] dark:text-[#BBB9B0] font-mono">
                Triggered at 10:42 am · Registrar notified
              </span>
              <button
                type="button"
                onClick={() => handleOpenAlert(topFlaggedEvents[0])}
                className="py-2 px-4 rounded-xl bg-[#263B37] hover:bg-[#1D302C] dark:bg-[#7AA88E] dark:text-[#111318] text-white text-xs font-semibold shadow-xs flex items-center gap-2 cursor-pointer transition-colors"
              >
                <span>Audit SHAP Explanation</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* TELEMETRY VITALS COLUMN */}
          <div className="lg:col-span-4 space-y-4">
            {/* Metric Card 1: Critical Incidents */}
            <div className="bg-[#FFFFFF] dark:bg-[#1B2026] p-5 rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] shadow-xs space-y-1 t-lift">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#555D59] dark:text-[#BBB9B0] font-semibold">
                  Active Security Incidents
                </span>
                <span className="w-2 h-2 rounded-full bg-[#B3261E] animate-pulse" />
              </div>
              <div className="font-heading font-bold text-3xl font-bold text-[#B3261E] dark:text-[#F87171]">
                {highRiskCount}
              </div>
              <p className="text-[11px] text-[#555D59] dark:text-[#BBB9B0]">
                Require registrar confirmation or vault freeze
              </p>
            </div>

            {/* Metric Card 2: Protected Documents */}
            <div className="bg-[#FFFFFF] dark:bg-[#1B2026] p-5 rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] shadow-xs space-y-1 t-lift">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#555D59] dark:text-[#BBB9B0] font-semibold">
                  Protected Documents
                </span>
                <FolderOpen className="w-4 h-4 text-[#838780] dark:text-[#767E80]" />
              </div>
              <div className="font-heading font-bold text-3xl font-bold text-[#111318] dark:text-[#F0ECE5]">
                {activeDocsCount}
              </div>
              <p className="text-[11px] text-[#555D59] dark:text-[#BBB9B0]">
                Encrypted with AES-256-GCM enclave keys
              </p>
            </div>

            {/* Metric Card 3: Faculty Accounts */}
            <div className="bg-[#FFFFFF] dark:bg-[#1B2026] p-5 rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] shadow-xs space-y-1 t-lift">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#555D59] dark:text-[#BBB9B0] font-semibold">
                  Verified Faculty
                </span>
                <Users className="w-4 h-4 text-[#838780] dark:text-[#767E80]" />
              </div>
              <div className="font-heading font-bold text-3xl font-bold text-[#111318] dark:text-[#F0ECE5]">
                {totalFaculty}
              </div>
              <p className="text-[11px] text-[#555D59] dark:text-[#BBB9B0]">
                Across 6 academic departments
              </p>
            </div>
          </div>
        </div>

        {/* TOP FLAGGED EVENTS TABLE */}
        <section className="bg-[#FFFFFF] dark:bg-[#1B2026] rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] shadow-xs overflow-hidden mb-8">
          <div className="p-6 border-b border-[#DDD8CE] dark:border-[#30383A] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-heading font-bold text-xl font-bold text-[#111318] dark:text-[#F0ECE5]">
                Flagged Access Incidents
              </h2>
              <p className="text-xs text-[#555D59] dark:text-[#BBB9B0]">
                Highest anomaly scores surfaced by Isolation Forest &amp; Activity Burst detection.
              </p>
            </div>
            <Link
              to="/admin/alerts"
              className="text-xs font-semibold text-[#263B37] dark:text-[#7AA88E] hover:underline flex items-center gap-1"
            >
              <span>View full security queue</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F0ECE5] dark:bg-[#1C2721] text-[#555D59] dark:text-[#BBB9B0] font-semibold border-b border-[#DDD8CE] dark:border-[#30383A]">
                <tr>
                  <th className="px-6 py-3.5">Faculty / User</th>
                  <th className="px-6 py-3.5">Department</th>
                  <th className="px-6 py-3.5">Flagged Activity</th>
                  <th className="px-6 py-3.5">Timestamp</th>
                  <th className="px-6 py-3.5 text-center">Suspicion Gauge</th>
                  <th className="px-6 py-3.5 text-right">Audit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8CE]/50 dark:divide-[#30383A]/60">
                {topFlaggedEvents.map((evt) => (
                  <tr
                    key={evt.id}
                    onClick={() => handleOpenAlert(evt)}
                    className="hover:bg-[#F0ECE5] dark:hover:bg-[#111318]/50 cursor-pointer transition-colors"
                  >
                    <td className="px-6 py-4 font-semibold text-[#111318] dark:text-[#F0ECE5] whitespace-nowrap">
                      {evt.user}
                    </td>
                    <td className="px-6 py-4 text-[#555D59] dark:text-[#BBB9B0] whitespace-nowrap">
                      {evt.department}
                    </td>
                    <td className="px-6 py-4 text-[#111318] dark:text-[#F0ECE5] whitespace-nowrap">
                      {evt.item}
                    </td>
                    <td className="px-6 py-4 text-[#555D59] dark:text-[#BBB9B0] whitespace-nowrap font-mono text-[11px]">
                      {evt.time}
                    </td>
                    <td className="px-6 py-4 text-center whitespace-nowrap">
                      <div className="inline-flex items-center justify-center">
                        <RiskScoreGauge score={evt.riskScore} size={36} strokeWidth={4} />
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <span className="text-xs font-semibold text-[#263B37] dark:text-[#7AA88E] hover:underline">
                        Explain &rarr;
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* RECENT FACULTY ONBOARDING REQUESTS */}
        <section className="bg-[#FFFFFF] dark:bg-[#1B2026] rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] shadow-xs p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#DDD8CE] dark:border-[#30383A]">
            <div>
              <h2 className="font-heading font-bold text-lg font-bold text-[#111318] dark:text-[#F0ECE5]">
                Recent Faculty Onboarding Requests
              </h2>
              <p className="text-xs text-[#555D59] dark:text-[#BBB9B0]">
                New educators requesting repository clearance.
              </p>
            </div>
            <Link to="/admin/users" className="text-xs font-semibold text-[#263B37] dark:text-[#7AA88E] hover:underline">
              Manage all users &rarr;
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {recentSignups.map((reg, idx) => (
              <div key={idx} className="p-4 rounded-xl bg-[#F0ECE5] dark:bg-[#1C2721] border border-[#DDD8CE] dark:border-[#30383A] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-xs text-[#111318] dark:text-[#F0ECE5]">{reg.name}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#E8E4DA] dark:bg-[#232A30] text-[#263B37] dark:text-[#7AA88E] border border-[#DDD8CE] dark:border-[#30383A] font-mono">
                    {reg.dept}
                  </span>
                </div>
                <div className="text-[11px] text-[#555D59] dark:text-[#BBB9B0]">{reg.date}</div>
                <div className="text-[11px] font-medium text-[#237A53] dark:text-[#4ADE80] flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{reg.status}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* SHAP Drawer */}
      <ShapDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        event={selectedAlert}
      />

      {/* Plain English Guide Modal */}
      <PlainEnglishGuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
      />
    </div>
  );
}

export default AdminOverviewPage;
