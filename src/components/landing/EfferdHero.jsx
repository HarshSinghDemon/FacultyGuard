/**
 * @efferd/hero-2 — Institutional Enterprise Hero Section
 * Restrained composition, subtle vertical guidelines, DecorIcon corner marks, and clean Sora typography.
 * Headline: "Protect academic documents. Understand every access."
 * Supporting text: "Faculty Guard helps institutions secure academic documents, monitor access and identify unusual activity with explainable security intelligence."
 * 5 Brand Tokens: Linen (#F0ECE5), Obsidian (#111318), Gold (#C7A86B), Deep Green (#263B37), Sage (#7AA88E).
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, ArrowRight, Lock, FileText, CheckCircle2, Eye, ShieldAlert } from 'lucide-react';
import { DecorIcon } from '../common/DecorIcon.jsx';
import { RiskMark } from '../common/RiskBadge.jsx';

export function EfferdHero() {
  return (
    <section className="relative w-full max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-12">
      {/* Background Subtle Accent Guidelines */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute inset-y-0 left-6 sm:left-12 w-px bg-gradient-to-b from-transparent via-[#DDD8CE]/60 dark:via-[#30383A]/60 to-transparent" />
        <div className="absolute inset-y-0 right-6 sm:right-12 w-px bg-gradient-to-b from-transparent via-[#DDD8CE]/60 dark:via-[#30383A]/60 to-transparent" />
      </div>

      <div className="relative border border-[#DDD8CE] dark:border-[#30383A] rounded-3xl bg-[#FAF8F4]/80 dark:bg-[#1B2026]/80 backdrop-blur-sm p-6 sm:p-10 lg:p-12 shadow-xs overflow-hidden">
        {/* Corner Decor Icons */}
        <DecorIcon position="top-left" />
        <DecorIcon position="top-right" />
        <DecorIcon position="bottom-left" />
        <DecorIcon position="bottom-right" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* LEFT: RESTRAINED ENTERPRISE COPY */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8E4DA] dark:bg-[#232A30] text-[#263B37] dark:text-[#7AA88E] text-[11px] font-mono font-semibold border border-[#DDD8CE] dark:border-[#30383A]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#C7A86B]" />
              <span>ACADEMIC DOCUMENT INTELLIGENCE</span>
            </div>

            <h1 className="font-heading text-3xl sm:text-4xl lg:text-[3.25rem] font-bold tracking-tight text-[#111318] dark:text-[#F0ECE5] leading-[1.12]">
              Protect academic documents. Understand every access.
            </h1>

            <p className="text-sm sm:text-base text-[#555D59] dark:text-[#BBB9B0] leading-relaxed max-w-xl">
              Faculty Guard helps institutions secure academic documents, monitor access and identify unusual activity with explainable security intelligence.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#platform"
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#263B37] hover:bg-[#1D302C] text-[#F0ECE5] font-medium text-xs shadow-xs transition-all hover:translate-y-[-1px] cursor-pointer"
              >
                <span>Explore the Platform</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>

              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#DDD8CE] dark:border-[#30383A] bg-[#FFFFFF] dark:bg-[#232A30] text-[#111318] dark:text-[#F0ECE5] font-medium text-xs hover:bg-[#E8E4DA] dark:hover:bg-[#171B20] transition-colors"
              >
                <span>Sign In</span>
              </Link>
            </div>

            <div className="pt-3 border-t border-[#DDD8CE]/60 dark:border-[#30383A]/60 flex items-center gap-6 text-[11px] font-mono text-[#838780] dark:text-[#767E80]">
              <div className="flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[#263B37] dark:text-[#7AA88E]" />
                <span>Zero-trust repository permissions</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#237A53] dark:text-[#4ADE80]" />
                <span>Causal anomaly scoring</span>
              </div>
            </div>
          </div>

          {/* RIGHT: ACTUAL PRODUCT INTERFACE PREVIEW (NO FAKE LIVE DATA) */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] bg-[#FFFFFF] dark:bg-[#232A30] p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#DDD8CE] dark:border-[#30383A]">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-[#237A53] dark:bg-[#4ADE80]" />
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#111318] dark:text-[#F0ECE5]">
                    Protected Repository View
                  </span>
                </div>
                <span className="text-[10px] font-mono text-[#838780]">Physics Vault</span>
              </div>

              {/* Sample Actual Document Elements */}
              <div className="space-y-2.5 text-xs">
                <div className="p-3 rounded-xl border border-[#DDD8CE] dark:border-[#30383A] bg-[#FAF8F4] dark:bg-[#1B2026] flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <FileText className="w-4 h-4 text-[#263B37] dark:text-[#7AA88E]" />
                    <div>
                      <div className="font-semibold text-[#111318] dark:text-[#F0ECE5]">Physics Sem 3 Final.pdf</div>
                      <div className="text-[10px] text-[#838780] font-mono">Exam Paper · 1.4 MB · Only Me</div>
                    </div>
                  </div>
                  <RiskMark type="normal" label="Normal" />
                </div>

                <div className="p-3 rounded-xl border border-[#B3261E]/30 bg-[#FCE9E7]/40 dark:bg-[#3A1A18]/40 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <ShieldAlert className="w-4 h-4 text-[#B3261E] dark:text-[#F87171]" />
                    <div>
                      <div className="font-semibold text-[#B3261E] dark:text-[#F87171]">Off-Hours Bulk Download</div>
                      <div className="text-[10px] text-[#838780] font-mono">41 papers in 6 min · Anomaly 0.91</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#FCE9E7] dark:bg-[#3A1A18] text-[#B3261E] dark:text-[#F87171] font-bold">
                    Flagged
                  </span>
                </div>

                <div className="p-3 rounded-xl border border-[#DDD8CE] dark:border-[#30383A] bg-[#FAF8F4] dark:bg-[#1B2026] flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <FileText className="w-4 h-4 text-[#263B37] dark:text-[#7AA88E]" />
                    <div>
                      <div className="font-semibold text-[#111318] dark:text-[#F0ECE5]">Thin Film Study Draft.pdf</div>
                      <div className="text-[10px] text-[#838780] font-mono">Research · Department Access</div>
                    </div>
                  </div>
                  <RiskMark type="normal" label="Normal" />
                </div>
              </div>

              <div className="pt-2 border-t border-[#DDD8CE]/60 dark:border-[#30383A]/60 flex items-center justify-between text-[11px] font-mono text-[#838780]">
                <span>Integrity: SHA-256 Validated</span>
                <span className="text-[#237A53] dark:text-[#4ADE80]">Surveillance Active</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default EfferdHero;
