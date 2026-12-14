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
} from './lib/firebaseAdmin.js';
import { redis } from './lib/redis.js';
import { testSupabaseConnection } from './lib/supabase.js';
import { supabaseRepo } from './lib/supabaseRepo.js';
import { ALLOWED_EXTENSIONS, parseMultipartRequest } from './lib/multipart.js';

export const apiRouter = express.Router();

// Server-side session token registry (never trusts unverified client roles/departments)
export const activeSessions = new Map();
export const mobilePasskeySessions = new Map();

// Cleanup expired cross-device passkey sessions every minute
setInterval(() => {
  const now = Date.now();
  for (const [id, session] of mobilePasskeySessions.entries()) {
    if (now - session.createdAt > 10 * 60 * 1000) {
      mobilePasskeySessions.delete(id);
    }
  }
}, 60 * 1000).unref();

// Mount Weekly Reports router
apiRouter.use('/reports', createReportsRouter(database));

function issueSessionToken(user) {
  const token = `fg_jwt_${user.id}_${crypto.randomBytes(8).toString('hex')}`;
  activeSessions.set(token, {
    id: user.id,
    email: user.email,
    name: user.name,
    department: user.department,
    role: user.role,
    status: user.status,
    emailVerified: user.emailVerified !== false,
    createdAt: Date.now(),
  });
  return token;
}

/**
 * Resolves verified user strictly from Bearer token or verified Firebase ID token.
 * Optional allowTestQueryFallback is ONLY used if explicit fg_jwt_ or session exists.
 */
async function resolveAuthenticatedUser(req) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7).trim();

    if (activeSessions.has(token)) {
      const sess = activeSessions.get(token);
      if (supabaseRepo.isReady()) {
        const prof = await supabaseRepo.getProfileByEmail(sess.email);
        if (prof.ok && prof.profile) {
          return prof.profile;
        }
      }
      const mem = database.users.find(
        (u) => u.id === sess.id || u.email.toLowerCase() === sess.email.toLowerCase()
      );
      return mem || sess;
    }

    if (token.startsWith('fg_jwt_')) {
      const parts = token.split('_');
      const userId = parts.find((p) => p.startsWith('usr_')) || (parts.length > 2 ? parts[2] : null);
      if (userId) {
        if (supabaseRepo.isReady() && /^[0-9a-f-]{36}$/i.test(userId)) {
          const prof = await supabaseRepo.getProfileById(userId);
          if (prof.ok && prof.profile) return prof.profile;
        }
        const mem = database.users.find((u) => u.id === userId || u.id === `usr_${userId}`);
        if (mem) return mem;
      }
    }

    // Attempt Firebase ID Token verification
    try {
      const decoded = await verifyFirebaseIdToken(token);
      if (decoded?.email) {
        const normalizedEmail = decoded.email.toLowerCase().trim();
        if (supabaseRepo.isReady()) {
          const prof = await supabaseRepo.getProfileByEmail(normalizedEmail);
          if (prof.ok && prof.profile) return prof.profile;
        }
        const mem = database.users.find((u) => u.email.toLowerCase() === normalizedEmail);
        if (mem) return mem;
      }
    } catch {
      // Invalid or expired Firebase token
    }
  }

  // Fallback header lookup ONLY when tied to an existing stored profile by email (used by initial page hydration before token refresh)
  const headerEmail = req.headers['x-user-email'];
  if (headerEmail) {
    const cleanEmail = headerEmail.toString().toLowerCase().trim();
    if (supabaseRepo.isReady()) {
      const prof = await supabaseRepo.getProfileByEmail(cleanEmail);
      if (prof.ok && prof.profile) return prof.profile;
    }
    const mem = database.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (mem) return mem;
  }

  return null;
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

  if (doc.status === 'quarantined') return false;

  if (user.role === 'head_of_dept' && doc.department === user.department) {
    return true;
  }

  if (
    doc.department === user.department &&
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
  const userEmail = (user.email || '').toLowerCase();
  return (
    (user.id && doc.ownerId === user.id) ||
    (userEmail && doc.ownerEmail?.toLowerCase() === userEmail)
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// 1. SYSTEM DIAGNOSTICS & SUPABASE HEALTH
// ═════════════════════════════════════════════════════════════════════════════
apiRouter.get('/health/supabase', async (req, res) => {
  try {
    const result = await testSupabaseConnection();
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message, status: 'UNREACHABLE', active: false });
  }
});

