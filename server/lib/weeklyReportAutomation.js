/**
 * LAYER 2 — WEEKLY EMAIL REPORT AUTOMATION ENGINE
 * Handles Asia/Kolkata (IST) Monday–Sunday date windowing, strict RBAC recipient
 * filtering, privacy-safe report payload construction (zero raw IP tracking),
 * durable queue orchestration, and dynamic Gmail quota awareness.
 */

import { supabaseRepo } from './supabaseRepo.js';
import { extendedRepo } from './supabaseExtendedRepo.js';
import { formatBytesLabel } from './multipart.js';
import { canManageDepartmentScope, filterItemsByAdminScope } from './sessionAuth.js';
import { generateRoleWeeklyReportEmail } from './weeklyReportEmail.js';

const IST_OFFSET_MS = 330 * 60 * 1000; // UTC+05:30 (Asia/Kolkata, no DST)

/**
 * Computes the previous completed Monday 00:00:00 IST through Sunday 23:59:59.999 IST
 * (or shifted further back by `extraWeeks` when weekOffset > 0).
 */
export function getCompletedWeekRangeIst(referenceDate = new Date(), extraWeeks = 0) {
  const utcMs = referenceDate.getTime();
  const istNow = new Date(utcMs + IST_OFFSET_MS);

  // Day of week in IST (0=Sun, 1=Mon, ..., 6=Sat) -> convert to Monday-based index (0=Mon..6=Sun)
  const dayOfWeek = istNow.getUTCDay();
  const daysSinceMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;

  // Midnight of THIS week's Monday in IST pseudo-UTC
  const currentWeekMonIst = Date.UTC(
    istNow.getUTCFullYear(),
    istNow.getUTCMonth(),
    istNow.getUTCDate() - daysSinceMonday,
    0,
    0,
    0,
    0
  );

  // Previous completed Monday -> Sunday (shifted by extraWeeks)
  const targetMonPseudoMs = currentWeekMonIst - (1 + extraWeeks) * 7 * 86400000;
  const targetSunPseudoMs = targetMonPseudoMs + 6 * 86400000 + (86400000 - 1);

  const periodStartUtc = new Date(targetMonPseudoMs - IST_OFFSET_MS);
  const periodEndUtc = new Date(targetSunPseudoMs - IST_OFFSET_MS);

  const fmtDate = (pseudoMs) => {
    const d = new Date(pseudoMs);
    const yyyy = d.getUTCFullYear();
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(d.getUTCDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  const monShort = new Date(targetMonPseudoMs).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
  const sunShort = new Date(targetSunPseudoMs).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });

  return {
    timezone: 'Asia/Kolkata',
    periodKey: `${fmtDate(targetMonPseudoMs)}_${fmtDate(targetSunPseudoMs)}`,
    periodStart: periodStartUtc.toISOString(),
    periodEnd: periodEndUtc.toISOString(),
    periodLabel: `${monShort} – ${sunShort}`,
  };
}

/**
 * Filters institutional directory to verified, active, opted-in recipients allowed by config.
 */
export function filterEligibleWeeklyRecipients(users = [], config = {}) {
  return (users || []).filter((u) => {
    if (!u || !u.email) return false;
    if (u.status !== 'active') return false;
    if (u.emailVerified !== true) return false;

    const prefs = u.notification_preferences || u.notificationPreferences || {};
    if (prefs.weekly_report === false || prefs.weeklyReport === false) {
      return false;
    }

    const role = u.role || 'faculty';
    if (role === 'admin' && config.includeAdminReports === false) return false;
    if (role === 'head_of_dept' && config.includeHodReports === false) return false;
    if (role === 'faculty' && config.includeFacultyReports === false) return false;
    return true;
  });
}

