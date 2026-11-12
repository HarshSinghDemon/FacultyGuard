/**
 * LAYER 1 — PRESENTATION LANDING PAGE
 * Modern Academic Security SaaS Design System (Priority 4 Clean Structure)
 * 1. SECTION 1: HEADER (@efferd/header-2)
 * 2. SECTION 2: HERO (@efferd/hero-2)
 * 3. SECTION 3: RESTORED SCROLLING TEXT MARQUEE (Priority 2)
 * 4. SECTION 4: MINIMAL PRODUCT FEATURE SHOWCASE (4 Core Features)
 * 5. SECTION 5: CTA (@efferd/cta-3)
 * 6. SECTION 6: FOOTER (@efferd/footer-3)
 * Palette: Sage (#9CAF88), Off-White (#F7F5EF), Tomato (#E85D3F), Border (#DDE2D7).
 */

import React, { useState } from 'react';
import { EfferdHeader } from '../components/landing/EfferdHeader.jsx';
import { EfferdHero } from '../components/landing/EfferdHero.jsx';
import { ScrollingTextMarquee } from '../components/landing/ScrollingTextMarquee.jsx';
import { MinimalFeatureShowcase } from '../components/landing/MinimalFeatureShowcase.jsx';
import { EfferdCTA } from '../components/landing/EfferdCTA.jsx';
import { EfferdFooter } from '../components/landing/EfferdFooter.jsx';
import { PlainEnglishGuideModal } from '../components/common/PlainEnglishGuide.jsx';

export function LandingPage() {
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  return (
    <div className="relative min-h-screen bg-[#F7F5EF] dark:bg-[#20251F] text-[#242922] dark:text-[#F7F5EF] flex flex-col justify-between overflow-x-hidden transition-colors selection:bg-[#E9EDE4] selection:text-[#242922] dark:selection:bg-[#30382F] dark:selection:text-[#F7F5EF]">
      {/* SECTION 1: HEADER */}
      <EfferdHeader />

      <main className="relative z-10 w-full space-y-6 sm:space-y-10">
        {/* SECTION 2: HERO */}
        <EfferdHero />

        {/* SECTION 3: RESTORED SCROLLING TEXT ANIMATION */}
        <ScrollingTextMarquee />

        {/* SECTION 4: MINIMAL PRODUCT FEATURE SHOWCASE */}
        <MinimalFeatureShowcase />

        {/* SECTION 5: HIGH-IMPACT CALL TO ACTION */}
        <EfferdCTA />
      </main>

      {/* SECTION 6: INSTITUTIONAL FOOTER */}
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
