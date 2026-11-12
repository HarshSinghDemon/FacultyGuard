/**
 * LAYER 1 — PRESENTATION RISK BADGE & MARKS
 * Priority 3 Palette:
 * High Risk: #E85D3F on #FDF1EE (Dark: #F87171 on #3E1E1B)
 * Elevated: #B47228 on #FEF7EE (Dark: #FBBF24 on #3A2E19)
 * Low / Normal: #487A5B on #EDF5F0 (Dark: #86EFAC on #1B3526)
 * Sage: #9CAF88
 */

import React from 'react';

export function RiskMark({ type = 'normal', label = '', className = '' }) {
  const glyphs = {
    normal: (
      <span className="inline-block w-2 h-2 rounded-full bg-[#9CAF88]" />
    ),
    elevated: (
      <span className="inline-block w-2 h-2 rounded-full bg-[#B47228] dark:bg-[#FBBF24]" />
    ),
    high: (
      <span className="inline-block w-2 h-2 rounded-xs bg-[#E85D3F] dark:bg-[#F87171]" />
    ),
    resolved: (
      <span className="inline-block w-2 h-2 rounded-full border border-[#7D8678]" />
    ),
    active: (
      <span className="inline-block w-2 h-2 rounded-full bg-[#9CAF88]" />
    ),
    locked: (
      <span className="inline-block w-2 h-2 rounded-full bg-[#E85D3F] dark:bg-[#F87171]" />
    ),
  };

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs text-[#242922] dark:text-[#F7F5EF] whitespace-nowrap select-none ${className}`}>
      {glyphs[type] || glyphs.normal}
      {label && <span className="font-medium">{label}</span>}
    </span>
  );
}

export function RiskPill({ level = 'Normal', count, className = '' }) {
  const norm = (level || '').toLowerCase();

  let styles =
    'bg-[#EDF5F0] text-[#487A5B] border border-[#9CAF88]/30 dark:bg-[#1B3526] dark:text-[#86EFAC] dark:border-[#9CAF88]/40';
  let dotColor = 'bg-[#9CAF88]';

  if (norm.includes('high') || norm === 'high risk') {
    styles =
      'bg-[#FDF1EE] text-[#E85D3F] border border-[#E85D3F]/30 dark:bg-[#3E1E1B] dark:text-[#F87171] dark:border-[#E85D3F]/40';
    dotColor = 'bg-[#E85D3F] dark:bg-[#F87171]';
  } else if (norm.includes('elevated') || norm.includes('medium')) {
    styles =
      'bg-[#FEF7EE] text-[#B47228] border border-[#B47228]/30 dark:bg-[#3A2E19] dark:text-[#FBBF24] dark:border-[#B47228]/40';
    dotColor = 'bg-[#B47228] dark:bg-[#FBBF24]';
  } else if (norm.includes('info') || norm.includes('routine')) {
    styles =
      'bg-[#EFF6F9] text-[#3B6C7E] border border-[#3B6C7E]/30 dark:bg-[#1A313C] dark:text-[#7DD3FC] dark:border-[#3B6C7E]/40';
    dotColor = 'bg-[#3B6C7E] dark:bg-[#7DD3FC]';
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${styles} ${className}`}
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

  let styles =
    'bg-[#E9EDE4] text-[#242922] border border-[#DDE2D7] dark:bg-[#272E26] dark:text-[#F7F5EF] dark:border-[#424A40]';

  if (norm.includes('exam')) {
    styles =
      'bg-[#FDF1EE] text-[#E85D3F] border border-[#E85D3F]/30 dark:bg-[#3E1E1B] dark:text-[#F87171] dark:border-[#E85D3F]/40';
  } else if (norm.includes('research')) {
    styles =
      'bg-[#EFF6F9] text-[#3B6C7E] border border-[#3B6C7E]/30 dark:bg-[#1A313C] dark:text-[#7DD3FC] dark:border-[#3B6C7E]/40';
  } else if (norm.includes('manual') || norm.includes('lab')) {
    styles =
      'bg-[#EDF5F0] text-[#487A5B] border border-[#9CAF88]/30 dark:bg-[#1B3526] dark:text-[#86EFAC] dark:border-[#9CAF88]/40';
  }

  return (
    <span
      className={`inline-block px-2.5 py-0.5 rounded-md text-[11px] font-medium whitespace-nowrap select-none ${styles} ${className}`}
    >
      {category}
    </span>
  );
}

export function RiskBadge({ score = 0, level = 'normal', size = 'default' }) {
  return <RiskPill level={level} />;
}

export default RiskPill;
