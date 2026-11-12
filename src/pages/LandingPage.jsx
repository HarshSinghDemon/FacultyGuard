/**
 * LAYER 1 — PRESENTATION LANDING PAGE
 * Direction: Institutional Intelligence Aesthetic
 * Light Theme (Default): Canvas (#F5F7F3), Sidebar/Pills (#EAF0E7), Card (#FFFFFF), Forest Green (#245B45), Border (#DCE5DA), Primary Text (#17251E).
 * Dark Theme: Dark Canvas (#151B18), Card (#222E27), Border (#35443A), Light Text (#F0F4EE).
 */

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import DirectionAwareNav from '../components/DirectionAwareNav.jsx';
import { Button } from '../components/common/Button.jsx';
import { ScriptedDemo } from '../components/common/ScriptedDemo.jsx';
import { TextRoll } from '../components/v1/skiper58.jsx';
import { RollingText } from '../components/v1/skiper27.jsx';
import { Particles } from '../components/react-bits/Particles.jsx';
import { Skiper31TextScroll } from '../components/ui/text-scroll-animation.jsx';
import { LiveActivity } from '../components/LiveActivity.jsx';
import { ThemeToggle } from '../components/common/ThemeToggle.jsx';
import {
  UploadCloud,
  History,
  ShieldCheck,
  BarChart3,
  Sliders,
  ShieldAlert,
  ArrowRight,
  Sparkles,
  Shield
} from 'lucide-react';
import { motion } from 'motion/react';
import { PlainEnglishGuideModal, PlainEnglishButton } from '../components/common/PlainEnglishGuide.jsx';

