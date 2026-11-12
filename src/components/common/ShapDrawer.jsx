/**
 * LAYER 1 — PRESENTATION SLIDE-IN SHAP EXPLANATION DRAWER
 * Palette: Deep Wine (#590907), Warm Sand (#C7A86B), Muted Sage (#7AA88E), Warm Ivory (#F0ECE5)
 */

import React, { useState } from 'react';
import {
  X,
  ShieldAlert,
  CheckCircle2,
  Lock,
  ArrowRight,
  AlertTriangle,
  HelpCircle,
  Sparkles,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ShapChart } from './ShapChart.jsx';
import { RiskScoreGauge } from './RiskScoreGauge.jsx';
import { RiskPill } from './RiskBadge.jsx';

export function ShapDrawer({ isOpen, onClose, event, onTakeAction }) {
  const [actionDone, setActionDone] = useState(null);

  if (!event) return null;

  const handleAction = (actionType) => {
    setActionDone(actionType);
    if (onTakeAction) {
      onTakeAction(event, actionType);
    }
    setTimeout(() => {
      setActionDone(null);
      onClose();
    }, 1200);
  };

  const score = event.riskScore || event.risk || 85;
  const isHighRisk = score >= 70;
  const isElevated = score >= 40 && score < 70;

  const humanScoreInterpretation = isHighRisk
    ? "High Risk: This activity is highly unusual and may indicate assessment leak or credential compromise."
    : isElevated
    ? "Elevated: Atypical activity deviating from standard department hours or typical transfer volume."
    : "Normal: Regular academic workflow within standard baseline parameters.";

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#111318]/50 backdrop-blur-xs transition-opacity"
          />

          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="w-screen max-w-md bg-[#FFFCF7] dark:bg-[#1B2026] border-l border-[#DED8CF] dark:border-[#30383A] shadow-2xl flex flex-col justify-between"
            >
              {/* Header */}
              <div className="p-6 border-b border-[#DED8CF] dark:border-[#30383A] flex items-start justify-between bg-[#F0ECE5] dark:bg-[#423933]">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <RiskPill level={event.riskLevel || (isHighRisk ? 'High risk' : isElevated ? 'Elevated' : 'Normal')} />
                    <span className="text-[11px] text-[#555D59] dark:text-[#C5B8AA] font-mono">
                      Event #{event.id || 'EV-4402'}
                    </span>
                  </div>
                  <h3 className="font-heading font-bold text-xl font-bold text-[#111318] dark:text-[#F5EDE3] pt-1">
                    Risk Breakdown
                  </h3>
                </div>
                <button
                  onClick={onClose}
                  className="p-1.5 rounded-lg text-[#555D59] hover:text-[#111318] dark:hover:text-[#F5EDE3] hover:bg-[#C7A86B]/30 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Scrollable Content */}
              <div className="p-6 space-y-6 overflow-y-auto flex-1">
                {/* Score & Event Summary Card */}
                <div className="p-4 rounded-xl bg-[#F0ECE5] dark:bg-[#423933] border border-[#DED8CF] dark:border-[#30383A] flex items-center gap-4">
                  <RiskScoreGauge score={score} size={64} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-[#111318] dark:text-[#F5EDE3] truncate">
                      {event.title || event.document || event.item || 'Examination file access'}
                    </div>
                    <div className="text-xs text-[#555D59] dark:text-[#C5B8AA] mt-0.5">
                      {event.user || event.actor || 'Campus User'} · {event.time || 'Today'}
                    </div>
                  </div>
                </div>

                {/* Score Interpretation */}
                <div className="text-xs leading-relaxed text-[#555D59] dark:text-[#C5B8AA] bg-[#C7A86B]/20 dark:bg-[#C7A86B]/10 p-3.5 rounded-xl border border-[#C7A86B]/60">
                  <span className="font-semibold text-[#111318] dark:text-[#F5EDE3]">Verdict: </span>
                  {humanScoreInterpretation}
                </div>

                {/* SHAP Visual Feature Breakdown */}
                <ShapChart
                  features={event.shapFeatures || [
                    { label: 'Unusual access frequency', weight: 0.38, direction: 'positive' },
                    { label: 'Cross-department permission request', weight: 0.22, direction: 'positive' },
                    { label: 'Verified faculty workstation', weight: -0.15, direction: 'negative' },
                  ]}
                />
              </div>

              {/* Footer Actions */}
              <div className="p-6 border-t border-[#DED8CF] dark:border-[#30383A] bg-[#F0ECE5] dark:bg-[#423933] space-y-2">
                {actionDone ? (
                  <div className="p-3 rounded-xl bg-[#F0F4EF] text-[#334632] border border-[#CCD7CA] text-xs font-semibold flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#5D735C]" />
                    <span>Action Recorded in Institutional Audit Log</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => handleAction('dismiss')}
                      className="py-2.5 px-3 rounded-xl border border-[#DED8CF] dark:border-[#30383A] bg-[#FFFCF7] dark:bg-[#1B2026] text-xs font-semibold text-[#111318] dark:text-[#F5EDE3] hover:bg-[#C7A86B]/30 cursor-pointer transition-colors"
                    >
                      Dismiss
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAction('confirm')}
                      className="py-2.5 px-3 rounded-xl bg-[#C7A86B] text-xs font-semibold text-[#111318] hover:bg-[#DEC4A3] cursor-pointer transition-colors"
                    >
                      Escalate
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAction('lock')}
                      className="py-2.5 px-3 rounded-xl bg-[#590907] text-xs font-semibold text-[#FFFCF7] hover:bg-[#430605] dark:bg-[#7E1815] cursor-pointer transition-colors"
                    >
                      Lock Vault
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}

export default ShapDrawer;
