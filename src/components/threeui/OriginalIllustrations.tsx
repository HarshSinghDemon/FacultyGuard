/**
 * ORIGINAL THREEUI-INSPIRED ARCHITECTURAL ILLUSTRATIONS
 * Pure SVG + CSS implementations using Faculty Guard palette:
 * Off-white #F7F5EF, Pale Sage #E9EDE4, Sage #9CAF88, Secondary #536052, Text #242922, Tomato #E85D3F.
 */

import React, { useState } from 'react';

export function DocumentStackIllustration({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`group inline-flex items-center justify-center select-none ${className}`}
    >
      <svg
        width="136"
        height="104"
        viewBox="0 0 136 104"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="overflow-visible"
      >
        {/* Bottom paper layer */}
        <g className="transition-transform duration-300 ease-out group-hover:translate-y-1 motion-reduce:transition-none">
          <polygon
            points="24,64 68,46 112,64 68,82"
            fill="#E9EDE4"
            stroke="#9CAF88"
            strokeWidth="1.2"
          />
          <polygon
            points="24,64 68,82 68,88 24,70"
            fill="#DDE2D7"
            stroke="#9CAF88"
            strokeWidth="1"
          />
          <polygon
            points="112,64 68,82 68,88 112,70"
            fill="#CFD8C7"
            stroke="#9CAF88"
            strokeWidth="1"
          />
        </g>

        {/* Middle paper layer */}
        <g className="transition-transform duration-300 ease-out motion-reduce:transition-none">
          <polygon
            points="24,48 68,30 112,48 68,66"
            fill="#F7F5EF"
            stroke="#9CAF88"
            strokeWidth="1.25"
          />
          <polygon
            points="24,48 68,66 68,71 24,53"
            fill="#E9EDE4"
            stroke="#9CAF88"
            strokeWidth="1"
          />
          <polygon
            points="112,48 68,66 68,71 112,53"
            fill="#DDE2D7"
            stroke="#9CAF88"
            strokeWidth="1"
          />
        </g>

        {/* Top active paper sheet */}
        <g className="transition-transform duration-300 ease-out group-hover:-translate-y-1.5 motion-reduce:transition-none">
          <polygon
            points="24,32 68,14 112,32 68,50"
            fill="#FFFFFF"
            stroke="#536052"
            strokeWidth="1.35"
          />
          {/* Printed ruled lines on top sheet */}
          <line x1="48" y1="30" x2="72" y2="21" stroke="#9CAF88" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="56" y1="35" x2="84" y2="24" stroke="#DDE2D7" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="63" y1="39" x2="87" y2="30" stroke="#DDE2D7" strokeWidth="1.5" strokeLinecap="round" />
          {/* Restrained tomato seal */}
          <circle cx="88" cy="34" r="3" fill="#E85D3F" />
        </g>
      </svg>
    </div>
  );
}

export function DocumentSearchIllustration({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`group inline-flex items-center justify-center select-none ${className}`}
    >
      <svg
        width="136"
        height="96"
        viewBox="0 0 136 96"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect x="26" y="16" width="64" height="66" rx="8" fill="#E9EDE4" stroke="#DDE2D7" strokeWidth="1.2" />
        <rect x="34" y="10" width="64" height="66" rx="8" fill="#FFFFFF" stroke="#9CAF88" strokeWidth="1.3" />
        <line x1="46" y1="26" x2="82" y2="26" stroke="#536052" strokeWidth="2" strokeLinecap="round" />
        <line x1="46" y1="36" x2="76" y2="36" stroke="#9CAF88" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="46" y1="46" x2="70" y2="46" stroke="#DDE2D7" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="46" y1="56" x2="64" y2="56" stroke="#DDE2D7" strokeWidth="1.8" strokeLinecap="round" />

        {/* Magnifying glass */}
        <g className="transition-transform duration-300 ease-out group-hover:translate-x-1 group-hover:-translate-y-0.5 motion-reduce:transition-none">
          <circle cx="92" cy="54" r="15" fill="#F7F5EF" fillOpacity="0.92" stroke="#536052" strokeWidth="2" />
          <circle cx="92" cy="54" r="5" fill="#9CAF88" fillOpacity="0.35" />
          <line x1="103" y1="65" x2="115" y2="77" stroke="#E85D3F" strokeWidth="3" strokeLinecap="round" />
        </g>
      </svg>
    </div>
  );
}

const ARCH_NODES = [
  { id: 'faculty', x: 34, y: 42, label: 'Faculty client' },
  { id: 'auth', x: 100, y: 24, label: 'Identity check' },
  { id: 'policy', x: 100, y: 74, label: 'Department rule' },
  { id: 'vault', x: 168, y: 48, label: 'Private vault' },
  { id: 'audit', x: 226, y: 48, label: 'Audit log' },
];

const ARCH_EDGES: Array<[number, number]> = [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 3],
  [3, 4],
];

export function SecurityNodeNetworkSvg({ className = '' }: { className?: string }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  return (
    <div className={`rounded-2xl border border-[#DDE2D7] bg-[#F7F5EF] p-4 space-y-2 ${className}`}>
      <div className="flex items-center justify-between text-[11px] text-[#536052]">
        <span className="font-medium text-[#242922]">Access verification flow</span>
        <span>Illustrative diagram</span>
      </div>

      <svg
        viewBox="0 0 260 96"
        className="w-full h-24 overflow-visible"
        role="img"
        aria-label="Illustrative diagram showing identity check, department rule, private vault, and audit log"
      >
        {ARCH_EDGES.map(([a, b], i) => {
          const from = ARCH_NODES[a];
          const to = ARCH_NODES[b];
          const highlighted = hoveredIdx === a || hoveredIdx === b;
          return (
            <line
              key={i}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              stroke={highlighted ? '#E85D3F' : '#9CAF88'}
              strokeWidth={highlighted ? 1.8 : 1.2}
              strokeDasharray={highlighted ? undefined : '3 3'}
              className="transition-colors duration-200 motion-reduce:transition-none"
            />
          );
        })}

        {ARCH_NODES.map((node, idx) => {
          const active = hoveredIdx === idx;
          return (
            <g
              key={node.id}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-default"
            >
              <circle
                cx={node.x}
                cy={node.y}
                r={active ? 10 : 8}
                fill="#FFFFFF"
                stroke={active ? '#E85D3F' : '#536052'}
                strokeWidth="1.5"
                className="transition-all duration-200 motion-reduce:transition-none"
              />
              <circle
                cx={node.x}
                cy={node.y}
                r={3}
                fill={idx === 3 ? '#E85D3F' : '#9CAF88'}
              />
              <text
                x={node.x}
                y={node.y + 19}
                textAnchor="middle"
                fill="#536052"
                fontSize="7.5"
                fontFamily="Inter, system-ui, sans-serif"
                fontWeight={active ? '600' : '500'}
              >
                {node.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