function summarizeDailyDistributionIst(logs = []) {
  const dailyCounts = [0, 0, 0, 0, 0, 0, 0];
  const dailyHighRisk = [false, false, false, false, false, false, false];
  for (const l of logs) {
    const ts = l.occurred_at || l.timestamp;
    if (!ts) continue;
    const ms = new Date(ts).getTime();
    if (!Number.isFinite(ms)) continue;
    const ist = new Date(ms + IST_OFFSET_MS);
    const day = ist.getUTCDay();
    const idx = day === 0 ? 6 : day - 1;
    dailyCounts[idx] += 1;
    const score = Number(l.risk_score ?? (l.riskScore !== undefined ? l.riskScore / 100 : 0));
    if (score >= 0.7 || l.riskLevel === 'high') {
      dailyHighRisk[idx] = true;
    }
  }
  return { dailyCounts, dailyHighRisk };
}

function isUploadAction(action = '') {
  return String(action).toLowerCase().includes('upload');
}
function isDownloadAction(action = '') {
  const a = String(action).toLowerCase();
  return a.includes('download') || a.includes('opened') || a.includes('viewed');
}
function isPermissionAction(action = '') {
  const a = String(action).toLowerCase();
  return a.includes('permission') || a.includes('shared') || a.includes('access policy');
}

/**
 * Builds strictly role-scoped, sanitized weekly report payload from real institution records.
 * Never leaks other departments to HODs, other faculty's private files to peers, or raw IP addresses.
 */
