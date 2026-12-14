/**
 * FACULTY SECURITY NOTICES PAGE — Theme C (Warm Editorial)
 * Plain-language notices loaded from /api/notices.
 */

import React, { useState, useEffect } from 'react';
import { Bell, CheckCircle2, AlertCircle, ShieldCheck } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell.jsx';
import { SupabaseStatusBanner } from '../../components/common/SupabaseStatusBanner.jsx';
import { ShimmerText } from '../../components/transitions/index.jsx';
import { apiClient } from '../../shared/api/client.js';

export function FacultyNoticesPage() {
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [supabaseStatus, setSupabaseStatus] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const loadNotices = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/notices');
      setNotices(res.data?.notices || []);
      if (res.data?.storageUnavailable && res.data?.supabaseStatus) {
        setSupabaseStatus(res.data.supabaseStatus);
      } else {
        setSupabaseStatus(null);
      }
    } catch {
      setNotices([]);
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
          n.id === id
            ? { ...n, status: confirmed ? 'confirmed_by_user' : 'flagged_unauthorized' }
            : n
        )
      );
      setFeedback({
        type: 'success',
        text: confirmed
          ? 'Thank you. We recorded that this activity was expected.'
          : 'Reported to your administrator for immediate review.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Unable to submit your response.',
      });
    }
  };

  return (
    <AppShell role="faculty" title="Security Notices" breadcrumbs={['Security Notices']}>
      <div className="max-w-4xl space-y-5">
        <div className="pb-4 border-b border-[#E5DDD0]">
          <h1 className="font-editorial text-3xl font-medium text-[#353528]">Security notices</h1>
          <p className="text-sm text-[#716F5C] mt-1">
            Confirm whether recent sign-ins or file downloads were yours.
          </p>
        </div>

        <SupabaseStatusBanner status={supabaseStatus} onRetry={loadNotices} />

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
          <div className="p-10 text-center bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl text-xs">
            <ShimmerText text="Checking your notices..." />
          </div>
        ) : notices.length === 0 ? (
          <div className="p-10 text-center bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl space-y-2">
            <ShieldCheck className="w-8 h-8 mx-auto text-[#68744E]" />
            <div className="text-sm font-medium text-[#353528]">All caught up</div>
            <p className="text-xs text-[#716F5C]">
              You have no security notices waiting for a response.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {notices.map((notice) => (
              <div
                key={notice.id}
                className="p-5 rounded-2xl border border-[#E5DDD0] bg-[#FFFCF6] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-[#F6EAD8] text-[#8F5B1B] flex items-center justify-center flex-shrink-0">
                    <Bell className="w-4 h-4" />
                  </div>
                  <div className="space-y-1">
                    <div className="text-sm font-semibold text-[#353528]">{notice.title}</div>
                    <p className="text-xs text-[#716F5C] leading-relaxed">{notice.description}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  {notice.status === 'pending' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleRespond(notice.id, false)}
                        className="px-3.5 py-2 rounded-xl border border-[#C96A4B]/40 text-[#A84E32] hover:bg-[#FAEBE6] text-xs font-medium cursor-pointer"
                      >
                        Not me
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRespond(notice.id, true)}
                        className="px-4 py-2 rounded-xl bg-[#68744E] hover:bg-[#56603F] text-white text-xs font-semibold cursor-pointer"
                      >
                        Yes, that was me
                      </button>
                    </>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E9EBDD] text-[#445B3C] text-xs font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>
                        {notice.status === 'confirmed_by_user' ? 'Confirmed' : 'Reported'}
                      </span>
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default FacultyNoticesPage;
