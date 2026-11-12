/**
 * LAYER 1 — PRESENTATION SHAP EXPLANATION CHART
 * Palette: Deep Wine (#590907) for suspicion raisers, Muted Sage (#7AA88E) for reassuring factors, Warm Sand (#C7A86B) accents.
 */

import React, { useRef } from 'react';
import { motion, useInView } from 'motion/react';
import { Sparkles, HelpCircle } from 'lucide-react';

export function ShapChart({
  features = [],
  title = "Why this was flagged (Plain-English Breakdown)",
  caption = "ðŸ· Wine bars raised suspicion · ðŸŒ¿ Sage bars lowered suspicion",
  showPlainEnglish = true,
  className = ""
}) {
  const containerRef = useRef(null);
  const isInView = useInView(containerRef, { once: true, margin: "-20px" });

  const maxAbsWeight = Math.max(
    ...features.map(f => Math.abs(f.weight || 0)),
    0.45
  );

  return (
    <div ref={containerRef} className={`space-y-4 ${className}`}>
      {title && (
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-heading font-bold font-bold text-[#111318] dark:text-[#F5EDE3] tracking-tight">{title}</h4>
          <span className="text-[11px] text-[#555D59] dark:text-[#C5B8AA] font-medium hidden sm:inline">
            Feature Influence
          </span>
        </div>
      )}

      {/* Feature Rows */}
      <div className="space-y-3 bg-[#FFFCF7] dark:bg-[#1B2026] p-4 rounded-xl border border-[#DED8CF] dark:border-[#30383A] shadow-2xs">
        {features.map((item, idx) => {
          const isPositive = item.direction === 'positive' || (item.weight || 0) > 0;
          const absWeight = Math.abs(item.weight || 0);
          const widthPercent = Math.min(100, (absWeight / maxAbsWeight) * 100);
          const percentVal = Math.round(absWeight * 100);

          return (
            <div key={idx} className="flex items-center text-xs justify-between gap-3 group">
              {/* Feature label with icon indicator */}
              <div className="flex items-center gap-2 flex-1 min-w-0 pr-2">
                <span
                  className={`w-2 h-2 rounded-full flex-shrink-0 ${
                    isPositive ? 'bg-[#590907] dark:bg-[#C93B37]' : 'bg-[#5D735C] dark:bg-[#7F997E]'
                  }`}
                  title={isPositive ? 'Raised suspicion (Wine)' : 'Reassuring factor (Sage)'}
                />
                <span className="text-[#111318] dark:text-[#C7A86B] truncate font-normal">
                  {item.label}
                </span>
              </div>

              {/* Dual-direction visual bar with center axis */}
              <div className="w-28 sm:w-36 h-5 flex items-center justify-center relative flex-shrink-0">
                {/* Center baseline */}
                <div className="absolute left-1/2 top-0 bottom-0 w-[1px] bg-[#DED8CF] dark:bg-[#4A3F36] z-10" />

                {/* Left side (Negative / Reassuring - sage bar) */}
                <div className="w-1/2 h-full flex justify-end items-center pr-0.5 overflow-hidden">
                  {!isPositive && (
                    <motion.div
                      initial={{ width: 0 }}
                      animate={isInView ? { width: `${widthPercent}%` } : { width: 0 }}
                      transition={{ duration: 0.45, delay: idx * 0.08, ease: "easeOut" }}
                      className="h-2.5 rounded-l-sm bg-[#5D735C] dark:bg-[#7F997E]"
                    />
                  )}
                </div>

                {/* Right side (Positive / Suspicious - deep wine bar) */}
                <div className="w-1/2 h-full flex justify-start items-center pl-0.5 overflow-hidden">
                  {isPositive && (
                    <motion.div
                      initial={{ width: 0 }}
                      animate={isInView ? { width: `${widthPercent}%` } : { width: 0 }}
                      transition={{ duration: 0.45, delay: idx * 0.08, ease: "easeOut" }}
                      className="h-2.5 rounded-r-sm bg-[#590907] dark:bg-[#C93B37]"
                    />
                  )}
                </div>
              </div>

              {/* Numerical factor weight */}
              <div className="w-12 text-right flex-shrink-0 font-mono text-[11px] font-semibold">
                <span className={isPositive ? 'text-[#590907] dark:text-[#F39896]' : 'text-[#5D735C] dark:text-[#A7BAA6]'}>
                  {isPositive ? `+${percentVal}%` : `-${percentVal}%`}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Plain-English synthesis */}
      {showPlainEnglish && (
        <div className="p-3.5 rounded-xl bg-[#F0ECE5] dark:bg-[#423933] border border-[#DED8CF] dark:border-[#30383A] text-xs space-y-1">
          <div className="flex items-center gap-1.5 font-semibold text-[#590907] dark:text-[#C7A86B]">
            <Sparkles className="w-3.5 h-3.5 flex-shrink-0" />
            <span>Plain-English Interpretation</span>
          </div>
          <p className="text-[#555D59] dark:text-[#C5B8AA] leading-relaxed">
            {features.find(f => (f.weight || 0) > 0.25)?.label
              ? `Main concern: "${features.find(f => (f.weight || 0) > 0.25).label}". This significantly elevated the risk score.`
              : 'Activity features have been weighted and calibrated against departmental baseline behaviour.'}
          </p>
        </div>
      )}
    </div>
  );
}

export default ShapChart;
