/**
 * DOCUMENT VAULT — LAYERED PLANES (ThreeUI Community DiagnosticsPanel variant="layers")
 * Subtle architectural illustration for empty document vault / document protection context.
 * Never rendered behind tables. Includes reduced-motion, visibility/offscreen pause, ErrorBoundary, and SVG fallback.
 */

import React, { Component, Suspense, lazy, useEffect, useRef, useState } from 'react';
import { DocumentStackIllustration } from './OriginalIllustrations';

const LazyDiagnosticsPanel = lazy(() =>
  import('@designcodeio/threeui/components/DiagnosticsPanel').then((m) => ({
    default: m.DiagnosticsPanel,
  }))
);

class LayersBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export function DocumentVaultLayers({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [canAnimate, setCanAnimate] = useState(false);
  const [inViewport, setInViewport] = useState(true);
  const [tabVisible, setTabVisible] = useState(() =>
    typeof document !== 'undefined' ? !document.hidden : true
  );

  useEffect(() => {
    try {
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const canvas = document.createElement('canvas');
      const hasCanvas2D = Boolean(canvas && canvas.getContext && canvas.getContext('2d'));
      setCanAnimate(!reduced && hasCanvas2D);
    } catch {
      setCanAnimate(false);
    }
  }, []);

  useEffect(() => {
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => setInViewport(Boolean(entries[0]?.isIntersecting)),
      { threshold: 0.05 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onVis = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const fallback = (
    <div className="w-full h-full flex items-center justify-center">
      <DocumentStackIllustration />
    </div>
  );
  const activeSpeed = inViewport && tabVisible ? 0.38 : 0.005;

  return (
    <div
      ref={containerRef}
      className={`relative mx-auto w-56 h-36 rounded-2xl overflow-hidden border border-[#E5DDD0] bg-[#F6F1E8] ${className}`}
    >
      {canAnimate ? (
        <LayersBoundary fallback={fallback}>
          <Suspense fallback={fallback}>
            <LazyDiagnosticsPanel
              variant="layers"
              mode="light"
              speed={activeSpeed}
              opacity={0.78}
              hue={-48}
              saturation={0.5}
              brightness={1.04}
              className="w-full h-full mix-blend-multiply"
              style={{ pointerEvents: 'none' }}
            />
          </Suspense>
        </LayersBoundary>
      ) : (
        fallback
      )}
    </div>
  );
}

export default DocumentVaultLayers;
