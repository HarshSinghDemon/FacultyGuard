/**
 * LAYER 2 — EXPRESS APPLICATION INSTANCE
 * Configures REST routing, JSON parsing, health checks, and Vercel Cron handlers.
 * Decoupled from the HTTP server listener so it can be deployed as a Vercel Serverless Function
 * or run locally via server.ts.
 */

import express from 'express';
import crypto from 'crypto';
import { apiRouter } from './apiRouter.js';
import { createInternalWeeklyReportsRouter } from './routes/internalWeeklyReports.js';
import { database } from './dataStore.js';
import { sendWeeklyReportsToAllUsers } from './jobs/weeklyReportJob.js';
import { processPendingDetectionBatch } from './security/eventCollector.js';

export const app = express();

// Trust first proxy (Vercel / reverse proxies) for accurate client IP & x-forwarded-proto
app.set('trust proxy', 1);

// Enforce HTTPS in deployed production environments without breaking localhost development
app.use((req, res, next) => {
  const host = (req.get('host') || '').toLowerCase();
  const isLocal = host.startsWith('localhost') || host.startsWith('127.0.0.1') || host.startsWith('0.0.0.0');
  const forwardedProto = (req.get('x-forwarded-proto') || '').split(',')[0].trim().toLowerCase();

  if (!isLocal && (process.env.NODE_ENV === 'production' || process.env.VERCEL) && forwardedProto === 'http') {
    return res.redirect(301, `https://${req.get('host')}${req.originalUrl}`);
  }

  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), usb=()');

  if (!isLocal && (forwardedProto === 'https' || req.secure)) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  // Careful CSP supporting Firebase Auth, Supabase Storage signed URLs, Google Fonts, and WebAuthn
  const supabaseOrigin = process.env.SUPABASE_URL || 'https://*.supabase.co';
  const devWs = process.env.NODE_ENV !== 'production' && !process.env.VERCEL ? ' ws://localhost:* ws://127.0.0.1:*' : '';
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com https://www.gstatic.com https://challenges.cloudflare.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      `img-src 'self' data: blob: https: ${supabaseOrigin}`,
      `connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com ${supabaseOrigin} wss:${devWs}`,
      `frame-src 'self' https://*.firebaseapp.com ${supabaseOrigin} https://challenges.cloudflare.com`,
      "object-src 'none'",
      "worker-src 'self' blob:",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join('; ')
  );

  next();
});

// Strict request payload size cap + capture exact rawBody for HMAC-SHA256 verification
app.use(
  express.json({
    limit: '2mb',
    verify: (req, _res, buf) => {
      req.rawBody = buf.toString('utf8');
    },
  })
);

// Attach correlation request ID to every API request and response for log tracing
app.use((req, res, next) => {
  const incomingId =
    (typeof req.headers['x-vercel-id'] === 'string' && req.headers['x-vercel-id'].trim()) ||
    (typeof req.headers['x-request-id'] === 'string' && req.headers['x-request-id'].trim());
  const requestId = incomingId || crypto.randomUUID();
  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);
  next();
});

// Never publicly cache private/authenticated API payloads or signed URLs
app.use('/api', (req, res, next) => {
  res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  next();
});

// Health check endpoint (handles both /api/health and /health)
app.get(['/api/health', '/health'], (req, res) => {
  res.json({
    status: 'ok',
    service: 'Faculty Guard API Layer 2',
    timestamp: new Date().toISOString(),
    environment: process.env.VERCEL ? 'vercel-serverless' : (process.env.NODE_ENV || 'development')
  });
});

// Vercel Cron Job handler for automated Monday 8:00 AM weekly report dispatch
app.all(['/api/jobs/weekly-report', '/jobs/weekly-report'], async (req, res) => {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers['authorization'];

  // If CRON_SECRET is configured in Vercel, verify authorization header
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized cron dispatch'
    });
  }

  console.log('[Vercel Cron] Executing scheduled weekly report distribution...');
  try {
    const summary = await sendWeeklyReportsToAllUsers(database);
    return res.json({
      success: true,
      timestamp: new Date().toISOString(),
      summary
    });
  } catch (err) {
    console.error('[Vercel Cron] Error during scheduled report execution:', err);
    return res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

// Durable background worker endpoint for processing pending Layer-B ML detection queue
app.all(['/api/jobs/security-detection', '/jobs/security-detection'], async (req, res) => {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers['authorization'];
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return res.status(401).json({ success: false, message: 'Unauthorized security worker dispatch' });
  }
  try {
    const result = await processPendingDetectionBatch({ limit: 25 });
    return res.json({ success: true, timestamp: new Date().toISOString(), ...result });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// Mount internal HMAC-SHA256 Google Apps Script worker endpoints
app.use('/api/internal/weekly-reports', createInternalWeeklyReportsRouter({ database }));

// Mount Layer 2 REST API Router
app.use('/api', apiRouter);

// On Vercel or environments where /api might be stripped, only route non-HTML / API requests
if (process.env.VERCEL) {
  app.use((req, res, next) => {
    // If request explicitly accepts HTML and is not an XHR/API call, defer to SPA handler
    if (req.accepts('html') && !req.xhr && !req.headers.authorization && !req.path.startsWith('/api')) {
      return next();
    }
    return apiRouter(req, res, next);
  });
}

export default app;
