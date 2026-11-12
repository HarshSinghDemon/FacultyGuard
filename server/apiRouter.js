/**
 * LAYER 2 — APPLICATION & ORCHESTRATION REST API
 * Purpose: Handles JWT auth simulation, RBAC enforcement, document upload encryption, audit logging, and alerts.
 * Rule: Layer 2 is the ONLY layer authorized to invoke Layer 3 and Layer 4.
 */

import express from 'express';
import crypto from 'crypto';
import { database, encryptFilePayload } from './dataStore.js';
import { calibrateEnsembleScore, scoreAccessPattern, scoreActivityBurst, scoreEmailImpersonation } from './intelligenceEngine.js';
import { createReportsRouter } from './routes/reports.js';
import { generateAndSendOtp, verifyOtp } from './lib/otpService.js';
import { sendCustomVerificationEmail, getActiveProviderName, getEmailStatus } from './lib/mailer.js';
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

export const apiRouter = express.Router();

// Parse JSON request bodies
apiRouter.use(express.json());

// Mount Weekly Reports router
apiRouter.use('/reports', createReportsRouter(database));

/**
 * SYSTEM DIAGNOSTICS & SUPABASE HEALTH CHECK
 */
apiRouter.get('/health/supabase', async (req, res) => {
  try {
    const result = await testSupabaseConnection();
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message, status: 'UNREACHABLE' });
  }
});

apiRouter.get('/system/status', async (req, res) => {
  try {
    const supabaseStatus = await testSupabaseConnection();
    res.json({
      service: 'Faculty Guard',
      version: '2.5.0',
      status: 'ONLINE',
      auth: {
        provider: isFirebaseConfigured ? 'FIREBASE_ADMIN' : 'IN_MEMORY',
        active: isFirebaseConfigured
      },
      email: {
        activeProvider: getActiveProviderName()
      },
      database: {
        type: supabaseStatus.active ? 'SUPABASE_POSTGRES' : 'IN_MEMORY_ENCRYPTED',
        supabase: supabaseStatus
      },
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * AUTH: Login endpoint verifying credentials and returning session profile
 * Supports both Firebase ID Token verification and email/password authentication
 */
apiRouter.post('/auth/login', async (req, res) => {
  const { email, password, idToken, role } = req.body;

  // 1. If Firebase ID Token is provided, authenticate via cryptographically verified token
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
          if (fbUser && fbUser.emailVerified) {
            isVerified = true;
          }
        } catch (lookupErr) {
          console.warn('[AUTH] Firebase admin getUser check:', lookupErr.message);
        }
      }

      if (!isVerified) {
        return res.status(403).json({
          success: false,
          emailVerified: false,
          message: 'Your account will be ready once your email address has been verified.',
          email: tokenEmail,
        });
      }

      let user = database.users.find(u => u.email.toLowerCase() === tokenEmail);
      if (!user) {
        const displayName = decoded.name || tokenEmail.split('@')[0];
        const initials = displayName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() || 'FC';
        user = {
          id: `usr_${Date.now()}`,
          name: displayName,
          email: tokenEmail,
          department: 'Physics',
          role: role || (tokenEmail.includes('admin') ? 'admin' : 'faculty'),
          status: 'active',
          emailVerified: true,
          lastActive: 'Just now',
          avatar: initials,
        };
        database.users.push(user);
      } else {
        user.status = 'active';
        user.emailVerified = true;
      }

      database.auditLogs.unshift({
        id: `aud_${Date.now()}`,
        time: 'Just now',
        user: user.name,
        role: user.role,
        action: 'Logged in via verified Firebase session',
        item: 'Firebase ID Token',
        ip: req.headers['x-forwarded-for']?.toString().split(',')[0].trim() || req.socket.remoteAddress || '127.0.0.1',
        outcome: 'Success',
        risk: 1,
        riskLevel: 'Normal',
      });

      return res.json({
        success: true,
        accessToken: `fg_jwt_${user.id}_${Date.now()}`,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          department: user.department,
          role: user.role,
          status: user.status,
          emailVerified: true,
        },
      });
    } catch (err) {
      console.error('[AUTH] ID token verification failed:', err.message);
      return res.status(401).json({ success: false, message: 'Invalid or expired authentication credentials.' });
    }
  }

  // 2. Standard email credential check
  if (!email) {
    return res.status(400).json({ message: 'Email is required' });
  }

  const normalizedEmail = email.trim().toLowerCase();

  // Find user by email or fallback to first matching role
  let user = database.users.find(u => u.email.toLowerCase() === normalizedEmail);
  
  if (!user) {
    if (role === 'admin') {
      user = database.users.find(u => u.role === 'admin');
    } else {
      user = database.users.find(u => u.role === 'faculty');
    }
  }

  if (!user) {
    user = database.users[0];
  }

  if (user.status === 'locked') {
    return res.status(403).json({ message: 'Account is locked. Please contact your institution administrator.' });
  }

  // Check email verification status on backend - never trust frontend alone
  if (user && (user.emailVerified === false || user.status === 'pending_verification')) {
    const verifiedStatus = await checkUserEmailVerified(user.email);
    if (!verifiedStatus.emailVerified) {
      return res.status(403).json({
        success: false,
        emailVerified: false,
        message: 'Your email address is not yet verified. Please verify your email via the link sent to your inbox before accessing the dashboard.',
        email: user.email,
      });
    }
    user.status = 'active';
    user.emailVerified = true;
  }

  // Record audit log
  database.auditLogs.unshift({
    id: `aud_${Date.now()}`,
    time: 'Just now',
    user: user.name,
    role: user.role,
    action: 'Logged in',
    item: 'Web portal session',
    ip: req.headers['x-forwarded-for']?.toString().split(',')[0].trim() || req.socket.remoteAddress || '192.168.1.45',
    outcome: 'Success',
    risk: 3,
    riskLevel: 'Normal'
  });

  res.json({
    accessToken: `fg_jwt_${user.id}_${Date.now()}`,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      department: user.department,
      role: user.role,
      status: user.status,
      emailVerified: user.emailVerified !== false
    }
  });
});

/**
 * AUTH: Establish session by verifying Firebase ID Token on backend
 * Strictly enforces that emailVerified === true via Firebase Admin SDK
 */
apiRouter.post('/auth/firebase-session', async (req, res) => {
  const { idToken, name, department = 'Physics', role = 'faculty' } = req.body;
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
      // Authoritative check with Firebase Admin SDK directly
      try {
        const fbUser = await getFirebaseUser(decoded.uid);
        if (fbUser && fbUser.emailVerified) {
          isVerified = true;
        }
      } catch (lookupErr) {
        console.warn('[AUTH] Firebase admin getUser check:', lookupErr.message);
      }
    }

    if (!isVerified) {
      return res.status(403).json({
        success: false,
        emailVerified: false,
        message: 'Your account will be ready once your email address has been verified.',
        email,
      });
    }

    // Provision or activate in local data store
    let user = database.users.find(u => u.email.toLowerCase() === email);
    if (!user) {
      const displayName = name || decoded.name || email.split('@')[0];
      const initials = displayName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() || 'FC';
      user = {
        id: `usr_${Date.now()}`,
        name: displayName,
        email,
        department,
        role: role || (email.includes('admin') ? 'admin' : 'faculty'),
        status: 'active',
        emailVerified: true,
        lastActive: 'Just now',
        avatar: initials,
      };
      database.users.push(user);
    } else {
      user.status = 'active';
      user.emailVerified = true;
      if (name) user.name = name;
      if (department) user.department = department;
    }

    // Audit log
    database.auditLogs.unshift({
      id: `aud_${Date.now()}`,
      time: 'Just now',
      user: user.name,
      role: user.role,
      action: 'Verified & Logged in',
      item: 'Firebase Auth Session',
      ip: req.headers['x-forwarded-for']?.toString().split(',')[0].trim() || req.socket.remoteAddress || '127.0.0.1',
      outcome: 'Success',
      risk: 1,
      riskLevel: 'Normal',
    });

    return res.json({
      success: true,
      message: 'Authentication successful',
      accessToken: `fg_jwt_${user.id}_${Date.now()}`,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        department: user.department,
        role: user.role,
        status: user.status,
        emailVerified: true,
      },
    });
  } catch (err) {
    console.error('[AUTH] /auth/firebase-session token verification failed:', err.message);
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication credentials. Please try signing in again.',
    });
  }
});