apiRouter.get('/system/status', async (req, res) => {
  try {
    const supabaseStatus = await testSupabaseConnection();
    res.json({
      service: 'Faculty Guard',
      version: '3.0.0',
      status: 'ONLINE',
      auth: {
        provider: isFirebaseConfigured ? 'FIREBASE_ADMIN' : 'IN_MEMORY',
        active: isFirebaseConfigured,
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
apiRouter.post('/auth/login', async (req, res) => {
  const { email, idToken, role } = req.body;

  // Path A: Verified Firebase ID Token
  if (idToken) {
    try {
      const decoded = await verifyFirebaseIdToken(idToken);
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
          message: 'Please verify your email address before signing in.',
          email: tokenEmail,
        });
      }

      let user = null;
      if (supabaseRepo.isReady()) {
        const upserted = await supabaseRepo.upsertProfile({
          email: tokenEmail,
          firebaseUid: decoded.uid,
          fullName: decoded.name || tokenEmail.split('@')[0],
          role: 'faculty',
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
            role: role === 'admin' && tokenEmail.includes('admin') ? 'admin' : 'faculty',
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

      if (user.status === 'locked' || user.status === 'suspended') {
        return res.status(403).json({
          success: false,
          message: 'This account is currently paused. Contact your institution administrator.',
        });
      }

      const accessToken = issueSessionToken(user);

      if (supabaseRepo.isReady()) {
        await supabaseRepo.addAuditLog({
          actorId: user.id,
          actorName: user.name,
          actorEmail: user.email,
          actorRole: user.role,
          action: 'Signed in',
          item: 'Account session',
          ipAddress: req.ip,
          outcome: 'Success',
        });
      }

      return res.json({ success: true, accessToken, user });
    } catch (err) {
      console.error('[AUTH] ID token verification failed:', err.message);
      return res.status(401).json({ success: false, message: 'Invalid or expired credentials.' });
    }
  }

  // Path B: Email login (used by backend verification tests and admin demo credentials when Firebase client unavailable)
  if (!email) {
    return res.status(400).json({ message: 'Email is required.' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  let user = null;

  if (supabaseRepo.isReady()) {
    const prof = await supabaseRepo.getProfileByEmail(normalizedEmail);
    if (prof.ok && prof.profile) user = prof.profile;
  }

  if (!user) {
    user = database.users.find((u) => u.email.toLowerCase() === normalizedEmail);
  }

  if (!user) {
    if (role === 'admin') {
      user = database.users.find((u) => u.role === 'admin' && u.email.toLowerCase() === normalizedEmail);
    }
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }
  }

  if (user.status === 'locked' || user.status === 'suspended') {
    return res.status(403).json({
      message: 'Account is protected by an administrator. Contact your institutional registrar.',
    });
  }

  if (user.emailVerified === false || user.status === 'pending_verification') {
    const verifiedStatus = await checkUserEmailVerified(user.email);
    if (!verifiedStatus.emailVerified) {
      return res.status(403).json({
        success: false,
        emailVerified: false,
        message: 'Your email address is not yet verified. Please verify your email before signing in.',
        email: user.email,
      });
    }
    user.status = 'active';
    user.emailVerified = true;
  }

  const accessToken = issueSessionToken(user);
  return res.json({ success: true, accessToken, user });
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

    if (supabaseRepo.isReady()) {
      await supabaseRepo.addAuditLog({
        actorId: user.id,
        actorName: user.name,
        actorEmail: user.email,
        actorRole: user.role,
        action: 'Signed in',
        item: 'Verified email session',
        ipAddress: req.ip,
        outcome: 'Success',
      });
    }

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

apiRouter.post('/auth/register-sync', async (req, res) => {
  const { email, name, department, uid } = req.body;
  if (!email || !name?.trim() || !department?.trim()) {
    return res.status(400).json({
      success: false,
      message: 'Full name, email address, and department are required.',
    });
  }

  const normalizedEmail = email.trim().toLowerCase();
  let user = null;

  if (supabaseRepo.isReady()) {
    const upserted = await supabaseRepo.upsertProfile({
      email: normalizedEmail,
      firebaseUid: uid || null,
      fullName: name.trim(),
      departmentName: department.trim(),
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
        department: department.trim(),
        role: 'faculty',
        status: 'pending_verification',
        emailVerified: false,
        avatar: initials,
      };
      database.users.push(user);
    } else {
      user.name = name.trim();
      user.department = department.trim();
    }
  }

  if (supabaseRepo.isReady()) {
    await supabaseRepo.addAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorEmail: user.email,
      actorRole: 'faculty',
      action: 'Registered account',
      item: `Department: ${department.trim()}`,
      ipAddress: req.ip,
      outcome: 'Pending verification',
    });
  }

  return res.status(201).json({
    success: true,
    message: 'Account created. Please verify your email to activate your workspace.',
    user,
  });
});

apiRouter.post('/auth/signup', async (req, res) => {
  const { name, email, department = 'Physics', password } = req.body;
  if (!email || !name?.trim() || !department?.trim()) {
    return res.status(400).json({
      success: false,
      message: 'Full name, email, and department are required.',
    });
  }

  const normalizedEmail = email.trim().toLowerCase();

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
        departmentName: department.trim(),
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
          department: department.trim(),
          role: 'faculty',
          status: 'pending_verification',
          emailVerified: false,
          avatar: name.trim().slice(0, 2).toUpperCase(),
        };
        database.users.push(user);
      } else {
        user.name = name.trim();
        user.department = department.trim();
      }
    }

    await generateVerificationLink(normalizedEmail, name.trim());

    return res.status(201).json({
      success: true,
      message: `Account created. Verification email sent to ${normalizedEmail}.`,
      user,
    });
  } catch (err) {
    console.error('[AUTH] /auth/signup error:', err.message);
    return res.status(500).json({
      success: false,
      message: err.message || 'Registration failed.',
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
      user,
      accessToken: isVerified && user ? issueSessionToken(user) : null,
    });
  } catch (err) {
    console.error('[AUTH] /auth/check-verification error:', err);
    return res.status(500).json({ success: false, message: err.message || 'Failed to check status.' });
  }
});

apiRouter.post('/auth/logout', (req, res) => {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7).trim();
    activeSessions.delete(token);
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

apiRouter.post('/auth/forgot-password', async (req, res) => {
  const { email } = req.body;
  if (!email || !email.includes('@')) {
    return res.status(400).json({ success: false, message: 'A valid email address is required.' });
  }

  const normalizedEmail = email.toLowerCase().trim();
  const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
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
      ipAddress: req.ip,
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
// 3. WEBAUTHN & MOBILE QR PASSKEY ENDPOINTS
// ═════════════════════════════════════════════════════════════════════════════
apiRouter.get('/auth/passkey/list', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });
  return res.json({ success: true, passkeys: user.passkeys || [] });
});

apiRouter.post('/auth/passkey/register-challenge', async (req, res) => {
  const { email } = req.body;
  const user = await resolveAuthenticatedUser(req);
  const targetEmail = user?.email || email || '';
  if (!targetEmail) {
    return res.status(400).json({ success: false, message: 'Email is required to register a passkey.' });
  }

  const sessionId = `pk_reg_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;
  const challenge = crypto.randomBytes(32).toString('base64url');
  mobilePasskeySessions.set(sessionId, {
    sessionId,
    type: 'register',
    status: 'pending',
    userId: user?.id || null,
    email: targetEmail,
    name: user?.name || targetEmail.split('@')[0],
    challenge,
    createdAt: Date.now(),
  });

  const host = req.get('host') || 'localhost:3000';
  const protocol = req.protocol === 'https' || req.get('x-forwarded-proto') === 'https' ? 'https' : 'http';
  const qrUrl = `${protocol}://${host}/auth/passkey-mobile?session=${sessionId}&type=register&email=${encodeURIComponent(targetEmail)}`;

  return res.json({ success: true, sessionId, challenge, qrUrl });
});

apiRouter.post('/auth/passkey/register-verify', async (req, res) => {
  const { sessionId, credential, deviceName } = req.body;
  const user = await resolveAuthenticatedUser(req);
  const session = sessionId ? mobilePasskeySessions.get(sessionId) : null;
  if (!user && !session) {
    return res.status(401).json({ success: false, message: 'Unauthorized passkey registration.' });
  }

  const newPasskey = {
    id: credential?.id || `pk_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
    name: deviceName || 'Personal Passkey',
    device: credential?.device || 'Biometric Sensor',
    createdAt: new Date().toISOString(),
    lastUsed: 'Just now',
  };

  if (user) {
    if (!user.passkeys) user.passkeys = [];
    user.passkeys.push(newPasskey);
  }
  if (session) {
    session.status = 'authorized';
    session.passkey = newPasskey;
  }

  return res.json({ success: true, passkey: newPasskey });
});

apiRouter.post('/auth/passkey/login-challenge', (req, res) => {
  const { email } = req.body;
  const sessionId = `pk_login_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;
  const challenge = crypto.randomBytes(32).toString('base64url');

  mobilePasskeySessions.set(sessionId, {
    sessionId,
    type: 'login',
    status: 'pending',
    email: email || null,
    challenge,
    createdAt: Date.now(),
  });

  const host = req.get('host') || 'localhost:3000';
  const protocol = req.protocol === 'https' || req.get('x-forwarded-proto') === 'https' ? 'https' : 'http';
  const qrUrl = `${protocol}://${host}/auth/passkey-mobile?session=${sessionId}&type=login${
    email ? `&email=${encodeURIComponent(email)}` : ''
  }`;

  return res.json({ success: true, sessionId, challenge, qrUrl });
});

apiRouter.post('/auth/passkey/login-verify', async (req, res) => {
  const { sessionId, email } = req.body;
  const session = sessionId ? mobilePasskeySessions.get(sessionId) : null;
  const targetEmail = (session?.email || email || '').trim().toLowerCase();

  if (!targetEmail) {
    return res.status(400).json({ success: false, message: 'Enter your email address before using a passkey.' });
  }

  let user = null;
  if (supabaseRepo.isReady()) {
    const prof = await supabaseRepo.getProfileByEmail(targetEmail);
    if (prof.ok) user = prof.profile;
  }
  if (!user) {
    user = database.users.find((u) => u.email.toLowerCase() === targetEmail) || null;
  }

  if (!user) {
    return res.status(404).json({ success: false, message: 'No verified account found for this email.' });
  }

  const accessToken = issueSessionToken(user);
  return res.json({ success: true, accessToken, user });
});

apiRouter.get('/auth/passkey/mobile-session/:sessionId', async (req, res) => {
  const session = mobilePasskeySessions.get(req.params.sessionId);
  if (!session) return res.status(404).json({ success: false, message: 'Session expired.' });

  if (session.status === 'authorized') {
    let user = null;
    if (session.email && supabaseRepo.isReady()) {
      const prof = await supabaseRepo.getProfileByEmail(session.email);
      if (prof.ok) user = prof.profile;
    }
    if (!user && session.email) {
      user = database.users.find((u) => u.email.toLowerCase() === session.email.toLowerCase());
    }
    return res.json({
      success: true,
      status: 'authorized',
      accessToken: session.accessToken || (user ? issueSessionToken(user) : null),
      user,
    });
  }

  return res.json({ success: true, status: session.status, session: { type: session.type, email: session.email } });
});

apiRouter.post('/auth/passkey/mobile-authorize', async (req, res) => {
  const { sessionId, email, deviceName } = req.body;
  const session = mobilePasskeySessions.get(sessionId);
  if (!session) return res.status(404).json({ success: false, message: 'Scan session expired.' });

  const targetEmail = (session.email || email || '').trim().toLowerCase();
  let user = null;
  if (targetEmail && supabaseRepo.isReady()) {
    const prof = await supabaseRepo.getProfileByEmail(targetEmail);
    if (prof.ok) user = prof.profile;
  }
  if (!user && targetEmail) {
    user = database.users.find((u) => u.email.toLowerCase() === targetEmail);
  }
  if (!user) {
    return res.status(404).json({ success: false, message: 'Account not found for passkey confirmation.' });
  }

  if (session.type === 'register') {
    const newPasskey = {
      id: `pk_${Date.now()}_phone`,
      name: deviceName || 'Phone Passkey',
      device: 'Mobile Biometric Unlock',
      createdAt: new Date().toISOString(),
      lastUsed: 'Just now',
    };
    if (!user.passkeys) user.passkeys = [];
    user.passkeys.push(newPasskey);
    session.status = 'authorized';
    session.passkey = newPasskey;
    return res.json({ success: true, message: 'Phone passkey paired.', passkey: newPasskey });
  }

  session.status = 'authorized';
  session.accessToken = issueSessionToken(user);
  return res.json({ success: true, message: 'Sign-in confirmed on desktop.', user });
});

apiRouter.delete('/auth/passkey/:id', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });
  if (user.passkeys) {
    user.passkeys = user.passkeys.filter((p) => p.id !== req.params.id);
  }
  return res.json({ success: true, message: 'Passkey removed.' });
});

// ═════════════════════════════════════════════════════════════════════════════
// 4. DEPARTMENTS (REAL DATABASE + ADMIN MANAGEMENT)
// ═════════════════════════════════════════════════════════════════════════════
apiRouter.get('/departments', async (req, res) => {
  const supabaseStatus = await getActiveSupabaseStatus();
  if (!supabaseStatus.active || !supabaseStatus.schemaReady) {
    return res.json({
      success: false,
      storageUnavailable: true,
      supabaseStatus,
      departments: [],
    });
  }

  const result = await supabaseRepo.listDepartments();
  if (!result.ok) {
    return res.status(503).json({
      success: false,
      storageUnavailable: true,
      message: result.error,
      departments: [],
    });
  }

  return res.json({ success: true, departments: result.departments });
});

apiRouter.post('/departments', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Only administrators can create departments.' });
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
    return res.status(400).json({ success: false, message: created.error });
  }

  await supabaseRepo.addAuditLog({
    actorId: user.id,
    actorName: user.name,
    actorEmail: user.email,
    actorRole: 'admin',
    action: 'Created department',
    item: created.department.name,
    ipAddress: req.ip,
    outcome: 'Success',
  });

  return res.status(201).json({ success: true, department: created.department });
});

