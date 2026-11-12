/**
 * @efferd/hero-2 — Institutional Hero Section
 * Faded vertical guidelines, DecorIcon corner marks, Sora headings, and live telemetry preview.
 * Mandatory 5-Brand Color System: Linen (#F0ECE5), Obsidian (#111318), Gold (#C7A86B), Deep Green (#263B37), Sage (#7AA88E).
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, ArrowRight, Lock, Activity, Eye, FileText } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { DecorIcon } from '../common/DecorIcon.jsx';
import { LiveActivity } from '../LiveActivity.jsx';
import { LearnMoreHover, ShimmerText } from '../transitions/index.jsx';

export function EfferdHero({ onOpenGuide }) {
  const navigate = useNavigate();

  return (
    <section className="relative w-full max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-16">
      {/* Background Accent Guidelines */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute inset-y-0 left-6 sm:left-12 w-px bg-gradient-to-b from-transparent via-[#DDD8CE] dark:via-[#30383A] to-transparent opacity-60" />
        <div className="absolute inset-y-0 right-6 sm:right-12 w-px bg-gradient-to-b from-transparent via-[#DDD8CE] dark:via-[#30383A] to-transparent opacity-60" />
      </div>

      <div className="relative border border-[#DDD8CE] dark:border-[#30383A] rounded-3xl bg-[#FAF8F4]/70 dark:bg-[#1B2026]/70 backdrop-blur-sm p-6 sm:p-10 lg:p-12 shadow-sm overflow-hidden">
        {/* Corner Decor Icons */}
        <DecorIcon position="top-left" />
        <DecorIcon position="top-right" />
        <DecorIcon position="bottom-left" />
        <DecorIcon position="bottom-right" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* LEFT: TEXT CONTENT */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8E4DA] dark:bg-[#232A30] text-[#263B37] dark:text-[#7AA88E] text-[11px] font-mono font-semibold border border-[#DDD8CE] dark:border-[#30383A]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#C7A86B]" />
              <span>ACADEMIC INTEGRITY INTELLIGENCE</span>
            </div>

            <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#111318] dark:text-[#F0ECE5] leading-[1.12]">
              Detect exam paper leaks & research tampering before publication.
            </h1>

            <p className="text-sm sm:text-base text-[#555D59] dark:text-[#BBB9B0] leading-relaxed max-w-xl">
              Faculty Guard monitors exam drafts, grading criteria, and departmental vaults in real time. Continuous risk scoring detects off-hour exfiltration, unusual privilege escalation, and anomalous bulk downloads.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('/signup')}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#263B37] hover:bg-[#1D302C] text-[#F0ECE5] font-medium text-xs shadow-sm transition-all hover:translate-y-[-1px] cursor-pointer"
              >
                <span>Deploy Vault</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => {
                  const el = document.querySelector('#how-it-works');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#DDD8CE] dark:border-[#30383A] bg-[#FFFFFF] dark:bg-[#232A30] text-[#111318] dark:text-[#F0ECE5] font-medium text-xs hover:bg-[#E8E4DA] dark:hover:bg-[#171B20] transition-colors cursor-pointer"
              >
                Inspect Telemetry
              </button>

              {onOpenGuide && (
                <button
                  type="button"
                  onClick={onOpenGuide}
                  className="px-4 py-2.5 text-xs text-[#555D59] dark:text-[#BBB9B0] hover:text-[#111318] dark:hover:text-[#F0ECE5] font-medium transition-colors"
                >
                  Plain English Guide
                </button>
              )}
            </div>

            <div className="pt-3 border-t border-[#DDD8CE]/60 dark:border-[#30383A]/60 flex items-center gap-6 text-[11px] font-mono text-[#838780] dark:text-[#767E80]">
              <div className="flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[#263B37] dark:text-[#7AA88E]" />
                <span>Zero-trust permissioning</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-[#C7A86B]" />
                <span>Sub-second causal scoring</span>
              </div>
            </div>
          </div>

          {/* RIGHT: LIVE TELEMETRY PREVIEW */}
          <div className="lg:col-span-5">
            <LiveActivity />
          </div>
        </div>
      </div>
    </section>
  );
}

export default EfferdHero;
