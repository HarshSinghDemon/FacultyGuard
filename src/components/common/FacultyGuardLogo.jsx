/**
 * LAYER 1 — PRESENTATION LOGO & BRAND ICON
 * Purpose: Reusable institutional Faculty Guard brand mark.
 * Priority 3 Palette: Sage (#9CAF88), Tomato Red (#E85D3F), Ink (#242922), Off-White (#F7F5EF).
 * Typography: Sora font-heading.
 */

import React from 'react';

export function FacultyGuardLogo({
  className = "w-4 h-4",
  textClassName = "text-xl font-serif font-bold text-[#17251E] dark:text-[#F7F5EF] tracking-tight",
  subtitle = null,
  showMark = false,
}) {
  return (
    <div className="flex items-center gap-2 select-none">
      {showMark && (
        <div className={`grid grid-cols-2 gap-1 w-4 h-4 flex-shrink-0 ${className}`}>
          <span className="w-1.5 h-1.5 rounded-full bg-[#9CAF88]"></span>
          <span className="w-1.5 h-1.5 rounded-full bg-[#E85D3F]"></span>
          <span className="w-1.5 h-1.5 rounded-full bg-[#536052] dark:bg-[#CBD2C5]"></span>
          <span className="w-1.5 h-1.5 rounded-full bg-[#9CAF88]"></span>
        </div>
      )}
      <div className="leading-none">
        {textClassName && <span className={textClassName}>Faculty Guard</span>}
        {subtitle && (
          <span className="block text-[9px] font-medium text-[#536052] dark:text-[#9BA799] tracking-widest uppercase mt-0.5 font-sans">
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}

export default FacultyGuardLogo;