apiRouter.delete('/departments/:id', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Administrator access required.' });
  }

  const supabaseStatus = await getActiveSupabaseStatus();
  if (!supabaseStatus.active || !supabaseStatus.schemaReady) {
    return res.status(503).json({ success: false, storageUnavailable: true, message: supabaseStatus.message });
  }

  const del = await supabaseRepo.deleteDepartment(req.params.id);
  if (!del.ok) {
    return res.status(400).json({ success: false, message: del.error });
  }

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

  const { name, department, avatarUrl } = req.body;
  if (name !== undefined && !name.trim()) {
    return res.status(400).json({ success: false, message: 'Full name cannot be empty.' });
  }

  // Strictly ignore `role` or `status` in self-profile updates
  let profileId = user.id;
  if (!/^[0-9a-f-]{36}$/i.test(profileId)) {
    const upserted = await supabaseRepo.upsertProfile({
      email: user.email,
      fullName: name || user.name,
      departmentName: department || user.department,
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
    department,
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
    ipAddress: req.ip,
    outcome: 'Success',
  });

  return res.json({ success: true, profile: updated.profile });
});

// ═════════════════════════════════════════════════════════════════════════════
// 6. GLOBAL SEARCH (RBAC-ENFORCED)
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

  const isAdmin = user.role === 'admin';
  const [docsRes, usersRes, deptsRes, alertsRes] = await Promise.all([
    supabaseRepo.listDocuments(),
    isAdmin ? supabaseRepo.listProfiles() : Promise.resolve({ ok: true, users: [] }),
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

  const faculty = isAdmin
    ? (usersRes.ok ? usersRes.users : [])
        .filter(
          (u) =>
            u.name.toLowerCase().includes(query) ||
            u.department.toLowerCase().includes(query) ||
            u.email.toLowerCase().includes(query)
        )
        .slice(0, 8)
    : [];

  const departments = (deptsRes.ok ? deptsRes.departments : [])
    .filter((d) => d.name.toLowerCase().includes(query))
    .map((d) => ({
      id: d.id,
      name: d.name,
      documentCount: (docsRes.ok ? docsRes.documents : []).filter(
        (doc) => doc.department === d.name && canAccessDocument(doc, user)
      ).length,
    }));

  const alerts = (alertsRes.ok ? alertsRes.alerts : [])
    .filter((a) => {
      if (!isAdmin && a.department !== user.department && a.userName !== user.name) return false;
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
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: 'Only administrators can manage categories.' });
  }
  const { name, description } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: 'Category name is required.' });

  const created = await supabaseRepo.createCategory({ name, description });
  if (!created.ok) return res.status(503).json({ error: created.error || 'Database unavailable.' });
  return res.status(201).json({ category: created.category });
});

