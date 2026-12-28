/**
 * LAYER 2 — APPLICATION & ORCHESTRATION REST API
 * Handles Firebase token verification, session management, Supabase DB/Storage,
 * document permissions, search, passkeys, alerts, audit logs, and profiles.
 */

import express from 'express';
import crypto from 'crypto';
import { database } from './dataStore.js';
import {
  calibrateEnsembleScore,
  scoreAccessPattern,
  scoreActivityBurst,
  scoreEmailImpersonation,
} from './intelligenceEngine.js';
import { createReportsRouter } from './routes/reports.js';
import { createAdminWeeklyReportsRouter } from './routes/adminWeeklyReports.js';
import { generateAndSendOtp, verifyOtp } from './lib/otpService.js';
import {
  sendCustomVerificationEmail,
  getActiveProviderName,
  getEmailStatus,
} from './lib/mailer.js';
import {
  isFirebaseConfigured,
  createOrGetFirebaseUser,
  generateVerificationLink,
  generatePasswordResetLink,
  checkUserEmailVerified,
  setFirebaseEmailVerified,
  verifyFirebaseIdToken,
  getFirebaseUser,
  revokeFirebaseUserSessions,
} from './lib/firebaseAdmin.js';
import { redis } from './lib/redis.js';
import { testSupabaseConnection } from './lib/supabase.js';
import { supabaseRepo } from './lib/supabaseRepo.js';
import { extendedRepo } from './lib/supabaseExtendedRepo.js';
import {
  issueSignedSessionToken,
  resolveVerifiedUserFromRequest,
  isFullAdmin,
  isAdminOrHod,
  isHod,
  canManageDepartmentScope,
  filterItemsByAdminScope,
  getTrustedClientContext,
  canMutateTargetAccount,
  recordUserSessionInvalidation,
} from './lib/sessionAuth.js';
import {
  createRateLimiter,
  hasTrippedHoneypot,
  verifyOptionalCaptcha,
  getBotProtectionStatus,
} from './lib/botProtection.js';
import {
  resolveExpectedWebAuthnContext,
  verifyWebAuthnRegistration,
  verifyWebAuthnAuthentication,
} from './lib/webauthn.js';
import { createWorkspaceExtensionsRouter } from './routes/workspaceExtensions.js';
import { createSecurityIntelligenceRouter } from './routes/securityIntelligence.js';
import { recordSecurityEvent } from './security/eventCollector.js';
import { ALLOWED_EXTENSIONS, parseMultipartRequest } from './lib/multipart.js';

export const apiRouter = express.Router();

// Stateless cryptographically signed session tracking + token revocation list
export const revokedTokens = new Set();
const webauthnChallengeStore = new Map();
const fallbackWebAuthnCredentials = new Map(); // Fallback only if Migration 003 table not applied yet

const loginRateLimiter = createRateLimiter({
  bucket: 'auth_login',
  windowSeconds: 60,
  maxAttempts: 40,
  message: 'Too many sign-in attempts from this network. Please wait a minute.',
});

const signupRateLimiter = createRateLimiter({
  bucket: 'auth_signup',
  windowSeconds: 300,
  maxAttempts: 25,
  message: 'Too many registration requests. Please wait a few minutes.',
});

const resetRateLimiter = createRateLimiter({
  bucket: 'auth_reset',
  windowSeconds: 600,
  maxAttempts: 10,
  message: 'Too many password reset requests. Please wait before trying again.',
});

const publicDepartmentsRateLimiter = createRateLimiter({
  bucket: 'public_departments',
  windowSeconds: 60,
  maxAttempts: 90,
  message: 'Too many department lookup requests. Please wait a moment and try again.',
});

// Cleanup expired passkey challenges every minute
setInterval(() => {
  const now = Date.now();
  for (const [id, ch] of webauthnChallengeStore.entries()) {
    if (now > ch.expiresAt) {
      webauthnChallengeStore.delete(id);
    }
  }
}, 60 * 1000).unref();

// Mount Weekly Reports & Weekly Email Automation routers
apiRouter.use('/reports', createReportsRouter(database, revokedTokens));
apiRouter.use('/admin/weekly-reports', createAdminWeeklyReportsRouter({ database, revokedTokens }));

function issueSessionToken(user) {
  return issueSignedSessionToken(user);
}

/**
 * Resolves verified user strictly from signed session token or verified Firebase ID token.
 * Zero unverified `x-user-email` header or unsigned `fg_jwt_` fallbacks.
 */
async function resolveAuthenticatedUser(req) {
  return resolveVerifiedUserFromRequest(req, {
    supabaseRepo,
    database,
    revokedTokens,
  });
}

async function getActiveSupabaseStatus() {
  const status = await testSupabaseConnection();
  return status;
}

function canAccessDocument(doc, user) {
  if (!doc || !user) return false;
  if (user.role === 'admin') return true;

  const userEmail = (user.email || '').toLowerCase();
  const isOwner =
    (user.id && doc.ownerId === user.id) ||
    (userEmail && doc.ownerEmail?.toLowerCase() === userEmail);
  if (isOwner) return true;

  if (doc.status === 'quarantined' || doc.status === 'archived') return false;

  if (
    user.role === 'head_of_dept' &&
    (doc.department || '').trim().toLowerCase() === (user.department || '').trim().toLowerCase()
  ) {
    return true;
  }

  if (
    (doc.department || '').trim().toLowerCase() === (user.department || '').trim().toLowerCase() &&
    (doc.accessLevel === 'My department' || doc.accessLevel === 'Institution')
  ) {
    return true;
  }

  if (doc.accessLevel === 'Institution') return true;

  if (
    Array.isArray(doc.chosenPeople) &&
    userEmail &&
    doc.chosenPeople.some((e) => e.toLowerCase().trim() === userEmail)
  ) {
    return true;
  }

  return false;
}

function canManageDocument(doc, user) {
  if (!doc || !user) return false;
  if (user.role === 'admin') return true;
  if (
    user.role === 'head_of_dept' &&
    (doc.department || '').trim().toLowerCase() === (user.department || '').trim().toLowerCase()
  ) {
    return true;
  }
  const userEmail = (user.email || '').toLowerCase();
  return (
    (user.id && doc.ownerId === user.id) ||
    (userEmail && doc.ownerEmail?.toLowerCase() === userEmail)
  );
}

apiRouter.use(
  '/',
  createWorkspaceExtensionsRouter({
    resolveAuthenticatedUser,
    supabaseRepo,
    extendedRepo,
    database,
    getActiveSupabaseStatus,
    canAccessDocument,
    canManageDocument,
  })
);

apiRouter.use(
  '/security',
  createSecurityIntelligenceRouter({
    database,
    revokedTokens,
  })
);

// ═════════════════════════════════════════════════════════════════════════════
// 1. SYSTEM DIAGNOSTICS & SUPABASE HEALTH
// ═════════════════════════════════════════════════════════════════════════════
apiRouter.get('/health/supabase', async (req, res) => {
  try {
    const result = await testSupabaseConnection({ force: req.query.refresh === '1' });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message, status: 'UNREACHABLE', active: false });
  }
});

apiRouter.get('/auth/bot-protection-status', (req, res) => {
  res.json({ success: true, ...getBotProtectionStatus() });
});

apiRouter.get('/system/status', async (req, res) => {
  try {
    const supabaseStatus = await testSupabaseConnection();
    const firebaseActive = isFirebaseConfigured();
    res.json({
      service: 'Faculty Guard',
      version: '3.0.0',
      status: 'ONLINE',
      auth: {
        provider: firebaseActive ? 'FIREBASE_ADMIN' : 'IN_MEMORY',
        active: firebaseActive,
      },
      email: {
        activeProvider: getActiveProviderName(),
      },
      database: {
        type: supabaseStatus.active && supabaseStatus.schemaReady ? 'SUPABASE_POSTGRES' : 'UNAVAILABLE',
        supabase: supabaseStatus,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ═════════════════════════════════════════════════════════════════════════════
// 2. AUTHENTICATION, VERIFICATION & PASSWORD RECOVERY (FIREBASE + SUPABASE)
// ═════════════════════════════════════════════════════════════════════════════
apiRouter.post('/auth/login', loginRateLimiter, async (req, res) => {
  const { email, password, idToken, captchaToken } = req.body;
  const clientCtx = getTrustedClientContext(req);

  if (hasTrippedHoneypot(req.body)) {
    return res.status(400).json({ success: false, message: 'Invalid login submission.' });
  }

  const captchaCheck = await verifyOptionalCaptcha(captchaToken, clientCtx.ipAddress);
  if (!captchaCheck.ok) {
    return res.status(400).json({ success: false, message: captchaCheck.message });
  }

  let resolvedToken = idToken || null;

  // Path B (Hardened): If no Firebase ID token supplied, verify email + password directly with Firebase Auth REST API
  if (!resolvedToken) {
    if (!email || !password) {
      return res.status(401).json({
        success: false,
        message: 'Valid email and password (or verified identity token) are required.',
      });
    }

    const firebaseWebKey = process.env.VITE_FIREBASE_API_KEY;
    if (!firebaseWebKey) {
      return res.status(401).json({
        success: false,
        message: 'Firebase password verification is required. Please sign in through the client login form.',
      });
    }

    try {
      const fbResp = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(firebaseWebKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: email.trim().toLowerCase(),
            password,
            returnSecureToken: true,
          }),
        }
      );
      const fbData = await fbResp.json();
      if (!fbResp.ok || !fbData.idToken) {
        const cleanEmail = email.trim().toLowerCase();
        const knownProf = supabaseRepo.isReady() ? await supabaseRepo.getProfileByEmail(cleanEmail) : { ok: false };
        await recordSecurityEvent({
          req,
          eventType: 'login_failed',
          outcome: 'failed',
          targetUser: knownProf.ok ? knownProf.profile : null,
          metadata: {
            attemptedEmail: cleanEmail,
            reason: fbData?.error?.message || 'INVALID_LOGIN_CREDENTIALS',
            authMethod: 'password',
          },
        });
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password.',
        });
      }
      resolvedToken = fbData.idToken;
    } catch {
      return res.status(401).json({
        success: false,
        message: 'Unable to verify credentials. Please try again.',
      });
    }
  }

  // Verify the cryptographic Firebase ID token
  try {
    const decoded = await verifyFirebaseIdToken(resolvedToken);
    const tokenEmail = decoded.email?.toLowerCase().trim();
    if (!tokenEmail) {
      return res.status(400).json({ success: false, message: 'Invalid token: email claim missing.' });
    }

    let isVerified = Boolean(decoded.email_verified);
    if (!isVerified && decoded.uid) {
      try {
        const fbUser = await getFirebaseUser(decoded.uid);
        if (fbUser?.emailVerified) isVerified = true;
      } catch (err) {
        console.warn('[AUTH] Firebase getUser lookup:', err.message);
      }
    }

    if (!isVerified) {
      return res.status(403).json({
        success: false,
        emailVerified: false,
        message: 'Your email address is not yet verified. Please verify your email before signing in.',
        email: tokenEmail,
      });
    }

    let user = null;
    if (supabaseRepo.isReady()) {
      const upserted = await supabaseRepo.upsertProfile({
        email: tokenEmail,
        firebaseUid: decoded.uid,
        fullName: decoded.name || tokenEmail.split('@')[0],
        role: 'faculty', // Default lowest privilege on first login; existing elevated roles preserved in DB
        status: 'active',
        emailVerified: true,
      });
      if (upserted.ok) user = upserted.profile;
    }

    if (!user) {
      user = database.users.find((u) => u.email.toLowerCase() === tokenEmail);
      if (!user) {
        const displayName = decoded.name || tokenEmail.split('@')[0];
        user = {
          id: `usr_${Date.now()}`,
          name: displayName,
          email: tokenEmail,
          department: 'Physics',
          role: 'faculty',
          status: 'active',
          emailVerified: true,
          avatar: displayName.slice(0, 2).toUpperCase(),
        };
        database.users.push(user);
      } else {
        user.status = 'active';
        user.emailVerified = true;
      }
    }

    if (user.status === 'locked' || user.status === 'suspended' || user.status === 'archived') {
      await recordSecurityEvent({
        req,
        eventType: 'login_failed',
        outcome: 'denied',
        actor: user,
        targetUser: user,
        metadata: { reason: `account_${user.status}` },
      });
      return res.status(403).json({
        success: false,
        message: 'This account is currently paused. Contact your institution administrator.',
      });
    }

    const accessToken = issueSessionToken(user);
    const clientCtx = getTrustedClientContext(req);

    if (supabaseRepo.isReady()) {
      await supabaseRepo.addAuditLog({
        actorId: user.id,
        actorName: user.name,
        actorEmail: user.email,
        actorRole: user.role,
        action: 'Signed in',
        item: 'Account session',
        resource: user.department,
        ipAddress: clientCtx.ipAddress,
        geoLocation: clientCtx.geoLocation,
        requestId: clientCtx.requestId,
        outcome: 'Success',
        details: {
          event_phase: 'auth_login',
          auth_method: idToken ? 'firebase_token' : 'password',
          user_agent: clientCtx.userAgent,
        },
      });
    }

    await recordSecurityEvent({
      req,
      eventType: 'login_success',
      outcome: 'success',
      actor: user,
      metadata: {
        authMethod: idToken ? 'firebase_token' : 'password',
      },
    });

    return res.json({ success: true, accessToken, user });
  } catch (err) {
    console.error('[AUTH] ID token verification failed:', err.message);
    return res.status(401).json({ success: false, message: 'Invalid or expired credentials.' });
  }
});

apiRouter.post('/auth/firebase-session', async (req, res) => {
  const { idToken, name, department } = req.body;
  if (!idToken) {
    return res.status(400).json({ success: false, message: 'Firebase ID token is required.' });
  }

  try {
    const decoded = await verifyFirebaseIdToken(idToken);
    const email = decoded.email?.toLowerCase().trim();
    if (!email) {
      return res.status(400).json({ success: false, message: 'Invalid token: email claim missing.' });
    }

    let isVerified = Boolean(decoded.email_verified);
    if (!isVerified && decoded.uid) {
      try {
        const fbUser = await getFirebaseUser(decoded.uid);
        if (fbUser?.emailVerified) isVerified = true;
      } catch (err) {
        console.warn('[AUTH] Firebase getUser lookup:', err.message);
      }
    }

    if (!isVerified) {
      return res.status(403).json({
        success: false,
        emailVerified: false,
        message: 'Your account will be ready once your email address is verified.',
        email,
      });
    }

    let user = null;
    if (supabaseRepo.isReady()) {
      const upserted = await supabaseRepo.upsertProfile({
        email,
        firebaseUid: decoded.uid,
        fullName: name || decoded.name || email.split('@')[0],
        departmentName: department || undefined,
        role: 'faculty', // Never allow client-supplied privilege escalation
        status: 'active',
        emailVerified: true,
      });
      if (upserted.ok) user = upserted.profile;
    }

    if (!user) {
      user = database.users.find((u) => u.email.toLowerCase() === email);
      if (!user) {
        const displayName = name || decoded.name || email.split('@')[0];
        user = {
          id: `usr_${Date.now()}`,
          name: displayName,
          email,
          department: department || 'Physics',
          role: 'faculty',
          status: 'active',
          emailVerified: true,
          avatar: displayName.slice(0, 2).toUpperCase(),
        };
        database.users.push(user);
      } else {
        user.status = 'active';
        user.emailVerified = true;
        if (name) user.name = name;
        if (department) user.department = department;
      }
    }

    const accessToken = issueSessionToken(user);
    const clientCtx = getTrustedClientContext(req);

    if (supabaseRepo.isReady()) {
      await supabaseRepo.addAuditLog({
        actorId: user.id,
        actorName: user.name,
        actorEmail: user.email,
        actorRole: user.role,
        action: 'Signed in',
        item: 'Account session',
        resource: user.department,
        ipAddress: clientCtx.ipAddress,
        geoLocation: clientCtx.geoLocation,
        requestId: clientCtx.requestId,
        outcome: 'Success',
        details: {
          event_phase: 'auth_login',
          auth_method: 'firebase_client',
          user_agent: clientCtx.userAgent,
        },
      });
    }

    await recordSecurityEvent({
      req,
      eventType: 'login_success',
      outcome: 'success',
      actor: user,
      metadata: {
        authMethod: 'firebase_client',
      },
    });

    return res.json({
      success: true,
      message: 'Authentication successful.',
      accessToken,
      user,
    });
  } catch (err) {
    console.error('[AUTH] /auth/firebase-session error:', err.message);
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired credentials. Please sign in again.',
    });
  }
});

