/**
 * @efferd/hero-2 — Institutional Enterprise Hero Section
 * Fulfills Priority 4 exact requirements:
 * Heading: "Your academic documents deserve better protection."
 * Supporting copy: "Secure institutional documents, monitor access and understand unusual activity — all in one place."
 * Primary button: "Explore Faculty Guard" -> #platform
 * Secondary button: "Sign In" -> /login
 * Palette: Sage (#9CAF88), Off-White (#F7F5EF), Tomato (#E85D3F), Ink (#242922).
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, ArrowRight, Lock, FileText, CheckCircle2 } from 'lucide-react';
import { DecorIcon } from '../common/DecorIcon.jsx';

export function EfferdHero() {
  return (
    <section className="relative w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-8 sm:pb-12">
      <div className="relative border border-[#DDE2D7] dark:border-[#424A40] rounded-3xl bg-[#FFFFFF]/90 dark:bg-[#30382F]/90 backdrop-blur-sm p-6 sm:p-10 lg:p-12 shadow-xs overflow-hidden">
        {/* Subtle corner marks */}
        <DecorIcon position="top-left" />
        <DecorIcon position="top-right" />
        <DecorIcon position="bottom-left" />
        <DecorIcon position="bottom-right" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* LEFT: MINIMAL, POWERFUL COPY */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E9EDE4] dark:bg-[#272E26] text-[#536052] dark:text-[#CBD2C5] text-[11px] font-mono font-semibold border border-[#DDE2D7] dark:border-[#424A40]">
              <span className="w-2 h-2 rounded-full bg-[#9CAF88]" />
              <span>ACADEMIC DOCUMENT SECURITY</span>
            </div>

            <h1 className="font-heading text-3xl sm:text-4xl lg:text-[3.25rem] font-bold tracking-tight text-[#242922] dark:text-[#F7F5EF] leading-[1.12]">
              Your academic documents deserve better protection.
            </h1>

            <p className="text-base sm:text-lg text-[#536052] dark:text-[#CBD2C5] leading-relaxed max-w-xl">
              Secure institutional documents, monitor access and understand unusual activity — all in one place.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="#platform"
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#9CAF88] hover:bg-[#8A9D76] text-[#242922] font-semibold text-xs shadow-xs transition-all hover:translate-y-[-1px] cursor-pointer"
              >
                <span>Explore Faculty Guard</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>

              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#DDE2D7] dark:border-[#424A40] bg-[#FFFFFF] dark:bg-[#384237] text-[#242922] dark:text-[#F7F5EF] font-medium text-xs hover:bg-[#E9EDE4] dark:hover:bg-[#272E26] transition-colors"
              >
                <span>Sign In</span>
              </Link>
            </div>

            <div className="pt-4 border-t border-[#DDE2D7]/80 dark:border-[#424A40]/80 flex items-center gap-6 text-[11px] font-mono text-[#7D8678] dark:text-[#8E9888]">
              <div className="flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[#9CAF88]" />
                <span>Zero-trust repository clearance</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#9CAF88]" />
                <span>Explainable causal insights</span>
              </div>
            </div>
          </div>

          {/* RIGHT: CLEAN, STATIC REPOSITORY PREVIEW */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[#DDE2D7] dark:border-[#424A40] bg-[#F7F5EF] dark:bg-[#272E26] p-5 shadow-xs space-y-3.5">
              <div className="flex items-center justify-between pb-3 border-b border-[#DDE2D7] dark:border-[#424A40]">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-[#9CAF88]" />
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#242922] dark:text-[#F7F5EF]">
                    Protected Vault
                  </span>
                </div>
                <span className="text-[10px] font-mono text-[#7D8678] dark:text-[#8E9888]">Physics Department</span>
              </div>

              {/* Real Academic Items */}
              <div className="space-y-2 text-xs">
                <div className="p-3 rounded-xl border border-[#DDE2D7] dark:border-[#424A40] bg-[#FFFFFF] dark:bg-[#30382F] flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <FileText className="w-4 h-4 text-[#9CAF88]" />
                    <div>
                      <div className="font-semibold text-[#242922] dark:text-[#F7F5EF]">Physics Sem 3 Final.pdf</div>
                      <div className="text-[10px] text-[#7D8678] dark:text-[#8E9888] font-mono">Exam Draft · Only Me</div>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-[#E9EDE4] dark:bg-[#384237] text-[#536052] dark:text-[#CBD2C5]">
                    Protected
                  </span>
                </div>

                <div className="p-3 rounded-xl border border-[#DDE2D7] dark:border-[#424A40] bg-[#FFFFFF] dark:bg-[#30382F] flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <FileText className="w-4 h-4 text-[#9CAF88]" />
                    <div>
                      <div className="font-semibold text-[#242922] dark:text-[#F7F5EF]">Optics Lab Exam Key.pdf</div>
                      <div className="text-[10px] text-[#7D8678] dark:text-[#8E9888] font-mono">Grading Rubric · Dean Shared</div>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-[#E9EDE4] dark:bg-[#384237] text-[#536052] dark:text-[#CBD2C5]">
                    Audit On
                  </span>
                </div>
              </div>

              <div className="p-2.5 rounded-xl border border-[#DDE2D7] dark:border-[#424A40] bg-[#FFFFFF]/60 dark:bg-[#30382F]/60 flex items-center justify-between text-[11px] font-mono text-[#7D8678] dark:text-[#8E9888]">
                <span>Telemetry Status</span>
                <span className="text-[#9CAF88] font-semibold">Active &amp; Guarded</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default EfferdHero;
