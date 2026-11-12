/**
 * LAYER 1 — PRESENTATION SCROLL TEXT REVEAL COMPONENT
 * Purpose: Scroll-scrubbed, bidirectional horizontal wave text reveal built with pure Framer Motion.
 * Orchestration:
 * - `useScroll` with container tracking (`offset: ["start end", "end start"]`)
 * - `useSpring` smooth damper to eliminate scroll jitter.
 * - Staggered `useTransform` per word: x (40px -> 0), opacity (0 -> 1), skewX (-8deg -> 0deg).
 * - Bi-directional: scrubbing up reverses the words cleanly.
 * - Accessibility: `prefers-reduced-motion` compliance renders clean static text.
 */

import React, { useRef, useState, useEffect } from 'react';
import { motion, useScroll, useTransform, useSpring } from 'motion/react';

function WordReveal({ word, index, totalWords, smoothProgress, prefersReducedMotion }) {
  // Snappier stagger: words reveal faster across a tighter scroll progression window
  const startProgress = (index / totalWords) * 0.35 + 0.05;
  const endProgress = Math.min(0.85, startProgress + 0.18);

  const x = useTransform(smoothProgress, [startProgress, endProgress], [28, 0]);
  const opacity = useTransform(smoothProgress, [startProgress, endProgress], [0.15, 1]);
  const skewX = useTransform(smoothProgress, [startProgress, endProgress], [-5, 0]);

  if (prefersReducedMotion) {
    return <span className="inline-block mr-[0.28em]">{word}</span>;
  }

  return (
    <motion.span
      style={{
        x,
        opacity,
        skewX,
        display: 'inline-block',
        marginRight: '0.28em',
        transformOrigin: 'left center',
        willChange: 'transform, opacity'
      }}
      className="select-none"
    >
      {word}
    </motion.span>
  );
}

export function ScrollTextReveal({
  text = "Every document you upload is fingerprinted. Every access is scored. Every anomaly is explained. You see the full picture — before it becomes a problem.",
  className = ""
}) {
  const containerRef = useRef(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);
    const handler = (e) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  // Track scroll progress of the container relative to viewport
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 85%", "center 40%"]
  });

  // Fast, responsive spring physics (higher stiffness, low lag)
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 28,
    restDelta: 0.001
  });

  const words = text.split(' ').filter(Boolean);

  return (
    <div
      ref={containerRef}
      className={`relative w-full py-10 sm:py-16 my-2 flex items-center justify-center ${className}`}
    >
      <div className="max-w-4xl mx-auto px-4 text-center">
        <p className="font-heading font-bold text-2xl sm:text-3xl md:text-4xl lg:text-[2.6rem] font-semibold text-[#1F2937] leading-[1.35] tracking-tight">
          {words.map((word, i) => (
            <WordReveal
              key={i}
              word={word}
              index={i}
              totalWords={words.length}
              smoothProgress={smoothProgress}
              prefersReducedMotion={prefersReducedMotion}
            />
          ))}
        </p>
      </div>
    </div>
  );
}