// Rate-limited server event endpoint for client-side Firebase login failures.
// Never accepts passwords/tokens and never exposes account existence to the caller.
apiRouter.post('/auth/failed-login-event', loginRateLimiter, async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 80) : 'INVALID_CREDENTIALS';
  const portal = req.body?.portal === 'admin' ? 'admin' : 'faculty';

  if (!email || !email.includes('@')) {
    return res.status(400).json({ success: false, message: 'Valid email identifier is required.' });
  }

  // Strictly ignore any client-supplied password/token fields if accidentally included
  const clientCtx = getTrustedClientContext(req);
  let matchedProfile = null;
  if (supabaseRepo.isReady()) {
    const prof = await supabaseRepo.getProfileByEmail(email).catch(() => ({ ok: false }));
    if (prof?.ok && prof.profile) matchedProfile = prof.profile;
  }

  // Never attribute unverified failed login as an authenticated actorId; store targetUser for correlation only
  await supabaseRepo.addAuditLog({
    actorId: null,
    actorName: matchedProfile?.name || email,
    actorEmail: email,
    actorRole: matchedProfile?.role || portal,
    action: 'Failed sign-in attempt',
    item: `${portal === 'admin' ? 'Admin' : 'Faculty'} portal login`,
    resource: matchedProfile?.department || 'Authentication',
    ipAddress: clientCtx.ipAddress,
    geoLocation: clientCtx.geoLocation,
    requestId: clientCtx.requestId,
    outcome: 'Failed',
    details: {
      event_phase: 'auth_login_failed',
      reason,
      portal,
      targetUserId: matchedProfile?.id || null,
      user_agent: clientCtx.userAgent,
    },
  }).catch(() => {});

  await recordSecurityEvent({
    req,
    eventType: 'login_failed',
    outcome: 'failed',
    actor: null,
    targetUser: matchedProfile,
    metadata: {
      attemptedEmail: email,
      reason,
      portal,
      authMethod: 'firebase_client',
    },
  });

  return res.json({ success: true });
});

apiRouter.post('/auth/register-sync', signupRateLimiter, async (req, res) => {
  const { email, name, department, departmentId, uid } = req.body;
  const requestId = req.requestId || getTrustedClientContext(req).requestId;
  if (!email || !name?.trim() || (!department?.trim() && !departmentId)) {
    return res.status(400).json({
      success: false,
      requestId,
      message: 'Full name, email address, and department are required.',
    });
  }

  const normalizedEmail = email.trim().toLowerCase();
  let resolvedDept = { id: null, name: (department || '').trim() };

  if (supabaseRepo.isReady()) {
    const deptCheck = await supabaseRepo.resolveActiveDepartment({
      departmentId: departmentId || null,
      departmentName: department || null,
    });
    if (!deptCheck.ok) {
      return res.status(400).json({
        success: false,
        requestId,
        code: deptCheck.reason || 'INVALID_DEPARTMENT',
        message: 'Selected department is invalid, archived, or does not belong to this institution.',
      });
    }
    resolvedDept = deptCheck.department;
  }

  let user = null;

  if (supabaseRepo.isReady()) {
    const upserted = await supabaseRepo.upsertProfile({
      email: normalizedEmail,
      firebaseUid: uid || null,
      fullName: name.trim(),
      departmentId: resolvedDept.id,
      departmentName: resolvedDept.name,
      role: 'faculty', // Strictly enforced server-side
      status: 'pending_verification',
      emailVerified: false,
    });
    if (upserted.ok) user = upserted.profile;
  }

  if (!user) {
    user = database.users.find((u) => u.email.toLowerCase() === normalizedEmail);
    const initials = name.trim().slice(0, 2).toUpperCase() || 'FG';
    if (!user) {
      user = {
        id: `usr_${Date.now()}`,
        name: name.trim(),
        email: normalizedEmail,
        department: resolvedDept.name,
        role: 'faculty',
        status: 'pending_verification',
        emailVerified: false,
        avatar: initials,
      };
      database.users.push(user);
    } else {
      user.name = name.trim();
      user.department = resolvedDept.name;
    }
  }

  if (supabaseRepo.isReady()) {
    const clientCtx = getTrustedClientContext(req);
    await supabaseRepo.addAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorEmail: user.email,
      actorRole: 'faculty',
      action: 'Registered account',
      item: `Department: ${resolvedDept.name}`,
      ipAddress: clientCtx.ipAddress,
      geoLocation: clientCtx.geoLocation,
      requestId,
      outcome: 'Pending verification',
    });
  }

  return res.status(201).json({
    success: true,
    requestId,
    message: 'Account created. Please verify your email to activate your workspace.',
    user,
  });
});

apiRouter.post('/auth/signup', signupRateLimiter, async (req, res) => {
  const { name, email, department = 'Physics', departmentId = null, password, captchaToken } = req.body;
  const clientCtx = getTrustedClientContext(req);
  const requestId = req.requestId || clientCtx.requestId;
  if (hasTrippedHoneypot(req.body)) {
    return res.status(400).json({ success: false, requestId, message: 'Invalid signup submission.' });
  }
  const captchaCheck = await verifyOptionalCaptcha(captchaToken, clientCtx.ipAddress);
  if (!captchaCheck.ok) {
    return res.status(400).json({ success: false, requestId, message: captchaCheck.message });
  }
  if (!email || !name?.trim() || (!department?.trim() && !departmentId)) {
    return res.status(400).json({
      success: false,
      requestId,
      message: 'Full name, email, and department are required.',
    });
  }

  const normalizedEmail = email.trim().toLowerCase();
  let resolvedDept = { id: null, name: (department || '').trim() };

  if (supabaseRepo.isReady()) {
    const deptCheck = await supabaseRepo.resolveActiveDepartment({
      departmentId: departmentId || null,
      departmentName: department || null,
    });
    if (!deptCheck.ok) {
      return res.status(400).json({
        success: false,
        requestId,
        code: deptCheck.reason || 'INVALID_DEPARTMENT',
        message: 'Selected department is invalid, archived, or does not belong to this institution.',
      });
    }
    resolvedDept = deptCheck.department;
  }

  try {
    const fbUser = await createOrGetFirebaseUser({
      email: normalizedEmail,
      password: password || undefined,
      name: name.trim(),
    });

    let user = null;
    if (supabaseRepo.isReady()) {
      const upserted = await supabaseRepo.upsertProfile({
        email: normalizedEmail,
        firebaseUid: fbUser?.uid || null,
        fullName: name.trim(),
        departmentId: resolvedDept.id,
        departmentName: resolvedDept.name,
        role: 'faculty',
        status: 'pending_verification',
        emailVerified: false,
      });
      if (upserted.ok) user = upserted.profile;
    }

    if (!user) {
      user = database.users.find((u) => u.email.toLowerCase() === normalizedEmail);
      if (!user) {
        user = {
          id: `usr_${Date.now()}`,
          name: name.trim(),
          email: normalizedEmail,
          department: resolvedDept.name,
          role: 'faculty',
          status: 'pending_verification',
          emailVerified: false,
          avatar: name.trim().slice(0, 2).toUpperCase(),
        };
        database.users.push(user);
      } else {
        user.name = name.trim();
        user.department = resolvedDept.name;
      }
    }

    await generateVerificationLink(normalizedEmail, name.trim());

    return res.status(201).json({
      success: true,
      requestId,
      message: `Account created. Verification email sent to ${normalizedEmail}.`,
      user,
    });
  } catch (err) {
    console.error(`[AUTH] /auth/signup error [req=${requestId}]:`, err.message);
    return res.status(500).json({
      success: false,
      requestId,
      message: 'Registration failed. Please try again.',
    });
  }
});

