/**
 * WHY THIS ACTIVITY WAS FLAGGED — Plain-English & Factor Breakdown Chart
 * Theme C: Terracotta (#C96A4B) for unusual signals, Olive (#68744E) for reassuring baseline signals.
 */

import React, { useRef } from 'react';
import { motion, useInView } from 'motion/react';
import { Info } from 'lucide-react';

export function ShapChart({
  features = [],
  title = 'Why this activity was flagged',
  caption = 'Terracotta bars raised concern · Olive bars reflect normal activity',
  showPlainEnglish = true,
  className = '',
}) {
  const containerRef = useRef(null);
  const isInView = useInView(containerRef, { once: true, margin: '-20px' });

  const maxAbsWeight = Math.max(
    ...features.map((f) => Math.abs(f.weight || 0)),
    0.45
  );

  return (
    <div ref={containerRef} className={`space-y-4 ${className}`}>
      {title && (
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-semibold text-[#353528]">{title}</h4>
          <span className="text-xs text-[#928A79] hidden sm:inline">Activity factors</span>
        </div>
      )}

      <div className="space-y-3 bg-[#FFFCF6] p-4 rounded-xl border border-[#E5DDD0]">
        {features.map((item, idx) => {
          const isPositive = item.direction === 'positive' || (item.weight || 0) > 0;
          const absWeight = Math.abs(item.weight || 0);
          const widthPercent = Math.min(100, (absWeight / maxAbsWeight) * 100);
          const percentVal = Math.round(absWeight * 100);

          return (
            <div key={idx} className="flex items-center text-xs justify-between gap-3">
              <div className="flex items-center gap-2 flex-1 min-w-0 pr-2">
                <span
                  className={`w-2 h-2 rounded-full flex-shrink-0 ${
                    isPositive ? 'bg-[#C96A4B]' : 'bg-[#68744E]'
                  }`}
                />
                <span className="text-[#353528] truncate">{item.label}</span>
              </div>

              <div className="w-28 sm:w-36 h-5 flex items-center justify-center relative flex-shrink-0">
                <div className="absolute left-1/2 top-0 bottom-0 w-px bg-[#E5DDD0] z-10" />

                <div className="w-1/2 h-full flex justify-end items-center pr-0.5 overflow-hidden">
                  {!isPositive && (
                    <motion.div
                      initial={{ width: 0 }}
                      animate={isInView ? { width: `${widthPercent}%` } : { width: 0 }}
                      transition={{ duration: 0.4, delay: idx * 0.06, ease: 'easeOut' }}
                      className="h-2.5 rounded-l-sm bg-[#68744E]"
                    />
                  )}
                </div>

                <div className="w-1/2 h-full flex justify-start items-center pl-0.5 overflow-hidden">
                  {isPositive && (
                    <motion.div
                      initial={{ width: 0 }}
                      animate={isInView ? { width: `${widthPercent}%` } : { width: 0 }}
                      transition={{ duration: 0.4, delay: idx * 0.06, ease: 'easeOut' }}
                      className="h-2.5 rounded-r-sm bg-[#C96A4B]"
                    />
                  )}
                </div>
              </div>

              <div className="w-12 text-right flex-shrink-0 font-mono text-[11px] font-medium">
                <span className={isPositive ? 'text-[#A84E32]' : 'text-[#445B3C]'}>
                  {isPositive ? `+${percentVal}%` : `-${percentVal}%`}
                </span>
              </div>
            </div>
          );
        })}

        {caption && (
          <p className="text-[11px] text-[#928A79] pt-2 border-t border-[#E5DDD0]/60">
            {caption}
          </p>
        )}
      </div>

      {showPlainEnglish && (
        <div className="p-3.5 rounded-xl bg-[#F9F6EF] border border-[#E5DDD0] text-xs space-y-1">
          <div className="flex items-center gap-1.5 font-semibold text-[#353528]">
            <Info className="w-3.5 h-3.5 text-[#68744E] flex-shrink-0" />
            <span>Plain-language summary</span>
          </div>
          <p className="text-[#716F5C] leading-relaxed">
            {features.find((f) => (f.weight || 0) > 0.25)?.label
              ? `Primary reason: "${features.find((f) => (f.weight || 0) > 0.25).label}". This differed noticeably from usual department patterns.`
              : 'Signals were compared against typical department working hours and access volume.'}
          </p>
        </div>
      )}
    </div>
  );
}

export default ShapChart;