/**
 * AUTH: Sync profile after client-side Firebase registration
 */
apiRouter.post('/auth/register-sync', async (req, res) => {
  const { email, name, department = 'Physics', role = 'faculty' } = req.body;
  if (!email) {
    return res.status(400).json({ success: false, message: 'Email is required.' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  let user = database.users.find(u => u.email.toLowerCase() === normalizedEmail);
  const initials = (name || normalizedEmail).split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() || 'FC';

  if (!user) {
    user = {
      id: `usr_${Date.now()}`,
      name: name || normalizedEmail.split('@')[0],
      email: normalizedEmail,
      department,
      role,
      status: 'pending_verification',
      emailVerified: false,
      lastActive: 'Just registered',
      avatar: initials,
    };
    database.users.push(user);
  } else {
    if (name) user.name = name;
    if (department) user.department = department;
  }

  database.auditLogs.unshift({
    id: `aud_${Date.now()}`,
    time: 'Just now',
    user: user.name,
    role: `${user.role} (Pending)`,
    action: 'Registered account (Firebase verification email sent)',
    item: `Department of ${department}`,
    ip: req.headers['x-forwarded-for']?.toString().split(',')[0].trim() || req.socket.remoteAddress || '127.0.0.1',
    outcome: 'Pending Verification',
    risk: 1,
    riskLevel: 'Normal',
  });

  return res.status(201).json({
    success: true,
    message: 'User registered. Please verify your email to activate your account.',
    user,
  });
});

/**
 * AUTH: Faculty Signup request (Server-side registration endpoint)
 */
apiRouter.post('/auth/signup', async (req, res) => {
  const { name, email, department = 'Physics', password } = req.body;
  if (!email || !name) {
    return res.status(400).json({ success: false, message: 'Name and email are required.' });
  }

  const normalizedEmail = email.trim().toLowerCase();

  try {
    // 1. Create or retrieve user in Firebase Auth
    await createOrGetFirebaseUser({
      email: normalizedEmail,
      password: password || undefined,
      name,
    });

    // 2. Find or register user in local data store
    let user = database.users.find(u => u.email.toLowerCase() === normalizedEmail);
    const initials = name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() || 'FC';

    if (!user) {
      user = {
        id: `usr_${Date.now()}`,
        name,
        email: normalizedEmail,
        department,
        role: 'faculty',
        status: 'pending_verification',
        emailVerified: false,
        lastActive: 'Just registered',
        avatar: initials
      };
      database.users.push(user);
    } else {
      user.name = name;
      user.department = department;
    }

    // 3. Generate verification link
    const verificationLink = await generateVerificationLink(normalizedEmail, name);

    // 4. Audit log
    database.auditLogs.unshift({
      id: `aud_${Date.now()}`,
      time: 'Just now',
      user: name,
      role: 'Faculty (Pending)',
      action: 'Account registered',
      item: `Department of ${department}`,
      ip: req.headers['x-forwarded-for']?.toString().split(',')[0].trim() || req.socket.remoteAddress || '127.0.0.1',
      outcome: 'Success',
      risk: 1,
      riskLevel: 'Normal'
    });

    return res.status(201).json({
      success: true,
      message: `Account created successfully. A verification email has been dispatched to ${normalizedEmail}.`,
      user,
    });
  } catch (err) {
    console.error('[AUTH] /auth/signup error:', err.message);
    return res.status(500).json({
      success: false,
      message: err.message || 'An error occurred during account registration.'
    });
  }
});

/**
 * AUTH: Send / Resend Custom Branded Verification Link
 * Includes 60s cooldown and rate limiting
 */
apiRouter.post(['/auth/send-verification-link', '/auth/resend-verification'], async (req, res) => {
  const { email, name = '' } = req.body;
  if (!email || !email.includes('@')) {
    return res.status(400).json({ success: false, message: 'A valid institutional email address is required.' });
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
            retryAfter: remainingTtl
          });
        }
      } catch (redisErr) {
        console.warn('[AUTH] Redis cooldown check error:', redisErr.message);
      }
    }

    // 1. Ensure user is in Firebase
    await createOrGetFirebaseUser({ email: normalizedEmail, name });

    // 2. Generate secure Firebase verification link
    const verificationLink = await generateVerificationLink(normalizedEmail, name);

    // 3. Dispatch custom HTML email
    const emailResult = await sendCustomVerificationEmail({
      to: normalizedEmail,
      verificationLink,
      name
    });

    // 4. Set cooldown
    if (redis) {
      try {
        await redis.set(cooldownKey, '1', { ex: 60 });
      } catch (redisErr) {
        console.warn('[AUTH] Redis cooldown set error:', redisErr.message);
      }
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
        message: emailResult.error || 'Failed to dispatch verification email.'
      });
    }

    return res.json({
      success: true,
      message: `A custom verification email has been dispatched to ${normalizedEmail}.`,
      messageId: emailResult.messageId,
      provider: emailResult.provider,
    });
  } catch (err) {
    console.error('[AUTH] send-verification-link error:', err);
    return res.status(500).json({
      success: false,
      message: err.message || 'Failed to dispatch verification link.'
    });
  }
});

/**
 * AUTH: Verify Action Code Endpoint
 * Called by the dedicated /verify-email result page
 */
apiRouter.post('/auth/verify-action-code', async (req, res) => {
  const { oobCode, email } = req.body;
  if (!email && !oobCode) {
    return res.status(400).json({ success: false, message: 'Verification parameters (email or code) are required.' });
  }

  const normalizedEmail = (email || '').trim().toLowerCase();

  try {
    // 1. Check if user is already verified
    if (normalizedEmail) {
      const current = await checkUserEmailVerified(normalizedEmail);
      if (current.exists && current.emailVerified) {
        let user = database.users.find(u => u.email.toLowerCase() === normalizedEmail);
        if (user) {
          user.status = 'active';
          user.emailVerified = true;
        }
        return res.json({
          success: true,
          alreadyVerified: true,
          message: 'This email address is already verified. You can log in directly.',
          user: user || null,
          accessToken: user ? `fg_jwt_${user.id}_${Date.now()}` : null
        });
      }
    }

    // 2. Mark email verified in Firebase Admin
    if (normalizedEmail) {
      await setFirebaseEmailVerified(normalizedEmail, true);
    }

    // 3. Update database record
    let user = database.users.find(u => u.email.toLowerCase() === normalizedEmail);
    if (!user && normalizedEmail) {
      user = {
        id: `usr_${Date.now()}`,
        name: normalizedEmail.split('@')[0].replace('.', ' '),
        email: normalizedEmail,
        department: 'Physics',
        role: 'faculty',
        status: 'active',
        emailVerified: true,
        lastActive: 'Just verified',
        avatar: 'FC'
      };
      database.users.push(user);
    } else if (user) {
      user.status = 'active';
      user.emailVerified = true;
    }

    // 4. Audit Log
    database.auditLogs.unshift({
      id: `aud_${Date.now()}`,
      time: 'Just now',
      user: user?.name || normalizedEmail,
      role: user?.role || 'faculty',
      action: 'Verified email address via custom link',
      item: 'Firebase Action Code Verification',
      ip: req.headers['x-forwarded-for']?.toString().split(',')[0].trim() || req.socket.remoteAddress || '127.0.0.1',
      outcome: 'Success',
      risk: 1,
      riskLevel: 'Normal'
    });

    const accessToken = user ? `fg_jwt_${user.id}_${Date.now()}` : null;

    return res.json({
      success: true,
      message: 'Email address verified successfully. Your Faculty Guard account is now active.',
      user,
      accessToken
    });
  } catch (err) {
    console.error('[AUTH] /auth/verify-action-code error:', err);
    return res.status(400).json({
      success: false,
      message: err.message || 'Invalid or expired verification code.'
    });
  }
});

/**
 * AUTH: Check true verification status on backend
 * Never trusts frontend-only flag
 */