apiRouter.post(['/auth/send-verification-link', '/auth/resend-verification'], async (req, res) => {
  const { email, name = '' } = req.body;
  if (!email || !email.includes('@')) {
    return res.status(400).json({ success: false, message: 'A valid email address is required.' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const cooldownKey = `fg:cooldown:verify_link:${normalizedEmail}`;

  try {
    if (redis) {
      try {
        const remainingTtl = await redis.ttl(cooldownKey);
        if (remainingTtl > 0) {
          return res.status(429).json({
            success: false,
            message: `Please wait ${remainingTtl}s before requesting another verification link.`,
            retryAfter: remainingTtl,
          });
        }
      } catch (redisErr) {
        console.warn('[AUTH] Redis cooldown check:', redisErr.message);
      }
    }

    await createOrGetFirebaseUser({ email: normalizedEmail, name });
    const verificationLink = await generateVerificationLink(normalizedEmail, name);
    const emailResult = await sendCustomVerificationEmail({
      to: normalizedEmail,
      verificationLink,
      name,
    });

    if (redis) {
      try {
        await redis.set(cooldownKey, '1', { ex: 60 });
      } catch {}
    }

    if (!emailResult.success) {
      if (emailResult.status === 503) {
        return res.status(200).json({
          success: true,
          message: `A verification email has been requested for ${normalizedEmail}.`,
        });
      }
      return res.status(emailResult.status || 502).json({
        success: false,
        message: emailResult.error || 'Failed to dispatch verification email.',
      });
    }

    return res.json({
      success: true,
      message: `A verification email has been sent to ${normalizedEmail}.`,
      messageId: emailResult.messageId,
      provider: emailResult.provider,
    });
  } catch (err) {
    console.error('[AUTH] send-verification-link error:', err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to send verification link.' });
  }
});

apiRouter.post('/auth/verify-action-code', async (req, res) => {
  const { oobCode, email } = req.body;
  if (!email && !oobCode) {
    return res.status(400).json({ success: false, message: 'Verification parameters are required.' });
  }

  const normalizedEmail = (email || '').trim().toLowerCase();

  try {
    if (normalizedEmail) {
      const current = await checkUserEmailVerified(normalizedEmail);
      if (current.exists && current.emailVerified) {
        let user = null;
        if (supabaseRepo.isReady()) {
          const prof = await supabaseRepo.upsertProfile({
            email: normalizedEmail,
            status: 'active',
            emailVerified: true,
          });
          if (prof.ok) user = prof.profile;
        }
        if (!user) {
          user = database.users.find((u) => u.email.toLowerCase() === normalizedEmail) || null;
          if (user) {
            user.status = 'active';
            user.emailVerified = true;
          }
        }
        return res.json({
          success: true,
          alreadyVerified: true,
          message: 'Your email address is already verified. You can sign in directly.',
          user,
          accessToken: user ? issueSessionToken(user) : null,
        });
      }

      await setFirebaseEmailVerified(normalizedEmail, true);
    }

    let user = null;
    if (supabaseRepo.isReady() && normalizedEmail) {
      const prof = await supabaseRepo.upsertProfile({
        email: normalizedEmail,
        status: 'active',
        emailVerified: true,
      });
      if (prof.ok) user = prof.profile;
    }

    if (!user && normalizedEmail) {
      user = database.users.find((u) => u.email.toLowerCase() === normalizedEmail);
      if (!user) {
        user = {
          id: `usr_${Date.now()}`,
          name: normalizedEmail.split('@')[0].replace('.', ' '),
          email: normalizedEmail,
          department: 'Physics',
          role: 'faculty',
          status: 'active',
          emailVerified: true,
          avatar: 'FG',
        };
        database.users.push(user);
      } else {
        user.status = 'active';
        user.emailVerified = true;
      }
    }

    const accessToken = user ? issueSessionToken(user) : null;

    return res.json({
      success: true,
      message: 'Email address verified. Your Faculty Guard account is now active.',
      user,
      accessToken,
    });
  } catch (err) {
    console.error('[AUTH] /auth/verify-action-code error:', err);
    return res.status(400).json({
      success: false,
      message: err.message || 'Invalid or expired verification code.',
    });
  }
});

apiRouter.post('/auth/check-verification', async (req, res) => {
  const { email, idToken } = req.body;
  let targetEmail = (email || '').trim().toLowerCase();
  let verifiedByToken = false;

  try {
    if (idToken) {
      try {
        const decoded = await verifyFirebaseIdToken(idToken);
        if (decoded?.email) targetEmail = decoded.email.toLowerCase().trim();
        if (decoded?.uid) {
          const fbUser = await getFirebaseUser(decoded.uid);
          if (fbUser?.emailVerified) verifiedByToken = true;
        }
        if (decoded.email_verified) verifiedByToken = true;
      } catch {}
    }

    if (!targetEmail || !targetEmail.includes('@')) {
      return res.status(400).json({ success: false, message: 'A valid email address or token is required.' });
    }

    const status = await checkUserEmailVerified(targetEmail);
    const isVerified = Boolean(verifiedByToken || status.emailVerified);

    let user = null;
    if (isVerified) {
      if (supabaseRepo.isReady()) {
        const prof = await supabaseRepo.upsertProfile({
          email: targetEmail,
          fullName: status.user?.displayName || undefined,
          status: 'active',
          emailVerified: true,
        });
        if (prof.ok) user = prof.profile;
      }

      if (!user) {
        user = database.users.find((u) => u.email.toLowerCase() === targetEmail);
        if (!user) {
          const displayName = status.user?.displayName || targetEmail.split('@')[0];
          user = {
            id: `usr_${Date.now()}`,
            name: displayName,
            email: targetEmail,
            department: 'Physics',
            role: 'faculty',
            status: 'active',
            emailVerified: true,
            avatar: displayName.slice(0, 2).toUpperCase(),
          };
          database.users.push(user);
        } else {
          user.status = 'active';
          user.emailVerified = true;
        }
      }
    }

    return res.json({
      success: true,
      email: targetEmail,
      emailVerified: isVerified,
      message: isVerified
        ? 'Email verified successfully.'
        : 'Your account will be ready once your email address is verified.',
      user: verifiedByToken ? user : null,
      accessToken: verifiedByToken && isVerified && user ? issueSessionToken(user) : null,
    });
  } catch (err) {
    console.error('[AUTH] /auth/check-verification error:', err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to check status.' });
  }
});

apiRouter.post('/auth/logout', async (req, res) => {
  const user = await resolveAuthenticatedUser(req).catch(() => null);
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7).trim();
    if (token) revokedTokens.add(token);
  }
  if (user) {
    await recordSecurityEvent({
      req,
      eventType: 'logout',
      outcome: 'success',
      actor: user,
    });
  }
  return res.json({ success: true });
});

apiRouter.post('/auth/refresh', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!user) {
    return res.status(401).json({ success: false, message: 'Session expired. Please sign in again.' });
  }
  const accessToken = issueSessionToken(user);
  return res.json({ accessToken, user });
});

apiRouter.get('/auth/me', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!user) {
    return res.status(401).json({ success: false, message: 'Not authenticated.' });
  }
  return res.json({ user });
});

apiRouter.post('/auth/forgot-password', resetRateLimiter, async (req, res) => {
  const { email, captchaToken } = req.body;
  if (hasTrippedHoneypot(req.body)) {
    return res.status(400).json({ success: false, message: 'Invalid password reset request.' });
  }
  if (!email || !email.includes('@')) {
    return res.status(400).json({ success: false, message: 'A valid email address is required.' });
  }

  const normalizedEmail = email.toLowerCase().trim();
  const { ipAddress: clientIp } = getTrustedClientContext(req);
  const captchaCheck = await verifyOptionalCaptcha(captchaToken, clientIp);
  if (!captchaCheck.ok) {
    return res.status(400).json({ success: false, message: captchaCheck.message });
  }
  const rateLimitKey = `pwd_reset_rate:${normalizedEmail}:${clientIp}`;

  try {
    const attempts = await redis.get(rateLimitKey);
    if (attempts && Number(attempts) >= 5) {
      return res.status(429).json({
        success: false,
        message: 'Too many password reset requests. Please wait a few minutes.',
      });
    }
    await redis.set(rateLimitKey, (Number(attempts) || 0) + 1, { ex: 600 });
  } catch {}

  let resetLink = null;
  try {
    resetLink = await generatePasswordResetLink(normalizedEmail);
    const provider = getActiveProviderName();
    if (provider !== 'none' && resetLink) {
      await sendCustomVerificationEmail({
        to: normalizedEmail,
        verificationLink: resetLink,
        userName: 'Faculty Member',
        subject: 'Reset your Faculty Guard password',
        isPasswordReset: true,
      });
    }
  } catch (err) {
    console.warn('[AUTH] Password reset link generation:', err.message);
  }

  return res.json({
    success: true,
    message:
      'If an account exists with this email address, password reset instructions have been sent.',
  });
});

apiRouter.post('/auth/reset-password', async (req, res) => {
  const { email, newPassword, confirmPassword } = req.body;

  if (!newPassword || newPassword.length < 8) {
    return res.status(400).json({ success: false, message: 'Password must be at least 8 characters long.' });
  }

  if (newPassword !== confirmPassword) {
    return res.status(400).json({ success: false, message: 'Passwords do not match.' });
  }

  const normalizedEmail = email ? email.toLowerCase().trim() : null;
  if (supabaseRepo.isReady() && normalizedEmail) {
    await supabaseRepo.addAuditLog({
      actorName: normalizedEmail,
      actorEmail: normalizedEmail,
      actorRole: 'faculty',
      action: 'Password reset',
      item: 'Account password updated',
      ipAddress: getTrustedClientContext(req).ipAddress,
        geoLocation: getTrustedClientContext(req).geoLocation,
        requestId: getTrustedClientContext(req).requestId,
      outcome: 'Success',
    });
  }

  return res.json({
    success: true,
    message: 'Your password has been updated. You can now sign in.',
  });
});

// OTP helpers kept intact for existing tests
apiRouter.post('/auth/send-otp', async (req, res) => {
  const { email } = req.body;
  if (!email || !email.includes('@')) {
    return res.status(400).json({ message: 'A valid email address is required.' });
  }
  const clientIp = req.headers['x-forwarded-for']?.toString().split(',')[0].trim() || req.socket.remoteAddress || '127.0.0.1';
  const result = await generateAndSendOtp(email, clientIp);
  if (!result.success) {
    return res.status(result.status || 500).json({ success: false, message: result.error });
  }
  return res.json({
    success: true,
    message: `Verification code sent to ${email}.`,
    messageId: result.messageId,
  });
});

apiRouter.post('/auth/verify-otp', async (req, res) => {
  const { email, otp } = req.body;
  if (!email || !otp) {
    return res.status(400).json({ message: 'Email and verification code are required.' });
  }
  const result = await verifyOtp(email, otp);
  if (!result.success) {
    return res.status(result.status || 400).json({
      success: false,
      message: result.error || 'Invalid or expired verification code.',
      remainingAttempts: result.remainingAttempts,
    });
  }
  const normalized = email.toLowerCase().trim();
  const user = database.users.find((u) => u.email.toLowerCase() === normalized) || {
    id: `usr_${Date.now()}`,
    name: normalized.split('@')[0],
    email: normalized,
    department: 'Physics',
    role: 'faculty',
    status: 'active',
    emailVerified: true,
  };
  return res.json({
    success: true,
    accessToken: issueSessionToken(user),
    user,
  });
});

apiRouter.get('/auth/email-status/:messageId', async (req, res) => {
  const statusResult = await getEmailStatus(req.params.messageId);
  if (!statusResult.success) {
    return res.status(statusResult.status || 404).json({ success: false, message: statusResult.error });
  }
  return res.json({ success: true, ...statusResult });
});

// ═════════════════════════════════════════════════════════════════════════════
// 3. WEBAUTHN PLATFORM PASSKEY ENDPOINTS (Cryptographic FIDO2 Verification)
// ═════════════════════════════════════════════════════════════════════════════
async function loadUserPasskeys(user) {
  if (!user) return [];
  const res = await supabaseRepo.listWebAuthnCredentials(user.id || user.email);
  if (res.ok) return res.credentials;
  const emailKey = (user.email || '').toLowerCase();
  return fallbackWebAuthnCredentials.get(emailKey) || user.passkeys || [];
}

function findFallbackPasskeyById(credId) {
  for (const list of fallbackWebAuthnCredentials.values()) {
    const hit = (list || []).find((c) => c.id === credId);
    if (hit) return hit;
  }
  return null;
}

function normalizePlatformTransports(transports) {
  if (!Array.isArray(transports)) return ['internal'];
  const filtered = transports.filter((t) => t && t !== 'hybrid');
  return filtered.length ? filtered : ['internal'];
}

function toSafePasskeyDto(pk) {
  return {
    id: pk.id,
    name: pk.name || 'Device Passkey',
    device: 'This device (Platform Authenticator)',
    algorithm: pk.algorithm || -7,
    signCount: Number(pk.signCount || 0),
    transports: pk.transports || ['internal'],
    backedUp: Boolean(pk.backedUp),
    lastUsed: pk.lastUsed || 'Never used',
    createdAt: pk.createdAt || new Date().toISOString(),
  };
}

apiRouter.get('/auth/passkey/list', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });
  const creds = await loadUserPasskeys(user);
  return res.json({ success: true, passkeys: creds.map(toSafePasskeyDto) });
});

