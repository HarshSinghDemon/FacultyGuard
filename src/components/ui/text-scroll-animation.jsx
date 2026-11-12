/**
 * LAYER 1 — PRESENTATION TEXT SCROLL ANIMATION
 * Typography scroll animation with letter-by-letter dynamic 3D reveals
 * Light Theme: Deep Wine (#590907) on #F0ECE5
 * Dark Theme: Warm Sand (#C7A86B) on #111318
 */

import React, { useRef, useState, useEffect } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { ReactLenis } from 'lenis/react';

function CharacterV1({ char, index, centerIndex, scrollYProgress }) {
  const isSpace = char === ' ';
  const distanceFromCenter = index - centerIndex;

  const x = useTransform(
    scrollYProgress,
    [0, 0.5],
    [distanceFromCenter * 35, 0]
  );
  const rotateX = useTransform(
    scrollYProgress,
    [0, 0.5],
    [distanceFromCenter * 30, 0]
  );
  const opacity = useTransform(scrollYProgress, [0, 0.15, 0.45], [0.2, 0.7, 1]);

  return (
    <motion.span
      className={`inline-block font-heading font-bold text-[#590907] dark:text-[#C7A86B] ${isSpace ? 'w-3 md:w-5' : ''}`}
      style={{
        x,
        rotateX,
        opacity,
        fontFamily: '"Playfair Display", Georgia, serif',
      }}
    >
      {char}
    </motion.span>
  );
}

export function Skiper31TextScroll() {
  const targetRef = useRef(null);

  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (e) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const { scrollYProgress } = useScroll({
    target: targetRef,
    offset: ['start end', 'end start'],
  });

  const text = 'Every action is scored. Every risk is explained.';
  const characters = text.split('');
  const centerIndex = Math.floor(characters.length / 2);

  if (prefersReducedMotion) {
    return (
      <section id="text-scroll" className="py-24 text-center px-6">
        <div className="max-w-4xl mx-auto space-y-4">
          <h2
            className="font-heading font-bold text-3xl sm:text-5xl font-bold tracking-tight text-[#590907] dark:text-[#C7A86B]"
            style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
          >
            {text}
          </h2>
          <p className="text-sm md:text-base text-[#555D59] dark:text-[#C5B8AA] max-w-lg mx-auto">
            Clear, transparent protection for your confidential academic documents and evaluations.
          </p>
        </div>
      </section>
    );
  }

  return (
    <ReactLenis root options={{ lerp: 0.1, duration: 1.2, smoothWheel: true }}>
      <section
        id="text-scroll"
        ref={targetRef}
        className="relative box-border flex flex-col items-center justify-center min-h-[50vh] py-24 overflow-hidden px-6"
      >
        <div className="w-full max-w-5xl mx-auto text-center space-y-6">
          <div
            className="w-full text-center text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight"
            style={{
              perspective: '600px',
            }}
          >
            {characters.map((char, index) => (
              <CharacterV1
                key={index}
                char={char}
                index={index}
                centerIndex={centerIndex}
                scrollYProgress={scrollYProgress}
              />
            ))}
          </div>

          <p className="text-sm md:text-base text-[#555D59] dark:text-[#C5B8AA] max-w-lg mx-auto pt-2">
            Clear, transparent protection for your confidential academic documents and evaluations.
          </p>
        </div>
      </section>
    </ReactLenis>
  );
}

export default Skiper31TextScroll;
