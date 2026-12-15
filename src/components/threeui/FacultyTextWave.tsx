/**
 * FacultyTextWave.tsx — Original Canvas 2D Horizontal Text-Wave Component
 * Independent original alternative (no ThreeUI Pro code/assets).
 * Features:
 * - Repeating academic security phrases across staggered sine-wave rows
 * - Palette: #F7F5EF surface, #536052 primary typography, #9CAF88 sage accents, #E85D3F tomato separators
 * - Pauses offscreen (IntersectionObserver), on hidden tab (visibilitychange), and under prefers-reduced-motion
 * - Screen-reader accessible HTML text alternative paired with aria-hidden canvas
 */

import React, { useEffect, useRef } from 'react';

const WAVE_PHRASES = [
  'ACADEMIC DOCUMENT SECURITY',
  'INTELLIGENT ACCESS MONITORING',
  'PROTECTED INSTITUTIONAL RESEARCH',
  'SECURITY MADE UNDERSTANDABLE',
];

interface RowSpec {
  yFactor: number;
  amplitude: number;
  wavelength: number;
  speed: number;
  phaseOffset: number;
  baseAlpha: number;
  fontSize: number;
  direction: 1 | -1;
}

const ROWS: RowSpec[] = [
  { yFactor: 0.24, amplitude: 3.2, wavelength: 0.0085, speed: 14, phaseOffset: 0.0, baseAlpha: 0.45, fontSize: 11, direction: -1 },
  { yFactor: 0.52, amplitude: 4.5, wavelength: 0.007, speed: 20, phaseOffset: 1.8, baseAlpha: 0.92, fontSize: 13.5, direction: 1 },
  { yFactor: 0.80, amplitude: 3.2, wavelength: 0.0085, speed: 15, phaseOffset: 3.4, baseAlpha: 0.48, fontSize: 11, direction: -1 },
];

