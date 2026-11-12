/**
 * LAYER 1 — PRESENTATION SKIPER27 ROLLINGTEXT COMPONENT
 * Package: @skiper-ui/skiper27
 * Path: @/components/v1/skiper27
 * Purpose: Scroll/viewport-triggered and hover-triggered rolling text animation with staggered entry from center outward.
 */

import React, { useRef, useState, useEffect } from 'react';
import { motion, useInView } from 'motion/react';

export function RollingText({
  children,
  className = '',
  speed = 0.035,
  duration = 0.45,
  hoverColor = '#590907'
}) {
  const containerRef = useRef(null);
  const isInView = useInView(containerRef, { once: true, margin: "-10px" });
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

  const words = text.split(' ');
  const totalChars = text.replace(/ /g, '').length;
  const centerIndex = totalChars / 2;

  let globalCharIndex = 0;

  return (
    <span
      ref={containerRef}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`inline cursor-pointer select-none group/roll ${className}`}
    >
      {words.map((word, wordIdx) => {
        const chars = word.split('');
        return (
          <span key={wordIdx} className="inline-block whitespace-nowrap">
            {chars.map((char, charIdx) => {
              const currentGlobalIndex = globalCharIndex++;
              const distanceFromCenter = Math.abs(currentGlobalIndex - centerIndex);
              const delay = distanceFromCenter * speed;

              return (
                <span
                  key={charIdx}
                  className="relative inline-block overflow-hidden align-baseline"
                  style={{ verticalAlign: 'baseline', height: '1.2em' }}
                >
                  <motion.span
                    className="inline-block"
                    initial={{ y: '100%', opacity: 0 }}
                    animate={
                      !isInView
                        ? { y: '100%', opacity: 0 }
                        : isHovered
                        ? { y: '-100%', opacity: 0 }
                        : { y: '0%', opacity: 1 }
                    }
                    transition={{
                      duration,
                      delay: isHovered ? delay * 0.7 : delay,
                      ease: [0.16, 1, 0.3, 1]
                    }}
                  >
                    {char}
                  </motion.span>

                  <motion.span
                    className="absolute left-0 top-0 inline-block font-heading font-bold"
                    style={{ color: hoverColor }}
                    initial={{ y: '100%', opacity: 0 }}
                    animate={
                      isHovered
                        ? { y: '0%', opacity: 1 }
                        : { y: '100%', opacity: 0 }
                    }
                    transition={{
                      duration,
                      delay: delay * 0.7,
                      ease: [0.16, 1, 0.3, 1]
                    }}
                  >
                    {char}
                  </motion.span>
                </span>
              );
            })}
            {wordIdx < words.length - 1 && (
              <span className="inline-block">&nbsp;</span>
            )}
          </span>
        );
      })}
    </span>
  );
}

export default RollingText;
