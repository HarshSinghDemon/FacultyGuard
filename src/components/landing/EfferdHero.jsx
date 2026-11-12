/**
 * @efferd/hero-2 — Institutional Academic Security Hero Section
 * Soft Botanical Enterprise · Sage × Warm Ivory × Tomato
 * Left: Understated eyebrow, editorial headline, short copy, tomato primary CTA, quiet secondary
 * Right: Soft sage field with real, compact document security vault preview
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, ArrowRight, Lock, FileText, CheckCircle2, Eye, ShieldAlert } from 'lucide-react';

export function EfferdHero() {
  return (
    <section className="relative w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-8 sm:pb-14">
      <div className="relative border border-[#DFE4D9] dark:border-[#454D42] rounded-3xl bg-[#FFFFFF] dark:bg-[#30382F] p-6 sm:p-10 lg:p-12 shadow-xs overflow-hidden">
        
        {/* Subtle decorative grid/field accent */}
        <div className="absolute -right-20 -top-20 w-80 h-80 rounded-full bg-[#EEF1E9]/60 dark:bg-[#282F26]/60 blur-2xl pointer-events-none" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* LEFT: EDITORIAL COMPOSITION */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EEF1E9] dark:bg-[#282F26] text-[#536052] dark:text-[#D1D6CA] text-[11px] font-medium border border-[#DFE4D9] dark:border-[#454D42]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#9CAF88]" />
              <span className="uppercase tracking-wider font-semibold text-[10px]">ACADEMIC DOCUMENT VAULT</span>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl lg:text-[3.25rem] font-bold tracking-tight text-[#242922] dark:text-[#F7F5EF] leading-[1.12]">
              Protect what matters in academia
            </h1>

            <p className="text-base sm:text-lg text-[#536052] dark:text-[#D1D6CA] leading-relaxed max-w-xl font-normal">
              Secure academic documents, understand access activity and keep institutional research protected — in one place.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {/* PRIMARY CTA: TOMATO RED */}
              <a
                href="#platform"
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#E85D3F] hover:bg-[#CF5037] text-white font-semibold text-xs shadow-xs transition-all hover:translate-y-[-1px] cursor-pointer"
              >
                <span>Explore Faculty Guard</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>

              {/* SECONDARY CTA: PALE SAGE / OFF-WHITE */}
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#DFE4D9] dark:border-[#454D42] bg-[#EEF1E9] dark:bg-[#282F26] text-[#242922] dark:text-[#F7F5EF] font-medium text-xs hover:bg-[#DFE4D9] dark:hover:bg-[#344033] transition-colors"
              >
                <span>Sign In</span>
              </Link>
            </div>

            <div className="pt-4 border-t border-[#DFE4D9] dark:border-[#454D42] flex flex-wrap items-center gap-6 text-[11px] text-[#838A7E] dark:text-[#8E9888]">
              <div className="flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[#9CAF88]" />
                <span>AES-256 vault encryption</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#9CAF88]" />
                <span>Explainable SHAP telemetry</span>
              </div>
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#9CAF88]" />
                <span>WebAuthn passkey ready</span>
              </div>
            </div>
          </div>

          {/* RIGHT: REAL COMPACT INTERFACE PREVIEW ON SOFT SAGE FIELD */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[#DFE4D9] dark:border-[#454D42] bg-[#EEF1E9] dark:bg-[#282F26] p-4 sm:p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between pb-3 border-b border-[#DFE4D9] dark:border-[#454D42]">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#9CAF88]" />
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#242922] dark:text-[#F7F5EF]">
                    Departmental Vault
                  </span>
                </div>
                <span className="text-[10px] text-[#536052] dark:text-[#D1D6CA]">
                  Physics · 6 files guarded
                </span>
              </div>

              {/* Real Academic Document Items */}
              <div className="space-y-2.5 text-xs">
                <div className="p-3 rounded-xl border border-[#DFE4D9] dark:border-[#454D42] bg-[#FFFFFF] dark:bg-[#30382F] flex items-center justify-between shadow-2xs">
                  <div className="flex items-center gap-2.5 min-w-0 pr-2">
                    <FileText className="w-4 h-4 text-[#9CAF88] flex-shrink-0" />
                    <div className="truncate">
                      <div className="font-semibold text-[#242922] dark:text-[#F7F5EF] truncate">
                        Physics Sem 3 paper.pdf
                      </div>
                      <div className="text-[10px] text-[#838A7E] dark:text-[#8E9888]">
                        Exam Draft · SHA-256 Verified
                      </div>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-[#FCE9E7] text-[#E85D3F] border border-[#E85D3F]/20 flex-shrink-0">
                    0.91 High
                  </span>
                </div>

                <div className="p-3 rounded-xl border border-[#DFE4D9] dark:border-[#454D42] bg-[#FFFFFF] dark:bg-[#30382F] flex items-center justify-between shadow-2xs">
                  <div className="flex items-center gap-2.5 min-w-0 pr-2">
                    <FileText className="w-4 h-4 text-[#9CAF88] flex-shrink-0" />
                    <div className="truncate">
                      <div className="font-semibold text-[#242922] dark:text-[#F7F5EF] truncate">
                        Thin film study draft.pdf
                      </div>
                      <div className="text-[10px] text-[#838A7E] dark:text-[#8E9888]">
                        Research · Faculty Access Only
                      </div>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-[#FEF3C7] text-[#D97706] border border-[#D97706]/20 flex-shrink-0">
                    0.58 Med
                  </span>
                </div>

                <div className="p-3 rounded-xl border border-[#DFE4D9] dark:border-[#454D42] bg-[#FFFFFF] dark:bg-[#30382F] flex items-center justify-between shadow-2xs">
                  <div className="flex items-center gap-2.5 min-w-0 pr-2">
                    <FileText className="w-4 h-4 text-[#9CAF88] flex-shrink-0" />
                    <div className="truncate">
                      <div className="font-semibold text-[#242922] dark:text-[#F7F5EF] truncate">
                        Sem 2 question bank.xlsx
                      </div>
                      <div className="text-[10px] text-[#838A7E] dark:text-[#8E9888]">
                        Teaching · Encrypted at Rest
                      </div>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-[#E5F4EB] text-[#2D6A4F] border border-[#2D6A4F]/20 flex-shrink-0">
                    0.09 Safe
                  </span>
                </div>
              </div>

              {/* Lower summary status */}
              <div className="pt-2 flex items-center justify-between text-[11px] text-[#536052] dark:text-[#D1D6CA]">
                <span className="flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-[#9CAF88]" />
                  <span>Real-time access surveillance</span>
                </span>
                <span className="font-mono text-[10px] text-[#838A7E]">99.9% uptime</span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}

export default EfferdHero;
