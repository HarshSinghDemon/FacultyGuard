/**
 * LAYER 1 — PRESENTATION FACULTY / GENERAL LOGIN PAGE
 * Direction: Institutional Intelligence Aesthetic
 * Light Theme (Default): Canvas (#F5F7F3), Sidebar (#EAF0E7), Card (#FFFFFF), Forest Green (#245B45), Border (#DCE5DA), Primary Text (#17251E).
 * Dark Theme: Dark Canvas (#151B18), Card (#222E27), Border (#35443A), Light Text (#F0F4EE).
 */

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FacultyGuardLogo } from '../../components/common/FacultyGuardLogo.jsx';
import { RiskMark } from '../../components/common/RiskBadge.jsx';
import { AuthDrawer } from '../../components/AuthDrawer.jsx';
import { ThemeToggle } from '../../components/common/ThemeToggle.jsx';
import { useAuthStore } from '../../shared/store/authStore.js';
import { ArrowRight, ShieldCheck, Lock } from 'lucide-react';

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
    <div className="min-h-screen bg-[#F5F7F3] dark:bg-[#151B18] text-[#17251E] dark:text-[#F0F4EE] flex flex-col justify-center transition-colors">
      <div className="w-full min-h-screen grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT SIDE: Credentials & Drawer Trigger */}
        <div className="lg:col-span-6 bg-[#FFFFFF] dark:bg-[#222E27] flex flex-col justify-between p-8 sm:p-14 lg:p-20 border-r border-[#DCE5DA] dark:border-[#35443A]">
          <div>
            <div className="flex items-center justify-between">
              <Link to="/">
                <FacultyGuardLogo subtitle="Institutional Authentication" />
              </Link>
              <ThemeToggle variant="icon" />
            </div>

            <div className="mt-16 max-w-md">
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#EAF0E7] dark:bg-[#1C2721] border border-[#DCE5DA] dark:border-[#35443A] text-[#245B45] dark:text-[#78A88B] text-[10px] font-bold uppercase tracking-wider mb-4">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Verified Faculty Clearance</span>
              </div>

              <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#17251E] dark:text-[#F0F4EE] tracking-tight">
                Academic Portal Sign In
              </h1>
              <p className="text-sm text-[#5B6B60] dark:text-[#B2C0B5] mt-2 leading-relaxed">
                Log in with your university account to access your protected documents, examination vaults, and departmental audit telemetry.
              </p>

              {/* ACTION CALLOUT / SIGN IN BUTTON */}
              <div className="mt-10 space-y-4">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  className="w-full py-4 px-6 rounded-full bg-[#245B45] hover:bg-[#194735] dark:bg-[#78A88B] dark:hover:bg-[#91B99F] text-white dark:text-[#151B18] text-base font-semibold transition-all shadow-xs flex items-center justify-center gap-2.5 cursor-pointer group"
                >
                  <span>Authenticate with Institutional Credentials</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>

                <div className="p-4 rounded-xl bg-[#F5F7F3] dark:bg-[#151B18] border border-[#DCE5DA] dark:border-[#35443A] flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-[#245B45] dark:text-[#78A88B] flex-shrink-0 mt-0.5" />
                  <div className="text-xs text-[#5B6B60] dark:text-[#B2C0B5] leading-relaxed">
                    Single Sign-On (SSO), institutional email link delivery, and WebAuthn hardware passkeys are actively enforced.
                  </div>
                </div>
              </div>

              <div className="mt-10 pt-6 border-t border-[#DCE5DA] dark:border-[#35443A] space-y-3 text-center">
                <p className="text-xs text-[#5B6B60] dark:text-[#B2C0B5]">
                  Need institutional clearance?{' '}
                  <Link to="/signup" className="text-[#245B45] dark:text-[#78A88B] font-semibold hover:underline">
                    Request an account
                  </Link>
                </p>
                <p className="text-xs text-[#5B6B60] dark:text-[#B2C0B5]">
                  Security administration?{' '}
                  <Link to="/admin/login" className="text-[#245B45] dark:text-[#78A88B] font-medium hover:underline">
                    Admin console
                  </Link>
                </p>
              </div>
            </div>
          </div>

          <div className="text-[0.75rem] text-[#87948A] dark:text-[#849489] mt-10 flex items-center gap-2">
            <Lock className="w-3.5 h-3.5" />
            <span>Cryptographic Access: AES-256-GCM · Enclave Session Validation</span>
          </div>
        </div>

        {/* RIGHT SIDE: Live Activity & Aesthetic Academic Card */}
        <div className="hidden lg:flex lg:col-span-6 bg-[#EAF0E7] dark:bg-[#1C2721] flex-col justify-between p-12 lg:p-20 relative overflow-hidden">
          <div className="max-w-md mx-auto w-full space-y-8">
            {/* Live Activity Preview Card */}
            <div className="bg-[#FFFFFF] dark:bg-[#222E27] rounded-2xl p-6 border border-[#DCE5DA] dark:border-[#35443A] shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#DCE5DA] dark:border-[#35443A]">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#237A53] animate-pulse" />
                  <span className="text-xs font-semibold text-[#17251E] dark:text-[#F0F4EE] uppercase tracking-wider">
                    Institutional Audit Stream
                  </span>
                </div>
                <span className="text-[0.7rem] text-[#5B6B60] dark:text-[#B2C0B5] font-mono">Real-time calibration</span>
              </div>

              <div className="space-y-3">
                {sampleEvents.map((evt, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between text-xs py-2 border-b border-[#DCE5DA]/40 dark:border-[#35443A] last:border-0"
                  >
                    <div className="space-y-0.5">
                      <div className="font-semibold text-[#17251E] dark:text-[#F0F4EE]">{evt.item}</div>
                      <div className="text-[0.7rem] text-[#5B6B60] dark:text-[#B2C0B5]">
                        {evt.user} • {evt.time}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#17251E] dark:text-[#F0F4EE]">
                        {evt.score}
                      </span>
                      <RiskMark type={evt.risk} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Serif Academic Quote */}
            <blockquote className="font-serif text-2xl text-[#17251E] dark:text-[#F0F4EE] italic leading-snug text-center pt-4">
              “Every action on an examination paper is cryptographically recorded, and anomalous patterns are surfaced in plain English.”
            </blockquote>
          </div>

          <div className="text-center text-xs text-[#5B6B60] dark:text-[#B2C0B5]">
            Faculty Guard · ISO-27001 Certified Academic Security Architecture
          </div>
        </div>
      </div>

      {/* AUTH DRAWER */}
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
