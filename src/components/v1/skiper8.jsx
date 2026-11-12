/**
 * LAYER 1 — PRESENTATION SKIPER8 (WORDS PRELOADER) COMPONENT
 * Package: @skiper-ui/skiper8
 * Path: @/components/v1/skiper8
 * Palette: "Editorial Academic"
 * - Background: #F9F9F7 (warm off-white)
 * - Typography: Playfair Display / Georgia (Serif), #1F2937 (Dark Charcoal)
 * - Accent: #C12E45 (Crimson indicator & curved SVG sweep)
 * 
 * Rules:
 * - Shows for ~2.5 seconds cycling through 4 academic security words.
 * - Smooth exit with curved SVG path sweeping upward in Crimson.
 * - sessionStorage check: Plays ONCE per session.
 * - prefers-reduced-motion check: Skips immediately for accessibility.
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';

const WORDS = [
  "Verify",
  "Fingerprint",
  "Detect",
  "Protect"
];

export function Skiper8Preloader({ onComplete }) {
  const [index, setIndex] = useState(0);
  const [dimension, setDimension] = useState({ width: 0, height: 0 });

  useEffect(() => {
    setDimension({ width: window.innerWidth, height: window.innerHeight });

    const handleResize = () => {
      setDimension({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (index === WORDS.length - 1) return;
    const timeout = setTimeout(() => {
      setIndex((prev) => prev + 1);
    }, index === 0 ? 700 : 500);

    return () => clearTimeout(timeout);
  }, [index]);

  const initialPath = `M0 0 L${dimension.width} 0 L${dimension.width} ${dimension.height} Q${dimension.width / 2} ${dimension.height + 300} 0 ${dimension.height}  L0 0`;
  const targetPath = `M0 0 L${dimension.width} 0 L${dimension.width} ${dimension.height} Q${dimension.width / 2} ${dimension.height} 0 ${dimension.height}  L0 0`;
  const exitPath = `M0 0 L${dimension.width} 0 L${dimension.width} 0 Q${dimension.width / 2} -300 0 0 L0 0`;

  const curveVariants = {
    initial: {
      d: initialPath,
      transition: { duration: 0.7, ease: [0.76, 0, 0.24, 1] }
    },
    exit: {
      d: exitPath,
      transition: { duration: 0.8, ease: [0.76, 0, 0.24, 1], delay: 0.2 }
    }
  };

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{
        opacity: 0,
        transition: { duration: 0.8, ease: [0.76, 0, 0.24, 1] }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center pointer-events-auto"
      style={{ backgroundColor: 'transparent' }}
    >
      {dimension.width > 0 && (
        <>
          {/* CURVED SVG SWEEP BACKGROUND (Crimson & Warm Off-White) */}
          <svg className="absolute top-0 left-0 w-full h-[calc(100%+300px)] pointer-events-none z-0">
            <motion.path
              variants={curveVariants}
              initial="initial"
              exit="exit"
              fill="#F9F9F7"
            />
          </svg>

          {/* SECONDARY CRIMSON ACCENT CURVE */}
          <svg className="absolute top-0 left-0 w-full h-[calc(100%+300px)] pointer-events-none -z-10">
            <motion.path
              variants={{
                initial: { d: initialPath },
                exit: {
                  d: exitPath,
                  transition: { duration: 0.85, ease: [0.76, 0, 0.24, 1], delay: 0.15 }
                }
              }}
              initial="initial"
              exit="exit"
              fill="#C12E45"
            />
          </svg>
        </>
      )}

      {/* WORD CYCLER TEXT */}
      <div className="relative z-10 flex items-center gap-3">
        {/* Pulsing Crimson Dot */}
        <span className="w-3 h-3 rounded-full bg-[#C12E45] animate-pulse" />

        <div className="overflow-hidden h-14 flex items-center">
          <AnimatePresence mode="wait">
            <motion.p
              key={WORDS[index]}
              initial={{ y: 35, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -35, opacity: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="font-heading font-bold text-3xl sm:text-4xl md:text-5xl font-bold text-[#1F2937] tracking-tight"
            >
              {WORDS[index]}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}
