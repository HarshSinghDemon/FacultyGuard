/**
 * LAYER 2 — ROLE-SPECIFIC WEEKLY REPORT HTML & TEXT EMAIL TEMPLATES
 * Warm Editorial Faculty Guard Palette:
 * - Warm ivory: #F6F1E8
 * - Sage/olive: #68744E
 * - Sand:       #E8D2B5
 * - Terracotta: #C96A4B
 * - Dark text:  #353528
 *
 * Security rules:
 * - Never includes private raw IP addresses.
 * - Never attaches document binaries.
 * - Links directly to authenticated dashboards using APP_BASE_URL.
 */

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function buildBarChart(dailyCounts = [0, 0, 0, 0, 0, 0, 0], dailyHighRisk = []) {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const maxVal = Math.max(...dailyCounts, 1);

  const barsHtml = dailyCounts
    .map((count, index) => {
      const heightPx = Math.max(Math.round((Number(count || 0) / maxVal) * 76), 8);
      const flagged = Boolean(dailyHighRisk[index]);
      const barColor = flagged ? '#C96A4B' : '#68744E';
      return `
        <td align="center" valign="bottom" style="width: 14.28%; padding: 0 4px;">
          <div style="font-size: 11px; font-weight: 600; color: #716F5C; margin-bottom: 5px;">${Number(count || 0)}</div>
          <div style="background-color: ${barColor}; height: ${heightPx}px; border-radius: 5px 5px 0 0; width: 100%; min-height: 8px;"></div>
          <div style="font-size: 11px; color: #716F5C; font-weight: 600; margin-top: 6px;">${days[index]}</div>
        </td>
      `;
    })
    .join('');

  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top: 12px; margin-bottom: 4px;">
      <tr style="height: 108px;">
        ${barsHtml}
      </tr>
    </table>
  `;
}

function buildMetricTile(label, value, note, highlightAlert = false) {
  return `
    <td width="50%" valign="top" class="mobile-stack" style="padding: 6px;">
      <div style="background-color: #F6F1E8; border: 1px solid #E5DDD0; border-radius: 12px; padding: 15px 16px;">
        <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.6px; color: #716F5C;">${escapeHtml(label)}</div>
        <div style="font-family: Georgia, Cambria, serif; font-size: 28px; font-weight: 600; color: ${highlightAlert ? '#C96A4B' : '#353528'}; margin: 4px 0 2px 0;">${escapeHtml(String(value))}</div>
        <div style="font-size: 11px; color: #716F5C;">${escapeHtml(note || '')}</div>
      </div>
    </td>
  `;
}

function buildSectionTable(title, headers, rowsHtml, emptyText) {
  return `
    <tr>
      <td style="padding: 0 28px 22px 28px;">
        <h2 style="font-family: Georgia, Cambria, serif; font-size: 17px; font-weight: 600; color: #353528; margin: 0 0 10px 0;">
          ${escapeHtml(title)}
        </h2>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse: collapse; font-size: 13px; background-color: #FFFFFF; border: 1px solid #E5DDD0; border-radius: 10px;">
          <thead>
            <tr style="border-bottom: 1px solid #E5DDD0; background-color: #F9F6EF;">
              ${headers
                .map(
                  (h, idx) =>
                    `<th align="${idx === headers.length - 1 ? 'right' : 'left'}" style="padding: 9px 12px; font-size: 10px; text-transform: uppercase; letter-spacing: 0.6px; color: #716F5C; font-weight: 700;">${escapeHtml(h)}</th>`
                )
                .join('')}
            </tr>
          </thead>
          <tbody>
            ${
              rowsHtml ||
              `<tr><td colspan="${headers.length}" style="padding: 14px 12px; text-align: center; color: #928A79; font-size: 12px;">${escapeHtml(emptyText)}</td></tr>`
            }
          </tbody>
        </table>
      </td>
    </tr>
  `;
}

function renderRoleSpecificBody(role, payload) {
  if (role === 'admin') {
    const metricsRow1 = `
      <tr>
        ${buildMetricTile('Institutional events', payload.totals.totalActivities, 'Across all departments')}
        ${buildMetricTile('Uploads / Downloads', `${payload.totals.uploads} / ${payload.totals.downloads}`, 'Period file movements')}
      </tr>
      <tr>
        ${buildMetricTile('Permission updates', payload.totals.permissionChanges, 'Access grant & lock changes')}
        ${buildMetricTile('Open security alerts', payload.totals.alertsCount, `${payload.totals.newUsersCount} new accounts · ${payload.storageLabel}`, payload.totals.alertsCount > 0)}
      </tr>
    `;

    const deptRows = (payload.departmentSummary || [])
      .map(
        (d) => `
        <tr style="border-bottom: 1px solid #EFEAE0;">
          <td style="padding: 9px 12px; color: #353528; font-weight: 600;">${escapeHtml(d.department)}</td>
          <td style="padding: 9px 12px; color: #716F5C;">${d.uploads} up · ${d.downloads} down</td>
          <td align="right" style="padding: 9px 12px; color: #353528; font-family: monospace; font-weight: 600;">${d.events}</td>
        </tr>`
      )
      .join('');

    const facultyRows = (payload.facultySummary || [])
      .map(
        (f) => `
        <tr style="border-bottom: 1px solid #EFEAE0;">
          <td style="padding: 9px 12px; color: #353528; font-weight: 600;">${escapeHtml(f.name)}</td>
          <td style="padding: 9px 12px; color: #716F5C;">${escapeHtml(f.department)}</td>
          <td align="right" style="padding: 9px 12px; color: #353528; font-family: monospace;">${f.events}</td>
        </tr>`
      )
      .join('');

    const alertRows = (payload.alerts || [])
      .map(
        (a) => `
        <tr style="border-bottom: 1px solid #EFEAE0;">
          <td style="padding: 9px 12px; color: #353528; font-weight: 600;">${escapeHtml(a.title)}</td>
          <td style="padding: 9px 12px; color: #716F5C;">${escapeHtml(a.department)}</td>
          <td align="right" style="padding: 9px 12px; color: #C96A4B; font-weight: 600;">${escapeHtml(a.status)}</td>
        </tr>`
      )
      .join('');

    return {
      badge: 'Institutional Admin Digest',
      tiles: metricsRow1,
      sections: [
        buildSectionTable(
          'Department activity summary',
          ['Department', 'Uploads & downloads', 'Events'],
          deptRows,
          'No departmental file activity recorded for this week.'
        ),
        buildSectionTable(
          'Most active faculty & staff',
          ['Member', 'Department', 'Events'],
          facultyRows,
          'No faculty activity recorded for this week.'
        ),
        buildSectionTable(
          'Institutional alerts & governance',
          ['Alert summary', 'Department', 'Status'],
          alertRows,
          'No open alerts recorded for this period.'
        ),
        payload.approvalsEnabled
          ? `<tr><td style="padding: 0 28px 18px 28px;"><div style="background-color: #E8D2B5; border-radius: 10px; padding: 12px 14px; font-size: 12px; color: #353528;"><strong>Approval workflow active:</strong> ${payload.totals.pendingApprovals} submission(s) awaiting review.</div></td></tr>`
          : '',
      ].join(''),
    };
  }

  if (role === 'head_of_dept') {
    const metricsRows = `
      <tr>
        ${buildMetricTile('Department events', payload.totals.totalActivities, `Scoped to ${payload.scopeLabel}`)}
        ${buildMetricTile('Uploads / Downloads', `${payload.totals.uploads} / ${payload.totals.downloads}`, 'Department documents')}
      </tr>
      <tr>
        ${buildMetricTile('Permission changes', payload.totals.permissionChanges, 'Department access updates')}
        ${buildMetricTile('Pending reviews', payload.totals.pendingApprovals, payload.approvalsEnabled ? 'Approval queue items' : 'Approval workflow off', payload.totals.pendingApprovals > 0)}
      </tr>
    `;

    const docRows = (payload.departmentDocuments || [])
      .map(
        (d) => `
        <tr style="border-bottom: 1px solid #EFEAE0;">
          <td style="padding: 9px 12px; color: #353528; font-weight: 600;">${escapeHtml(d.title)}</td>
          <td style="padding: 9px 12px; color: #716F5C;">${escapeHtml(d.ownerName)}</td>
          <td align="right" style="padding: 9px 12px; color: #353528; font-family: monospace;">${d.events}</td>
        </tr>`
      )
      .join('');

    const facultyRows = (payload.facultySummary || [])
      .map(
        (f) => `
        <tr style="border-bottom: 1px solid #EFEAE0;">
          <td style="padding: 9px 12px; color: #353528; font-weight: 600;">${escapeHtml(f.name)}</td>
          <td style="padding: 9px 12px; color: #716F5C;">${f.uploads} up · ${f.downloads} down</td>
          <td align="right" style="padding: 9px 12px; color: #353528; font-family: monospace;">${f.events}</td>
        </tr>`
      )
      .join('');

    return {
      badge: `Department Head · ${payload.scopeLabel}`,
      tiles: metricsRows,
      sections: [
        buildSectionTable(
          `${payload.scopeLabel} document activity`,
          ['Document', 'Owner', 'Events'],
          docRows,
          'No department document accesses recorded this week.'
        ),
        buildSectionTable(
          `${payload.scopeLabel} faculty activity`,
          ['Faculty member', 'Uploads & downloads', 'Total events'],
          facultyRows,
          'No faculty activity in your assigned department this week.'
        ),
      ].join(''),
    };
  }

  // Default: Personal Faculty workspace digest
  const metricsRows = `
    <tr>
      ${buildMetricTile('Your document events', payload.totals.totalActivities, 'Personal activity & file opens')}
      ${buildMetricTile('Uploads / Downloads', `${payload.totals.uploads} / ${payload.totals.downloads}`, 'Your vault movements')}
    </tr>
    <tr>
      ${buildMetricTile('Shared with you', payload.totals.sharedWithMeCount, 'Authorized department & shared files')}
      ${buildMetricTile('Pending tasks & notices', payload.totals.pendingApprovals + payload.totals.noticesCount, `${payload.totals.noticesCount} notice(s) · ${payload.totals.pendingApprovals} review(s)`, payload.totals.pendingApprovals > 0)}
    </tr>
  `;

  const sharedRows = (payload.sharedFiles || [])
    .map(
      (f) => `
      <tr style="border-bottom: 1px solid #EFEAE0;">
        <td style="padding: 9px 12px; color: #353528; font-weight: 600;">${escapeHtml(f.title)}</td>
        <td style="padding: 9px 12px; color: #716F5C;">${escapeHtml(f.department)}</td>
        <td align="right" style="padding: 9px 12px; color: #68744E; font-weight: 600;">${escapeHtml(f.access)}</td>
      </tr>`
    )
    .join('');

  const noticeRows = (payload.notices || [])
    .map(
      (n) => `
      <tr style="border-bottom: 1px solid #EFEAE0;">
        <td style="padding: 9px 12px; color: #353528; font-weight: 600;">${escapeHtml(n.title)}</td>
        <td style="padding: 9px 12px; color: #716F5C;">${escapeHtml(n.priority)}</td>
        <td align="right" style="padding: 9px 12px; color: #716F5C;">${escapeHtml(n.date)}</td>
      </tr>`
    )
    .join('');

  return {
    badge: payload.isTest ? 'Test Report Verification' : 'Personal Faculty Digest',
    tiles: metricsRows,
    sections: [
      buildSectionTable(
        'Relevant shared files',
        ['Document', 'Department', 'Access'],
        sharedRows,
        'No newly shared files recorded for your account.'
      ),
      buildSectionTable(
        'Notices & announcements',
        ['Notice', 'Priority', 'Published'],
        noticeRows,
        'No active notices during this reporting window.'
      ),
    ].join(''),
  };
}

/**
 * Generates HTML & plain-text email payload for Admin, HOD, Faculty, or Test reports.
 */
export function generateRoleWeeklyReportEmail({
  user = {},
  role = 'faculty',
  reportPayload = {},
  appBaseUrl = 'http://localhost:3000',
  isTest = false,
}) {
  const cleanBase = String(appBaseUrl || 'http://localhost:3000').replace(/\/+$/, '');
  const recipientName = escapeHtml(user.name || user.email?.split('@')[0] || 'Colleague');
  const periodLabel = escapeHtml(reportPayload.periodLabel || reportPayload.weekRange || 'Previous Week');
  const dashboardPath =
    role === 'admin' || role === 'head_of_dept' ? '/admin/reports' : '/faculty/reports';
  const dashboardUrl = `${cleanBase}${dashboardPath}`;
  const settingsUrl = `${cleanBase}${
    role === 'admin' || role === 'head_of_dept' ? '/admin/weekly-reports' : '/faculty/settings?tab=notifications'
  }`;

  const normalizedPayload = {
    scopeLabel: reportPayload.scopeLabel || user.department || 'Institution',
    approvalsEnabled: Boolean(reportPayload.approvalsEnabled),
    storageLabel: reportPayload.storageLabel || '0 KB',
    totals: {
      totalActivities: Number(reportPayload.totals?.totalActivities ?? reportPayload.metrics?.totalAccesses?.value ?? 0),
      uploads: Number(reportPayload.totals?.uploads ?? 0),
      downloads: Number(reportPayload.totals?.downloads ?? 0),
      permissionChanges: Number(reportPayload.totals?.permissionChanges ?? 0),
      alertsCount: Number(reportPayload.totals?.alertsCount ?? reportPayload.metrics?.highRiskEvents?.value ?? 0),
      newUsersCount: Number(reportPayload.totals?.newUsersCount ?? 0),
      pendingApprovals: Number(reportPayload.totals?.pendingApprovals ?? 0),
      sharedWithMeCount: Number(reportPayload.totals?.sharedWithMeCount ?? 0),
      noticesCount: Number(reportPayload.totals?.noticesCount ?? 0),
    },
    departmentSummary: reportPayload.departmentSummary || [],
    facultySummary: reportPayload.facultySummary || [],
    departmentDocuments: reportPayload.departmentDocuments || [],
    alerts: reportPayload.alerts || [],
    sharedFiles: reportPayload.sharedFiles || [],
    notices: reportPayload.notices || [],
    dailyCounts: reportPayload.dailyCounts || [0, 0, 0, 0, 0, 0, 0],
    dailyHighRisk: reportPayload.dailyHighRisk || [],
    summaryText:
      reportPayload.summaryText ||
      reportPayload.plainSummary ||
      'Here is your verified Faculty Guard security and document summary.',
    isTest,
  };

  const bodySpec = renderRoleSpecificBody(role, normalizedPayload);
  const testBanner = isTest
    ? `<tr><td style="padding: 12px 28px 0 28px;"><div style="background-color: #E8D2B5; border: 1px solid #D4C0A2; border-radius: 8px; padding: 10px 14px; font-size: 12px; color: #353528;"><strong>Admin Test Execution:</strong> This single-recipient test email confirms Google Apps Script, Gmail MailApp, and Vercel HMAC report rendering are connected.</div></td></tr>`
    : '';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Faculty Guard Weekly Report</title>
  <style>
    @media screen and (max-width: 600px) {
      .mobile-stack { display: block !important; width: 100% !important; box-sizing: border-box !important; }
      .outer-pad { padding: 14px !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 24px 0; background-color: #F6F1E8; color: #353528; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #F6F1E8;">
    <tr>
      <td align="center" class="outer-pad">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width: 100%; max-width: 600px; background-color: #FFFCF6; border: 1px solid #E5DDD0; border-radius: 16px; overflow: hidden;">
          <tr>
            <td style="padding: 22px 28px; background-color: #252D22; color: #F6F1E8;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="left">
                    <span style="font-family: Georgia, Cambria, serif; font-size: 20px; font-weight: 600; color: #F6F1E8;">Faculty Guard</span>
                  </td>
                  <td align="right">
                    <span style="display: inline-block; background-color: #68744E; color: #FFFFFF; font-size: 11px; font-weight: 600; padding: 4px 10px; border-radius: 999px;">${escapeHtml(bodySpec.badge)}</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          ${testBanner}
          <tr>
            <td style="padding: 26px 28px 16px 28px;">
              <h1 style="font-family: Georgia, Cambria, serif; font-size: 24px; font-weight: 600; color: #353528; margin: 0 0 8px 0;">Hello ${recipientName},</h1>
              <p style="font-size: 14px; color: #716F5C; line-height: 1.55; margin: 0 0 8px 0;">${escapeHtml(normalizedPayload.summaryText)}</p>
              <div style="display: inline-block; background-color: #E8D2B5; color: #353528; font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 6px;">Reporting period: ${periodLabel} (IST)</div>
            </td>
          </tr>
          <tr>
            <td style="padding: 0 22px 18px 22px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                ${bodySpec.tiles}
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding: 0 28px 22px 28px;">
              <h2 style="font-family: Georgia, Cambria, serif; font-size: 17px; font-weight: 600; color: #353528; margin: 0 0 4px 0;">Daily activity cadence (Mon–Sun)</h2>
              <p style="font-size: 12px; color: #716F5C; margin: 0 0 8px 0;">Terracotta bars denote days with elevated risk signals.</p>
              <div style="background-color: #FFFFFF; border: 1px solid #E5DDD0; border-radius: 12px; padding: 12px;">
                ${buildBarChart(normalizedPayload.dailyCounts, normalizedPayload.dailyHighRisk)}
              </div>
            </td>
          </tr>
          ${bodySpec.sections}
          <tr>
            <td align="center" style="padding: 6px 28px 28px 28px;">
              <a href="${escapeHtml(dashboardUrl)}" target="_blank" rel="noopener noreferrer" style="display: inline-block; background-color: #68744E; color: #FFFFFF; text-decoration: none; font-size: 13px; font-weight: 600; padding: 12px 24px; border-radius: 10px;">
                Open authenticated dashboard
              </a>
            </td>
          </tr>
        </table>
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width: 100%; max-width: 600px; margin-top: 14px;">
          <tr>
            <td align="center" style="font-size: 11px; color: #716F5C; line-height: 1.5; padding: 0 16px;">
              Sent by Faculty Guard Reports via authorized institutional Gmail automation.<br />
              No private documents are attached to this summary. <a href="${escapeHtml(settingsUrl)}" style="color: #68744E; text-decoration: underline;">Manage weekly report preferences</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const subjectPrefix = isTest ? '[TEST] ' : '';
  const roleLabel =
    role === 'admin'
      ? 'Institutional Weekly Report'
      : role === 'head_of_dept'
      ? `${normalizedPayload.scopeLabel} Weekly Report`
      : 'Weekly Activity Digest';
  const subject = `${subjectPrefix}Faculty Guard — ${roleLabel} (${reportPayload.periodLabel || reportPayload.weekRange || 'Weekly'})`;

  const text = [
    `Faculty Guard — ${roleLabel}`,
    `Reporting period: ${reportPayload.periodLabel || reportPayload.weekRange || 'Previous week'} (Asia/Kolkata)`,
    '',
    normalizedPayload.summaryText,
    `Events: ${normalizedPayload.totals.totalActivities} | Uploads: ${normalizedPayload.totals.uploads} | Downloads: ${normalizedPayload.totals.downloads}`,
    `Dashboard: ${dashboardUrl}`,
  ].join('\n');

  return { subject, html, text };
}

// Preserve backwards-compatible helper used by server/routes/reports.js & weeklyReportJob.js
export function generateWeeklyReportHtml(user = {}, report = {}) {
  const { html } = generateRoleWeeklyReportEmail({
    user,
    role: user.role || 'faculty',
    reportPayload: {
      periodLabel: report.weekRange,
      totals: {
        totalActivities: report.metrics?.totalAccesses?.value || 0,
        alertsCount: report.metrics?.highRiskEvents?.value || 0,
      },
      dailyCounts: report.dailyCounts,
      dailyHighRisk: report.dailyHighRisk,
      summaryText: report.plainSummary,
    },
    appBaseUrl: process.env.APP_URL || 'http://localhost:3000',
  });
  return html;
}
