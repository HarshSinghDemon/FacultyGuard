/**
 * LAYER 1 — PRESENTATION LOGO & BRAND ICON
 * Purpose: Reusable institutional Faculty Guard brand mark.
 * Light: Primary Green (#245B45), Accent (#C49A54), Text (#17251E).
 * Dark: Primary Green (#78A88B), Accent (#D5B477), Text (#F0F4EE).
 */

import React from 'react';

export function FacultyGuardLogo({
  className = "w-5 h-5",
  textClassName = "text-lg font-serif font-bold text-[#17251E] dark:text-[#F0F4EE] tracking-tight",
  subtitle = null,
}) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className={`grid grid-cols-2 gap-1 w-5 h-5 flex-shrink-0 ${className}`}>
        <span className="w-1.5 h-1.5 rounded-full bg-[#245B45] dark:bg-[#78A88B]"></span>
        <span className="w-1.5 h-1.5 rounded-full bg-[#C49A54] dark:bg-[#D5B477]"></span>
        <span className="w-1.5 h-1.5 rounded-full bg-[#5B6B60] dark:bg-[#B2C0B5]"></span>
        <span className="w-1.5 h-1.5 rounded-full bg-[#245B45] dark:bg-[#78A88B]"></span>
        <span className="w-1.5 h-1.5 rounded-full bg-[#C49A54] dark:bg-[#D5B477]"></span>
        <span className="w-1.5 h-1.5 rounded-full bg-[#17251E] dark:text-[#F0F4EE]"></span>
      </div>
      <div className="leading-none">
        {textClassName && <span className={textClassName}>Faculty Guard</span>}
        {subtitle && (
          <span className="block text-[9px] font-mono font-medium text-[#5B6B60] dark:text-[#B2C0B5] tracking-wider uppercase mt-0.5">
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}

export default FacultyGuardLogo;