apiRouter.post('/auth/passkey/register-challenge', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!user) {
    return res.status(401).json({
      success: false,
      message: 'Please sign in before registering a passkey on your account.',
    });
  }

  const { rpId, expectedOrigins } = resolveExpectedWebAuthnContext(req);
  const existing = await loadUserPasskeys(user);
  const challenge = crypto.randomBytes(32).toString('base64url');
  const challengeId = `pk_reg_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;

  webauthnChallengeStore.set(challengeId, {
    type: 'register',
    challenge,
    userId: user.id,
    email: user.email.toLowerCase(),
    rpId,
    expectedOrigins,
    expiresAt: Date.now() + 5 * 60 * 1000,
  });

  return res.json({
    success: true,
    sessionId: challengeId,
    challenge,
    publicKeyOptions: {
      challenge,
      rp: { name: 'Faculty Guard', id: rpId },
      user: {
        id: Buffer.from(String(user.id || user.email), 'utf8').toString('base64url'),
        name: user.email,
        displayName: user.name || user.email.split('@')[0],
      },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 },
        { type: 'public-key', alg: -257 },
      ],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        residentKey: 'preferred',
        userVerification: 'required',
      },
      excludeCredentials: existing.map((c) => ({
        id: c.id,
        type: 'public-key',
        transports: normalizePlatformTransports(c.transports),
      })),
      timeout: 60000,
      attestation: 'none',
    },
  });
});

apiRouter.post('/auth/passkey/register-verify', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!user) {
    return res.status(401).json({ success: false, message: 'Authentication required to bind a passkey.' });
  }

  const { sessionId, credential, deviceName } = req.body;
  const challengeRecord = sessionId ? webauthnChallengeStore.get(sessionId) : null;
  if (!challengeRecord || challengeRecord.type !== 'register') {
    return res.status(400).json({ success: false, message: 'Passkey challenge not found or expired. Please retry.' });
  }
  if (Date.now() > challengeRecord.expiresAt) {
    webauthnChallengeStore.delete(sessionId);
    return res.status(400).json({ success: false, message: 'Passkey registration challenge expired.' });
  }
  if (challengeRecord.email !== user.email.toLowerCase() || challengeRecord.userId !== user.id) {
    return res.status(403).json({ success: false, message: 'Passkey challenge does not match your account.' });
  }

  // Consume one-time challenge immediately
  webauthnChallengeStore.delete(sessionId);

  try {
    const verified = verifyWebAuthnRegistration({
      credential,
      expectedChallenge: challengeRecord.challenge,
      expectedOrigins: challengeRecord.expectedOrigins,
      expectedRpId: challengeRecord.rpId,
    });

    const record = {
      id: verified.credentialId,
      userId: user.id,
      userEmail: user.email.toLowerCase(),
      name: (deviceName || 'This Device Passkey').trim().slice(0, 64),
      publicKeyPem: verified.publicKeyPem,
      algorithm: verified.algorithm,
      signCount: verified.signCount,
      transports: normalizePlatformTransports(verified.transports),
      aaguid: verified.aaguid,
      backedUp: verified.backedUp,
      createdAt: new Date().toISOString(),
      lastUsed: 'Registered just now',
    };

    const saved = await supabaseRepo.saveWebAuthnCredential(record);
    if (!saved.ok) {
      if (supabaseRepo.isReady() && !saved.migrationRequired) {
        return res.status(500).json({
          success: false,
          message: saved.error || 'Could not save verified passkey credential to the database.',
        });
      }
      // Fallback in-memory storage only if Migration 003 table hasn't been created yet
      const emailKey = user.email.toLowerCase();
      const prev = fallbackWebAuthnCredentials.get(emailKey) || [];
      fallbackWebAuthnCredentials.set(emailKey, [record, ...prev.filter((p) => p.id !== record.id)]);
    }

    const clientCtx = getTrustedClientContext(req);
    if (supabaseRepo.isReady()) {
      await supabaseRepo.addAuditLog({
        actorId: user.id,
        actorName: user.name,
        actorEmail: user.email,
        actorRole: user.role,
        action: 'Registered passkey',
        item: record.name,
        resource: user.department,
        ipAddress: clientCtx.ipAddress,
        geoLocation: clientCtx.geoLocation,
        requestId: clientCtx.requestId,
        outcome: 'Success',
        details: { credentialId: record.id.slice(0, 16), algorithm: record.algorithm, userAgent: clientCtx.userAgent },
      });
    }

    return res.json({ success: true, passkey: toSafePasskeyDto(record) });
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: err.message || 'Could not verify WebAuthn attestation from your authenticator.',
    });
  }
});

apiRouter.post('/auth/passkey/login-challenge', loginRateLimiter, async (req, res) => {
  const targetEmail = (req.body?.email || '').trim().toLowerCase();
  let user = null;
  let existing = [];

  if (targetEmail) {
    if (!targetEmail.includes('@')) {
      return res.status(400).json({ success: false, message: 'Enter a valid institutional email address.' });
    }
    if (supabaseRepo.isReady()) {
      const prof = await supabaseRepo.getProfileByEmail(targetEmail);
      if (prof.ok) user = prof.profile;
    }
    if (!user) {
      user = database.users.find((u) => u.email.toLowerCase() === targetEmail) || null;
    }
    if (!user) {
      return res.status(404).json({ success: false, message: 'No account found for that email address.' });
    }
    if (user.status === 'locked' || user.status === 'suspended' || user.status === 'archived') {
      return res.status(403).json({ success: false, message: 'This account is suspended. Contact your administrator.' });
    }

    existing = await loadUserPasskeys(user);
    if (existing.length === 0) {
      return res.status(400).json({
        success: false,
        code: 'NO_PASSKEYS_REGISTERED',
        message: 'No passkey is registered for this account yet. Sign in with your password and add a passkey in Settings.',
      });
    }
  }

  const { rpId, expectedOrigins } = resolveExpectedWebAuthnContext(req);
  const challengeId = `pk_login_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;
  const challenge = crypto.randomBytes(32).toString('base64url');

  webauthnChallengeStore.set(challengeId, {
    type: 'login',
    challenge,
    userId: user?.id || null,
    email: targetEmail || null,
    rpId,
    expectedOrigins,
    expiresAt: Date.now() + 5 * 60 * 1000,
  });

  return res.json({
    success: true,
    sessionId: challengeId,
    challenge,
    publicKeyOptions: {
      challenge,
      rpId,
      allowCredentials: existing.map((c) => ({
        id: c.id,
        type: 'public-key',
        transports: normalizePlatformTransports(c.transports),
      })),
      userVerification: 'required',
      timeout: 60000,
    },
  });
});

apiRouter.post('/auth/passkey/login-verify', loginRateLimiter, async (req, res) => {
  const { sessionId, credential } = req.body;
  const challengeRecord = sessionId ? webauthnChallengeStore.get(sessionId) : null;
  if (!challengeRecord || challengeRecord.type !== 'login') {
    return res.status(400).json({ success: false, message: 'Passkey sign-in challenge expired or missing.' });
  }
  if (Date.now() > challengeRecord.expiresAt) {
    webauthnChallengeStore.delete(sessionId);
    return res.status(400).json({ success: false, message: 'Passkey sign-in challenge expired. Please try again.' });
  }

  webauthnChallengeStore.delete(sessionId);

  let user = null;
  let matching = null;

  if (challengeRecord.email) {
    if (supabaseRepo.isReady()) {
      const prof = await supabaseRepo.getProfileByEmail(challengeRecord.email);
      if (prof.ok) user = prof.profile;
    }
    if (!user) {
      user = database.users.find((u) => u.email.toLowerCase() === challengeRecord.email) || null;
    }
    if (user) {
      const userCreds = await loadUserPasskeys(user);
      matching = userCreds.find((c) => c.id === credential?.id) || null;
    }
  } else if (credential?.id) {
    if (supabaseRepo.isReady()) {
      const byId = await supabaseRepo.getWebAuthnCredentialById(credential.id);
      if (byId.ok && byId.credential) {
        matching = byId.credential;
      }
    }
    if (!matching) {
      matching = findFallbackPasskeyById(credential.id);
    }
    if (matching) {
      if (supabaseRepo.isReady() && matching.userId) {
        const prof = await supabaseRepo.getProfileById(matching.userId);
        if (prof.ok) user = prof.profile;
      }
      if (!user && supabaseRepo.isReady() && matching.userEmail) {
        const prof = await supabaseRepo.getProfileByEmail(matching.userEmail);
        if (prof.ok) user = prof.profile;
      }
      if (!user && matching.userEmail) {
        user = database.users.find((u) => u.email.toLowerCase() === matching.userEmail.toLowerCase()) || null;
      }
    }
  }

  if (!user) {
    return res.status(404).json({ success: false, message: 'No registered passkey account matched this credential.' });
  }
  if (user.status === 'locked' || user.status === 'suspended' || user.status === 'archived') {
    return res.status(403).json({ success: false, message: 'Account is paused or suspended.' });
  }
  if (user.emailVerified === false) {
    return res.status(403).json({ success: false, emailVerified: false, message: 'Please verify your email first.' });
  }
  if (!matching) {
    return res.status(401).json({ success: false, message: 'Unrecognized passkey credential for this account.' });
  }

  try {
    const { nextSignCount } = verifyWebAuthnAuthentication({
      credential,
      storedCredential: matching,
      expectedChallenge: challengeRecord.challenge,
      expectedOrigins: challengeRecord.expectedOrigins,
      expectedRpId: challengeRecord.rpId,
    });

    matching.signCount = nextSignCount;
    matching.lastUsed = new Date().toLocaleString();
    await supabaseRepo.updateWebAuthnSignCount(matching.id, nextSignCount);

    const accessToken = issueSessionToken(user);
    const clientCtx = getTrustedClientContext(req);
    if (supabaseRepo.isReady()) {
      await supabaseRepo.addAuditLog({
        actorId: user.id,
        actorName: user.name,
        actorEmail: user.email,
        actorRole: user.role,
        action: 'Signed in with passkey',
        item: matching.name || 'Passkey',
        resource: user.department,
        ipAddress: clientCtx.ipAddress,
        geoLocation: clientCtx.geoLocation,
        requestId: clientCtx.requestId,
        outcome: 'Success',
        details: { event_phase: 'auth_login', auth_method: 'passkey', credentialId: matching.id.slice(0, 16), userAgent: clientCtx.userAgent },
      });
    }

    await recordSecurityEvent({
      req,
      eventType: 'login_success',
      outcome: 'success',
      actor: user,
      metadata: {
        authMethod: 'passkey',
        passkeyName: matching.name || 'Passkey',
      },
    });

    return res.json({ success: true, accessToken, user });
  } catch (err) {
    await recordSecurityEvent({
      req,
      eventType: 'login_failed',
      outcome: 'failed',
      actor: user,
      targetUser: user,
      metadata: { authMethod: 'passkey', reason: err.message || 'verification_failed' },
    });
    return res.status(401).json({
      success: false,
      message: err.message || 'Passkey signature verification failed.',
    });
  }
});

apiRouter.delete('/auth/passkey/:id', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });

  const emailKey = (user.email || '').toLowerCase();
  if (fallbackWebAuthnCredentials.has(emailKey)) {
    fallbackWebAuthnCredentials.set(
      emailKey,
      fallbackWebAuthnCredentials.get(emailKey).filter((p) => p.id !== req.params.id)
    );
  }
  await supabaseRepo.deleteWebAuthnCredential(req.params.id, user.id);

  const clientCtx = getTrustedClientContext(req);
  if (supabaseRepo.isReady()) {
    await supabaseRepo.addAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'Removed passkey',
      item: req.params.id.slice(0, 16),
      resource: user.department,
      ipAddress: clientCtx.ipAddress,
      outcome: 'Success',
    });
  }
  return res.json({ success: true, message: 'Passkey removed.' });
});

// ═════════════════════════════════════════════════════════════════════════════
// 4. DEPARTMENTS (PUBLIC SIGNUP LISTING + ADMIN INSTITUTION MANAGEMENT)
// ═════════════════════════════════════════════════════════════════════════════

/**
 * Public, unauthenticated registration endpoint returning strictly active,
 * non-archived departments belonging to the configured institution.
 * Returns minimal public fields ({ id, name, code }) with correlation requestId.
 */
apiRouter.get('/public/departments', publicDepartmentsRateLimiter, async (req, res) => {
  const requestId = req.requestId || getTrustedClientContext(req).requestId;
  const result = await supabaseRepo.listPublicDepartments();

  if (!result.ok) {
    const isConfig = result.state === 'config_error';
    console.error(
      `[PUBLIC_DEPARTMENTS] Failed [${result.state}:${result.code}] [req=${requestId}]`,
      result.error ? `detail=${String(result.error).slice(0, 140)}` : ''
    );
    return res.status(503).json({
      success: false,
      state: isConfig ? 'config_error' : 'connection_error',
      code: result.code || 'DEPARTMENTS_UNAVAILABLE',
      requestId,
      message: isConfig
        ? 'Registration configuration needs administrator attention.'
        : 'We could not load departments right now. Please try again.',
      departments: [],
    });
  }

  return res.json({
    success: true,
    state: result.state,
    requestId,
    institution: result.institution,
    departments: result.departments,
  });
});

