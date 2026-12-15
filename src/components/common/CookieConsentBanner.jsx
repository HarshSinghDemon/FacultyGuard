/**
 * ACCESSIBLE COOKIE CONSENT BANNER & PREFERENCES MODAL (PHASE 14)
 * Separates mandatory essential session storage/cookies from optional analytics.
 */

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import { readCookieConsent, saveCookieConsent } from '../../shared/analytics/tracker.js';
import { Button } from './Button.jsx';

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(false);

  useEffect(() => {
    const existing = readCookieConsent();
    if (!existing) {
      setVisible(true);
    } else {
      setAnalyticsEnabled(Boolean(existing.analytics));
    }

    const openHandler = () => {
      const latest = readCookieConsent();
      setAnalyticsEnabled(Boolean(latest?.analytics));
      setManageOpen(true);
    };
    window.addEventListener('fg:open-cookie-settings', openHandler);
    return () => window.removeEventListener('fg:open-cookie-settings', openHandler);
  }, []);

  const acceptAll = () => {
    saveCookieConsent({ analytics: true });
    setAnalyticsEnabled(true);
    setVisible(false);
    setManageOpen(false);
  };

  const rejectOptional = () => {
    saveCookieConsent({ analytics: false });
    setAnalyticsEnabled(false);
    setVisible(false);
    setManageOpen(false);
  };

  const savePreferences = () => {
    saveCookieConsent({ analytics: analyticsEnabled });
    setVisible(false);
    setManageOpen(false);
  };

  if (!visible && !manageOpen) return null;

  return (
    <>
      {visible && !manageOpen && (
        <aside
          role="dialog"
          aria-label="Cookie preferences"
          className="fixed bottom-4 left-4 right-4 z-50 max-w-4xl mx-auto rounded-2xl border border-[var(--ws-border-strong)] bg-[var(--ws-surface)] p-4 sm:p-5 shadow-xl print:hidden"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1 max-w-2xl">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ws-text)]">
                <ShieldCheck className="w-4 h-4 text-[var(--ws-accent)]" />
                <span>Essential security storage &amp; optional analytics</span>
              </div>
              <p className="text-xs text-[var(--ws-text-secondary)] leading-relaxed">
                Faculty Guard uses essential browser storage strictly for authentication sessions, theme settings, and security checks. Optional public usage analytics load only if you consent.{' '}
                <Link to="/privacy-policy" className="underline text-[var(--ws-accent)]">
                  Privacy Policy
                </Link>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
              <Button type="button" variant="secondary" size="small" onClick={() => setManageOpen(true)}>
                <SlidersHorizontal className="w-3.5 h-3.5 mr-1.5" />
                Manage
              </Button>
              <Button type="button" variant="secondary" size="small" onClick={rejectOptional}>
                Reject optional
              </Button>
              <Button type="button" variant="primary" size="small" onClick={acceptAll}>
                Accept all
              </Button>
            </div>
          </div>
        </aside>
      )}

      {manageOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141812]/50 backdrop-blur-xs print:hidden"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cookie-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)] p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 id="cookie-modal-title" className="font-editorial text-xl font-medium text-[var(--ws-text)]">
                Cookie &amp; telemetry preferences
              </h2>
              <button
                type="button"
                aria-label="Close cookie preferences"
                onClick={() => setManageOpen(false)}
                className="p-1 text-[var(--ws-text-muted)] hover:text-[var(--ws-text)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] flex items-start justify-between gap-3">
                <div>
                  <div className="font-semibold text-[var(--ws-text)]">Essential authentication &amp; security</div>
                  <p className="text-[var(--ws-text-secondary)] mt-0.5">
                    Required for sign-in tokens, theme preferences, and role enforcement. Always active.
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-[var(--status-safe-bg)] text-[var(--status-safe-text)] border border-[var(--status-safe-border)] text-[10px] font-semibold">
                  Required
                </span>
              </div>

              <label className="p-3.5 rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] flex items-start justify-between gap-3 cursor-pointer">
                <div>
                  <div className="font-semibold text-[var(--ws-text)]">Optional public website analytics</div>
                  <p className="text-[var(--ws-text-secondary)] mt-0.5">
                    Privacy-respecting page counts on public screens. Never inspects private documents or faculty identities.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={analyticsEnabled}
                  onChange={(e) => setAnalyticsEnabled(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded accent-[var(--ws-accent)]"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--ws-border)]">
              <Button type="button" variant="secondary" size="small" onClick={rejectOptional}>
                Reject optional
              </Button>
              <Button type="button" variant="primary" size="small" onClick={savePreferences}>
                Save choices
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default CookieConsentBanner;