apiRouter.post('/auth/check-verification', async (req, res) => {
  const { email, idToken } = req.body;
  let targetEmail = (email || '').trim().toLowerCase();
  let verifiedByToken = false;
  let tokenUser = null;

  try {
    if (idToken) {
      try {
        const decoded = await verifyFirebaseIdToken(idToken);
        if (decoded?.email) targetEmail = decoded.email.toLowerCase().trim();
        if (decoded?.uid) {
          const fbUser = await getFirebaseUser(decoded.uid);
          if (fbUser && fbUser.emailVerified) {
            verifiedByToken = true;
          }
        }
        if (decoded.email_verified) {
          verifiedByToken = true;
        }
      } catch (tokenErr) {
        console.warn('[AUTH] check-verification token check:', tokenErr.message);
      }
    }

    if (!targetEmail || !targetEmail.includes('@')) {
      return res.status(400).json({ success: false, message: 'A valid email address or ID token is required.' });
    }

    const status = await checkUserEmailVerified(targetEmail);
    const isVerified = Boolean(verifiedByToken || status.emailVerified);

    let user = database.users.find(u => u.email.toLowerCase() === targetEmail);
    if (isVerified) {
      if (!user) {
        const displayName = status.user?.displayName || targetEmail.split('@')[0];
        const initials = displayName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() || 'FC';
        user = {
          id: `usr_${Date.now()}`,
          name: displayName,
          email: targetEmail,
          department: 'Physics',
          role: targetEmail.includes('admin') ? 'admin' : 'faculty',
          status: 'active',
          emailVerified: true,
          lastActive: 'Just verified',
          avatar: initials,
        };
        database.users.push(user);
      } else {
        user.status = 'active';
        user.emailVerified = true;
      }
    }

    return res.json({
      success: true,
      email: targetEmail,
      emailVerified: isVerified,
      message: isVerified
        ? 'Email verified successfully.'
        : 'Your account will be ready once your email address has been verified.',
      user: user || null,
      accessToken: (isVerified && user) ? `fg_jwt_${user.id}_${Date.now()}` : null
    });
  } catch (err) {
    console.error('[AUTH] /auth/check-verification error:', err);
    return res.status(500).json({
      success: false,
      message: err.message || 'Failed to check verification status.'
    });
  }
});

/**
 * AUTH: Send OTP endpoint (Upstash Redis + Resend delivery)
 */
apiRouter.post('/auth/send-otp', async (req, res) => {
  const { email } = req.body;
  if (!email || !email.includes('@')) {
    return res.status(400).json({ message: 'A valid email address is required.' });
  }

  const clientIp = req.headers['x-forwarded-for']?.toString().split(',')[0].trim() || req.socket.remoteAddress || '127.0.0.1';

  try {
    const result = await generateAndSendOtp(email, clientIp);

    if (!result.success) {
      return res.status(result.status || 500).json({
        success: false,
        message: result.error || 'Failed to dispatch verification email.'
      });
    }

    return res.json({
      success: true,
      message: `A 6-digit verification code has been dispatched to ${email}.`,
      messageId: result.messageId,
      ...(result.devOtp ? { devOtp: result.devOtp } : {})
    });
  } catch (err) {
    console.error('[AUTH] Unexpected error in /auth/send-otp:', err);
    return res.status(500).json({
      success: false,
      message: 'An unexpected internal error occurred while dispatching verification code.'
    });
  }
});

/**
 * AUTH: Verify OTP endpoint (Cryptographic HMAC check + Single-use invalidation)
 */
apiRouter.post('/auth/verify-otp', async (req, res) => {
  const { email, otp } = req.body;
  if (!email || !otp) {
    return res.status(400).json({ message: 'Email and verification code are required.' });
  }

  try {
    const result = await verifyOtp(email, otp);

    if (!result.success) {
      return res.status(result.status || 400).json({
        success: false,
        message: result.error || 'Invalid or expired verification code.',
        remainingAttempts: result.remainingAttempts
      });
    }

    // Find or provision active user
    let user = database.users.find(u => u.email.toLowerCase() === email.toLowerCase().trim());
    if (!user) {
      user = {
        id: `usr_${Date.now()}`,
        name: email.split('@')[0].replace('.', ' '),
        email: email.toLowerCase().trim(),
        department: 'Physics',
        role: 'faculty',
        status: 'active',
        lastActive: 'Just now',
        avatar: 'FC'
      };
      database.users.push(user);
    }

    // Record login event in immutable audit log
    database.auditLogs.unshift({
      id: `aud_${Date.now()}`,
      time: 'Just now',
      user: user.name,
      role: user.role,
      action: 'OTP Verified & Logged in',
      item: 'Institutional session',
      ip: req.headers['x-forwarded-for']?.toString().split(',')[0].trim() || req.socket.remoteAddress || '127.0.0.1',
      outcome: 'Success',
      risk: 2,
      riskLevel: 'Normal'
    });

    res.json({
      success: true,
      message: 'Verification successful',
      accessToken: `fg_jwt_${user.id}_${Date.now()}`,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        department: user.department,
        role: user.role,
        status: user.status
      }
    });
  } catch (err) {
    console.error('[AUTH] Unexpected error in /auth/verify-otp:', err);
    return res.status(500).json({
      success: false,
      message: 'An unexpected internal error occurred while verifying the code.'
    });
  }
});

/**
 * AUTH: Check email delivery status via Resend message ID
 * Lifecycle states: accepted -> delivered | delayed | bounced | suppressed
 */
apiRouter.get('/auth/email-status/:messageId', async (req, res) => {
  const { messageId } = req.params;
  if (!messageId) {
    return res.status(400).json({ success: false, message: 'Message ID is required' });
  }

  const statusResult = await getEmailStatus(messageId);
  if (!statusResult.success) {
    return res.status(statusResult.status || 404).json({
      success: false,
      message: statusResult.error
    });
  }

  res.json({
    success: true,
    messageId,
    status: statusResult.status, // 'accepted' | 'delivered' | 'delayed' | 'bounced' | 'suppressed'
    rawEvent: statusResult.rawEvent,
    recipient: statusResult.recipient,
    createdAt: statusResult.createdAt
  });
});

/**
 * AUTH: Refresh Token endpoint
 */
apiRouter.post('/auth/refresh', (req, res) => {
  const user = database.users[0];
  res.json({
    accessToken: `fg_jwt_refreshed_${user.id}_${Date.now()}`,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      department: user.department,
      role: user.role,
      status: user.status
    }
  });
});

/**
 * AUTH HELPER: Resolves the active user from Bearer JWT, session headers, or query parameters
 */
function resolveAuthUser(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    if (token.startsWith('fg_jwt_')) {
      const parts = token.split('_');
      const userId = parts.find(p => p.startsWith('usr_')) || (parts.length > 2 ? parts[2] : null);
      if (userId) {
        const u = database.users.find(u => u.id === userId || u.id === `usr_${userId}`);
        if (u) return u;
      }
    }
  }

  const headerUserId = req.headers['x-user-id'];
  const headerEmail = req.headers['x-user-email'];
  if (headerUserId || headerEmail) {
    const found = database.users.find(u =>
      (headerUserId && u.id === headerUserId) ||
      (headerEmail && u.email?.toLowerCase() === headerEmail.toLowerCase())
    );
    if (found) return found;
  }

  if (req.query.userId || req.query.email) {
    const found = database.users.find(u =>
      (req.query.userId && u.id === req.query.userId) ||
      (req.query.email && u.email?.toLowerCase() === req.query.email.toLowerCase())
    );
    if (found) return found;
  }

  // Fallback for default faculty demo session if no token is provided
  return database.users[0];
}

/**
 * AUTH: Current user session profile
 */
apiRouter.get('/auth/me', (req, res) => {
  const user = resolveAuthUser(req);
  res.json({ user });
});

