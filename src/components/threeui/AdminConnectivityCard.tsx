/**
 * ADMIN OVERVIEW — CONNECTIVITY GRAPH (ThreeUI Community ConnectivityGraph)
 * Lazy-loaded light-mode connectivity visual adapted to Theme C (#F6F1E8, #FFFCF6, #68744E, #E8D2B5, #353528).
 * Never depicts fake connected user devices; shows real institutional counts alongside architectural framing.
 */

import React, { Component, Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Network } from 'lucide-react';
import { SecurityNodeNetworkSvg } from './OriginalIllustrations';

const LazyConnectivityGraph = lazy(() =>
  import('@designcodeio/threeui/components/ConnectivityGraph').then((m) => ({
    default: m.ConnectivityGraph,
  }))
);

class ConnectivityBoundary extends Component<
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

interface AdminConnectivityCardProps {
  departmentCount: number;
  memberCount: number;
  className?: string;
}

export function AdminConnectivityCard({
  departmentCount,
  memberCount,
  className = '',
}: AdminConnectivityCardProps) {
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

  const fallback = <SecurityNodeNetworkSvg className="h-full flex flex-col justify-center" />;
  const activeSpeed = inViewport && tabVisible ? 0.38 : 0.005;

  return (
    <div
      ref={containerRef}
      className={`bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl p-5 flex flex-col justify-between gap-4 ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Network className="w-4 h-4 text-[#68744E]" />
            <h2 className="font-editorial text-lg font-medium text-[#353528]">
              Institutional access architecture
            </h2>
          </div>
          <p className="text-xs text-[#716F5C] mt-0.5">
            Illustrative model of department boundaries across {departmentCount}{' '}
            {departmentCount === 1 ? 'department' : 'departments'} and {memberCount}{' '}
            {memberCount === 1 ? 'member' : 'members'}.
          </p>
        </div>
        <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#E9EBDD] text-[#445B3C] border border-[#68744E]/20 whitespace-nowrap">
          Connectivity Graph
        </span>
      </div>

      <div className="relative h-44 w-full rounded-xl overflow-hidden border border-[#E5DDD0] bg-[#F6F1E8]">
        {canAnimate ? (
          <ConnectivityBoundary fallback={fallback}>
            <Suspense fallback={fallback}>
              <LazyConnectivityGraph
                mode="light"
                speed={activeSpeed}
                opacity={0.72}
                hue={-138}
                saturation={0.42}
                brightness={1.06}
                className="w-full h-full mix-blend-multiply"
                style={{ pointerEvents: 'none' }}
              />
            </Suspense>
          </ConnectivityBoundary>
        ) : (
          fallback
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#716F5C] pt-1 border-t border-[#E5DDD0]">
        <span>Illustrative visualization · Not live device telemetry</span>
        <span>Departmental isolation active</span>
      </div>
    </div>
  );
}

export default AdminConnectivityCard;
