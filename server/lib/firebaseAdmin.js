/**
 * FIREBASE ADMIN SDK INITIALIZATION & VERIFICATION SERVICE
 * Purpose: Server-side Firebase Authentication integration for custom email verification links,
 * user provisioning, and secure emailVerified checks.
 * Vercel-compatible: Handles escaped private key newlines in serverless environments.
 */

import fs from 'fs';
import path from 'path';
import { initializeApp, cert, getApps, getApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

let isInitialized = false;
let authInstance = null;

/**
 * Normalizes a Firebase service-account private key from .env / Vercel UI:
 * strips outer quotes/whitespace, converts escaped `\n` / `\\n` / CRLF to LF,
 * and supports base64-encoded PEM payloads without ever logging secret contents.
 * @param {string|undefined|null} rawKey
 * @returns {string|null}
 */
export function normalizeFirebasePrivateKey(rawKey) {
  if (!rawKey || typeof rawKey !== 'string') return null;
  let key = rawKey.trim();
  if (!key || key.includes('YOUR_')) return null;

  if (
    (key.startsWith('"') && key.endsWith('"')) ||
    (key.startsWith("'") && key.endsWith("'"))
  ) {
    key = key.slice(1, -1).trim();
  }

  // Handle double-escaped or single-escaped newlines plus Windows CRLF
  key = key.replace(/\\\\n/g, '\n').replace(/\\n/g, '\n').replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  // Support base64-encoded PEM strings pasted into single-line env panels
  if (!key.includes('-----BEGIN')) {
    try {
      const decoded = Buffer.from(key, 'base64').toString('utf8').trim();
      if (decoded.includes('-----BEGIN') && decoded.includes('PRIVATE KEY-----')) {
        key = decoded.replace(/\\n/g, '\n').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
      }
    } catch {
      return null;
    }
  }

  if (!key.includes('-----BEGIN') || !key.includes('PRIVATE KEY-----')) {
    return null;
  }
  return key;
}

function parseServiceAccountJson(rawJson) {
  if (!rawJson || typeof rawJson !== 'string') return null;
  let trimmed = rawJson.trim();
  if (!trimmed || trimmed.includes('YOUR_')) return null;

  if (
    (trimmed.startsWith("'") && trimmed.endsWith("'")) ||
    (trimmed.startsWith('"') && trimmed.endsWith('"') && !trimmed.startsWith('"{'))
  ) {
    trimmed = trimmed.slice(1, -1).trim();
  }

  if (!trimmed.startsWith('{')) {
    try {
      const decoded = Buffer.from(trimmed, 'base64').toString('utf8').trim();
      if (decoded.startsWith('{')) trimmed = decoded;
    } catch {
      return null;
    }
  }

  const parsed = JSON.parse(trimmed);
  const projectId = String(parsed.project_id || parsed.projectId || '').trim();
  const clientEmail = String(parsed.client_email || parsed.clientEmail || '').trim();
  const privateKey = normalizeFirebasePrivateKey(parsed.private_key || parsed.privateKey);
  if (!projectId || !clientEmail || !privateKey || projectId.includes('YOUR_')) {
    return null;
  }
  return { projectId, clientEmail, privateKey };
}

function isWindowsAbsolutePath(p) {
  return /^[a-zA-Z]:[\\/]/.test(p) || p.startsWith('\\\\');
}

/**
 * Resolves Firebase Admin credentials safely for both Vercel serverless and local dev.
 * Production / Vercel prefers explicit environment credentials and ignores Windows file paths.
 */
export function resolveFirebaseCredentialConfig(env = process.env, cwd = process.cwd()) {
  const isVercel = Boolean(env.VERCEL);

  // 1. Preferred in Vercel / Production: Full JSON (or base64 JSON) in FIREBASE_SERVICE_ACCOUNT_KEY
  if (env.FIREBASE_SERVICE_ACCOUNT_KEY) {
    try {
      const cred = parseServiceAccountJson(env.FIREBASE_SERVICE_ACCOUNT_KEY);
      if (cred) {
        return { source: 'FIREBASE_SERVICE_ACCOUNT_KEY', credential: cred };
      }
    } catch (err) {
      console.error('[Firebase Admin] Failed to parse FIREBASE_SERVICE_ACCOUNT_KEY:', err.message);
    }
  }

  // 2. Preferred in Vercel / Production: Individual environment variables
  const projectId = String(env.FIREBASE_PROJECT_ID || '').trim();
  const clientEmail = String(env.FIREBASE_CLIENT_EMAIL || '').trim();
  const privateKey = normalizeFirebasePrivateKey(env.FIREBASE_PRIVATE_KEY);
  if (projectId && clientEmail && privateKey && !projectId.includes('YOUR_')) {
    return {
      source: 'FIREBASE_ENV_VARS',
      credential: { projectId, clientEmail, privateKey },
    };
  }

  // 3. Local Development fallback: local service-account JSON file (ignored if Windows path on Vercel)
  const configuredPath = String(env.FIREBASE_SERVICE_ACCOUNT_PATH || '').trim();
  const candidatePaths = [
    configuredPath && !(isVercel && isWindowsAbsolutePath(configuredPath)) ? configuredPath : null,
    path.join(cwd, 'firebase-service-account.json'),
    path.join(cwd, '.firebase-service-account.json'),
  ].filter(Boolean);

  for (const filePath of candidatePaths) {
    if (fs.existsSync(filePath)) {
      try {
        const cred = parseServiceAccountJson(fs.readFileSync(filePath, 'utf8'));
        if (cred) {
          return {
            source: `LOCAL_FILE:${path.basename(filePath)}`,
            credential: cred,
          };
        }
      } catch (err) {
        console.error(`[Firebase Admin] Failed reading service account file (${path.basename(filePath)}):`, err.message);
      }
    }
  }

  return null;
}

function resolveCanonicalAppUrl(env = process.env) {
  const configured = String(env.APP_URL || '').trim();
  if (configured) return configured.replace(/\/+$/, '');
  const vercelHost = String(env.VERCEL_PROJECT_PRODUCTION_URL || env.VERCEL_URL || '').trim();
  if (vercelHost) {
    return (vercelHost.startsWith('http') ? vercelHost : `https://${vercelHost}`).replace(/\/+$/, '');
  }
  return 'http://localhost:3000';
}

function initFirebase() {
  if (isInitialized && authInstance) return authInstance;

  if (getApps().length > 0) {
    try {
      authInstance = getAuth(getApp());
      isInitialized = true;
      return authInstance;
    } catch {
      // Continue to initialize if app was not ready
    }
  }

  const resolved = resolveFirebaseCredentialConfig(process.env, process.cwd());
  if (!resolved) {
    return null;
  }

  try {
    const app = initializeApp({
      credential: cert(resolved.credential),
    });
    authInstance = getAuth(app);
    isInitialized = true;
    console.log(
      `[Firebase Admin] Initialized via ${resolved.source} (Project: ${resolved.credential.projectId})`
    );
    return authInstance;
  } catch (err) {
    console.error('[Firebase Admin] Initialization failed:', err.message);
    return null;
  }
}

/**
 * Checks whether live Firebase Admin credentials are configured.
 */
export function isFirebaseConfigured() {
  return Boolean(initFirebase());
}

/**
 * Creates or retrieves a user in Firebase Auth.
 * @param {Object} params
 * @param {string} params.email
 * @param {string} [params.password]
 * @param {string} [params.name]
 * @returns {Promise<{ user: any, isNew: boolean }>}
 */
export async function createOrGetFirebaseUser({ email, password, name }) {
  const normalizedEmail = email.trim().toLowerCase();
  const auth = initFirebase();

  if (!auth) {
    // Local development fallback when Firebase credentials are not yet entered
    console.log(`[Firebase-Dev] Firebase credentials not configured. Simulating user record for: ${normalizedEmail}`);
    return {
      user: {
        uid: `fb_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        email: normalizedEmail,
        displayName: name || normalizedEmail.split('@')[0],
        emailVerified: false,
      },
      isNew: true,
    };
  }

  try {
    const existing = await auth.getUserByEmail(normalizedEmail);
    return { user: existing, isNew: false };
  } catch (err) {
    if (err.code === 'auth/user-not-found') {
      const newUser = await auth.createUser({
        email: normalizedEmail,
        password: password || undefined,
        displayName: name || normalizedEmail.split('@')[0],
        emailVerified: false,
      });
      return { user: newUser, isNew: true };
    }
    throw err;
  }
}

/**
 * Generates an email verification link using Firebase Admin SDK.
 * @param {string} email
 * @param {string} [name='']
 * @returns {Promise<string>}
 */
export async function generateVerificationLink(email, name = '') {
  const normalizedEmail = email.trim().toLowerCase();
  const auth = initFirebase();
  const appUrl = resolveCanonicalAppUrl();

  const actionCodeSettings = {
    // URL to return to after Firebase action code execution
    url: `${appUrl}/verify-email?email=${encodeURIComponent(normalizedEmail)}`,
    handleCodeInApp: true,
  };

  if (!auth) {
    // Generate a secure local testing link when credentials are not yet entered in .env
    const devToken = Buffer.from(`${normalizedEmail}:${Date.now()}:fg_dev`).toString('base64url');
    const localLink = `${appUrl}/verify-email?mode=verifyEmail&oobCode=${devToken}&email=${encodeURIComponent(normalizedEmail)}`;
    console.log(`[Firebase-Dev] Generated local testing link for ${normalizedEmail}`);
    return localLink;
  }

  // Real Firebase Admin SDK link generation
  try {
    const link = await auth.generateEmailVerificationLink(normalizedEmail, actionCodeSettings);
    return link;
  } catch (err) {
    if (err.code === 'auth/user-not-found') {
      // Auto-provision user record in Firebase Auth if not already created
      await createOrGetFirebaseUser({ email: normalizedEmail, name });
      return await auth.generateEmailVerificationLink(normalizedEmail, actionCodeSettings);
    }
    throw err;
  }
}

/**
 * Checks the true server-side verification status of a user in Firebase Auth.
 * NEVER trusts frontend state alone.
 * @param {string|{ email?: string, uid?: string }} identifier
 * @returns {Promise<{ exists: boolean, emailVerified: boolean, user?: any }>}
 */
export async function checkUserEmailVerified(identifier) {
  const auth = initFirebase();

  if (!auth) {
    return { exists: true, emailVerified: false };
  }

  const email = typeof identifier === 'string' ? identifier.trim().toLowerCase() : identifier?.email?.trim().toLowerCase();
  const uid = typeof identifier === 'object' ? identifier?.uid : null;

  try {
    let user = null;
    if (uid) {
      user = await auth.getUser(uid);
    } else if (email) {
      user = await auth.getUserByEmail(email);
    } else {
      return { exists: false, emailVerified: false };
    }

    return {
      exists: true,
      emailVerified: Boolean(user.emailVerified),
      user: {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        emailVerified: user.emailVerified,
      },
    };
  } catch (err) {
    if (err.code === 'auth/user-not-found') {
      return { exists: false, emailVerified: false };
    }
    throw err;
  }
}

/**
 * Returns the initialized Firebase Admin Auth instance or null.
 */
export function getFirebaseAdminAuth() {
  return initFirebase();
}

/**
 * Retrieves a user by UID using Firebase Admin SDK.
 * @param {string} uid
 */
export async function getFirebaseUser(uid) {
  const auth = initFirebase();
  if (!auth || !uid) return null;
  try {
    return await auth.getUser(uid);
  } catch (err) {
    if (err.code === 'auth/user-not-found') return null;
    throw err;
  }
}

/**
 * Updates a user's emailVerified status in Firebase Auth.
 * @param {string} email
 * @param {boolean} verified
 */
export async function setFirebaseEmailVerified(email, verified = true) {
  const normalizedEmail = email.trim().toLowerCase();
  const auth = initFirebase();

  if (!auth) {
    return { success: true, simulated: true };
  }

  const user = await auth.getUserByEmail(normalizedEmail);
  await auth.updateUser(user.uid, {
    emailVerified: verified,
  });

  return { success: true, user: { uid: user.uid, email: normalizedEmail, emailVerified: verified } };
}

/**
 * Verifies a Firebase ID token on the server side using Firebase Admin SDK.
 * @param {string} idToken
 * @returns {Promise<any>}
 */
export async function verifyFirebaseIdToken(idToken) {
  const auth = initFirebase();
  if (!auth) {
    throw new Error('Firebase Admin SDK is not initialized on the server.');
  }
  return await auth.verifyIdToken(idToken, true);
}

/**
 * Revokes all Firebase refresh tokens and optionally disables/enables the Firebase account.
 * Used during administrator/HOD account suspension or forced session sign-out.
 * @param {{ uid?: string|null, email?: string|null }} target
 * @param {{ disableAccount?: boolean|null }} options
 */
export async function revokeFirebaseUserSessions(target = {}, options = {}) {
  const auth = initFirebase();
  if (!auth) {
    return { ok: true, simulated: true };
  }

  let uid = target?.uid || null;
  if (!uid && target?.email) {
    try {
      const fbUser = await auth.getUserByEmail(target.email.trim().toLowerCase());
      uid = fbUser?.uid || null;
    } catch (err) {
      if (err.code === 'auth/user-not-found') {
        return { ok: true, userNotFound: true };
      }
      throw err;
    }
  }

  if (!uid) {
    return { ok: true, userNotFound: true };
  }

  await auth.revokeRefreshTokens(uid);
  if (typeof options.disableAccount === 'boolean') {
    await auth.updateUser(uid, { disabled: options.disableAccount });
  }
  return { ok: true, uid };
}

/**
 * Generates a password reset link using Firebase Admin SDK.
 * @param {string} email
 * @returns {Promise<string>}
 */
export async function generatePasswordResetLink(email) {
  const normalizedEmail = email.trim().toLowerCase();
  const auth = initFirebase();
  const appUrl = resolveCanonicalAppUrl();

  const actionCodeSettings = {
    url: `${appUrl}/reset-password?email=${encodeURIComponent(normalizedEmail)}`,
    handleCodeInApp: true,
  };

  if (!auth) {
    const devToken = Buffer.from(`${normalizedEmail}:${Date.now()}:reset_dev`).toString('base64url');
    return `${appUrl}/reset-password?mode=resetPassword&oobCode=${devToken}&email=${encodeURIComponent(normalizedEmail)}`;
  }

  try {
    return await auth.generatePasswordResetLink(normalizedEmail, actionCodeSettings);
  } catch (err) {
    if (err.code === 'auth/user-not-found') {
      const devToken = Buffer.from(`${normalizedEmail}:${Date.now()}:reset_dev`).toString('base64url');
      return `${appUrl}/reset-password?mode=resetPassword&oobCode=${devToken}&email=${encodeURIComponent(normalizedEmail)}`;
    }
    throw err;
  }
}

export default {
  initFirebase,
  isFirebaseConfigured,
  normalizeFirebasePrivateKey,
  resolveFirebaseCredentialConfig,
  createOrGetFirebaseUser,
  generateVerificationLink,
  generatePasswordResetLink,
  checkUserEmailVerified,
  setFirebaseEmailVerified,
  verifyFirebaseIdToken,
  revokeFirebaseUserSessions,
  getFirebaseAdminAuth,
  getFirebaseUser,
};
