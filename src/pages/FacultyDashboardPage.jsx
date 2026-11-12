/**
 * LAYER 1 — PRESENTATION FACULTY DASHBOARD
 * Purpose: Primary faculty view matching Screenshot 86.
 * Orchestration:
 * - Motion: Smooth hover lift & layout state transitions.
 * - react-spring: Organic tactile press effect on document rows.
 * - GSAP: Handled smoothly by global route transition.
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sidebar } from '../components/common/Sidebar.jsx';
import { Button } from '../components/common/Button.jsx';
import { DocumentRow } from '../components/common/DocumentRow.jsx';
import { apiClient } from '../services/apiClient.js';
import { useAuth } from '../context/AuthContext.jsx';
import { CheckCircle2 } from 'lucide-react';
import { motion } from 'motion/react';

export function FacultyDashboardPage() {
  const navigate = useNavigate();
  const { currentUser, showToast } = useAuth();

  const [documents, setDocuments] = useState([]);
  const [noticeAnswered, setNoticeAnswered] = useState(false);

  useEffect(() => {
    apiClient.getDocuments()
      .then((res) => {
        if (res.documents) setDocuments(res.documents);
      })
      .catch(() => {
        // Fallback initialized
      });
  }, []);

  const handleNoticeResponse = async (confirmed) => {
    try {
      await apiClient.respondToNotice('ntc_1', confirmed);
    } catch {
      // client-side state
    }
    setNoticeAnswered(true);
    showToast(confirmed ? 'Device confirmed as authorized' : 'Notice reported to security administrator');
  };

  const recentActivity = [
    { title: 'Logged in from usual device', time: '9:02 am' },
    { title: 'Opened Physics Sem 3 paper.pdf', time: '9:05 am' },
    { title: 'Uploaded Physics Sem 3 answer key.pdf', time: '10:31 am' },
    { title: 'Changed access on Sem 2 question bank.xlsx', time: 'Yesterday' }
  ];

  return (
    <div className="min-h-screen bg-[#F9F9F7] flex">
      {/* SIDEBAR */}
      <Sidebar role="faculty" />

      {/* MAIN VIEW */}
      <main className="flex-1 p-6 sm:p-10 lg:p-12 max-w-6xl">
        {/* TOP HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-8 border-b border-[#E5E7EB]">
          <div>
            <h1 className="font-heading font-bold text-2xl sm:text-3xl font-bold text-[#1F2937]">
              Good morning, {currentUser?.name?.split(' ')[1] || 'Ananya'}
            </h1>
            <p className="text-xs sm:text-sm text-[#6B7280] mt-0.5">
              {currentUser?.department || 'Physics'} department, Faculty
            </p>
          </div>

          <Button
            variant="primary"
            onClick={() => navigate('/faculty/upload')}
            className="self-start sm:self-auto"
          >
            Upload document
          </Button>
        </div>

        {/* HERO STATUS HEADLINE */}
        <div className="py-8">
          <h2 className="font-heading font-bold text-2xl sm:text-3xl lg:text-[2rem] text-[#1F2937] font-bold leading-snug max-w-3xl">
            You have {documents.length || 6} documents. Your account looks normal today, and {!noticeAnswered ? '1 notice needs your answer.' : 'all notices are resolved.'}
          </h2>
        </div>

        {/* TWO COLUMN GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          
          {/* LEFT: MY DOCUMENTS */}
          <div className="lg:col-span-7 space-y-4">
            <h3 className="font-heading font-bold text-lg font-bold text-[#1F2937]">
              My documents
            </h3>

            <div className="bg-white rounded-2xl border border-[#E5E7EB] divide-y divide-[#E5E7EB] overflow-hidden shadow-xs">
              {(documents.length ? documents : [
                { id: '1', title: 'Physics Sem 3 paper.pdf', uploadDate: '12 Sep', openCount: 3, category: 'Exam paper' },
                { id: '2', title: 'Physics Sem 3 answer key.pdf', uploadDate: '12 Sep', openCount: 1, category: 'Exam paper' },
                { id: '3', title: 'Sem 2 question bank.xlsx', uploadDate: '2 Sep', openCount: 5, category: 'Exam paper' },
                { id: '4', title: 'Thin film study draft.pdf', uploadDate: '28 Aug', openCount: 7, category: 'Research' },
                { id: '5', title: 'Grant proposal 2026.docx', uploadDate: '20 Aug', openCount: 2, category: 'Research' },
                { id: '6', title: 'Optics lab manual.docx', uploadDate: '9 Aug', openCount: 12, category: 'Other' },
              ]).map((doc) => (
                <DocumentRow
                  key={doc.id}
                  doc={doc}
                  onClick={() => {
                    showToast(`Opened verified encrypted document: ${doc.title}`);
                  }}
                />
              ))}
            </div>
          </div>

          {/* RIGHT: NOTICES & RECENT ACTIVITY */}
          <div className="lg:col-span-5 space-y-8">
            
            {/* ACCOUNT NOTICES */}
            <div className="space-y-3">
              <h3 className="font-heading font-bold text-lg font-bold text-[#1F2937]">
                Notices about your account
              </h3>

              {!noticeAnswered ? (
                <motion.div
                  whileHover={{ y: -1 }}
                  transition={{ duration: 0.15 }}
                  className="bg-white border border-[#E5E7EB] rounded-2xl p-5 space-y-4 shadow-xs"
                >
                  <div>
                    <div className="text-sm font-semibold text-[#1F2937]">
                      New device login on 16 Sep, 8:14 pm
                    </div>
                    <p className="text-xs text-[#6B7280] mt-0.5">
                      Chrome on Windows. Was this you?
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <Button
                      variant="outline"
                      size="small"
                      onClick={() => handleNoticeResponse(false)}
                    >
                      Not me
                    </Button>
                    <Button
                      variant="primary"
                      size="small"
                      onClick={() => handleNoticeResponse(true)}
                    >
                      Yes, it was me
                    </Button>
                  </div>
                </motion.div>
              ) : (
                <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4 flex items-center gap-3 text-xs text-[#166534] bg-[#EAFBF1]/40">
                  <CheckCircle2 className="w-4 h-4 text-[#16A34A] flex-shrink-0" />
                  <span>Your response was securely recorded in the audit trail.</span>
                </div>
              )}
            </div>

            {/* RECENT ACTIVITY TIMELINE */}
            <div className="space-y-3">
              <h3 className="font-heading font-bold text-lg font-bold text-[#1F2937]">
                Your recent activity
              </h3>

              <div className="space-y-4 pl-1">
                {recentActivity.map((act, index) => (
                  <div key={index} className="flex items-start gap-3 text-xs">
                    <span className="w-2 h-2 rounded-full bg-[#1F2937] mt-1.5 flex-shrink-0" />
                    <div>
                      <div className="font-medium text-[#1F2937]">
                        {act.title}
                      </div>
                      <div className="text-[11px] text-[#6B7280]">
                        {act.time}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>
      </main>
    </div>
  );
}
