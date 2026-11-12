/**
 * LAYER 1 — PRESENTATION ADMIN WEEKLY REPORT PAGE
 * Quiet Luxury × Academic Authority × Modern Enterprise SaaS
 * Aggregated institution-wide activity and anomaly audit report.
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Download,
  Mail,
  ChevronDown,
  ChevronUp,
  FileText,
  Clock,
  Building2,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { Sidebar } from '../../components/Sidebar.jsx';
import { apiClient } from '../../shared/api/client.js';

export function AdminReportsPage() {
  const navigate = useNavigate();
  const [weekOffset, setWeekOffset] = useState(0);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [emailPreviewOpen, setEmailPreviewOpen] = useState(false);
  const [emailHtml, setEmailHtml] = useState('');
  const [activeTooltip, setActiveTooltip] = useState(null);

  useEffect(() => {
    let isMounted = true;
    async function loadAdminReport() {
      setLoading(true);
      try {
        const res = await apiClient.get(`/reports/weekly?weekOffset=${weekOffset}`, {
          headers: { 'x-user-role': 'admin' }
        });
        if (isMounted && res.data?.success) {
          setReport(res.data.report);
        }
      } catch (err) {
        console.error('Failed to load admin weekly report:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadAdminReport();
    return () => { isMounted = false; };
  }, [weekOffset]);

  useEffect(() => {
    if (emailPreviewOpen && !emailHtml) {
      apiClient.get(`/reports/weekly/preview-email?weekOffset=${weekOffset}`, {
        headers: { 'x-user-role': 'admin' }
      })
        .then((res) => setEmailHtml(res.data))
        .catch((err) => console.error('Failed to load email preview:', err));
    }
  }, [emailPreviewOpen, weekOffset, emailHtml]);

  const handleDownloadPdf = () => {
    window.print();
  };

  const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const dayShort = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const rawDailyCounts = report?.dailyCounts || [12, 28, 34, 18, 5, 2, 3];
  const maxAccessCount = Math.max(...rawDailyCounts.map(n => Number(n) || 0), 10);

  const getRiskPillClass = (score) => {
    const s = Number(score);
    if (s >= 0.7) {
      return 'bg-[#FBE9E7] text-[#B3261E] dark:bg-[#B3261E]/20 dark:text-[#FF8A80] border border-[#B3261E]/20';
    }
    if (s >= 0.4) {
      return 'bg-[#FFF1D6] text-[#A15C07] dark:bg-[#A15C07]/20 dark:text-[#FFD180] border border-[#A15C07]/20';
    }
    return 'bg-[#E1F3E8] text-[#1F7A4D] dark:bg-[#1F7A4D]/20 dark:text-[#A7F3D0] border border-[#1F7A4D]/20';
  };

  return (
    <div className="min-h-screen bg-[#F0ECE5] dark:bg-[#111318] text-[#111318] dark:text-[#F0ECE5] flex flex-row transition-colors">
      <Sidebar role="admin" />

      <main className="flex-1 min-w-0 p-6 md:p-10 lg:p-12 overflow-y-auto t-page-enter">
        <div className="max-w-6xl mx-auto space-y-6">
          
          {/* HEADER & CONTROLS */}
          <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-6 border-b border-[#DDD8CE] dark:border-[#30383A]">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8E4DA] dark:bg-[#1B2026] text-[#111318] dark:text-[#F0ECE5] text-[10px] font-bold uppercase tracking-wider mb-2 border border-[#DDD8CE] dark:border-[#30383A]">
                <Building2 className="w-3.5 h-3.5 text-[#263B37] dark:text-[#7AA88E]" />
                <span>INSTITUTION-WIDE INTELLIGENCE AUDIT</span>
              </div>
              <h1 className="font-heading font-bold text-3xl md:text-4xl font-bold tracking-tight text-[#111318] dark:text-[#F0ECE5]">
                Weekly audit report
              </h1>
              <p className="text-sm text-[#555D59] dark:text-[#BBB9B0] mt-1.5">
                Aggregated activity and anomaly metrics across all departments for the week of{' '}
                <span className="font-semibold text-[#111318] dark:text-[#F0ECE5]">{report?.weekRange || 'Nov 9 – Nov 15, 2026'}</span>.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Week switcher */}
              <div className="relative">
                <select
                  id="admin-weekly-report-week-select"
                  value={weekOffset}
                  onChange={(e) => {
                    setWeekOffset(Number(e.target.value));
                    setEmailHtml('');
                  }}
                  className="appearance-none bg-[#FFFFFF] dark:bg-[#1B2026] border border-[#DDD8CE] dark:border-[#30383A] hover:border-[#263B37] rounded-full px-4 py-2 pr-9 text-xs font-semibold text-[#111318] dark:text-[#F0ECE5] focus:outline-none focus:ring-1 focus:ring-[#263B37] shadow-xs cursor-pointer transition-colors"
                >
                  <option value={0}>This week</option>
                  <option value={1}>Last week</option>
                  <option value={2}>2 weeks ago</option>
                  <option value={3}>3 weeks ago</option>
                </select>
                <ChevronDown className="w-4 h-4 text-[#555D59] dark:text-[#BBB9B0] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              {/* Download PDF button */}
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="inline-flex items-center gap-2 bg-[#FFFFFF] dark:bg-[#1B2026] border border-[#DDD8CE] dark:border-[#30383A] hover:bg-[#E8E4DA] dark:hover:bg-[#232A30] text-[#111318] dark:text-[#F0ECE5] px-4 py-2 rounded-full text-xs font-semibold shadow-xs transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#555D59] dark:text-[#BBB9B0]" />
                <span>Download PDF</span>
              </button>
            </div>
          </header>

          {/* 4 SUMMARY CARDS */}
          <section aria-label="Campus Activity Summary">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              
              {/* Total Accesses */}
              <div className="bg-[#FFFFFF] dark:bg-[#1B2026] p-5 rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] shadow-xs flex flex-col justify-between t-lift">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#555D59] dark:text-[#BBB9B0]">
                    TOTAL ACCESSES
                  </span>
                  <div className="font-heading font-bold text-4xl font-bold text-[#111318] dark:text-[#F0ECE5] leading-tight mt-1">
                    {report?.metrics?.totalAccesses?.value ?? 48}
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-[#555D59] dark:text-[#BBB9B0]">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  <span>{report?.metrics?.totalAccesses?.trend || '+18%'} vs last week</span>
                </div>
              </div>

              {/* Unique Visitors */}
              <div className="bg-[#FFFFFF] dark:bg-[#1B2026] p-5 rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] shadow-xs flex flex-col justify-between t-lift">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#555D59] dark:text-[#BBB9B0]">
                    ACTIVE PERSONNEL
                  </span>
                  <div className="font-heading font-bold text-4xl font-bold text-[#111318] dark:text-[#F0ECE5] leading-tight mt-1">
                    {report?.metrics?.uniqueVisitors?.value ?? 24}
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-[#555D59] dark:text-[#BBB9B0]">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  <span>{report?.metrics?.uniqueVisitors?.trend || '+8%'} vs last week</span>
                </div>
              </div>

              {/* High-Risk Events */}
              <div className="bg-[#FFFFFF] dark:bg-[#1B2026] p-5 rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] shadow-xs flex flex-col justify-between t-lift">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#555D59] dark:text-[#BBB9B0]">
                      HIGH-RISK ANOMALIES
                    </span>
                    <span className="w-2 h-2 rounded-full bg-[#B3261E] inline-block animate-pulse" />
                  </div>
                  <div className="font-heading font-bold text-4xl font-bold text-[#B3261E] dark:text-[#F87171] leading-tight mt-1">
                    {report?.metrics?.highRiskEvents?.value ?? 4}
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-[#B3261E] dark:text-[#F87171]">
                  <ArrowDownRight className="w-3.5 h-3.5" />
                  <span>{report?.metrics?.highRiskEvents?.trend || '+33%'} vs last week</span>
                </div>
              </div>

              {/* Documents Touched */}
              <div className="bg-[#FFFFFF] dark:bg-[#1B2026] p-5 rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] shadow-xs flex flex-col justify-between t-lift">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#555D59] dark:text-[#BBB9B0]">
                    VAULT FILES ACCESSED
                  </span>
                  <div className="font-heading font-bold text-4xl font-bold text-[#111318] dark:text-[#F0ECE5] leading-tight mt-1">
                    {report?.metrics?.documentsTouched?.value ?? 19}
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-[#555D59] dark:text-[#BBB9B0]">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  <span>{report?.metrics?.documentsTouched?.trend || '+12%'} vs last week</span>
                </div>
              </div>

            </div>
          </section>

          {/* TWO COLUMN CONTENT */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* TOP ACCESSED DOCUMENTS (7 cols) */}
            <div className="lg:col-span-7 bg-white dark:bg-[#1E2E24] rounded-2xl border border-[#D8E2D3] dark:border-[#2C4234] p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#D8E2D3]/60 dark:border-[#2C4234]">
                <h2
                  className="font-heading font-bold text-xl font-bold text-[#1C2B22] dark:text-[#F4F7F2]"
                  style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                >
                  Most accessed institution files
                </h2>
                <span className="text-[10px] uppercase tracking-wider font-semibold text-[#86948B]">Top 5 across departments</span>
              </div>

              <div className="divide-y divide-[#D8E2D3]/40 dark:divide-[#2C4234]/60">
                {(report?.topDocuments && report.topDocuments.length > 0 ? report.topDocuments : [
                  { id: 'doc_1', title: 'Physics Sem 3 paper.pdf', accesses: 14, uniqueUsers: 6, highestRiskScore: 0.91 },
                  { id: 'doc_9', title: 'Academic Council Minutes Sep 2026.pdf', accesses: 11, uniqueUsers: 9, highestRiskScore: 0.08 },
                  { id: 'doc_2', title: 'Physics Sem 3 answer key.pdf', accesses: 8, uniqueUsers: 3, highestRiskScore: 0.74 },
                  { id: 'doc_4', title: 'Thin film study draft.pdf', accesses: 6, uniqueUsers: 2, highestRiskScore: 0.58 },
                  { id: 'doc_3', title: 'Sem 2 question bank.xlsx', accesses: 5, uniqueUsers: 4, highestRiskScore: 0.09 }
                ]).map((doc) => (
                  <div
                    key={doc.id}
                    onClick={() => navigate('/admin/audit-log')}
                    className="py-3 flex items-center justify-between hover:bg-[#F4F7F2]/60 dark:hover:bg-[#121C16]/40 px-2 rounded-lg cursor-pointer transition-colors"
                  >
                    <div className="flex-1 min-w-0 pr-4">
                      <span className="text-sm font-medium text-[#1C2B22] dark:text-[#F4F7F2] truncate block">
                        {doc.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-6 flex-shrink-0">
                      <span className="font-mono text-sm font-medium text-[#52635A] dark:text-[#A3B899] w-4 text-right">
                        {doc.accesses}
                      </span>

                      <span
                        className={`font-mono text-xs px-2.5 py-0.5 rounded-md font-semibold min-w-[48px] text-center ${getRiskPillClass(
                          doc.highestRiskScore
                        )}`}
                      >
                        {Number(doc.highestRiskScore || 0).toFixed(2)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* TIMELINE (5 cols) */}
            <div className="lg:col-span-5 bg-white dark:bg-[#1E2E24] rounded-2xl border border-[#D8E2D3] dark:border-[#2C4234] p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <h2
                    className="font-heading font-bold text-xl font-bold text-[#1C2B22] dark:text-[#F4F7F2]"
                    style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                  >
                    Campus access volume
                  </h2>
                  <Clock className="w-4 h-4 text-[#52635A] dark:text-[#A3B899]" />
                </div>
                <p className="text-xs text-[#52635A] dark:text-[#A3B899] mt-1">
                  Daily access frequency. Red bars denote days with anomalies.
                </p>

                {/* 7-DAY BAR CHART */}
                <div className="h-52 flex items-end justify-between gap-3 pt-10 pb-2">
                  {dayShort.map((day, idx) => {
                    const count = rawDailyCounts[idx] ?? (idx === 1 || idx === 2 ? 30 : idx === 0 || idx === 3 ? 15 : 4);
                    const isHighRisk = report?.dailyHighRisk ? report.dailyHighRisk[idx] : (idx === 1 || idx === 2);
                    const heightPercent = Math.max(Math.round((count / maxAccessCount) * 100), 8);

                    return (
                      <div
                        key={day}
                        className="flex-1 flex flex-col items-center h-full justify-end relative group cursor-pointer"
                        onMouseEnter={() => setActiveTooltip(idx)}
                        onMouseLeave={() => setActiveTooltip(null)}
                      >
                        {activeTooltip === idx && (
                          <div className="absolute -top-10 z-20 bg-[#1C2B22] text-[#F4F7F2] text-[10px] font-medium py-1 px-2 rounded-md shadow-md pointer-events-none whitespace-nowrap">
                            {dayNames[idx]} · {Math.round(count)} access{Math.round(count) === 1 ? '' : 'es'}
                            {isHighRisk ? ' (Anomalous)' : ''}
                          </div>
                        )}

                        <div
                          className={`w-full rounded-xs transition-all duration-300 ${
                            isHighRisk
                              ? 'bg-[#B3261E] hover:bg-[#8F1D16]'
                              : 'bg-[#C3D0C4] hover:bg-[#AFC0B0]'
                          }`}
                          style={{ height: `${heightPercent}%` }}
                        />

                        <span className="text-[11px] font-medium text-[#52635A] dark:text-[#A3B899] mt-3">
                          {day}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Chart Legend */}
              <div className="flex items-center justify-between text-[11px] text-[#52635A] dark:text-[#A3B899] pt-4 border-t border-[#D8E2D3]/40 dark:border-[#2C4234] mt-2">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#B3261E]" />
                  Anomalous activity
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#C3D0C4]" />
                  Normal volume
                </span>
              </div>
            </div>

          </div>

        </div>
      </main>
    </div>
  );
}

export default AdminReportsPage;