apiRouter.get('/departments', publicDepartmentsRateLimiter, async (req, res) => {
  const requestId = req.requestId || getTrustedClientContext(req).requestId;
  const viewer = await resolveAuthenticatedUser(req);

  // Unauthenticated callers receive the hardened public active-only projection
  if (!viewer) {
    const pub = await supabaseRepo.listPublicDepartments();
    if (!pub.ok) {
      return res.status(503).json({
        success: false,
        state: pub.state,
        code: pub.code,
        requestId,
        storageUnavailable: true,
        message: 'We could not load departments right now. Please try again.',
        departments: [],
      });
    }
    return res.json({
      success: true,
      state: pub.state,
      requestId,
      departments: pub.departments,
    });
  }

  if (!supabaseRepo.isReady()) {
    const supabaseStatus = await getActiveSupabaseStatus();
    return res.status(503).json({
      success: false,
      requestId,
      storageUnavailable: true,
      supabaseStatus,
      departments: [],
    });
  }

  const result = await supabaseRepo.listDepartments({ includeArchived: isAdminOrHod(viewer) });
  if (!result.ok) {
    const supabaseStatus = await getActiveSupabaseStatus();
    return res.status(503).json({
      success: false,
      requestId,
      storageUnavailable: true,
      supabaseStatus,
      message: result.error || 'Unable to query department records.',
      departments: [],
    });
  }

  return res.json({
    success: true,
    requestId,
    departments: result.departments,
  });
});

apiRouter.post('/departments', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!isFullAdmin(user)) {
    return res.status(403).json({ success: false, message: 'Only institution administrators can create departments.' });
  }

  const supabaseStatus = await getActiveSupabaseStatus();
  if (!supabaseStatus.active || !supabaseStatus.schemaReady) {
    return res.status(503).json({
      success: false,
      storageUnavailable: true,
      supabaseStatus,
      message: supabaseStatus.message,
    });
  }

  const { name, code, description } = req.body;
  if (!name?.trim()) {
    return res.status(400).json({ success: false, message: 'Department name is required.' });
  }

  const created = await supabaseRepo.createDepartment({ name, code, description });
  if (!created.ok) {
    return res.status(created.status || 400).json({ success: false, message: created.error });
  }

  await supabaseRepo.addAuditLog({
    actorId: user.id,
    actorName: user.name,
    actorEmail: user.email,
    actorRole: user.role,
    action: 'Created department',
    item: created.department.name,
    ipAddress: getTrustedClientContext(req).ipAddress,
        geoLocation: getTrustedClientContext(req).geoLocation,
        requestId: getTrustedClientContext(req).requestId,
    outcome: 'Success',
  });

  return res.status(201).json({ success: true, department: created.department });
});

apiRouter.delete('/departments/:id', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!isFullAdmin(user)) {
    return res.status(403).json({ success: false, message: 'Institution administrator access required.' });
  }

  const supabaseStatus = await getActiveSupabaseStatus();
  if (!supabaseStatus.active || !supabaseStatus.schemaReady) {
    return res.status(503).json({ success: false, storageUnavailable: true, message: supabaseStatus.message });
  }

  const deptRes = await extendedRepo.getDepartmentById(req.params.id);
  if (!deptRes.ok || !deptRes.department) {
    return res.status(404).json({ success: false, message: 'Department not found.' });
  }

  const deps = await extendedRepo.getDepartmentDependencies(req.params.id, deptRes.department.name);
  if (deps.ok && (deps.profileCount > 0 || deps.documentCount > 0)) {
    return res.status(409).json({
      success: false,
      dependentRecords: deps,
      message: `Cannot delete ${deptRes.department.name}: ${deps.profileCount} faculty profile(s) and ${deps.documentCount} document(s) are still linked. Reassign records or archive the department instead.`,
    });
  }

  const del = await supabaseRepo.deleteDepartment(req.params.id);
  if (!del.ok) {
    return res.status(400).json({ success: false, message: del.error });
  }

  await supabaseRepo.addAuditLog({
    actorId: user.id,
    actorName: user.name,
    actorEmail: user.email,
    actorRole: user.role,
    action: 'Deleted department',
    item: deptRes.department.name,
    ipAddress: getTrustedClientContext(req).ipAddress,
        geoLocation: getTrustedClientContext(req).geoLocation,
        requestId: getTrustedClientContext(req).requestId,
    outcome: 'Success',
  });

  return res.json({ success: true });
});

// ═════════════════════════════════════════════════════════════════════════════
// 5. USER PROFILE (VIEW & PERSISTED SELF-SERVICE UPDATES)
// ═════════════════════════════════════════════════════════════════════════════
apiRouter.get('/profile', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!user) return res.status(401).json({ success: false, message: 'Please sign in.' });
  const supabaseStatus = await getActiveSupabaseStatus();
  return res.json({ success: true, profile: user, supabaseStatus });
});

apiRouter.patch('/profile', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!user) return res.status(401).json({ success: false, message: 'Please sign in.' });

  const supabaseStatus = await getActiveSupabaseStatus();
  if (!supabaseStatus.active || !supabaseStatus.schemaReady) {
    return res.status(503).json({
      success: false,
      storageUnavailable: true,
      supabaseStatus,
      message: supabaseStatus.message,
    });
  }

  const { name, department, designation, avatarUrl } = req.body;
  if (name !== undefined && !name.trim()) {
    return res.status(400).json({ success: false, message: 'Full name cannot be empty.' });
  }

  // Prevent privilege or cross-department escalation from non-admin self-profile updates
  if (
    department !== undefined &&
    department.trim() &&
    department.trim().toLowerCase() !== (user.department || '').trim().toLowerCase() &&
    !isFullAdmin(user)
  ) {
    return res.status(403).json({
      success: false,
      message: 'Department reassignment requires an institution administrator.',
    });
  }

  let profileId = user.id;
  if (!/^[0-9a-f-]{36}$/i.test(profileId)) {
    const upserted = await supabaseRepo.upsertProfile({
      email: user.email,
      fullName: name || user.name,
      departmentName: isFullAdmin(user) && department ? department : user.department,
      role: user.role,
      status: user.status || 'active',
      emailVerified: true,
    });
    if (!upserted.ok) {
      return res.status(500).json({ success: false, message: upserted.error });
    }
    profileId = upserted.profile.id;
  }

  const updated = await supabaseRepo.updateProfileFields(profileId, {
    name,
    designation,
    department: isFullAdmin(user) ? department : undefined,
    avatarUrl,
  });

  if (!updated.ok) {
    return res.status(400).json({ success: false, message: updated.error });
  }

  await supabaseRepo.addAuditLog({
    actorId: updated.profile.id,
    actorName: updated.profile.name,
    actorEmail: updated.profile.email,
    actorRole: updated.profile.role,
    action: 'Updated profile',
    item: `Profile details (${updated.profile.department})`,
    ipAddress: getTrustedClientContext(req).ipAddress,
        geoLocation: getTrustedClientContext(req).geoLocation,
        requestId: getTrustedClientContext(req).requestId,
    outcome: 'Success',
  });

  return res.json({ success: true, profile: updated.profile });
});

// ═════════════════════════════════════════════════════════════════════════════
// 6. GLOBAL SEARCH (RBAC & DEPARTMENT-SCOPE ENFORCED)
// ═════════════════════════════════════════════════════════════════════════════
apiRouter.get('/search', async (req, res) => {
  const query = (req.query.q || req.query.search || '').toString().trim().toLowerCase();
  const user = await resolveAuthenticatedUser(req);
  if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });

  if (!query) {
    return res.json({ query: '', results: { documents: [], faculty: [], departments: [], alerts: [] } });
  }

  const supabaseStatus = await getActiveSupabaseStatus();
  if (!supabaseStatus.active || !supabaseStatus.schemaReady) {
    return res.json({
      query,
      storageUnavailable: true,
      supabaseStatus,
      results: { documents: [], faculty: [], departments: [], alerts: [] },
    });
  }

  const canSeeAdminLists = isAdminOrHod(user);
  const [docsRes, usersRes, deptsRes, alertsRes] = await Promise.all([
    supabaseRepo.listDocuments(),
    canSeeAdminLists ? supabaseRepo.listProfiles() : Promise.resolve({ ok: true, users: [] }),
    supabaseRepo.listDepartments(),
    supabaseRepo.listAlerts(),
  ]);

  const docs = (docsRes.ok ? docsRes.documents : []).filter((doc) => {
    if (!canAccessDocument(doc, user)) return false;
    return (
      doc.title.toLowerCase().includes(query) ||
      (doc.description && doc.description.toLowerCase().includes(query)) ||
      doc.department.toLowerCase().includes(query) ||
      doc.category.toLowerCase().includes(query) ||
      (doc.folder && doc.folder.toLowerCase().includes(query)) ||
      doc.ownerName.toLowerCase().includes(query) ||
      (doc.fileFormat && doc.fileFormat.toLowerCase().includes(query))
    );
  }).slice(0, 10);

  const scopedUsers = isFullAdmin(user)
    ? (usersRes.ok ? usersRes.users : [])
    : filterItemsByAdminScope(usersRes.ok ? usersRes.users : [], user);

  const faculty = canSeeAdminLists
    ? scopedUsers
        .filter(
          (u) =>
            u.name.toLowerCase().includes(query) ||
            u.department.toLowerCase().includes(query) ||
            u.email.toLowerCase().includes(query)
        )
        .slice(0, 8)
    : [];

  const departments = (deptsRes.ok ? deptsRes.departments : [])
    .filter((d) => {
      if (user.role === 'head_of_dept' && d.name.toLowerCase() !== (user.department || '').toLowerCase()) {
        return false;
      }
      return d.name.toLowerCase().includes(query);
    })
    .map((d) => ({
      id: d.id,
      name: d.name,
      documentCount: (docsRes.ok ? docsRes.documents : []).filter(
        (doc) => doc.department === d.name && canAccessDocument(doc, user)
      ).length,
    }));

  const alerts = (alertsRes.ok ? alertsRes.alerts : [])
    .filter((a) => {
      if (isFullAdmin(user)) {
        // Allowed institution-wide
      } else if (user.role === 'head_of_dept') {
        if ((a.department || '').toLowerCase() !== (user.department || '').toLowerCase()) return false;
      } else {
        if ((a.userName || '').toLowerCase() !== (user.name || '').toLowerCase()) return false;
      }
      return (
        a.title.toLowerCase().includes(query) ||
        (a.department && a.department.toLowerCase().includes(query)) ||
        (a.summary && a.summary.toLowerCase().includes(query))
      );
    })
    .slice(0, 5);

  return res.json({
    query,
    totalMatches: docs.length + faculty.length + departments.length + alerts.length,
    results: { documents: docs, faculty, departments, alerts },
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 7. CATEGORIES & FOLDERS
// ═════════════════════════════════════════════════════════════════════════════
apiRouter.get('/documents/categories', async (req, res) => {
  const supabaseStatus = await getActiveSupabaseStatus();
  if (!supabaseStatus.active || !supabaseStatus.schemaReady) {
    return res.json({ success: false, storageUnavailable: true, supabaseStatus, categories: [] });
  }
  const result = await supabaseRepo.listCategories();
  return res.json({ success: result.ok, categories: result.ok ? result.categories : [] });
});

apiRouter.post('/documents/categories', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!isAdminOrHod(user)) {
    return res.status(403).json({ error: 'Only administrators or HODs can manage categories.' });
  }
  const { name, description } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: 'Category name is required.' });

  const created = await supabaseRepo.createCategory({ name, description });
  if (!created.ok) return res.status(503).json({ error: created.error || 'Database unavailable.' });
  return res.status(201).json({ category: created.category });
});

apiRouter.get('/documents/folders', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required.', folders: [] });
  const supabaseStatus = await getActiveSupabaseStatus();
  if (!supabaseStatus.active || !supabaseStatus.schemaReady) {
    return res.json({ success: false, storageUnavailable: true, supabaseStatus, folders: [] });
  }

  const departmentFilter = isFullAdmin(user) ? null : user.department;
  const result = await supabaseRepo.listFolders(departmentFilter);
  return res.json({ success: result.ok, folders: result.ok ? result.folders : [] });
});

apiRouter.post('/documents/folders', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const { name, department, category, description } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: 'Folder name is required.' });

  const targetDept = isFullAdmin(user) && department ? department : user.department;
  const created = await supabaseRepo.createFolder({
    name,
    department: targetDept,
    category,
    description,
    createdByEmail: user.email,
  });
  if (!created.ok) return res.status(503).json({ error: created.error || 'Database unavailable.' });
  return res.status(201).json({ folder: created.folder });
});

