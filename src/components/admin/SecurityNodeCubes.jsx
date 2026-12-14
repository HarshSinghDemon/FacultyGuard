/**
 * THREEUI COMMUNITY DIAGNOSTICS PANEL — "Node Cubes" (variant="nodes")
 * Lazy-loaded architectural visualization for Administrator Overview.
 * - Uses React.lazy code-splitting for @designcodeio/threeui/components/DiagnosticsPanel
 * - Throttles motion when offscreen (IntersectionObserver) or when tab is hidden (visibilitychange)
 * - Respects prefers-reduced-motion, includes ErrorBoundary, and provides static SVG fallback
 * - Purely illustrative architecture visual; never substitutes for real security metrics
 */

import React, { Component, Suspense, lazy, useEffect, useRef, useState } from 'react';
import { ShieldCheck } from 'lucide-react';

const LazyDiagnosticsPanel = lazy(() =>
  import('@designcodeio/threeui/components/DiagnosticsPanel').then((m) => ({
    default: m.DiagnosticsPanel,
  }))
);

class ThreeUIBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function StaticArchitectureFallback() {
  return (
    <div
      aria-hidden="true"
      className="w-full h-full flex items-center justify-center bg-[#E9EDE4]/70 rounded-xl border border-[#DDE2D7]"
    >
      <svg
        width="168"
        height="112"
        viewBox="0 0 168 112"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="opacity-85"
      >
        <g stroke="#536052" strokeWidth="1.2">
          <polygon points="44,30 62,20 80,30 62,40" fill="#F7F5EF" />
          <polygon points="44,30 62,40 62,60 44,50" fill="#E9EDE4" />
          <polygon points="80,30 62,40 62,60 80,50" fill="#DDE2D7" />

          <polygon points="88,30 106,20 124,30 106,40" fill="#F7F5EF" />
          <polygon points="88,30 106,40 106,60 88,50" fill="#E9EDE4" />
          <polygon points="124,30 106,40 106,60 124,50" fill="#DDE2D7" />

          <polygon points="66,56 84,46 102,56 84,66" fill="#FFFCF6" />
          <polygon points="66,56 84,66 84,86 66,76" fill="#9CAF88" fillOpacity="0.35" />
          <polygon points="102,56 84,66 84,86 102,76" fill="#536052" fillOpacity="0.18" />
        </g>
        <circle cx="84" cy="56" r="2.5" fill="#E85D3F" />
      </svg>
    </div>
  );
}

export function SecurityNodeCubes({ className = '' }) {
  const containerRef = useRef(null);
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
      (entries) => {
        setInViewport(Boolean(entries[0]?.isIntersecting));
      },
      { threshold: 0.05 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onVisibility = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const fallback = <StaticArchitectureFallback />;
  // ThreeUI treats falsy 0 speed as fallback 1 (`controls.speed || 1`), so use 0.005 when paused offscreen/hidden
  const activeSpeed = inViewport && tabVisible ? 0.4 : 0.005;

  return (
    <div
      ref={containerRef}
      className={`bg-[#FFFFFF] border border-[#DDE2D7] rounded-2xl p-5 flex flex-col justify-between gap-4 ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#536052]" />
            <h2 className="font-editorial text-lg font-medium text-[#242922]">
              Department isolation topology
            </h2>
          </div>
          <p className="text-xs text-[#536052] mt-0.5">
            Architectural view of segmented department vaults and signed storage verification.
          </p>
        </div>
        <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#E9EDE4] text-[#536052] border border-[#DDE2D7] whitespace-nowrap">
          Node Cubes
        </span>
      </div>

      <div className="relative h-44 w-full rounded-xl overflow-hidden border border-[#DDE2D7] bg-[#F7F5EF]">
        {canAnimate ? (
          <ThreeUIBoundary fallback={fallback}>
            <Suspense fallback={fallback}>
              <LazyDiagnosticsPanel
                variant="nodes"
                mode="light"
                speed={activeSpeed}
                opacity={0.78}
                hue={-48}
                saturation={0.52}
                brightness={1.04}
                className="w-full h-full mix-blend-multiply"
                style={{ pointerEvents: 'none' }}
              />
            </Suspense>
          </ThreeUIBoundary>
        ) : (
          fallback
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#536052] pt-1 border-t border-[#DDE2D7]">
        <span>
          Private bucket: <span className="font-mono text-[#242922]">academic-documents</span>
        </span>
        <span>Access enforcement: Server RBAC &amp; signed URLs</span>
      </div>
    </div>
  );
}

export default SecurityNodeCubes;
