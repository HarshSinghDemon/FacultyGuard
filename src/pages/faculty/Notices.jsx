/**
 * FACULTY SECURITY NOTICES & DEPARTMENT ANNOUNCEMENTS PAGE
 * Displays personal sign-in/file security notices (/api/notices) and institutional/department
 * announcements (/api/announcements) with mark-as-read & expected/unfamiliar responses.
 */

import React, { useState, useEffect } from 'react';
import { Bell, Megaphone, CheckCircle2, AlertCircle, ShieldCheck } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell.jsx';
import { SupabaseStatusBanner } from '../../components/common/SupabaseStatusBanner.jsx';
import { Button } from '../../components/common/Button.jsx';
import { ShimmerText } from '../../components/transitions/index.jsx';
import { apiClient } from '../../shared/api/client.js';

export function FacultyNoticesPage() {
  const [notices, setNotices] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [supabaseStatus, setSupabaseStatus] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const loadNotices = async () => {
    setLoading(true);
    try {
      const [noticeRes, annRes] = await Promise.all([
        apiClient.get('/notices').catch(() => ({ data: { notices: [] } })),
        apiClient.get('/announcements').catch(() => ({ data: { announcements: [] } })),
      ]);
      setNotices(noticeRes.data?.notices || []);
      setAnnouncements(annRes.data?.announcements || []);
      setSupabaseStatus(noticeRes.data?.storageUnavailable ? noticeRes.data.supabaseStatus : null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotices();
  }, []);

  const handleRespond = async (id, confirmed) => {
    try {
      await apiClient.post(`/notices/${id}/respond`, { confirmed });
      setNotices((prev) =>
        prev.map((n) =>
          n.id === id ? { ...n, status: confirmed ? 'confirmed_by_user' : 'flagged_unauthorized' } : n
        )
      );
      setFeedback({
        type: 'success',
        text: confirmed
          ? 'Thank you. We recorded that this activity was expected.'
          : 'Reported to your administrator for immediate review.',
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Unable to submit your response.' });
    }
  };

  const handleMarkRead = async (id) => {
    try {
      await apiClient.post(`/announcements/${id}/read`);
      setAnnouncements((prev) => prev.map((a) => (a.id === id ? { ...a, isRead: true } : a)));
    } catch {
      // Ignore
    }
  };

  return (
    <AppShell role="faculty" title="Security Notices" breadcrumbs={['Notices']}>
      <div className="max-w-4xl space-y-6">
        <div className="pb-4 border-b border-[var(--ws-border)]">
          <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[var(--ws-text)]">
            Security notices &amp; announcements
          </h1>
          <p className="text-sm text-[var(--ws-text-secondary)] mt-1">
            Confirm personal file or sign-in notices and read official institutional updates.
          </p>
        </div>

        <SupabaseStatusBanner status={supabaseStatus} onRetry={loadNotices} />

        {feedback && (
          <div
            className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
              feedback.type === 'success'
                ? 'bg-[var(--status-safe-bg)] border-[var(--status-safe-border)] text-[var(--status-safe-text)]'
                : 'bg-[var(--status-alert-bg)] border-[var(--status-alert-border)] text-[var(--status-alert-text)]'
            }`}
          >
            {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span>{feedback.text}</span>
          </div>
        )}

        {announcements.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--ws-text-muted)]">
              Department &amp; Institutional Announcements
            </h2>
            {announcements.map((a) => (
              <div
                key={a.id}
                className="p-5 rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-[var(--ws-accent-soft)] text-[var(--ws-accent)] flex items-center justify-center flex-shrink-0">
                    <Megaphone className="w-4 h-4" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[var(--ws-text)]">{a.title}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] text-[var(--ws-text-secondary)]">
                        {a.scope === 'institution' ? 'Institution' : a.department}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--ws-text-secondary)] leading-relaxed">{a.body}</p>
                  </div>
                </div>
                {!a.isRead ? (
                  <Button variant="secondary" size="small" onClick={() => handleMarkRead(a.id)}>
                    Mark read
                  </Button>
                ) : (
                  <span className="text-xs text-[var(--status-safe-text)] font-medium">Read</span>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--ws-text-muted)]">
            Personal Activity &amp; Review Notices
          </h2>
          {loading ? (
            <div className="p-10 text-center bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-2xl text-xs">
              <ShimmerText text="Checking your notices..." />
            </div>
          ) : notices.length === 0 ? (
            <div className="p-10 text-center bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-2xl space-y-2">
              <ShieldCheck className="w-8 h-8 mx-auto text-[var(--ws-accent)]" />
              <div className="text-sm font-medium text-[var(--ws-text)]">All caught up</div>
              <p className="text-xs text-[var(--ws-text-secondary)]">
                You have no security notices waiting for a response.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {notices.map((notice) => (
                <div
                  key={notice.id}
                  className="p-5 rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-xl bg-[var(--status-warn-bg)] text-[var(--status-warn-text)] flex items-center justify-center flex-shrink-0">
                      <Bell className="w-4 h-4" />
                    </div>
                    <div className="space-y-1">
                      <div className="text-sm font-semibold text-[var(--ws-text)]">{notice.title}</div>
                      <p className="text-xs text-[var(--ws-text-secondary)] leading-relaxed">{notice.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    {notice.status === 'pending' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleRespond(notice.id, false)}
                          className="px-3.5 py-2 rounded-xl border border-[var(--status-alert-border)] text-[var(--status-alert-text)] hover:bg-[var(--status-alert-bg)] text-xs font-medium cursor-pointer"
                        >
                          Not me
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRespond(notice.id, true)}
                          className="px-4 py-2 rounded-xl bg-[var(--ws-accent)] hover:bg-[var(--ws-accent-hover)] text-[var(--ws-accent-fg)] text-xs font-semibold cursor-pointer"
                        >
                          Yes, that was me
                        </button>
                      </>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--status-safe-bg)] text-[var(--status-safe-text)] text-xs font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{notice.status === 'confirmed_by_user' ? 'Confirmed' : 'Reported'}</span>
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}

export default FacultyNoticesPage;
