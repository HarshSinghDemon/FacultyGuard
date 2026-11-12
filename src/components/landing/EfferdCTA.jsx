/**
 * @efferd/cta-3 — Institutional Call To Action
 * Soft Botanical Enterprise · Sage × Warm Ivory × Tomato
 * Copy: "Give your institution greater control over academic security."
 * Button: "Get Started" (Tomato Red #E85D3F)
 * Surface: Tasteful sage surface (#EEF1E9 / #9CAF88)
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';

export function EfferdCTA() {
  const navigate = useNavigate();

  return (
    <section className="relative w-full max-w-4xl mx-auto px-4 sm:px-6 my-10 sm:my-16">
      <div className="relative border border-[#DFE4D9] dark:border-[#454D42] rounded-3xl bg-[#EEF1E9] dark:bg-[#282F26] px-6 py-10 sm:px-12 sm:py-14 text-center overflow-hidden shadow-xs">
        
        {/* Subtle accent glow */}
        <div className="absolute -left-12 -top-12 w-48 h-48 rounded-full bg-[#9CAF88]/20 blur-xl pointer-events-none" />
        <div className="absolute -right-12 -bottom-12 w-48 h-48 rounded-full bg-[#E85D3F]/10 blur-xl pointer-events-none" />

        <div className="max-w-xl mx-auto space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white dark:bg-[#30382F] text-[#536052] dark:text-[#D1D6CA] text-[11px] font-medium border border-[#DFE4D9] dark:border-[#454D42]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#9CAF88]" />
            <span className="uppercase tracking-wider font-semibold text-[10px]">INSTITUTIONAL ENROLLMENT</span>
          </div>

          <h2 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-[#242922] dark:text-[#F7F5EF] leading-snug">
            Give your institution greater control over academic security
          </h2>

          <p className="text-xs sm:text-sm text-[#536052] dark:text-[#D1D6CA] max-w-md mx-auto leading-relaxed">
            Protect confidential exam drafts, research papers, and student evaluations with continuous anomaly surveillance.
          </p>

          <div className="pt-2 flex justify-center">
            {/* PRIMARY ACTION BUTTON: TOMATO RED */}
            <button
              type="button"
              onClick={() => navigate('/signup')}
              className="inline-flex items-center gap-2 px-8 py-3 rounded-xl bg-[#E85D3F] hover:bg-[#CF5037] text-white font-semibold text-xs shadow-xs transition-all hover:translate-y-[-1px] cursor-pointer"
            >
              <span>Get Started</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

      </div>
    </section>
  );
}

export default EfferdCTA;
