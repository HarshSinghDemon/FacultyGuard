/**
 * LAYER 1 — PRESENTATION SKIPER67 INTERACTIVE VIDEO PLAYER COMPONENT
 * Orchestration:
 * - Motion (`useSpring` + cursor tracking): Play badge follows cursor smoothly over the thumbnail.
 * - Modal: Full-screen animated overlay with fade-in and scale expansion.
 * - Robust Playback: Multi-source fallback with simulated animated walk-through for sandbox reliability.
 * - Controls: Minimalist, unslop controls styled with warm off-white and crimson accents.
 * - Accessibility: Strict `prefers-reduced-motion` compliance.
 */

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence, useSpring } from 'motion/react';
import { Play, X, Volume2, VolumeX, RotateCcw, ShieldCheck, Activity, BrainCircuit } from 'lucide-react';

export function Skiper67VideoPlayer({
  videoSrc = "https://cdn.coverr.co/videos/coverr-typing-on-a-computer-keyboard-4156/1080p.mp4",
  fallbackVideoSrc = "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
  posterSrc = "https://images.unsplash.com/photo-1523240795612-9a054b0db644?q=80&w=1200&auto=format&fit=crop",
  title = "How Faculty Guard detects anomalous exam access",
  subtitle = "A 2-minute walkthrough of isolation forest scoring and SHAP explainability"
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(45); // default demo duration 45s
  const [videoError, setVideoError] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [isHoveringThumb, setIsHoveringThumb] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const thumbRef = useRef(null);
  const videoRef = useRef(null);
  const animationTimerRef = useRef(null);

  // Check reduced motion preference
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);
    const handler = (e) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  // Spring physics for smooth cursor follower
  const mouseX = useSpring(0, { stiffness: 350, damping: 28 });
  const mouseY = useSpring(0, { stiffness: 350, damping: 28 });

  const handleMouseMove = (e) => {
    if (prefersReducedMotion || !thumbRef.current) return;
    const rect = thumbRef.current.getBoundingClientRect();
    mouseX.set(e.clientX - rect.left);
    mouseY.set(e.clientY - rect.top);
  };

  const handleTimeUpdate = () => {
    if (videoRef.current && !videoError) {
      const current = videoRef.current.currentTime;
      const total = videoRef.current.duration || duration || 1;
      setProgress((current / total) * 100);
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current && videoRef.current.duration) {
      setDuration(videoRef.current.duration);
    }
  };

  // Simulated playback stepper for simulated demo or fallback
  useEffect(() => {
    if (isOpen && isPlaying && videoError) {
      animationTimerRef.current = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 100) {
            setIsPlaying(false);
            return 100;
          }
          const next = prev + 1.5;
          if (next > 66) setActiveStep(2);
          else if (next > 33) setActiveStep(1);
          else setActiveStep(0);
          return next;
        });
      }, 300);
    } else {
      if (animationTimerRef.current) clearInterval(animationTimerRef.current);
    }
    return () => {
      if (animationTimerRef.current) clearInterval(animationTimerRef.current);
    };
  }, [isOpen, isPlaying, videoError]);

  const togglePlay = () => {
    if (videoRef.current && !videoError) {
      if (videoRef.current.paused) {
        videoRef.current.play().then(() => setIsPlaying(true)).catch(() => {
          setVideoError(true);
          setIsPlaying(true);
        });
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    } else {
      if (progress >= 100) setProgress(0);
      setIsPlaying(!isPlaying);
    }
  };

  const handleSeek = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setProgress(pos * 100);
    if (videoRef.current && !videoError && duration) {
      videoRef.current.currentTime = pos * duration;
    }
  };

  const handleClose = () => {
    if (videoRef.current) {
      try {
        videoRef.current.pause();
      } catch {
        // ignore
      }
    }
    setIsPlaying(false);
    setIsOpen(false);
    setProgress(0);
  };

  // Close modal on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const formatTime = (seconds) => {
    if (isNaN(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const demoSteps = [
    {
      title: "Step 1: Baseline Verification",
      desc: "Isolation Forest checks typical faculty document access velocity.",
      badge: "Isolation Forest (0.12 anomaly)"
    },
    {
      title: "Step 2: Burst Detection",
      desc: "Burst model flags 41 exam papers opened within 6 minutes from untrusted subnet.",
      badge: "Burst Detector (0.88 spike)"
    },
    {
      title: "Step 3: SHAP Feature Attribution",
      desc: "Game-theoretic weights generated: +0.34 for velocity, +0.21 for cross-department access.",
      badge: "SHAP Explainability (91 Risk)"
    }
  ];

  return (
    <>
      {/* THUMBNAIL WITH CURSOR-FOLLOWING PLAY BADGE */}
      <div
        ref={thumbRef}
        onMouseMove={handleMouseMove}
        onMouseEnter={() => setIsHoveringThumb(true)}
        onMouseLeave={() => setIsHoveringThumb(false)}
        onClick={() => {
          setIsOpen(true);
          setIsPlaying(true);
        }}
        className="relative group w-full aspect-video sm:aspect-[21/9] rounded-2xl overflow-hidden cursor-pointer border border-[#E5E7EB] bg-stone-900 shadow-md transition-all duration-300 hover:shadow-xl select-none"
      >
        {/* Background Poster Image */}
        <img
          src={posterSrc}
          alt={title}
          className="w-full h-full object-cover opacity-80 group-hover:opacity-90 group-hover:scale-[1.015] transition-all duration-500 ease-out"
        />

        {/* Ambient Darkened Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/20" />

        {/* Dynamic Follower Play Button */}
        {!prefersReducedMotion && isHoveringThumb ? (
          <motion.div
            style={{
              x: mouseX,
              y: mouseY,
              translateX: '-50%',
              translateY: '-50%'
            }}
            className="pointer-events-none absolute z-20 flex items-center gap-2.5 px-4 py-2 rounded-full bg-[#C12E45] text-white shadow-2xl backdrop-blur-xs font-semibold text-xs tracking-tight border border-white/20"
          >
            <Play className="w-3.5 h-3.5 fill-white" />
            <span>Watch breakdown</span>
          </motion.div>
        ) : (
          /* Static Centered Play Badge for non-hover/reduced motion */
          <div className="absolute inset-0 flex items-center justify-center z-10">
            <div className="flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-[#C12E45] text-white shadow-xl group-hover:scale-105 transition-transform font-semibold text-xs tracking-tight border border-white/20">
              <Play className="w-4 h-4 fill-white" />
              <span>Watch breakdown</span>
            </div>
          </div>
        )}

        {/* Title & Metadata Card in Lower Left */}
        <div className="absolute bottom-4 left-4 sm:bottom-6 sm:left-6 right-6 z-10 pointer-events-none">
          <div className="inline-block px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-md text-white text-[11px] font-medium tracking-wide uppercase mb-1.5 border border-white/20">
            Detection Walkthrough
          </div>
          <h3 className="font-heading font-bold text-lg sm:text-xl md:text-2xl font-bold text-white leading-tight">
            {title}
          </h3>
          <p className="text-white/80 text-xs sm:text-sm mt-0.5 max-w-xl line-clamp-1">
            {subtitle}
          </p>
        </div>
      </div>

      {/* FULL-SCREEN ANIMATED MODAL VIDEO PLAYER */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
            onClick={handleClose}
          >
            <motion.div
              initial={prefersReducedMotion ? { scale: 1 } : { scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={prefersReducedMotion ? { scale: 1 } : { scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-5xl bg-[#1F2937] rounded-2xl overflow-hidden shadow-2xl border border-white/10 flex flex-col"
            >
              {/* MODAL HEADER */}
              <div className="flex items-center justify-between px-6 py-4 bg-[#111827]/90 border-b border-white/10 text-white">
                <div className="flex items-center gap-3">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#C12E45] animate-pulse" />
                  <h4 className="font-heading font-bold text-sm sm:text-base font-bold text-white truncate max-w-md">
                    {title}
                  </h4>
                </div>
                <button
                  onClick={handleClose}
                  className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors"
                  aria-label="Close modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* VIDEO CANVAS / SIMULATED AI DETECTION DEMO */}
              <div className="relative aspect-video bg-[#0B0F19] flex items-center justify-center overflow-hidden group/player">
                {!videoError ? (
                  <video
                    ref={videoRef}
                    className="w-full h-full object-contain cursor-pointer"
                    onClick={togglePlay}
                    onTimeUpdate={handleTimeUpdate}
                    onLoadedMetadata={handleLoadedMetadata}
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => setIsPlaying(false)}
                    onError={() => setVideoError(true)}
                    playsInline
                    autoPlay
                    muted={isMuted}
                  >
                    <source src={videoSrc} type="video/mp4" />
                    <source src={fallbackVideoSrc} type="video/mp4" />
                    Your browser does not support the video tag.
                  </video>
                ) : (
                  /* HIGH-FIDELITY SIMULATED VIDEO OVERLAY WHEN MEDIA IS BLOCKED */
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-[#111827] via-[#0F172A] to-[#1E1B4B] text-white select-none">
                    <div className="max-w-xl w-full text-center space-y-6">
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#C12E45]/20 border border-[#C12E45]/40 text-[#F43F5E] text-xs font-mono">
                        <Activity className="w-3.5 h-3.5 animate-pulse" />
                        {demoSteps[activeStep].badge}
                      </div>

                      <div className="space-y-2">
                        <h3 className="font-heading font-bold text-xl sm:text-2xl font-bold text-white">
                          {demoSteps[activeStep].title}
                        </h3>
                        <p className="text-stone-300 text-sm leading-relaxed max-w-md mx-auto">
                          {demoSteps[activeStep].desc}
                        </p>
                      </div>

                      {/* Interactive Visual Gauge Simulation */}
                      <div className="bg-white/5 border border-white/10 rounded-xl p-4 flex items-center justify-around text-xs">
                        <div className="space-y-1">
                          <div className="text-stone-400">Baseline Rate</div>
                          <div className="font-mono text-emerald-400 font-semibold">2 docs/day</div>
                        </div>
                        <div className="h-8 w-px bg-white/10" />
                        <div className="space-y-1">
                          <div className="text-stone-400">Burst Detected</div>
                          <div className="font-mono text-[#C12E45] font-semibold">41 docs / 6 min</div>
                        </div>
                        <div className="h-8 w-px bg-white/10" />
                        <div className="space-y-1">
                          <div className="text-stone-400">Calibrated Risk</div>
                          <div className="font-mono text-[#C12E45] font-bold text-sm">91 / 100</div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Big Play/Pause Toggle Indicator when Paused */}
                {!isPlaying && (
                  <button
                    onClick={togglePlay}
                    className="absolute z-20 w-16 h-16 rounded-full bg-[#C12E45]/90 text-white flex items-center justify-center hover:scale-110 transition-transform shadow-2xl backdrop-blur-xs"
                    aria-label="Play video"
                  >
                    <Play className="w-7 h-7 fill-white ml-1" />
                  </button>
                )}
              </div>

              {/* CUSTOM MINIMAL CONTROLS (EDITORIAL ACADEMIC STYLE) */}
              <div className="p-4 sm:px-6 bg-[#111827] text-white flex flex-col gap-2.5">
                {/* TIMELINE SEEK BAR */}
                <div
                  onClick={handleSeek}
                  className="relative w-full h-2 rounded-full bg-white/20 hover:h-2.5 cursor-pointer transition-all duration-150 group/bar"
                >
                  <div
                    style={{ width: `${progress}%` }}
                    className="h-full rounded-full bg-[#C12E45] relative"
                  >
                    <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white opacity-0 group-hover/bar:opacity-100 transition-opacity shadow-sm" />
                  </div>
                </div>

                {/* CONTROL BUTTONS ROW */}
                <div className="flex items-center justify-between text-xs text-stone-300">
                  <div className="flex items-center gap-4">
                    <button
                      onClick={togglePlay}
                      className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-[#C12E45] hover:text-white font-medium transition-colors flex items-center gap-1.5"
                    >
                      {isPlaying ? (
                        <>
                          <span className="inline-block w-2.5 h-2.5 bg-current rounded-xs" />
                          <span>Pause</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Play</span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => {
                        if (videoRef.current && !videoError) {
                          videoRef.current.currentTime = 0;
                        }
                        setProgress(0);
                        setActiveStep(0);
                      }}
                      className="p-1.5 rounded-lg hover:bg-white/10 transition-colors text-stone-400 hover:text-white"
                      title="Replay from start"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>

                    <span className="font-mono text-[11px] text-stone-400">
                      {formatTime((progress / 100) * (duration || 45))} / {formatTime(duration || 45)}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => {
                        if (videoRef.current) {
                          videoRef.current.muted = !isMuted;
                        }
                        setIsMuted(!isMuted);
                      }}
                      className="p-1.5 rounded-lg hover:bg-white/10 transition-colors text-stone-400 hover:text-white flex items-center gap-1.5"
                    >
                      {isMuted ? <VolumeX className="w-4 h-4 text-[#C12E45]" /> : <Volume2 className="w-4 h-4" />}
                      <span className="text-[11px]">{isMuted ? 'Unmute' : 'Mute'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

