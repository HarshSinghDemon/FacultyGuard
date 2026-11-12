/**
 * LAYER 1 — PRESENTATION SKIPER58 TEXT ROLL PRIMITIVE
 * Package: @skiper-ui/skiper58
 * Path: @/components/v1/skiper58
 * Purpose: Text roll animation on hover with brand accent color (#590907).
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';

export function TextRoll({
  children,
  className = '',
  hoverColor = '#590907',
  duration = 0.25,
  stagger = 0.02
}) {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);
    const handler = (e) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  const text = typeof children === 'string' ? children : String(children || '');

  if (prefersReducedMotion) {
    return <span className={className}>{children}</span>;
  }

  const letters = text.split('');

  return (
    <motion.span
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`inline-flex overflow-hidden cursor-pointer select-none align-baseline leading-none ${className}`}
      style={{ verticalAlign: 'baseline' }}
    >
      {letters.map((char, index) => {
        if (char === ' ') {
          return (
            <span key={index} className="inline-block">
              &nbsp;
            </span>
          );
        }

        return (
          <span
            key={index}
            className="relative inline-block overflow-hidden"
            style={{
              height: '1.2em',
              lineHeight: '1.2em',
            }}
          >
            <motion.span
              animate={isHovered ? { y: '-100%' } : { y: '0%' }}
              transition={{
                duration,
                delay: index * stagger,
                ease: [0.76, 0, 0.24, 1],
              }}
              className="block"
            >
              {char}
            </motion.span>
            <motion.span
              animate={isHovered ? { y: '-100%' } : { y: '0%' }}
              transition={{
                duration,
                delay: index * stagger,
                ease: [0.76, 0, 0.24, 1],
              }}
              className="block absolute top-full left-0 font-inherit"
              style={{ color: hoverColor }}
            >
              {char}
            </motion.span>
          </span>
        );
      })}
    </motion.span>
  );
}

export default TextRoll;