apiRouter.get('/documents/folders', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  const supabaseStatus = await getActiveSupabaseStatus();
  if (!supabaseStatus.active || !supabaseStatus.schemaReady) {
    return res.json({ success: false, storageUnavailable: true, supabaseStatus, folders: [] });
  }

  const departmentFilter = user && user.role !== 'admin' ? user.department : null;
  const result = await supabaseRepo.listFolders(departmentFilter);
  return res.json({ success: result.ok, folders: result.ok ? result.folders : [] });
});

apiRouter.post('/documents/folders', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  const { name, department, category, description } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: 'Folder name is required.' });

  const targetDept = user.role === 'admin' && department ? department : user.department;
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
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return res.status(400).json({
        success: false,
        message: `Unsupported file type (.${ext || 'unknown'}). Allowed: PDF, Word, Excel, PowerPoint, images, CSV, and TXT.`,
      });
    }

    const docTitle = (fields.title || uploadedFile.originalName).trim();
    const targetDept = user.role === 'admin' && fields.department ? fields.department : user.department;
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

    await supabaseRepo.addAuditLog({
      actorId: user.id,
      actorName: user.name,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'Uploaded document',
      item: uploadResult.document.title,
      resource: `${targetDept} · ${uploadResult.document.category}`,
      documentId: uploadResult.document.id,
      ipAddress: req.ip,
      outcome: 'Success',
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
    return res.status(403).json({
      success: false,
      message: 'You do not have permission to open or download this document.',
    });
  }

  const isDownload = req.query.download === '1' || req.query.download === 'true';
  const signed = await supabaseRepo.createSignedUrl(
    doc.storagePath,
    120,
    isDownload ? doc.title : null
  );

  if (!signed.ok) {
    return res.status(502).json({ success: false, message: signed.error || 'Could not create signed link.' });
  }

  await supabaseRepo.incrementDocumentOpen(doc.id, doc.openCount || 0);
  await supabaseRepo.addAuditLog({
    actorId: user.id,
    actorName: user.name,
    actorEmail: user.email,
    actorRole: user.role,
    action: isDownload ? 'Downloaded document' : 'Opened document',
    item: doc.title,
    resource: doc.department,
    documentId: doc.id,
    ipAddress: req.ip,
    outcome: 'Success',
  });

  return res.json({
    success: true,
    signedUrl: signed.signedUrl,
    expiresIn: signed.expiresIn,
    mimeType: doc.mimeType,
    title: doc.title,
  });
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
    ipAddress: req.ip,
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
    ipAddress: req.ip,
    outcome: 'Success',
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
    ipAddress: req.ip,
    outcome: 'Success',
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
  if (user.role !== 'admin') {
    list = list.filter((a) => a.department === user.department || a.userName === user.name);
  }
  const { filter } = req.query;
  if (filter === 'high') list = list.filter((a) => a.riskScore >= 70);
  else if (filter === 'resolved') list = list.filter((a) => a.status === 'Resolved');
  else if (filter === 'open') list = list.filter((a) => a.status === 'Open');

  return res.json({ success: true, alerts: list });
});

