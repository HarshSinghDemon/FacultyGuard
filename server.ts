/**
 * SERVER ENTRY POINT — EXPRESS + VITE (LOCAL & STANDALONE)
 * Orchestrates Layer 2 REST endpoints and serves the Layer 1 React frontend.
 */

import 'dotenv/config';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { app } from './server/app.js';
import { database } from './server/dataStore.js';
import { initWeeklyReportJob } from './server/jobs/weeklyReportJob.js';
import { processPendingDetectionBatch } from './server/security/eventCollector.js';

async function startServer() {
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  // Initialize Layer 2 scheduled background jobs for standalone local execution
  if (!process.env.VERCEL) {
    initWeeklyReportJob(database);
    const detectionTimer = setInterval(() => {
      processPendingDetectionBatch({ limit: 25 }).catch(() => {});
    }, 30000);
    if (typeof detectionTimer.unref === 'function') detectionTimer.unref();
  }

  // Vite middleware for development & static serving for standalone production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(
      '/assets',
      express.static(path.join(distPath, 'assets'), {
        maxAge: '365d',
        immutable: true,
      })
    );
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    app.get('*', (req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Faculty Guard Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
