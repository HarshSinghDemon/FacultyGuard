/**
 * LAYER 1 — PRESENTATION RISK SCORE GAUGE
 * High-contrast circular score gauge with calibrated stroke and text for Light and Dark themes.
 * Mandatory Institutional Risk Colours:
 * High: #B3261E on #FCE9E7 (Dark: #F87171 on #3A1A18)
 * Medium: #A15C07 on #FFF3DD (Dark: #FBBF24 on #36250F)
 * Low: #237A53 on #E5F4EB (Dark: #4ADE80 on #163023)
 */

import React, { useEffect, useState } from 'react';

export function RiskScoreGauge({
  score = 0,
  size = 72,
  strokeWidth = 6,
  className = '',
  showRing = true,
}) {
  const [displayScore, setDisplayScore] = useState(0);
  const [animatedProgress, setAnimatedProgress] = useState(0);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setDisplayScore(score);
      setAnimatedProgress(score);
      return;
    }

    const duration = 400;
    const startTime = performance.now();

    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(score * eased);
      setDisplayScore(current);
      setAnimatedProgress(score * eased);

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        setDisplayScore(score);
        setAnimatedProgress(score);
      }
    };

    const animId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animId);
  }, [score]);

  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (animatedProgress / 100) * circumference;

  let strokeColor = '#237A53'; // Low
  let trackColor = '#E5F4EB';

  if (score >= 70) {
    strokeColor = '#B3261E'; // High
    trackColor = '#FCE9E7';
  } else if (score >= 40) {
    strokeColor = '#A15C07'; // Medium
    trackColor = '#FFF3DD';
  }

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none rounded-full t-lift ${className}`}
      aria-label={`Risk score: ${displayScore}`}
    >
      <div style={{ width: size, height: size }} className="relative flex items-center justify-center">
        {showRing && (
          <svg width={size} height={size} className="transform -rotate-90">
            {/* Background track */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={trackColor}
              strokeWidth={strokeWidth}
              fill="transparent"
              className="dark:stroke-[#30383A] dark:opacity-40"
            />
            {/* Animated progress stroke */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              strokeLinecap="round"
              fill="transparent"
              className={
                score >= 70
                  ? 'dark:stroke-[#F87171]'
                  : score >= 40
                  ? 'dark:stroke-[#FBBF24]'
                  : 'dark:stroke-[#4ADE80]'
              }
            />
          </svg>
        )}
        <div className="absolute inset-0 flex items-center justify-center">
          <span
            className="font-heading font-bold font-bold text-[#111318] dark:text-[#F0ECE5] tracking-tight"
            style={{ fontSize: size > 65 ? '1.65rem' : '1.1rem' }}
          >
            {displayScore}
          </span>
        </div>
      </div>
    </div>
  );
}

export default RiskScoreGauge;
