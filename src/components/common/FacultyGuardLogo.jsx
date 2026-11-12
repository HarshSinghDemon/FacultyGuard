/**
 * LAYER 1 — PRESENTATION LOGO & BRAND ICON
 * Purpose: Reusable institutional Faculty Guard brand mark.
 * Priority 3 Palette: Sage (#9CAF88), Tomato Red (#E85D3F), Ink (#242922), Off-White (#F7F5EF).
 * Typography: Sora font-heading.
 */

import React from 'react';

export function FacultyGuardLogo({
  className = "w-5 h-5",
  textClassName = "text-base font-heading font-bold text-[#242922] dark:text-[#F7F5EF] tracking-tight",
  subtitle = null,
}) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className={`grid grid-cols-2 gap-1 w-5 h-5 flex-shrink-0 ${className}`}>
        <span className="w-1.5 h-1.5 rounded-full bg-[#9CAF88]"></span>
        <span className="w-1.5 h-1.5 rounded-full bg-[#E85D3F]"></span>
        <span className="w-1.5 h-1.5 rounded-full bg-[#536052] dark:bg-[#CBD2C5]"></span>
        <span className="w-1.5 h-1.5 rounded-full bg-[#9CAF88]"></span>
        <span className="w-1.5 h-1.5 rounded-full bg-[#E85D3F]"></span>
        <span className="w-1.5 h-1.5 rounded-full bg-[#242922] dark:text-[#F7F5EF]"></span>
      </div>
      <div className="leading-none">
        {textClassName && <span className={textClassName}>Faculty Guard</span>}
        {subtitle && (
          <span className="block text-[9px] font-mono font-medium text-[#7D8678] dark:text-[#8E9888] tracking-wider uppercase mt-0.5">
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}

export default FacultyGuardLogo;
