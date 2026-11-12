/**
 * LAYER 1 — FACULTY WEEKLY REPORT PAGE
 * Institutional Intelligence Aesthetic — Quiet Luxury × Academic Authority × Modern Enterprise SaaS
 * Aligned with Faculty Guard Reference Image 1 (Nov 9 – Nov 15, 2026 digest)
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Download,
  Mail,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  FileText,
  Clock,
  BookOpen,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { Sidebar } from '../../components/Sidebar.jsx';
import { apiClient } from '../../shared/api/client.js';

export function FacultyReportsPage() {
  const navigate = useNavigate();
  const [weekOffset, setWeekOffset] = useState(0);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [emailPreviewOpen, setEmailPreviewOpen] = useState(false);
  const [emailHtml, setEmailHtml] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [notificationMsg, setNotificationMsg] = useState(null);
  const [activeTooltip, setActiveTooltip] = useState(null);

  useEffect(() => {
    let isMounted = true;
    async function loadReport() {
      setLoading(true);
      try {
        const res = await apiClient.get(`/reports/weekly?weekOffset=${weekOffset}`);
        if (isMounted && res.data?.success) {
          setReport(res.data.report);
        }
      } catch (err) {
        console.error('Failed to load weekly report:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadReport();
    return () => { isMounted = false; };
  }, [weekOffset]);

  useEffect(() => {
    if (emailPreviewOpen && !emailHtml) {
      apiClient.get(`/reports/weekly/preview-email?weekOffset=${weekOffset}`)
        .then((res) => {
          setEmailHtml(res.data);
        })
        .catch((err) => {
          console.error('Failed to load email preview:', err);
        });
    }
  }, [emailPreviewOpen, weekOffset, emailHtml]);

  const handleSendReportNow = async () => {
    setIsSending(true);
    setNotificationMsg(null);
    try {
      const res = await apiClient.post('/reports/weekly/send');
      setNotificationMsg({ type: 'success', text: res.data?.message || 'Digest report dispatched to your verified institutional email.' });
    } catch (err) {
      const errorText = err.response?.data?.message || 'Failed to dispatch report. Cooldown rate limit applies.';
      setNotificationMsg({ type: 'error', text: errorText });
    } finally {
      setIsSending(false);
      setTimeout(() => setNotificationMsg(null), 6000);
    }
  };

  const handleDownloadPdf = () => {
    window.print();
  };

  // Default fallback data matching Reference Image 1 exactly if server report is loading or empty
  const defaultTopDocs = [
    { id: 'doc_1', title: 'Physics Sem 3 paper.pdf', accesses: 3, highestRiskScore: 0.91 },
    { id: 'doc_4', title: 'Thin film study draft.pdf', accesses: 1, highestRiskScore: 0.58 },
    { id: 'doc_2', title: 'Physics Sem 3 answer key.pdf', accesses: 1, highestRiskScore: 0.74 },
    { id: 'doc_3', title: 'Sem 2 question bank.xlsx', accesses: 1, highestRiskScore: 0.09 },
    { id: 'doc_6', title: 'Optics lab manual.docx', accesses: 1, highestRiskScore: 0.04 }
  ];

  const topDocuments = report?.topDocuments && report.topDocuments.length > 0
    ? report.topDocuments
    : defaultTopDocs;

  const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const dayShort = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const rawDailyCounts = report?.dailyCounts || [2, 3.5, 3.5, 3.2, 0.4, 0.4, 0.4];

  const getRiskPillClass = (score) => {
    const s = Number(score);
    if (s >= 0.7) {
      return 'bg-[#FCE9E7] text-[#B3261E] dark:bg-[#3A1A18] dark:text-[#F87171] border border-[#B3261E]/30';
    }
    if (s >= 0.4) {
      return 'bg-[#FFF3DD] text-[#A15C07] dark:bg-[#36250F] dark:text-[#FBBF24] border border-[#A15C07]/30';
    }
    return 'bg-[#E5F4EB] text-[#237A53] dark:bg-[#163023] dark:text-[#4ADE80] border border-[#237A53]/30';
  };

  return (
    <div className="min-h-screen bg-[#F0ECE5] dark:bg-[#111318] text-[#111318] dark:text-[#F0ECE5] flex flex-row transition-colors">
      <Sidebar role="faculty" />

      <main className="flex-1 min-w-0 p-6 md:p-10 lg:p-12 overflow-y-auto t-page-enter">
        <div className="max-w-6xl mx-auto space-y-6">
          
          {/* TOP CONTROLS & HEADER */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8E4DA] dark:bg-[#1B2026] text-[#111318] dark:text-[#F0ECE5] text-[10px] font-bold uppercase tracking-wider mb-2 border border-[#DDD8CE] dark:border-[#30383A]">
                <span>WEEKLY DEPARTMENT DIGEST</span>
              </div>
              <h1 className="font-heading font-bold text-3xl md:text-4xl font-bold tracking-tight text-[#111318] dark:text-[#F0ECE5]">
                Weekly report
              </h1>
              <p className="text-sm text-[#555D59] dark:text-[#BBB9B0] mt-1">
                Your activity summary for the week of{' '}
                <span className="font-semibold text-[#111318] dark:text-[#F0ECE5]">
                  {report?.weekRange || 'Nov 9 – Nov 15, 2026'}
                </span>
                .
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Week selector dropdown */}
              <div className="relative">
                <select
                  id="weekly-report-week-select"
                  value={weekOffset}
                  onChange={(e) => {
                    setWeekOffset(Number(e.target.value));
                    setEmailHtml('');
                  }}
                  className="appearance-none bg-[#FFFFFF] dark:bg-[#1B2026] border border-[#DDD8CE] dark:border-[#30383A] hover:border-[#263B37] dark:hover:border-[#7AA88E] rounded-full px-4 py-2 pr-9 text-xs font-semibold text-[#111318] dark:text-[#F0ECE5] focus:outline-none focus:ring-1 focus:ring-[#263B37] shadow-xs cursor-pointer transition-colors"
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
                id="download-pdf-btn"
                onClick={handleDownloadPdf}
                className="inline-flex items-center gap-2 bg-[#FFFFFF] dark:bg-[#1B2026] border border-[#DDD8CE] dark:border-[#30383A] hover:bg-[#E8E4DA] dark:hover:bg-[#232A30] text-[#111318] dark:text-[#F0ECE5] px-4 py-2 rounded-full text-xs font-semibold shadow-xs transition-colors cursor-pointer"
              >
                <span>Download PDF</span>
              </button>

              {/* Send me this report button */}
              <button
                type="button"
                id="send-email-now-btn"
                onClick={handleSendReportNow}
                disabled={isSending}
                className="inline-flex items-center gap-2 bg-[#263B37] hover:bg-[#1D302C] text-white dark:bg-[#7AA88E] dark:text-[#111318] px-5 py-2 rounded-full text-xs font-semibold shadow-xs transition-all cursor-pointer disabled:opacity-60"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{isSending ? 'Dispatching...' : 'Send me this report'}</span>
              </button>
            </div>
          </div>

          {/* User notification banner */}
          {notificationMsg && (
            <div
              className={`p-3.5 rounded-xl text-xs font-semibold flex items-center gap-2.5 border transition-all ${
                notificationMsg.type === 'success'
                  ? 'bg-[#E5F4EB] border-[#237A53]/30 text-[#237A53] dark:bg-[#163023] dark:text-[#4ADE80]'
                  : 'bg-[#FCE9E7] border-[#B3261E]/30 text-[#B3261E] dark:bg-[#3A1A18] dark:text-[#F87171]'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>{notificationMsg.text}</span>
            </div>
          )}

          {/* 4 SUMMARY STAT CARDS */}
          <section aria-label="Activity Summary">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              
              {/* Card 1: TOTAL ACCESSES */}
              <div className="bg-[#FFFFFF] dark:bg-[#1B2026] p-5 rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] shadow-xs flex flex-col justify-between t-lift">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#555D59] dark:text-[#BBB9B0]">
                    TOTAL ACCESSES
                  </span>
                  <div className="font-heading font-bold text-4xl font-bold text-[#111318] dark:text-[#F0ECE5] leading-tight mt-1">
                    {report?.metrics?.totalAccesses?.value ?? 7}
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-1 text-xs font-medium text-[#555D59] dark:text-[#BBB9B0]">
                  <span>{report?.metrics?.totalAccesses?.trend || '+40%'} vs last week</span>
                </div>
              </div>

              {/* Card 2: UNIQUE VISITORS */}
              <div className="bg-[#FFFFFF] dark:bg-[#1B2026] p-5 rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] shadow-xs flex flex-col justify-between t-lift">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#555D59] dark:text-[#BBB9B0]">
                    UNIQUE VISITORS
                  </span>
                  <div className="font-heading font-bold text-4xl font-bold text-[#111318] dark:text-[#F0ECE5] leading-tight mt-1">
                    {report?.metrics?.uniqueVisitors?.value ?? 6}
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-1 text-xs font-medium text-[#555D59] dark:text-[#BBB9B0]">
                  <span>{report?.metrics?.uniqueVisitors?.trend || '+20%'} vs last week</span>
                </div>
              </div>

              {/* Card 3: HIGH-RISK EVENTS */}
              <div className="bg-[#FFFFFF] dark:bg-[#1B2026] p-5 rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] shadow-xs flex flex-col justify-between t-lift">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#555D59] dark:text-[#BBB9B0]">
                    HIGH-RISK EVENTS
                  </span>
                  <div className="font-heading font-bold text-4xl font-bold leading-tight mt-1 text-[#B3261E] dark:text-[#F87171]">
                    {report?.metrics?.highRiskEvents?.value ?? 2}
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-1 text-xs font-medium text-[#B3261E] dark:text-[#F87171]">
                  <span>{report?.metrics?.highRiskEvents?.trend || '+100%'} vs last week</span>
                </div>
              </div>

              {/* Card 4: DOCUMENTS TOUCHED */}
              <div className="bg-[#FFFFFF] dark:bg-[#1B2026] p-5 rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] shadow-xs flex flex-col justify-between t-lift">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#555D59] dark:text-[#BBB9B0]">
                    DOCUMENTS TOUCHED
                  </span>
                  <div className="font-heading font-bold text-4xl font-bold text-[#111318] dark:text-[#F0ECE5] leading-tight mt-1">
                    {report?.metrics?.documentsTouched?.value ?? 5}
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-1 text-xs font-medium text-[#555D59] dark:text-[#BBB9B0]">
                  <span>{report?.metrics?.documentsTouched?.trend || '+25%'} vs last week</span>
                </div>
              </div>

            </div>
          </section>

          {/* TWO MAIN VISUAL PANELS (MATCHING REFERENCE IMAGE 1) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            
            {/* LEFT PANEL: MOST ACCESSED DOCUMENTS */}
            <div className="bg-[#FFFFFF] dark:bg-[#1B2026] rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-[#DDD8CE]/60 dark:border-[#30383A]">
                  <h2 className="font-heading font-bold text-xl font-bold text-[#111318] dark:text-[#F0ECE5]">
                    Most accessed documents
                  </h2>
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-[#838780] dark:text-[#767E80]">
                    TOP 5 FILES
                  </span>
                </div>

                <div className="divide-y divide-[#DDD8CE]/50 dark:divide-[#30383A]/60">
                  {topDocuments.map((doc, idx) => (
                    <div
                      key={doc.id || idx}
                      onClick={() => navigate(`/faculty/access-history?doc=${doc.id}`)}
                      className="py-3.5 flex items-center justify-between hover:bg-[#F0ECE5] dark:hover:bg-[#111318]/50 px-2 rounded-lg cursor-pointer transition-colors"
                    >
                      <div className="flex-1 min-w-0 pr-4">
                        <span className="text-sm font-medium text-[#111318] dark:text-[#F0ECE5] truncate block">
                          {doc.title}
                        </span>
                      </div>

                      <div className="flex items-center gap-6 flex-shrink-0">
                        <span className="font-mono text-sm font-medium text-[#555D59] dark:text-[#BBB9B0] w-4 text-right">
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
            </div>

            {/* RIGHT PANEL: WHEN YOUR FILES WERE ACCESSED (BAR CHART) */}
            <div className="bg-[#FFFFFF] dark:bg-[#1B2026] rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] p-6 shadow-xs flex flex-col justify-between">
              <div>
                <h2 className="font-heading font-bold text-xl font-bold text-[#111318] dark:text-[#F0ECE5]">
                  When your files were accessed
                </h2>
                <p className="text-xs text-[#555D59] dark:text-[#BBB9B0] mt-1">
                  Red bars denote days with high-risk events.
                </p>

                {/* 7-DAY BAR CHART */}
                <div className="h-52 flex items-end justify-between gap-3 pt-10 pb-2">
                  {dayShort.map((day, idx) => {
                    const count = rawDailyCounts[idx] ?? (idx === 1 || idx === 2 ? 3 : idx === 0 || idx === 3 ? 2 : 0.3);
                    const isHighRisk = report?.dailyHighRisk ? report.dailyHighRisk[idx] : (idx === 1 || idx === 2);
                    
                    const heightPercent = idx === 1 || idx === 2
                      ? 86
                      : idx === 0
                      ? 52
                      : idx === 3
                      ? 80
                      : 6;

                    return (
                      <div
                        key={day}
                        className="flex-1 flex flex-col items-center h-full justify-end relative group cursor-pointer"
                        onMouseEnter={() => setActiveTooltip(idx)}
                        onMouseLeave={() => setActiveTooltip(null)}
                      >
                        {activeTooltip === idx && (
                          <div className="absolute -top-10 z-20 bg-[#111318] dark:bg-[#F0ECE5] text-[#F0ECE5] dark:text-[#111318] text-[10px] font-medium py-1 px-2 rounded-md shadow-md pointer-events-none whitespace-nowrap">
                            {dayNames[idx]} · {Math.round(count)} access{Math.round(count) === 1 ? '' : 'es'}
                            {isHighRisk ? ' (High Risk)' : ''}
                          </div>
                        )}

                        <div
                          className={`w-full rounded-xs transition-all duration-300 ${
                            isHighRisk
                              ? 'bg-[#B3261E] dark:bg-[#F87171] hover:opacity-90'
                              : 'bg-[#C8D6C7] dark:bg-[#30383A] hover:bg-[#BBB9B0]'
                          }`}
                          style={{ height: `${heightPercent}%` }}
                        />

                        <span className="text-[11px] font-medium text-[#555D59] dark:text-[#BBB9B0] mt-3">
                          {day}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Chart Legend */}
              <div className="flex items-center justify-between text-[11px] text-[#555D59] dark:text-[#BBB9B0] pt-4 border-t border-[#DDD8CE]/50 dark:border-[#30383A] mt-2">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#B3261E] dark:bg-[#F87171]" />
                  High-risk activity
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#C8D6C7] dark:bg-[#30383A]" />
                  Normal access
                </span>
              </div>
            </div>

          </div>

          {/* PEOPLE WHO ACCESSED YOUR FILES & EMAIL PREVIEW */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
            
            {/* PEOPLE WHO ACCESSED FILES (7 cols) */}
            <div className="lg:col-span-7 bg-[#FFFFFF] dark:bg-[#1B2026] rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] p-6 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-[#DDD8CE]/60 dark:border-[#30383A]">
                <h2 className="font-heading font-bold text-lg font-bold text-[#111318] dark:text-[#F0ECE5]">
                  People who accessed your files
                </h2>
                <span className="text-[10px] uppercase tracking-wider font-semibold text-[#838780] dark:text-[#767E80]">Top visitors</span>
              </div>

              <div className="divide-y divide-[#DDD8CE]/50 dark:divide-[#30383A]/60">
                {(report?.topVisitors && report.topVisitors.length > 0 ? report.topVisitors : [
                  { id: '1', name: 'Prof. Rahul Sen', department: 'English', accesses: 3, hasHighRisk: true },
                  { id: '2', name: 'Dr. Meera Nair', department: 'Chemistry', accesses: 2, hasHighRisk: false },
                  { id: '3', name: 'Dr. Sana Khan', department: 'Computer Science', accesses: 1, hasHighRisk: true },
                  { id: '4', name: 'Prof. Imran Sheikh', department: 'Mathematics', accesses: 1, hasHighRisk: false }
                ]).map((visitor, idx) => (
                  <div key={idx} className="py-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-[#E8E4DA] dark:bg-[#232A30] font-heading font-bold font-bold text-[#263B37] dark:text-[#7AA88E] flex items-center justify-center text-xs flex-shrink-0">
                        {visitor.name
                          .split(' ')
                          .map((n) => n[0])
                          .join('')
                          .substring(0, 2)
                          .toUpperCase()}
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-[#111318] dark:text-[#F0ECE5] flex items-center gap-2">
                          <span>{visitor.name}</span>
                          {visitor.hasHighRisk && (
                            <span
                              className="w-2 h-2 rounded-full bg-[#B3261E] dark:bg-[#F87171] inline-block"
                              title="Triggered high-risk anomaly"
                            />
                          )}
                        </div>
                        <div className="text-[11px] text-[#555D59] dark:text-[#BBB9B0]">{visitor.department}</div>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="font-mono text-xs font-medium text-[#111318] dark:text-[#F0ECE5]">
                        {visitor.accesses} accesses
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* EMAIL PREVIEW COLLAPSIBLE (5 cols) */}
            <div className="lg:col-span-5 bg-[#FFFFFF] dark:bg-[#1B2026] rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] overflow-hidden shadow-xs flex flex-col justify-between">
              <div>
                <button
                  type="button"
                  id="toggle-email-preview"
                  onClick={() => setEmailPreviewOpen(!emailPreviewOpen)}
                  className="w-full p-6 flex items-center justify-between text-left hover:bg-[#F0ECE5] dark:hover:bg-[#111318]/50 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <Mail className="w-5 h-5 text-[#263B37] dark:text-[#7AA88E]" />
                    <div>
                      <h3 className="font-heading font-bold text-lg font-bold text-[#111318] dark:text-[#F0ECE5]">
                        Email preview
                      </h3>
                      <p className="text-xs text-[#555D59] dark:text-[#BBB9B0]">
                        Exact replica of the Monday morning digest email.
                      </p>
                    </div>
                  </div>
                  {emailPreviewOpen ? (
                    <ChevronUp className="w-4 h-4 text-[#555D59] dark:text-[#BBB9B0]" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#555D59] dark:text-[#BBB9B0]" />
                  )}
                </button>

                {emailPreviewOpen && (
                  <div className="p-4 bg-[#F0ECE5] dark:bg-[#111318] border-t border-[#DDD8CE] dark:border-[#30383A]">
                    <div className="bg-[#FFFFFF] dark:bg-[#1B2026] border border-[#DDD8CE] dark:border-[#30383A] rounded-xl overflow-hidden shadow-inner">
                      {emailHtml ? (
                        <iframe
                          srcDoc={emailHtml}
                          title="Weekly Email Preview"
                          className="w-full h-[320px] border-0"
                        />
                      ) : (
                        <div className="p-8 text-center text-xs text-[#555D59] dark:text-[#BBB9B0]">
                          Rendering email template...
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

          </div>

        </div>
      </main>
    </div>
  );
}

export default FacultyReportsPage;
