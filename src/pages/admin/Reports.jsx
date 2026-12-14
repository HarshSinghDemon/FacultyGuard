/**
 * ADMINISTRATOR WEEKLY AUDIT REPORT — Theme C (Warm Editorial)
 * Real institutional weekly summary from /api/reports/weekly, plain-English overview
 * with expandable administrator technical breakdown, honest comparison baseline, PDF print & email dispatch.
 */

import React, { useEffect, useState } from 'react';
import {
  Download,
  Mail,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  FileText,
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell.jsx';
import { SupabaseStatusBanner } from '../../components/common/SupabaseStatusBanner.jsx';
import { ShimmerText } from '../../components/transitions/index.jsx';
import { apiClient } from '../../shared/api/client.js';

export function AdminReportsPage() {
  const [weekOffset, setWeekOffset] = useState(0);
  const [report, setReport] = useState(null);
  const [supabaseStatus, setSupabaseStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [showTechnical, setShowTechnical] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadReport = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get(`/reports/weekly?weekOffset=${weekOffset}`);
      if (res.data?.report) setReport(res.data.report);
      if (res.data?.storageUnavailable && res.data?.supabaseStatus) {
        setSupabaseStatus(res.data.supabaseStatus);
      } else {
        setSupabaseStatus(null);
      }
    } catch {
      setFeedback({ type: 'error', text: 'Unable to load institutional weekly report.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, [weekOffset]);

  const handleSendReport = async () => {
    setIsSending(true);
    setFeedback(null);
    try {
      const res = await apiClient.post('/reports/weekly/send');
      setFeedback({
        type: 'success',
        text: res.data?.message || 'Institutional weekly report dispatched.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Email provider is not configured.',
      });
    } finally {
      setIsSending(false);
    }
  };

  const dayShort = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const dailyCounts = report?.dailyCounts || [0, 0, 0, 0, 0, 0, 0];
  const dailyHighRisk = report?.dailyHighRisk || [false, false, false, false, false, false, false];
  const maxDayCount = Math.max(...dailyCounts, 1);

  return (
    <AppShell role="admin" title="Weekly Report" breadcrumbs={['Weekly Report']}>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#E5DDD0]">
          <div>
            <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[#353528]">
              Weekly audit report
            </h1>
            <p className="text-sm text-[#716F5C] mt-1">
              Institutional security digest for{' '}
              <span className="font-medium text-[#353528]">{report?.weekRange || 'Current week'}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 print:hidden">
            <select
              value={weekOffset}
              onChange={(e) => setWeekOffset(Number(e.target.value))}
              className="px-3.5 py-2 rounded-xl border border-[#E5DDD0] bg-[#FFFCF6] text-xs font-medium text-[#353528]"
            >
              <option value={0}>This week</option>
              <option value={1}>Last week</option>
              <option value={2}>2 weeks ago</option>
              <option value={3}>3 weeks ago</option>
            </select>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E5DDD0] bg-[#FFFCF6] hover:bg-[#F9F6EF] text-xs font-medium text-[#353528] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF</span>
            </button>

            <button
              type="button"
              onClick={handleSendReport}
              disabled={isSending}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#68744E] hover:bg-[#56603F] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>{isSending ? 'Sending...' : 'Email report'}</span>
            </button>
          </div>
        </div>

        <SupabaseStatusBanner status={supabaseStatus} onRetry={loadReport} />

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

        {loading ? (
          <div className="p-12 text-center bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl text-xs">
            <ShimmerText text="Compiling institutional weekly summary..." />
          </div>
        ) : (
          <>
            <div className="rounded-2xl border border-[#E5DDD0] bg-[#F9F6EF] p-5 space-y-1">
              <div className="text-sm font-semibold text-[#353528]">{report?.plainSummary}</div>
              <p className="text-xs text-[#716F5C]">
                Recommended next step: {report?.recommendedNextStep}
              </p>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Total file opens', metric: report?.metrics?.totalAccesses },
                { label: 'Active faculty & staff', metric: report?.metrics?.uniqueVisitors },
                { label: 'Items needing attention', metric: report?.metrics?.highRiskEvents, alert: true },
                { label: 'Documents opened', metric: report?.metrics?.documentsTouched },
              ].map((card, idx) => (
                <div key={idx} className="bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl p-5 space-y-2">
                  <div className="text-xs text-[#716F5C]">{card.label}</div>
                  <div
                    className={`font-editorial text-4xl font-medium ${
                      card.alert && (card.metric?.value || 0) > 0 ? 'text-[#C96A4B]' : 'text-[#353528]'
                    }`}
                  >
                    {card.metric?.value ?? 0}
                  </div>
                  <div className="text-[11px] text-[#928A79]">
                    {card.metric?.comparisonLabel || 'No prior week baseline'}
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl p-6 space-y-4">
                <h2 className="font-editorial text-xl font-medium text-[#353528]">
                  Most accessed documents
                </h2>
                {!report?.topDocuments || report.topDocuments.length === 0 ? (
                  <p className="text-xs text-[#716F5C] py-6">
                    No document openings were recorded during this week.
                  </p>
                ) : (
                  <div className="divide-y divide-[#E5DDD0]">
                    {report.topDocuments.map((doc) => (
                      <div key={doc.id} className="py-3 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FileText className="w-4 h-4 text-[#68744E] flex-shrink-0" />
                          <span className="text-sm text-[#353528] truncate">{doc.title}</span>
                        </div>
                        <span className="text-xs font-medium text-[#716F5C] flex-shrink-0">
                          {doc.accesses} {doc.accesses === 1 ? 'open' : 'opens'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl p-6 flex flex-col justify-between space-y-4">
                <div>
                  <h2 className="font-editorial text-xl font-medium text-[#353528]">
                    Activity by day
                  </h2>
                  <p className="text-xs text-[#716F5C] mt-0.5">
                    Terracotta bars indicate days with flagged activity.
                  </p>
                </div>

                <div className="grid grid-cols-7 gap-3 items-end h-44 pt-4">
                  {dayShort.map((day, i) => {
                    const count = dailyCounts[i] || 0;
                    const heightPercent = count === 0 ? 8 : Math.max(16, Math.round((count / maxDayCount) * 100));
                    const hasRisk = Boolean(dailyHighRisk[i]);
                    return (
                      <div key={day} className="flex flex-col items-center gap-2 h-full justify-end">
                        <span className="text-[10px] font-mono text-[#928A79]">
                          {count > 0 ? count : ''}
                        </span>
                        <div className="w-full flex items-end justify-center h-28">
                          <div
                            style={{ height: `${heightPercent}%` }}
                            className={`w-full max-w-[30px] rounded-t-md ${
                              hasRisk ? 'bg-[#C96A4B]' : count > 0 ? 'bg-[#68744E]' : 'bg-[#E9EBDD]'
                            }`}
                          />
                        </div>
                        <span className="text-[11px] font-medium text-[#716F5C]">{day}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* EXPANDABLE ADMIN TECHNICAL DETAILS */}
            <div className="bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl overflow-hidden print:hidden">
              <button
                type="button"
                onClick={() => setShowTechnical((p) => !p)}
                className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-[#F9F6EF]/60 cursor-pointer"
              >
                <div>
                  <div className="text-sm font-semibold text-[#353528]">
                    Administrator technical breakdown
                  </div>
                  <div className="text-xs text-[#716F5C]">
                    Inspect risk scoring weights and raw flagged indicators for this week.
                  </div>
                </div>
                {showTechnical ? (
                  <ChevronUp className="w-4 h-4 text-[#716F5C]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#716F5C]" />
                )}
              </button>

              {showTechnical && (
                <div className="px-6 pb-6 pt-2 border-t border-[#E5DDD0] space-y-3">
                  {!report?.notices || report.notices.length === 0 ? (
                    <p className="text-xs text-[#716F5C]">
                      No flagged technical anomaly traces recorded in this period.
                    </p>
                  ) : (
                    report.notices.map((n, i) => (
                      <div
                        key={i}
                        className="p-4 rounded-xl bg-[#F9F6EF] border border-[#E5DDD0] space-y-1 text-xs"
                      >
                        <div className="font-semibold text-[#353528]">{n.headline || n.summary}</div>
                        <div className="font-mono text-[11px] text-[#716F5C]">
                          {n.technicalExplanation || 'No raw telemetry payload stored for this item.'}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
