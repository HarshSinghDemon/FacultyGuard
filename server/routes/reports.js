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
import { extendedRepo } from '../lib/supabaseExtendedRepo.js';
import {
  resolveVerifiedUserFromRequest,
  filterItemsByAdminScope,
  canManageDepartmentScope,
  isFullAdmin,
  isAdminOrHod,
} from '../lib/sessionAuth.js';

export function createReportsRouter(database, revokedTokens = null) {
  const router = express.Router();
  const lastSendByUser = new Map();

  async function resolveRequestUser(req) {
    const user = await resolveVerifiedUserFromRequest(req, {
      supabaseRepo,
      database,
      revokedTokens,
    });
    return { user, role: user?.role || 'faculty' };
  }

  async function loadReportSourceData(user, role) {
    const status = await testSupabaseConnection();
    if (!status.active || !status.schemaReady) {
      return {
        storageUnavailable: true,
        supabaseStatus: status,
        documents: [],
        logs: [],
        alerts: [],
        users: [],
        departments: [],
        permissions: [],
        submissions: [],
      };
    }

    const [docsRes, logsRes, alertsRes, usersRes, deptRes, permsRes, subsRes] = await Promise.all([
      supabaseRepo.listDocuments(),
      supabaseRepo.listAuditLogs(500),
      supabaseRepo.listAlerts(),
      isAdminOrHod(user) ? supabaseRepo.listProfiles() : Promise.resolve({ ok: true, users: [user] }),
      supabaseRepo.listDepartments(),
      isAdminOrHod(user)
        ? extendedRepo.listAllPermissions(isFullAdmin(user) ? null : user.department)
        : Promise.resolve({ ok: true, permissions: [] }),
      extendedRepo.listSubmissions({ user }),
    ]);

    let documents = docsRes.ok ? docsRes.documents : [];
    let alerts = alertsRes.ok ? alertsRes.alerts : [];
    let logs = logsRes.ok ? logsRes.logs : [];
    let users = usersRes.ok ? usersRes.users : [];
    let departments = deptRes.ok ? deptRes.departments : [];
    let permissions = permsRes.ok ? permsRes.permissions : [];
    let submissions = subsRes.ok ? subsRes.submissions : [];

    if (role === 'head_of_dept') {
      documents = filterItemsByAdminScope(documents, user);
      alerts = filterItemsByAdminScope(alerts, user);
      users = filterItemsByAdminScope(users, user);
      departments = departments.filter((d) => canManageDepartmentScope(user, d.name));
      const deptDocIds = new Set(documents.map((d) => d.id));
      const deptUserEmails = new Set(users.map((u) => (u.email || '').toLowerCase()));
      const deptUserIds = new Set(users.map((u) => u.id));
      logs = logs.filter(
        (l) =>
          (l.documentId && deptDocIds.has(l.documentId)) ||
          (l.actorId && deptUserIds.has(l.actorId)) ||
          (l.actorEmail && deptUserEmails.has(l.actorEmail.toLowerCase())) ||
          canManageDepartmentScope(user, l.resource)
      );
      submissions = submissions.filter((s) => canManageDepartmentScope(user, s.department));
    } else if (role === 'faculty' && user) {
      const email = (user.email || '').toLowerCase();
      documents = documents.filter(
        (d) => d.ownerId === user.id || (d.ownerEmail || '').toLowerCase() === email
      );
      const ownedDocIds = new Set(documents.map((d) => d.id));
      alerts = alerts.filter(
        (a) => a.userId === user.id || (a.userName || '').toLowerCase() === (user.name || '').toLowerCase()
      );
      logs = logs.filter(
        (l) =>
          l.actorId === user.id ||
          (l.actorEmail || '').toLowerCase() === email ||
          (l.documentId && ownedDocIds.has(l.documentId))
      );
      users = [user];
      departments = departments.filter((d) => d.name.toLowerCase() === (user.department || '').toLowerCase());
      submissions = submissions.filter((s) => (s.submitter_email || '').toLowerCase() === email);
    }

    return {
      storageUnavailable: false,
      supabaseStatus: status,
      documents,
      logs,
      alerts,
      users,
      departments,
      permissions,
      submissions,
    };
  }

  function buildComprehensiveAnalytics({
    user,
    role,
    sourceData,
    dateFrom,
    dateTo,
    departmentFilter = 'ALL',
    categoryFilter = 'all',
  }) {
    const startTs = dateFrom ? new Date(dateFrom) : null;
    const endTs = dateTo ? new Date(dateTo) : null;
    if (endTs && !Number.isNaN(endTs.getTime())) {
      endTs.setHours(23, 59, 59, 999);
    }

    let docs = [...(sourceData.documents || [])];
    let logs = [...(sourceData.logs || [])];
    let alerts = [...(sourceData.alerts || [])];
    let users = [...(sourceData.users || [])];
    let perms = [...(sourceData.permissions || [])];
    let subs = [...(sourceData.submissions || [])];

    // Admin can filter by specific department; HOD is already strictly locked to their department(s)
    if (isFullAdmin(user) && departmentFilter && departmentFilter !== 'ALL') {
      const target = departmentFilter.trim().toLowerCase();
      docs = docs.filter((d) => (d.department || '').trim().toLowerCase() === target);
      users = users.filter((u) => (u.department || '').trim().toLowerCase() === target);
      alerts = alerts.filter((a) => (a.department || '').trim().toLowerCase() === target);
      subs = subs.filter((s) => (s.department || '').trim().toLowerCase() === target);
      const filteredDocIds = new Set(docs.map((d) => d.id));
      const filteredEmails = new Set(users.map((u) => (u.email || '').toLowerCase()));
      logs = logs.filter(
        (l) =>
          (l.documentId && filteredDocIds.has(l.documentId)) ||
          (l.actorEmail && filteredEmails.has(l.actorEmail.toLowerCase())) ||
          (l.resource || '').trim().toLowerCase() === target
      );
      perms = perms.filter((p) => filteredDocIds.has(p.document_id));
    }

    if (startTs && !Number.isNaN(startTs.getTime())) {
      logs = logs.filter((l) => l.timestamp && new Date(l.timestamp) >= startTs);
    }
    if (endTs && !Number.isNaN(endTs.getTime())) {
      logs = logs.filter((l) => l.timestamp && new Date(l.timestamp) <= endTs);
    }

    const uploadsLogs = logs.filter((l) => (l.action || '').toLowerCase().includes('upload'));
    const downloadsLogs = logs.filter((l) => (l.action || '').toLowerCase().includes('download'));
    const previewLogs = logs.filter((l) => {
      const a = (l.action || '').toLowerCase();
      return a.includes('open') || a.includes('preview');
    });
    const permChangeLogs = logs.filter((l) => (l.action || '').toLowerCase().includes('permission'));
    const storageBytes = docs.reduce((sum, d) => sum + (Number(d.fileSizeBytes) || 0), 0);

    // Daily trend series across up to last 14 active days or filtered range
    const dayMap = new Map();
    for (const log of logs) {
      const key = (log.timestamp || '').slice(0, 10);
      if (!key) continue;
      if (!dayMap.has(key)) {
        dayMap.set(key, { date: key, uploads: 0, downloads: 0, views: 0, other: 0, total: 0 });
      }
      const entry = dayMap.get(key);
      const a = (log.action || '').toLowerCase();
      if (a.includes('upload')) entry.uploads += 1;
      else if (a.includes('download')) entry.downloads += 1;
      else if (a.includes('open') || a.includes('preview')) entry.views += 1;
      else entry.other += 1;
      entry.total += 1;
    }
    const dailySeries = Array.from(dayMap.values()).sort((a, b) => a.date.localeCompare(b.date)).slice(-14);

    // Department breakdown
    const deptNames = Array.from(
      new Set([
        ...(sourceData.departments || []).map((d) => d.name),
        ...docs.map((d) => d.department),
        ...users.map((u) => u.department),
      ].filter(Boolean))
    ).sort();

    const departmentBreakdown = deptNames.map((dept) => {
      const low = dept.toLowerCase();
      const dDocs = docs.filter((d) => (d.department || '').toLowerCase() === low);
      const dDocIds = new Set(dDocs.map((d) => d.id));
      const dUsers = users.filter((u) => (u.department || '').toLowerCase() === low);
      const dEmails = new Set(dUsers.map((u) => (u.email || '').toLowerCase()));
      const dLogs = logs.filter(
        (l) =>
          (l.documentId && dDocIds.has(l.documentId)) ||
          (l.actorEmail && dEmails.has(l.actorEmail.toLowerCase())) ||
          (l.resource || '').toLowerCase() === low
      );
      return {
        department: dept,
        usersCount: dUsers.length,
        filesCount: dDocs.length,
        storageBytes: dDocs.reduce((s, d) => s + (Number(d.fileSizeBytes) || 0), 0),
        uploadsCount: dLogs.filter((l) => (l.action || '').toLowerCase().includes('upload')).length,
        downloadsCount: dLogs.filter((l) => (l.action || '').toLowerCase().includes('download')).length,
        totalEvents: dLogs.length,
        openAlerts: alerts.filter((a) => (a.department || '').toLowerCase() === low && a.status === 'Open').length,
      };
    });

    // Faculty / User activity rollup
    const userActivity = users.map((u) => {
      const email = (u.email || '').toLowerCase();
      const uLogs = logs.filter(
        (l) => l.actorId === u.id || (l.actorEmail || '').toLowerCase() === email
      );
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        department: u.department,
        status: u.status,
        actionsCount: uLogs.length,
        uploadsCount: uLogs.filter((l) => (l.action || '').toLowerCase().includes('upload')).length,
        downloadsCount: uLogs.filter((l) => (l.action || '').toLowerCase().includes('download')).length,
        lastActivity: uLogs[0]?.time || u.lastActive || 'No recent activity',
      };
    }).sort((a, b) => b.actionsCount - a.actionsCount);

    // Top accessed documents
    const docEventCounts = new Map();
    for (const l of logs) {
      if (l.documentId) docEventCounts.set(l.documentId, (docEventCounts.get(l.documentId) || 0) + 1);
    }
    const topDocuments = docs
      .map((d) => ({
        id: d.id,
        title: d.title,
        department: d.department,
        ownerName: d.ownerName,
        fileFormat: d.fileFormat,
        fileSizeBytes: d.fileSizeBytes || 0,
        openCount: d.openCount || 0,
        periodEvents: docEventCounts.get(d.id) || 0,
        status: d.status,
      }))
      .sort((a, b) => (b.periodEvents + b.openCount) - (a.periodEvents + a.openCount))
      .slice(0, 12);

    return {
      scope: role === 'admin' ? 'Institution-wide' : role === 'head_of_dept' ? `Department (${user.department})` : 'Personal',
      categoryFilter,
      summary: {
        totalEvents: logs.length,
        uploadsCount: uploadsLogs.length,
        downloadsCount: downloadsLogs.length,
        viewsCount: previewLogs.length,
        permissionChangesCount: permChangeLogs.length,
        activePermissionsCount: perms.length,
        storageBytes,
        storageFilesCount: docs.length,
        activeUsersCount: users.filter((u) => (u.status || '').toLowerCase() === 'active').length,
        totalUsersCount: users.length,
        openAlertsCount: alerts.filter((a) => (a.status || '').toLowerCase() === 'open').length,
        approvalsStats: {
          total: subs.length,
          pending: subs.filter((s) => s.status === 'pending').length,
          approved: subs.filter((s) => s.status === 'approved').length,
          rejected: subs.filter((s) => s.status === 'rejected').length,
          changesRequested: subs.filter((s) => s.status === 'changes_requested').length,
        },
      },
      dailySeries,
      departmentBreakdown,
      userActivity,
      topDocuments,
      recentSecurityEvents: alerts.slice(0, 10),
      recentActivityLogs: logs.slice(0, 25),
    };
  }

  router.get('/weekly', async (req, res) => {
    try {
      const { user, role } = await resolveRequestUser(req);
      if (!user) {
        return res.status(401).json({ success: false, message: 'Authentication required.' });
      }
      const weekOffset = Math.max(0, parseInt(req.query.weekOffset || '0', 10) || 0);
      const sourceData = await loadReportSourceData(user, role);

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

  router.get('/weekly/export', async (req, res) => {
    try {
      const { user, role } = await resolveRequestUser(req);
      if (!user) {
        return res.status(401).send('Authentication required.');
      }
      const weekOffset = Math.max(0, parseInt(req.query.weekOffset || '0', 10) || 0);
      const sourceData = await loadReportSourceData(user, role);
      const report = generateWeeklyReport(user, weekOffset, sourceData, role);

      const header = 'Metric,Value\n';
      const rows = [
        `"Scope","${role === 'admin' ? 'Institution-Wide' : role === 'head_of_dept' ? `HOD (${user.department})` : `Personal (${user.department})`}"`,
        `"Week Range","${report.weekRange || ''}"`,
        `"Total Opens","${report.metrics?.totalAccesses ?? 0}"`,
        `"Unique Readers","${report.metrics?.uniqueVisitors ?? 0}"`,
        `"Items Needing Review","${report.metrics?.highRiskEvents ?? 0}"`,
        `"Documents Accessed","${report.metrics?.documentsTouched ?? 0}"`,
      ].join('\n');

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="faculty-guard-weekly-report-w${weekOffset}.csv"`);
      return res.send(header + rows);
    } catch {
      return res.status(500).send('Failed to export report.');
    }
  });

  router.get('/weekly/preview-email', async (req, res) => {
    try {
      const { user, role } = await resolveRequestUser(req);
      if (!user) {
        return res.status(401).send('<div style="padding:20px;font-family:sans-serif;color:#A84E32;">Authentication required.</div>');
      }
      const weekOffset = Math.max(0, parseInt(req.query.weekOffset || '0', 10) || 0);
      const sourceData = await loadReportSourceData(user, role);
      const report = generateWeeklyReport(user, weekOffset, sourceData, role);
      const html = generateWeeklyReportHtml(user, report);

      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.send(html);
    } catch (error) {
      console.error('[Reports Route] Error generating email preview:', error);
      res
        .status(500)
        .send('<div style="padding:20px;font-family:sans-serif;color:#A84E32;">Unable to render email preview.</div>');
    }
  });

  router.get('/analytics', async (req, res) => {
    try {
      const { user, role } = await resolveRequestUser(req);
      if (!user) {
        return res.status(401).json({ success: false, message: 'Authentication required.' });
      }
      const { dateFrom = '', dateTo = '', department = 'ALL', category = 'all' } = req.query;
      const sourceData = await loadReportSourceData(user, role);
      const analytics = buildComprehensiveAnalytics({
        user,
        role,
        sourceData,
        dateFrom,
        dateTo,
        departmentFilter: department,
        categoryFilter: category,
      });

      return res.json({
        success: true,
        storageUnavailable: sourceData.storageUnavailable,
        supabaseStatus: sourceData.supabaseStatus,
        analytics,
      });
    } catch (err) {
      console.error('[Reports Route] Error building analytics:', err);
      return res.status(500).json({ success: false, message: 'Failed to load analytics report.' });
    }
  });

  router.get('/analytics/export', async (req, res) => {
    try {
      const { user, role } = await resolveRequestUser(req);
      if (!user) return res.status(401).send('Authentication required.');
      const { dateFrom = '', dateTo = '', department = 'ALL', category = 'all' } = req.query;
      const sourceData = await loadReportSourceData(user, role);
      const analytics = buildComprehensiveAnalytics({
        user,
        role,
        sourceData,
        dateFrom,
        dateTo,
        departmentFilter: department,
        categoryFilter: category,
      });

      const lines = [
        'Section,Label,PrimaryMetric,SecondaryMetric,Extra',
        `"Summary","Total Events","${analytics.summary.totalEvents}","","${analytics.scope}"`,
        `"Summary","Uploads","${analytics.summary.uploadsCount}","",""`,
        `"Summary","Downloads","${analytics.summary.downloadsCount}","",""`,
        `"Summary","Views / Previews","${analytics.summary.viewsCount}","",""`,
        `"Summary","Permission Changes","${analytics.summary.permissionChangesCount}","",""`,
        `"Summary","Storage Used (Bytes)","${analytics.summary.storageBytes}","${analytics.summary.storageFilesCount} files",""`,
      ];

      for (const d of analytics.departmentBreakdown) {
        lines.push(`"Department","${d.department}","${d.filesCount} files","${d.totalEvents} events","${d.storageBytes} bytes"`);
      }
      for (const u of analytics.userActivity) {
        lines.push(`"User","${u.name} (${u.email})","${u.actionsCount} actions","${u.department}","${u.role}"`);
      }

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="faculty-guard-analytics-${new Date().toISOString().slice(0, 10)}.csv"`);
      return res.send(lines.join('\n'));
    } catch {
      return res.status(500).send('Failed to export analytics CSV.');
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

      const sourceData = await loadReportSourceData(user, role);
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
    if (!user) {
      return res.status(401).json({ success: false, message: 'Authentication required.' });
    }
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