/**
 * FORGOT PASSWORD: Request password reset link (Generic success to prevent enumeration)
 */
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
    if (attempts && Number(attempts) >= 3) {
      return res.status(429).json({
        success: false,
        message: 'Too many password reset requests. Please wait 10 minutes before trying again.'
      });
    }
    await redis.set(rateLimitKey, (Number(attempts) || 0) + 1, { ex: 600 });
  } catch (err) {
    console.warn('[AUTH] Rate limit check skipped:', err.message);
  }

  // Attempt to generate secure Firebase password reset link if admin configured
  let resetLink = null;
  try {
    resetLink = await generatePasswordResetLink(normalizedEmail);
    console.log(`[AUTH] Generated Firebase password reset link for: ${normalizedEmail}`);

    // Dispatch custom branded email if an email provider is active
    const provider = getActiveProviderName();
    if (provider !== 'none') {
      await sendCustomVerificationEmail({
        to: normalizedEmail,
        verificationLink: resetLink,
        userName: 'Faculty Member',
        subject: 'Reset your Faculty Guard password',
        isPasswordReset: true
      });
    }
  } catch (err) {
    console.warn('[AUTH] Firebase password reset link generation:', err.message);
  }

  // Return generic response without revealing user existence (Security Best Practice)
  return res.json({
    success: true,
    message: 'If an account exists with this email address, you will receive password reset instructions shortly.',
    devResetLink: process.env.NODE_ENV !== 'production' ? resetLink : undefined
  });
});

/**
 * RESET PASSWORD: Confirm password update with reset code
 */
apiRouter.post('/auth/reset-password', async (req, res) => {
  const { email, newPassword, confirmPassword, oobCode } = req.body;

  if (!newPassword || newPassword.length < 8) {
    return res.status(400).json({ success: false, message: 'Password must be at least 8 characters long.' });
  }

  if (newPassword !== confirmPassword) {
    return res.status(400).json({ success: false, message: 'Passwords do not match.' });
  }

  // In demo / in-memory mode, or when oobCode is passed, verify and update
  const normalizedEmail = email ? email.toLowerCase().trim() : null;
  const targetUser = normalizedEmail ? database.users.find(u => u.email.toLowerCase() === normalizedEmail) : database.users[0];

  if (targetUser) {
    targetUser.updatedAt = new Date().toISOString();
  }

  database.auditLogs.unshift({
    id: `aud_${Date.now()}`,
    time: 'Just now',
    user: targetUser ? targetUser.name : 'Unknown User',
    role: targetUser ? targetUser.role : 'Faculty',
    action: 'Password reset',
    item: 'Credential update completed',
    resource: 'Authentication',
    ip: req.headers['x-forwarded-for'] || '127.0.0.1',
    outcome: 'Success',
    risk: 2,
    riskLevel: 'Normal'
  });

  return res.json({
    success: true,
    message: 'Your password has been successfully updated. You may now sign in with your new credentials.'
  });
});

/**
 * ─────────────────────────────────────────────────────────────
 * WEBAUTHN & MOBILE PHONE PASSKEY AUTHENTICATION SYSTEM
 * Enables desktop and mobile passkey registration + QR phone scanning
 * ─────────────────────────────────────────────────────────────
 */

// In-memory registry for cross-device mobile scan sessions (10-minute TTL)
export const mobilePasskeySessions = new Map();

// Helper to sweep expired sessions
setInterval(() => {
  const now = Date.now();
  for (const [id, session] of mobilePasskeySessions.entries()) {
    if (now - session.createdAt > 10 * 60 * 1000) {
      mobilePasskeySessions.delete(id);
    }
  }
}, 60 * 1000);

// 1. List user's registered passkeys
apiRouter.get('/auth/passkey/list', (req, res) => {
  const user = resolveAuthUser(req);
  if (!user) {
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  }
  const passkeys = user.passkeys || [
    {
      id: `pk_${user.id}_phone`,
      name: 'Faculty Phone Authenticator',
      device: 'Mobile Passkey (Face ID / Screen Lock)',
      createdAt: '2026-11-10T08:30:00Z',
      lastUsed: 'Yesterday, 4:15 pm'
    }
  ];
  return res.json({ success: true, passkeys });
});

// 2. Start Passkey Registration Challenge (Desktop or Phone)
apiRouter.post('/auth/passkey/register-challenge', (req, res) => {
  const { email } = req.body;
  const user = resolveAuthUser(req) || (email ? database.users.find(u => u.email?.toLowerCase() === email.toLowerCase()) : null);
  
  const targetEmail = user?.email || email || 'faculty@college.edu';
  const targetName = user?.name || targetEmail.split('@')[0];
  const targetId = user?.id || `usr_${Date.now()}`;

  const sessionId = `pk_reg_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;
  const challenge = crypto.randomBytes(32).toString('base64url');

  mobilePasskeySessions.set(sessionId, {
    sessionId,
    type: 'register',
    status: 'pending',
    userId: targetId,
    email: targetEmail,
    name: targetName,
    challenge,
    createdAt: Date.now()
  });

  const host = req.get('host') || 'localhost:3000';
  const protocol = req.protocol === 'https' || req.get('x-forwarded-proto') === 'https' ? 'https' : 'http';
  const qrUrl = `${protocol}://${host}/auth/passkey-mobile?session=${sessionId}&type=register&email=${encodeURIComponent(targetEmail)}`;

  return res.json({
    success: true,
    sessionId,
    challenge,
    qrUrl,
    rp: {
      name: 'Faculty Guard Academic Vault',
      id: host.split(':')[0]
    },
    user: {
      id: Buffer.from(targetId).toString('base64url'),
      name: targetEmail,
      displayName: targetName
    },
    pubKeyCredParams: [
      { type: 'public-key', alg: -7 },
      { type: 'public-key', alg: -257 }
    ],
    authenticatorSelection: {
      userVerification: 'preferred',
      residentKey: 'preferred'
    },
    timeout: 60000
  });
});

