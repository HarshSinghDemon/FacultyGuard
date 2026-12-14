/**
 * SUPABASE STATUS DIAGNOSTIC BANNER
 * Displays clear, honest status and manual recovery instructions when Supabase is not configured,
 * paused, or missing schema migrations. Never hides backend failures.
 */

import React, { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, Database } from 'lucide-react';

export function SupabaseStatusBanner({ status, onRetry }) {
  const [expanded, setExpanded] = useState(false);

  if (!status || (status.active && status.schemaReady && status.storageReady)) {
    return null;
  }

  const labelMap = {
    NOT_CONFIGURED: 'Database not configured',
    PAUSED: 'Supabase project is paused',
    SCHEMA_MISSING: 'Database tables need setup',
    AUTH_ERROR: 'Database credentials rejected',
    UNREACHABLE: 'Database unreachable',
  };

  const title = labelMap[status.status] || 'Storage & database unavailable';

  return (
    <div className="rounded-2xl border border-[#E8D2B5] bg-[#F6EAD8]/70 p-4 sm:p-5 text-[#353528] space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#FFFCF6] border border-[#E8D2B5] text-[#C96A4B] flex items-center justify-center flex-shrink-0 mt-0.5">
            {status.status === 'PAUSED' ? (
              <Database className="w-4 h-4" />
            ) : (
              <AlertTriangle className="w-4 h-4" />
            )}
          </div>
          <div className="space-y-0.5">
            <div className="text-sm font-semibold text-[#353528]">{title}</div>
            <p className="text-xs text-[#716F5C] leading-relaxed">{status.message}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          {Array.isArray(status.manualSteps) && status.manualSteps.length > 0 && (
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FFFCF6] border border-[#E5DDD0] text-xs font-medium text-[#353528] hover:bg-[#FFFFFF] cursor-pointer"
            >
              <span>{expanded ? 'Hide steps' : 'How to fix'}</span>
              {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          )}
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="px-3 py-1.5 rounded-lg bg-[#68744E] hover:bg-[#56603F] text-white text-xs font-medium cursor-pointer"
            >
              Retry check
            </button>
          )}
        </div>
      </div>

      {expanded && Array.isArray(status.manualSteps) && (
        <div className="pt-3 border-t border-[#E8D2B5] space-y-1.5">
          <div className="text-xs font-semibold text-[#353528]">Manual setup steps</div>
          <ol className="space-y-1 text-xs text-[#716F5C]">
            {status.manualSteps.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

export default SupabaseStatusBanner;
