/**
 * TEACHER / FACULTY OVERVIEW — Theme C (Warm Editorial)
 * Designed for non-technical teachers: answers
 * 1. Are my documents safe?
 * 2. What documents do I have?
 * 3. Has anything important happened?
 * 4. Do I need to do something?
 */

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileText,
  Upload,
  CheckCircle2,
  AlertCircle,
  Clock,
  Bell,
  ArrowRight,
  FolderOpen,
  ShieldCheck,
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell.jsx';
import { SupabaseStatusBanner } from '../../components/common/SupabaseStatusBanner.jsx';
import { ShimmerText, NumberSubtleChange } from '../../components/transitions/index.jsx';
import { useAuthStore } from '../../shared/store/authStore.js';
import { apiClient } from '../../shared/api/client.js';

export function FacultyOverviewPage() {
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const [documents, setDocuments] = useState([]);
  const [recentLogs, setRecentLogs] = useState([]);
  const [notices, setNotices] = useState([]);
  const [supabaseStatus, setSupabaseStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadWorkspace = async () => {
    setLoading(true);
    try {
      const [docsRes, auditRes, noticesRes] = await Promise.all([
        apiClient.get('/documents').catch(() => ({ data: { documents: [] } })),
        apiClient.get('/audit').catch(() => ({ data: { logs: [] } })),
        apiClient.get('/notices').catch(() => ({ data: { notices: [] } })),
      ]);

      setDocuments(docsRes.data?.documents || []);
      setRecentLogs((auditRes.data?.logs || []).slice(0, 6));
      setNotices(noticesRes.data?.notices || []);

      if (docsRes.data?.supabaseStatus) {
        setSupabaseStatus(docsRes.data.supabaseStatus);
      } else {
        setSupabaseStatus(null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkspace();
  }, []);

  const pendingNotices = notices.filter((n) => n.status === 'pending');
  const recentOpenCount = recentLogs.length;
  const hasAttentionItems = pendingNotices.length > 0;

  return (
    <AppShell role="faculty" title="Overview" breadcrumbs={['Overview']}>
      <div className="space-y-6">
        {/* TOP HEADER + UPLOAD CTA */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E5DDD0]">
          <div>
            <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[#353528]">
              Document workspace
            </h1>
            <p className="text-sm text-[#716F5C] mt-1">
              {user?.department || 'Department'} · Check your files, recent openings, and notices at a glance.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/faculty/documents?upload=1')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#68744E] hover:bg-[#56603F] text-white text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Upload a Document</span>
            </button>
          </div>
        </div>

        <SupabaseStatusBanner status={supabaseStatus} onRetry={loadWorkspace} />

        {/* SAFETY STATUS SUMMARY */}
        <div
          className={`rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            hasAttentionItems
              ? 'bg-[#FAEBE6]/70 border-[#C96A4B]/35'
              : 'bg-[#E9EBDD]/70 border-[#68744E]/25'
          }`}
        >
          <div className="flex items-start gap-3.5">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                hasAttentionItems
                  ? 'bg-[#FFFCF6] text-[#C96A4B]'
                  : 'bg-[#FFFCF6] text-[#68744E]'
              }`}
            >
              {hasAttentionItems ? (
                <AlertCircle className="w-5 h-5" />
              ) : (
                <ShieldCheck className="w-5 h-5" />
              )}
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#353528]">
                {hasAttentionItems
                  ? `${pendingNotices.length} security ${pendingNotices.length === 1 ? 'notice needs' : 'notices need'} your review`
                  : 'Your documents are safe'}
              </h2>
              <p className="text-xs text-[#716F5C] mt-0.5">
                {hasAttentionItems
                  ? 'Please review the pending items below to confirm recent activity.'
                  : 'No unusual file activity or unrecognized sign-ins have been detected.'}
              </p>
            </div>
          </div>

          {hasAttentionItems && (
            <Link
              to="/faculty/notices"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C96A4B] hover:bg-[#B45A3D] text-white text-xs font-semibold flex-shrink-0"
            >
              <span>Review Notices</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        {/* 3 SIMPLE SUMMARY CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl p-5 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[#716F5C]">
              <span>My Documents</span>
              <FileText className="w-4 h-4 text-[#68744E]" />
            </div>
            <div className="text-3xl font-editorial font-medium text-[#353528]">
              <NumberSubtleChange value={documents.length} />
            </div>
            <p className="text-xs text-[#928A79]">Stored privately in your workspace</p>
          </div>

          <div className="bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl p-5 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[#716F5C]">
              <span>Recent Activity</span>
              <Clock className="w-4 h-4 text-[#68744E]" />
            </div>
            <div className="text-3xl font-editorial font-medium text-[#353528]">
              <NumberSubtleChange value={recentOpenCount} />
            </div>
            <p className="text-xs text-[#928A79]">Recent openings, uploads &amp; updates</p>
          </div>

          <div className="bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl p-5 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[#716F5C]">
              <span>Pending Actions</span>
              <Bell className="w-4 h-4 text-[#C96A4B]" />
            </div>
            <div className="text-3xl font-editorial font-medium text-[#353528]">
              <NumberSubtleChange value={pendingNotices.length} />
            </div>
            <p className="text-xs text-[#928A79]">
              {pendingNotices.length === 0 ? 'Nothing needs your attention' : 'Waiting for your confirmation'}
            </p>
          </div>
        </div>

        {/* MAIN TWO-COLUMN OVERVIEW */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* MY DOCUMENTS (7 cols) */}
          <div className="lg:col-span-7 bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5DDD0]">
              <div>
                <h2 className="font-editorial text-xl font-medium text-[#353528]">My documents</h2>
                <p className="text-xs text-[#716F5C] mt-0.5">Recently added or updated files</p>
              </div>
              <Link
                to="/faculty/documents"
                className="text-xs font-semibold text-[#68744E] hover:underline"
              >
                View all
              </Link>
            </div>

            {loading ? (
              <div className="py-10 text-center text-xs">
                <ShimmerText text="Loading your documents..." />
              </div>
            ) : documents.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <FolderOpen className="w-8 h-8 mx-auto text-[#928A79]" />
                <div className="text-sm font-medium text-[#353528]">No documents uploaded yet</div>
                <p className="text-xs text-[#716F5C] max-w-xs mx-auto">
                  Upload your first exam paper, syllabus, or research draft to organize and protect it.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/faculty/documents?upload=1')}
                  className="px-4 py-2 rounded-xl bg-[#68744E] hover:bg-[#56603F] text-white text-xs font-semibold cursor-pointer"
                >
                  Upload a Document
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#E5DDD0]">
                {documents.slice(0, 5).map((doc) => (
                  <div
                    key={doc.id}
                    onClick={() => navigate(`/faculty/documents?q=${encodeURIComponent(doc.title)}`)}
                    className="py-3 flex items-center justify-between gap-4 hover:bg-[#F9F6EF] px-2 rounded-lg cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-[#E9EBDD] text-[#68744E] flex items-center justify-center flex-shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#353528] truncate">{doc.title}</div>
                        <div className="text-xs text-[#716F5C]">
                          {doc.category} · {doc.accessLevel}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs text-[#928A79] flex-shrink-0">{doc.uploadDate}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* RECENT ACTIVITY & NOTICES (5 cols) */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#E5DDD0]">
                <h2 className="font-editorial text-xl font-medium text-[#353528]">
                  What happened recently
                </h2>
                <Link to="/faculty/access-history" className="text-xs font-semibold text-[#68744E] hover:underline">
                  Full log
                </Link>
              </div>

              {recentLogs.length === 0 ? (
                <p className="text-xs text-[#716F5C] py-4">
                  No recent activity recorded yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {recentLogs.slice(0, 4).map((log) => (
                    <div key={log.id} className="flex items-start justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <div className="font-medium text-[#353528] truncate">
                          {log.action}: {log.item}
                        </div>
                        <div className="text-[#716F5C]">{log.user}</div>
                      </div>
                      <span className="text-[11px] text-[#928A79] whitespace-nowrap">{log.time}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-[#F9F6EF] border border-[#E5DDD0] rounded-2xl p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#353528]">Weekly activity report</h3>
                <CheckCircle2 className="w-4 h-4 text-[#68744E]" />
              </div>
              <p className="text-xs text-[#716F5C] leading-relaxed">
                See a plain-language summary of who opened your files this week.
              </p>
              <Link
                to="/faculty/reports"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#68744E] hover:underline pt-1"
              >
                <span>Open Weekly Report</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

export default FacultyOverviewPage;
