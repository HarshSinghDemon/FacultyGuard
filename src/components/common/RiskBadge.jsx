/**
 * LAYER 1 — PRESENTATION RISK BADGE & MARKS
 * Mandatory Institutional Risk Colours:
 * High: #B3261E on #FCE9E7 (Dark: #F87171 on #3A1A18)
 * Medium: #A15C07 on #FFF3DD (Dark: #FBBF24 on #36250F)
 * Low: #237A53 on #E5F4EB (Dark: #4ADE80 on #163023)
 * Information: #315F8B on #EAF1F8 (Dark: #60A5FA on #16283B)
 */

import React from 'react';

export function RiskMark({ type = 'normal', label = '', className = '' }) {
  const glyphs = {
    normal: (
      <span className="inline-block w-2 h-2 rounded-full bg-[#237A53] dark:bg-[#4ADE80]" />
    ),
    elevated: (
      <span className="inline-block w-2 h-2 rounded-full bg-[#A15C07] dark:bg-[#FBBF24]" />
    ),
    high: (
      <span className="inline-block w-2 h-2 rounded-xs bg-[#B3261E] dark:bg-[#F87171]" />
    ),
    resolved: (
      <span className="inline-block w-2 h-2 rounded-full border border-[#838780]" />
    ),
    active: (
      <span className="inline-block w-2 h-2 rounded-full bg-[#237A53] dark:bg-[#4ADE80]" />
    ),
    locked: (
      <span className="inline-block w-2 h-2 rounded-full bg-[#B3261E] dark:bg-[#F87171]" />
    ),
  };

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs text-[#111318] dark:text-[#F0ECE5] whitespace-nowrap select-none ${className}`}>
      {glyphs[type] || glyphs.normal}
      {label && <span className="font-medium">{label}</span>}
    </span>
  );
}

export function RiskPill({ level = 'Normal', count, className = '' }) {
  const norm = (level || '').toLowerCase();

  let styles =
    'bg-[#E5F4EB] text-[#237A53] border border-[#237A53]/25 dark:bg-[#163023] dark:text-[#4ADE80] dark:border-[#237A53]/35';
  let dotColor = 'bg-[#237A53] dark:bg-[#4ADE80]';

  if (norm.includes('high') || norm === 'high risk') {
    styles =
      'bg-[#FCE9E7] text-[#B3261E] border border-[#B3261E]/25 dark:bg-[#3A1A18] dark:text-[#F87171] dark:border-[#B3261E]/35';
    dotColor = 'bg-[#B3261E] dark:bg-[#F87171]';
  } else if (norm.includes('elevated') || norm.includes('medium')) {
    styles =
      'bg-[#FFF3DD] text-[#A15C07] border border-[#A15C07]/25 dark:bg-[#36250F] dark:text-[#FBBF24] dark:border-[#A15C07]/35';
    dotColor = 'bg-[#A15C07] dark:bg-[#FBBF24]';
  } else if (norm.includes('info') || norm.includes('routine')) {
    styles =
      'bg-[#EAF1F8] text-[#315F8B] border border-[#315F8B]/25 dark:bg-[#16283B] dark:text-[#60A5FA] dark:border-[#315F8B]/35';
    dotColor = 'bg-[#315F8B] dark:bg-[#60A5FA]';
  } else if (norm.includes('resolved')) {
    styles =
      'bg-[#F0ECE5] text-[#838780] border border-[#DDD8CE] dark:bg-[#1B2026] dark:text-[#767E80] dark:border-[#30383A]';
    dotColor = 'bg-[#838780]';
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-medium whitespace-nowrap select-none ${styles} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${dotColor}`} />
      <span>{level}</span>
      {typeof count !== 'undefined' && <span className="opacity-80">({count})</span>}
    </span>
  );
}

export function CategoryBadge({ category = 'Other', className = '' }) {
  const norm = (category || '').toLowerCase();

  let styles =
    'bg-[#E8E4DA] text-[#111318] border border-[#DDD8CE] dark:bg-[#1C2721] dark:text-[#F0ECE5] dark:border-[#30383A]';

  if (norm.includes('exam')) {
    styles =
      'bg-[#FCE9E7] text-[#B3261E] border border-[#B3261E]/25 dark:bg-[#3A1A18] dark:text-[#F87171] dark:border-[#B3261E]/35';
  } else if (norm.includes('research')) {
    styles =
      'bg-[#EAF1F8] text-[#315F8B] border border-[#315F8B]/25 dark:bg-[#16283B] dark:text-[#60A5FA] dark:border-[#315F8B]/35';
  } else if (norm.includes('manual') || norm.includes('lab')) {
    styles =
      'bg-[#E5F4EB] text-[#237A53] border border-[#237A53]/25 dark:bg-[#163023] dark:text-[#4ADE80] dark:border-[#237A53]/35';
  }

  return (
    <span
      className={`inline-block px-2.5 py-0.5 rounded-md text-[11px] font-medium whitespace-nowrap select-none ${styles} ${className}`}
    >
      {category}
    </span>
  );
}

export default RiskPill;