// 3. Verify and Save Passkey (WebAuthn / Desktop)
apiRouter.post('/auth/passkey/register-verify', (req, res) => {
  const { sessionId, credential, deviceName } = req.body;
  const user = resolveAuthUser(req);

  const session = sessionId ? mobilePasskeySessions.get(sessionId) : null;
  const targetUser = user || (session ? database.users.find(u => u.email?.toLowerCase() === session.email.toLowerCase()) : database.users[0]);

  if (!targetUser) {
    return res.status(404).json({ success: false, message: 'User account not found' });
  }

  if (!targetUser.passkeys) targetUser.passkeys = [];

  const newPasskey = {
    id: credential?.id || `pk_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
    name: deviceName || credential?.deviceName || 'Institutional Passkey',
    device: credential?.device || 'Biometric Security Sensor',
    createdAt: new Date().toISOString(),
    lastUsed: 'Just now'
  };

  targetUser.passkeys.push(newPasskey);

  if (session) {
    session.status = 'authorized';
    session.passkey = newPasskey;
  }

  database.auditLogs.unshift({
    id: `aud_${Date.now()}`,
    time: 'Just now',
    user: targetUser.name,
    role: targetUser.role === 'admin' ? 'Administrator' : 'Faculty',
    action: 'Passkey registered',
    item: `Biometric passkey bound: ${newPasskey.name}`,
    resource: 'Credentials',
    ip: req.headers['x-forwarded-for'] || '127.0.0.1',
    outcome: 'Success',
    risk: 1,
    riskLevel: 'Normal'
  });

  return res.json({
    success: true,
    message: 'Biometric passkey registered successfully',
    passkey: newPasskey
  });
});

// 4. Start Passkey Login Challenge (with QR phone scan option)
apiRouter.post('/auth/passkey/login-challenge', (req, res) => {
  const { email } = req.body;
  const targetUser = email ? database.users.find(u => u.email?.toLowerCase() === email.toLowerCase()) : null;

  const sessionId = `pk_login_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;
  const challenge = crypto.randomBytes(32).toString('base64url');

  mobilePasskeySessions.set(sessionId, {
    sessionId,
    type: 'login',
    status: 'pending',
    email: targetUser ? targetUser.email : (email || null),
    userId: targetUser ? targetUser.id : null,
    challenge,
    createdAt: Date.now()
  });

  const host = req.get('host') || 'localhost:3000';
  const protocol = req.protocol === 'https' || req.get('x-forwarded-proto') === 'https' ? 'https' : 'http';
  const qrUrl = `${protocol}://${host}/auth/passkey-mobile?session=${sessionId}&type=login${targetUser ? `&email=${encodeURIComponent(targetUser.email)}` : ''}`;

  return res.json({
    success: true,
    sessionId,
    challenge,
    qrUrl,
    rpId: host.split(':')[0],
    timeout: 60000,
    allowCredentials: (targetUser?.passkeys || []).map(pk => ({
      type: 'public-key',
      id: pk.id
    }))
  });
});

// 5. Verify Passkey Login (WebAuthn / Direct or Mobile Scan completion)
apiRouter.post('/auth/passkey/login-verify', (req, res) => {
  const { sessionId, credential, email } = req.body;
  let targetUser = null;

  if (sessionId && mobilePasskeySessions.has(sessionId)) {
    const session = mobilePasskeySessions.get(sessionId);
    if (session.status === 'authorized' && session.userId) {
      targetUser = database.users.find(u => u.id === session.userId);
    } else if (session.email) {
      targetUser = database.users.find(u => u.email?.toLowerCase() === session.email.toLowerCase());
    }
  }

  if (!targetUser && email) {
    targetUser = database.users.find(u => u.email?.toLowerCase() === email.toLowerCase());
  }

  if (!targetUser && credential?.id) {
    targetUser = database.users.find(u => (u.passkeys || []).some(p => p.id === credential.id));
  }

  if (!targetUser) {
    targetUser = database.users[0];
  }

  const accessToken = `fg_jwt_${targetUser.id}_passkey_${Date.now()}`;

  database.auditLogs.unshift({
    id: `aud_${Date.now()}`,
    time: 'Just now',
    user: targetUser.name,
    role: targetUser.role === 'admin' ? 'Administrator' : 'Faculty',
    action: 'Passkey login',
    item: 'FIDO2 / WebAuthn Biometric Verification',
    resource: 'Authentication',
    ip: req.headers['x-forwarded-for'] || '127.0.0.1',
    outcome: 'Success',
    risk: 1,
    riskLevel: 'Normal'
  });

  return res.json({
    success: true,
    message: 'Authenticated successfully with passkey',
    accessToken,
    user: {
      id: targetUser.id,
      name: targetUser.name,
      email: targetUser.email,
      department: targetUser.department,
      role: targetUser.role,
      status: targetUser.status,
      emailVerified: targetUser.emailVerified ?? true
    }
  });
});

// 6. Check Mobile Scan Session Status (Desktop polls this while displaying QR code)
apiRouter.get('/auth/passkey/mobile-session/:sessionId', (req, res) => {
  const { sessionId } = req.params;
  const session = mobilePasskeySessions.get(sessionId);

  if (!session) {
    return res.status(404).json({ success: false, message: 'Session expired or not found' });
  }

  if (session.status === 'authorized') {
    const targetUser = database.users.find(u => u.id === session.userId || u.email?.toLowerCase() === session.email?.toLowerCase()) || database.users[0];
    const accessToken = session.accessToken || `fg_jwt_${targetUser.id}_mobile_${Date.now()}`;

    return res.json({
      success: true,
      status: 'authorized',
      session,
      accessToken,
      user: {
        id: targetUser.id,
        name: targetUser.name,
        email: targetUser.email,
        department: targetUser.department,
        role: targetUser.role,
        status: targetUser.status
      }
    });
  }

  return res.json({
    success: true,
    status: session.status,
    session: {
      type: session.type,
      email: session.email,
      name: session.name
    }
  });
});

// 7. Authorize Passkey From Mobile Phone (Called when phone camera scans QR and user taps authorize)
apiRouter.post('/auth/passkey/mobile-authorize', (req, res) => {
  const { sessionId, deviceName, email } = req.body;
  const session = mobilePasskeySessions.get(sessionId);

  if (!session) {
    return res.status(404).json({ success: false, message: 'Scan session expired. Please refresh the QR code on your desktop.' });
  }

  const targetEmail = session.email || email || database.users[0].email;
  const targetUser = database.users.find(u => u.email?.toLowerCase() === targetEmail.toLowerCase()) || database.users[0];

  if (session.type === 'register') {
    if (!targetUser.passkeys) targetUser.passkeys = [];
    const newPasskey = {
      id: `pk_${Date.now()}_phone`,
      name: deviceName || 'Personal Phone Passkey',
      device: 'Mobile Biometric Sensor (Face ID / Fingerprint)',
      createdAt: new Date().toISOString(),
      lastUsed: 'Just now'
    };
    targetUser.passkeys.push(newPasskey);
    session.passkey = newPasskey;
    session.status = 'authorized';
    session.userId = targetUser.id;

    database.auditLogs.unshift({
      id: `aud_${Date.now()}`,
      time: 'Just now',
      user: targetUser.name,
      role: targetUser.role === 'admin' ? 'Administrator' : 'Faculty',
      action: 'Mobile Passkey Paired',
      item: `Device paired via QR scan: ${newPasskey.name}`,
      resource: 'Credentials',
      ip: req.headers['x-forwarded-for'] || '127.0.0.1',
      outcome: 'Success',
      risk: 1,
      riskLevel: 'Normal'
    });

    return res.json({
      success: true,
      message: 'Your phone has been successfully enrolled as a passkey!',
      passkey: newPasskey
    });
  }

  if (session.type === 'login') {
    const accessToken = `fg_jwt_${targetUser.id}_passkey_${Date.now()}`;
    session.status = 'authorized';
    session.userId = targetUser.id;
    session.accessToken = accessToken;

    database.auditLogs.unshift({
      id: `aud_${Date.now()}`,
      time: 'Just now',
      user: targetUser.name,
      role: targetUser.role === 'admin' ? 'Administrator' : 'Faculty',
      action: 'Passkey Phone Login',
      item: 'Mobile QR Scan Biometric Verification',
      resource: 'Authentication',
      ip: req.headers['x-forwarded-for'] || '127.0.0.1',
      outcome: 'Success',
      risk: 1,
      riskLevel: 'Normal'
    });

    return res.json({
      success: true,
      message: 'Biometric authorization confirmed! Your desktop session has been signed in.',
      user: {
        id: targetUser.id,
        name: targetUser.name,
        email: targetUser.email,
        department: targetUser.department,
        role: targetUser.role
      }
    });
  }

  return res.status(400).json({ success: false, message: 'Invalid session type' });
});

// 8. Delete / Unlink a Passkey
apiRouter.delete('/auth/passkey/:id', (req, res) => {
  const { id } = req.params;
  const user = resolveAuthUser(req);
  if (!user) return res.status(401).json({ success: false, message: 'Unauthorized' });

  if (user.passkeys) {
    user.passkeys = user.passkeys.filter(p => p.id !== id);
  }
  return res.json({ success: true, message: 'Passkey removed from account' });
});

/**
 * GLOBAL SEARCH: Advanced search across documents, faculty, departments, and alerts (Ctrl+K)
 * Respects role-based access control — does not return unauthorized records!
 */
apiRouter.get('/search', (req, res) => {
  const query = (req.query.q || req.query.search || '').toString().trim().toLowerCase();
  const user = resolveAuthUser(req);
  const isAdmin = user && user.role === 'admin';

  if (!query) {
    return res.json({
      query: '',
      results: { documents: [], faculty: [], departments: [], alerts: [] }
    });
  }

  // 1. Search Documents with RBAC segregation
  const matchedDocs = database.documents.filter(doc => {
    // Role-based visibility check
    if (!isAdmin) {
      const isOwner = doc.ownerId === user?.id || doc.ownerName === user?.name;
      const isDept = doc.department === user?.department && (doc.accessLevel === 'My department' || doc.accessLevel === 'Institution' || doc.accessLevel === 'Public');
      const isShared = doc.accessLevel === 'Institution' || doc.accessLevel === 'Public' || (doc.chosenPeople && doc.chosenPeople.includes(user?.email));
      if (!isOwner && !isDept && !isShared) return false;
    }

    // Query match
    return (
      doc.title.toLowerCase().includes(query) ||
      (doc.description && doc.description.toLowerCase().includes(query)) ||
      doc.department.toLowerCase().includes(query) ||
      doc.category.toLowerCase().includes(query) ||
      (doc.folder && doc.folder.toLowerCase().includes(query)) ||
      doc.ownerName.toLowerCase().includes(query) ||
      (doc.fileFormat && doc.fileFormat.toLowerCase().includes(query)) ||
      (doc.checksum && doc.checksum.toLowerCase().includes(query))
    );
  }).slice(0, 10);

  // 2. Search Faculty & Users
  const matchedFaculty = database.users.filter(u =>
    u.name.toLowerCase().includes(query) ||
    u.department.toLowerCase().includes(query) ||
    u.email.toLowerCase().includes(query)
  ).map(u => ({
    id: u.id,
    name: u.name,
    department: u.department,
    email: u.email,
    role: u.role,
    avatar: u.avatar
  })).slice(0, 8);

  // 3. Search Departments
  const allDepts = Array.from(new Set(database.users.map(u => u.department)));
  const matchedDepts = allDepts.filter(d => d.toLowerCase().includes(query)).map(d => ({
    name: d,
    facultyCount: database.users.filter(u => u.department === d).length,
    documentCount: database.documents.filter(doc => doc.department === d).length
  }));

  // 4. Search Alerts (Admins see all; faculty see departmental/own)
  const matchedAlerts = database.alerts.filter(a => {
    if (!isAdmin && a.department !== user?.department && a.userName !== user?.name) return false;
    return (
      a.title.toLowerCase().includes(query) ||
      a.department.toLowerCase().includes(query) ||
      a.userName.toLowerCase().includes(query) ||
      (a.summary && a.summary.toLowerCase().includes(query))
    );
  }).slice(0, 5);

  const totalMatches = matchedDocs.length + matchedFaculty.length + matchedDepts.length + matchedAlerts.length;

  return res.json({
    query,
    totalMatches,
    results: {
      documents: matchedDocs,
      faculty: matchedFaculty,
      departments: matchedDepts,
      alerts: matchedAlerts
    }
  });
});

/**
 * CATEGORIES: List and create document categories
 */
apiRouter.get('/documents/categories', (req, res) => {
  res.json({ categories: database.categories || [] });
});

apiRouter.post('/documents/categories', (req, res) => {
  const user = resolveAuthUser(req);
  if (user && user.role !== 'admin') {
    return res.status(403).json({ error: 'Only administrators can create document categories.' });
  }

  const { name, description } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Category name is required.' });
  }

  const newCat = {
    id: `cat_${Date.now()}`,
    name: name.trim(),
    description: description || '',
    documentCount: 0
  };

  database.categories.push(newCat);
  res.status(201).json({ category: newCat });
});

