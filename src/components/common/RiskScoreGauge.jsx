/**
 * RISK SCORE GAUGE — Theme C (Warm Editorial — Olive, Sand & Terracotta)
 */

import React, { useEffect, useState } from 'react';

export function RiskScoreGauge({
  score = 0,
  size = 72,
  strokeWidth = 6,
  className = '',
  showRing = true,
}) {
  const [displayScore, setDisplayScore] = useState(score);
  const [animatedProgress, setAnimatedProgress] = useState(score);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setDisplayScore(score);
      setAnimatedProgress(score);
      return;
    }

    const duration = 380;
    const startTime = performance.now();

    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayScore(Math.round(score * eased));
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

  let strokeColor = 'var(--ws-accent)';
  let trackColor = 'var(--ws-surface-subtle)';

  if (score >= 70) {
    strokeColor = '#C96A4B';
    trackColor = 'var(--status-alert-bg)';
  } else if (score >= 40) {
    strokeColor = '#B47228';
    trackColor = 'var(--status-warn-bg)';
  }

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none rounded-full ${className}`}
      aria-label={`Activity indicator: ${displayScore}`}
    >
      <div style={{ width: size, height: size }} className="relative flex items-center justify-center">
        {showRing && (
          <svg width={size} height={size} className="transform -rotate-90">
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={trackColor}
              strokeWidth={strokeWidth}
              fill="transparent"
            />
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
            />
          </svg>
        )}
        <div className="absolute inset-0 flex items-center justify-center">
          <span
            className="font-semibold tabular-nums text-[var(--ws-text)] tracking-tight"
            style={{ fontSize: size > 65 ? '1.35rem' : '0.95rem' }}
          >
            {displayScore}
          </span>
        </div>
      </div>
    </div>
  );
}

export default RiskScoreGauge;
