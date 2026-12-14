/**
 * ACTIVITY DETAIL DRAWER — Theme C
 */

import React, { useState } from 'react';
import { X, CheckCircle2 } from 'lucide-react';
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
    }, 1000);
  };

  const score = event.riskScore ?? event.risk ?? 0;
  const isHighRisk = score >= 70;
  const isElevated = score >= 40 && score < 70;

  const plainVerdict = isHighRisk
    ? 'Needs attention: this activity looks very different from usual department habits and should be reviewed.'
    : isElevated
    ? 'Unusual pattern: slightly higher volume or an unfamiliar time or device.'
    : 'Normal activity: consistent with everyday academic access.';

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#353528]/35 backdrop-blur-xs"
          />

          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 32, stiffness: 320 }}
              className="w-screen max-w-md bg-[#FFFCF6] border-l border-[#E5DDD0] shadow-xl flex flex-col justify-between"
            >
              <div className="p-6 border-b border-[#E5DDD0] flex items-start justify-between bg-[#F9F6EF]">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <RiskPill level={event.riskLevel || (isHighRisk ? 'Needs attention' : isElevated ? 'Unusual' : 'Normal')} />
                    <span className="text-[11px] text-[#928A79] font-mono">
                      #{event.id || 'EVT'}
                    </span>
                  </div>
                  <h3 className="font-editorial text-2xl font-medium text-[#353528] pt-1">
                    Activity breakdown
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close details"
                  className="p-1.5 rounded-lg text-[#716F5C] hover:text-[#353528] hover:bg-[#E9EBDD] transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-5 overflow-y-auto flex-1">
                <div className="p-4 rounded-xl bg-[#F9F6EF] border border-[#E5DDD0] flex items-center gap-4">
                  <RiskScoreGauge score={score} size={60} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-[#353528] truncate">
                      {event.title || event.document || event.item || 'Document access'}
                    </div>
                    <div className="text-xs text-[#716F5C] mt-0.5">
                      {event.user || event.actor || 'Faculty member'} · {event.time || 'Recent'}
                    </div>
                  </div>
                </div>

                <div className="text-xs leading-relaxed text-[#716F5C] bg-[#F6EAD8]/60 p-3.5 rounded-xl border border-[#E8D2B5]">
                  <span className="font-semibold text-[#353528]">Summary: </span>
                  {event.summary || plainVerdict}
                </div>

                {Array.isArray(event.shapFeatures) && event.shapFeatures.length > 0 && (
                  <ShapChart features={event.shapFeatures} />
                )}
              </div>

              <div className="p-6 border-t border-[#E5DDD0] bg-[#F9F6EF]">
                {actionDone ? (
                  <div className="p-3 rounded-xl bg-[#E9EBDD] text-[#445B3C] border border-[#68744E]/25 text-xs font-semibold flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#68744E]" />
                    <span>Recorded in audit log</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => handleAction('dismiss')}
                      className="py-2.5 px-3 rounded-xl border border-[#E5DDD0] bg-[#FFFCF6] text-xs font-medium text-[#353528] hover:bg-[#E9EBDD] cursor-pointer transition-colors"
                    >
                      Looks fine
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAction('confirm')}
                      className="py-2.5 px-3 rounded-xl bg-[#E8D2B5] text-xs font-semibold text-[#353528] hover:bg-[#DEC29E] cursor-pointer transition-colors"
                    >
                      Flag review
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAction('lock')}
                      className="py-2.5 px-3 rounded-xl bg-[#C96A4B] text-xs font-semibold text-white hover:bg-[#B45A3D] cursor-pointer transition-colors"
                    >
                      Protect account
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
