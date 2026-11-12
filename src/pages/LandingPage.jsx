/**
 * LAYER 1 — PRESENTATION LANDING PAGE
 * Modern Academic Security SaaS Design System
 * Efferd Components: @efferd/header-2, @efferd/hero-2, @efferd/cta-3, @efferd/footer-3
 * Transitions.dev: NumberSubtleChange, LearnMoreHover, Tooltip, ShimmerText, IconSwap
 * Mandatory 5-Brand Color System: Linen (#F0ECE5), Obsidian (#111318), Gold (#C7A86B), Deep Green (#263B37), Sage (#7AA88E).
 * Typography: Sora (headings), Inter (body/UI), JetBrains Mono (codes).
 */

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  UploadCloud,
  History,
  ShieldCheck,
  BarChart3,
  Sliders,
  ShieldAlert,
  ArrowRight,
  Sparkles,
  Shield,
  FileText,
  Key,
  Users
} from 'lucide-react';
import { EfferdHeader } from '../components/landing/EfferdHeader.jsx';
import { EfferdHero } from '../components/landing/EfferdHero.jsx';
import { EfferdCTA } from '../components/landing/EfferdCTA.jsx';
import { EfferdFooter } from '../components/landing/EfferdFooter.jsx';
import { ScriptedDemo } from '../components/common/ScriptedDemo.jsx';
import { Skiper31TextScroll } from '../components/ui/text-scroll-animation.jsx';
import { PlainEnglishGuideModal, PlainEnglishButton } from '../components/common/PlainEnglishGuide.jsx';
import { LearnMoreHover, ShimmerText } from '../components/transitions/index.jsx';

