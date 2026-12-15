/**
 * LAYER 2 — CRYPTOGRAPHIC SESSION TOKENS & STRICT ROLE / SCOPE AUTHORIZATION
 * Replaces unsigned fg_jwt_ strings and unverified x-user-email headers.
 * Stateless HMAC-SHA256 tokens verify across serverless cold starts (Vercel) and reloads.
 */

import crypto from 'crypto';
import { verifyFirebaseIdToken } from './firebaseAdmin.js';

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const EPHEMERAL_DEV_SECRET = crypto.randomBytes(32).toString('hex');
const memoryRevokedBeforeMs = new Map();

export function recordUserSessionInvalidation(user, invalidatedAtMs = Date.now()) {
  if (!user) return;
  if (user.id) memoryRevokedBeforeMs.set(String(user.id), invalidatedAtMs);
  if (user.email) memoryRevokedBeforeMs.set(user.email.toLowerCase().trim(), invalidatedAtMs);
}

function getEffectiveInvalidatedAtMs(profile) {
  const dbMs = profile?.tokenInvalidatedAt ? new Date(profile.tokenInvalidatedAt).getTime() : 0;
  const idMs = profile?.id ? memoryRevokedBeforeMs.get(String(profile.id)) || 0 : 0;
  const emailMs = profile?.email ? memoryRevokedBeforeMs.get(profile.email.toLowerCase().trim()) || 0 : 0;
  return Math.max(dbMs, idMs, emailMs);
}

function getSessionSecret() {
  const configured =
    process.env.SESSION_SECRET ||
    process.env.FILE_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.FIREBASE_PRIVATE_KEY;

  if (configured && configured.length >= 16) {
    return crypto.createHash('sha256').update(`fg-session:${configured}`).digest();
  }
  return crypto.createHash('sha256').update(EPHEMERAL_DEV_SECRET).digest();
}

function toBase64Url(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function fromBase64Url(str) {
  const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4));
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/') + pad;
  return Buffer.from(b64, 'base64').toString('utf8');
}

/**
 * Issues a cryptographically signed HMAC-SHA256 stateless session token (`fg_tok_...`).
 */
export function issueSignedSessionToken(user, expiresInMs = TOKEN_TTL_MS) {
  const now = Date.now();
  const payload = {
    sub: user.id,
    email: (user.email || '').toLowerCase().trim(),
    role: user.role || 'faculty',
    department: user.department || 'Physics',
    iat: now,
    exp: now + expiresInMs,
    jti: crypto.randomBytes(8).toString('hex'),
  };

  const payloadB64 = toBase64Url(JSON.stringify(payload));
  const sigB64 = toBase64Url(
    crypto.createHmac('sha256', getSessionSecret()).update(payloadB64).digest()
  );
  return `fg_tok_${payloadB64}.${sigB64}`;
}

/**
 * Verifies signature & expiry of `fg_tok_...` using constant-time comparison.
 */
