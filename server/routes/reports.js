/**
 * LAYER 2 — REPORTS ROUTING CONTROLLER
 * Fetches real records from Supabase (when active) and computes plain-English weekly reports.
 */

import express from 'express';
import { generateWeeklyReport } from '../lib/weeklyReport.js';
import { generateWeeklyReportHtml } from '../lib/weeklyReportEmail.js';
import { sendWeeklyReportEmail } from '../lib/mailer.js';
import { testSupabaseConnection } from '../lib/supabase.js';
import { supabaseRepo } from '../lib/supabaseRepo.js';
import { verifyFirebaseIdToken } from '../lib/firebaseAdmin.js';

export function createReportsRouter(database) {
  const router = express.Router();
  const lastSendByUser = new Map();

  async function resolveRequestUser(req) {
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      if (token.startsWith('fg_jwt_')) {
        const match = token.match(/^fg_jwt_([^_]+)/);
        const userId = match ? match[1] : null;
        if (userId) {
          if (supabaseRepo.isReady()) {
            const prof = await supabaseRepo.getProfileById(userId);
            if (prof.ok && prof.profile) {
              return { user: prof.profile, role: prof.profile.role };
            }
          }
          const memUser = (database.users || []).find((u) => u.id === userId);
          if (memUser) return { user: memUser, role: memUser.role };
        }
      } else {
        try {
          const decoded = await verifyFirebaseIdToken(token);
          if (decoded?.email && supabaseRepo.isReady()) {
            const prof = await supabaseRepo.getProfileByEmail(decoded.email);
            if (prof.ok && prof.profile) {
              return { user: prof.profile, role: prof.profile.role };
            }
          }
        } catch {
          // Ignore invalid token here; checked below
        }
      }
    }

    const emailHeader = req.headers['x-user-email'];
    if (emailHeader && supabaseRepo.isReady()) {
      const prof = await supabaseRepo.getProfileByEmail(emailHeader.toString());
      if (prof.ok && prof.profile) {
        return { user: prof.profile, role: prof.profile.role };
      }
    }

    return { user: null, role: 'faculty' };
  }

  async function loadReportSourceData() {
    const status = await testSupabaseConnection();
    if (!status.active || !status.schemaReady) {
      return { storageUnavailable: true, supabaseStatus: status, documents: [], logs: [], alerts: [] };
    }

    const [docsRes, logsRes, alertsRes] = await Promise.all([
      supabaseRepo.listDocuments(),
      supabaseRepo.listAuditLogs(500),
      supabaseRepo.listAlerts(),
    ]);

    return {
      storageUnavailable: false,
      supabaseStatus: status,
      documents: docsRes.ok ? docsRes.documents : [],
      logs: logsRes.ok ? logsRes.logs : [],
      alerts: alertsRes.ok ? alertsRes.alerts : [],
    };
  }

  router.get('/weekly', async (req, res) => {
    try {
      const { user, role } = await resolveRequestUser(req);
      const weekOffset = Math.max(0, parseInt(req.query.weekOffset || '0', 10) || 0);
      const sourceData = await loadReportSourceData();

      if (sourceData.storageUnavailable) {
        return res.json({
          success: true,
          storageUnavailable: true,
          supabaseStatus: sourceData.supabaseStatus,
          report: generateWeeklyReport(user, weekOffset, { documents: [], logs: [], alerts: [] }, role),
        });
      }

      const report = generateWeeklyReport(user, weekOffset, sourceData, role);
      return res.json({ success: true, report });
    } catch (error) {
      console.error('[Reports Route] Error generating weekly report:', error);
      return res.status(500).json({ success: false, message: 'Failed to generate weekly report.' });
    }
  });

  router.get('/weekly/preview-email', async (req, res) => {
    try {
      const { user, role } = await resolveRequestUser(req);
      const weekOffset = Math.max(0, parseInt(req.query.weekOffset || '0', 10) || 0);
      const sourceData = await loadReportSourceData();
      const report = generateWeeklyReport(user, weekOffset, sourceData, role);
      const html = generateWeeklyReportHtml(user || { name: 'Faculty Member', department: 'Institution' }, report);

      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.send(html);
    } catch (error) {
      console.error('[Reports Route] Error generating email preview:', error);
      res
        .status(500)
        .send('<div style="padding:20px;font-family:sans-serif;color:#A84E32;">Unable to render email preview.</div>');
    }
  });

  router.post('/weekly/send', async (req, res) => {
    try {
      const { user, role } = await resolveRequestUser(req);
      if (!user) {
        return res.status(401).json({ success: false, message: 'Please sign in to email your report.' });
      }

      const now = Date.now();
      const lastSend = lastSendByUser.get(user.id);
      const cooldownMs = 24 * 60 * 60 * 1000;

      if (lastSend && now - lastSend < cooldownMs) {
        const remainingHours = Math.ceil((cooldownMs - (now - lastSend)) / (60 * 60 * 1000));
        return res.status(429).json({
          success: false,
          message: `You already requested a report recently. Try again in ${remainingHours} hour(s).`,
        });
      }

      const sourceData = await loadReportSourceData();
      const report = generateWeeklyReport(user, 0, sourceData, role);
      const html = generateWeeklyReportHtml(user, report);
      const mailResult = await sendWeeklyReportEmail(user, html);

      if (!mailResult || !mailResult.success) {
        return res.status(mailResult?.status || 503).json({
          success: false,
          message:
            mailResult?.error ||
            'Email delivery provider is not configured. Configure GMAIL_USER/GMAIL_APP_PASSWORD or RESEND_API_KEY in .env.',
        });
      }

      lastSendByUser.set(user.id, now);

      if (supabaseRepo.isReady()) {
        await supabaseRepo.addAuditLog({
          actorId: user.id,
          actorName: user.name,
          actorEmail: user.email,
          actorRole: user.role,
          action: 'Emailed weekly report',
          item: `Weekly Report (${report.weekRange})`,
          outcome: 'Sent',
        });
      }

      return res.json({
        success: true,
        message: `Weekly report sent to ${user.email}.`,
      });
    } catch (error) {
      console.error('[Reports Route] Manual report send failed:', error);
      return res.status(500).json({ success: false, message: 'Failed to send report.' });
    }
  });

  router.get('/preferences', async (req, res) => {
    const { user } = await resolveRequestUser(req);
    const preferences = user?.notification_preferences || {
      weekly_report: true,
      high_risk_alert: true,
      daily_burst_alert: false,
    };
    res.json({ success: true, preferences });
  });

  router.put('/preferences', async (req, res) => {
    const { user } = await resolveRequestUser(req);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Authentication required.' });
    }

    const { weekly_report, high_risk_alert, daily_burst_alert } = req.body;
    const nextPrefs = {
      weekly_report:
        weekly_report !== undefined ? Boolean(weekly_report) : user.notification_preferences?.weekly_report ?? true,
      high_risk_alert:
        high_risk_alert !== undefined ? Boolean(high_risk_alert) : user.notification_preferences?.high_risk_alert ?? true,
      daily_burst_alert:
        daily_burst_alert !== undefined ? Boolean(daily_burst_alert) : user.notification_preferences?.daily_burst_alert ?? false,
    };

    if (supabaseRepo.isReady() && /^[0-9a-f-]{36}$/i.test(user.id)) {
      const updated = await supabaseRepo.updateProfileFields(user.id, {
        notification_preferences: nextPrefs,
      });
      if (!updated.ok) {
        return res.status(503).json({ success: false, message: updated.error || 'Could not save preferences.' });
      }
      return res.json({
        success: true,
        message: 'Notification preferences saved.',
        preferences: updated.profile.notification_preferences,
      });
    }

    user.notification_preferences = nextPrefs;
    return res.json({
      success: true,
      message: 'Notification preferences updated.',
      preferences: nextPrefs,
    });
  });

  return router;
}
