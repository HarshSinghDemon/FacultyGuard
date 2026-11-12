/**
 * ScrollingTextMarquee.jsx — Priority 2: Restored Continuous Horizontal Scrolling Text Animation
 * Fulfills exact specifications:
 * - Seamless infinite horizontal ticker loop.
 * - Exact text content:
 *   1. "SECURE ACADEMIC DOCUMENTS"
 *   2. "INTELLIGENT ACCESS MONITORING"
 *   3. "EXPLAINABLE SECURITY"
 *   4. "PROTECTING INSTITUTIONAL RESEARCH"
 *   5. "ZERO-TRUST DOCUMENT ACCESS"
 * - Restrained Tomato Red (#E85D3F) & Sage (#9CAF88) small separators.
 * - Respects prefers-reduced-motion (gracefully stops scrolling).
 * - Smooth hover pause.
 */

import React from 'react';
import { Shield, Sparkles, CheckCircle2, Lock, FileCheck } from 'lucide-react';

const marqueeItems = [
  { text: 'SECURE ACADEMIC DOCUMENTS', icon: Lock, iconColor: 'text-[#9CAF88]' },
  { text: 'INTELLIGENT ACCESS MONITORING', icon: Shield, iconColor: 'text-[#E85D3F]' },
  { text: 'EXPLAINABLE SECURITY', icon: Sparkles, iconColor: 'text-[#9CAF88]' },
  { text: 'PROTECTING INSTITUTIONAL RESEARCH', icon: FileCheck, iconColor: 'text-[#E85D3F]' },
  { text: 'ZERO-TRUST DOCUMENT ACCESS', icon: CheckCircle2, iconColor: 'text-[#9CAF88]' },
];

export function ScrollingTextMarquee() {
  return (
    <section
      aria-label="Security Highlights Ticker"
      className="relative w-full overflow-hidden border-y border-[#DDE2D7] dark:border-[#424A40] bg-[#E9EDE4]/40 dark:bg-[#272E26]/50 py-3.5 my-8 sm:my-12 backdrop-blur-xs select-none"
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
          {marqueeItems.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div key={`set1-${idx}`} className="flex items-center shrink-0 mx-4 sm:mx-6">
                <span className="font-heading font-semibold text-xs sm:text-sm tracking-wider uppercase text-[#242922] dark:text-[#F7F5EF]">
                  {item.text}
                </span>
                <span className="inline-flex items-center justify-center ml-5 sm:ml-7">
                  <Icon className={`w-3.5 h-3.5 ${item.iconColor}`} />
                </span>
              </div>
            );
          })}
        </div>

        {/* Set 2 (Duplicates for continuous seamless infinite loop) */}
        <div className="flex items-center shrink-0" aria-hidden="true">
          {marqueeItems.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div key={`set2-${idx}`} className="flex items-center shrink-0 mx-4 sm:mx-6">
                <span className="font-heading font-semibold text-xs sm:text-sm tracking-wider uppercase text-[#242922] dark:text-[#F7F5EF]">
                  {item.text}
                </span>
                <span className="inline-flex items-center justify-center ml-5 sm:ml-7">
                  <Icon className={`w-3.5 h-3.5 ${item.iconColor}`} />
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default ScrollingTextMarquee;
