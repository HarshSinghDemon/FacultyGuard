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
    const node = containerRef.current;
    if (!node) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      gsap.set(node, { opacity: 1, clearProps: 'transform,opacity' });
      return;
    }

    const tl = gsap.timeline();
    tl.fromTo(
      node,
      { opacity: 0.92, y: 4 },
      {
        opacity: 1,
        y: 0,
        duration: 0.18,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      }
    );

    return () => {
      tl.kill();
      gsap.set(node, { opacity: 1, clearProps: 'transform,opacity' });
    };
  }, [location.pathname]);

  return (
    <div ref={containerRef} className="w-full min-h-screen">
      {children}
    </div>
  );
}
