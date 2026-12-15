/**
 * CONSENT-GATED PUBLIC ANALYTICS ADAPTER (PHASES 14 & 19)
 * - Strictly respects `fg_cookie_consent.analytics === true`.
 * - Provider-neutral: activates only if VITE_ANALYTICS_PROVIDER & VITE_ANALYTICS_URL are set.
 * - Never sends passwords, tokens, private file names, user emails, or audit data.
 */

const CONSENT_KEY = 'fg_cookie_consent';

const ALLOWED_PUBLIC_EVENTS = new Set([
  'public_landing_viewed',
  'sign_in_started',
  'faculty_sign_in_selected',
  'admin_sign_in_selected',
  'public_contact_selected',
  'privacy_policy_viewed',
  'terms_viewed',
]);

export function readCookieConsent() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveCookieConsent({ analytics = false }) {
  const payload = {
    essential: true,
    analytics: Boolean(analytics),
    updatedAt: new Date().toISOString(),
  };
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(CONSENT_KEY, JSON.stringify(payload));
    } catch {}
  }
  return payload;
}

export function trackPublicEvent(eventName, meta = {}) {
  if (!ALLOWED_PUBLIC_EVENTS.has(eventName)) return;
  const consent = readCookieConsent();
  if (!consent?.analytics) return;

  const provider = (import.meta.env.VITE_ANALYTICS_PROVIDER || 'none').toLowerCase();
  const endpoint = import.meta.env.VITE_ANALYTICS_URL || '';
  if (provider === 'none' || !endpoint) return;

  // Strip any accidental sensitive properties defensively
  const safeProps = {
    route: typeof window !== 'undefined' ? window.location.pathname : '/',
    theme: meta.theme || 'light',
  };

  try {
    if (provider === 'plausible' && typeof window.plausible === 'function') {
      window.plausible(eventName, { props: safeProps });
      return;
    }
    if (navigator.sendBeacon) {
      navigator.sendBeacon(
        endpoint,
        JSON.stringify({ event: eventName, props: safeProps, ts: Date.now() })
      );
    }
  } catch {
    // Ignore analytics transport failures cleanly
  }
}
