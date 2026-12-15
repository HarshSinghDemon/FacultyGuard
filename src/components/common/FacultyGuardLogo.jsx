/**
 * FACULTY GUARD INSTITUTIONAL WORDMARK
 * Adapts automatically across Admin dark-olive sidebar, Faculty pale-sage sidebar, and public light/dark pages.
 */

import React from 'react';

export function FacultyGuardLogo({
  className = 'w-4 h-4',
  textClassName = '',
  subtitle = null,
  showMark = true,
  tone = 'auto', // 'auto' | 'light' | 'dark' (dark = on dark background -> cream text)
}) {
  const titleColor =
    tone === 'dark'
      ? 'text-[#F6F1E8]'
      : tone === 'light'
      ? 'text-[#353528]'
      : 'text-[var(--ws-text)]';

  const subtitleColor =
    tone === 'dark'
      ? 'text-[#C2C7B5]'
      : tone === 'light'
      ? 'text-[#716F5C]'
      : 'text-[var(--ws-text-secondary)]';

  const sageDot = tone === 'dark' ? 'bg-[#9BAE78]' : 'bg-[var(--color-olive)]';

  return (
    <div className="flex items-center gap-2.5 select-none">
      {showMark && (
        <div
          aria-hidden="true"
          className={`grid grid-cols-2 gap-1 w-4 h-4 flex-shrink-0 ${className}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${sageDot}`} />
          <span className="w-1.5 h-1.5 rounded-full bg-[#C96A4B]" />
          <span className="w-1.5 h-1.5 rounded-full bg-[#E8D2B5]" />
          <span className={`w-1.5 h-1.5 rounded-full ${sageDot}`} />
        </div>
      )}
      <div className="leading-none">
        <span className={textClassName || `text-xl font-editorial font-medium tracking-tight ${titleColor}`}>
          Faculty Guard
        </span>
        {subtitle && (
          <span className={`block text-[10px] font-medium tracking-wide mt-0.5 ${subtitleColor}`}>
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}

export default FacultyGuardLogo;