export function FacultyTextWave({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId: number | null = null;
    let isVisibleInViewport = true;
    let isDocumentVisible = !document.hidden;
    let elapsedSec = 0;
    let lastTimestamp = performance.now();

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const measureCanvas = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(300, Math.floor(rect.width));
      height = Math.max(110, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
    };

    const drawFrame = (timeSec: number) => {
      const isDark = document.documentElement.classList.contains('dark');
      const bgHex = isDark ? '#1C211B' : '#F7F5EF';
      const bgRgb = isDark ? '28, 33, 27' : '247, 245, 239';
      const primaryColor = isDark ? '#F3EFE6' : '#242922';
      const secondaryColor = isDark ? '#AEB5A4' : '#536052';
      const dotPrimary = isDark ? '#E08669' : '#E85D3F';
      const dotSecondary = isDark ? '#8A9C6A' : '#9CAF88';

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, width, height);

      for (let r = 0; r < ROWS.length; r++) {
        const row = ROWS[r];
        const baseY = height * row.yFactor;
        const isPrimaryRow = r === 1;

        ctx.font = `${isPrimaryRow ? 600 : 500} ${row.fontSize}px Inter, system-ui, sans-serif`;
        ctx.textBaseline = 'middle';

        const dotRadius = isPrimaryRow ? 2.6 : 2.0;
        const gapAfterWord = 24;
        const gapAfterDot = 24;

        // Measure 1 full cycle of the 4 phrases + separators
        let cycleWidth = 0;
        const phraseWidths = WAVE_PHRASES.map((phrase) => {
          const w = ctx.measureText(phrase).width;
          cycleWidth += w + gapAfterWord + gapAfterDot;
          return w;
        });

        if (cycleWidth <= 0) continue;

        const scrollOffset = ((timeSec * row.speed * row.direction) % cycleWidth + cycleWidth) % cycleWidth;
        let cursorX = -cycleWidth + scrollOffset;

        while (cursorX < width + cycleWidth) {
          for (let i = 0; i < WAVE_PHRASES.length; i++) {
            const phrase = WAVE_PHRASES[(i + r) % WAVE_PHRASES.length];
            const phraseW = phraseWidths[(i + r) % WAVE_PHRASES.length];

            if (cursorX + phraseW > -40 && cursorX < width + 40) {
              const centerX = cursorX + phraseW * 0.5;
              const waveY =
                prefersReducedMotion
                  ? 0
                  : Math.sin(centerX * row.wavelength + timeSec * 1.15 + row.phaseOffset) * row.amplitude;

              const edgeFade = Math.min(
                1,
                Math.max(0.25, 1 - Math.abs(centerX - width * 0.5) / (width * 0.65))
              );
              ctx.globalAlpha = row.baseAlpha * edgeFade;
              ctx.fillStyle = isPrimaryRow ? primaryColor : secondaryColor;

              // Subtle letter-by-letter wave only on visible center row for genuine wave contour
              if (isPrimaryRow && !prefersReducedMotion) {
                let charX = cursorX;
                for (let c = 0; c < phrase.length; c++) {
                  const ch = phrase[c];
                  const charW = ctx.measureText(ch).width;
                  const charY =
                    baseY +
                    Math.sin((charX + charW * 0.5) * row.wavelength + timeSec * 1.15 + row.phaseOffset) *
                      row.amplitude;
                  ctx.fillText(ch, charX, charY);
                  charX += charW;
                }
              } else {
                ctx.fillText(phrase, cursorX, baseY + waveY);
              }
            }

            cursorX += phraseW + gapAfterWord;

            // Separator dot (Tomato on center row, Sage on supporting rows)
            if (cursorX > -20 && cursorX < width + 20) {
              const dotWaveY = prefersReducedMotion
                ? 0
                : Math.sin(cursorX * row.wavelength + timeSec * 1.15 + row.phaseOffset) * row.amplitude;
              ctx.globalAlpha = isPrimaryRow ? 0.9 : 0.65;
              ctx.fillStyle = isPrimaryRow ? dotPrimary : dotSecondary;
              ctx.beginPath();
              ctx.arc(cursorX, baseY + dotWaveY, dotRadius, 0, Math.PI * 2);
              ctx.fill();
            }

            cursorX += gapAfterDot;
          }
        }
      }

      // Soft horizontal edge fade so phrases dissolve seamlessly at left/right margins
      const fadeWidth = Math.min(96, width * 0.14);
      const leftGrad = ctx.createLinearGradient(0, 0, fadeWidth, 0);
      leftGrad.addColorStop(0, `rgba(${bgRgb}, 1)`);
      leftGrad.addColorStop(1, `rgba(${bgRgb}, 0)`);
      ctx.globalAlpha = 1;
      ctx.fillStyle = leftGrad;
      ctx.fillRect(0, 0, fadeWidth, height);

      const rightGrad = ctx.createLinearGradient(width - fadeWidth, 0, width, 0);
      rightGrad.addColorStop(0, `rgba(${bgRgb}, 0)`);
      rightGrad.addColorStop(1, `rgba(${bgRgb}, 1)`);
      ctx.fillStyle = rightGrad;
      ctx.fillRect(width - fadeWidth, 0, fadeWidth, height);

      ctx.restore();
    };

    const stopLoop = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTimestamp) / 1000));
      lastTimestamp = now;
      elapsedSec += dt;
      drawFrame(elapsedSec);
      if (!prefersReducedMotion && isVisibleInViewport && isDocumentVisible) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    const startOrPause = () => {
      if (prefersReducedMotion || !isVisibleInViewport || !isDocumentVisible) {
        stopLoop();
        drawFrame(elapsedSec);
        return;
      }
      if (rafId === null) {
        lastTimestamp = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    measureCanvas();
    drawFrame(0);
    startOrPause();

    const resizeObserver = new ResizeObserver(() => {
      measureCanvas();
      drawFrame(elapsedSec);
    });
    resizeObserver.observe(container);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        isVisibleInViewport = Boolean(entries[0]?.isIntersecting);
        startOrPause();
      },
      { threshold: 0.01 }
    );
    intersectionObserver.observe(container);

    const handleVisibilityChange = () => {
      isDocumentVisible = !document.hidden;
      startOrPause();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const themeObserver = new MutationObserver(() => {
      drawFrame(elapsedSec);
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    return () => {
      stopLoop();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      themeObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return (
    <section
      aria-label="Institutional Security Principles"
      className={`relative w-full border-y border-[var(--ws-border)] bg-[var(--ws-bg)] my-4 sm:my-8 overflow-hidden select-none transition-colors duration-200 ${className}`}
    >
      {/* Screen-reader readable HTML alternative */}
      <ul className="sr-only">
        {WAVE_PHRASES.map((phrase) => (
          <li key={phrase}>{phrase}</li>
        ))}
      </ul>

      <div ref={containerRef} className="relative w-full h-[120px] sm:h-[144px]">
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="block w-full h-full"
        />
      </div>
    </section>
  );
}

export default FacultyTextWave;
