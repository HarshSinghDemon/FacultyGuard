/**
 * LAYER 2 — EXPRESS APPLICATION INSTANCE
 * Configures REST routing, JSON parsing, health checks, and Vercel Cron handlers.
 * Decoupled from the HTTP server listener so it can be deployed as a Vercel Serverless Function
 * or run locally via server.ts.
 */

import express from 'express';
import { apiRouter } from './apiRouter.js';
import { database } from './dataStore.js';
import { sendWeeklyReportsToAllUsers } from './jobs/weeklyReportJob.js';

export const app = express();

// Parse JSON request bodies with generous limits for file metadata
app.use(express.json());

// Trust first proxy for accurate client IP identification on Vercel / reverse proxies
app.set('trust proxy', 1);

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
