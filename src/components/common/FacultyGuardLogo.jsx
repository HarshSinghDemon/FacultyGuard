/**
 * FACULTY GUARD INSTITUTIONAL WORDMARK
 * Theme C: Warm Editorial — Olive, Sand & Terracotta
 */

import React from 'react';

export function FacultyGuardLogo({
  className = 'w-4 h-4',
  textClassName = 'text-xl font-editorial font-medium text-[#353528] tracking-tight',
  subtitle = null,
  showMark = true,
}) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      {showMark && (
        <div
          aria-hidden="true"
          className={`grid grid-cols-2 gap-1 w-4 h-4 flex-shrink-0 ${className}`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#68744E]" />
          <span className="w-1.5 h-1.5 rounded-full bg-[#C96A4B]" />
          <span className="w-1.5 h-1.5 rounded-full bg-[#E8D2B5]" />
          <span className="w-1.5 h-1.5 rounded-full bg-[#68744E]" />
        </div>
      )}
      <div className="leading-none">
        {textClassName && <span className={textClassName}>Faculty Guard</span>}
        {subtitle && (
          <span className="block text-[10px] font-medium text-[#716F5C] tracking-wide mt-0.5">
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}

export default FacultyGuardLogo;
