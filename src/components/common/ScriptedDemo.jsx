/**
 * LAYER 1 — PRESENTATION SCRIPTED UI PLAYBACK COMPONENT
 * Purpose: Live React scripted playback of the platform workflow orchestrated by a master GSAP timeline.
 * Steps:
 * - Step 1 (0–4s): Upload page renders. Ghost cursor glides, "CS-401 Final Exam.pdf" drops into zone with Motion spring, category "Exam paper" selected, upload button glows.
 * - Step 2 (4–8s): Cut to Dashboard. Risk score flows from 0 to 91 (Skiper37), SHAP bars animate outward.
 * - Step 3 (8–13s): Cut to Alerts Feed. 3 real alerts slide in staggered from right, top alert pulses softly.
 * - Step 4 (13–18s): Cut to Audit Log. Table rows populate one-by-one with risk marks & timestamps.
 * - Step 5 (18–22s): Closing overlay: "Every action. Every risk. Every reason behind it.", then seamlessly loops.
 * 
 * Controls & Accessibility:
 * - Manual "Replay" button in bottom-right.
 * - IntersectionObserver starts playback only when scrolled into view.
 * - prefers-reduced-motion renders a clean static dashboard snapshot.
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import gsap from 'gsap';
import { RotateCcw, UploadCloud, FileText, CheckCircle2, ShieldCheck, Clock, Lock, Sparkles } from 'lucide-react';
import { RiskScoreGauge } from './RiskScoreGauge.jsx';
import { ShapChart } from './ShapChart.jsx';
import { AlertCard } from './AlertCard.jsx';
import { RiskMark, RiskPill, CategoryBadge } from './RiskBadge.jsx';
import { Button } from './Button.jsx';

export function ScriptedDemo() {
  const containerRef = useRef(null);
  const timelineRef = useRef(null);
  const cursorRef = useRef(null);

  const [step, setStep] = useState(1); // 1: Upload, 2: Dashboard, 3: Alerts, 4: Audit, 5: Outro
  const [fileDropped, setFileDropped] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('Research paper');
  const [uploadGlowing, setUploadGlowing] = useState(false);
  const [riskScore, setRiskScore] = useState(0);
  const [visibleAlertsCount, setVisibleAlertsCount] = useState(0);
  const [visibleAuditRows, setVisibleAuditRows] = useState(0);
  const [topAlertPulse, setTopAlertPulse] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isInView, setIsInView] = useState(false);

  // Check user motion preferences
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);
    const handler = (e) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  // IntersectionObserver to only play timeline when visible
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
        }
      },
      { threshold: 0.2 }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }
    return () => observer.disconnect();
  }, []);

  // MASTER GSAP TIMELINE ORCHESTRATOR
  useEffect(() => {
    if (prefersReducedMotion || !isInView) return;

    const tl = gsap.timeline({
      repeat: -1,
      repeatDelay: 1,
      defaults: { ease: 'power2.inOut' }
    });
    timelineRef.current = tl;

    // STEP 1: UPLOAD (0 to 4s)
    tl.add(() => {
      setStep(1);
      setFileDropped(false);
      setSelectedCategory('Research paper');
      setUploadGlowing(false);
    }, 0);

    // Ghost cursor moves to dropzone
    if (cursorRef.current) {
      tl.fromTo(
        cursorRef.current,
        { x: -50, y: 180, opacity: 0, scale: 0.9 },
        { x: 180, y: 80, opacity: 1, duration: 1.2, ease: 'power2.out' },
        0.3
      );
    }

    // File card drops in with spring
    tl.add(() => {
      setFileDropped(true);
    }, 1.6);

    // Ghost cursor moves to classification selector
    if (cursorRef.current) {
      tl.to(cursorRef.current, { x: 90, y: 200, duration: 0.8 }, 2.0);
    }

    // Auto select Exam paper
    tl.add(() => {
      setSelectedCategory('Exam paper');
    }, 2.6);

    // Ghost cursor moves to Upload button
    if (cursorRef.current) {
      tl.to(cursorRef.current, { x: 320, y: 240, duration: 0.7 }, 2.8);
    }

    // Button glows
    tl.add(() => {
      setUploadGlowing(true);
    }, 3.3);

    // Fade out cursor before cut
    if (cursorRef.current) {
      tl.to(cursorRef.current, { opacity: 0, duration: 0.4 }, 3.6);
    }

    // STEP 2: DASHBOARD (4 to 8s)
    tl.add(() => {
      setStep(2);
      setRiskScore(0);
    }, 4.0);

    tl.add(() => {
      setRiskScore(91);
    }, 4.3);

    // STEP 3: ALERTS FEED (8 to 13s)
    tl.add(() => {
      setStep(3);
      setVisibleAlertsCount(0);
      setTopAlertPulse(false);
    }, 8.0);

    tl.add(() => setVisibleAlertsCount(1), 8.4);
    tl.add(() => setVisibleAlertsCount(2), 9.0);
    tl.add(() => {
      setVisibleAlertsCount(3);
      setTopAlertPulse(true);
    }, 9.6);

    // STEP 4: AUDIT LOG (13 to 18s)
    tl.add(() => {
      setStep(4);
      setVisibleAuditRows(0);
    }, 13.0);

    tl.add(() => setVisibleAuditRows(1), 13.4);
    tl.add(() => setVisibleAuditRows(2), 14.1);
    tl.add(() => setVisibleAuditRows(3), 14.8);
    tl.add(() => setVisibleAuditRows(4), 15.5);

    // STEP 5: CLOSING OVERLAY (18 to 22s)
    tl.add(() => {
      setStep(5);
    }, 18.0);

    // Reset loop
    tl.to({}, { duration: 4.0 }, 18.0);

    return () => {
      tl.kill();
    };
  }, [isInView, prefersReducedMotion]);

  const handleManualReplay = () => {
    if (timelineRef.current) {
      timelineRef.current.restart();
    }
  };

  const sampleAlerts = [
    {
      id: 'demo-1',
      title: '41 exam papers opened in 6 minutes',
      subtitle: 'Prof. Rahul Sen · Physics Dept · 10:42 am',
      riskScore: 91,
      riskLevel: 'High risk'
    },
    {
      id: 'demo-2',
      title: 'Possible impersonation email to the Registrar',
      subtitle: 'Sender posing as Prof. Imran Sheikh · 10:24 am',
      riskScore: 74,
      riskLevel: 'High risk'
    },
    {
      id: 'demo-3',
      title: 'Login from a new device & untrusted IP',
      subtitle: 'Dr. Meera Nair · Chemistry Dept · 10:37 am',
      riskScore: 58,
      riskLevel: 'Elevated'
    }
  ];

  const auditRows = [
    { time: '10:42:18 AM', user: 'Prof. Rahul Sen', action: 'Bulk downloaded 41 exam files', score: 91, level: 'high' },
    { time: '10:37:04 AM', user: 'Dr. Meera Nair', action: 'Session started from subnet 192.168.4.12', score: 58, level: 'elevated' },
    { time: '10:24:50 AM', user: 'External Gateway', action: 'Inbound email header mismatch detected', score: 74, level: 'high' },
    { time: '09:58:12 AM', user: 'Dr. Sana Khan', action: 'AES-256 encrypted draft uploaded', score: 12, level: 'normal' }
  ];

  const shapFeatures = [
    { label: '41 papers opened in 6 min', weight: 0.34, direction: 'positive' },
    { label: 'Papers from 4 other depts', weight: 0.21, direction: 'positive' },
    { label: 'Usual pace is 2 papers/day', weight: 0.18, direction: 'positive' },
    { label: 'Same device as always', weight: -0.06, direction: 'negative' }
  ];

  const currentUrl = {
    1: 'facultyguard.app/faculty/upload',
    2: 'facultyguard.app/dashboard',
    3: 'facultyguard.app/admin/alerts',
    4: 'facultyguard.app/admin/audit',
    5: 'facultyguard.app'
  }[step];

  return (
    <div ref={containerRef} className="w-full space-y-3 select-none">
      {/* MOCK BROWSER FRAME */}
      <div className="w-full rounded-2xl overflow-hidden bg-white border border-[#E5E7EB] shadow-xl transition-all duration-300">
        {/* BROWSER HEADER WITH URL BAR */}
        <div className="px-4 py-3 bg-[#F3F4F6] border-b border-[#E5E7EB] flex items-center justify-between gap-4">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full bg-[#EF4444]" />
            <div className="w-3 h-3 rounded-full bg-[#F59E0B]" />
            <div className="w-3 h-3 rounded-full bg-[#10B981]" />
          </div>

          <div className="flex-1 max-w-sm mx-auto bg-white border border-[#D1D5DB] rounded-md px-3 py-1 text-center flex items-center justify-center gap-1.5 text-[11px] text-[#4B5563] font-mono shadow-2xs transition-all">
            <span className="text-[#9CA3AF]">https://</span>
            <span className="font-semibold text-[#1F2937]">{currentUrl}</span>
          </div>

          <div className="flex items-center gap-2">
            <div className="text-[11px] text-[#6B7280] font-mono hidden sm:inline-block">
              {step <= 4 ? `Step ${step} of 4` : 'Complete'}
            </div>
          </div>
        </div>

        {/* LIVE SCRIPTED STAGE */}
        <div className="relative aspect-[16/10] sm:aspect-[16/9] bg-[#FAF8F5] p-5 sm:p-8 overflow-hidden flex flex-col justify-center">
          {/* STATIC FALLBACK FOR REDUCED MOTION */}
          {prefersReducedMotion ? (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-6 bg-white p-6 rounded-xl border border-[#E5E7EB] shadow-xs space-y-4">
                <div className="flex items-center gap-4">
                  <RiskScoreGauge score={91} size={64} strokeWidth={5} />
                  <div>
                    <h4 className="font-heading font-bold font-bold text-lg text-[#1F2937]">High Risk Anomaly (91)</h4>
                    <p className="text-xs text-[#6B7280]">Isolation forest + Burst velocity scoring</p>
                  </div>
                </div>
                <ShapChart features={shapFeatures} title="SHAP Attribution" />
              </div>
              <div className="md:col-span-6 space-y-3">
                {sampleAlerts.map(alt => (
                  <AlertCard key={alt.id} alert={alt} isSelected={alt.id === 'demo-1'} />
                ))}
              </div>
            </div>
          ) : (
            <>
              {/* STEP 1: UPLOAD & ENCRYPT SCENARIO */}
              {step === 1 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="max-w-xl mx-auto w-full bg-white rounded-2xl border border-[#E5E7EB] p-5 sm:p-6 shadow-xs space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
                    <div className="flex items-center gap-2">
                      <Lock className="w-4 h-4 text-[#C12E45]" />
                      <span className="font-heading font-bold font-bold text-sm text-[#1F2937]">Upload to Secure Vault</span>
                    </div>
                    <span className="text-[11px] text-emerald-600 font-medium">AES-256 Client Encryption</span>
                  </div>

                  {/* DROP ZONE */}
                  <div className="relative border-2 border-dashed border-[#D1D5DB] rounded-xl p-6 text-center bg-[#FAF8F5] flex flex-col items-center justify-center min-h-[140px] transition-colors">
                    <AnimatePresence>
                      {!fileDropped ? (
                        <motion.div
                          key="empty-zone"
                          initial={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="space-y-1.5"
                        >
                          <UploadCloud className="w-8 h-8 text-[#9CA3AF] mx-auto" />
                          <div className="text-xs font-semibold text-[#1F2937]">Drag & drop exam paper here</div>
                          <div className="text-[11px] text-[#6B7280]">Supports PDF, DOCX (Max 50MB)</div>
                        </motion.div>
                      ) : (
                        <motion.div
                          key="dropped-card"
                          initial={{ scale: 0.8, y: -20, opacity: 0 }}
                          animate={{ scale: 1, y: 0, opacity: 1 }}
                          transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                          className="flex items-center gap-3 bg-white p-3 rounded-xl border border-[#C12E45]/30 shadow-xs w-full max-w-sm"
                        >
                          <FileText className="w-6 h-6 text-[#C12E45] flex-shrink-0" />
                          <div className="text-left flex-1 truncate">
                            <div className="text-xs font-bold text-[#1F2937] truncate">CS-401 Final Exam.pdf</div>
                            <div className="text-[10px] text-[#6B7280]">2.8 MB · Verified clean</div>
                          </div>
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* FORM ROW */}
                  <div className="flex items-center justify-between gap-4 pt-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-[#6B7280]">Category:</span>
                      <span className={`px-2.5 py-1 rounded-md font-medium text-xs transition-colors ${
                        selectedCategory === 'Exam paper' ? 'bg-[#FDF2F4] text-[#C12E45] border border-[#C12E45]/30' : 'bg-stone-100 text-[#4B5563]'
                      }`}>
                        {selectedCategory}
                      </span>
                    </div>

                    <button
                      className={`px-4 py-2 rounded-lg text-xs font-semibold text-white transition-all ${
                        uploadGlowing
                          ? 'bg-[#C12E45] ring-4 ring-[#C12E45]/30 scale-105 shadow-md'
                          : 'bg-[#C12E45] opacity-90'
                      }`}
                    >
                      Upload and encrypt
                    </button>
                  </div>
                </motion.div>
              )}

              {/* STEP 2: DASHBOARD RISK SCORE & SHAP CHART */}
              {step === 2 && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35 }}
                  className="max-w-2xl mx-auto w-full bg-white rounded-2xl border border-[#E5E7EB] p-6 shadow-xs space-y-5"
                >
                  <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
                    <div className="flex items-center gap-2.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#C12E45] animate-ping" />
                      <h4 className="font-heading font-bold font-bold text-base text-[#1F2937]">Anomaly Evaluation Engine</h4>
                    </div>
                    <span className="text-[11px] font-mono text-stone-500">Isolation Forest + Burst Model</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
                    <div className="sm:col-span-5 flex flex-col items-center justify-center p-4 bg-[#FAF8F5] rounded-xl border border-[#E5E7EB] text-center">
                      <RiskScoreGauge score={riskScore} size={76} strokeWidth={6} />
                      <div className="font-heading font-bold font-bold text-sm text-[#1F2937] mt-2">
                        {riskScore >= 70 ? 'High Risk Anomaly' : 'Calculating...'}
                      </div>
                      <div className="text-[11px] text-[#6B7280]">Calibrated Risk Score</div>
                    </div>

                    <div className="sm:col-span-7">
                      <ShapChart
                        title="SHAP Feature Explanations"
                        features={shapFeatures}
                        caption="Game-theoretic attribution of anomaly factors."
                      />
                    </div>
                  </div>
                </motion.div>
              )}

              {/* STEP 3: ALERTS FEED */}
              {step === 3 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="max-w-xl mx-auto w-full space-y-3"
                >
                  <div className="flex items-center justify-between px-1">
                    <h4 className="font-heading font-bold font-bold text-base text-[#1F2937]">Live Anomaly Alerts</h4>
                    <span className="text-xs text-emerald-600 font-mono">Stream Active</span>
                  </div>

                  <div className="space-y-2.5">
                    {sampleAlerts.slice(0, visibleAlertsCount).map((alt, idx) => (
                      <motion.div
                        key={alt.id}
                        initial={{ opacity: 0, x: 50 }}
                        animate={{
                          opacity: 1,
                          x: 0,
                          scale: idx === 0 && topAlertPulse ? [1, 1.025, 1] : 1
                        }}
                        transition={{
                          duration: 0.35,
                          scale: { duration: 0.6, repeat: 1, ease: 'easeInOut' }
                        }}
                      >
                        <AlertCard
                          alert={alt}
                          isSelected={idx === 0}
                        />
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* STEP 4: AUDIT LOG */}
              {step === 4 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="max-w-2xl mx-auto w-full bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-xs space-y-3"
                >
                  <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
                    <h4 className="font-heading font-bold font-bold text-base text-[#1F2937]">Immutable Audit Trail</h4>
                    <span className="text-[11px] text-[#6B7280]">Cryptographically logged events</span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#E5E7EB] text-[#6B7280]">
                          <th className="pb-2 font-medium">Timestamp</th>
                          <th className="pb-2 font-medium">Actor</th>
                          <th className="pb-2 font-medium">Event Description</th>
                          <th className="pb-2 font-medium text-right">Risk</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5E7EB]">
                        {auditRows.slice(0, visibleAuditRows).map((row, idx) => (
                          <motion.tr
                            key={idx}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.25 }}
                            className="text-[#1F2937]"
                          >
                            <td className="py-2.5 font-mono text-[11px] text-stone-500">{row.time}</td>
                            <td className="py-2.5 font-semibold text-[#1F2937]">{row.user}</td>
                            <td className="py-2.5 text-[#4B5563] truncate max-w-xs">{row.action}</td>
                            <td className="py-2.5 text-right font-mono font-bold text-[#C12E45]">
                              {row.score}
                            </td>
                          </motion.tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </motion.div>
              )}

              {/* STEP 5: CLOSING OVERLAY */}
              {step === 5 && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.4 }}
                  className="text-center max-w-lg mx-auto space-y-4 p-8"
                >
                  <div className="w-12 h-12 rounded-full bg-[#C12E45]/10 text-[#C12E45] mx-auto flex items-center justify-center mb-2">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <h3 className="font-heading font-bold text-2xl sm:text-3xl font-bold text-[#1F2937] leading-tight">
                    Every action. Every risk. Every reason behind it.
                  </h3>
                  <p className="text-sm text-[#4B5563]">
                    Proactive security engineered for academic institutions.
                  </p>
                </motion.div>
              )}

              {/* GHOST CURSOR (Subtle SVG Arrow) */}
              {step === 1 && (
                <div
                  ref={cursorRef}
                  className="pointer-events-none absolute z-30 top-0 left-0 text-[#C12E45]"
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="#C12E45"
                    stroke="#FFFFFF"
                    strokeWidth="1.5"
                    className="drop-shadow-md"
                  >
                    <path d="M3 3l7 18 3-7 7-3L3 3z" />
                  </svg>
                </div>
              )}
            </>
          )}

          {/* REPLAY BUTTON IN BOTTOM-RIGHT OF FRAME */}
          <button
            onClick={handleManualReplay}
            className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-20 px-3 py-1.5 rounded-lg bg-white/90 hover:bg-white text-[#1F2937] hover:text-[#C12E45] border border-[#E5E7EB] shadow-xs text-xs font-medium flex items-center gap-1.5 backdrop-blur-xs transition-colors"
            title="Restart playback"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Replay</span>
          </button>
        </div>
      </div>

      {/* FOOTNOTE TEXT */}
      <div className="text-center">
        <p className="text-xs text-[#9CA3AF]">
          Press Replay to watch again.
        </p>
      </div>
    </div>
  );
}
