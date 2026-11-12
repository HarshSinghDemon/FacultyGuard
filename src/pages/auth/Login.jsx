/**
 * LAYER 1 — PRESENTATION FACULTY / GENERAL LOGIN PAGE
 * Direction: Modern Academic Security Design System
 * Efferd: @efferd/auth-2 patterns (corner DecorIcons, border bounds, institutional credentials)
 * 5 Brand Tokens: Linen (#F0ECE5), Obsidian (#111318), Gold (#C7A86B), Deep Green (#263B37), Sage (#7AA88E).
 * Typography: Sora (headings), Inter (UI), JetBrains Mono (codes).
 */

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FacultyGuardLogo } from '../../components/common/FacultyGuardLogo.jsx';
import { RiskMark } from '../../components/common/RiskBadge.jsx';
import { AuthDrawer } from '../../components/AuthDrawer.jsx';
import { ThemeToggle } from '../../components/common/ThemeToggle.jsx';
import { DecorIcon } from '../../components/common/DecorIcon.jsx';
import { useAuthStore } from '../../shared/store/authStore.js';
import { ArrowRight, ShieldCheck, Lock, CheckCircle2 } from 'lucide-react';

export function LoginPage() {
  const [drawerOpen, setDrawerOpen] = useState(true);
  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  const handleAuthSuccess = (user) => {
    const token = `fg_jwt_${user.id || 'usr'}_${Date.now()}`;
    setAuth(user, token);

    if (user.role === 'admin') {
      navigate('/admin/dashboard');
    } else {
      navigate('/faculty/dashboard');
    }
  };

  const sampleEvents = [
    { time: '10:42 am', user: 'Rahul Sen', item: 'English Sem 2 paper.pdf', risk: 'high', score: 91 },
    { time: '10:37 am', user: 'Meera Nair', item: 'New Linux workstation', risk: 'elevated', score: 58 },
    { time: '10:31 am', user: 'Ananya Roy', item: 'Physics Sem 3 paper.pdf', risk: 'normal', score: 6 },
    { time: '9:58 am', user: 'Sana Khan', item: '1.8 GB Research folder', risk: 'elevated', score: 47 },
  ];

  return (
    <div className="min-h-screen bg-[#F0ECE5] dark:bg-[#111318] text-[#111318] dark:text-[#F0ECE5] flex flex-col justify-center transition-colors">
      <div className="w-full min-h-screen grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT SIDE: Credentials & Drawer Trigger */}
        <div className="relative lg:col-span-6 bg-[#FAF8F4] dark:bg-[#1B2026] flex flex-col justify-between p-8 sm:p-14 lg:p-20 border-r border-[#DDD8CE] dark:border-[#30383A]">
          <DecorIcon position="top-left" />
          <DecorIcon position="bottom-left" />

          <div>
            <div className="flex items-center justify-between">
              <Link to="/">
                <FacultyGuardLogo subtitle="Institutional Authentication" />
              </Link>
              <ThemeToggle variant="icon" />
            </div>

            <div className="mt-14 max-w-md">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8E4DA] dark:bg-[#232A30] border border-[#DDD8CE] dark:border-[#30383A] text-[#263B37] dark:text-[#7AA88E] text-[10px] font-mono font-bold uppercase tracking-wider mb-4">
                <ShieldCheck className="w-3.5 h-3.5 text-[#C7A86B]" />
                <span>Verified Faculty Clearance</span>
              </div>

              <h1 className="font-heading text-3xl sm:text-4xl font-bold text-[#111318] dark:text-[#F0ECE5] tracking-tight">
                Academic Portal Sign In
              </h1>
              <p className="text-sm text-[#555D59] dark:text-[#BBB9B0] mt-2 leading-relaxed">
                Log in with your university credentials to access protected course documents, examination drafts, and weekly telemetry digests.
              </p>

              {/* ACTION CALLOUT */}
              <div className="mt-10 space-y-4">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  className="w-full py-3.5 px-6 rounded-xl bg-[#263B37] hover:bg-[#1D302C] text-[#F0ECE5] text-sm font-semibold transition-all shadow-xs flex items-center justify-center gap-2.5 cursor-pointer group"
                >
                  <span>Authenticate with Institutional Email</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>

                <div className="p-4 rounded-xl bg-[#FFFFFF] dark:bg-[#232A30] border border-[#DDD8CE] dark:border-[#30383A] flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-[#263B37] dark:text-[#7AA88E] flex-shrink-0 mt-0.5" />
                  <div className="text-xs text-[#555D59] dark:text-[#BBB9B0] leading-relaxed">
                    Single Sign-On (SSO), verified Firebase email delivery, and continuous audit trails are actively enforced.
                  </div>
                </div>
              </div>

              <div className="mt-10 pt-6 border-t border-[#DDD8CE] dark:border-[#30383A] space-y-2 text-center text-xs text-[#555D59] dark:text-[#BBB9B0]">
                <p>
                  Need institutional clearance?{' '}
                  <Link to="/signup" className="text-[#263B37] dark:text-[#7AA88E] font-semibold hover:underline">
                    Request an account
                  </Link>
                </p>
                <p>
                  Security administration?{' '}
                  <Link to="/admin/login" className="text-[#263B37] dark:text-[#7AA88E] font-medium hover:underline">
                    Admin console
                  </Link>
                </p>
              </div>
            </div>
          </div>

          <div className="text-[11px] font-mono text-[#838780] dark:text-[#767E80] mt-10 flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 text-[#263B37] dark:text-[#7AA88E]" />
            <span>Academic Integrity · 256-bit AES Vault Encryption</span>
          </div>
        </div>

        {/* RIGHT SIDE: Live Telemetry Context */}
        <div className="hidden lg:flex lg:col-span-6 bg-[#E8E4DA] dark:bg-[#171B20] flex-col justify-between p-12 lg:p-20">
          <div className="max-w-md mx-auto w-full space-y-8">
            <div className="bg-[#FAF8F4] dark:bg-[#1B2026] rounded-2xl p-6 border border-[#DDD8CE] dark:border-[#30383A] shadow-xs space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-[#DDD8CE] dark:border-[#30383A]">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#555D59] dark:text-[#BBB9B0]">
                  Live Institutional Feed
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-medium text-[#237A53] dark:text-[#4ADE80]">
                  <span className="w-2 h-2 rounded-full bg-[#237A53] dark:bg-[#4ADE80] animate-pulse" />
                  Realtime Active
                </span>
              </div>

              <div className="space-y-3">
                {sampleEvents.map((evt, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-3 rounded-xl bg-[#FFFFFF] dark:bg-[#232A30] border border-[#DDD8CE] dark:border-[#30383A] text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="font-semibold text-[#111318] dark:text-[#F0ECE5]">{evt.item}</div>
                      <div className="text-[11px] text-[#555D59] dark:text-[#BBB9B0]">
                        {evt.user} · <span className="font-mono">{evt.time}</span>
                      </div>
                    </div>
                    <RiskMark level={evt.risk} score={evt.score} />
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-xl border border-[#DDD8CE] dark:border-[#30383A] bg-[#FAF8F4] dark:bg-[#1B2026] space-y-2">
              <h4 className="font-heading font-semibold text-xs text-[#111318] dark:text-[#F0ECE5]">
                Why Faculty Guard?
              </h4>
              <p className="text-xs text-[#555D59] dark:text-[#BBB9B0] leading-relaxed">
                Exam leaks rarely occur through technical hacks; they occur through accidental file shares and off-hour compromise. We watch behavior, not just passwords.
              </p>
            </div>
          </div>

          <div className="text-[11px] font-mono text-[#838780] dark:text-[#767E80] text-center">
            Faculty Guard Academic Security v2.4 · Institution Node ID: FG-CAMPUS-702
          </div>
        </div>
      </div>

      {/* AUTHENTICATION DRAWER MODAL */}
      <AuthDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        mode="login"
        onSuccess={handleAuthSuccess}
      />
    </div>
  );
}

export default LoginPage;