export function LandingPage() {
  const navigate = useNavigate();
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  return (
    <div className="relative min-h-screen bg-[#F0ECE5] dark:bg-[#111318] text-[#111318] dark:text-[#F0ECE5] flex flex-col justify-between overflow-x-hidden transition-colors selection:bg-[#DDD8CE] selection:text-[#111318] dark:selection:bg-[#263B37] dark:selection:text-[#F0ECE5]">
      {/* 1. @efferd/header-2 */}
      <EfferdHeader />

      <main className="relative z-10 w-full space-y-16 sm:space-y-24">
        {/* 2. @efferd/hero-2 */}
        <EfferdHero onOpenGuide={() => setIsGuideOpen(true)} />

        {/* 3. 3D LETTER SCROLL SECTION */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <Skiper31TextScroll />
        </div>

        {/* 4. SCRIPTED PLAYBACK WALKTHROUGH */}
        <section id="how-it-works" className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6 pt-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DDD8CE] dark:border-[#30383A] pb-4">
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#C7A86B]">
                REAL-TIME SIMULATION
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#111318] dark:text-[#F0ECE5] tracking-tight mt-1">
                See zero-trust document security in action
              </h2>
              <p className="text-xs sm:text-sm text-[#555D59] dark:text-[#BBB9B0] mt-1 max-w-xl">
                Watch how an off-hour exam key access triggers an instantaneous SHAP explanation and protective account quarantine.
              </p>
            </div>
            <PlainEnglishButton onClick={() => setIsGuideOpen(true)} />
          </div>

          <div className="pt-2">
            <ScriptedDemo />
          </div>
        </section>

        {/* 5. ROLE CAPABILITY ARCHITECTURE */}
        <section id="features" className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8 pt-4">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#DDD8CE] dark:border-[#30383A] pb-4">
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#263B37] dark:text-[#7AA88E]">
                DUAL ROLES • ZERO AMBIGUITY
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#111318] dark:text-[#F0ECE5] tracking-tight mt-1">
                Clarity for educators, total authority for campus security
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#555D59] dark:text-[#BBB9B0] max-w-md">
              Faculty manage exams and review access history. Administrators monitor enterprise telemetry, verify audit proofs, and freeze threats.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            {/* FACULTY CARD */}
            <div
              id="faculty-features"
              className="bg-[#FAF8F4] dark:bg-[#1B2026] rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] p-6 sm:p-8 shadow-xs flex flex-col justify-between hover:border-[#263B37]/40 dark:hover:border-[#7AA88E]/40 transition-all group"
            >
              <div className="space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-[#DDD8CE] dark:border-[#30383A]">
                  <div>
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#555D59] dark:text-[#BBB9B0]">
                      For Department Educators
                    </span>
                    <h3 className="font-heading text-2xl font-bold text-[#111318] dark:text-[#F0ECE5] mt-0.5">
                      Faculty Member Vault
                    </h3>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-[#E8E4DA] dark:bg-[#232A30] text-[#263B37] dark:text-[#7AA88E] flex items-center justify-center border border-[#DDD8CE] dark:border-[#30383A]">
                    <UploadCloud className="w-5 h-5" />
                  </div>
                </div>

                <ul className="space-y-4">
                  <li className="flex items-start gap-3.5">
                    <div className="w-7 h-7 rounded-lg bg-[#FFFFFF] dark:bg-[#232A30] border border-[#DDD8CE] dark:border-[#30383A] flex items-center justify-center flex-shrink-0 mt-0.5">
                      <UploadCloud className="w-3.5 h-3.5 text-[#263B37] dark:text-[#7AA88E]" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-[#111318] dark:text-[#F0ECE5]">
                        Upload exam papers and research drafts
                      </h4>
                      <p className="text-xs text-[#555D59] dark:text-[#BBB9B0] mt-0.5 leading-relaxed">
                        Securely store upcoming midterms, finals, and unpublished research papers in an encrypted vault.
                      </p>
                    </div>
                  </li>

                  <li className="flex items-start gap-3.5">
                    <div className="w-7 h-7 rounded-lg bg-[#FFFFFF] dark:bg-[#232A30] border border-[#DDD8CE] dark:border-[#30383A] flex items-center justify-center flex-shrink-0 mt-0.5">
                      <History className="w-3.5 h-3.5 text-[#263B37] dark:text-[#7AA88E]" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-[#111318] dark:text-[#F0ECE5]">
                        Real-time visitor logs and access timestamps
                      </h4>
                      <p className="text-xs text-[#555D59] dark:text-[#BBB9B0] mt-0.5 leading-relaxed">
                        See who opened or downloaded your files with department affiliation, client IP, and exact time.
                      </p>
                    </div>
                  </li>

                  <li className="flex items-start gap-3.5">
                    <div className="w-7 h-7 rounded-lg bg-[#FFFFFF] dark:bg-[#232A30] border border-[#DDD8CE] dark:border-[#30383A] flex items-center justify-center flex-shrink-0 mt-0.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#263B37] dark:text-[#7AA88E]" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-[#111318] dark:text-[#F0ECE5]">
                        Weekly automated report summaries
                      </h4>
                      <p className="text-xs text-[#555D59] dark:text-[#BBB9B0] mt-0.5 leading-relaxed">
                        Receive a structured weekly digest covering total accesses, top touched files, and anomaly alerts.
                      </p>
                    </div>
                  </li>
                </ul>
              </div>

              <div className="pt-6 mt-6 border-t border-[#DDD8CE] dark:border-[#30383A] flex items-center justify-between">
                <span className="text-[11px] font-mono text-[#555D59] dark:text-[#BBB9B0]">Faculty Access</span>
                <Link
                  to="/faculty/overview"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#263B37] dark:text-[#7AA88E] group-hover:translate-x-0.5 transition-transform"
                >
                  <span>Launch Faculty Portal</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* ADMINISTRATOR CARD */}
            <div
              id="admin-features"
              className="bg-[#FAF8F4] dark:bg-[#1B2026] rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] p-6 sm:p-8 shadow-xs flex flex-col justify-between hover:border-[#263B37]/40 dark:hover:border-[#7AA88E]/40 transition-all group"
            >
              <div className="space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-[#DDD8CE] dark:border-[#30383A]">
                  <div>
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#555D59] dark:text-[#BBB9B0]">
                      For Security & Dean's Office
                    </span>
                    <h3 className="font-heading text-2xl font-bold text-[#111318] dark:text-[#F0ECE5] mt-0.5">
                      Security Command Center
                    </h3>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-[#FCE9E7] dark:bg-[#3A1A18] text-[#B3261E] dark:text-[#F87171] flex items-center justify-center border border-[#B3261E]/20 dark:border-[#30383A]">
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                </div>

                <ul className="space-y-4">
                  <li className="flex items-start gap-3.5">
                    <div className="w-7 h-7 rounded-lg bg-[#FFFFFF] dark:bg-[#232A30] border border-[#DDD8CE] dark:border-[#30383A] flex items-center justify-center flex-shrink-0 mt-0.5">
                      <BarChart3 className="w-3.5 h-3.5 text-[#263B37] dark:text-[#7AA88E]" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-[#111318] dark:text-[#F0ECE5]">
                        Calibrated risk scoring & queue triage
                      </h4>
                      <p className="text-xs text-[#555D59] dark:text-[#BBB9B0] mt-0.5 leading-relaxed">
                        High-risk events float to the top of the queue with calibrated probability scores and incident severity.
                      </p>
                    </div>
                  </li>

                  <li className="flex items-start gap-3.5">
                    <div className="w-7 h-7 rounded-lg bg-[#FFFFFF] dark:bg-[#232A30] border border-[#DDD8CE] dark:border-[#30383A] flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#263B37] dark:text-[#7AA88E]" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-[#111318] dark:text-[#F0ECE5]">
                        SHAP causal factor breakdown
                      </h4>
                      <p className="text-xs text-[#555D59] dark:text-[#BBB9B0] mt-0.5 leading-relaxed">
                        Every incident explains why it was flagged: off-hours timing, new device fingerprint, or atypical file category.
                      </p>
                    </div>
                  </li>

                  <li className="flex items-start gap-3.5">
                    <div className="w-7 h-7 rounded-lg bg-[#FFFFFF] dark:bg-[#232A30] border border-[#DDD8CE] dark:border-[#30383A] flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Sliders className="w-3.5 h-3.5 text-[#263B37] dark:text-[#7AA88E]" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-[#111318] dark:text-[#F0ECE5]">
                        One-click account freeze & audit preservation
                      </h4>
                      <p className="text-xs text-[#555D59] dark:text-[#BBB9B0] mt-0.5 leading-relaxed">
                        Dismiss false positives or quarantine accounts instantly with cryptographic audit logging.
                      </p>
                    </div>
                  </li>
                </ul>
              </div>

              <div className="pt-6 mt-6 border-t border-[#DDD8CE] dark:border-[#30383A] flex items-center justify-between">
                <span className="text-[11px] font-mono text-[#555D59] dark:text-[#BBB9B0]">Admin Access</span>
                <Link
                  to="/admin/overview"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#263B37] dark:text-[#7AA88E] group-hover:translate-x-0.5 transition-all"
                >
                  <span>Launch Admin Center</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 6. @efferd/cta-3 */}
        <EfferdCTA />
      </main>

      {/* 7. @efferd/footer-3 */}
      <EfferdFooter />

      {/* 8. PLAIN ENGLISH GUIDE MODAL */}
      <PlainEnglishGuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
      />
    </div>
  );
}

export default LandingPage;
