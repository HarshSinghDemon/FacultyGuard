/**
 * SHARED READABLE IP ADDRESS & OPTIONAL GEOLOCATION DISPLAY WITH COPY ACTION
 * Formats missing/loopback local IPs honestly ("IP unavailable in local development."),
 * provides one-click copy for valid IPs, and displays approximate Vercel geo separately.
 */

import React, { useState } from 'react';
import { Copy, Check, Globe } from 'lucide-react';

export function IpAddressBadge({ ip, geoLocation = null, compact = false }) {
  const [copied, setCopied] = useState(false);
  const text = ip || 'IP unavailable in local development.';
  const isUnavailable =
    !ip ||
    ip === '—' ||
    ip === '127.0.0.1' ||
    ip === '::1' ||
    text.toLowerCase().includes('unavailable') ||
    text.toLowerCase().includes('protected');

  const displayValue = isUnavailable
    ? text.toLowerCase().includes('protected')
      ? text
      : 'IP unavailable in local development.'
    : text;

  const handleCopy = async (e) => {
    e.stopPropagation();
    if (isUnavailable) return;
    try {
      await navigator.clipboard.writeText(displayValue);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {}
  };

  return (
    <div className={compact ? 'inline-flex flex-wrap items-center gap-1.5' : 'space-y-0.5'}>
      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--ws-text)]">
        <span className={isUnavailable ? 'text-[var(--ws-text-muted)] italic font-sans' : ''}>
          {displayValue}
        </span>
        {!isUnavailable && (
          <button
            type="button"
            onClick={handleCopy}
            title="Copy IP address"
            aria-label={`Copy IP address ${displayValue}`}
            className="p-0.5 rounded hover:bg-[var(--ws-surface-subtle)] text-[var(--ws-text-muted)] hover:text-[var(--ws-text)] cursor-pointer"
          >
            {copied ? <Check className="w-3 h-3 text-[var(--status-safe-text)]" /> : <Copy className="w-3 h-3" />}
          </button>
        )}
      </span>
      {geoLocation && !isUnavailable && (
        <div
          className="inline-flex items-center gap-1 text-[10px] text-[var(--ws-text-muted)]"
          title="Approximate network region only (not proof of physical identity)"
        >
          <Globe className="w-3 h-3 flex-shrink-0" />
          <span>{geoLocation}</span>
        </div>
      )}
    </div>
  );
}