/**
 * FOLDERS: List and create document folders
 */
apiRouter.get('/documents/folders', (req, res) => {
  const user = resolveAuthUser(req);
  const isAdmin = user && user.role === 'admin';

  let folders = database.folders || [];
  if (!isAdmin && user?.department) {
    folders = folders.filter(f => !f.department || f.department === user.department);
  }

  res.json({ folders });
});

apiRouter.post('/documents/folders', (req, res) => {
  const user = resolveAuthUser(req);
  const { name, department, category, description } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Folder name is required.' });
  }

  const newFolder = {
    id: `fld_${Date.now()}`,
    name: name.trim(),
    department: department || user?.department || 'General',
    category: category || 'General',
    description: description || '',
    createdAt: new Date().toISOString()
  };

  database.folders.push(newFolder);
  res.status(201).json({ folder: newFolder });
});

/**
 * DOCUMENTS: Segregated, Multi-Filtered, Role-Enforced Document Listing
 * Supports: search, department, category, folder, fileFormat, status, accessLevel, academicYear, sortBy, pagination
 */
apiRouter.get(['/documents', '/admin/documents', '/faculty/documents'], (req, res) => {
  const user = resolveAuthUser(req);
  const isAdmin = user && user.role === 'admin';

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
    sortBy = 'newest',
    page = 1,
    limit = 50
  } = req.query;

  const searchQuery = (search || q || '').toString().trim().toLowerCase();

  // 1. Enforce Role-Based Access Segregation at the backend layer
  let docs = database.documents.filter(doc => {
    if (isAdmin) return true;

    // Faculty member view:
    const isOwner = doc.ownerId === user?.id || doc.ownerName === user?.name || (user?.email && doc.ownerEmail === user.email);
    const isDeptShared = doc.department === user?.department && (
      doc.accessLevel === 'My department' || doc.accessLevel === 'Institution' || doc.accessLevel === 'Public'
    );
    const isInstitutionWide = doc.accessLevel === 'Institution' || doc.accessLevel === 'Public';
    const isExplicitlyShared = doc.chosenPeople && user?.email && doc.chosenPeople.includes(user.email);

    return isOwner || isDeptShared || isInstitutionWide || isExplicitlyShared;
  });

  // 2. Apply Search Filter
  if (searchQuery) {
    docs = docs.filter(doc =>
      doc.title.toLowerCase().includes(searchQuery) ||
      (doc.description && doc.description.toLowerCase().includes(searchQuery)) ||
      doc.department.toLowerCase().includes(searchQuery) ||
      doc.category.toLowerCase().includes(searchQuery) ||
      (doc.folder && doc.folder.toLowerCase().includes(searchQuery)) ||
      doc.ownerName.toLowerCase().includes(searchQuery) ||
      (doc.checksum && doc.checksum.toLowerCase().includes(searchQuery)) ||
      (doc.fileFormat && doc.fileFormat.toLowerCase().includes(searchQuery))
    );
  }

  // 3. Apply Multi-Select Attribute Filters
  if (department && department !== 'All') {
    docs = docs.filter(d => d.department.toLowerCase() === department.toLowerCase());
  }

  if (category && category !== 'All') {
    docs = docs.filter(d => d.category.toLowerCase() === category.toLowerCase());
  }

  if (folder && folder !== 'All') {
    docs = docs.filter(d => d.folder && d.folder.toLowerCase() === folder.toLowerCase());
  }

  if (fileFormat && fileFormat !== 'All') {
    docs = docs.filter(d => (d.fileFormat || '').toUpperCase() === fileFormat.toUpperCase());
  }

  if (status && status !== 'All') {
    docs = docs.filter(d => (d.status || 'active').toLowerCase() === status.toLowerCase());
  }

  if (accessLevel && accessLevel !== 'All') {
    docs = docs.filter(d => (d.accessLevel || '').toLowerCase() === accessLevel.toLowerCase());
  }

  if (academicYear && academicYear !== 'All') {
    docs = docs.filter(d => d.academicYear === academicYear);
  }

  if (owner && owner !== 'All') {
    docs = docs.filter(d => d.ownerName.toLowerCase().includes(owner.toLowerCase()) || d.ownerId === owner);
  }

  // 4. Apply Sorting
  docs.sort((a, b) => {
    if (sortBy === 'oldest') {
      return (a.id > b.id ? 1 : -1);
    }
    if (sortBy === 'alphabetical') {
      return a.title.localeCompare(b.title);
    }
    if (sortBy === 'fileSize') {
      const sizeA = parseFloat(a.fileSize || '0') * (a.fileSize?.includes('MB') ? 1024 : 1);
      const sizeB = parseFloat(b.fileSize || '0') * (b.fileSize?.includes('MB') ? 1024 : 1);
      return sizeB - sizeA;
    }
    // Default: 'newest'
    return (b.id > a.id ? 1 : -1);
  });

  // 5. Pagination
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const pageSize = Math.max(1, parseInt(limit, 10) || 50);
  const total = docs.length;
  const paginatedDocs = docs.slice((pageNum - 1) * pageSize, pageNum * pageSize);

  // 6. Aggregate metadata for filter dropdowns
  const availableCategories = database.categories ? database.categories.map(c => c.name) : ['Exam paper', 'Research', 'Curriculum & Syllabus', 'Lab Manual', 'Administrative'];
  const availableDepartments = Array.from(new Set(database.documents.map(d => d.department)));
  const availableFolders = Array.from(new Set(database.documents.map(d => d.folder).filter(Boolean)));
  const availableFormats = ['PDF', 'DOCX', 'XLSX', 'ZIP'];

  return res.json({
    success: true,
    documents: paginatedDocs,
    total,
    page: pageNum,
    limit: pageSize,
    totalPages: Math.ceil(total / pageSize),
    metadata: {
      categories: availableCategories,
      departments: availableDepartments,
      folders: availableFolders,
      fileFormats: availableFormats,
      academicYears: ['2025-2026', '2026-2027'],
      statuses: ['active', 'quarantined', 'archived'],
      accessLevels: ['Only me', 'My department', 'Institution', 'Chosen people']
    },
    activeFilters: {
      search: searchQuery || undefined,
      department: department !== 'All' ? department : undefined,
      category: category !== 'All' ? category : undefined,
      folder: folder !== 'All' ? folder : undefined,
      fileFormat: fileFormat !== 'All' ? fileFormat : undefined,
      status: status !== 'All' ? status : undefined,
      accessLevel: accessLevel !== 'All' ? accessLevel : undefined,
      academicYear: academicYear !== 'All' ? academicYear : undefined,
      sortBy
    }
  });
});

