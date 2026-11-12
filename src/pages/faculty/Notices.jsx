/**
 * LAYER 1 — PRESENTATION FACULTY NOTICES PAGE
 * Quiet Luxury × Academic Authority × Modern Enterprise SaaS
 * Interactive security notices, login device confirmations, password lifecycle warnings, and unusual access alerts.
 */

import React, { useState } from 'react';
import {
  Bell,
  Laptop,
  KeyRound,
  CheckCircle2,
  ShieldAlert
} from 'lucide-react';
import { Sidebar } from '../../components/Sidebar.jsx';
import { apiClient } from '../../shared/api/client.js';

export function FacultyNoticesPage() {
  const [notices, setNotices] = useState([
    {
      id: 'ntc_1',
      type: 'device_login',
      title: 'New device login on 16 Sep, 8:14 pm',
      description: 'Chrome on Windows 11 (IP: 192.168.1.108, Campus Lab 4). Was this you?',
      status: 'pending',
      severity: 'elevated'
    },
    {
      id: 'ntc_2',
      type: 'unusual_access',
      title: 'Your file "Physics Sem 3 paper.pdf" was accessed unusually',
      description: '41 papers were accessed in 6 minutes by Prof. Rahul Sen. Review access pattern?',
      status: 'pending',
      severity: 'high'
    },
    {
      id: 'ntc_3',
      type: 'password_expiry',
      title: 'Your institutional master password will expire in 7 days',
      description: 'Mandatory 90-day institutional rotation policy for faculty holding examination master documents.',
      status: 'pending',
      severity: 'normal'
    }
  ]);

  const [feedback, setFeedback] = useState('');

  const handleDeviceResponse = async (id, wasMe) => {
    try {
      await apiClient.post(`/notices/${id}/respond`, { confirmed: wasMe });
      setNotices((prev) =>
        prev.map((n) =>
          n.id === id
            ? { ...n, status: wasMe ? 'confirmed' : 'reported' }
            : n
        )
      );
      setFeedback(
        wasMe
          ? 'Device verified as trusted and enrolled in your authorized hardware profile.'
          : 'Security Alert: Device reported unauthorized. All active sessions from this IP have been terminated.'
      );
      setTimeout(() => setFeedback(''), 5000);
    } catch (err) {
      console.error('Notice error:', err);
    }
  };

  const handleReviewAccess = (id, action) => {
    setNotices((prev) =>
      prev.map((n) =>
        n.id === id ? { ...n, status: action === 'review' ? 'reviewed' : 'dismissed' } : n
      )
    );
    setFeedback(action === 'review' ? 'Notice escalated for administrative audit.' : 'Notice acknowledged.');
    setTimeout(() => setFeedback(''), 4000);
  };

  const handleUpdatePassword = (id) => {
    alert('A password reset verification link has been sent to your college email.');
    setNotices((prev) =>
      prev.map((n) => (n.id === id ? { ...n, status: 'updated' } : n))
    );
  };

  return (
    <div className="flex min-h-screen bg-[#F5F7F3] dark:bg-[#151B18] text-[#17251E] dark:text-[#F0F4EE] transition-colors">
      <Sidebar role="faculty" />

      <main className="flex-1 p-6 sm:p-10 max-w-5xl overflow-y-auto t-page-enter">
        <div className="mb-8">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF0E7] dark:bg-[#222E27] text-[#17251E] dark:text-[#F0F4EE] text-[10px] font-bold uppercase tracking-wider mb-2 border border-[#DCE5DA] dark:border-[#35443A]">
            <Bell className="w-3.5 h-3.5 text-[#245B45] dark:text-[#78A88B]" />
            <span>Security Advisories</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-[#17251E] dark:text-[#F0F4EE]">
            Security notices & alerts
          </h1>
          <p className="text-sm text-[#5B6B60] dark:text-[#B2C0B5] mt-1.5">
            Institutional verification requests, device authorizations, and credential lifecycle alerts.
          </p>
        </div>

        {feedback && (
          <div className="mb-6 p-4 rounded-2xl bg-[#E5F4EB] dark:bg-[#163023] border border-[#237A53]/30 text-xs font-semibold text-[#237A53] dark:text-[#4ADE80] flex items-center gap-2.5 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 text-[#237A53] flex-shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        {/* Notices List */}
        <div className="space-y-4">
          {notices.map((notice) => (
            <div
              key={notice.id}
              className={`p-6 rounded-2xl border transition-all ${
                notice.status !== 'pending'
                  ? 'opacity-60 bg-[#FFFFFF] dark:bg-[#222E27] border-[#DCE5DA] dark:border-[#35443A]'
                  : notice.severity === 'high'
                  ? 'border-[#B3261E]/40 bg-[#FFFFFF] dark:bg-[#222E27] shadow-xs'
                  : 'bg-[#FFFFFF] dark:bg-[#222E27] border-[#DCE5DA] dark:border-[#35443A] shadow-xs'
              } t-lift`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div
                    className={`p-3 rounded-xl flex-shrink-0 ${
                      notice.severity === 'high'
                        ? 'bg-[#FCE9E7] text-[#B3261E] dark:bg-[#3A1A18] dark:text-[#F87171]'
                        : notice.severity === 'elevated'
                        ? 'bg-[#FFF3DD] text-[#A15C07] dark:bg-[#36250F] dark:text-[#FBBF24]'
                        : 'bg-[#EAF0E7] text-[#245B45] dark:bg-[#2B3A31] dark:text-[#78A88B]'
                    }`}
                  >
                    {notice.type === 'device_login' && <Laptop className="w-5 h-5" />}
                    {notice.type === 'unusual_access' && <ShieldAlert className="w-5 h-5" />}
                    {notice.type === 'password_expiry' && <KeyRound className="w-5 h-5" />}
                  </div>

                  <div className="space-y-1">
                    <h3 className="font-serif text-base font-bold text-[#17251E] dark:text-[#F0F4EE]">
                      {notice.title}
                    </h3>
                    <p className="text-xs text-[#5B6B60] dark:text-[#B2C0B5] leading-relaxed max-w-xl">
                      {notice.description}
                    </p>
                  </div>
                </div>

                {/* Interactive Action Controls */}
                <div className="flex items-center gap-2 sm:self-center flex-shrink-0">
                  {notice.status === 'pending' ? (
                    <>
                      {notice.type === 'device_login' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleDeviceResponse(notice.id, false)}
                            className="px-4 py-1.5 rounded-full border border-[#B3261E]/30 text-[#B3261E] dark:text-[#F87171] hover:bg-[#FCE9E7] text-xs font-semibold cursor-pointer transition-colors"
                          >
                            Not me
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeviceResponse(notice.id, true)}
                            className="px-5 py-1.5 rounded-full bg-[#245B45] hover:bg-[#194735] text-white dark:bg-[#78A88B] dark:text-[#151B18] text-xs font-semibold cursor-pointer transition-colors shadow-xs"
                          >
                            Yes, it was me
                          </button>
                        </>
                      )}

                      {notice.type === 'unusual_access' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleReviewAccess(notice.id, 'dismiss')}
                            className="px-4 py-1.5 rounded-full border border-[#DCE5DA] dark:border-[#35443A] text-[#5B6B60] dark:text-[#B2C0B5] hover:bg-[#F5F7F3] dark:hover:bg-[#1C2721] text-xs font-medium cursor-pointer transition-colors"
                          >
                            Dismiss
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReviewAccess(notice.id, 'review')}
                            className="px-5 py-1.5 rounded-full bg-[#245B45] hover:bg-[#194735] text-white dark:bg-[#78A88B] dark:text-[#151B18] text-xs font-semibold cursor-pointer transition-colors shadow-xs"
                          >
                            Review anomaly
                          </button>
                        </>
                      )}

                      {notice.type === 'password_expiry' && (
                        <button
                          type="button"
                          onClick={() => handleUpdatePassword(notice.id)}
                          className="px-5 py-1.5 rounded-full bg-[#245B45] hover:bg-[#194735] text-white dark:bg-[#78A88B] dark:text-[#151B18] text-xs font-semibold cursor-pointer transition-colors shadow-xs"
                        >
                          Update password
                        </button>
                      )}
                    </>
                  ) : (
                    <div className="text-xs font-semibold text-[#5B6B60] dark:text-[#B2C0B5] flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF0E7] dark:bg-[#2B3A31] border border-[#DCE5DA] dark:border-[#35443A]">
                      <CheckCircle2 className="w-4 h-4 text-[#237A53] dark:text-[#4ADE80]" />
                      <span className="capitalize">{notice.status.replace('_', ' ')}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

export default FacultyNoticesPage;
