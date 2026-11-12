/**
 * ScrollingTextMarquee.jsx — Continuous Horizontal Scrolling Text Animation
 * Soft Botanical Enterprise · Sage × Warm Ivory × Tomato
 * - Content:
 *   1. "ACADEMIC DOCUMENT SECURITY"
 *   2. "INTELLIGENT ACCESS MONITORING"
 *   3. "EXPLAINABLE RISK ANALYSIS"
 *   4. "INSTITUTIONAL TRUST"
 *   5. "PROTECTED RESEARCH"
 * - Muted sage text, tomato separators, warm neutral background
 * - Respects prefers-reduced-motion
 */

import React from 'react';

const marqueeItems = [
  'ACADEMIC DOCUMENT SECURITY',
  'INTELLIGENT ACCESS MONITORING',
  'EXPLAINABLE RISK ANALYSIS',
  'INSTITUTIONAL TRUST',
  'PROTECTED RESEARCH',
];

export function ScrollingTextMarquee() {
  return (
    <section
      aria-label="Institutional Security Ticker"
      className="relative w-full overflow-hidden border-y border-[#DFE4D9] dark:border-[#454D42] bg-[#EEF1E9]/60 dark:bg-[#282F26]/60 py-3.5 my-6 sm:my-10 backdrop-blur-xs select-none"
    >
      {/* Edge gradient masks for smooth fade */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 bottom-0 w-16 sm:w-28 z-10 bg-gradient-to-r from-[#F7F5EF] dark:from-[#20251F] to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-0 bottom-0 w-16 sm:w-28 z-10 bg-gradient-to-l from-[#F7F5EF] dark:from-[#20251F] to-transparent"
      />

      <div className="fg-marquee-track flex items-center">
        {/* Set 1 */}
        <div className="flex items-center shrink-0">
          {marqueeItems.map((text, idx) => (
            <div key={`set1-${idx}`} className="flex items-center shrink-0 mx-4 sm:mx-6">
              <span className="font-serif font-bold text-xs sm:text-sm tracking-wider uppercase text-[#536052] dark:text-[#CBD2C5]">
                {text}
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#E85D3F] ml-5 sm:ml-7" />
            </div>
          ))}
        </div>

        {/* Set 2 (Duplicates for continuous seamless infinite loop) */}
        <div className="flex items-center shrink-0" aria-hidden="true">
          {marqueeItems.map((text, idx) => (
            <div key={`set2-${idx}`} className="flex items-center shrink-0 mx-4 sm:mx-6">
              <span className="font-serif font-bold text-xs sm:text-sm tracking-wider uppercase text-[#536052] dark:text-[#CBD2C5]">
                {text}
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#E85D3F] ml-5 sm:ml-7" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default ScrollingTextMarquee;
