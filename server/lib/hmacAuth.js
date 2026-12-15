/**
 * LAYER 2 — HMAC-SHA256 INTERNAL WORKER AUTHENTICATION & REPLAY PROTECTION
 * Authenticates requests between Google Apps Script and the Vercel backend
 * using WEEKLY_REPORT_HMAC_SECRET without exposing Supabase keys or secrets.
 */

import crypto from 'crypto';
import { supabaseClient } from './supabase.js';

const MAX_CLOCK_SKEW_SECONDS = 300; // 5 minutes
const NONCE_TTL_MS = 10 * 60 * 1000; // 10 minutes

const inMemoryNonceCache = new Map();

setInterval(() => {
  const now = Date.now();
  for (const [key, expiresAt] of inMemoryNonceCache.entries()) {
    if (now > expiresAt) {
      inMemoryNonceCache.delete(key);
    }
  }
}, 60 * 1000).unref();

export const ALLOWED_WEEKLY_OPERATIONS = new Set([
  'prepare_run',
  'claim_batch',
  'record_result',
  'get_status',
  'test_report',
]);

export function getWeeklyReportHmacSecret() {
  return (process.env.WEEKLY_REPORT_HMAC_SECRET || '').trim();
}

export function buildCanonicalSigningPayload({
  timestamp,
  requestId,
  operation,
  method,
  rawBody = '',
}) {
  return `${timestamp}.${requestId}.${operation}.${String(method || 'POST').toUpperCase()}.${rawBody}`;
}

export function signWeeklyReportRequest({
  secret,
  timestamp,
  requestId,
  operation,
  method = 'POST',
  rawBody = '',
}) {
  const payload = buildCanonicalSigningPayload({
    timestamp,
    requestId,
    operation,
    method,
    rawBody,
  });
  return crypto.createHmac('sha256', secret).update(payload, 'utf8').digest('hex');
}

function timingSafeCompareHexOrBase64(providedSig, expectedHex) {
  const cleanProvided = String(providedSig || '').trim().toLowerCase();
  const cleanExpected = String(expectedHex || '').trim().toLowerCase();
  if (!cleanProvided || cleanProvided.length !== cleanExpected.length) {
    return false;
  }
  const a = Buffer.from(cleanProvided, 'utf8');
  const b = Buffer.from(cleanExpected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

async function consumeRequestNonce(requestId, operation) {
  const now = Date.now();
  const cachedExpiry = inMemoryNonceCache.get(requestId);
  if (cachedExpiry && cachedExpiry > now) {
    return { ok: false, reason: 'REPLAY_DETECTED' };
  }

  const expiresAtIso = new Date(now + NONCE_TTL_MS).toISOString();
  inMemoryNonceCache.set(requestId, now + NONCE_TTL_MS);

  if (supabaseClient) {
    try {
      // Prune stale nonces opportunistically
      await supabaseClient
        .from('weekly_report_request_nonces')
        .delete()
        .lt('expires_at', new Date(now).toISOString());

      const { error } = await supabaseClient
        .from('weekly_report_request_nonces')
        .insert({
          request_id: requestId,
          operation,
          expires_at: expiresAtIso,
        });

      if (error) {
        const msg = (error.message || '').toLowerCase();
        // If duplicate primary key -> replay detected! Ignore missing table pre-migration cleanly.
        if (error.code === '23505' || msg.includes('duplicate key')) {
          return { ok: false, reason: 'REPLAY_DETECTED' };
        }
      }
    } catch {
      // In-memory replay guard already recorded requestId above
    }
  }

  return { ok: true };
}

/**
 * Express middleware verifying Google Apps Script -> Vercel HMAC requests.
 * @param {string} expectedOperation - Allowed operation name for this route
 */
export function requireWeeklyHmacAuth(expectedOperation) {
  return async (req, res, next) => {
    const secret = getWeeklyReportHmacSecret();
    if (!secret || secret.length < 16) {
      return res.status(503).json({
        success: false,
        code: 'HMAC_NOT_CONFIGURED',
        message: 'WEEKLY_REPORT_HMAC_SECRET is not configured on the server.',
      });
    }

    const timestampRaw = req.get('x-fg-timestamp');
    const requestId = (req.get('x-fg-request-id') || '').trim();
    const operation = (req.get('x-fg-operation') || '').trim();
    const signature = (req.get('x-fg-signature') || '').trim();

    if (!timestampRaw || !requestId || !operation || !signature) {
      return res.status(401).json({
        success: false,
        code: 'MISSING_HMAC_HEADERS',
        message: 'Missing required HMAC authentication headers.',
      });
    }

    if (!ALLOWED_WEEKLY_OPERATIONS.has(operation) || operation !== expectedOperation) {
      return res.status(403).json({
        success: false,
        code: 'INVALID_OPERATION',
        message: 'Requested internal operation is not authorized for this endpoint.',
      });
    }

    if (requestId.length < 12 || requestId.length > 128) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_REQUEST_ID',
        message: 'Invalid x-fg-request-id length.',
      });
    }

    const parsedTs = Number(timestampRaw);
    if (!Number.isFinite(parsedTs)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_TIMESTAMP',
        message: 'Invalid x-fg-timestamp value.',
      });
    }

    const tsSeconds = parsedTs > 1e12 ? Math.floor(parsedTs / 1000) : Math.floor(parsedTs);
    const nowSeconds = Math.floor(Date.now() / 1000);
    if (Math.abs(nowSeconds - tsSeconds) > MAX_CLOCK_SKEW_SECONDS) {
      return res.status(401).json({
        success: false,
        code: 'EXPIRED_TIMESTAMP',
        message: 'Request timestamp expired or exceeds allowed clock skew.',
      });
    }

    const rawBody =
      typeof req.rawBody === 'string'
        ? req.rawBody
        : req.method === 'GET' || !req.body || Object.keys(req.body).length === 0
        ? ''
        : JSON.stringify(req.body);

    const expectedSig = signWeeklyReportRequest({
      secret,
      timestamp: String(timestampRaw).trim(),
      requestId,
      operation,
      method: req.method,
      rawBody,
    });

    if (!timingSafeCompareHexOrBase64(signature, expectedSig)) {
      return res.status(401).json({
        success: false,
        code: 'INVALID_SIGNATURE',
        message: 'Invalid HMAC-SHA256 request signature.',
      });
    }

    const replayCheck = await consumeRequestNonce(requestId, operation);
    if (!replayCheck.ok) {
      return res.status(409).json({
        success: false,
        code: 'REPLAY_DETECTED',
        message: 'Duplicate request ID rejected.',
      });
    }

    req.hmacContext = {
      requestId,
      operation,
      timestamp: tsSeconds,
    };
    return next();
  };
}
