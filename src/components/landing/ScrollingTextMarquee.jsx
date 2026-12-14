/**
 * ScrollingTextMarquee.jsx — Seamless Horizontal Text Strip
 * Off-white surface (#F7F5EF), muted sage/charcoal typography (#536052), tomato separators (#E85D3F).
 */

import React from 'react';

const marqueeItems = [
  'ACADEMIC DOCUMENT SECURITY',
  'INTELLIGENT ACCESS MONITORING',
  'PROTECTED INSTITUTIONAL RESEARCH',
  'SECURITY MADE UNDERSTANDABLE',
];

export function ScrollingTextMarquee() {
  return (
    <section
      aria-label="Institutional Security Principles"
      className="relative w-full overflow-hidden border-y border-[#DDE2D7] bg-[#F7F5EF] py-3.5 my-4 sm:my-8 select-none"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 bottom-0 w-16 sm:w-28 z-10 bg-gradient-to-r from-[#F7F5EF] to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-0 bottom-0 w-16 sm:w-28 z-10 bg-gradient-to-l from-[#F7F5EF] to-transparent"
      />

      <div className="fg-marquee-track flex items-center">
        {[0, 1].map((dup) => (
          <div key={dup} className="flex items-center shrink-0" aria-hidden={dup === 1}>
            {marqueeItems.map((text, idx) => (
              <div key={`${dup}-${idx}`} className="flex items-center shrink-0 mx-5 sm:mx-8">
                <span className="font-editorial text-xs sm:text-sm tracking-widest text-[#536052] font-medium">
                  {text}
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#E85D3F] ml-6 sm:ml-9" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

export default ScrollingTextMarquee;
