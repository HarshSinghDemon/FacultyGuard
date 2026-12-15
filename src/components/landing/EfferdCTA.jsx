/**
 * @efferd/cta-3 — Institutional Call To Action (Theme C)
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { DecorIcon } from '../common/DecorIcon.jsx';

export function EfferdCTA() {
  const navigate = useNavigate();

  return (
    <section className="relative w-full max-w-4xl mx-auto px-4 sm:px-6 my-10 sm:my-16">
      <div className="relative border border-[var(--ws-border-strong)] rounded-3xl bg-[var(--ws-surface-subtle)] px-6 py-10 sm:px-12 sm:py-14 text-center shadow-2xs">
        <DecorIcon position="top-left" />
        <DecorIcon position="top-right" />
        <DecorIcon position="bottom-left" />
        <DecorIcon position="bottom-right" />

        <div className="max-w-lg mx-auto space-y-5">
          <h2 className="font-editorial text-3xl sm:text-4xl font-medium tracking-tight text-[var(--ws-text)] leading-snug">
            Bring clarity to academic security.
          </h2>

          <p className="text-sm text-[var(--ws-text-secondary)] leading-relaxed">
            Create your verified institutional account to store, organize, and monitor academic documents safely.
          </p>

          <div className="pt-1 flex justify-center">
            <button
              type="button"
              onClick={() => navigate('/signup')}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-[#C96A4B] hover:bg-[#B45A3D] text-white font-semibold text-sm shadow-2xs transition-colors cursor-pointer"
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
