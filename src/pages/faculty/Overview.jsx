/**
 * TEACHER / FACULTY PERSONAL WORKSPACE OVERVIEW
 * Simple, calm, welcoming overview tailored exclusively to personal documents,
 * shared files, personal activity, notices, and direct shortcuts — zero institution-wide stats.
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
  Share2,
  LifeBuoy,
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell.jsx';
import { SupabaseStatusBanner } from '../../components/common/SupabaseStatusBanner.jsx';
import { Button } from '../../components/common/Button.jsx';
import { ShimmerText, NumberSubtleChange } from '../../components/transitions/index.jsx';
import { useAuthStore } from '../../shared/store/authStore.js';
import { apiClient } from '../../shared/api/client.js';

export function FacultyOverviewPage() {
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const [documents, setDocuments] = useState([]);
  const [sharedDocs, setSharedDocs] = useState([]);
  const [recentLogs, setRecentLogs] = useState([]);
  const [notices, setNotices] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [approvalRequired, setApprovalRequired] = useState(false);
  const [supabaseStatus, setSupabaseStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadWorkspace = async () => {
    setLoading(true);
    try {
      const [docsRes, sharedRes, auditRes, noticesRes, annRes, subRes] = await Promise.all([
        apiClient.get('/documents').catch(() => ({ data: { documents: [] } })),
        apiClient.get('/faculty/shared').catch(() => ({ data: { documents: [] } })),
        apiClient.get('/audit').catch(() => ({ data: { logs: [] } })),
        apiClient.get('/notices').catch(() => ({ data: { notices: [] } })),
        apiClient.get('/announcements').catch(() => ({ data: { announcements: [] } })),
        apiClient.get('/submissions').catch(() => ({ data: { submissions: [], approvalRequired: false } })),
      ]);

      const userEmail = (user?.email || '').toLowerCase();
      const myDocs = (docsRes.data?.documents || []).filter(
        (d) => d.ownerId === user?.id || (d.ownerEmail || '').toLowerCase() === userEmail
      );

      setDocuments(myDocs);
      setSharedDocs(sharedRes.data?.documents || []);
      setRecentLogs((auditRes.data?.logs || []).slice(0, 6));
      setNotices(noticesRes.data?.notices || []);
      setAnnouncements((annRes.data?.announcements || []).slice(0, 3));
      setSubmissions(subRes.data?.submissions || []);
      setApprovalRequired(Boolean(subRes.data?.approvalRequired));
      setSupabaseStatus(docsRes.data?.supabaseStatus || null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkspace();
  }, [user?.email]);

  const pendingNotices = notices.filter((n) => n.status === 'pending');
  const pendingSubmissions = submissions.filter((s) => s.status === 'pending' || s.status === 'changes_requested');
  const hasAttentionItems = pendingNotices.length > 0 || (approvalRequired && pendingSubmissions.length > 0);

  return (
    <AppShell role="faculty" title="Overview" breadcrumbs={['Overview']}>
      <div className="space-y-6">
        {/* WELCOME & UPLOAD CTA */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--ws-border)]">
          <div>
            <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[var(--ws-text)]">
              Welcome, {user?.name || 'Faculty Member'}
            </h1>
            <p className="text-sm text-[var(--ws-text-secondary)] mt-1">
              {[user?.designation, user?.department || 'Department'].filter(Boolean).join(' · ')} — Manage your personal documents, shared files, and notices cleanly.
            </p>
          </div>

          <Button variant="primary" onClick={() => navigate('/faculty/documents?upload=1')}>
            <Upload className="w-4 h-4 mr-1.5" />
            Upload Document
          </Button>
        </div>

        <SupabaseStatusBanner status={supabaseStatus} onRetry={loadWorkspace} />

        {/* PERSONAL QUICK ACTIONS */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/faculty/documents"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] hover:border-[var(--ws-accent)] text-xs font-medium text-[var(--ws-text)] transition-colors"
          >
            <FolderOpen className="w-3.5 h-3.5 text-[var(--ws-accent)]" />
            <span>View My Documents</span>
          </Link>
          <Link
            to="/faculty/shared"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] hover:border-[var(--ws-accent)] text-xs font-medium text-[var(--ws-text)] transition-colors"
          >
            <Share2 className="w-3.5 h-3.5 text-[var(--ws-accent)]" />
            <span>Shared With Me</span>
          </Link>
          {approvalRequired && (
            <Link
              to="/faculty/submissions"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] hover:border-[var(--ws-accent)] text-xs font-medium text-[var(--ws-text)] transition-colors"
            >
              <span>Check Submission Status</span>
            </Link>
          )}
          <Link
            to="/faculty/support"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] hover:border-[var(--ws-accent)] text-xs font-medium text-[var(--ws-text)] transition-colors"
          >
            <LifeBuoy className="w-3.5 h-3.5 text-[var(--ws-accent)]" />
            <span>Help &amp; Access Request</span>
          </Link>
        </div>

        {/* SAFETY STATUS BANNER */}
        <div
          className={`rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            hasAttentionItems
              ? 'bg-[var(--status-alert-bg)] border-[var(--status-alert-border)]'
              : 'bg-[var(--status-safe-bg)] border-[var(--status-safe-border)]'
          }`}
        >
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[var(--ws-surface)] border border-[var(--ws-border)] flex items-center justify-center flex-shrink-0">
              {hasAttentionItems ? (
                <AlertCircle className="w-5 h-5 text-[var(--status-alert-text)]" />
              ) : (
                <ShieldCheck className="w-5 h-5 text-[var(--status-safe-text)]" />
              )}
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[var(--ws-text)]">
                {pendingNotices.length > 0
                  ? `${pendingNotices.length} notice(s) await your confirmation`
                  : approvalRequired && pendingSubmissions.length > 0
                  ? `${pendingSubmissions.length} submission(s) in review`
                  : 'Your documents are safe'}
              </h2>
              <p className="text-xs text-[var(--ws-text-secondary)] mt-0.5">
                {hasAttentionItems
                  ? 'Open Notices or Submissions to review the latest updates.'
                  : 'No unusual access or unrecognized activity has been detected on your files.'}
              </p>
            </div>
          </div>

          {pendingNotices.length > 0 && (
            <Link
              to="/faculty/notices"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C96A4B] hover:bg-[#B45A3D] text-white text-xs font-semibold flex-shrink-0"
            >
              <span>Review Notices</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        {/* 3 OR 4 PERSONAL SUMMARY CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link to="/faculty/documents" className="bg-[var(--ws-surface)] border border-[var(--ws-border)] hover:border-[var(--ws-accent)] rounded-2xl p-5 space-y-1.5 transition-colors">
            <div className="flex items-center justify-between text-xs text-[var(--ws-text-secondary)]">
              <span>My Documents</span>
              <FileText className="w-4 h-4 text-[var(--ws-accent)]" />
            </div>
            <div className="text-3xl font-editorial font-medium text-[var(--ws-text)]">
              <NumberSubtleChange value={documents.length} />
            </div>
            <p className="text-xs text-[var(--ws-text-muted)]">Stored privately in your vault</p>
          </Link>

          <Link to="/faculty/shared" className="bg-[var(--ws-surface)] border border-[var(--ws-border)] hover:border-[var(--ws-accent)] rounded-2xl p-5 space-y-1.5 transition-colors">
            <div className="flex items-center justify-between text-xs text-[var(--ws-text-secondary)]">
              <span>Shared With Me</span>
              <Share2 className="w-4 h-4 text-[var(--ws-accent)]" />
            </div>
            <div className="text-3xl font-editorial font-medium text-[var(--ws-text)]">
              <NumberSubtleChange value={sharedDocs.length} />
            </div>
            <p className="text-xs text-[var(--ws-text-muted)]">Files shared by colleagues</p>
          </Link>

          <Link to="/faculty/access-history" className="bg-[var(--ws-surface)] border border-[var(--ws-border)] hover:border-[var(--ws-accent)] rounded-2xl p-5 space-y-1.5 transition-colors">
            <div className="flex items-center justify-between text-xs text-[var(--ws-text-secondary)]">
              <span>My Recent Activity</span>
              <Clock className="w-4 h-4 text-[var(--ws-accent)]" />
            </div>
            <div className="text-3xl font-editorial font-medium text-[var(--ws-text)]">
              <NumberSubtleChange value={recentLogs.length} />
            </div>
            <p className="text-xs text-[var(--ws-text-muted)]">Personal uploads &amp; file opens</p>
          </Link>

          <Link
            to={approvalRequired ? '/faculty/submissions' : '/faculty/notices'}
            className="bg-[var(--ws-surface)] border border-[var(--ws-border)] hover:border-[var(--ws-accent)] rounded-2xl p-5 space-y-1.5 transition-colors"
          >
            <div className="flex items-center justify-between text-xs text-[var(--ws-text-secondary)]">
              <span>{approvalRequired ? 'Pending Submissions' : 'Security Notices'}</span>
              <Bell className="w-4 h-4 text-[#C96A4B]" />
            </div>
            <div className="text-3xl font-editorial font-medium text-[var(--ws-text)]">
              <NumberSubtleChange value={approvalRequired ? pendingSubmissions.length : pendingNotices.length} />
            </div>
            <p className="text-xs text-[var(--ws-text-muted)]">
              {(approvalRequired ? pendingSubmissions.length : pendingNotices.length) === 0
                ? 'Nothing needs your attention'
                : 'Awaiting review'}
            </p>
          </Link>
        </div>

        {/* MAIN TWO-COLUMN OVERVIEW */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--ws-border)]">
              <div>
                <h2 className="font-editorial text-xl font-medium text-[var(--ws-text)]">My recent documents</h2>
                <p className="text-xs text-[var(--ws-text-secondary)] mt-0.5">Files you uploaded or manage</p>
              </div>
              <Link to="/faculty/documents" className="text-xs font-semibold text-[var(--ws-accent)] hover:underline">
                View all
              </Link>
            </div>

            {loading ? (
              <div className="py-10 text-center text-xs">
                <ShimmerText text="Loading your documents..." />
              </div>
            ) : documents.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <FolderOpen className="w-8 h-8 mx-auto text-[var(--ws-text-muted)]" />
                <div className="text-sm font-medium text-[var(--ws-text)]">No documents uploaded yet</div>
                <p className="text-xs text-[var(--ws-text-secondary)] max-w-xs mx-auto">
                  Upload your first exam paper, syllabus, or research draft to organize and protect it.
                </p>
                <Button variant="primary" size="small" onClick={() => navigate('/faculty/documents?upload=1')}>
                  Upload a Document
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-[var(--ws-border)]">
                {documents.slice(0, 5).map((doc) => (
                  <div
                    key={doc.id}
                    onClick={() => navigate(`/faculty/documents?q=${encodeURIComponent(doc.title)}`)}
                    className="py-3 flex items-center justify-between gap-4 hover:bg-[var(--ws-surface-alt)] px-2 rounded-lg cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-[var(--ws-accent-soft)] text-[var(--ws-accent)] flex items-center justify-center flex-shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[var(--ws-text)] truncate">{doc.title}</div>
                        <div className="text-xs text-[var(--ws-text-secondary)]">
                          {doc.category} · {doc.accessLevel}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs text-[var(--ws-text-muted)] flex-shrink-0">{doc.uploadDate}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div className="bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[var(--ws-border)]">
                <h2 className="font-editorial text-xl font-medium text-[var(--ws-text)]">My recent activity</h2>
                <Link to="/faculty/access-history" className="text-xs font-semibold text-[var(--ws-accent)] hover:underline">
                  Full log
                </Link>
              </div>

              {recentLogs.length === 0 ? (
                <p className="text-xs text-[var(--ws-text-secondary)] py-4">No recent personal activity recorded yet.</p>
              ) : (
                <div className="space-y-3">
                  {recentLogs.slice(0, 4).map((log) => (
                    <div key={log.id} className="flex items-start justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <div className="font-medium text-[var(--ws-text)] truncate">
                          {log.action}: {log.item}
                        </div>
                        <div className="text-[var(--ws-text-secondary)]">{log.outcome}</div>
                      </div>
                      <span className="text-[11px] text-[var(--ws-text-muted)] whitespace-nowrap">{log.time}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {announcements.length > 0 && (
              <div className="bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[var(--ws-text)]">Department notices</h3>
                  <Link to="/faculty/notices" className="text-xs font-medium text-[var(--ws-accent)] hover:underline">
                    View all
                  </Link>
                </div>
                {announcements.map((a) => (
                  <div key={a.id} className="p-3 rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] text-xs space-y-1">
                    <div className="font-semibold text-[var(--ws-text)]">{a.title}</div>
                    <p className="text-[var(--ws-text-secondary)] line-clamp-2">{a.body}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] rounded-2xl p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[var(--ws-text)]">Weekly personal report</h3>
                <CheckCircle2 className="w-4 h-4 text-[var(--ws-accent)]" />
              </div>
              <p className="text-xs text-[var(--ws-text-secondary)] leading-relaxed">
                See a plain-language summary of activity on your documents this week.
              </p>
              <Link
                to="/faculty/reports"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ws-accent)] hover:underline pt-1"
              >
                <span>Open My Reports</span>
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
