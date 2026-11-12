/**
 * LAYER 1 — PRESENTATION LOGO & BRAND ICON
 * Purpose: Reusable institutional Faculty Guard brand mark.
 * Mandatory 5-Brand Color System:
 * Linen (#F0ECE5), Obsidian (#111318), Gold (#C7A86B), Deep Green (#263B37), Sage (#7AA88E).
 * Typography: Sora font-heading.
 */

import React from 'react';

export function FacultyGuardLogo({
  className = "w-5 h-5",
  textClassName = "text-base font-heading font-bold text-[#111318] dark:text-[#F0ECE5] tracking-tight",
  subtitle = null,
}) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className={`grid grid-cols-2 gap-1 w-5 h-5 flex-shrink-0 ${className}`}>
        <span className="w-1.5 h-1.5 rounded-full bg-[#263B37] dark:bg-[#7AA88E]"></span>
        <span className="w-1.5 h-1.5 rounded-full bg-[#C7A86B]"></span>
        <span className="w-1.5 h-1.5 rounded-full bg-[#555D59] dark:bg-[#BBB9B0]"></span>
        <span className="w-1.5 h-1.5 rounded-full bg-[#7AA88E]"></span>
        <span className="w-1.5 h-1.5 rounded-full bg-[#C7A86B]"></span>
        <span className="w-1.5 h-1.5 rounded-full bg-[#111318] dark:bg-[#F0ECE5]"></span>
      </div>
      <div className="leading-none">
        {textClassName && <span className={textClassName}>Faculty Guard</span>}
        {subtitle && (
          <span className="block text-[9px] font-mono font-medium text-[#555D59] dark:text-[#BBB9B0] tracking-wider uppercase mt-0.5">
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}

export default FacultyGuardLogo;