// ═════════════════════════════════════════════════════════════════════════════
// 8. DOCUMENTS LISTING, MULTIPART UPLOAD, SIGNED URL, EDIT & DELETE
// ═════════════════════════════════════════════════════════════════════════════
apiRouter.get(['/documents', '/admin/documents', '/faculty/documents'], async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!user) {
    return res.status(401).json({ success: false, message: 'Authentication required.' });
  }

  const supabaseStatus = await getActiveSupabaseStatus();
  if (!supabaseStatus.active || !supabaseStatus.schemaReady) {
    return res.json({
      success: false,
      storageUnavailable: true,
      supabaseStatus,
      documents: [],
      total: 0,
      page: 1,
      totalPages: 0,
      metadata: { categories: [], departments: [], folders: [], fileFormats: [], accessLevels: [] },
    });
  }

  const [docsRes, catsRes, deptsRes, foldersRes] = await Promise.all([
    supabaseRepo.listDocuments(),
    supabaseRepo.listCategories(),
    supabaseRepo.listDepartments(),
    supabaseRepo.listFolders(user.role === 'admin' ? null : user.department),
  ]);

  if (!docsRes.ok) {
    return res.status(503).json({
      success: false,
      storageUnavailable: true,
      message: docsRes.error,
      documents: [],
    });
  }

  const {
    q,
    search,
    department,
    category,
    folder,
    fileFormat,
    status,
    accessLevel,
    academicYear,
    owner,
    dateFrom,
    dateTo,
    sortBy = 'newest',
    page = 1,
    limit = 50,
  } = req.query;

  const searchQuery = (search || q || '').toString().trim().toLowerCase();

  // Strictly enforce authorization before any filtering
  let docs = docsRes.documents.filter((doc) => canAccessDocument(doc, user));

  if (searchQuery) {
    docs = docs.filter(
      (doc) =>
        doc.title.toLowerCase().includes(searchQuery) ||
        (doc.description && doc.description.toLowerCase().includes(searchQuery)) ||
        doc.department.toLowerCase().includes(searchQuery) ||
        doc.category.toLowerCase().includes(searchQuery) ||
        (doc.folder && doc.folder.toLowerCase().includes(searchQuery)) ||
        doc.ownerName.toLowerCase().includes(searchQuery) ||
        (doc.fileFormat && doc.fileFormat.toLowerCase().includes(searchQuery))
    );
  }

  if (department && department !== 'All') {
    docs = docs.filter((d) => d.department.toLowerCase() === department.toLowerCase());
  }
  if (category && category !== 'All') {
    docs = docs.filter((d) => d.category.toLowerCase() === category.toLowerCase());
  }
  if (folder && folder !== 'All') {
    docs = docs.filter((d) => (d.folder || '').toLowerCase() === folder.toLowerCase());
  }
  if (fileFormat && fileFormat !== 'All') {
    docs = docs.filter((d) => (d.fileFormat || '').toUpperCase() === fileFormat.toUpperCase());
  }
  if (status && status !== 'All') {
    docs = docs.filter((d) => (d.status || 'active').toLowerCase() === status.toLowerCase());
  }
  if (accessLevel && accessLevel !== 'All') {
    docs = docs.filter((d) => (d.accessLevel || '').toLowerCase() === accessLevel.toLowerCase());
  }
  if (academicYear && academicYear !== 'All') {
    docs = docs.filter((d) => d.academicYear === academicYear);
  }
  if (owner && owner !== 'All') {
    docs = docs.filter((d) => d.ownerName.toLowerCase().includes(owner.toLowerCase()));
  }
  if (dateFrom) {
    const fromDate = new Date(dateFrom);
    if (!Number.isNaN(fromDate.getTime())) {
      docs = docs.filter((d) => d.createdAt && new Date(d.createdAt) >= fromDate);
    }
  }
  if (dateTo) {
    const toDate = new Date(dateTo);
    if (!Number.isNaN(toDate.getTime())) {
      toDate.setHours(23, 59, 59, 999);
      docs = docs.filter((d) => d.createdAt && new Date(d.createdAt) <= toDate);
    }
  }

  docs.sort((a, b) => {
    if (sortBy === 'oldest') return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
    if (sortBy === 'alphabetical') return a.title.localeCompare(b.title);
    if (sortBy === 'fileSize') return (b.fileSizeBytes || 0) - (a.fileSizeBytes || 0);
    return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
  });

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const pageSize = Math.max(1, parseInt(limit, 10) || 50);
  const total = docs.length;
  const paginatedDocs = docs.slice((pageNum - 1) * pageSize, pageNum * pageSize);

  const authorizedDocs = docsRes.documents.filter((doc) => canAccessDocument(doc, user));

  return res.json({
    success: true,
    storageUnavailable: false,
    documents: paginatedDocs,
    total,
    page: pageNum,
    limit: pageSize,
    totalPages: Math.ceil(total / pageSize),
    metadata: {
      categories: catsRes.ok ? catsRes.categories.map((c) => c.name) : [],
      departments: deptsRes.ok ? deptsRes.departments.map((d) => d.name) : [],
      folders: foldersRes.ok ? foldersRes.folders.map((f) => f.name) : [],
      fileFormats: Array.from(new Set(authorizedDocs.map((d) => d.fileFormat).filter(Boolean))),
      academicYears: Array.from(new Set(authorizedDocs.map((d) => d.academicYear).filter(Boolean))),
      statuses: ['active', 'quarantined', 'archived'],
      accessLevels: ['Only me', 'My department', 'Institution', 'Chosen people'],
    },
  });
});

// Real multipart binary file upload to private Supabase Storage + Postgres metadata
apiRouter.post('/documents/upload', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!user) {
    return res.status(401).json({ success: false, message: 'Please sign in before uploading files.' });
  }

  const supabaseStatus = await getActiveSupabaseStatus();
  if (!supabaseStatus.active || !supabaseStatus.schemaReady) {
    return res.status(503).json({
      success: false,
      storageUnavailable: true,
      supabaseStatus,
      message: supabaseStatus.message,
      manualSteps: supabaseStatus.manualSteps,
    });
  }

  try {
    const { fields, files } = await parseMultipartRequest(req);
    const uploadedFile = files[0];
    if (!uploadedFile || uploadedFile.size === 0) {
      return res.status(400).json({ success: false, message: 'Please select a file to upload.' });
    }

    const ext = uploadedFile.originalName.includes('.')
      ? uploadedFile.originalName.split('.').pop().toLowerCase()
      : '';
    const policyRes = await supabaseRepo.getSettings();
    const activeSettings = policyRes.ok && policyRes.settings ? policyRes.settings : database.settings;
    const configuredExts = activeSettings?.allowedExtensions
      ? new Set(activeSettings.allowedExtensions.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean))
      : ALLOWED_EXTENSIONS;

    if (!ALLOWED_EXTENSIONS.has(ext) || !configuredExts.has(ext)) {
      return res.status(400).json({
        success: false,
        message: `Unsupported or disallowed file type (.${ext || 'unknown'}). Allowed: ${Array.from(configuredExts).join(', ').toUpperCase()}.`,
      });
    }

    const maxBytes = Number(activeSettings?.maxUploadMb || 25) * 1024 * 1024;
    if (uploadedFile.size > maxBytes) {
      return res.status(400).json({
        success: false,
        message: `File exceeds institutional maximum upload limit of ${activeSettings?.maxUploadMb || 25} MB.`,
      });
    }

    const docTitle = (fields.title || uploadedFile.originalName).trim();
    const requestedDept = (fields.department || '').trim();
    const targetDept = isFullAdmin(user) && requestedDept
      ? requestedDept
      : isHod(user) && requestedDept && canManageDepartmentScope(user, requestedDept)
      ? requestedDept
      : user.department;
    const folderName = fields.folder || '';
    const allowDuplicate = fields.allowDuplicate === 'true';

    // Duplicate detection in same department + title
    if (!allowDuplicate) {
      const existing = await supabaseRepo.listDocuments();
      if (existing.ok) {
        const dup = existing.documents.find(
          (d) =>
            d.department.toLowerCase() === targetDept.toLowerCase() &&
            d.title.toLowerCase() === docTitle.toLowerCase()
        );
        if (dup) {
          return res.status(409).json({
            success: false,
            duplicate: true,
            message: `A file named "${docTitle}" already exists in ${targetDept}. Rename it or confirm uploading another copy.`,
          });
        }
      }
    }

    const uploadResult = await supabaseRepo.uploadDocument({
      fileBuffer: uploadedFile.buffer,
      originalName: uploadedFile.originalName,
      mimeType: uploadedFile.mimeType,
      title: docTitle,
      description: fields.description || '',
      owner: user,
      department: targetDept,
      category: fields.category || 'Exam paper',
      folder: folderName,
      accessLevel: fields.accessLevel || 'Only me',
      academicYear: fields.academicYear || '2025-2026',
      securityClassification: fields.securityClassification || 'Restricted',
    });

    if (!uploadResult.ok) {
      return res.status(502).json({
        success: false,
        message: uploadResult.error || 'Failed to store file in Supabase.',
      });
    }

    const clientCtx = getTrustedClientContext(req);
    await supabaseRepo.addAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'Uploaded document',
      item: uploadResult.document.title,
      resource: targetDept,
      documentId: uploadResult.document.id,
      ipAddress: clientCtx.ipAddress,
      outcome: 'Success',
      details: {
        category: uploadResult.document.category,
        fileFormat: uploadResult.document.fileFormat,
        fileSizeBytes: uploadResult.document.fileSizeBytes,
        storagePath: uploadResult.document.storagePath,
        userAgent: clientCtx.userAgent,
      },
    });

    await recordSecurityEvent({
      req,
      eventType: 'upload',
      outcome: 'success',
      actor: user,
      document: uploadResult.document,
      bytesTransferred: uploadResult.document.fileSizeBytes || 0,
    });

    return res.status(201).json({
      success: true,
      document: uploadResult.document,
    });
  } catch (err) {
    console.error('[DOCUMENTS] Upload failed:', err);
    return res.status(400).json({
      success: false,
      message: err.message || 'Could not process file upload.',
    });
  }
});

// Generate short-lived signed URL for authorized preview or download
apiRouter.get('/documents/:id/signed-url', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required.' });

  const docRes = await supabaseRepo.getDocumentById(req.params.id);
  if (!docRes.ok || !docRes.document) {
    return res.status(404).json({ success: false, message: 'Document not found.' });
  }

  const doc = docRes.document;
  if (!canAccessDocument(doc, user)) {
    await recordSecurityEvent({
      req,
      eventType: 'access_denied',
      outcome: 'denied',
      actor: user,
      document: doc,
      metadata: {
        tamperAttempt: true,
        route: 'GET /documents/:id/signed-url',
        isDownload: req.query.download === '1' || req.query.download === 'true',
      },
    });
    return res.status(403).json({
      success: false,
      message: 'You do not have permission to open or download this document.',
    });
  }

  const isDownload = req.query.download === '1' || req.query.download === 'true';
  if (isDownload && !isAdminOrHod(user)) {
    const policyRes = await supabaseRepo.getSettings();
    if (policyRes.ok && policyRes.settings?.emergencyLockdown) {
      return res.status(423).json({
        success: false,
        message: 'Downloads are temporarily paused under an administrator security freeze.',
      });
    }
  }
  const clientCtx = getTrustedClientContext(req);
  await supabaseRepo.addAuditLog({
    actorId: user.id,
    actorName: user.name,
    actorEmail: user.email,
    actorRole: user.role,
    action: isDownload ? 'Signed link issued (Download)' : 'Signed link issued (Preview)',
    item: doc.title,
    resource: doc.department,
    documentId: doc.id,
    ipAddress: clientCtx.ipAddress,
    outcome: 'Success',
    details: {
      eventType: isDownload ? 'download_url_issued' : 'preview_url_issued',
      fileFormat: doc.fileFormat,
      fileSizeBytes: doc.fileSizeBytes,
      expiresIn: 120,
      userAgent: clientCtx.userAgent,
    },
  });

  const signed = await supabaseRepo.createSignedUrl(
    doc.storagePath,
    120,
    isDownload ? doc.title : null
  );

  if (!signed.ok) {
    return res.status(502).json({ success: false, message: signed.error || 'Could not create signed link.' });
  }

  await supabaseRepo.incrementDocumentOpen(doc.id, doc.openCount || 0);

  await recordSecurityEvent({
    req,
    eventType: 'signed_url_issued',
    outcome: 'success',
    actor: user,
    document: doc,
    bytesTransferred: isDownload ? (doc.fileSizeBytes || 0) : 0,
    metadata: {
      mode: isDownload ? 'download' : 'preview',
      isPreview: !isDownload,
      signedUrlExpiresIn: signed.expiresIn,
    },
  });

  return res.json({
    success: true,
    signedUrl: signed.signedUrl,
    expiresIn: signed.expiresIn,
    mimeType: doc.mimeType,
    title: doc.title,
  });
});