export function buildRoleScopedReportPayload(user, range, sourceData = {}) {
  const role = user?.role || 'faculty';
  const startMs = new Date(range.periodStart).getTime();
  const endMs = new Date(range.periodEnd).getTime();

  const allDocs = sourceData.documents || [];
  const allUsers = sourceData.users || [];
  const allAlerts = sourceData.alerts || [];
  const allSubmissions = sourceData.submissions || [];
  const allAnnouncements = sourceData.announcements || [];
  const allPermissions = sourceData.permissions || [];
  const approvalsEnabled = Boolean(sourceData.approvalRequired);

  const periodLogs = (sourceData.logs || []).filter((l) => {
    const ts = new Date(l.occurred_at || l.timestamp || 0).getTime();
    return Number.isFinite(ts) && ts >= startMs && ts <= endMs;
  });

  if (role === 'admin') {
    const { dailyCounts, dailyHighRisk } = summarizeDailyDistributionIst(periodLogs);
    const deptMap = new Map();
    const facMap = new Map();

    for (const l of periodLogs) {
      const dept = l.resource || 'General';
      if (!deptMap.has(dept)) deptMap.set(dept, { department: dept, events: 0, uploads: 0, downloads: 0 });
      const dEntry = deptMap.get(dept);
      dEntry.events += 1;
      if (isUploadAction(l.action)) dEntry.uploads += 1;
      if (isDownloadAction(l.action)) dEntry.downloads += 1;

      const actorKey = (l.actorEmail || l.actorName || '').toLowerCase();
      if (actorKey) {
        if (!facMap.has(actorKey)) {
          facMap.set(actorKey, {
            name: l.actorName || l.actorEmail || 'Member',
            department: dept,
            events: 0,
            uploads: 0,
            downloads: 0,
          });
        }
        const fEntry = facMap.get(actorKey);
        fEntry.events += 1;
        if (isUploadAction(l.action)) fEntry.uploads += 1;
        if (isDownloadAction(l.action)) fEntry.downloads += 1;
      }
    }

    const newUsersCount = allUsers.filter((u) => {
      const c = new Date(u.createdAt || u.created_at || 0).getTime();
      return Number.isFinite(c) && c >= startMs && c <= endMs;
    }).length;

    const uploads = periodLogs.filter((l) => isUploadAction(l.action)).length;
    const downloads = periodLogs.filter((l) => isDownloadAction(l.action)).length;
    const permissionChanges =
      periodLogs.filter((l) => isPermissionAction(l.action)).length ||
      allPermissions.filter((p) => {
        const c = new Date(p.createdAt || p.created_at || 0).getTime();
        return Number.isFinite(c) && c >= startMs && c <= endMs;
      }).length;

    const pendingApprovals = approvalsEnabled
      ? allSubmissions.filter((s) => s.status === 'pending').length
      : 0;

    const totalBytes = allDocs.reduce((acc, d) => acc + Number(d.fileSizeBytes || 0), 0);
    const periodAlerts = allAlerts
      .filter((a) => {
        const ts = new Date(a.createdAt || a.created_at || 0).getTime();
        return !Number.isFinite(ts) || (ts >= startMs && ts <= endMs) || a.status !== 'Resolved';
      })
      .slice(0, 6)
      .map((a) => ({
        title: a.summary || a.title || a.item || 'Security notice',
        department: a.department || 'Institution',
        status: a.status || 'Open',
      }));

    return {
      periodLabel: range.periodLabel,
      scopeLabel: 'Institution-wide',
      approvalsEnabled,
      storageLabel: `${allDocs.length} files (${formatBytesLabel(totalBytes)})`,
      totals: {
        totalActivities: periodLogs.length,
        uploads,
        downloads,
        permissionChanges,
        alertsCount: periodAlerts.length,
        newUsersCount,
        pendingApprovals,
      },
      departmentSummary: Array.from(deptMap.values()).sort((a, b) => b.events - a.events).slice(0, 8),
      facultySummary: Array.from(facMap.values()).sort((a, b) => b.events - a.events).slice(0, 8),
      alerts: periodAlerts,
      dailyCounts,
      dailyHighRisk,
      summaryText:
        periodLogs.length === 0
          ? 'No institutional document activity was recorded during this Monday–Sunday reporting window.'
          : `${periodLogs.length} institutional document event(s) were recorded across ${deptMap.size || 1} department(s), with ${periodAlerts.length} alert(s) to monitor.`,
    };
  }

  if (role === 'head_of_dept') {
    const scopeDocs = filterItemsByAdminScope(allDocs, user);
    const scopeUsers = filterItemsByAdminScope(allUsers, user);
    const scopeDocIds = new Set(scopeDocs.map((d) => d.id));
    const scopeEmails = new Set(scopeUsers.map((u) => (u.email || '').toLowerCase()));
    const scopeLogs = periodLogs.filter(
      (l) =>
        (l.documentId && scopeDocIds.has(l.documentId)) ||
        (l.actorEmail && scopeEmails.has(l.actorEmail.toLowerCase())) ||
        canManageDepartmentScope(user, l.resource)
    );

    const { dailyCounts, dailyHighRisk } = summarizeDailyDistributionIst(scopeLogs);
    const docMap = new Map();
    const facMap = new Map();

    for (const l of scopeLogs) {
      if (l.item || l.documentId) {
        const key = l.documentId || l.item;
        if (!docMap.has(key)) {
          const matchedDoc = scopeDocs.find((d) => d.id === l.documentId || d.title === l.item);
          docMap.set(key, {
            title: matchedDoc?.title || l.item || 'Department file',
            ownerName: matchedDoc?.ownerName || l.actorName || 'Department member',
            events: 0,
          });
        }
        docMap.get(key).events += 1;
      }

      const actorKey = (l.actorEmail || '').toLowerCase();
      if (actorKey && (scopeEmails.has(actorKey) || canManageDepartmentScope(user, l.resource))) {
        if (!facMap.has(actorKey)) {
          facMap.set(actorKey, {
            name: l.actorName || l.actorEmail || 'Faculty',
            events: 0,
            uploads: 0,
            downloads: 0,
          });
        }
        const f = facMap.get(actorKey);
        f.events += 1;
        if (isUploadAction(l.action)) f.uploads += 1;
        if (isDownloadAction(l.action)) f.downloads += 1;
      }
    }

    const uploads = scopeLogs.filter((l) => isUploadAction(l.action)).length;
    const downloads = scopeLogs.filter((l) => isDownloadAction(l.action)).length;
    const permissionChanges = scopeLogs.filter((l) => isPermissionAction(l.action)).length;
    const pendingApprovals = approvalsEnabled
      ? allSubmissions.filter((s) => s.status === 'pending' && canManageDepartmentScope(user, s.department)).length
      : 0;

    return {
      periodLabel: range.periodLabel,
      scopeLabel: user.department || 'Assigned Department',
      approvalsEnabled,
      totals: {
        totalActivities: scopeLogs.length,
        uploads,
        downloads,
        permissionChanges,
        pendingApprovals,
      },
      departmentDocuments: Array.from(docMap.values()).sort((a, b) => b.events - a.events).slice(0, 6),
      facultySummary: Array.from(facMap.values()).sort((a, b) => b.events - a.events).slice(0, 8),
      dailyCounts,
      dailyHighRisk,
      summaryText:
        scopeLogs.length === 0
          ? `No document activity was recorded inside ${user.department || 'your department'} during this reporting window.`
          : `${scopeLogs.length} activity event(s) were logged in ${user.department || 'your department'}, including ${uploads} upload(s) and ${downloads} download/open event(s).`,
    };
  }

  // Strictly personal scope for Faculty
  const emailLower = (user.email || '').toLowerCase();
  const ownedDocs = allDocs.filter(
    (d) => d.ownerId === user.id || (d.ownerEmail || '').toLowerCase() === emailLower
  );
  const ownedIds = new Set(ownedDocs.map((d) => d.id));

  const sharedDocs = allDocs.filter((d) => {
    if (ownedIds.has(d.id)) return false;
    if (d.status !== 'active') return false;
    if (d.accessLevel === 'Institution') return true;
    if (d.accessLevel === 'My department' && d.department === user.department) return true;
    if (Array.isArray(d.chosenPeople) && d.chosenPeople.some((p) => String(p).toLowerCase() === emailLower)) {
      return true;
    }
    return allPermissions.some(
      (p) =>
        p.documentId === d.id &&
        ((p.granteeEmail || '').toLowerCase() === emailLower ||
          (p.granteeDepartment || '').toLowerCase() === (user.department || '').toLowerCase())
    );
  });

  const personalLogs = periodLogs.filter(
    (l) =>
      l.actorId === user.id ||
      (l.actorEmail || '').toLowerCase() === emailLower ||
      (l.documentId && ownedIds.has(l.documentId))
  );

  const { dailyCounts, dailyHighRisk } = summarizeDailyDistributionIst(personalLogs);
  const uploads = personalLogs.filter((l) => isUploadAction(l.action)).length;
  const downloads = personalLogs.filter((l) => isDownloadAction(l.action)).length;

  const pendingApprovals = approvalsEnabled
    ? allSubmissions.filter(
        (s) =>
          (s.submitterEmail || '').toLowerCase() === emailLower &&
          (s.status === 'pending' || s.status === 'changes_requested')
      ).length
    : 0;

  const relevantNotices = allAnnouncements
    .filter((a) => a.scope === 'institution' || (a.department || '').toLowerCase() === (user.department || '').toLowerCase())
    .slice(0, 5)
    .map((n) => ({
      title: n.title,
      priority: n.priority === 'important' ? 'Important' : 'Notice',
      date: n.createdAt ? new Date(n.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '',
    }));

  return {
    periodLabel: range.periodLabel,
    scopeLabel: user.department || 'Personal Workspace',
    approvalsEnabled,
    totals: {
      totalActivities: personalLogs.length,
      uploads,
      downloads,
      sharedWithMeCount: sharedDocs.length,
      pendingApprovals,
      noticesCount: relevantNotices.length,
    },
    sharedFiles: sharedDocs.slice(0, 5).map((d) => ({
      title: d.title,
      department: d.department || 'General',
      access: d.accessLevel || 'Shared',
    })),
    notices: relevantNotices,
    dailyCounts,
    dailyHighRisk,
    summaryText:
      personalLogs.length === 0
        ? 'Zero activity was recorded across your personal documents during this reporting window.'
        : `${personalLogs.length} event(s) occurred on your workspace files (${uploads} upload(s), ${downloads} view/download event(s)).`,
  };
}

/**
 * Loads live Supabase data needed for generating personalized weekly reports.
 */
export async function loadAutomationSourceData(databaseFallback = null) {
  if (!supabaseRepo.isReady()) {
    return {
      documents: databaseFallback?.documents || [],
      logs: databaseFallback?.audit_trail || [],
      alerts: databaseFallback?.alerts || [],
      users: databaseFallback?.users || [],
      submissions: [],
      announcements: [],
      permissions: [],
      approvalRequired: false,
    };
  }

  const [docsRes, logsRes, alertsRes, usersRes, policyRes, permsRes, subsRes, annRes] =
    await Promise.all([
      supabaseRepo.listDocuments(),
      supabaseRepo.listAuditLogs(1000),
      supabaseRepo.listAlerts(),
      supabaseRepo.listProfiles(),
      supabaseRepo.getSettings(),
      extendedRepo.listAllPermissions(null),
      extendedRepo.listSubmissions({ user: { role: 'admin' } }),
      extendedRepo.listAnnouncements({ user: { role: 'admin' } }),
    ]);

  return {
    documents: docsRes.ok ? docsRes.documents : [],
    logs: logsRes.ok ? logsRes.logs : [],
    alerts: alertsRes.ok ? alertsRes.alerts : [],
    users: usersRes.ok ? usersRes.users : [],
    approvalRequired: Boolean(policyRes?.settings?.approvalRequired),
    permissions: permsRes.ok ? permsRes.permissions : [],
    submissions: subsRes.ok ? subsRes.submissions : [],
    announcements: annRes.ok ? annRes.announcements : [],
  };
}

/**
 * Prepares a weekly report run & enqueues idempotent recipient jobs.
 */
export async function prepareWeeklyReportRun({
  repo,
  sourceData,
  triggerType = 'scheduled',
  triggeredBy = 'apps_script',
  forceManual = false,
  referenceDate = new Date(),
  appBaseUrl = process.env.APP_URL || 'http://localhost:3000',
}) {
  const cfgRes = await repo.getConfig();
  if (cfgRes.migrationRequired) {
    return { ok: false, migrationRequired: true, message: 'Migration 004_weekly_email_automation.sql is required.' };
  }
  const config = cfgRes.config;

  if (triggerType === 'scheduled' && !config.enabled && !forceManual) {
    return {
      ok: true,
      skipped: true,
      reason: 'DISABLED',
      message: 'Weekly automated email reports are currently disabled by Institutional Admin.',
      config,
    };
  }

  const range = getCompletedWeekRangeIst(referenceDate, 0);
  const runRes = await repo.createOrGetRun({
    periodKey: range.periodKey,
    periodStart: range.periodStart,
    periodEnd: range.periodEnd,
    periodLabel: range.periodLabel,
    triggerType,
    triggeredBy,
  });

  if (!runRes.ok) {
    return runRes;
  }

  const existingRun = runRes.run;
  if (runRes.existing && triggerType === 'scheduled' && existingRun.status === 'completed') {
    return {
      ok: true,
      alreadyCompleted: true,
      run: existingRun,
      message: `Scheduled run for ${range.periodLabel} already completed.`,
    };
  }

  const eligible = filterEligibleWeeklyRecipients(sourceData.users || [], config);
  const effectiveRecipients =
    config.dryRunMode && config.testRecipientEmail
      ? eligible.filter((u) => u.email.toLowerCase() === config.testRecipientEmail.toLowerCase())
      : eligible;

  const jobsToEnqueue = effectiveRecipients.map((recipient) => {
    const payload = buildRoleScopedReportPayload(recipient, range, sourceData);
    const emailContent = generateRoleWeeklyReportEmail({
      user: recipient,
      role: recipient.role || 'faculty',
      reportPayload: payload,
      appBaseUrl,
      isTest: false,
    });
    return {
      periodKey: range.periodKey,
      recipientId: recipient.id || null,
      recipientEmail: recipient.email.toLowerCase(),
      recipientName: recipient.name || '',
      recipientRole: recipient.role || 'faculty',
      recipientDepartment: recipient.department || '',
      subject: emailContent.subject,
      reportSnapshot: {
        periodLabel: range.periodLabel,
        totals: payload.totals,
        renderedEmail: emailContent,
      },
    };
  });

  const enqueueRes = await repo.enqueueJobs(existingRun.id, jobsToEnqueue);
  if (!enqueueRes.ok) return enqueueRes;

  await repo.updateConfig({ lastExecutionAt: new Date().toISOString() }, triggeredBy);

  if (supabaseRepo.isReady()) {
    await supabaseRepo.addAuditLog({
      actorName: triggeredBy,
      actorEmail: triggeredBy.includes('@') ? triggeredBy : null,
      actorRole: 'admin',
      action: triggerType === 'manual' ? 'Prepared manual weekly report run' : 'Prepared scheduled weekly report run',
      item: range.periodLabel,
      resource: 'Weekly Email Automation',
      outcome: 'Success',
      details: {
        runId: existingRun.id,
        periodKey: range.periodKey,
        inserted: enqueueRes.inserted,
        deduplicated: enqueueRes.deduplicated,
      },
    });
  }

  return {
    ok: true,
    skipped: false,
    run: enqueueRes.run || existingRun,
    inserted: enqueueRes.inserted,
    deduplicated: enqueueRes.deduplicated,
    period: range,
  };
}

/**
 * Safely prepares a single-recipient test email job (never triggers institutional bulk send).
 */
export async function prepareSingleTestEmailJob({
  repo,
  sourceData,
  testEmail,
  triggeredBy = 'admin',
  appBaseUrl = process.env.APP_URL || 'http://localhost:3000',
}) {
  const cleanEmail = String(testEmail || '').trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { ok: false, error: 'A valid authorized test recipient email is required.' };
  }

  const matchedUser =
    (sourceData.users || []).find((u) => u.email?.toLowerCase() === cleanEmail) || {
      email: cleanEmail,
      name: cleanEmail.split('@')[0],
      role: 'admin',
      department: 'Administration',
    };

  const range = getCompletedWeekRangeIst(new Date(), 0);
  const testPeriodKey = `test_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

  const runRes = await repo.createOrGetRun({
    periodKey: testPeriodKey,
    periodStart: range.periodStart,
    periodEnd: range.periodEnd,
    periodLabel: `${range.periodLabel} (Test)`,
    triggerType: 'test',
    triggeredBy,
  });
  if (!runRes.ok) return runRes;

  const payload = buildRoleScopedReportPayload(matchedUser, range, sourceData);
  const emailContent = generateRoleWeeklyReportEmail({
    user: matchedUser,
    role: matchedUser.role || 'admin',
    reportPayload: payload,
    appBaseUrl,
    isTest: true,
  });

  const enqueueRes = await repo.enqueueJobs(runRes.run.id, [
    {
      periodKey: testPeriodKey,
      recipientId: matchedUser.id || null,
      recipientEmail: cleanEmail,
      recipientName: matchedUser.name || '',
      recipientRole: matchedUser.role || 'admin',
      recipientDepartment: matchedUser.department || 'Administration',
      subject: emailContent.subject,
      reportSnapshot: {
        periodLabel: range.periodLabel,
        totals: payload.totals,
        renderedEmail: emailContent,
      },
    },
  ]);

  if (!enqueueRes.ok) return enqueueRes;

  if (supabaseRepo.isReady()) {
    await supabaseRepo.addAuditLog({
      actorName: triggeredBy,
      actorEmail: triggeredBy.includes('@') ? triggeredBy : null,
      actorRole: 'admin',
      action: 'Queued weekly test email',
      item: cleanEmail,
      resource: 'Weekly Email Automation',
      outcome: 'Success',
      details: { runId: runRes.run.id, recipientRole: matchedUser.role || 'admin' },
    });
  }

  return {
    ok: true,
    run: enqueueRes.run || runRes.run,
    emailPreview: {
      to: cleanEmail,
      subject: emailContent.subject,
      html: emailContent.html,
      text: emailContent.text,
    },
  };
}
