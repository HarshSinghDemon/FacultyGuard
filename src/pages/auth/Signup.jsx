/**
 * LAYER 1 — PRESENTATION FACULTY SIGNUP PAGE
 * Direction: Modern Academic Security Design System
 * Efferd: @efferd/auth-2 patterns
 * 5 Brand Tokens: Linen (#F0ECE5), Obsidian (#111318), Gold (#C7A86B), Deep Green (#263B37), Sage (#7AA88E).
 * Typography: Sora (headings), Inter (UI), JetBrains Mono (codes).
 */

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, ArrowRight, Lock, Building, CheckCircle2 } from 'lucide-react';
import { FacultyGuardLogo } from '../../components/common/FacultyGuardLogo.jsx';
import { AuthDrawer } from '../../components/AuthDrawer.jsx';
import { ThemeToggle } from '../../components/common/ThemeToggle.jsx';
import { DecorIcon } from '../../components/common/DecorIcon.jsx';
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
    <div className="min-h-screen bg-[#F0ECE5] dark:bg-[#111318] text-[#111318] dark:text-[#F0ECE5] flex flex-col justify-center transition-colors">
      <div className="w-full min-h-screen grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT SIDE: Request Account Info & Drawer Trigger */}
        <div className="relative lg:col-span-6 bg-[#FAF8F4] dark:bg-[#1B2026] flex flex-col justify-between p-8 sm:p-14 lg:p-20 border-r border-[#DDD8CE] dark:border-[#30383A]">
          <DecorIcon position="top-left" />
          <DecorIcon position="bottom-left" />

          <div>
            <div className="flex items-center justify-between">
              <Link to="/">
                <FacultyGuardLogo subtitle="Faculty Onboarding" />
              </Link>
              <ThemeToggle variant="icon" />
            </div>

            <div className="mt-14 max-w-md">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8E4DA] dark:bg-[#232A30] border border-[#DDD8CE] dark:border-[#30383A] text-[#263B37] dark:text-[#7AA88E] text-[10px] font-mono font-bold uppercase tracking-wider mb-4">
                <Building className="w-3.5 h-3.5 text-[#C7A86B]" />
                <span>Institutional Registry</span>
              </div>

              <h1 className="font-heading text-3xl sm:text-4xl font-bold text-[#111318] dark:text-[#F0ECE5] tracking-tight">
                Request Vault Access
              </h1>
              <p className="text-sm text-[#555D59] dark:text-[#BBB9B0] mt-2 leading-relaxed">
                Accounts are cryptographically provisioned and verified against active university faculty directories.
              </p>

              {/* ACTION CALLOUT */}
              <div className="mt-10 space-y-4">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  className="w-full py-3.5 px-6 rounded-xl bg-[#263B37] hover:bg-[#1D302C] text-[#F0ECE5] text-sm font-semibold transition-all shadow-xs flex items-center justify-center gap-2.5 cursor-pointer group"
                >
                  <span>Begin Faculty Registration</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>

                <div className="p-4 rounded-xl bg-[#FFFFFF] dark:bg-[#232A30] border border-[#DDD8CE] dark:border-[#30383A] flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-[#263B37] dark:text-[#7AA88E] flex-shrink-0 mt-0.5" />
                  <div className="text-xs text-[#555D59] dark:text-[#BBB9B0] leading-relaxed">
                    Institutional email verification ensures only certified faculty and department heads obtain clearance for confidential assessments.
                  </div>
                </div>
              </div>

              <div className="mt-10 pt-6 border-t border-[#DDD8CE] dark:border-[#30383A] text-center">
                <p className="text-xs text-[#555D59] dark:text-[#BBB9B0]">
                  Already have an active account?{' '}
                  <Link to="/login" className="text-[#263B37] dark:text-[#7AA88E] font-semibold hover:underline">
                    Sign in directly
                  </Link>
                </p>
              </div>
            </div>
          </div>

          <div className="text-[11px] font-mono text-[#838780] dark:text-[#767E80] mt-10 flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 text-[#263B37] dark:text-[#7AA88E]" />
            <span>Academic Integrity · ISO-27001 Cryptographic Safeguards</span>
          </div>
        </div>

        {/* RIGHT SIDE: Onboarding Infographic */}
        <div className="hidden lg:flex lg:col-span-6 bg-[#E8E4DA] dark:bg-[#171B20] flex-col justify-between p-12 lg:p-20">
          <div className="max-w-md mx-auto w-full space-y-8">
            <div className="bg-[#FAF8F4] dark:bg-[#1B2026] rounded-2xl p-6 border border-[#DDD8CE] dark:border-[#30383A] shadow-xs space-y-6">
              <div className="flex items-center gap-2 pb-3 border-b border-[#DDD8CE] dark:border-[#30383A]">
                <ShieldCheck className="w-5 h-5 text-[#263B37] dark:text-[#7AA88E]" />
                <h3 className="font-heading text-lg font-bold text-[#111318] dark:text-[#F0ECE5]">
                  Onboarding Lifecycle
                </h3>
              </div>

              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-[#E5F4EB] dark:bg-[#163023] text-[#237A53] dark:text-[#4ADE80] flex items-center justify-center font-mono text-xs font-bold flex-shrink-0 mt-0.5">
                    1
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-[#111318] dark:text-[#F0ECE5]">Register with University Email</h4>
                    <p className="text-xs text-[#555D59] dark:text-[#BBB9B0] mt-0.5">
                      Submit your university email and department affiliation.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-[#E5F4EB] dark:bg-[#163023] text-[#237A53] dark:text-[#4ADE80] flex items-center justify-center font-mono text-xs font-bold flex-shrink-0 mt-0.5">
                    2
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-[#111318] dark:text-[#F0ECE5]">Open Genuine Verification Email</h4>
                    <p className="text-xs text-[#555D59] dark:text-[#BBB9B0] mt-0.5">
                      Click the official Firebase verification link delivered straight to your inbox.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-[#E5F4EB] dark:bg-[#163023] text-[#237A53] dark:text-[#4ADE80] flex items-center justify-center font-mono text-xs font-bold flex-shrink-0 mt-0.5">
                    3
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-[#111318] dark:text-[#F0ECE5]">Instant Vault Provisioning</h4>
                    <p className="text-xs text-[#555D59] dark:text-[#BBB9B0] mt-0.5">
                      Your personal faculty vault is initialized with zero-trust logging.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-[#DDD8CE] dark:border-[#30383A] bg-[#FAF8F4] dark:bg-[#1B2026] text-xs text-[#555D59] dark:text-[#BBB9B0] leading-relaxed">
              Your documents are guarded under departmental encryption keys. No student access is permitted to confidential vault storage.
            </div>
          </div>

          <div className="text-[11px] font-mono text-[#838780] dark:text-[#767E80] text-center">
            Faculty Guard Security Architecture · Campus Authority
          </div>
        </div>
      </div>

      {/* AUTHENTICATION DRAWER MODAL */}
      <AuthDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        mode="register"
        onSuccess={handleAuthSuccess}
      />
    </div>
  );
}

export default SignupPage;
