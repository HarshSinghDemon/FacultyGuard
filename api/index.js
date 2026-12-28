/**
 * VERCEL SERVERLESS API ENTRY POINT
 * Handles all /api and /api/* requests routed via vercel.json rewrite (?__fg_path=$1),
 * restores original /api/<subpath> URLs, awaits Express response completion,
 * and surfaces safe, non-secret bootstrap error codes/names if runtime init fails.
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

function normalizeVercelRequestUrl(req) {
  try {
    const rawUrl = req.url || '/api';
    const parsed = new URL(rawUrl, 'http://localhost');
    const fgPath = parsed.searchParams.get('__fg_path');
    if (fgPath !== null) {
      parsed.searchParams.delete('__fg_path');
      const cleanSubpath = String(fgPath).replace(/^\/+/, '');
      const qs = parsed.searchParams.toString();
      req.url = `/api/${cleanSubpath}${qs ? `?${qs}` : ''}`;
    } else if (!rawUrl.startsWith('/api')) {
      req.url = `/api${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`;
    }
  } catch {
    // Keep original req.url if parsing fails
  }
}

function sanitizeDiagnosticMessage(err) {
  const raw = String(err?.message || 'Unknown server initialization failure')
    .split('\n')[0]
    .slice(0, 180);
  return raw
    .replace(/https?:\/\/[^\s'"]+/gi, '[URL_REDACTED]')
    .replace(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g, '[TOKEN_REDACTED]');
}

export default async function handler(req, res) {
  const requestId =
    (typeof req.headers['x-vercel-id'] === 'string' && req.headers['x-vercel-id'].trim()) ||
    (typeof req.headers['x-request-id'] === 'string' && req.headers['x-request-id'].trim()) ||
    crypto.randomUUID();

  if (!res.getHeader('X-Request-Id')) {
    res.setHeader('X-Request-Id', requestId);
  }

  normalizeVercelRequestUrl(req);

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
          code: err?.code || err?.name || 'API_BOOTSTRAP_ERROR',
          detail: sanitizeDiagnosticMessage(err),
          message: 'Backend API failed to initialize.',
        })
      );
    }
  }
}
