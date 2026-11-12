/**
 * LAYER 1 — PRESENTATION LANDING PAGE
 * Soft Botanical Enterprise · Sage × Warm Ivory × Tomato
 * Section 1: Header (@efferd/header-2)
 * Section 2: Hero (@efferd/hero-2)
 * Section 3: Restored Scrolling Text Marquee
 * Section 4: Minimal Product Feature Showcase (4 Core Capabilities)
 * Section 5: Real Product Live Showcase (Guarded Documents & Telemetry)
 * Section 6: High-Impact Call To Action (@efferd/cta-3)
 * Section 7: Minimal Institutional Footer (@efferd/footer-3)
 */

import React, { useState } from 'react';
import { EfferdHeader } from '../components/landing/EfferdHeader.jsx';
import { EfferdHero } from '../components/landing/EfferdHero.jsx';
import { ScrollingTextMarquee } from '../components/landing/ScrollingTextMarquee.jsx';
import { MinimalFeatureShowcase } from '../components/landing/MinimalFeatureShowcase.jsx';
import { ProductLiveShowcase } from '../components/landing/ProductLiveShowcase.jsx';
import { EfferdCTA } from '../components/landing/EfferdCTA.jsx';
import { EfferdFooter } from '../components/landing/EfferdFooter.jsx';
import { PlainEnglishGuideModal } from '../components/common/PlainEnglishGuide.jsx';

export function LandingPage() {
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  return (
    <div className="relative min-h-screen bg-[#F7F5EF] dark:bg-[#20251F] text-[#242922] dark:text-[#F7F5EF] flex flex-col justify-between overflow-x-hidden transition-colors selection:bg-[#EEF1E9] selection:text-[#242922] dark:selection:bg-[#30382F] dark:selection:text-[#F7F5EF]">
      {/* SECTION 1: HEADER */}
      <EfferdHeader />

      <main className="relative z-10 w-full space-y-6 sm:space-y-12">
        {/* SECTION 2: HERO */}
        <EfferdHero />

        {/* SECTION 3: RESTORED SCROLLING TEXT ANIMATION */}
        <ScrollingTextMarquee />

        {/* SECTION 4: MINIMAL PRODUCT FEATURE SHOWCASE */}
        <MinimalFeatureShowcase />

        {/* SECTION 5: REAL PRODUCT SHOWCASE */}
        <ProductLiveShowcase />

        {/* SECTION 6: HIGH-IMPACT CALL TO ACTION */}
        <EfferdCTA />
      </main>

      {/* SECTION 7: INSTITUTIONAL FOOTER */}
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
