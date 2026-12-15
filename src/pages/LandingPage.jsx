/**
 * LANDING PAGE — Institutional Academic Security (Light-first Warm Editorial)
 * Preserves EfferdHeader, EfferdHero, EfferdCTA, EfferdFooter.
 * Lazy-loads FacultyTextWave & FacultyProductGallery with fixed-height placeholders (CLS = 0).
 */

import React, { Suspense, lazy } from 'react';
import { EfferdHeader } from '../components/landing/EfferdHeader.jsx';
import { EfferdHero } from '../components/landing/EfferdHero.jsx';
import { MinimalFeatureShowcase } from '../components/landing/MinimalFeatureShowcase.jsx';
import { SecurityBenefits } from '../components/landing/SecurityBenefits.jsx';
import { EfferdCTA } from '../components/landing/EfferdCTA.jsx';
import { EfferdFooter } from '../components/landing/EfferdFooter.jsx';

const FacultyTextWave = lazy(() => import('../components/threeui/FacultyTextWave.tsx'));
const FacultyProductGallery = lazy(() => import('../components/threeui/FacultyProductGallery.tsx'));

function TextWaveFallback() {
  return (
    <div
      aria-hidden="true"
      className="w-full h-[120px] sm:h-[144px] border-y border-[var(--ws-border)] bg-[var(--ws-bg)] my-4 sm:my-8 flex items-center justify-center text-xs font-medium tracking-widest text-[var(--ws-text-secondary)]"
    >
      ACADEMIC DOCUMENT SECURITY
    </div>
  );
}

function GalleryFallback() {
  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="h-[420px] rounded-3xl border border-[var(--ws-border)] bg-[var(--ws-surface)]" />
    </section>
  );
}

export function LandingPage() {
  return (
    <div className="relative min-h-screen bg-[var(--ws-bg)] text-[var(--ws-text)] transition-colors duration-200 flex flex-col justify-between overflow-x-hidden selection:bg-[var(--ws-accent-soft)] selection:text-[var(--ws-text)]">
      <EfferdHeader />

      <main className="relative z-10 w-full">
        <EfferdHero />

        <Suspense fallback={<TextWaveFallback />}>
          <FacultyTextWave />
        </Suspense>

        <MinimalFeatureShowcase />

        <Suspense fallback={<GalleryFallback />}>
          <FacultyProductGallery />
        </Suspense>

        <SecurityBenefits />
        <EfferdCTA />
      </main>

      <EfferdFooter />
    </div>
  );
}

export default LandingPage;
