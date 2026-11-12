/**
 * QUIET LIVE ROOM ARCHITECTURE — LIVE ACTIVITY FEED
 * High-contrast telemetry cards with responsive Light & Dark themes.
 * Light Theme: Canvas (#F0ECE5), Card (#FFFFFF), Text (#111318), Muted (#555D59).
 * Dark Theme: Canvas (#111318), Card (#1B2026), Border (#30383A), Light Text (#F0ECE5).
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useSpring, animated } from '@react-spring/web';
import { useNavigate } from 'react-router-dom';
import { RiskScoreGauge } from './common/RiskScoreGauge.jsx';
import { RiskMark } from './common/RiskBadge.jsx';
import { Button } from './common/Button.jsx';
import { Globe, Laptop, ArrowRight, ShieldAlert } from 'lucide-react';

const SAMPLE_EVENT_POOL = [
  {
    id: 'evt-1',
    title: '41 exam papers opened in 6 min',
    subtitle: 'English Dept · 12 minutes ago',
    riskScore: 91,
    riskLevel: 'High risk',
    minutesAgo: 0,
    ip: '185.220.101.5',
    device: 'Chrome · Windows · Kolkata',
    features: [
      { label: '41 papers opened in 6 minutes', weight: 0.34, direction: 'positive' },
      { label: 'Papers from 4 other departments', weight: 0.21, direction: 'positive' },
      { label: 'Usual pace is 2 papers a day', weight: 0.18, direction: 'positive' },
      { label: 'Same device as always', weight: -0.06, direction: 'negative' }
    ]
  },
  {
    id: 'evt-2',
    title: 'Registrar dispatch credential header mismatch',
    subtitle: 'Mathematics Dept · 30 minutes ago',
    riskScore: 74,
    riskLevel: 'High risk',
    minutesAgo: 4,
    ip: '103.21.244.18',
    device: 'Firefox · macOS · Delhi NCR',
    features: [
      { label: 'External dispatch header spoofing', weight: 0.38, direction: 'positive' },
      { label: 'Urgent credential update request', weight: 0.22, direction: 'positive' },
      { label: 'Non-institutional relay gateway', weight: 0.16, direction: 'positive' },
      { label: 'Valid faculty email format', weight: -0.04, direction: 'negative' }
    ]
  },
  {
    id: 'evt-3',
    title: 'Login from unfamiliar Linux workstation',
    subtitle: 'Chemistry Dept · 17 minutes ago',
    riskScore: 58,
    riskLevel: 'Elevated',
    minutesAgo: 11,
    ip: '192.168.4.112',
    device: 'Chromium · Ubuntu 22.04 · Campus Lab 3',
    features: [
      { label: 'First login from Linux user-agent', weight: 0.29, direction: 'positive' },
      { label: 'Access outside scheduled lab hours', weight: 0.19, direction: 'positive' },
      { label: 'Verified faculty two-factor token', weight: -0.12, direction: 'negative' },
      { label: 'Single research document viewed', weight: -0.08, direction: 'negative' }
    ]
  },
  {
    id: 'evt-4',
    title: '1.8 GB benchmark dataset transfer',
    subtitle: 'Computer Science Dept · 44 minutes ago',
    riskScore: 47,
    riskLevel: 'Elevated',
    minutesAgo: 22,
    ip: '192.168.1.89',
    device: 'Safari · macOS · Bengaluru',
    features: [
      { label: 'Volume exceeds 1 GB threshold', weight: 0.25, direction: 'positive' },
      { label: 'Bulk compressed archive created', weight: 0.17, direction: 'positive' },
      { label: 'Authorized dataset supervisor role', weight: -0.14, direction: 'negative' },
      { label: 'Direct campus intranet connection', weight: -0.07, direction: 'negative' }
    ]
  },
  {
    id: 'evt-5',
    title: 'Simultaneous download of 3 final semester keys',
    subtitle: 'Physics Dept · 5 minutes ago',
    riskScore: 88,
    riskLevel: 'High risk',
    minutesAgo: 1,
    ip: '192.168.2.45',
    device: 'Edge · Windows 11 · Mumbai',
    features: [
      { label: 'Unreleased exam solution keys targeted', weight: 0.41, direction: 'positive' },
      { label: 'Rapid succession burst download', weight: 0.26, direction: 'positive' },
      { label: 'Departmental head clearance absent', weight: 0.15, direction: 'positive' },
      { label: 'Registered departmental subnet', weight: -0.05, direction: 'negative' }
    ]
  },
  {
    id: 'evt-6',
    title: 'Off-hours question bank permission escalation',
    subtitle: 'Biology Dept · 1 hour ago',
    riskScore: 62,
    riskLevel: 'Elevated',
    minutesAgo: 35,
    ip: '172.16.8.90',
    device: 'Chrome · Android · Kolkata',
    features: [
      { label: 'ACL modified at 2:15 AM local time', weight: 0.31, direction: 'positive' },
      { label: 'Write permissions granted externally', weight: 0.20, direction: 'positive' },
      { label: 'Existing collaborator account', weight: -0.09, direction: 'negative' },
      { label: 'Standard payload size', weight: -0.04, direction: 'negative' }
    ]
  }
];

function formatRelativeTime(date) {
  if (!date) return 'just now';
  const now = Date.now();
  const diffSec = Math.max(0, Math.floor((now - date.getTime()) / 1000));

  if (diffSec < 45) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin === 1) return '1 min ago';
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours === 1) return '1 hr ago';
  return `${diffHours} hr ago`;
}

function usePrefersReducedMotion() {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    const handler = (e) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  return prefersReducedMotion;
}

export function LiveActivity() {
  const navigate = useNavigate();
  const prefersReducedMotion = usePrefersReducedMotion();

  const initializedPool = useMemo(() => {
    const now = Date.now();
    return SAMPLE_EVENT_POOL.map((item, idx) => ({
      ...item,
      id: `evt-${idx}-${Date.now()}`,
      date: new Date(now - (item.minutesAgo || idx * 4) * 60 * 1000)
    }));
  }, []);

  const [activeEvents, setActiveEvents] = useState(() => initializedPool.slice(0, 4));
  const [selectedAlertId, setSelectedAlertId] = useState(() => initializedPool[0].id);
  const [poolCursor, setPoolCursor] = useState(4);
  const [, setTimestampTick] = useState(0);
  const [shapVariation, setShapVariation] = useState(false);
  const [displayedScore, setDisplayedScore] = useState(91);

  const currentTopEvent = activeEvents.find((e) => e.id === selectedAlertId) || activeEvents[0];

  useEffect(() => {
    const timer = setInterval(() => {
      setTimestampTick((prev) => prev + 1);
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) return;

    const streamTimer = setInterval(() => {
      const nextTemplate = SAMPLE_EVENT_POOL[poolCursor % SAMPLE_EVENT_POOL.length];
      const newEvent = {
        ...nextTemplate,
        id: `evt-${Date.now()}`,
        date: new Date()
      };

      setActiveEvents((prev) => [newEvent, ...prev.slice(0, 3)]);
      setSelectedAlertId(newEvent.id);
      setDisplayedScore(newEvent.riskScore);
      setPoolCursor((prev) => prev + 1);
    }, 8000);

    return () => clearInterval(streamTimer);
  }, [poolCursor, prefersReducedMotion]);

  useEffect(() => {
    if (prefersReducedMotion) return;
    const shapTimer = setInterval(() => {
      setShapVariation((prev) => !prev);
    }, 12000);
    return () => clearInterval(shapTimer);
  }, [prefersReducedMotion]);

  const scoreSpring = useSpring({
    from: { scale: 1 },
    to: async (next) => {
      if (prefersReducedMotion) return;
      await next({ scale: 1.02 });
      await next({ scale: 1 });
    },
    reset: true,
    config: { tension: 300, friction: 15 }
  });

  const dynamicFeatures = useMemo(() => {
    const rawFeatures = currentTopEvent?.features || currentTopEvent?.shapFeatures || [];
    return rawFeatures.map((f, i) => {
      const rawWeight = typeof f.weight === 'number' && !isNaN(f.weight) ? f.weight : 0;
      let weight = rawWeight;
      if (shapVariation) {
        const nudge = i % 2 === 0 ? 0.02 : -0.02;
        weight = f.direction === 'positive' ? rawWeight + nudge : rawWeight - nudge;
      }
      const safeWeight = isFinite(weight) ? weight : 0;
      return {
        ...f,
        weight: safeWeight,
        absWeight: Math.abs(safeWeight)
      };
    });
  }, [currentTopEvent, shapVariation]);

  const maxAbsWeight = useMemo(() => {
    if (!dynamicFeatures.length) return 1;
    const maxVal = Math.max(...dynamicFeatures.map((f) => f.absWeight || Math.abs(f.weight || 0)), 0.1);
    return isFinite(maxVal) && maxVal > 0 ? maxVal : 1;
  }, [dynamicFeatures]);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.28, delay: 0.05, ease: 'easeOut' }}
      className="lg:col-span-6 bg-[#FFFFFF] dark:bg-[#1B2026] border border-[#DDD8CE] dark:border-[#30383A] rounded-2xl p-6 shadow-xs space-y-6 transition-colors"
    >
      {/* CARD HEADER WITH SAGE/GREEN LIVE PULSE DOT */}
      <div className="flex items-center justify-between border-b border-[#DDD8CE] dark:border-[#30383A] pb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="relative flex items-center justify-center w-3 h-3">
            <motion.span
              animate={
                prefersReducedMotion
                  ? { scale: 1.0, opacity: 1.0 }
                  : {
                      scale: [1.0, 1.3, 1.0],
                      opacity: [1.0, 0.4, 1.0]
                    }
              }
              transition={{
                duration: 2.0,
                ease: 'easeInOut',
                repeat: prefersReducedMotion ? 0 : Infinity
              }}
              className="w-2 h-2 rounded-full bg-[#237A53] dark:bg-[#7AA88E] block"
            />
          </div>
          <span className="font-heading font-bold font-bold text-base text-[#111318] dark:text-[#F0ECE5]">
            Live telemetry stream
          </span>
        </div>
        <span className="text-[11px] text-[#555D59] dark:text-[#BBB9B0] font-semibold tracking-wide uppercase">
          Real-time inference
        </span>
      </div>

      {/* ROLLING EVENT STREAM WITH HOVER PEEK */}
      <div className="space-y-2.5 overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false}>
          {activeEvents.map((evt) => (
            <LiveEventRow
              key={evt.id}
              event={evt}
              isSelected={selectedAlertId === evt.id}
              onSelect={() => {
                setSelectedAlertId(evt.id);
                setDisplayedScore(evt.riskScore);
              }}
              prefersReducedMotion={prefersReducedMotion}
            />
          ))}
        </AnimatePresence>
      </div>

      {/* BOTTOM SECTION: SCORE GAUGE & SHAP ATTRIBUTION */}
      <div className="pt-4 border-t border-[#DDD8CE] dark:border-[#30383A] space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <animated.div style={scoreSpring} className="flex-shrink-0">
              <RiskScoreGauge
                score={displayedScore || currentTopEvent?.riskScore || 91}
                size={54}
                strokeWidth={5}
              />
            </animated.div>
            <div>
              <div className="font-heading font-bold font-bold text-sm text-[#111318] dark:text-[#F0ECE5]">
                Top incident score: {displayedScore || currentTopEvent?.riskScore || 91} / 100
              </div>
              <div className="text-[11px] text-[#555D59] dark:text-[#BBB9B0] mt-0.5">
                Calibrated Anomaly Score · High suspicion threshold active
              </div>
            </div>
          </div>

          <Button
            variant="outline"
            size="small"
            onClick={() => navigate('/login')}
            className="text-xs font-semibold px-3.5 py-1.5"
          >
            Inspect incident
          </Button>
        </div>

        {/* SHAP CHART WITH REFLOWING BARS */}
        <div className="space-y-3 pt-2">
          <h4 className="text-xs font-heading font-bold font-bold text-[#111318] dark:text-[#F0ECE5] uppercase tracking-wider">
            Feature Attribution Breakdown ({displayedScore || currentTopEvent?.riskScore || 91})
          </h4>

          <div className="space-y-2.5">
            {dynamicFeatures.map((item, idx) => {
              const isPositive = item.direction === 'positive' || (typeof item.weight === 'number' && item.weight > 0);
              const safeAbs = typeof item.absWeight === 'number' && isFinite(item.absWeight)
                ? item.absWeight
                : Math.abs(Number(item.weight) || 0);
              const percentVal = isFinite(safeAbs) ? Math.round(safeAbs * 100) : 0;
              const widthPercent = (maxAbsWeight > 0 && isFinite(safeAbs))
                ? Math.min(100, Math.max(4, (safeAbs / maxAbsWeight) * 100))
                : 0;

              return (
                <div key={idx} className="flex items-center text-xs justify-between gap-3 group">
                  <div className="flex items-center gap-2 flex-1 truncate pr-2">
                    <span
                      className={`w-2 h-2 rounded-full flex-shrink-0 ${
                        isPositive ? 'bg-[#B3261E] dark:bg-[#F87171]' : 'bg-[#237A53] dark:bg-[#4ADE80]'
                      }`}
                    />
                    <span className="text-[#111318] dark:text-[#F0ECE5] truncate font-medium">
                      {item.label}
                    </span>
                  </div>

                  {/* Dual-Direction Reflowing Bar */}
                  <div className="w-28 sm:w-36 h-4 flex items-center justify-center relative flex-shrink-0 bg-[#E8E4DA] dark:bg-[#1C2721] rounded-sm overflow-hidden border border-[#DDD8CE]/50 dark:border-[#30383A]">
                    <div className="absolute left-1/2 top-0 bottom-0 w-[1px] bg-[#DDD8CE] dark:bg-[#30383A] z-10" />

                    {/* Mitigating Effect (Forest green bar to left) */}
                    <div className="w-1/2 h-full flex justify-end items-center pr-0.5 overflow-hidden">
                      {!isPositive && (
                        <motion.div
                          animate={{ width: `${widthPercent}%` }}
                          transition={{
                            duration: prefersReducedMotion ? 0 : 1.2,
                            ease: [0.76, 0, 0.24, 1]
                          }}
                          className="h-2 bg-[#237A53] dark:bg-[#4ADE80] rounded-l-xs"
                        />
                      )}
                    </div>

                    {/* Risk Amplifier (Red bar to right) */}
                    <div className="w-1/2 h-full flex justify-start items-center pl-0.5 overflow-hidden">
                      {isPositive && (
                        <motion.div
                          animate={{ width: `${widthPercent}%` }}
                          transition={{
                            duration: prefersReducedMotion ? 0 : 1.2,
                            ease: [0.76, 0, 0.24, 1]
                          }}
                          className="h-2 bg-[#B3261E] dark:bg-[#F87171] rounded-r-xs"
                        />
                      )}
                    </div>
                  </div>

                  {/* Weight Numerical Badge */}
                  <span
                    className={`w-20 text-right font-mono text-[11px] font-bold flex-shrink-0 ${
                      isPositive ? 'text-[#B3261E] dark:text-[#F87171]' : 'text-[#237A53] dark:text-[#4ADE80]'
                    }`}
                  >
                    {isPositive ? `+${percentVal}% risk` : `-${percentVal}% safe`}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[10px] text-[#555D59] dark:text-[#BBB9B0] pt-1">
            <span>Red bars raised suspicion · Green bars mitigated risk</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function LiveEventRow({ event, isSelected, onSelect, prefersReducedMotion }) {
  const [isHovered, setIsHovered] = useState(false);
  const relativeTime = formatRelativeTime(event.date);

  return (
    <motion.div
      layout={!prefersReducedMotion}
      initial={
        prefersReducedMotion
          ? { opacity: 1, y: 0 }
          : { opacity: 0, y: -16, height: 0 }
      }
      animate={{ opacity: 1, y: 0, height: 'auto' }}
      exit={
        prefersReducedMotion
          ? { opacity: 0 }
          : { opacity: 0, y: 16, height: 0 }
      }
      transition={{
        type: 'spring',
        stiffness: 300,
        damping: 30
      }}
    >
      <div
        onClick={onSelect}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={`p-3.5 rounded-xl border cursor-pointer select-none transition-all overflow-hidden ${
          isSelected
            ? 'bg-[#E8E4DA] dark:bg-[#1C2721] border-[#263B37]/40 dark:border-[#7AA88E]/50 shadow-xs'
            : isHovered
            ? 'bg-[#F0ECE5] dark:bg-[#2A372E] border-[#DDD8CE] dark:border-[#30383A]'
            : 'bg-[#FFFFFF] dark:bg-[#1B2026] border-[#DDD8CE] dark:border-[#30383A]'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="mt-0.5 flex-shrink-0">
              <RiskMark type={event.riskLevel === 'High risk' ? 'high' : 'elevated'} />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#111318] dark:text-[#F0ECE5] truncate">
                {event.title}
              </div>
              <div className="text-[11px] text-[#555D59] dark:text-[#BBB9B0] mt-0.5">
                {event.subtitle.split('·')[0].trim()} · {relativeTime}
              </div>
            </div>
          </div>

          <span
            className={`font-heading font-bold font-bold text-sm flex-shrink-0 pl-2 ${
              event.riskScore >= 70
                ? 'text-[#B3261E] dark:text-[#F87171]'
                : 'text-[#111318] dark:text-[#F0ECE5]'
            }`}
          >
            {event.riskScore}
          </span>
        </div>

        {/* HOVER PEEK EXPANSION PANEL */}
        <motion.div
          initial={false}
          animate={{
            height: isHovered ? 'auto' : 0,
            opacity: isHovered ? 1 : 0
          }}
          transition={{
            duration: prefersReducedMotion ? 0 : 0.2,
            ease: 'easeOut'
          }}
          className="overflow-hidden"
        >
          <div className="mt-2.5 pt-2 border-t border-[#DDD8CE] dark:border-[#30383A] grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px]">
            <div className="flex items-center gap-1.5 truncate text-[#555D59] dark:text-[#BBB9B0]">
              <Globe className="w-3 h-3 text-[#838780] flex-shrink-0" />
              <span className="font-mono text-[#111318] dark:text-[#F0ECE5]">{event.ip || '185.220.101.5'}</span>
            </div>
            <div className="flex items-center gap-1.5 truncate text-[#555D59] dark:text-[#BBB9B0]">
              <Laptop className="w-3 h-3 text-[#838780] flex-shrink-0" />
              <span className="truncate">{event.device || 'Chrome · Windows · Kolkata'}</span>
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}

export default LiveActivity;
