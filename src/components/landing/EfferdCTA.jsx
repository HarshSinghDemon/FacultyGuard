/**
 * @efferd/cta-3 — Institutional Call To Action
 * Fulfills Priority 4 exact requirements:
 * Content short: "Bring confidence to academic document security."
 * Button: "Get Started" -> /signup
 * Palette: Sage (#9CAF88), Off-White (#F7F5EF), Tomato (#E85D3F), Border (#DDE2D7).
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { DecorIcon } from '../common/DecorIcon.jsx';

export function EfferdCTA() {
  const navigate = useNavigate();

  return (
    <section className="relative w-full max-w-4xl mx-auto px-4 sm:px-6 my-12 sm:my-16">
      <div className="relative border border-[#DDE2D7] dark:border-[#424A40] rounded-3xl bg-[#FFFFFF] dark:bg-[#30382F] px-6 py-10 sm:px-12 sm:py-14 text-center overflow-hidden shadow-xs">
        <DecorIcon position="top-left" />
        <DecorIcon position="top-right" />
        <DecorIcon position="bottom-left" />
        <DecorIcon position="bottom-right" />

        <div className="max-w-xl mx-auto space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E9EDE4] dark:bg-[#272E26] text-[#536052] dark:text-[#CBD2C5] text-[11px] font-mono font-semibold">
            <ShieldCheck className="w-3.5 h-3.5 text-[#9CAF88]" />
            <span>INSTITUTIONAL ROLLOUT READY</span>
          </div>

          <h2 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#242922] dark:text-[#F7F5EF]">
            Bring confidence to academic document security.
          </h2>

          <div className="pt-2 flex justify-center">
            <button
              type="button"
              onClick={() => navigate('/signup')}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-[#9CAF88] hover:bg-[#8A9D76] text-[#242922] font-semibold text-xs shadow-xs transition-all hover:translate-y-[-1px] cursor-pointer"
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