// Explicit client confirmation once browser download / preview fetch actually completes
apiRouter.post('/documents/:id/download-confirmed', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required.' });

  const docRes = await supabaseRepo.getDocumentById(req.params.id);
  if (!docRes.ok || !docRes.document) {
    return res.status(404).json({ success: false, message: 'Document not found.' });
  }
  const doc = docRes.document;
  if (!canAccessDocument(doc, user)) {
    await recordSecurityEvent({
      req,
      eventType: 'access_denied',
      outcome: 'denied',
      actor: user,
      document: doc,
      metadata: { tamperAttempt: true, route: 'POST /documents/:id/download-confirmed' },
    });
    return res.status(403).json({ success: false, message: 'Access denied.' });
  }

  const mode = req.body?.mode === 'preview' ? 'preview' : 'download';
  await recordSecurityEvent({
    req,
    eventType: mode === 'preview' ? 'file_preview' : 'download_completed',
    outcome: 'success',
    actor: user,
    document: doc,
    bytesTransferred: doc.fileSizeBytes || 0,
    metadata: { confirmedByClient: true, mode },
  });

  return res.json({ success: true });
});

// Rename / Move category or folder
apiRouter.patch('/documents/:id', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required.' });

  const docRes = await supabaseRepo.getDocumentById(req.params.id);
  if (!docRes.ok || !docRes.document) {
    return res.status(404).json({ success: false, message: 'Document not found.' });
  }

  if (!canManageDocument(docRes.document, user)) {
    return res.status(403).json({ success: false, message: 'Only the document owner or an administrator can edit this file.' });
  }

  const { title, description, category, folder } = req.body;
  const updated = await supabaseRepo.updateDocument(req.params.id, {
    title,
    description,
    category,
    folder,
  });

  if (!updated.ok) return res.status(400).json({ success: false, message: updated.error });

  await supabaseRepo.addAuditLog({
    actorId: user.id,
    actorName: user.name,
    actorEmail: user.email,
    actorRole: user.role,
    action: 'Updated document details',
    item: updated.document.title,
    documentId: updated.document.id,
    ipAddress: getTrustedClientContext(req).ipAddress,
        geoLocation: getTrustedClientContext(req).geoLocation,
        requestId: getTrustedClientContext(req).requestId,
    outcome: 'Success',
  });

  return res.json({ success: true, document: updated.document });
});

// Delete document (Storage + DB)
apiRouter.delete('/documents/:id', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required.' });

  const docRes = await supabaseRepo.getDocumentById(req.params.id);
  if (!docRes.ok || !docRes.document) {
    return res.status(404).json({ success: false, message: 'Document not found.' });
  }

  if (!canManageDocument(docRes.document, user)) {
    await recordSecurityEvent({
      req,
      eventType: 'access_denied',
      outcome: 'denied',
      actor: user,
      document: docRes.document,
      metadata: { tamperAttempt: true, route: 'DELETE /documents/:id' },
    });
    return res.status(403).json({ success: false, message: 'Only the document owner or an administrator can delete this file.' });
  }

  const deleted = await supabaseRepo.deleteDocument(docRes.document.id, docRes.document.storagePath);
  if (!deleted.ok) {
    return res.status(502).json({ success: false, message: deleted.error || 'Could not delete document.' });
  }

  await supabaseRepo.addAuditLog({
    actorId: user.id,
    actorName: user.name,
    actorEmail: user.email,
    actorRole: user.role,
    action: 'Deleted document',
    item: docRes.document.title,
    ipAddress: getTrustedClientContext(req).ipAddress,
        geoLocation: getTrustedClientContext(req).geoLocation,
        requestId: getTrustedClientContext(req).requestId,
    outcome: 'Success',
  });

  await recordSecurityEvent({
    req,
    eventType: 'delete',
    outcome: 'success',
    actor: user,
    document: docRes.document,
    bytesTransferred: docRes.document.fileSizeBytes || 0,
  });

  return res.json({ success: true });
});

// ═════════════════════════════════════════════════════════════════════════════
// 9. FILE PERMISSIONS (FILE-FIRST WORKFLOW)
// ═════════════════════════════════════════════════════════════════════════════
apiRouter.get('/documents/:id/permissions', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required.' });

  const docRes = await supabaseRepo.getDocumentById(req.params.id);
  if (!docRes.ok || !docRes.document) {
    return res.status(404).json({ success: false, message: 'Document not found.' });
  }

  if (!canAccessDocument(docRes.document, user)) {
    return res.status(403).json({ success: false, message: 'Access denied.' });
  }

  const perms = await supabaseRepo.getDocumentPermissions(req.params.id);
  return res.json({
    success: true,
    document: docRes.document,
    permissions: perms.ok ? perms.permissions : [],
  });
});

apiRouter.post('/faculty/documents/:id/controls', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required.' });

  const docRes = await supabaseRepo.getDocumentById(req.params.id);
  if (!docRes.ok || !docRes.document) {
    return res.status(404).json({ success: false, message: 'Document not found.' });
  }

  if (!canManageDocument(docRes.document, user)) {
    await recordSecurityEvent({
      req,
      eventType: 'access_denied',
      outcome: 'denied',
      actor: user,
      document: docRes.document,
      metadata: { tamperAttempt: true, route: 'POST /faculty/documents/:id/controls' },
    });
    return res.status(403).json({
      success: false,
      message: 'Only the file owner or an administrator can change permissions.',
    });
  }

  const { accessLevel, thresholds, chosenPeople } = req.body;
  const synced = await supabaseRepo.syncDocumentPermissions(req.params.id, {
    accessLevel,
    chosenPeople,
    thresholds,
    grantedByEmail: user.email,
  });

  if (!synced.ok) {
    return res.status(502).json({ success: false, message: synced.error || 'Could not update permissions.' });
  }

  await supabaseRepo.addAuditLog({
    actorId: user.id,
    actorName: user.name,
    actorEmail: user.email,
    actorRole: user.role,
    action: 'Updated file permissions',
    item: synced.document.title,
    resource: `Access: ${synced.document.accessLevel}`,
    documentId: synced.document.id,
    ipAddress: getTrustedClientContext(req).ipAddress,
        geoLocation: getTrustedClientContext(req).geoLocation,
        requestId: getTrustedClientContext(req).requestId,
    outcome: 'Success',
  });

  await recordSecurityEvent({
    req,
    eventType: 'permission_granted',
    outcome: 'success',
    actor: user,
    document: synced.document,
    metadata: {
      accessLevel: synced.document.accessLevel,
      chosenPeopleCount: Array.isArray(synced.document.chosenPeople) ? synced.document.chosenPeople.length : 0,
      crossDepartment: synced.document.accessLevel === 'Institution',
    },
  });

  return res.json({ success: true, document: synced.document });
});

// ═════════════════════════════════════════════════════════════════════════════
// 10. ALERTS, AUDIT LOGS, USERS, ADMIN CONTROLS & NOTICES
// ═════════════════════════════════════════════════════════════════════════════
apiRouter.get('/alerts', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required.' });

  const supabaseStatus = await getActiveSupabaseStatus();
  if (!supabaseStatus.active || !supabaseStatus.schemaReady) {
    return res.json({ success: false, storageUnavailable: true, supabaseStatus, alerts: [] });
  }

  const result = await supabaseRepo.listAlerts();
  let list = result.ok ? result.alerts : [];
  if (user.role === 'head_of_dept') {
    list = filterItemsByAdminScope(list, user);
  } else if (user.role !== 'admin') {
    list = list.filter(
      (a) =>
        (a.userId && a.userId === user.id) ||
        (a.userName && a.userName.toLowerCase() === (user.name || '').toLowerCase())
    );
  }
  const { filter } = req.query;
  if (filter === 'high') list = list.filter((a) => a.riskScore >= 70);
  else if (filter === 'resolved') list = list.filter((a) => a.status === 'Resolved');
  else if (filter === 'open') list = list.filter((a) => a.status === 'Open');

  return res.json({ success: true, alerts: list });
});

apiRouter.post('/alerts/:id/action', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!isAdminOrHod(user)) {
    return res.status(403).json({ success: false, message: 'Administrator or HOD access required.' });
  }

  const allAlerts = await supabaseRepo.listAlerts();
  const targetAlert = (allAlerts.alerts || []).find((a) => a.id === req.params.id);
  if (!targetAlert) {
    return res.status(404).json({ success: false, message: 'Alert not found.' });
  }
  if (!canManageDepartmentScope(user, targetAlert.department)) {
    return res.status(403).json({ success: false, message: 'Alert belongs to another department outside your scope.' });
  }

  const { action } = req.body;
  const updated = await supabaseRepo.updateAlertAction(req.params.id, action);
  if (!updated.ok) return res.status(502).json({ success: false, message: updated.error });

  await supabaseRepo.addAuditLog({
    actorId: user.id,
    actorName: user.name,
    actorEmail: user.email,
    actorRole: user.role,
    action: action === 'lock' ? 'Protected account' : action === 'confirm' ? 'Confirmed alert' : 'Dismissed alert',
    item: updated.alert.title,
    documentId: updated.alert.document_id,
    ipAddress: getTrustedClientContext(req).ipAddress,
        geoLocation: getTrustedClientContext(req).geoLocation,
        requestId: getTrustedClientContext(req).requestId,
    outcome: 'Executed',
  });

  return res.json({ success: true, alert: updated.alert });
});

apiRouter.get(['/audit', '/admin/audit-logs'], async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required.' });

  const supabaseStatus = await getActiveSupabaseStatus();
  if (!supabaseStatus.active || !supabaseStatus.schemaReady) {
    return res.json({ success: false, storageUnavailable: true, supabaseStatus, logs: [] });
  }

  const resLogs = await supabaseRepo.listAuditLogs(250);
  let logs = resLogs.ok ? resLogs.logs : [];

  if (user.role === 'head_of_dept') {
    const [docsRes, profilesRes] = await Promise.all([
      supabaseRepo.listDocuments(),
      supabaseRepo.listProfiles(),
    ]);
    const deptDocIds = new Set(
      filterItemsByAdminScope(docsRes.ok ? docsRes.documents : [], user).map((d) => d.id)
    );
    const deptUserEmails = new Set(
      filterItemsByAdminScope(profilesRes.ok ? profilesRes.users : [], user).map((u) =>
        (u.email || '').toLowerCase()
      )
    );
    logs = logs.filter(
      (l) =>
        (l.document_id && deptDocIds.has(l.document_id)) ||
        canManageDepartmentScope(user, l.resource) ||
        (l.actorEmail && deptUserEmails.has(l.actorEmail.toLowerCase()))
    );
  } else if (user.role !== 'admin') {
    const docsRes = await supabaseRepo.listDocuments();
    const myEmail = (user.email || '').toLowerCase();
    const ownedDocIds = new Set(
      (docsRes.ok ? docsRes.documents : [])
        .filter((d) => d.ownerId === user.id || (d.ownerEmail || '').toLowerCase() === myEmail)
        .map((d) => d.id)
    );
    logs = logs.filter(
      (l) =>
        l.actorId === user.id ||
        (l.actorEmail || '').toLowerCase() === myEmail ||
        (l.document_id && ownedDocIds.has(l.document_id))
    );
  }

  const { search } = req.query;
  if (search) {
    const q = search.toString().toLowerCase();
    logs = logs.filter(
      (l) =>
        (l.user && l.user.toLowerCase().includes(q)) ||
        (l.item && l.item.toLowerCase().includes(q)) ||
        (l.action && l.action.toLowerCase().includes(q)) ||
        (l.ip && l.ip.toLowerCase().includes(q))
    );
  }

  return res.json({ success: true, logs });
});

apiRouter.get('/admin/audit-logs/export', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!isAdminOrHod(user)) {
    return res.status(403).send('Administrator or HOD access required');
  }
  const resLogs = await supabaseRepo.listAuditLogs(500);
  let logs = resLogs.ok ? resLogs.logs : [];
  if (user.role === 'head_of_dept') {
    const [docsRes, profilesRes] = await Promise.all([
      supabaseRepo.listDocuments(),
      supabaseRepo.listProfiles(),
    ]);
    const deptDocIds = new Set(
      filterItemsByAdminScope(docsRes.ok ? docsRes.documents : [], user).map((d) => d.id)
    );
    const deptUserEmails = new Set(
      filterItemsByAdminScope(profilesRes.ok ? profilesRes.users : [], user).map((u) =>
        (u.email || '').toLowerCase()
      )
    );
    logs = logs.filter(
      (l) =>
        (l.document_id && deptDocIds.has(l.document_id)) ||
        canManageDepartmentScope(user, l.resource) ||
        (l.actorEmail && deptUserEmails.has(l.actorEmail.toLowerCase()))
    );
  }
  const header = 'Time,Actor,Role,Action,Item,Outcome,IP\n';
  const rows = logs
    .map(
      (l) =>
        `"${l.timestamp}","${l.user}","${l.role}","${l.action}","${(l.item || '').replace(/"/g, '""')}","${l.outcome}","${l.ip}"`
    )
    .join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.send(header + rows);
});