export function verifySignedSessionToken(token) {
  if (!token || typeof token !== 'string' || !token.startsWith('fg_tok_')) {
    return null;
  }

  const body = token.slice(7);
  const dotIdx = body.indexOf('.');
  if (dotIdx <= 0) return null;

  const payloadB64 = body.slice(0, dotIdx);
  const sigB64 = body.slice(dotIdx + 1);
  if (!payloadB64 || !sigB64) return null;

  const expectedSigB64 = toBase64Url(
    crypto.createHmac('sha256', getSessionSecret()).update(payloadB64).digest()
  );

  const actualBuf = Buffer.from(sigB64);
  const expectedBuf = Buffer.from(expectedSigB64);
  if (actualBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(actualBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(fromBase64Url(payloadB64));
    if (!parsed?.email || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Resolves verified user exclusively from Bearer token (signed fg_tok_ OR live Firebase ID token).
 * Never falls back to unverified `x-user-email` headers or unsigned string IDs.
 */
export async function resolveVerifiedUserFromRequest(req, { supabaseRepo, database, revokedTokens }) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return null;

  const token = authHeader.slice(7).trim();
  if (!token || revokedTokens?.has(token)) return null;

  // 1. Verify HMAC-signed stateless Faculty Guard session token
  if (token.startsWith('fg_tok_')) {
    const claims = verifySignedSessionToken(token);
    if (!claims) return null;

    if (supabaseRepo?.isReady()) {
      const prof = claims.email
        ? await supabaseRepo.getProfileByEmail(claims.email)
        : await supabaseRepo.getProfileById(claims.sub);
      if (prof.ok && prof.profile) {
        if (prof.profile.status === 'locked' || prof.profile.status === 'suspended' || prof.profile.status === 'archived') {
          return null;
        }
        const invalidatedMs = getEffectiveInvalidatedAtMs(prof.profile);
        if (invalidatedMs > 0 && claims.iat < invalidatedMs) {
          return null;
        }
        return prof.profile;
      }
    }

    const mem = (database?.users || []).find(
      (u) => u.email.toLowerCase() === claims.email || u.id === claims.sub
    );
    if (!mem || mem.status === 'locked' || mem.status === 'suspended' || mem.status === 'archived') {
      return null;
    }
    const invalidatedMs = getEffectiveInvalidatedAtMs(mem);
    if (invalidatedMs > 0 && claims.iat < invalidatedMs) {
      return null;
    }
    return mem;
  }

  // 2. Reject legacy unsigned `fg_jwt_*` tokens unconditionally
  if (token.startsWith('fg_jwt_')) {
    return null;
  }

  // 3. Verify live Firebase ID Token
  try {
    const decoded = await verifyFirebaseIdToken(token);
    if (!decoded?.email) return null;
    const normalizedEmail = decoded.email.toLowerCase().trim();

    if (supabaseRepo?.isReady()) {
      const prof = await supabaseRepo.getProfileByEmail(normalizedEmail);
      if (prof.ok && prof.profile) {
        if (prof.profile.status === 'locked' || prof.profile.status === 'suspended' || prof.profile.status === 'archived') {
          return null;
        }
        if (prof.profile.tokenInvalidatedAt && typeof decoded.auth_time === 'number') {
          const authMs = decoded.auth_time * 1000;
          if (authMs < new Date(prof.profile.tokenInvalidatedAt).getTime()) {
            return null;
          }
        }
        return prof.profile;
      }
    }

    const mem = (database?.users || []).find((u) => u.email.toLowerCase() === normalizedEmail);
    if (!mem || mem.status === 'locked' || mem.status === 'suspended' || mem.status === 'archived') {
      return null;
    }
    return mem;
  } catch {
    return null;
  }
}

export function isFullAdmin(user) {
  return Boolean(user && user.role === 'admin');
}

export function isAdminOrHod(user) {
  return Boolean(user && (user.role === 'admin' || user.role === 'head_of_dept'));
}

export function isHod(user) {
  return Boolean(user && user.role === 'head_of_dept');
}

export function getUserManagedDepartments(user) {
  if (!user) return [];
  if (Array.isArray(user.departments) && user.departments.length > 0) {
    return user.departments.map((d) => String(d).trim().toLowerCase()).filter(Boolean);
  }
  return String(user.department || '')
    .split(',')
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);
}

export function canManageDepartmentScope(user, departmentName) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (user.role === 'head_of_dept') {
    if (!departmentName) return false;
    const allowed = getUserManagedDepartments(user);
    return allowed.includes(departmentName.trim().toLowerCase());
  }
  return false;
}

export function filterItemsByAdminScope(items = [], user, getDepartment = (item) => item.department) {
  if (!user) return [];
  if (user.role === 'admin') return items;
  if (user.role === 'head_of_dept') {
    const allowed = new Set(getUserManagedDepartments(user));
    return items.filter((item) => allowed.has((getDepartment(item) || '').trim().toLowerCase()));
  }
  return [];
}

/**
 * Normalizes trusted server-side proxy/socket IP and User-Agent without honoring spoofable client body values.
 */
export function getTrustedClientContext(req) {
  let rawIp = req.ip || req.socket?.remoteAddress || '127.0.0.1';
  if (process.env.VERCEL && typeof req.headers['x-real-ip'] === 'string') {
    rawIp = req.headers['x-real-ip'].trim();
  }
  if (rawIp.startsWith('::ffff:')) {
    rawIp = rawIp.slice(7);
  }
  if (rawIp === '::1') {
    rawIp = '127.0.0.1';
  }
  const userAgent = String(req.headers['user-agent'] || 'Unknown client').slice(0, 240);
  return {
    ipAddress: rawIp,
    userAgent,
  };
}

/**
 * Enforces safety boundaries for account suspension, deactivation, session revocation, or edits.
 */
export function canMutateTargetAccount(actor, target, allProfiles = []) {
  if (!isAdminOrHod(actor) || !target) {
    return { allowed: false, message: 'Administrator or HOD privileges required.' };
  }
  if (
    target.id === actor.id ||
    (target.email && actor.email && target.email.toLowerCase() === actor.email.toLowerCase())
  ) {
    return { allowed: false, message: 'You cannot suspend, lock, or revoke your own active account.' };
  }
  if (isHod(actor)) {
    if (target.role === 'admin' || target.role === 'head_of_dept') {
      return {
        allowed: false,
        message: 'Department Heads cannot modify or terminate Administrator or peer HOD accounts.',
      };
    }
    if (!canManageDepartmentScope(actor, target.department)) {
      return {
        allowed: false,
        message: 'Target account belongs to a different department outside your scope.',
      };
    }
  }
  if (target.role === 'admin' && target.status === 'active') {
    const activeAdmins = allProfiles.filter(
      (u) => u.role === 'admin' && (u.status || '').toLowerCase() === 'active'
    );
    if (activeAdmins.length <= 1) {
      return {
        allowed: false,
        message: 'Cannot deactivate or suspend the last active institution administrator.',
      };
    }
  }
  return { allowed: true };
}
