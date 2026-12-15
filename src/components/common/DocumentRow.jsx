/**
 * LAYER 1 — PRESENTATION DOCUMENT ROW COMPONENT
 * Orchestration:
 * - Motion: Subtle lift and soft background hover transition.
 * - react-spring: Organic physics "press" down-and-release micro-interaction on click.
 */

import React, { useState } from 'react';
import { useSpring, animated } from '@react-spring/web';
import { CategoryBadge } from './RiskBadge.jsx';
import { FileText } from 'lucide-react';

export function DocumentRow({ doc, onClick }) {
  const [isPressed, setIsPressed] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const spring = useSpring({
    transform: isPressed
      ? 'scale(0.988)'
      : isHovered
      ? 'scale(1.004)'
      : 'scale(1)',
    config: { tension: 450, friction: 24 }
  });

  return (
    <animated.div
      style={spring}
      onClick={() => {
        setIsPressed(true);
        setTimeout(() => setIsPressed(false), 140);
        onClick?.();
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        setIsPressed(false);
      }}
      className="p-4 sm:px-5 flex items-center justify-between gap-3 hover:bg-[var(--ws-surface-alt)] transition-colors cursor-pointer group select-none"
    >
      <div className="space-y-1 min-w-0 flex-1">
        <div
          className="text-sm font-semibold text-[var(--ws-text)] group-hover:text-[var(--ws-accent)] transition-colors flex items-start gap-2 min-w-0"
          title={doc.title}
        >
          <FileText className="w-3.5 h-3.5 text-[var(--ws-text-muted)] group-hover:text-[var(--ws-accent)] transition-colors flex-shrink-0 mt-0.5" />
          <span className="min-w-0 [overflow-wrap:anywhere] line-clamp-2">{doc.title}</span>
        </div>
        <div className="text-xs text-[var(--ws-text-secondary)]">
          Uploaded {doc.uploadDate || 'Recent'}, opened {doc.openCount || 0} {doc.openCount === 1 ? 'time' : 'times'}
        </div>
      </div>

      <CategoryBadge category={doc.category} className="flex-shrink-0" />
    </animated.div>
  );
}