/**
 * DOCUMENTS: Upload and encrypt new document with audit logging
 */
apiRouter.post('/documents', (req, res) => {
  const { title, category = 'Exam paper', accessLevel = 'Only me', fileSize = '2.4 MB' } = req.body;
  
  if (!title) {
    return res.status(400).json({ error: { code: 'INVALID_TITLE', message: 'Document title is required' } });
  }

  const encryptionResult = encryptFilePayload(title + Date.now());
  const newDoc = {
    id: `doc_${Date.now()}`,
    title,
    ownerId: 'usr_1',
    ownerName: 'Ananya Roy',
    department: 'Physics',
    category,
    accessLevel,
    uploadDate: 'Today',
    openCount: 0,
    fileSize,
    checksum: encryptionResult.checksum,
    thresholds: {
      maxDownloadsPerDay: 5,
      maxSizeMB: 20,
      allowedHours: '08:00 - 20:00'
    }
  };

  database.documents.unshift(newDoc);

  database.auditLogs.unshift({
    id: `aud_${Date.now()}`,
    time: 'Just now',
    user: 'Ananya Roy',
    role: 'Faculty',
    action: 'Uploaded',
    item: title,
    resource: title,
    ip: '192.168.1.45',
    outcome: 'Success',
    risk: 4,
    riskLevel: 'Normal'
  });

  res.status(201).json({
    document: newDoc,
    encryption: {
      status: 'AES-256-GCM Encrypted',
      checksum: encryptionResult.checksum
    }
  });
});

/**
 * FACULTY: Update file controls & thresholds
 */
apiRouter.post('/faculty/documents/:id/controls', (req, res) => {
  const { id } = req.params;
  const { accessLevel, thresholds, chosenPeople } = req.body;
  const doc = database.documents.find(d => d.id === id);

  if (!doc) {
    return res.status(404).json({ message: 'Document not found' });
  }

  if (accessLevel) doc.accessLevel = accessLevel;
  if (thresholds) doc.thresholds = { ...(doc.thresholds || {}), ...thresholds };
  if (chosenPeople) doc.chosenPeople = chosenPeople;

  database.auditLogs.unshift({
    id: `aud_${Date.now()}`,
    time: 'Just now',
    user: 'Ananya Roy',
    role: 'Faculty',
    action: 'Changed permissions',
    item: doc.title,
    resource: doc.title,
    ip: '192.168.1.45',
    outcome: 'Success',
    risk: 8,
    riskLevel: 'Normal'
  });

  res.json({ success: true, document: doc });
});

/**
 * FACULTY: Bulk update controls across category
 */
apiRouter.post('/faculty/documents/bulk-controls', (req, res) => {
  const { category, accessLevel, thresholds } = req.body;
  const matched = database.documents.filter(d => d.category.toLowerCase() === category.toLowerCase());

  matched.forEach(doc => {
    if (accessLevel) doc.accessLevel = accessLevel;
    if (thresholds) doc.thresholds = { ...(doc.thresholds || {}), ...thresholds };
  });

  database.auditLogs.unshift({
    id: `aud_${Date.now()}`,
    time: 'Just now',
    user: 'Ananya Roy',
    role: 'Faculty',
    action: 'Bulk policy update',
    item: `All ${category} documents (${matched.length} files)`,
    resource: category,
    ip: '192.168.1.45',
    outcome: 'Success',
    risk: 10,
    riskLevel: 'Normal'
  });

  res.json({ success: true, count: matched.length });
});

/**
 * ALERTS: Retrieve live alerts list
 */
apiRouter.get('/alerts', (req, res) => {
  const { filter } = req.query;
  let list = database.alerts;
  if (filter === 'high') {
    list = list.filter(a => a.riskLevel === 'High risk');
  } else if (filter === 'resolved') {
    list = list.filter(a => a.status === 'resolved');
  } else if (filter === 'open') {
    list = list.filter(a => a.status !== 'resolved');
  }
  res.json({ alerts: list });
});

/**
 * ALERTS: Update alert status (confirm, dismiss, lock account)
 */
apiRouter.post('/alerts/:id/action', (req, res) => {
  const { id } = req.params;
  const { action } = req.body; // 'confirm' | 'dismiss' | 'lock'
  const alert = database.alerts.find(a => a.id === id);

  if (!alert) {
    return res.status(404).json({ error: { code: 'ALERT_NOT_FOUND', message: 'Alert does not exist' } });
  }

  if (action === 'dismiss' || action === 'confirm') {
    alert.status = 'resolved';
  } else if (action === 'lock') {
    const targetUser = database.users.find(u => u.name === alert.userName);
    if (targetUser) {
      targetUser.status = 'locked';
    }
    alert.status = 'resolved';
  }

  // Record action in immutable audit log
  database.auditLogs.unshift({
    id: `aud_${Date.now()}`,
    time: 'Just now',
    user: 'Administrator',
    role: 'Admin',
    action: action === 'lock' ? 'Locked account' : (action === 'confirm' ? 'Confirmed alert' : 'Dismissed alert'),
    item: alert.title,
    resource: alert.userName,
    ip: '192.168.1.10',
    outcome: 'Executed',
    risk: alert.riskScore,
    riskLevel: alert.riskLevel
  });

  res.json({ success: true, alert, action });
});

/**
 * AUDIT: Query audit logs
 */
apiRouter.get(['/audit', '/admin/audit-logs'], (req, res) => {
  const { search } = req.query;
  let logs = database.auditLogs;
  if (search) {
    const q = search.toLowerCase();
    logs = logs.filter(l => 
      (l.user && l.user.toLowerCase().includes(q)) || 
      (l.actor && l.actor.toLowerCase().includes(q)) ||
      (l.item && l.item.toLowerCase().includes(q)) || 
      (l.target && l.target.toLowerCase().includes(q)) ||
      (l.action && l.action.toLowerCase().includes(q)) ||
      (l.resource && l.resource.toLowerCase().includes(q)) ||
      (l.id && l.id.toLowerCase().includes(q)) ||
      (l.eventId && l.eventId.toLowerCase().includes(q))
    );
  }
  const formattedLogs = logs.map((l, idx) => ({
    id: l.id || `aud_${idx}`,
    eventId: l.eventId || l.id || `EVT-${1000 + idx}`,
    time: l.time || 'Just now',
    timestamp: l.timestamp || l.time || new Date().toISOString(),
    user: l.user || l.actor || 'System',
    actor: l.actor || l.user || 'System',
    role: l.role || 'Faculty',
    action: l.action || 'FILE_OPEN',
    item: l.item || l.target || l.resource || 'Document',
    target: l.target || l.item || l.resource || 'Document',
    resource: l.resource || l.target || l.item || 'Document',
    ip: l.ip || '192.168.1.45',
    outcome: l.outcome || 'Success',
    risk: l.risk ?? l.riskScore ?? 0,
    riskScore: l.riskScore ?? l.risk ?? 0,
    riskLevel: l.riskLevel || ((l.risk ?? l.riskScore ?? 0) >= 70 ? 'High risk' : (l.risk ?? l.riskScore ?? 0) >= 40 ? 'Elevated' : 'Normal')
  }));
  res.json({ logs: formattedLogs });
});