export function LandingPage() {
  const navigate = useNavigate();
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  return (
    <div className="relative min-h-screen bg-[#F5F7F3] dark:bg-[#151B18] text-[#17251E] dark:text-[#F0F4EE] flex flex-col justify-between overflow-hidden transition-colors">
      <DirectionAwareNav />

      {/* Subtle ambient particles */}
      <Particles particleCount={24} particleColor="#87948A" minRadius={1} maxRadius={2.4} />

      <main className="relative z-10 max-w-6xl mx-auto px-6 py-10 lg:py-14 w-full space-y-24">
        {/* HERO SECTION */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="lg:col-span-6 space-y-6 pt-2"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#EAF0E7] dark:bg-[#1C2721] text-[#245B45] dark:text-[#78A88B] text-[10px] font-bold uppercase tracking-wider border border-[#DCE5DA] dark:border-[#35443A]">
              <Shield className="w-3.5 h-3.5" />
              <span>Academic Intelligence & Defense</span>
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.25rem] leading-[1.15] text-[#17251E] dark:text-[#F0F4EE] font-bold tracking-tight">
              <RollingText speed={0.05} duration={4} hoverColor="#245B45">
                Spot the misuse of exam papers and research early.
              </RollingText>
            </h1>
            <p className="text-base sm:text-lg text-[#5B6B60] dark:text-[#B2C0B5] leading-relaxed max-w-lg">
              Faculty Guard monitors document access, file activity and campus workflows for abnormal behavior. Every event receives an explainable risk score with causal factors.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button
                variant="primary"
                size="large"
                onClick={() => navigate('/login')}
                className="px-7 rounded-full"
              >
                <TextRoll hoverColor="#FFFFFF" className="text-inherit">Log in</TextRoll>
              </Button>
              <a href="#how-it-works">
                <Button variant="secondary" size="large" className="rounded-full">
                  See how it works
                </Button>
              </a>
              <PlainEnglishButton onClick={() => setIsGuideOpen(true)} className="py-2.5 px-3.5" />
            </div>

            <p className="text-xs text-[#87948A] dark:text-[#849489] pt-1 font-medium">
              For faculty, department chairs, and security administrators.
            </p>
          </motion.div>

          {/* LIVE TELEMETRY PREVIEW */}
          <LiveActivity />
        </section>

        {/* 3D LETTER SCROLL SECTION */}
        <Skiper31TextScroll />

        {/* SEE IT IN ACTION: SCRIPTED UI PLAYBACK */}
        <section id="how-it-works" className="space-y-8 pt-6 border-t border-[#DCE5DA] dark:border-[#35443A]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-[#17251E] dark:text-[#F0F4EE] tracking-tight">
                <TextRoll className="text-[#17251E] dark:text-[#F0F4EE]">See it in action</TextRoll>
              </h2>
              <p className="text-sm sm:text-base text-[#5B6B60] dark:text-[#B2C0B5] mt-1.5 max-w-xl">
                A 45-second walkthrough of how Faculty Guard protects exam papers and campus research.
              </p>
            </div>
            <PlainEnglishButton onClick={() => setIsGuideOpen(true)} />
          </div>

          <div className="pt-2">
            <ScriptedDemo />
          </div>
        </section>

        {/* ROLE CAPABILITY OVERVIEW */}
        <section id="roles" className="space-y-6 pt-10 border-t border-[#DCE5DA] dark:border-[#35443A]">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#245B45] dark:text-[#78A88B]">
                Tailored for Real Academic Needs
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#17251E] dark:text-[#F0F4EE] tracking-tight mt-1">
                Clarity for faculty, authority for administrators
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#5B6B60] dark:text-[#B2C0B5] max-w-md">
              No technical jargon: educators protect their exam papers; administrators safeguard campus integrity.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            {/* FACULTY CARD */}
            <div
              id="faculty-features"
              className="bg-[#FFFFFF] dark:bg-[#222E27] rounded-2xl border border-[#DCE5DA] dark:border-[#35443A] p-7 shadow-xs flex flex-col justify-between hover:border-[#245B45]/40 transition-all group"
            >
              <div className="space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between pb-4 border-b border-[#DCE5DA] dark:border-[#35443A]">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#5B6B60] dark:text-[#B2C0B5]">
                      For Educators & Researchers
                    </span>
                    <h3 className="font-serif text-2xl font-bold text-[#17251E] dark:text-[#F0F4EE] mt-0.5">
                      Faculty
                    </h3>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-[#EAF0E7] dark:bg-[#1C2721] text-[#245B45] dark:text-[#78A88B] flex items-center justify-center border border-[#DCE5DA] dark:border-[#35443A]">
                    <UploadCloud className="w-5 h-5" />
                  </div>
                </div>

                <ul className="space-y-4">
                  <li className="flex items-start gap-3.5">
                    <div className="w-7 h-7 rounded-lg bg-[#F5F7F3] dark:bg-[#151B18] border border-[#DCE5DA] dark:border-[#35443A] flex items-center justify-center flex-shrink-0 mt-0.5">
                      <UploadCloud className="w-3.5 h-3.5 text-[#245B45] dark:text-[#78A88B]" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-[#17251E] dark:text-[#F0F4EE]">Upload exam papers and research documents</h4>
                      <p className="text-xs text-[#5B6B60] dark:text-[#B2C0B5] mt-0.5 leading-relaxed">
                        Safely store upcoming exam questions and confidential research drafts in your own private, protected vault.
                      </p>
                    </div>
                  </li>

                  <li className="flex items-start gap-3.5">
                    <div className="w-7 h-7 rounded-lg bg-[#F5F7F3] dark:bg-[#151B18] border border-[#DCE5DA] dark:border-[#35443A] flex items-center justify-center flex-shrink-0 mt-0.5">
                      <History className="w-3.5 h-3.5 text-[#245B45] dark:text-[#78A88B]" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-[#17251E] dark:text-[#F0F4EE]">See who opened your documents, and when</h4>
                      <p className="text-xs text-[#5B6B60] dark:text-[#B2C0B5] mt-0.5 leading-relaxed">
                        Know the moment a colleague or staff member views or downloads your files, with exact times and departments.
                      </p>
                    </div>
                  </li>

                  <li className="flex items-start gap-3.5">
                    <div className="w-7 h-7 rounded-lg bg-[#F5F7F3] dark:bg-[#151B18] border border-[#DCE5DA] dark:border-[#35443A] flex items-center justify-center flex-shrink-0 mt-0.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#245B45] dark:text-[#78A88B]" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-[#17251E] dark:text-[#F0F4EE]">Confirm or report notices about your own account</h4>
                      <p className="text-xs text-[#5B6B60] dark:text-[#B2C0B5] mt-0.5 leading-relaxed">
                        Get simple one-click notices whenever a new device logs in under your name, and easily confirm or report it.
                      </p>
                    </div>
                  </li>
                </ul>
              </div>

              {/* Action footer */}
              <div className="pt-6 mt-6 border-t border-[#DCE5DA] dark:border-[#35443A] flex items-center justify-between">
                <span className="text-[11px] text-[#5B6B60] dark:text-[#B2C0B5] font-medium">Demo as Faculty</span>
                <Link
                  to="/faculty/dashboard"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#245B45] dark:text-[#78A88B] group-hover:translate-x-0.5 transition-transform"
                >
                  <span>Explore dashboard</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* ADMINISTRATORS CARD */}
            <div
              id="admin-features"
              className="bg-[#FFFFFF] dark:bg-[#222E27] rounded-2xl border border-[#DCE5DA] dark:border-[#35443A] p-7 shadow-xs flex flex-col justify-between hover:border-[#245B45]/40 transition-all group"
            >
              <div className="space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between pb-4 border-b border-[#DCE5DA] dark:border-[#35443A]">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#5B6B60] dark:text-[#B2C0B5]">
                      For Security & Campus Admins
                    </span>
                    <h3 className="font-serif text-2xl font-bold text-[#17251E] dark:text-[#F0F4EE] mt-0.5">
                      Administrators
                    </h3>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-[#FCE9E7] dark:bg-[#3A1A18] text-[#B3261E] dark:text-[#F87171] flex items-center justify-center border border-[#B3261E]/20 dark:border-[#35443A]">
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                </div>

                <ul className="space-y-4">
                  <li className="flex items-start gap-3.5">
                    <div className="w-7 h-7 rounded-lg bg-[#F5F7F3] dark:bg-[#151B18] border border-[#DCE5DA] dark:border-[#35443A] flex items-center justify-center flex-shrink-0 mt-0.5">
                      <BarChart3 className="w-3.5 h-3.5 text-[#245B45] dark:text-[#78A88B]" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-[#17251E] dark:text-[#F0F4EE]">Review alerts sorted by calibrated risk score</h4>
                      <p className="text-xs text-[#5B6B60] dark:text-[#B2C0B5] mt-0.5 leading-relaxed">
                        Urgent and abnormal activities float straight to the top of your queue so you never miss a real threat to exams.
                      </p>
                    </div>
                  </li>

                  <li className="flex items-start gap-3.5">
                    <div className="w-7 h-7 rounded-lg bg-[#F5F7F3] dark:bg-[#151B18] border border-[#DCE5DA] dark:border-[#35443A] flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#245B45] dark:text-[#78A88B]" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-[#17251E] dark:text-[#F0F4EE]">Read the reasons behind each score</h4>
                      <p className="text-xs text-[#5B6B60] dark:text-[#B2C0B5] mt-0.5 leading-relaxed">
                        No confusing machine learning jargon: see everyday explanations detailing what raised suspicion and what looks normal.
                      </p>
                    </div>
                  </li>

                  <li className="flex items-start gap-3.5">
                    <div className="w-7 h-7 rounded-lg bg-[#F5F7F3] dark:bg-[#151B18] border border-[#DCE5DA] dark:border-[#35443A] flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Sliders className="w-3.5 h-3.5 text-[#245B45] dark:text-[#78A88B]" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-[#17251E] dark:text-[#F0F4EE]">Confirm, dismiss, or lock an account, with everything logged</h4>
                      <p className="text-xs text-[#5B6B60] dark:text-[#B2C0B5] mt-0.5 leading-relaxed">
                        Dismiss routine work with one click, confirm suspicious incidents, or freeze compromised accounts with a full audit log.
                      </p>
                    </div>
                  </li>
                </ul>
              </div>

              {/* Action footer */}
              <div className="pt-6 mt-6 border-t border-[#DCE5DA] dark:border-[#35443A] flex items-center justify-between">
                <span className="text-[11px] text-[#5B6B60] dark:text-[#B2C0B5] font-medium">Demo as Admin</span>
                <Link
                  to="/admin/dashboard"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#245B45] dark:text-[#78A88B] group-hover:translate-x-0.5 transition-all"
                >
                  <span>Open security command center</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER BANNER */}
      <footer className="relative z-10 w-full bg-[#245B45] dark:bg-[#1C2721] text-[#F0F4EE] py-12 px-6 mt-16 border-t border-[#194735] dark:border-[#35443A] transition-colors">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
          <div>
            <h4 className="font-serif text-2xl font-bold tracking-tight text-white">
              Your academic assets remain encrypted. Always.
            </h4>
            <p className="text-[#DCE5DA] dark:text-[#B2C0B5] text-sm mt-1">End-to-end encryption at rest with AES-256-GCM and verified audit integrity.</p>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle variant="pill" />
            <Link
              to="/login"
              className="bg-white text-[#245B45] font-bold text-xs px-5 py-2.5 rounded-full hover:bg-[#EAF0E7] transition-colors shadow-xs"
            >
              Access account
            </Link>
            <Link
              to="/activate"
              className="border border-[#DCE5DA]/60 text-white font-semibold text-xs px-5 py-2.5 rounded-full hover:bg-white/10 transition-colors"
            >
              Activate invitation
            </Link>
          </div>
        </div>
      </footer>

      {/* PLAIN ENGLISH GUIDE MODAL */}
      <PlainEnglishGuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
      />
    </div>
  );
}

export default LandingPage;
