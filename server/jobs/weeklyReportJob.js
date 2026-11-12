/**
 * LAYER 2 — SCHEDULED BACKGROUND CRON JOB
 * Purpose: Automated Monday 8:00 AM IST dispatch of activity reports to faculty and admin members.
 * Why: Keeps educators informed of security postures without requiring manual report generation.
 */

import cron from 'node-cron';
import { generateWeeklyReport } from '../lib/weeklyReport.js';
import { generateWeeklyReportHtml } from '../lib/weeklyReportEmail.js';
import { sendWeeklyReportEmail } from '../lib/mailer.js';

/**
 * Dispatches weekly summary reports to all active registered users.
 * Tolerates individual send errors gracefully without interrupting the entire batch.
 * @param {Object} database - In-memory / PostgreSQL data store
 * @returns {Promise<{ sent: number, skipped: number, failed: number }>}
 */
export async function sendWeeklyReportsToAllUsers(database = {}) {
  const users = database.users || [];
  let sentCount = 0;
  let skippedCount = 0;
  let failedCount = 0;

  console.log(`[Weekly Report Job] Commencing automated dispatch across ${users.length} registered accounts.`);

  for (const user of users) {
    try {
      // Step 1: Verify user account status
      if (user.status === 'locked') {
        skippedCount += 1;
        continue;
      }

      // Step 2: Check user notification preferences (opt-in by default)
      const preferences = user.notification_preferences || user.notificationPreferences || { weekly_report: true };
      if (preferences.weekly_report === false || preferences.weeklyReport === false) {
        skippedCount += 1;
        continue;
      }

      // Step 3: Generate report for previous week (weekOffset = 1)
      const report = generateWeeklyReport(user.id, 1, database, user.role || 'faculty');

      // Step 4: Skip users who had 0 accesses across their documents to prevent empty spam
      if (report.metrics.totalAccesses.value === 0) {
        skippedCount += 1;
        continue;
      }

      // Step 5: Render HTML and dispatch via mailer abstraction
      const htmlEmail = generateWeeklyReportHtml(user, report);
      const mailRes = await sendWeeklyReportEmail(user, htmlEmail);
      if (!mailRes || !mailRes.success) {
        throw new Error(mailRes?.error || 'Provider rejected email dispatch');
      }

      // Step 6: Log successful dispatch to audit trail
      if (!database.audit_trail) database.audit_trail = [];
      database.audit_trail.unshift({
        id: `aud_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        occurred_at: new Date().toISOString(),
        action: 'WEEKLY_REPORT_DISPATCHED',
        user_id: user.id,
        user_name: user.name,
        details: `Dispatched weekly activity report (${report.metrics.totalAccesses.value} accesses) to ${user.email}`
      });

      sentCount += 1;
    } catch (userError) {
      console.error(`[Weekly Report Job] Failed to send report to ${user.email}:`, userError);
      failedCount += 1;
    }
  }

  console.log(`[Weekly Report Job] Batch summary — Sent: ${sentCount}, Skipped: ${skippedCount}, Failed: ${failedCount}`);
  return { sent: sentCount, skipped: skippedCount, failed: failedCount };
}

/**
 * Initializes the node-cron scheduler for Monday mornings at 8:00 AM IST.
 * @param {Object} database - In-memory / PostgreSQL data store
 * @returns {Object} Active cron task
 */
export function initWeeklyReportJob(database = {}) {
  // Cron expression: minute 0, hour 8, every Monday (1)
  const task = cron.schedule('0 8 * * 1', async () => {
    console.log('[Weekly Report Job] Running Monday 8:00 AM IST scheduled dispatch...');
    await sendWeeklyReportsToAllUsers(database);
  }, {
    scheduled: true,
    timezone: 'Asia/Kolkata'
  });

  console.log('[Weekly Report Job] Schedule registered: 0 8 * * 1 (Asia/Kolkata)');
  return task;
}
