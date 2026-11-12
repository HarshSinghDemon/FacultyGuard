/**
 * ORCHESTRATION LAYER: GSAP (Master of Timeline Sequences & Page Transitions)
 * Purpose: Smooth 200ms cinematic slide-and-fade page transition timeline on every route change.
 * Rule: Transitions capped at 200ms; strict prefers-reduced-motion check.
 */

import React, { useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import gsap from 'gsap';

export function GsapPageTransition({ children }) {
  const containerRef = useRef(null);
  const location = useLocation();

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion || !containerRef.current) return;

    // Reset initial state
    gsap.set(containerRef.current, {
      opacity: 0,
      y: 6,
    });

    // Create snappy 200ms entrance timeline
    const tl = gsap.timeline();
    tl.to(containerRef.current, {
      opacity: 1,
      y: 0,
      duration: 0.22,
      ease: 'power2.out',
      clearProps: 'transform'
    });

    return () => {
      tl.kill();
    };
  }, [location.pathname]);

  return (
    <div ref={containerRef} className="w-full min-h-screen">
      {children}
    </div>
  );
}
