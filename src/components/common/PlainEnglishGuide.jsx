/**
 * LAYER 1 — PRESENTATION PLAIN ENGLISH GUIDE MODAL
 * Palette: Deep Wine (#590907), Warm Sand (#C7A86B), Muted Sage (#7AA88E), Warm Ivory (#F0ECE5)
 */

import React from 'react';
import {
  X,
  HelpCircle,
  ShieldCheck,
  AlertTriangle,
  ShieldAlert,
  CheckCircle2,
  Lock,
  ArrowRight,
  BookOpen,
  Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export function PlainEnglishGuideModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-[#111318]/50 backdrop-blur-xs transition-opacity"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 8 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="relative bg-[#FFFCF7] dark:bg-[#1B2026] rounded-2xl shadow-2xl max-w-2xl w-full border border-[#DED8CF] dark:border-[#30383A] overflow-hidden z-10"
        >
          {/* Header */}
          <div className="bg-[#F7EAEA] dark:bg-[#341211] border-b border-[#EAC4C3] dark:border-[#5C2220] p-6 flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#590907] dark:bg-[#7E1815] text-[#FFFCF7] flex items-center justify-center flex-shrink-0 shadow-xs">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#590907] dark:text-[#C7A86B]">
                  Academic Security Guide
                </span>
                <h3 className="font-heading font-bold text-2xl font-bold text-[#111318] dark:text-[#F5EDE3] leading-tight">
                  How Faculty Guard Protects Academic Integrity
                </h3>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-[#555D59] hover:text-[#111318] dark:hover:text-[#F5EDE3] hover:bg-[#C7A86B]/30 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Guide Content */}
          <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
            {/* Section 1: The Score */}
            <div className="space-y-3">
              <h4 className="font-heading font-bold text-lg font-bold text-[#111318] dark:text-[#F5EDE3] flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#C7A86B] text-[#111318] text-xs font-bold flex items-center justify-center">
                  1
                </span>
                Understanding Risk Scores (0 to 100)
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div className="p-3.5 rounded-xl bg-[#F0F4EF] dark:bg-[#20271F] border border-[#CCD7CA] dark:border-[#384337] space-y-1">
                  <div className="text-xs font-bold text-[#334632] dark:text-[#A7BAA6] flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#5D735C]" />
                    <span>0 to 39: Normal</span>
                  </div>
                  <p className="text-[11px] text-[#59524B] dark:text-[#8E9184]">
                    Ordinary campus day: teaching, grading, research access during normal hours.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-[#FAF4EB] dark:bg-[#2C2114] border border-[#EEDCC4] dark:border-[#4E3924] space-y-1">
                  <div className="text-xs font-bold text-[#7A4B1A] dark:text-[#C7A86B] flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-[#B47D42]" />
                    <span>40 to 69: Elevated</span>
                  </div>
                  <p className="text-[11px] text-[#555D59] dark:text-[#C5B8AA]">
                    Atypical event: new workstation, off-hours access, or larger file download.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-[#F9EAEA] dark:bg-[#341211] border border-[#EAC4C3] dark:border-[#5C2220] space-y-1">
                  <div className="text-xs font-bold text-[#590907] dark:text-[#F39896] flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 text-[#590907]" />
                    <span>70 to 100: High Risk</span>
                  </div>
                  <p className="text-[11px] text-[#555D59] dark:text-[#C5B8AA]">
                    Critical anomaly: rapid multi-file exam access, email sender impersonation.
                  </p>
                </div>
              </div>
            </div>

            {/* Section 2: Three Actions */}
            <div className="space-y-3 pt-2 border-t border-[#DED8CF] dark:border-[#30383A]">
              <h4 className="font-heading font-bold text-lg font-bold text-[#111318] dark:text-[#F5EDE3] flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#C7A86B] text-[#111318] text-xs font-bold flex items-center justify-center">
                  2
                </span>
                The Three Enforcement Decisions
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div className="p-3.5 rounded-xl bg-[#F0ECE5] dark:bg-[#423933] border border-[#DED8CF] dark:border-[#30383A] space-y-1">
                  <span className="text-xs font-bold text-[#111318] dark:text-[#F5EDE3] block">
                    Dismiss
                  </span>
                  <p className="text-[11px] text-[#555D59] dark:text-[#C5B8AA]">
                    False alarm: professor confirms legitimate research activity.
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#FAF4EB] dark:bg-[#2C2114] border border-[#EEDCC4] dark:border-[#4E3924] space-y-1">
                  <span className="text-xs font-bold text-[#7A4B1A] dark:text-[#C7A86B] block">
                    Escalate
                  </span>
                  <p className="text-[11px] text-[#555D59] dark:text-[#C5B8AA]">
                    Verified suspicious: alerts IT Security and Registrar for review.
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F9EAEA] dark:bg-[#341211] border border-[#EAC4C3] dark:border-[#5C2220] space-y-1">
                  <span className="text-xs font-bold text-[#590907] dark:text-[#F39896] block">
                    Lock Account
                  </span>
                  <p className="text-[11px] text-[#555D59] dark:text-[#C5B8AA]">
                    Immediate freeze preventing assessment or research compromise.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="p-4 bg-[#F0ECE5] dark:bg-[#423933] border-t border-[#DED8CF] dark:border-[#30383A] flex items-center justify-between">
            <span className="text-xs text-[#555D59] dark:text-[#C5B8AA]">
              Cryptographic integrity logged in permanent institutional audit trail.
            </span>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-xl bg-[#590907] dark:bg-[#7E1815] text-[#FFFCF7] text-xs font-semibold hover:bg-[#430605] transition-colors cursor-pointer"
            >
              Got it, thanks
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

export function PlainEnglishButton({ onClick, className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFFCF7] dark:bg-[#1B2026] border border-[#DED8CF] dark:border-[#30383A] hover:border-[#590907] dark:hover:border-[#C7A86B] text-[#111318] dark:text-[#F5EDE3] hover:text-[#590907] dark:hover:text-[#C7A86B] text-xs font-medium transition-all shadow-2xs cursor-pointer ${className}`}
      title="View academic integrity guide"
    >
      <HelpCircle className="w-3.5 h-3.5 text-[#590907] dark:text-[#C7A86B]" />
      <span>Security Guide</span>
    </button>
  );
}

export default PlainEnglishGuideModal;
