/**
 * DOCUMENT UPLOAD — REAL-PROGRESS SEGMENTED UPLINK METER
 * Independent light-theme React/CSS alternative to ThreeUI's UplinkLoader.
 * Note: ThreeUI UplinkLoader accepts no `progress` prop and runs a dark neon (#030806) simulated loop,
 * so Faculty Guard uses this real-byte progress meter connected directly to Axios upload progress events
 * targeting Supabase private storage. Zero fake progress.
 */

import React from 'react';
import { Lock } from 'lucide-react';

interface FacultyUploadUplinkProps {
  progress: number;
  fileName?: string;
}

const TICK_COUNT = 24;

export function FacultyUploadUplink({ progress, fileName }: FacultyUploadUplinkProps) {
  const safePct = Math.max(0, Math.min(100, Math.round(progress || 0)));
  const activeTicks = Math.round((safePct / 100) * TICK_COUNT);

  const phaseLabel =
    safePct >= 100
      ? 'Saving file metadata & private permissions...'
      : safePct > 0
      ? 'Transferring file to private Supabase vault...'
      : 'Preparing secure upload...';

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-xl border border-[#E5DDD0] bg-[#F6F1E8] p-4 space-y-3"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-6 h-6 rounded-md bg-[#E9EBDD] text-[#68744E] flex items-center justify-center flex-shrink-0">
            <Lock className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-[#353528] truncate">
              {phaseLabel}
            </div>
            {fileName && (
              <div className="text-[11px] text-[#716F5C] truncate">{fileName}</div>
            )}
          </div>
        </div>

        <span className="font-mono text-sm font-semibold text-[#353528] tabular-nums flex-shrink-0">
          {safePct}%
        </span>
      </div>

      <div
        className="grid gap-1 items-center"
        style={{ gridTemplateColumns: `repeat(${TICK_COUNT}, minmax(0, 1fr))` }}
        aria-hidden="true"
      >
        {Array.from({ length: TICK_COUNT }).map((_, i) => {
          const isLit = i < activeTicks;
          const isMajor = (i + 1) % 6 === 0;
          return (
            <span
              key={i}
              className={`rounded-xs transition-colors duration-150 motion-reduce:transition-none ${
                isMajor ? 'h-3.5' : 'h-2.5'
              } ${isLit ? 'bg-[#68744E]' : 'bg-[#E5DDD0]'}`}
            />
          );
        })}
      </div>
    </div>
  );
}

export default FacultyUploadUplink;
