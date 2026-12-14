/**
 * FACULTY WEEKLY REPORT PAGE — Theme C (Warm Editorial)
 * Plain English for teachers, real calculated data from /api/reports/weekly,
 * honest baseline labels (no NaN / Infinity / fabricated numbers), PDF print, and email send.
 */

import React, { useState, useEffect } from 'react';
import { Download, Mail, CheckCircle2, AlertCircle, FileText } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell.jsx';
import { SupabaseStatusBanner } from '../../components/common/SupabaseStatusBanner.jsx';
import { ShimmerText } from '../../components/transitions/index.jsx';
import { apiClient } from '../../shared/api/client.js';

export function FacultyReportsPage() {
  const [weekOffset, setWeekOffset] = useState(0);
  const [report, setReport] = useState(null);
  const [supabaseStatus, setSupabaseStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [notificationMsg, setNotificationMsg] = useState(null);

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
      setNotificationMsg({ type: 'error', text: 'Unable to load weekly report.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, [weekOffset]);

  const handleSendReportNow = async () => {
    setIsSending(true);
    setNotificationMsg(null);
    try {
      const res = await apiClient.post('/reports/weekly/send');
      setNotificationMsg({
        type: 'success',
        text: res.data?.message || 'Weekly report sent to your email.',
      });
    } catch (err) {
      setNotificationMsg({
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
    <AppShell role="faculty" title="Weekly Report" breadcrumbs={['Weekly Report']}>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#E5DDD0]">
          <div>
            <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[#353528]">
              Weekly report
            </h1>
            <p className="text-sm text-[#716F5C] mt-1">
              Activity summary for{' '}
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
              onClick={handleSendReportNow}
              disabled={isSending}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#68744E] hover:bg-[#56603F] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>{isSending ? 'Sending...' : 'Email this report'}</span>
            </button>
          </div>
        </div>

        <SupabaseStatusBanner status={supabaseStatus} onRetry={loadReport} />

        {notificationMsg && (
          <div
            className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
              notificationMsg.type === 'success'
                ? 'bg-[#E9EBDD] border-[#68744E]/25 text-[#445B3C]'
                : 'bg-[#FAEBE6] border-[#C96A4B]/30 text-[#A84E32]'
            }`}
          >
            {notificationMsg.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span>{notificationMsg.text}</span>
          </div>
        )}

        {loading ? (
          <div className="p-12 text-center bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl text-xs">
            <ShimmerText text="Preparing your weekly summary..." />
          </div>
        ) : (
          <>
            {/* PLAIN-ENGLISH SUMMARY BANNER */}
            <div className="rounded-2xl border border-[#E5DDD0] bg-[#F9F6EF] p-5 space-y-1">
              <div className="text-sm font-semibold text-[#353528]">{report?.plainSummary}</div>
              <p className="text-xs text-[#716F5C]">
                Recommended next step: {report?.recommendedNextStep}
              </p>
            </div>

            {/* 4 SUMMARY CARDS */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Total file opens', metric: report?.metrics?.totalAccesses },
                { label: 'People who opened files', metric: report?.metrics?.uniqueVisitors },
                { label: 'Items needing attention', metric: report?.metrics?.highRiskEvents, alert: true },
                { label: 'Documents opened', metric: report?.metrics?.documentsTouched },
              ].map((card, i) => (
                <div key={i} className="bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl p-5 space-y-2">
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
              {/* DOCUMENTS ACCESSED */}
              <div className="lg:col-span-7 bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl p-6 space-y-4">
                <h2 className="font-editorial text-xl font-medium text-[#353528]">
                  Documents accessed
                </h2>

                {!report?.topDocuments || report.topDocuments.length === 0 ? (
                  <p className="text-xs text-[#716F5C] py-6">
                    No document openings were recorded during this period.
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

              {/* DAILY ACTIVITY CHART */}
              <div className="lg:col-span-5 bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl p-6 flex flex-col justify-between space-y-4">
                <div>
                  <h2 className="font-editorial text-xl font-medium text-[#353528]">
                    Activity by day
                  </h2>
                  <p className="text-xs text-[#716F5C] mt-0.5">
                    Terracotta bars show days with unusual activity.
                  </p>
                </div>

                <div className="h-44 flex items-end justify-between gap-3 pt-4">
                  {dayShort.map((day, idx) => {
                    const count = dailyCounts[idx] || 0;
                    const heightPct = count > 0 ? Math.max(14, Math.round((count / maxDayCount) * 100)) : 6;
                    const flagged = dailyHighRisk[idx];
                    return (
                      <div key={day} className="flex-1 flex flex-col items-center h-full justify-end">
                        <div className="text-[10px] text-[#928A79] mb-1">{count > 0 ? count : ''}</div>
                        <div
                          className={`w-full rounded-sm ${
                            flagged
                              ? 'bg-[#C96A4B]'
                              : count > 0
                              ? 'bg-[#9BA582]'
                              : 'bg-[#E5DDD0]'
                          }`}
                          style={{ height: `${heightPct}%` }}
                          title={`${day}: ${count} accesses`}
                        />
                        <span className="text-[11px] text-[#716F5C] mt-2">{day}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* ITEMS NEEDING ATTENTION */}
            {report?.notices && report.notices.length > 0 && (
              <div className="bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl p-6 space-y-3">
                <h2 className="font-editorial text-xl font-medium text-[#353528]">
                  Unusual activity explained
                </h2>
                <div className="space-y-2.5">
                  {report.notices.map((n) => (
                    <div key={n.id} className="p-4 rounded-xl bg-[#F9F6EF] border border-[#E5DDD0] space-y-1">
                      <div className="text-sm font-medium text-[#353528]">{n.document}</div>
                      <p className="text-xs text-[#716F5C]">{n.plainExplanation}</p>
                      <p className="text-xs text-[#68744E] font-medium">Next: {n.recommendedAction}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}

export default FacultyReportsPage;
