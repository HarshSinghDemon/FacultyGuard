/**
 * @efferd/cta-3 — Institutional Call To Action
 * Dashed center divider, 4-corner DecorIcon markers, Sora typography, and high-contrast actions.
 * Mandatory 5-Brand Color System: Linen (#F0ECE5), Obsidian (#111318), Gold (#C7A86B), Deep Green (#263B37), Sage (#7AA88E).
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Lock } from 'lucide-react';
import { DecorIcon } from '../common/DecorIcon.jsx';

export function EfferdCTA() {
  const navigate = useNavigate();

  return (
    <section className="relative w-full max-w-4xl mx-auto px-4 sm:px-6 my-16">
      <div className="relative border border-[#DDD8CE] dark:border-[#30383A] rounded-3xl bg-[#FAF8F4] dark:bg-[#1B2026] px-6 py-12 sm:px-12 sm:py-16 text-center overflow-hidden shadow-sm">
        {/* Corner Decor Icons */}
        <DecorIcon position="top-left" />
        <DecorIcon position="top-right" />
        <DecorIcon position="bottom-left" />
        <DecorIcon position="bottom-right" />

        {/* Center Dashed Aesthetic Line */}
        <div className="absolute top-0 left-1/2 -z-10 h-full border-l border-dashed border-[#DDD8CE] dark:border-[#30383A]" />

        <div className="max-w-2xl mx-auto space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8E4DA] dark:bg-[#232A30] text-[#263B37] dark:text-[#7AA88E] text-[11px] font-mono font-semibold">
            <ShieldCheck className="w-3.5 h-3.5 text-[#C7A86B]" />
            <span>INSTITUTIONAL ROLLOUT READY</span>
          </div>

          <h2 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#111318] dark:text-[#F0ECE5]">
            Bring clarity to institutional security.
          </h2>

          <p className="text-sm sm:text-base text-[#555D59] dark:text-[#BBB9B0] leading-relaxed">
            Deploy Faculty Guard across your department or university in less than an hour.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/signup')}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#263B37] hover:bg-[#1D302C] text-[#F0ECE5] font-medium text-xs shadow-sm transition-all hover:translate-y-[-1px] cursor-pointer"
            >
              <span>Get Started</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => navigate('/login')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#DDD8CE] dark:border-[#30383A] bg-[#FFFFFF] dark:bg-[#232A30] text-[#111318] dark:text-[#F0ECE5] font-medium text-xs hover:bg-[#E8E4DA] dark:hover:bg-[#171B20] transition-colors cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5 text-[#838780]" />
              <span>Explore Faculty Guard</span>
            </button>
          </div>

          <p className="text-[11px] font-mono text-[#838780] dark:text-[#767E80] pt-2">
            SOC2 Type II Compliant · FERPA Aligned · Zero Vendor Data Retention
          </p>
        </div>
      </div>
    </section>
  );
}

export default EfferdCTA;
