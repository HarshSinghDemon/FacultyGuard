/**
 * VERCEL SERVERLESS CATCH-ALL API ENTRY POINT
 * Handles all /api/* requests natively on Vercel without stripping subpaths,
 * awaits response completion safely, and guards against opaque cold-start crashes.
 */

import 'dotenv/config';
import crypto from 'crypto';

let cachedApp = null;

async function getApp() {
  if (cachedApp) return cachedApp;
  const mod = await import('../server/app.js');
  cachedApp = mod.default || mod.app;
  return cachedApp;
}

export default async function handler(req, res) {
  const requestId =
    (typeof req.headers['x-vercel-id'] === 'string' && req.headers['x-vercel-id'].trim()) ||
    (typeof req.headers['x-request-id'] === 'string' && req.headers['x-request-id'].trim()) ||
    crypto.randomUUID();

  if (!res.getHeader('X-Request-Id')) {
    res.setHeader('X-Request-Id', requestId);
  }

  try {
    const app = await getApp();
    await new Promise((resolve, reject) => {
      res.once('finish', resolve);
      res.once('close', resolve);
      try {
        app(req, res, (err) => {
          if (err) reject(err);
          else resolve();
        });
      } catch (err) {
        reject(err);
      }
    });
  } catch (err) {
    console.error(`[Vercel API Error] [req=${requestId}]`, err?.stack || err?.message || err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
      res.end(
        JSON.stringify({
          success: false,
          state: 'connection_error',
          requestId,
          code: 'API_BOOTSTRAP_ERROR',
          message: 'Backend API failed to process request.',
        })
      );
    }
  }
}