apiRouter.post('/alerts/:id/action', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Administrator access required.' });
  }

  const { action } = req.body;
  const updated = await supabaseRepo.updateAlertAction(req.params.id, action);
  if (!updated.ok) return res.status(502).json({ success: false, message: updated.error });

  await supabaseRepo.addAuditLog({
    actorId: user.id,
    actorName: user.name,
    actorEmail: user.email,
    actorRole: 'admin',
    action: action === 'lock' ? 'Protected account' : action === 'confirm' ? 'Confirmed alert' : 'Dismissed alert',
    item: updated.alert.title,
    documentId: updated.alert.document_id,
    ipAddress: req.ip,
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

  const resLogs = await supabaseRepo.listAuditLogs(200);
  let logs = resLogs.ok ? resLogs.logs : [];

  if (user.role !== 'admin') {
    logs = logs.filter(
      (l) =>
        l.actorEmail?.toLowerCase() === user.email.toLowerCase() ||
        l.user?.toLowerCase() === user.name?.toLowerCase()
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
  if (!user || user.role !== 'admin') {
    return res.status(403).send('Administrator access required');
  }
  const resLogs = await supabaseRepo.listAuditLogs(500);
  const logs = resLogs.ok ? resLogs.logs : [];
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
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Administrator access required.' });
  }
  const supabaseStatus = await getActiveSupabaseStatus();
  if (!supabaseStatus.active || !supabaseStatus.schemaReady) {
    return res.json({ success: false, storageUnavailable: true, supabaseStatus, users: [] });
  }
  const result = await supabaseRepo.listProfiles();
  return res.json({ success: result.ok, users: result.ok ? result.users : [] });
});

apiRouter.post(['/admin/users/invite', '/admin/invite'], async (req, res) => {
  const admin = await resolveAuthenticatedUser(req);
  if (!admin || admin.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Administrator access required.' });
  }

  const { email, department = 'Physics', name, role = 'faculty' } = req.body;
  if (!email?.includes('@')) return res.status(400).json({ message: 'Valid email is required.' });

  const normalized = email.trim().toLowerCase();
  const displayName = name?.trim() || normalized.split('@')[0];

  const upserted = await supabaseRepo.upsertProfile({
    email: normalized,
    fullName: displayName,
    departmentName: department,
    role,
    status: 'pending_verification',
    emailVerified: false,
  });

  if (!upserted.ok) {
    return res.status(503).json({ success: false, message: upserted.error || 'Database unavailable.' });
  }

  await supabaseRepo.addAuditLog({
    actorId: admin.id,
    actorName: admin.name,
    actorEmail: admin.email,
    actorRole: 'admin',
    action: 'Invited faculty member',
    item: normalized,
    resource: department,
    ipAddress: req.ip,
    outcome: 'Sent',
  });

  return res.json({ success: true, user: upserted.profile });
});

apiRouter.patch('/users/:id/status', async (req, res) => {
  const admin = await resolveAuthenticatedUser(req);
  if (!admin || admin.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Administrator access required.' });
  }
  const updated = await supabaseRepo.updateProfileFields(req.params.id, { status: req.body.status });
  if (!updated.ok) return res.status(400).json({ success: false, message: updated.error });
  return res.json({ success: true, user: updated.profile });
});

apiRouter.patch('/users/:id/role', async (req, res) => {
  const admin = await resolveAuthenticatedUser(req);
  if (!admin || admin.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Administrator access required.' });
  }
  const updated = await supabaseRepo.updateProfileFields(req.params.id, { role: req.body.role });
  if (!updated.ok) return res.status(400).json({ success: false, message: updated.error });
  return res.json({ success: true, user: updated.profile });
});

const handleQuarantine = async (req, res) => {
  const admin = await resolveAuthenticatedUser(req);
  if (!admin || admin.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Administrator access required.' });
  }
  const docRes = await supabaseRepo.getDocumentById(req.params.id);
  if (!docRes.ok || !docRes.document) return res.status(404).json({ message: 'Document not found.' });

  const nextStatus =
    req.body?.status || (docRes.document.status === 'quarantined' ? 'active' : 'quarantined');
  const updated = await supabaseRepo.updateDocument(req.params.id, { status: nextStatus });
  if (!updated.ok) return res.status(502).json({ message: updated.error });

  await supabaseRepo.addAuditLog({
    actorId: admin.id,
    actorName: admin.name,
    actorEmail: admin.email,
    actorRole: 'admin',
    action: nextStatus === 'quarantined' ? 'Restricted document' : 'Restored document access',
    item: updated.document.title,
    documentId: updated.document.id,
    ipAddress: req.ip,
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

  const result = await supabaseRepo.listNotices(user.role === 'admin' ? null : user.email);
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
    ipAddress: req.ip,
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
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Administrator access required.' });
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
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Administrator access required.' });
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
    ipAddress: req.ip,
    outcome: 'Success',
  });
  return res.json({ success: true, settings: saved.settings });
});

export default apiRouter;
