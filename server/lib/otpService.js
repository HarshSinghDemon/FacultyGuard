/**
 * LAYER 2 — CRYPTOGRAPHIC OTP GENERATION, STORAGE & RATE LIMITING
 * Mandates:
 * - Generate 6-digit OTP using crypto.randomInt
 * - Store only HMAC-SHA256 hash in Upstash Redis
 * - Expire automatically after 10 minutes (600 seconds)
 * - Invalidate previous codes when new code is requested
 * - Enforce resend cooldown (60s) and attempt limits (max 5 incorrect tries)
 * - Safe timing-equal verification to prevent timing side-channel attacks
 * - Immediate deletion upon successful verification to prevent replay
 * - Dynamic recipient only: recipient email comes solely from user request
 */

import crypto from 'crypto';
import { redis } from './redis.js';
import { sendOtpEmail } from './mailer.js';

const OTP_EXPIRY_SECONDS = 600; // 10 minutes
const COOLDOWN_SECONDS = 60; // 1 minute cooldown
const MAX_ATTEMPTS = 5;
const HOURLY_LIMIT = 5;

const OTP_SECRET = process.env.OTP_SECRET || 'fg_academic_integrity_otp_hmac_secret_2026';

/**
 * Computes a secure HMAC-SHA256 digest of the OTP bound to the user's email.
 */
function hashOtp(email, otp) {
  return crypto
    .createHmac('sha256', OTP_SECRET)
    .update(`${email.toLowerCase().trim()}:${otp.trim()}`)
    .digest('hex');
}

/**
 * Generates and dispatches a cryptographically secure OTP.
 * Strictly dynamically routes to the email supplied in request.
 * @param {string} email - Recipient email from request body
 * @param {string} [ip='127.0.0.1'] - Client IP address for rate limiting
 * @returns {Promise<{ success: boolean, messageId?: string, status?: number, deliveryStatus?: string, error?: string, devOtp?: string }>}
 */
export async function generateAndSendOtp(email, ip = '127.0.0.1') {
  if (!email || typeof email !== 'string' || !email.includes('@')) {
    return {
      success: false,
      status: 400,
      error: 'A valid email address is required.'
    };
  }

  // Strictly dynamic recipient normalization
  const normalizedEmail = email.toLowerCase().trim();

  // 1. IP Rate Limiting (max 15 requests per 15 minutes)
  const ipKey = `rate:ip:${ip}`;
  const ipCount = await redis.incr(ipKey);
  if (ipCount === 1) {
    await redis.expire(ipKey, 900);
  }
  if (ipCount > 15) {
    return {
      success: false,
      status: 429,
      error: 'Too many requests from your network. Please wait a few minutes before trying again.'
    };
  }

  // 2. Email Resend Cooldown (60 seconds)
  const cooldownKey = `cooldown:otp:${normalizedEmail}`;
  const isCoolingDown = await redis.get(cooldownKey);
  if (isCoolingDown) {
    return {
      success: false,
      status: 429,
      error: 'Please wait at least 60 seconds before requesting another verification code.'
    };
  }

  // 3. Email 15-min Request Cap (max 5 requests per 15 minutes)
  const emailRateKey = `rate:email:${normalizedEmail}`;
  const emailCount = await redis.incr(emailRateKey);
  if (emailCount === 1) {
    await redis.expire(emailRateKey, 900);
  }
  if (emailCount > HOURLY_LIMIT) {
    return {
      success: false,
      status: 429,
      error: 'Too many verification code requests for this email. Please wait 15 minutes.'
    };
  }

  // 4. Generate cryptographically secure 6-digit OTP
  const rawOtp = crypto.randomInt(100000, 1000000).toString();
  const hashedOtp = hashOtp(normalizedEmail, rawOtp);

  // 5. Send verification email via Resend to the DYNAMIC recipient
  const mailResult = await sendOtpEmail({
    to: normalizedEmail,
    otp: rawOtp,
    expirationMinutes: 10
  });

  if (!mailResult.success) {
    // If Resend rejected or failed, DO NOT store OTP in Redis or claim success
    return {
      success: false,
      status: mailResult.status || 502,
      error: mailResult.error || 'Failed to dispatch verification email through provider.'
    };
  }

  // 6. Store hashed OTP in Redis with 10-minute expiration
  const otpKey = `otp:${normalizedEmail}`;
  const payload = {
    hash: hashedOtp,
    attempts: 0,
    maxAttempts: MAX_ATTEMPTS,
    createdAt: Date.now(),
    expiresAt: Date.now() + OTP_EXPIRY_SECONDS * 1000,
    messageId: mailResult.messageId || null,
    deliveryStatus: 'accepted', // Explicitly labeled as accepted, NOT delivered
    recipient: normalizedEmail
  };

  await redis.set(otpKey, JSON.stringify(payload), {
    ex: OTP_EXPIRY_SECONDS
  });

  // 7. Set 60-second cooldown in Redis
  await redis.set(cooldownKey, '1', { ex: COOLDOWN_SECONDS });

  const isProduction = process.env.NODE_ENV === 'production';

  return {
    success: true,
    messageId: mailResult.messageId,
    deliveryStatus: 'accepted',
    recipient: normalizedEmail,
    // Strictly omit devOtp in production environments
    ...(isProduction ? {} : { devOtp: rawOtp })
  };
}

