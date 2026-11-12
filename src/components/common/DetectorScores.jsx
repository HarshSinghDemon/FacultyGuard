/**
 * LAYER 1 — PRESENTATION DETECTOR SCORES BREAKDOWN
 * Purpose: Visualizes individual ensemble detector probabilities (Access Pattern, Bursts, NLP).
 */

import React from 'react';

export function DetectorScores({
  scores = {
    accessPattern: 0.78,
    fileActivityBurst: 0.94,
    emailClassifier: 0.05
  },
  className = ""
}) {
  const detectors = [
    { label: 'Access pattern', value: scores.accessPattern ?? 0.78 },
    { label: 'File activity burst', value: scores.fileActivityBurst ?? 0.94 },
    { label: 'Email classifier', value: scores.emailClassifier ?? 0.05 },
  ];

  return (
    <div className={`space-y-3 ${className}`}>
      <h4 className="text-sm font-semibold text-[#1F2937] tracking-tight">
        How each detector scored it
      </h4>

      <div className="space-y-2.5">
        {detectors.map((d, i) => {
          const pct = Math.round(d.value * 100);
          return (
            <div key={i} className="flex items-center text-xs justify-between gap-3">
              <span className="text-[#374151] w-36 truncate">{d.label}</span>
              <div className="flex-1 bg-stone-200/80 h-2 rounded-full overflow-hidden max-w-[160px]">
                <div
                  style={{ width: `${pct}%` }}
                  className="bg-[#1F2937] h-full rounded-full transition-all duration-500 ease-out"
                />
              </div>
              <span className="w-10 text-right font-mono text-xs text-[#1F2937] font-medium">
                {d.value.toFixed(2)}
              </span>
            </div>
          );
        })}
      </div>

      <p className="text-[11px] text-[#6B7280] pt-1">
        The stacking model combines these into one calibrated score. Higher means more likely to be a real problem.
      </p>
    </div>
  );
}
