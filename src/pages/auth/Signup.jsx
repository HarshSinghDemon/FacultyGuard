/**
 * LAYER 1 — PRESENTATION FACULTY SIGNUP PAGE
 * Direction: Institutional Intelligence Aesthetic
 * Light Theme (Default): Canvas (#F5F7F3), Sidebar (#EAF0E7), Card (#FFFFFF), Forest Green (#245B45), Border (#DCE5DA), Primary Text (#17251E).
 * Dark Theme: Dark Canvas (#151B18), Card (#222E27), Border (#35443A), Light Text (#F0F4EE).
 */

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, ArrowRight, Lock, Building } from 'lucide-react';
import { FacultyGuardLogo } from '../../components/common/FacultyGuardLogo.jsx';
import { AuthDrawer } from '../../components/AuthDrawer.jsx';
import { ThemeToggle } from '../../components/common/ThemeToggle.jsx';
import { useAuthStore } from '../../shared/store/authStore.js';

export function SignupPage() {
  const [drawerOpen, setDrawerOpen] = useState(true);
  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  const handleAuthSuccess = (user) => {
    const token = `fg_jwt_${user.id || 'usr'}_${Date.now()}`;
    setAuth(user, token);
    navigate('/faculty/dashboard');
  };

  return (
    <div className="min-h-screen bg-[#F5F7F3] dark:bg-[#151B18] text-[#17251E] dark:text-[#F0F4EE] flex flex-col justify-center transition-colors">
      <div className="w-full min-h-screen grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT SIDE: Request Account Info & Drawer Trigger */}
        <div className="lg:col-span-6 bg-[#FFFFFF] dark:bg-[#222E27] flex flex-col justify-between p-8 sm:p-14 lg:p-20 border-r border-[#DCE5DA] dark:border-[#35443A]">
          <div>
            <div className="flex items-center justify-between">
              <Link to="/">
                <FacultyGuardLogo subtitle="Faculty Onboarding" />
              </Link>
              <ThemeToggle variant="icon" />
            </div>

            <div className="mt-16 max-w-md">
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#EAF0E7] dark:bg-[#1C2721] border border-[#DCE5DA] dark:border-[#35443A] text-[#245B45] dark:text-[#78A88B] text-[10px] font-bold uppercase tracking-wider mb-4">
                <Building className="w-3.5 h-3.5" />
                <span>Institutional Registry</span>
              </div>

              <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#17251E] dark:text-[#F0F4EE] tracking-tight">
                Request Vault Access
              </h1>
              <p className="text-sm text-[#5B6B60] dark:text-[#B2C0B5] mt-2 leading-relaxed">
                Accounts are cryptographically provisioned and verified against active university faculty directories.
              </p>

              {/* ACTION CALLOUT / CREATE ACCOUNT BUTTON */}
              <div className="mt-10 space-y-4">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  className="w-full py-4 px-6 rounded-full bg-[#245B45] hover:bg-[#194735] dark:bg-[#78A88B] dark:hover:bg-[#91B99F] text-white dark:text-[#151B18] text-base font-semibold transition-all shadow-xs flex items-center justify-center gap-2.5 cursor-pointer group"
                >
                  <span>Begin Faculty Registration</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>

                <div className="p-4 rounded-xl bg-[#F5F7F3] dark:bg-[#151B18] border border-[#DCE5DA] dark:border-[#35443A] flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-[#245B45] dark:text-[#78A88B] flex-shrink-0 mt-0.5" />
                  <div className="text-xs text-[#5B6B60] dark:text-[#B2C0B5] leading-relaxed">
                    Institutional email verification ensures only certified faculty and department heads obtain clearance for confidential assessments.
                  </div>
                </div>
              </div>

              <div className="mt-10 pt-6 border-t border-[#DCE5DA] dark:border-[#35443A] text-center">
                <p className="text-xs text-[#5B6B60] dark:text-[#B2C0B5]">
                  Already have an active account?{' '}
                  <Link to="/login" className="text-[#245B45] dark:text-[#78A88B] font-semibold hover:underline">
                    Sign in directly
                  </Link>
                </p>
              </div>
            </div>
          </div>

          <div className="text-[0.75rem] text-[#87948A] dark:text-[#849489] mt-10 flex items-center gap-2">
            <Lock className="w-3.5 h-3.5" />
            <span>Academic Integrity · ISO-27001 Cryptographic Safeguards</span>
          </div>
        </div>

        {/* RIGHT SIDE: What Happens Next Infographic */}
        <div className="hidden lg:flex lg:col-span-6 bg-[#EAF0E7] dark:bg-[#1C2721] flex-col justify-between p-12 lg:p-20">
          <div className="max-w-md mx-auto w-full space-y-8">
            <div className="bg-[#FFFFFF] dark:bg-[#222E27] rounded-2xl p-6 border border-[#DCE5DA] dark:border-[#35443A] shadow-xs space-y-6">
              <div className="flex items-center gap-2 pb-3 border-b border-[#DCE5DA] dark:border-[#35443A]">
                <ShieldCheck className="w-5 h-5 text-[#245B45] dark:text-[#78A88B]" />
                <h3 className="font-serif text-lg font-bold text-[#17251E] dark:text-[#F0F4EE]">
                  Onboarding Lifecycle
                </h3>
              </div>

              <div className="space-y-4">
                {[
                  {
                    step: '1',
                    title: 'Institutional Verification',
                    desc: 'Your college email is verified via secure link dispatch through Firebase Authentication.',
                  },
                  {
                    step: '2',
                    title: 'Departmental Clearance',
                    desc: 'Registrar confirms your active faculty assignment and attaches folder access policies.',
                  },
                  {
                    step: '3',
                    title: 'Enclave Key Provisioning',
                    desc: 'A dedicated hardware-isolated session token is minted for tamper-evident file signing.',
                  },
                  {
                    step: '4',
                    title: 'Secure Repository Access',
                    desc: 'Upload examination banks and review real-time anomaly detection telemetry.',
                  },
                ].map((item) => (
                  <div key={item.step} className="flex items-start gap-3.5">
                    <div className="w-6 h-6 rounded-full bg-[#EAF0E7] dark:bg-[#1C2721] text-[#245B45] dark:text-[#78A88B] text-xs font-bold font-serif flex items-center justify-center flex-shrink-0 mt-0.5 border border-[#DCE5DA] dark:border-[#35443A]">
                      {item.step}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[#17251E] dark:text-[#F0F4EE]">{item.title}</div>
                      <div className="text-[0.75rem] text-[#5B6B60] dark:text-[#B2C0B5] leading-relaxed">{item.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="text-center p-4 rounded-xl bg-white/70 dark:bg-[#222E27]/70 border border-[#DCE5DA]/70 dark:border-[#35443A]">
              <p className="text-xs text-[#5B6B60] dark:text-[#B2C0B5]">
                Need expedited clearance for semester grading?{' '}
                <span className="font-semibold text-[#17251E] dark:text-[#F0F4EE]">Contact IT Desk (Ext: 4402)</span>
              </p>
            </div>
          </div>

          <div className="text-center text-xs text-[#5B6B60] dark:text-[#B2C0B5]">
            Faculty Guard · Institutional Security Platform
          </div>
        </div>
      </div>

      {/* AUTH DRAWER IN SIGNUP MODE */}
      <AuthDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        mode="signup"
        onSuccess={handleAuthSuccess}
      />
    </div>
  );
}

export default SignupPage;
