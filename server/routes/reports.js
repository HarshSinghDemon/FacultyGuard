/**
 * LAYER 2 — REPORTS ROUTING CONTROLLER
 * Purpose: REST API endpoints for weekly reports, static email previews, manual report triggers, and user preferences.
 * Rule: Validates request parameters and delegates to Layer 3 aggregation and Layer 4 persistence.
 */

import express from 'express';
import { generateWeeklyReport } from '../lib/weeklyReport.js';
import { generateWeeklyReportHtml } from '../lib/weeklyReportEmail.js';
import { sendWeeklyReportEmail } from '../lib/mailer.js';

/**
 * Creates the Express router for report endpoints.
 * @param {Object} database - Application data store
 * @returns {express.Router}
 */
export function createReportsRouter(database) {
  const router = express.Router();

  // In-memory rate-limiter store for manual report triggers (max 1 send per 24 hours per user)
  const lastSendByUser = new Map();

  /**
   * Helper to resolve requesting user and role from request headers or auth session.
   * Defaults to active faculty or admin from dataStore for preview reliability.
   */
  function resolveRequestUser(req) {
    const authHeader = req.headers.authorization || '';
    const requestedRole = req.headers['x-user-role'] || (authHeader.includes('admin') ? 'admin' : 'faculty');
    
    // Look up user if header contains user ID, or match by role
    const users = database.users || [];
    let match = null;

    if (authHeader.includes('usr_')) {
      const idMatch = authHeader.match(/usr_\w+/);
      if (idMatch) {
        match = users.find(u => u.id === idMatch[0]);
      }
    }

    if (!match) {
      match = users.find(u => u.role === requestedRole) || users[0];
    }

    return {
      user: match,
      role: match?.role || requestedRole
    };
  }

  /**
   * GET /api/reports/weekly?weekOffset=0
   * Retrieves aggregated weekly activity, trends, and risk distributions.
   */
  router.get('/weekly', (req, res) => {
    try {
      const { user, role } = resolveRequestUser(req);
      const weekOffset = Math.max(0, parseInt(req.query.weekOffset || '0', 10));

      const report = generateWeeklyReport(user?.id, weekOffset, database, role);
      res.json({ success: true, report });
    } catch (error) {
      console.error('[Reports Route] Error generating weekly report:', error);
      res.status(500).json({ success: false, message: 'Failed to generate weekly report.' });
    }
  });

  /**
   * GET /api/reports/weekly/preview-email
   * Returns rendered HTML email markup for inline iframe previewing.
   */
  router.get('/weekly/preview-email', (req, res) => {
    try {
      const { user, role } = resolveRequestUser(req);
      const weekOffset = Math.max(0, parseInt(req.query.weekOffset || '0', 10));

      const report = generateWeeklyReport(user?.id, weekOffset, database, role);
      const html = generateWeeklyReportHtml(user, report);

      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.send(html);
    } catch (error) {
      console.error('[Reports Route] Error generating email preview:', error);
      res.status(500).send('<div style="padding:20px;font-family:sans-serif;color:#C12E45;">Unable to render email preview at this time.</div>');
    }
  });

  /**
   * POST /api/reports/weekly/send
   * Triggers an immediate weekly report dispatch to the user's registered institutional inbox.
   * Rate limited to at most 1 manual dispatch per user per 24 hours.
   */
  router.post('/weekly/send', async (req, res) => {
    try {
      const { user, role } = resolveRequestUser(req);
      if (!user) {
        return res.status(401).json({ success: false, message: 'Authentication required.' });
      }

      // Enforce 24-hour rate limit per user account
      const now = Date.now();
      const lastSend = lastSendByUser.get(user.id);
      const cooldownMs = 24 * 60 * 60 * 1000;

      if (lastSend && now - lastSend < cooldownMs) {
        const remainingHours = Math.ceil((cooldownMs - (now - lastSend)) / (60 * 60 * 1000));
        return res.status(429).json({
          success: false,
          message: `You have already requested a report today. Next manual send available in ${remainingHours} hour(s).`
        });
      }

      const report = generateWeeklyReport(user.id, 0, database, role);
      const html = generateWeeklyReportHtml(user, report);
      const mailResult = await sendWeeklyReportEmail(user, html);

      if (!mailResult || !mailResult.success) {
        return res.status(502).json({
          success: false,
          message: mailResult?.error || 'Failed to dispatch weekly report email via provider.'
        });
      }

      // Record timestamp to enforce rate limit
      lastSendByUser.set(user.id, now);

      // Log manual dispatch action
      if (!database.audit_trail) database.audit_trail = [];
      database.audit_trail.unshift({
        id: `aud_${Date.now()}`,
        occurred_at: new Date().toISOString(),
        action: 'MANUAL_WEEKLY_REPORT_REQUESTED',
        user_id: user.id,
        user_name: user.name,
        details: `Manual report request dispatched to ${user.email}`
      });

      res.json({
        success: true,
        message: `Weekly report dispatched to ${user.email}.`
      });
    } catch (error) {
      console.error('[Reports Route] Manual report send failed:', error);
      res.status(500).json({ success: false, message: 'Failed to send report. Please try again later.' });
    }
  });

  /**
   * GET /api/reports/preferences
   * Fetches notification preferences for the authenticated user.
   */
  router.get('/preferences', (req, res) => {
    const { user } = resolveRequestUser(req);
    const preferences = user?.notification_preferences || {
      weekly_report: true,
      high_risk_alert: true,
      daily_burst_alert: false
    };

    res.json({ success: true, preferences });
  });

  /**
   * PUT /api/reports/preferences
   * Updates notification preferences in the user's profile.
   */
  router.put('/preferences', (req, res) => {
    const { user } = resolveRequestUser(req);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const { weekly_report, high_risk_alert, daily_burst_alert } = req.body;
    user.notification_preferences = {
      weekly_report: weekly_report !== undefined ? Boolean(weekly_report) : (user.notification_preferences?.weekly_report ?? true),
      high_risk_alert: high_risk_alert !== undefined ? Boolean(high_risk_alert) : (user.notification_preferences?.high_risk_alert ?? true),
      daily_burst_alert: daily_burst_alert !== undefined ? Boolean(daily_burst_alert) : (user.notification_preferences?.daily_burst_alert ?? false)
    };

    res.json({
      success: true,
      message: 'Notification preferences updated.',
      preferences: user.notification_preferences
    });
  });

  return router;
}
