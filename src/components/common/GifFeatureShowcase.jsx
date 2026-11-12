/**
 * LAYER 1 — PRESENTATION GIF FEATURE ROW & MOCK BROWSER FRAME
 * Purpose: Alternating rows showcasing platform features with auto-playing GIFs in mock browser windows.
 * Orchestration:
 * - Motion (`useInView`): Smooth fade and slide in when row enters viewport.
 * - Browser Mock Frame: 3 dots (macOS style), clean URL bar ("facultyguard.app"), subtle shadow.
 * - Accessibility: `prefers-reduced-motion` compliance.
 */

import React, { useRef, useState, useEffect } from 'react';
import { motion, useInView } from 'motion/react';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';

export function MockBrowserFrame({
  url = "facultyguard.app/dashboard",
  gifSrc,
  fallbackSvg,
  alt
}) {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="w-full rounded-2xl overflow-hidden bg-white border border-[#E5E7EB] shadow-md hover:shadow-xl transition-shadow duration-300">
      {/* MOCK BROWSER HEADER */}
      <div className="px-4 py-3 bg-[#F3F4F6] border-b border-[#E5E7EB] flex items-center justify-between gap-4">
        {/* THREE DOTS */}
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full bg-[#EF4444]" />
          <div className="w-3 h-3 rounded-full bg-[#F59E0B]" />
          <div className="w-3 h-3 rounded-full bg-[#10B981]" />
        </div>

        {/* URL BAR */}
        <div className="flex-1 max-w-sm mx-auto bg-white border border-[#D1D5DB] rounded-md px-3 py-1 text-center flex items-center justify-center gap-1.5 text-[11px] text-[#4B5563] font-mono shadow-2xs">
          <span className="text-[#9CA3AF]">https://</span>
          <span className="font-semibold text-[#1F2937]">{url}</span>
        </div>

        {/* MOCK RIGHT CONTROLS */}
        <div className="w-10 flex justify-end">
          <div className="w-2 h-2 rounded-full bg-[#D1D5DB]" />
        </div>
      </div>

      {/* GIF CONTAINER */}
      <div className="relative aspect-[16/10] bg-[#FAF8F5] flex items-center justify-center overflow-hidden">
        {!imgError ? (
          <img
            src={gifSrc}
            alt={alt}
            loading="lazy"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover select-none"
          />
        ) : (
          /* FALLBACK VISUAL WHEN GIF ASSET IS WAITING TO BE DROPPED IN */
          fallbackSvg || (
            <div className="p-6 text-center text-xs text-stone-500 flex flex-col items-center justify-center">
              <span className="font-mono bg-stone-100 px-2.5 py-1 rounded text-stone-700 mb-2">{gifSrc}</span>
              <span>Drop looping GIF file into public directory</span>
            </div>
          )
        )}
      </div>
    </div>
  );
}

export function FeatureShowcaseRow({
  title,
  description,
  learnMoreLink = "/login",
  gifSrc,
  url = "facultyguard.app",
  reverse = false,
  fallbackGraphic
}) {
  const rowRef = useRef(null);
  const isInView = useInView(rowRef, { once: true, margin: "-80px" });
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);
    const handler = (e) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  const animationVariant = prefersReducedMotion
    ? { opacity: 1, y: 0 }
    : isInView
    ? { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } }
    : { opacity: 0, y: 24 };

  return (
    <motion.div
      ref={rowRef}
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 24 }}
      animate={animationVariant}
      className={`grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center py-6 ${
        reverse ? 'lg:grid-flow-dense' : ''
      }`}
    >
      {/* BROWSER FRAME GIF SIDE */}
      <div className={`lg:col-span-7 ${reverse ? 'lg:col-start-6' : ''}`}>
        <MockBrowserFrame
          url={url}
          gifSrc={gifSrc}
          alt={title}
          fallbackSvg={fallbackGraphic}
        />
      </div>

      {/* TEXT EXPLANATION SIDE */}
      <div className={`lg:col-span-5 space-y-4 ${reverse ? 'lg:col-start-1' : ''}`}>
        <h3 className="font-heading font-bold text-2xl sm:text-3xl font-bold text-[#1F2937] leading-tight">
          {title}
        </h3>
        <p className="text-sm sm:text-base text-[#4B5563] leading-relaxed">
          {description}
        </p>
        <div className="pt-2">
          <Link
            to={learnMoreLink}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#C12E45] hover:text-[#A82439] group transition-colors"
          >
            <span>Learn more</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