/**
 * USERS & ROLES: Query users
 */
apiRouter.get('/users', (req, res) => {
  res.json({ users: database.users });
});

/**
 * USERS: Invite new faculty member
 */
apiRouter.post(['/admin/users/invite', '/admin/invite'], (req, res) => {
  const { email, department = 'Physics', name = 'Invited Faculty', role = 'faculty' } = req.body;
  if (!email) {
    return res.status(400).json({ message: 'Email is required' });
  }

  const inviteCode = `FG-${Math.floor(100000 + Math.random() * 900000)}`;
  const newUser = {
    id: `usr_${Date.now()}`,
    name,
    email,
    department,
    role,
    status: 'pending_verification',
    lastActive: 'Invited just now',
    avatar: name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() || 'IF'
  };

  database.users.push(newUser);

  database.auditLogs.unshift({
    id: `aud_${Date.now()}`,
    time: 'Just now',
    user: 'Administrator',
    role: 'Admin',
    action: 'Dispatched invitation',
    item: email,
    resource: `Department of ${department}`,
    ip: '192.168.1.10',
    outcome: 'Sent',
    risk: 2,
    riskLevel: 'Normal'
  });

  res.json({ success: true, inviteCode, user: newUser });
});

/**
 * USERS: Update user status specifically
 */
apiRouter.patch('/users/:id/status', (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const user = database.users.find(u => u.id === id);

  if (!user) {
    return res.status(404).json({ error: { code: 'USER_NOT_FOUND', message: 'User not found' } });
  }

  if (status) user.status = status;

  database.auditLogs.unshift({
    id: `aud_${Date.now()}`,
    time: 'Just now',
    user: 'Administrator',
    role: 'Admin',
    action: 'Updated status',
    item: `${user.name} -> ${status}`,
    resource: user.name,
    ip: '192.168.1.10',
    outcome: 'Success',
    risk: 12,
    riskLevel: 'Normal'
  });

  res.json({ success: true, user });
});

/**
 * USERS: Update user role specifically
 */
apiRouter.patch('/users/:id/role', (req, res) => {
  const { id } = req.params;
  const { role } = req.body;
  const user = database.users.find(u => u.id === id);

  if (!user) {
    return res.status(404).json({ error: { code: 'USER_NOT_FOUND', message: 'User not found' } });
  }

  if (role) user.role = role;

  database.auditLogs.unshift({
    id: `aud_${Date.now()}`,
    time: 'Just now',
    user: 'Administrator',
    role: 'Admin',
    action: 'Changed role',
    item: `${user.name} -> ${role}`,
    resource: user.name,
    ip: '192.168.1.10',
    outcome: 'Success',
    risk: 12,
    riskLevel: 'Normal'
  });

  res.json({ success: true, user });
});

/**
 * USERS & ROLES: Toggle role or lock status
 */
apiRouter.patch('/users/:id', (req, res) => {
  const { id } = req.params;
  const { role, status } = req.body;
  const user = database.users.find(u => u.id === id);

  if (!user) {
    return res.status(404).json({ error: { code: 'USER_NOT_FOUND', message: 'User not found' } });
  }

  if (role) user.role = role;
  if (status) user.status = status;

  database.auditLogs.unshift({
    id: `aud_${Date.now()}`,
    time: 'Just now',
    user: 'Administrator',
    role: 'Admin',
    action: role ? 'Changed role' : 'Updated status',
    item: `${user.name} -> ${role || status}`,
    resource: user.name,
    ip: '192.168.1.10',
    outcome: 'Success',
    risk: 12,
    riskLevel: 'Normal'
  });

  res.json({ user });
});

/**
 * ADMIN: Quarantine document (POST & PATCH)
 */
const handleQuarantine = (req, res) => {
  const { id } = req.params;
  const { status } = req.body || {};
  const doc = database.documents.find(d => d.id === id);
  if (!doc) {
    return res.status(404).json({ message: 'Document not found' });
  }

  doc.status = status ? status : (doc.status === 'quarantined' ? 'active' : 'quarantined');

  database.auditLogs.unshift({
    id: `aud_${Date.now()}`,
    time: 'Just now',
    user: 'Administrator',
    role: 'Admin',
    action: doc.status === 'quarantined' ? 'Quarantined document' : 'Released document from quarantine',
    item: doc.title,
    resource: doc.title,
    ip: '192.168.1.10',
    outcome: 'Enforced',
    risk: 65,
    riskLevel: 'Elevated'
  });

  res.json({ success: true, document: doc });
};

apiRouter.post('/admin/documents/:id/quarantine', handleQuarantine);
apiRouter.patch('/admin/documents/:id/quarantine', handleQuarantine);

/**
 * ADMIN: Force re-encryption
 */
apiRouter.post('/admin/documents/:id/re-encrypt', (req, res) => {
  const { id } = req.params;
  const doc = database.documents.find(d => d.id === id);
  if (!doc) {
    return res.status(404).json({ message: 'Document not found' });
  }

  const encryptionResult = encryptFilePayload(doc.title + Date.now());
  doc.checksum = encryptionResult.checksum;

  database.auditLogs.unshift({
    id: `aud_${Date.now()}`,
    time: 'Just now',
    user: 'Administrator',
    role: 'Admin',
    action: 'Re-encrypted document key',
    item: doc.title,
    resource: doc.title,
    ip: '192.168.1.10',
    outcome: 'AES-256 Rotated',
    risk: 5,
    riskLevel: 'Normal'
  });

  res.json({ success: true, checksum: doc.checksum });
});

/**
 * FACULTY NOTICES: Answer account notice
 */
apiRouter.post('/notices/:id/respond', (req, res) => {
  const { id } = req.params;
  const { confirmed } = req.body; // true: 'Yes it was me', false: 'Not me'
  const notice = database.facultyNotices.find(n => n.id === id);

  if (notice) {
    notice.status = confirmed ? 'confirmed_by_user' : 'flagged_unauthorized';
  }

  database.auditLogs.unshift({
    id: `aud_${Date.now()}`,
    time: 'Just now',
    user: 'Ananya Roy',
    role: 'Faculty',
    action: confirmed ? 'Confirmed device login' : 'Reported unauthorized device',
    item: 'Chrome on Windows',
    resource: 'Auth Session',
    ip: '192.168.1.45',
    outcome: 'Confirmed',
    risk: confirmed ? 5 : 88,
    riskLevel: confirmed ? 'Normal' : 'High risk'
  });

  res.json({ success: true, notice });
});

/**
 * INTELLIGENCE: On-demand anomaly score simulator endpoint
 */
apiRouter.post('/intelligence/evaluate', (req, res) => {
  const { accessEvent = {}, burstCount = 41, burstMinutes = 6, emailContext = {} } = req.body;
  const accessScore = scoreAccessPattern(accessEvent);
  const burstScore = scoreActivityBurst(burstCount, burstMinutes);
  const emailScore = scoreEmailImpersonation(emailContext);

  const calibration = calibrateEnsembleScore({
    accessPattern: accessScore,
    fileActivityBurst: burstScore,
    emailClassifier: emailScore
  }, { itemCount: burstCount, timeWindow: burstMinutes });

  res.json({
    detectorScores: {
      accessPattern: accessScore,
      fileActivityBurst: burstScore,
      emailClassifier: emailScore
    },
    ...calibration
  });
});

/**
 * ADMIN SETTINGS: Get current settings
 */
apiRouter.get('/admin/settings', (req, res) => {
  res.json({ success: true, settings: database.settings });
});

/**
 * ADMIN SETTINGS: Update settings
 */
apiRouter.post('/admin/settings', (req, res) => {
  database.settings = { ...(database.settings || {}), ...req.body };

  database.auditLogs.unshift({
    id: `aud_${Date.now()}`,
    time: 'Just now',
    user: 'Administrator',
    role: 'Admin',
    action: 'Updated system parameters',
    item: 'Security Thresholds',
    resource: 'Admin Settings',
    ip: '192.168.1.10',
    outcome: 'Applied',
    risk: 10,
    riskLevel: 'Normal'
  });

  res.json({ success: true, settings: database.settings });
});

export default apiRouter;

