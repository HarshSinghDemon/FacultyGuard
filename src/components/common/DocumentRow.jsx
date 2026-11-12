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
      className="p-4 sm:px-5 flex items-center justify-between hover:bg-stone-50/90 transition-colors cursor-pointer group select-none"
    >
      <div className="space-y-1">
        <div className="text-sm font-semibold text-[#1F2937] group-hover:text-[#C12E45] transition-colors flex items-center gap-2">
          <FileText className="w-3.5 h-3.5 text-stone-400 group-hover:text-[#C12E45] transition-colors" />
          {doc.title}
        </div>
        <div className="text-xs text-[#6B7280]">
          Uploaded {doc.uploadDate || '12 Sep'}, opened {doc.openCount || 1} {doc.openCount === 1 ? 'time' : 'times'}
        </div>
      </div>

      <CategoryBadge category={doc.category} />
    </animated.div>
  );
}