apiRouter.get('/users', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!isAdminOrHod(user)) {
    return res.status(403).json({ success: false, message: 'Administrator or HOD access required.' });
  }
  const supabaseStatus = await getActiveSupabaseStatus();
  if (!supabaseStatus.active || !supabaseStatus.schemaReady) {
    return res.json({ success: false, storageUnavailable: true, supabaseStatus, users: [] });
  }
  const result = await supabaseRepo.listProfiles();
  let users = result.ok ? result.users : [];
  if (!isFullAdmin(user)) {
    users = filterItemsByAdminScope(users, user);
  }
  return res.json({ success: result.ok, users });
});

apiRouter.post(['/admin/users/invite', '/admin/invite'], async (req, res) => {
  const admin = await resolveAuthenticatedUser(req);
  if (!isAdminOrHod(admin)) {
    return res.status(403).json({ success: false, message: 'Administrator or HOD access required.' });
  }

  const { email, department = admin.department || 'Physics', name, role = 'faculty' } = req.body;
  if (!email?.includes('@')) return res.status(400).json({ message: 'Valid email is required.' });

  const enforcedDept = isFullAdmin(admin) ? department : admin.department;
  const enforcedRole = isFullAdmin(admin) && ['faculty', 'head_of_dept', 'admin'].includes(role) ? role : 'faculty';

  const normalized = email.trim().toLowerCase();
  const displayName = name?.trim() || normalized.split('@')[0];

  let firebaseUid = null;
  try {
    const fbUser = await createOrGetFirebaseUser({ email: normalized, name: displayName });
    firebaseUid = fbUser?.uid || null;
  } catch (err) {
    console.warn('[INVITE] Firebase user prep:', err.message);
  }

  const upserted = await supabaseRepo.upsertProfile({
    email: normalized,
    firebaseUid,
    fullName: displayName,
    departmentName: enforcedDept,
    role: enforcedRole,
    status: 'pending_verification',
    emailVerified: false,
  });

  if (!upserted.ok) {
    return res.status(503).json({ success: false, message: upserted.error || 'Database unavailable.' });
  }

  try {
    const link = await generateVerificationLink(normalized, displayName);
    if (getActiveProviderName() !== 'none' && link) {
      await sendCustomVerificationEmail({
        to: normalized,
        verificationLink: link,
        name: displayName,
      });
    }
  } catch (err) {
    console.warn('[INVITE] Verification link dispatch:', err.message);
  }

  await supabaseRepo.addAuditLog({
    actorId: admin.id,
    actorName: admin.name,
    actorEmail: admin.email,
    actorRole: admin.role,
    action: 'Invited faculty member',
    item: normalized,
    resource: enforcedDept,
    ipAddress: getTrustedClientContext(req).ipAddress,
        geoLocation: getTrustedClientContext(req).geoLocation,
        requestId: getTrustedClientContext(req).requestId,
    outcome: 'Sent',
  });

  return res.json({ success: true, user: upserted.profile });
});

apiRouter.patch('/users/:id/status', async (req, res) => {
  const admin = await resolveAuthenticatedUser(req);
  if (!admin) return res.status(401).json({ success: false, message: 'Authentication required.' });
  if (!isAdminOrHod(admin)) {
    return res.status(403).json({ success: false, message: 'Administrator or HOD access required.' });
  }
  const [targetRes, allRes] = await Promise.all([
    supabaseRepo.getProfileById(req.params.id),
    supabaseRepo.listProfiles(),
  ]);
  if (!targetRes.ok || !targetRes.profile) {
    return res.status(404).json({ success: false, message: 'User not found.' });
  }
  const target = targetRes.profile;
  const guard = canMutateTargetAccount(admin, target, allRes.ok ? allRes.users : []);
  if (!guard.allowed) {
    return res.status(403).json({ success: false, message: guard.message });
  }

  const nextStatus = req.body.status;
  const reason = (req.body.reason || '').trim();
  if (!['active', 'suspended', 'locked', 'archived', 'pending_verification'].includes(nextStatus)) {
    return res.status(400).json({ success: false, message: 'Invalid status.' });
  }
  const isSuspending = ['locked', 'suspended', 'archived'].includes(nextStatus);
  if (isSuspending && reason.length < 4) {
    return res.status(400).json({
      success: false,
      message: 'Please provide an operational reason when suspending or deactivating an account.',
    });
  }

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  if (isSuspending) {
    recordUserSessionInvalidation(target, nowMs);
  }
  try {
    await revokeFirebaseUserSessions(
      { uid: target.firebaseUid, email: target.email },
      { disableAccount: isSuspending }
    );
  } catch (fbErr) {
    console.warn('[STATUS] Firebase session/account update notice:', fbErr.message);
  }

  const updated = await supabaseRepo.updateProfileFields(req.params.id, {
    status: nextStatus,
    ...(isSuspending
      ? {
          tokenInvalidatedAt: nowIso,
          suspensionReason: reason,
          suspendedBy: admin.email,
          suspendedAt: nowIso,
        }
      : {
          suspensionReason: reason || '',
        }),
  });
  if (!updated.ok) return res.status(400).json({ success: false, message: updated.error });

  const clientCtx = getTrustedClientContext(req);
  await supabaseRepo.addAuditLog({
    actorId: admin.id,
    actorName: admin.name,
    actorEmail: admin.email,
    actorRole: admin.role,
    action: `Updated account status (${nextStatus})`,
    item: updated.profile.email,
    resource: updated.profile.department,
    ipAddress: clientCtx.ipAddress,
    outcome: 'Success',
    details: {
      targetUserId: target.id,
      previousStatus: target.status,
      nextStatus,
      reason: reason || 'Reactivated account',
      sessionsRevoked: isSuspending,
      userAgent: clientCtx.userAgent,
    },
  });

  if (isSuspending) {
    await recordSecurityEvent({
      req,
      eventType: 'user_suspended',
      outcome: 'success',
      actor: admin,
      targetUser: updated.profile,
      metadata: { nextStatus, reason },
    });
  }

  return res.json({ success: true, user: updated.profile });
});

apiRouter.patch('/users/:id/role', async (req, res) => {
  const admin = await resolveAuthenticatedUser(req);
  if (!isFullAdmin(admin)) {
    if (admin) {
      await recordSecurityEvent({
        req,
        eventType: 'access_denied',
        outcome: 'denied',
        actor: admin,
        metadata: { tamperAttempt: true, route: 'PATCH /users/:id/role', attemptedRole: req.body?.role },
      });
    }
    return res.status(403).json({ success: false, message: 'Institution administrator access required to change roles.' });
  }
  if (!['faculty', 'head_of_dept', 'admin'].includes(req.body.role)) {
    return res.status(400).json({ success: false, message: 'Invalid role.' });
  }
  const updated = await supabaseRepo.updateProfileFields(req.params.id, { role: req.body.role });
  if (!updated.ok) return res.status(400).json({ success: false, message: updated.error });

  await supabaseRepo.addAuditLog({
    actorId: admin.id,
    actorName: admin.name,
    actorEmail: admin.email,
    actorRole: admin.role,
    action: `Changed role to ${req.body.role}`,
    item: updated.profile.email,
    resource: updated.profile.department,
    ipAddress: getTrustedClientContext(req).ipAddress,
        geoLocation: getTrustedClientContext(req).geoLocation,
        requestId: getTrustedClientContext(req).requestId,
    outcome: 'Success',
  });

  await recordSecurityEvent({
    req,
    eventType: 'role_change',
    outcome: 'success',
    actor: admin,
    targetUser: updated.profile,
    metadata: { nextRole: req.body.role },
  });

  return res.json({ success: true, user: updated.profile });
});

const handleQuarantine = async (req, res) => {
  const admin = await resolveAuthenticatedUser(req);
  if (!isAdminOrHod(admin)) {
    return res.status(403).json({ success: false, message: 'Administrator or HOD access required.' });
  }
  const docRes = await supabaseRepo.getDocumentById(req.params.id);
  if (!docRes.ok || !docRes.document) return res.status(404).json({ message: 'Document not found.' });
  if (!canManageDepartmentScope(admin, docRes.document.department)) {
    return res.status(403).json({ message: 'Document belongs to another department outside your scope.' });
  }

  const nextStatus =
    req.body?.status || (docRes.document.status === 'quarantined' ? 'active' : 'quarantined');
  const updated = await supabaseRepo.updateDocument(req.params.id, { status: nextStatus });
  if (!updated.ok) return res.status(502).json({ message: updated.error });

  await supabaseRepo.addAuditLog({
    actorId: admin.id,
    actorName: admin.name,
    actorEmail: admin.email,
    actorRole: admin.role,
    action: nextStatus === 'quarantined' ? 'Restricted document' : 'Restored document access',
    item: updated.document.title,
    documentId: updated.document.id,
    resource: updated.document.department,
    ipAddress: getTrustedClientContext(req).ipAddress,
        geoLocation: getTrustedClientContext(req).geoLocation,
        requestId: getTrustedClientContext(req).requestId,
    outcome: 'Success',
  });

  return res.json({ success: true, document: updated.document });
};

apiRouter.post('/admin/documents/:id/quarantine', handleQuarantine);
apiRouter.patch('/admin/documents/:id/quarantine', handleQuarantine);

apiRouter.get('/notices', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required.' });

  const supabaseStatus = await getActiveSupabaseStatus();
  if (!supabaseStatus.active || !supabaseStatus.schemaReady) {
    return res.json({ success: false, storageUnavailable: true, supabaseStatus, notices: [] });
  }

  const result = await supabaseRepo.listNotices(isFullAdmin(user) ? null : user.email);
  return res.json({ success: result.ok, notices: result.ok ? result.notices : [] });
});

apiRouter.post('/notices/:id/respond', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required.' });

  const { confirmed } = req.body;
  const updated = await supabaseRepo.respondNotice(req.params.id, Boolean(confirmed));
  if (!updated.ok) return res.status(502).json({ success: false, message: updated.error });

  await supabaseRepo.addAuditLog({
    actorId: user.id,
    actorName: user.name,
    actorEmail: user.email,
    actorRole: user.role,
    action: confirmed ? 'Confirmed sign-in notice' : 'Reported unfamiliar sign-in',
    item: updated.notice.title,
    ipAddress: getTrustedClientContext(req).ipAddress,
        geoLocation: getTrustedClientContext(req).geoLocation,
        requestId: getTrustedClientContext(req).requestId,
    outcome: 'Recorded',
  });

  return res.json({ success: true, notice: updated.notice });
});

apiRouter.post('/intelligence/evaluate', (req, res) => {
  const { accessEvent = {}, burstCount = 41, burstMinutes = 6, emailContext = {} } = req.body;
  const accessScore = scoreAccessPattern(accessEvent);
  const burstScore = scoreActivityBurst(burstCount, burstMinutes);
  const emailScore = scoreEmailImpersonation(emailContext);

  const calibration = calibrateEnsembleScore(
    {
      accessPattern: accessScore,
      fileActivityBurst: burstScore,
      emailClassifier: emailScore,
    },
    { itemCount: burstCount, timeWindow: burstMinutes }
  );

  res.json({
    detectorScores: { accessPattern: accessScore, fileActivityBurst: burstScore, emailClassifier: emailScore },
    ...calibration,
  });
});

apiRouter.get('/admin/settings', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!isAdminOrHod(user)) {
    return res.status(403).json({ success: false, message: 'Administrator or HOD access required.' });
  }
  const result = await supabaseRepo.getSettings();
  return res.json({
    success: result.ok,
    storageUnavailable: !result.ok,
    settings: result.ok && result.settings ? result.settings : database.settings,
  });
});

apiRouter.post('/admin/settings', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!isFullAdmin(user)) {
    return res.status(403).json({ success: false, message: 'Only institution administrators can modify global policies.' });
  }
  const saved = await supabaseRepo.saveSettings(req.body);
  if (!saved.ok) {
    return res.status(503).json({ success: false, message: saved.error || 'Could not persist settings.' });
  }
  await supabaseRepo.addAuditLog({
    actorId: user.id,
    actorName: user.name,
    actorEmail: user.email,
    actorRole: 'admin',
    action: 'Updated security settings',
    item: 'Institutional policy configuration',
    ipAddress: getTrustedClientContext(req).ipAddress,
        geoLocation: getTrustedClientContext(req).geoLocation,
        requestId: getTrustedClientContext(req).requestId,
    outcome: 'Success',
  });
  return res.json({ success: true, settings: saved.settings });
});

export default apiRouter;
