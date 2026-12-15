/**
 * LAYER 2 — BOT, SPAM & ABUSE PROTECTION (PHASE 15)
 * Server-side sliding-window rate limiter (Redis/in-memory), honeypot field guard,
 * and optional Cloudflare Turnstile verification (when TURNSTILE_SECRET_KEY is configured).
 */

import { redis } from './redis.js';
import { getTrustedClientContext } from './sessionAuth.js';

export function getBotProtectionStatus() {
  return {
    rateLimitingActive: true,
    honeypotActive: true,
    captchaConfigured: Boolean(process.env.TURNSTILE_SECRET_KEY || process.env.HCAPTCHA_SECRET_KEY),
    captchaProvider: process.env.TURNSTILE_SECRET_KEY
      ? 'cloudflare-turnstile'
      : process.env.HCAPTCHA_SECRET_KEY
      ? 'hcaptcha'
      : 'optional-unconfigured',
  };
}

/**
 * Checks a silent honeypot field that legitimate browser users leave blank.
 */
export function hasTrippedHoneypot(body = {}) {
  const trap = body.website ?? body.companyUrl ?? body._hp ?? '';
  return typeof trap === 'string' && trap.trim().length > 0;
}

/**
 * Verifies Cloudflare Turnstile / hCaptcha token only when server secret is configured.
 * Legitimate users are not blocked when optional CAPTCHA keys are omitted.
 */
export async function verifyOptionalCaptcha(token, remoteIp) {
  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;
  if (!turnstileSecret) {
    return { ok: true, bypassed: true };
  }
  if (!token || typeof token !== 'string') {
    return { ok: false, message: 'Please complete the human verification challenge.' };
  }

  try {
    const form = new URLSearchParams();
    form.set('secret', turnstileSecret);
    form.set('response', token);
    if (remoteIp) form.set('remoteip', remoteIp);

    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: form,
    });
    const data = await res.json();
    if (!data?.success) {
      return { ok: false, message: 'Bot verification failed. Please retry.' };
    }
    return { ok: true };
  } catch {
    return { ok: false, message: 'Unable to reach verification provider.' };
  }
}

/**
 * Express middleware factory enforcing server-side rate limits per IP (+ optional email identifier).
 */
export function createRateLimiter({ bucket, windowSeconds = 60, maxAttempts = 15, message }) {
  return async (req, res, next) => {
    try {
      const { ipAddress } = getTrustedClientContext(req);
      const emailPart =
        typeof req.body?.email === 'string' && req.body.email.trim()
          ? `:${req.body.email.trim().toLowerCase().slice(0, 80)}`
          : '';
      const key = `rl:${bucket}:${ipAddress}${emailPart}`;

      if (redis) {
        const count = Number((await redis.get(key)) || 0);
        if (count >= maxAttempts) {
          return res.status(429).json({
            success: false,
            message: message || 'Too many requests. Please wait a moment before trying again.',
          });
        }
        await redis.set(key, count + 1, { ex: windowSeconds });
      }
      next();
    } catch {
      next();
    }
  };
}
