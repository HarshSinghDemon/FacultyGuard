/**
 * LAYER 1 — PRESENTATION LANDING PAGE
 * Modern Academic Security SaaS Design System (Premium Enterprise Direction)
 * Efferd Components: @efferd/header-2, @efferd/hero-2, @efferd/cta-3, @efferd/footer-3
 * Transitions.dev integration
 * Mandatory 5-Brand Color System: Linen (#F0ECE5), Obsidian (#111318), Gold (#C7A86B), Deep Green (#263B37), Sage (#7AA88E).
 * Typography: Sora (headings), Inter (body/UI), JetBrains Mono (codes).
 */

import React, { useState } from 'react';
import { EfferdHeader } from '../components/landing/EfferdHeader.jsx';
import { EfferdHero } from '../components/landing/EfferdHero.jsx';
import { MinimalFeatureShowcase } from '../components/landing/MinimalFeatureShowcase.jsx';
import { SecurityBenefits } from '../components/landing/SecurityBenefits.jsx';
import { EfferdCTA } from '../components/landing/EfferdCTA.jsx';
import { EfferdFooter } from '../components/landing/EfferdFooter.jsx';
import { PlainEnglishGuideModal } from '../components/common/PlainEnglishGuide.jsx';

export function LandingPage() {
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  return (
    <div className="relative min-h-screen bg-[#F0ECE5] dark:bg-[#111318] text-[#111318] dark:text-[#F0ECE5] flex flex-col justify-between overflow-x-hidden transition-colors selection:bg-[#DDD8CE] selection:text-[#111318] dark:selection:bg-[#263B37] dark:selection:text-[#F0ECE5]">
      {/* SECTION 1: HEADER (@efferd/header-2) */}
      <EfferdHeader />

      <main className="relative z-10 w-full space-y-16 sm:space-y-24">
        {/* SECTION 2: HERO (@efferd/hero-2) */}
        <EfferdHero onOpenGuide={() => setIsGuideOpen(true)} />

        {/* SECTION 3: CORE CAPABILITIES (MINIMAL PRODUCT FEATURE SHOWCASE) */}
        <MinimalFeatureShowcase />

        {/* SECTION 4: WHY ACADEMIC INSTITUTIONS CHOOSE FACULTY GUARD */}
        <SecurityBenefits />

        {/* SECTION 5: HIGH-IMPACT CALL TO ACTION (@efferd/cta-3) */}
        <EfferdCTA />
      </main>

      {/* SECTION 6: INSTITUTIONAL FOOTER (@efferd/footer-3) */}
      <EfferdFooter />

      {/* OPTIONAL PLAIN ENGLISH GUIDE MODAL */}
      <PlainEnglishGuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
      />
    </div>
  );
}

export default LandingPage;
