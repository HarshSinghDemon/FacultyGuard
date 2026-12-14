/**
 * RISK & STATUS BADGES — Theme C (Warm Editorial — Olive, Sand & Terracotta)
 */

import React from 'react';

export function RiskMark({ type = 'normal', label = '', className = '' }) {
  const glyphs = {
    normal: <span className="inline-block w-2 h-2 rounded-full bg-[#68744E]" />,
    elevated: <span className="inline-block w-2 h-2 rounded-full bg-[#B47228]" />,
    high: <span className="inline-block w-2 h-2 rounded-xs bg-[#C96A4B]" />,
    resolved: <span className="inline-block w-2 h-2 rounded-full border border-[#928A79]" />,
    active: <span className="inline-block w-2 h-2 rounded-full bg-[#68744E]" />,
    locked: <span className="inline-block w-2 h-2 rounded-full bg-[#C96A4B]" />,
  };

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs text-[#353528] whitespace-nowrap select-none ${className}`}>
      {glyphs[type] || glyphs.normal}
      {label && <span className="font-medium">{label}</span>}
    </span>
  );
}

export function RiskPill({ level = 'Normal', count = undefined, className = '' }) {
  const norm = (level || '').toLowerCase();

  let styles = 'bg-[#E9EBDD] text-[#445B3C] border border-[#68744E]/25';
  let dotColor = 'bg-[#68744E]';

  if (norm.includes('high') || norm.includes('attention') || norm.includes('urgent')) {
    styles = 'bg-[#FAEBE6] text-[#A84E32] border border-[#C96A4B]/30';
    dotColor = 'bg-[#C96A4B]';
  } else if (norm.includes('elevated') || norm.includes('medium') || norm.includes('unusual')) {
    styles = 'bg-[#F6EAD8] text-[#8F5B1B] border border-[#D4A66A]/35';
    dotColor = 'bg-[#B47228]';
  } else if (norm.includes('info') || norm.includes('routine')) {
    styles = 'bg-[#F9F6EF] text-[#716F5C] border border-[#E5DDD0]';
    dotColor = 'bg-[#928A79]';
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${styles} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
      <span>{level}</span>
      {count !== undefined && (
        <span className="font-mono text-[10px] opacity-75">({count})</span>
      )}
    </span>
  );
}

export function CategoryBadge({ category = 'Other', className = '' }) {
  const norm = (category || '').toLowerCase();

  let styles = 'bg-[#F9F6EF] text-[#353528] border border-[#E5DDD0]';

  if (norm.includes('exam')) {
    styles = 'bg-[#FAEBE6] text-[#A84E32] border border-[#C96A4B]/25';
  } else if (norm.includes('research')) {
    styles = 'bg-[#F6EAD8] text-[#7A5424] border border-[#E8D2B5]';
  } else if (norm.includes('manual') || norm.includes('lab')) {
    styles = 'bg-[#E9EBDD] text-[#445B3C] border border-[#68744E]/25';
  }

  return (
    <span
      className={`inline-block px-2.5 py-0.5 rounded-md text-[11px] font-medium whitespace-nowrap select-none ${styles} ${className}`}
    >
      {category}
    </span>
  );
}

export function RiskBadge({ level = 'Normal' }) {
  return <RiskPill level={level} />;
}

export default RiskPill;