/**
 * Validates a user-supplied 6-digit OTP against the hash in Redis.
 * @param {string} email
 * @param {string} code
 * @returns {Promise<{ success: boolean, status?: number, error?: string, remainingAttempts?: number }>}
 */
export async function verifyOtp(email, code) {
  if (!email || !code) {
    return {
      success: false,
      status: 400,
      error: 'Email and verification code are required.'
    };
  }

  const normalizedEmail = email.toLowerCase().trim();
  const otpKey = `otp:${normalizedEmail}`;

  const rawRecord = await redis.get(otpKey);
  if (!rawRecord) {
    return {
      success: false,
      status: 400,
      error: 'Verification code has expired or is invalid. Please request a new one.'
    };
  }

  const record = typeof rawRecord === 'string' ? JSON.parse(rawRecord) : rawRecord;

  // Check expiration timestamp
  if (Date.now() > record.expiresAt) {
    await redis.del(otpKey);
    return {
      success: false,
      status: 400,
      error: 'Verification code has expired. Please request a new code.'
    };
  }

  // Check brute force attempt limit
  if (record.attempts >= record.maxAttempts) {
    await redis.del(otpKey);
    return {
      success: false,
      status: 429,
      error: 'Too many incorrect attempts. This code has been invalidated for security. Please request a new code.'
    };
  }

  // Timing-safe HMAC comparison
  const candidateHash = hashOtp(normalizedEmail, code);
  let isMatch = false;

  try {
    const candidateBuf = Buffer.from(candidateHash, 'hex');
    const recordBuf = Buffer.from(record.hash, 'hex');

    if (candidateBuf.length === recordBuf.length) {
      isMatch = crypto.timingSafeEqual(candidateBuf, recordBuf);
    }
  } catch (err) {
    isMatch = false;
  }

  if (!isMatch) {
    record.attempts += 1;
    const remainingAttempts = Math.max(0, record.maxAttempts - record.attempts);

    if (remainingAttempts === 0) {
      await redis.del(otpKey);
      return {
        success: false,
        status: 429,
        error: 'Too many incorrect attempts. This code has been invalidated. Please request a new one.'
      };
    } else {
      const remainingSeconds = Math.max(1, Math.floor((record.expiresAt - Date.now()) / 1000));
      await redis.set(otpKey, JSON.stringify(record), { ex: remainingSeconds });
      return {
        success: false,
        status: 400,
        error: `Incorrect verification code. ${remainingAttempts} attempt(s) remaining.`,
        remainingAttempts
      };
    }
  }

  // Code verified successfully! Delete immediately to prevent replay
  await redis.del(otpKey);

  return {
    success: true,
    email: normalizedEmail
  };
}
