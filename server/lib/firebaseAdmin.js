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

  // 1. Local Development: Load securely from local service account JSON file
  const candidatePaths = [
    process.env.FIREBASE_SERVICE_ACCOUNT_PATH,
    path.join(process.cwd(), 'firebase-service-account.json'),
    path.join(process.cwd(), '.firebase-service-account.json'),
  ].filter(Boolean);

  for (const filePath of candidatePaths) {
    if (fs.existsSync(filePath)) {
      try {
        const raw = fs.readFileSync(filePath, 'utf8');
        const parsed = JSON.parse(raw);
        if (parsed.project_id && parsed.private_key) {
          const app = initializeApp({
            credential: cert(parsed),
          });
          authInstance = getAuth(app);
          isInitialized = true;
          console.log(`[Firebase Admin] Initialized from local service account file: ${path.basename(filePath)} (Project: ${parsed.project_id})`);
          return authInstance;
        }
      } catch (err) {
        console.error(`[Firebase Admin] Failed reading service account file (${path.basename(filePath)}):`, err.message);
      }
    }
  }

  // 2. Vercel / Production: Load from FIREBASE_SERVICE_ACCOUNT_KEY JSON string
  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  if (serviceAccountJson && !serviceAccountJson.includes('YOUR_')) {
    try {
      const parsed = JSON.parse(serviceAccountJson);
      const app = initializeApp({
        credential: cert(parsed),
      });
      authInstance = getAuth(app);
      isInitialized = true;
      console.log(`[Firebase Admin] Initialized from FIREBASE_SERVICE_ACCOUNT_KEY (Project: ${parsed.project_id || 'configured'})`);
      return authInstance;
    } catch (err) {
      console.error('[Firebase Admin] Failed to parse FIREBASE_SERVICE_ACCOUNT_KEY JSON:', err.message);
    }
  }

  // 3. Vercel / Production: Load from individual environment variables
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  let privateKey = process.env.FIREBASE_PRIVATE_KEY;

  if (projectId && clientEmail && privateKey && !projectId.includes('YOUR_')) {
    try {
      // Fix Vercel / .env newline escaping in private key
      if (privateKey.startsWith('"') && privateKey.endsWith('"')) {
        privateKey = privateKey.slice(1, -1);
      }
      privateKey = privateKey.replace(/\\n/g, '\n');

      const app = initializeApp({
        credential: cert({
          projectId,
          clientEmail,
          privateKey,
        }),
      });
      authInstance = getAuth(app);
      isInitialized = true;
      console.log(`[Firebase Admin] Initialized successfully for project: ${projectId}`);
      return authInstance;
    } catch (err) {
      console.error('[Firebase Admin] Initialization failed:', err.message);
    }
  }

  return null;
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
  const appUrl = (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');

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
  const appUrl = (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');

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
  createOrGetFirebaseUser,
  generateVerificationLink,
  generatePasswordResetLink,
  checkUserEmailVerified,
  setFirebaseEmailVerified,
  verifyFirebaseIdToken,
  getFirebaseAdminAuth,
  getFirebaseUser,
};
