/**
 * LAYER 1 — PRESENTATION ALERT CARD WITH MOTION & SPRING DYNAMICS
 * Palette: Deep Wine (#590907), Warm Sand (#E8D2B5), Muted Sage (#A5A79B)
 */

import React, { useState } from 'react';
import { useSpring, animated } from '@react-spring/web';
import { RiskMark } from './RiskBadge.jsx';

export function AlertCard({ alert, isSelected, onClick }) {
  const [isHovered, setIsHovered] = useState(false);
  const [isPressed, setIsPressed] = useState(false);

  const springStyle = useSpring({
    transform: isPressed
      ? 'scale(0.985) translateY(0px)'
      : isHovered
      ? 'scale(1.01) translateY(-1px)'
      : 'scale(1) translateY(0px)',
    boxShadow: isHovered
      ? '0 6px 16px rgba(40, 34, 31, 0.08)'
      : '0 1px 3px rgba(40, 34, 31, 0.03)',
    config: { tension: 380, friction: 22 }
  });

  return (
    <animated.div
      style={springStyle}
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        setIsPressed(false);
      }}
      onMouseDown={() => setIsPressed(true)}
      onMouseUp={() => setIsPressed(false)}
      className={`p-4 rounded-xl border cursor-pointer flex items-start justify-between gap-3 transition-colors select-none ${
        isSelected
          ? 'bg-[#F7EAEA] border-[#590907]/40 dark:bg-[#341211] dark:border-[#7E1815]'
          : 'bg-[#FFFCF7] dark:bg-[#38302C] border-[#DED8CF] dark:border-[#514640] hover:border-[#CFBFAB] dark:hover:border-[#4A3F36]'
      }`}
    >
      <div className="flex items-start gap-2.5">
        <div className="mt-1 flex-shrink-0">
          <RiskMark type={alert.riskLevel === 'High risk' ? 'high' : 'elevated'} />
        </div>
        <div>
          <div className="text-sm font-semibold text-[#292420] dark:text-[#F5EDE3]">
            {alert.title}
          </div>
          <div className="text-xs text-[#746C63] dark:text-[#C5B8AA] mt-0.5">
            {alert.subtitle}
          </div>
        </div>
      </div>

      <span className="font-serif font-bold text-base text-[#292420] dark:text-[#F5EDE3] flex-shrink-0 pl-2">
        {alert.riskScore}
      </span>
    </animated.div>
  );
}

export default AlertCard;
