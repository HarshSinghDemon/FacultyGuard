# Faculty Guard — Free Weekly Email Report Automation Setup

Send role-specific Monday weekly security reports to Administrators, Heads of Department, and Faculty members without purchasing a domain, Resend, or Mailgun—using **Google Apps Script + Gmail (`MailApp`) + Vercel + Supabase**.

---

## Step-by-Step Deployment Guide (A–N)

### A. Create or choose a dedicated free Gmail account
1. Create a standard free `@gmail.com` account dedicated to sending Faculty Guard reports (for example, `facultyguard.reports@gmail.com`).
2. Never paste your Gmail password or OAuth tokens into this repository or Vercel.

### B. Apply Supabase Migration `004`
1. Open your Supabase project **SQL Editor**.
2. Paste and run [`supabase/migrations/004_weekly_email_automation.sql`](../supabase/migrations/004_weekly_email_automation.sql).
3. This creates the durable queue tables (`weekly_report_config`, `weekly_report_runs`, `weekly_email_jobs`, `weekly_email_attempts`, `weekly_report_request_nonces`), atomic batch-claiming function (`claim_weekly_email_batch`), and strict RLS rules.

### C. Create a standalone Google Apps Script project
1. Sign into Chrome/Edge with your dedicated sender Gmail account and open <https://script.google.com/>.
2. Click **New project** and name it `Faculty Guard Weekly Reports`.

### D. Add `Code.gs` and `appsscript.json`
1. Replace the contents of `Code.gs` in the Apps Script editor with [`Code.gs`](./Code.gs).
2. In Apps Script **Project Settings** (gear icon), enable **Show `appsscript.json` manifest file in editor**, then paste [`appsscript.json`](./appsscript.json) into `appsscript.json`.

### E. Verify Project Timezone (`Asia/Kolkata`)
1. Confirm **Project Settings → Time zone** shows `(GMT+05:30) India Standard Time - Kolkata` (`Asia/Kolkata`).

### F. Generate a shared HMAC-SHA256 secret
Generate a random 64-character secret locally (never commit the real value to Git or README files), for example in PowerShell or Node:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### G. Add Script Properties in Google Apps Script
Open **Project Settings → Script Properties → Add script property** and add these three keys:
- `APP_BASE_URL` = Your public Vercel site URL (no trailing slash), e.g. `https://faculty-guard.vercel.app`
- `REPORT_TIMEZONE` = `Asia/Kolkata`
- `WEEKLY_REPORT_HMAC_SECRET` = Your generated 64-character HMAC secret

### H. Add Vercel Environment Variables
In your Vercel Dashboard (**Project Settings → Environment Variables**), configure:
- `WEEKLY_REPORT_HMAC_SECRET` = The **exact same** 64-character secret set in Apps Script (never prefix with `VITE_`).
- `APP_URL` = Your public Vercel URL, e.g. `https://faculty-guard.vercel.app`.
- Also verify your Supabase server URL and privileged service key remain configured strictly inside Vercel Environment Variables (never placed in Apps Script).

### I. Deploy Faculty Guard to Vercel
Deploy or redeploy your Vercel project so the `/api/internal/weekly-reports/*` and `/api/admin/weekly-reports/*` endpoints and the **Weekly Email Reports** Admin page are live.

### J. Run One-Time Google Authorization
1. In the Google Apps Script editor toolbar, select `getRemainingEmailQuota` from the function dropdown and click **Run**.
2. Complete Google's consent prompt (`Review permissions → Allow`) for external requests, sending mail via Gmail, and managing script triggers.

### K. Send a Safe Single-Recipient Test Email
1. Sign into Faculty Guard as a Full Administrator and open **Weekly Email Reports** (`/admin/weekly-reports`).
2. Enter your Admin test email address in **Authorized test recipient** and click **Save configuration**.
3. Back in Google Apps Script, select `sendTestWeeklyReport` and click **Run** (or pass your test email from Admin UI first).
4. Verify your inbox receives `[TEST] Faculty Guard — ...` from **Faculty Guard Reports**, and check `/admin/weekly-reports` shows `submitted_to_gmail`.

### L. Install the Weekly Monday Trigger
1. In the Apps Script editor, select `setupWeeklyReportTrigger` and click **Run**.
2. This removes any duplicate triggers for `runWeeklyReports` and creates **one** recurring Monday ~8:00 AM `Asia/Kolkata` trigger.
*(Note: Google Apps Script executes hourly triggers within Google's scheduled ~8:00–9:00 AM window rather than guaranteeing an exact minute.)*

### M. Verify Execution History
Open **Executions** in the left sidebar of <https://script.google.com/> to inspect trigger runs, remaining daily Gmail quota, and batch summaries (never logging private email bodies or secrets).

### N. Enable Automatic Weekly Reports in Faculty Guard Admin
In **Weekly Email Reports** (`/admin/weekly-reports`), toggle **Enable automated Monday weekly reports** ON and save. Unchecked or disabled states safely skip scheduled dispatches without deleting triggers.

---

## Quota & Honest Status Notes
- **Free Gmail Account Limits:** Google imposes a dynamic daily recipient quota via `MailApp.getRemainingDailyQuota()`. Apps Script checks this live before every batch (`10–20` emails per run) and pauses cleanly with `partial_quota_paused` if exhausted, leaving unsent recipients safely queued.
- **`submitted_to_gmail` vs. Confirmed Inbox Delivery:** `submitted_to_gmail` means `MailApp.sendEmail()` accepted the send request without throwing an error. Free Gmail `MailApp` does not provide bounce or read/open webhooks, so Faculty Guard honestly reports submission status rather than claiming confirmed inbox delivery.
