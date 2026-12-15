# FACULTY GUARD — FULL PROJECT IMPLEMENTATION AUDIT & TRANSFORMATION PLAN

Generated during **Prompt 0 (Inspection-Only Phase)** on `master` (`06bafa6`, clean working tree) in `C:\faculty gaurd`.

---

## 1. Existing Architecture

- **Frontend Stack:** React `19.3.1` + React DOM `19.3.1` + Vite `8.3.0` + Tailwind CSS `4.3.3` (`@tailwindcss/vite`) + Zustand (`5.0.15`) + React Router DOM (`7.18.5`) + Axios (`1.20.0`) + `motion` (`12.43.0`) + `@designcodeio/threeui` (`1.2.0` Community) + `lucide-react` (`0.546.0`). Configured with mixed `.jsx`, `.js`, `.ts`, and `.tsx` (`tsconfig.json` has `allowJs: true`, `noEmit: true`, path alias `@/* -> ./*`).
- **Backend & Hosting:** Express `4.21.2` application mounted in `server/app.js` and served locally alongside Vite middleware via `server.ts` (`PORT=3000`), and deployed to Vercel via `api/index.js` + `vercel.json` (rewriting `/api/(.*)` -> `/api` and SPA fallback `/(.*)` -> `/index.html`, plus Monday 08:00 UTC Vercel Cron `/api/jobs/weekly-report`).
- **Authentication Provider:** Firebase Web SDK (`src/shared/firebase/config.js`) + Firebase Admin SDK (`server/lib/firebaseAdmin.js` using `firebase-service-account.json`). Optional email delivery via Nodemailer/Gmail SMTP or Resend (`server/lib/mailer.js`, currently unconfigured in `.env` so active provider is `"none"`). Rate limiting/passkey helpers use Upstash Redis (`server/lib/redis.js`, running in local memory fallback because `UPSTASH_REDIS_REST_*` is empty in `.env`).
- **Database & Binary Storage:** Live Supabase project (`https://ryvsxwjnldugnwxjhgem.supabase.co`, linked in `.env` via `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`). PostgreSQL (`public` schema) stores application tables; private Supabase Storage bucket `academic-documents` stores uploaded file binaries.
- **Testing & Build Scripts:** `npm test` executes `node server/test/firebaseVerificationTest.js` (`27/27 PASSED`); `npm run build` runs Vite + Esbuild (`dist/` + `dist/server.cjs`); `npm run lint` runs `tsc --noEmit`.

---

## 2. Existing Roles and Permissions

Database constraint in `supabase/migrations/001_faculty_guard_schema.sql` defines three role values in `public.profiles.role`:
- `faculty` (default)
- `head_of_dept`
- `admin`

**Current Enforcement Reality (Critical Gap):**
- **`faculty`:**
  - Can upload documents (`POST /api/documents/upload`), view/download documents where `canAccessDocument(doc, user)` is true (owner, same department with `My department`/`Institution`, `Institution`, or listed in `chosen_people`), edit/delete/set sharing controls on **their own** documents (`canManageDocument`), update their own `name` **and `department`** (`PATCH /api/profile`), view personal/department alerts & notices, and view weekly reports.
- **`head_of_dept` (HOD):**
  - Recognised ONLY in two isolated spots: `canAccessDocument` in `server/apiRouter.js:157` (grants read access to department files even if marked `Only me`, unless quarantined) and label formatting in `src/pages/ProfilePage.jsx:222`.
  - **Blocked everywhere else:** Every admin API check (`user.role !== 'admin'`) and route guard (`ProtectedRoute allowedRole="admin"`) treats `head_of_dept` identically to `faculty` (403 Forbidden on `/users`, `/departments`, `/admin/documents`, `/alerts/:id/action`, `/admin/audit-logs`, `/admin/settings`), and there is no `institution_id` or multi-institution scoping table yet.
- **`admin`:**
  - Unscoped global institutional administrator across all departments, all documents (`canAccessDocument` / `canManageDocument` return `true`), user directory, roles/statuses, alerts, audit logs, and system settings.

---

## 3. Existing Admin Functionality

Active routes under `/admin/*` in `src/App.jsx`:
- `/admin/login` (`src/pages/auth/AdminLogin.jsx`): Email/password + passkey sign-in view.
- `/admin/dashboard` (`src/pages/admin/Overview.jsx`): Live counts (alerts to review, protected files, faculty directory, departments), `ShapDrawer` alert action review (`dismiss`, `confirm`, `lock`), recent vault uploads, plus `AdminConnectivityCard` (`ConnectivityGraph`) and `SecurityNodeCubes` (`DiagnosticsPanel variant="nodes"`).
- `/admin/alerts` (`src/pages/admin/Alerts.jsx`): Filterable alert queue by status/severity/search, `Why flagged` (`ShapDrawer`), `Mark verified`, `Protect account`.
- `/admin/documents` (`src/pages/admin/Documents.jsx`): Institutional file table, search/department/status filters, signed preview & download, quarantine/restore toggle (`PATCH /admin/documents/:id/quarantine`), New Category & New Folder modals, `DocumentVaultLayers` (`DiagnosticsPanel variant="layers"`) empty vault visual.
- `/admin/users` (`src/pages/admin/Users.jsx`): Faculty directory search, role switcher (`faculty`/`admin` — missing `head_of_dept` option!), protect/restore account lock toggle, Invite Member modal, and **Departments** tab (list/create/hard-delete; missing rename, archive/soft-delete, or department assignment workflow).
- `/admin/audit-log` (`src/pages/admin/AuditLog.jsx`): Chronological audit table + action filter + CSV export (`/admin/audit-logs/export`).
- `/admin/reports` (`src/pages/admin/Reports.jsx`): Real weekly summary from `/api/reports/weekly` (metrics, most accessed docs, daily chart, expandable technical breakdown, PDF print & email dispatch).
- `/admin/settings` (`src/pages/admin/Settings.jsx`): Security sensitivity, burst thresholds, allowed email domains, session timeout, emergency lockdown toggle (`institutional_settings`), and WebAuthn/QR passkey registration list.
- `/admin/profile` (`src/pages/ProfilePage.jsx`): Shared profile view/edit page.

**Missing Admin/HOD Capabilities Requested by Master Plan:**
- Distinct executive dark-olive command-centre sidebar & visual separation (`origin/feature/admin-faculty-premium-overhaul` started this).
- Dedicated top-level **Departments** management page (rename, archive/soft delete, dependent-record guard, department document/activity view).
- Dedicated **File Permissions** admin screen.
- Optional/configurable **Approvals & Review Queue** workflow (`pending`, `approved`, `rejected`, `changes_requested`, feedback, resubmission).
- Dedicated **Notifications / Announcements** publisher for admins.
- **Support & Exceptions** diagnostic console.
- Proper **pagination**, **destructive-action confirmation dialogs**, **user/account detail inspection**, **HOD (`head_of_dept`) department/institution scoping**, and **theme toggle (light/dark)**.

---

## 4. Existing Faculty Functionality

Active routes under `/faculty/*` in `src/App.jsx`:
- `/faculty/dashboard` (`src/pages/faculty/Overview.jsx`): Document safety banner, 3 summary counters (documents stored, recent openings, items needing attention), upload shortcut, quick search links.
- `/faculty/documents` (`src/pages/faculty/Documents.jsx`): Real multipart upload (`FacultyUploadUplink` tied to Axios `onUploadProgress`), duplicate confirmation, multi-filter toolbar (department, category, folder, file format, date range, access level, sort, pagination), signed URL preview/download modal, inline rename/move/sharing drawers, delete.
- `/faculty/file-controls` (`src/pages/faculty/FileControls.jsx`): File-first visibility settings (`Only me`, `My department`, `Institution`, `Chosen people`) & daily thresholds.
- `/faculty/access-history` (`src/pages/faculty/AccessHistory.jsx`): Chronological document opening activity.
- `/faculty/reports` (`src/pages/faculty/Reports.jsx`): Personal/department weekly report + print PDF + email send.
- `/faculty/notices` (`src/pages/faculty/Notices.jsx`): Faculty security notices with confirm/report unfamiliar activity buttons.
- `/faculty/profile` (`src/pages/ProfilePage.jsx`) & `/faculty/settings` (`src/pages/SettingsPage.jsx`): Profile edits, notification toggles, passkeys, sign out.

**Missing Faculty Capabilities Requested by Master Plan:**
- Dedicated **Shared With Me** view (separating files shared by others from owned files, enforcing non-escalation).
- **Submissions / Review Status** page (when approval workflow is enabled, with feedback & resubmission; cleanly omitted or marked disabled if disabled).
- Dedicated **Help / Support** page for faculty (report upload issues, request file access, contact administrator).
- **Personal vs Institutional Scoped Reporting/Activity:** Currently `/api/audit` and `/api/reports/weekly` return department-wide or user-scoped fallback logs, and `PATCH /api/profile` lets faculty freely change their own `department`.
- Noticeable faculty file-replace workflow and confirmation dialogs on destructive file actions.
- Personal theme preference (light/dark) toggle in header and settings.

---

## 5. Existing Authentication and Authorization

- **Frontend Flow:** `Login.jsx`, `AdminLogin.jsx`, `Signup.jsx`, `VerifyEmailPage.jsx`, `ResetPasswordPage.jsx`, `ActivateAccountPage.jsx`, `MobilePasskeyPage.jsx`. `PublicOnlyRoute` redirects signed-in users away from login/signup; `ProtectedRoute` checks `isAuthenticated`, `emailVerified`, and `role`.
- **Backend Flow (`server/apiRouter.js`):**
  - Verifies Firebase ID tokens via `verifyFirebaseIdToken(idToken)` or checks server-side `activeSessions` (`fg_jwt_*`).
  - **Serverless Session Issue:** `activeSessions` and `mobilePasskeySessions` are stored in **in-memory Node `Map`s** inside `server/apiRouter.js`! On Vercel Serverless Functions (`api/index.js`), cold starts or multiple instances lose `activeSessions` state.
  - **CRITICAL Auth Bypass Vulnerability:** `resolveAuthenticatedUser()` (`server/apiRouter.js:126-135`) falls back to reading an unverified **`req.headers['x-user-email']`** if no valid Bearer token matched! Combined with `useAuthStore` storing user JSON in `localStorage` and sending `x-user-email` automatically in Axios interceptors (`src/shared/api/client.js:22-24`) + `POST /api/auth/refresh` trusting `x-user-email`, any attacker can impersonate an administrator by forging an `x-user-email` header.
  - **Unauthenticated Password-Free Login Path B:** `POST /api/auth/login` (`server/apiRouter.js:325-375`) issues a valid `accessToken` solely from `{ email }` with no password or Firebase `idToken` verification (kept for `firebaseVerificationTest.js`, creating a dangerous backdoor in production if left unguarded!).
  - **Reset Password Endpoint Gap:** `POST /api/auth/reset-password` (`server/apiRouter.js:908`) only writes an audit log entry without verifying an `oobCode` or updating Firebase password (frontend `ResetPasswordPage.jsx` uses Firebase `confirmPasswordReset`, which works, leaving `/api/auth/reset-password` misleading/incomplete).
  - **MFA Status:** WebAuthn/QR Passkey login endpoints (`passkey/register-*`, `passkey/login-*`) use placeholder mock challenges/credentials in `apiRouter.js` (`passkeys` stored in memory) rather than real FIDO2 cryptographic verification against Supabase. No Firebase TOTP/SMS MFA is configured.

---

## 6. Existing Database and Storage Structure

Inspecting `supabase/migrations/001_faculty_guard_schema.sql`:
- **Tables Created (10):** `departments`, `profiles`, `document_categories`, `document_folders`, `documents`, `document_permissions`, `audit_logs`, `security_alerts`, `faculty_notices`, `institutional_settings`.
- **Missing Tables Needed for Master Plan:**
  - `institutions` (multi-institution isolation if enabled; currently no `institution_id` foreign key exists on `departments`, `profiles`, `documents`, `audit_logs`, etc.).
  - `document_submissions` / `document_reviews` (approval status, reviewer ID/email, comments, decision timestamp, version history).
  - `announcements` (admin announcements with scope & delivery/read state tracking).
  - `support_tickets` / `access_requests` (support & exceptions + faculty access requests).
  - Soft-delete/archive columns (`archived_at`, `archived_by`, `deleted_at`) on `departments`, `documents`, and `profiles`.
- **RLS & Storage Policy Audit:**
  - `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` is enabled on all 10 tables, **but ONLY 1 `CREATE POLICY` statement exists** (`Departments readable by authenticated or anon` on `public.departments`). The other 9 tables have zero policies and rely entirely on the backend Express API using `SUPABASE_SERVICE_ROLE_KEY`.
  - **Missing `storage.objects` policies:** Bucket `academic-documents` has `public = false` (25 MB limit), accessed solely via backend `createSignedUrl(storagePath, 120)`. While secure against direct anonymous public reads, explicit Storage policies and strict prefix/owner validation are absent if direct user tokens are ever introduced.

---

## 7. Broken, Incomplete, Duplicate, or Legacy Features

- **Inconsistent / Unmounted Legacy & Duplicate Code in `src/`:**
  - Duplicate API client: `src/services/apiClient.js` (old `fetch` client) vs active `src/shared/api/client.js` (Axios).
  - Unused legacy pages in `src/pages/`: `AdminAlertsPage.jsx`, `AdminAuditLogPage.jsx`, `AdminUsersPage.jsx`, `FacultyDashboardPage.jsx`, `FacultyUploadPage.jsx`, `LoginPage.jsx` (App Router imports `src/pages/admin/*`, `src/pages/faculty/*`, `src/pages/auth/*`).
  - Unused legacy/broken Efferd template components in `src/components/efferd/**`: importing `@/components/ui/...` and `IconPlaceholder`, causing `npm run lint` (`tsc --noEmit`) to fail (`exit 1`) unless filtered!
  - Unused legacy UI components in `src/components/`: `AuthDrawer.jsx`, `DirectionAwareNav.jsx`, `LiveActivity.jsx`, `NikeNavbar.jsx`, `Sidebar.jsx`, `WordsPreloader.jsx`, `common/Navbar.jsx`, `common/Sidebar.jsx`, `common/ScriptedDemo.jsx`, `common/PlainEnglishGuide.jsx`, `common/DetectorScores.jsx`, `common/DocumentRow.jsx`, `common/GifFeatureShowcase.jsx`, `common/Skiper67VideoPlayer.jsx`, `common/Modal.jsx`, `landing/ProductLiveShowcase.jsx`, `ui/text-scroll-animation.jsx`, `v1/skiper*.jsx`, `react-bits/Particles.jsx`.
- **Unfinished / Partial Workflows:**
  - **`ActivateAccountPage.jsx`:** Still reads/navigates with prefill only; does not redeem an actual server-side invitation token.
  - **`POST /api/admin/invite`:** Inserts a `pending_verification` profile row in Supabase, **does not trigger an actual invitation/onboarding email or Firebase invite user record**.
  - **Delete vs Archive:** `DELETE /api/departments/:id` and `DELETE /api/documents/:id` perform hard deletes without checking dependent records or offering archive/restore.
  - **`/api/intelligence/evaluate` & Alert Generation:** Runs heuristic formula on HTTP request, while `security_alerts` table is empty unless seeded/inserted externally — no background trigger automatically creates real alerts from anomalous bulk downloads yet.
  - **Unimplemented Theme Mode:** `ThemeContext.jsx` currently forces light mode only (`fg_theme` removed) and `ThemeToggle.jsx` returns `null`, whereas Master Plan Prompt 1 specifies **both light and dark mode** with distinct Admin and Faculty themes persisted to user preferences.
  - **Email Provider Unconfigured:** `.env` has empty `GMAIL_USER`, `GMAIL_APP_PASSWORD`, and `RESEND_API_KEY`, so forgot-password backend custom emails and weekly report emails return fallback/provider-unconfigured responses (`firebaseVerificationTest.js` outputs `Active Email Provider detected: "none"`).

---

## 8. Security Risks Identified

1. **[CRITICAL] `x-user-email` Impersonation Fallback (`server/apiRouter.js:126-135` & `src/shared/api/client.js:22-24`):** Any client can forge `x-user-email: admin@...` without a cryptographic token and execute admin API endpoints.
2. **[CRITICAL] Passwordless Email-Only Login Path B (`server/apiRouter.js:325-375`):** `POST /api/auth/login` with `{ email }` (no `idToken` or password) returns an active Bearer token for any known user/admin. Must be disabled completely in runtime API and replaced with verified Firebase ID tokens (or strict test-only harness in `firebaseVerificationTest.js`).
3. **[HIGH] Self-Service Department Modification (`server/apiRouter.js:1289-1315`):** `PATCH /api/profile` accepts `department` directly from faculty, allowing a faculty member to switch departments and read `My department` documents belonging to other departments! Must restrict `department` reassignment strictly to Admin/HOD.
4. **[HIGH] Role Scope Gap for `head_of_dept`:** No backend middleware separates platform/institution `admin` from department-scoped `head_of_dept`, and no institution isolation exists.
5. **[HIGH] Hardcoded Fallback Secret in `server/dataStore.js:10` & Mock In-Memory Seed Data (`server/dataStore.js`):** `ENCRYPTION_SECRET` falls back to a literal string seed; in-memory `database.users` contains hardcoded demo faculty/admin users used as fallback during token/login lookup.
6. **[HIGH] Ephemeral Serverless Session Store (`activeSessions` Map):** Stored in process memory; restarts or multi-instance Vercel deployments invalidate active sessions while `authStore.js` fabricates `fg_jwt_${id}_session` on page refresh (`src/shared/store/authStore.js:25`). Replacing custom `fg_jwt_` tokens with real Firebase ID tokens verified per request (or signed stateless JWT/cookie sessions) fixes serverless reliability and closes token forgery (`apiRouter.js:95-106` trusts any `fg_jwt_<uuid>_...` string even if NOT in `activeSessions`!!).
   - **NOTE ON LINE 95 OF `server/apiRouter.js`:** `if (token.startsWith('fg_jwt_'))` extracts `userId` and returns that user **without verifying a cryptographic signature or `activeSessions` membership**! That is an immediate privilege-escalation vulnerability (`Authorization: Bearer fg_jwt_<admin_uuid>_anything`).
7. **[MEDIUM] `api/index.js` & `server/app.js` catch-all fallback (`server/app.js:65-73`):** On Vercel, requests not accepting HTML are passed straight into `apiRouter`, requiring careful path hygiene.
8. **[MEDIUM] Audit Log Protection & PII in Emails/Logs:** Explicit Postgres RLS denying `UPDATE`/`DELETE` on `audit_logs` is needed alongside service-layer protection. Also `vercel.json` / `.env` hygiene: `firebase-service-account.json` exists in repo root (must stay in `.gitignore` and use Vercel env vars in production).

---

## 9. Design, Git & UX Problems

- **Visual Sameness Between Admin and Faculty:** Both portals currently use the same light sidebar (`#F9F6EF`) and light page (`#F6F1E8`), violating the Master Plan requirement that Admin look like an unmistakable **executive dark-olive command centre** while Faculty remains a **bright warm-ivory personal workspace**.
- **Remote Branch Inspection (`origin/feature/admin-faculty-premium-overhaul`):**
  - Audited via `git fetch origin feature/admin-faculty-premium-overhaul` without altering local `master` (`06bafa6`).
  - Contains 5 commits (`a9fa1ad`..`58ac1d0`) introducing `src/components/admin/AdminControlHeader.jsx` (dark olive executive masthead), `data-workspace={role}` in `AppShell.jsx`, and `.admin-workspace` dark-olive sidebar CSS rules in `src/index.css`. These can be integrated cleanly into **Prompt 1 / Prompt 2** without overwriting local work.
- **No Dark Mode Implementation:** Master Plan Prompt 1G requires supporting light & dark mode in both Admin and Faculty workspaces while keeping both roles visually distinct in both themes.
- **`tsc --noEmit` Fails on Unused `efferd/` Templates:** Unused `.tsx` files under `src/components/efferd/` should be removed or cleanly excluded in `tsconfig.json` once confirmed unused.
- **Component & Table Density Gaps:** Missing dedicated pagination UI across Admin Users/Audit Logs/Documents, confirmation modal primitives (`ConfirmDialog`), skeleton loaders on tables, and clear department/institution context bars in the Admin header.

---

## 10. Implementation Plan (Prompt 1 → Prompt 8)

1. **Prompt 1 — Design System & Theme Foundation:** Establish unified CSS tokens (`#F6F1E8`, `#E8D2B5`, `#68744E`, `#C96A4B`, `#353528`), distinct **Admin** (dark olive sidebar `#2D3428`, charcoal executive surfaces, warm ivory workspace) and **Faculty** (bright ivory/pale-sage personal workspace) identities across light & dark modes, fix `ThemeContext` + persistent header/settings theme switch, build/standardize reusable primitives (`ConfirmDialog`, `Pagination`, `DataTable`, `Skeleton`, `EmptyState`, `Tabs`, `Tooltip`), remove/exclude broken unused `efferd/` template files, and author `FACULTY_GUARD_DESIGN_SYSTEM.md`.
2. **Prompt 2 — Admin / HOD Executive Command Centre:** Incorporate and expand the `AdminControlHeader` & `.admin-workspace` concepts from `origin/feature/admin-faculty-premium-overhaul`; build complete Admin/HOD AppShell with collapsible dark-olive sidebar and executive top bar; implement real-data Overview, Faculty & User Management, dedicated Department Management (create/rename/archive), Document Oversight, configurable Approvals/Review Queue, File Permissions, Security & Audit Logs, Reports & Analytics, Announcements, System/Storage Settings, and Support & Exceptions.
3. **Prompt 3 — Faculty Personal Workspace:** Build dedicated light Faculty AppShell, Welcome & personal KPIs Overview, improved My Documents upload/replace/archive UX, **Shared With Me** view, conditional **Submissions / Review Status** view, scoped **My Activity** & **My Reports**, locked-role/locked-department **My Profile**, personal theme/notification **Settings**, and **Help / Support**.
4. **Prompt 4 — RBAC, Auth Hardening & Supabase Security:** Remove `x-user-email` trust, remove unauthenticated `fg_jwt_` userId string-parsing bypass & Path B passwordless login bypass; verify live Firebase ID tokens / HMAC-signed sessions; implement trusted `admin` vs scoped `head_of_dept` vs `faculty` RBAC middleware; prevent faculty from changing their own role or department; create versioned SQL migrations (`002_...`, `003_...`) for institutions/submissions/announcements/support/soft-delete + comprehensive RLS & `storage.objects` policies.
5. **Prompt 5 — Complete Real-Data Workflows:** Connect Faculty Invite onboarding (real verification/reset email flow when mail provider configured + status tracking), Department rename/archive with dependency guards, document replace/metadata/permission sync/review queue actions, real audit logging on every mutation, scoped global search, and accurate DB-backed reports & CSV/PDF exports.
6. **Prompt 6 — Auth & Session Polish:** Refine split-screen academic Login/Signup/Reset/Verify screens, ensure password inputs & visibility toggles remain unobstructed, verify redirect rules per role (`admin` / `head_of_dept` -> `/admin/dashboard`, `faculty` -> `/faculty/dashboard`), fix `authStore.js` token hydration from real Firebase `auth.currentUser.getIdToken()`.
7. **Prompt 7 — Responsive, A11y & Visual QA:** Test every Admin & Faculty screen at desktop, laptop, tablet, and mobile viewports; verify keyboard navigation, contrast in both light & dark modes, reduced-motion compliance, and zero layout shifts.
8. **Prompt 8 — Security Review, Full Test Suite & Vercel Readiness:** Run production build, `tsc --noEmit` (0 errors), unit/integration & RBAC authorization tests, live browser QA across Admin/HOD/Faculty roles, verify Vercel env/serverless behavior, and produce `FACULTY_GUARD_IMPLEMENTATION_REPORT.md`.

---

## 11. Files Expected to Change

- **Docs / Config:** `tsconfig.json`, `FACULTY_GUARD_DESIGN_SYSTEM.md` (new), `FACULTY_GUARD_IMPLEMENTATION_REPORT.md` (new).
- **Database Migrations:** `supabase/migrations/002_institutions_approvals_security.sql` (new).
- **Backend (`server/`):** `server/apiRouter.js`, `server/lib/supabaseRepo.js`, `server/lib/firebaseAdmin.js`, `server/lib/weeklyReport.js`, `server/routes/reports.js`, `server/middleware/auth.js` (new modular RBAC/auth verification extracted from `apiRouter.js`), `server/test/*.js`.
- **Shared Frontend (`src/`):** `src/index.css`, `src/context/ThemeContext.jsx`, `src/components/common/ThemeToggle.jsx`, `src/shared/api/client.js`, `src/shared/store/authStore.js`, `src/components/ProtectedRoute.jsx`, `src/components/layout/AppShell.jsx`, `src/App.jsx`, plus reusable UI components (`src/components/common/*`).
- **Admin Pages (`src/pages/admin/`):** `Overview.jsx`, `Users.jsx`, `Departments.jsx` (new), `Documents.jsx`, `Approvals.jsx` (new), `Permissions.jsx` (new), `Alerts.jsx`, `AuditLog.jsx`, `Reports.jsx`, `Announcements.jsx` (new), `Settings.jsx`, `Support.jsx` (new).
- **Faculty Pages (`src/pages/faculty/`):** `Overview.jsx`, `Documents.jsx`, `SharedWithMe.jsx` (new), `Submissions.jsx` (new), `FileControls.jsx`, `AccessHistory.jsx`, `Reports.jsx`, `Notices.jsx`, `Support.jsx` (new).
- **Cleanup:** Deprecate/remove unused `src/services/apiClient.js`, unused `src/pages/*Page.jsx` legacy duplicates, and unused `src/components/efferd/**`.

---

## 12. Database Migrations Required (`002_...`)

Versioned, non-destructive migration(s) to create after confirmation:
1. **`institutions` table** + nullable `institution_id` on `departments`, `profiles`, `documents`, `audit_logs`, `security_alerts`, `announcements`, `support_tickets` (preserving existing rows via default institution backfill).
2. **`document_submissions` & `document_reviews` tables** (status: `draft` | `pending` | `approved` | `rejected` | `changes_requested`, `reviewer_id`, `feedback`, `resubmission_count`, `reviewed_at`) + `require_document_approval` boolean on `institutional_settings` (default `false` unless institution enables it).
3. **`announcements` & `support_tickets` tables** for admin broadcasts, upload-failure/access support requests, and exception tracking.
4. **Soft-delete / archive columns:** `archived_at` on `departments`, `documents`, and `profiles`.
5. **Comprehensive RLS & `storage.objects` policies:** Replace the single `departments` policy with strict policies across all tables and explicit `audit_logs` immutability (no `UPDATE`/`DELETE`), plus `academic-documents` Storage bucket policies.

---

## 13. Tests Required

1. **Authentication & Security Penetration Tests:** Verified Firebase ID token requirement, rejection of forged `x-user-email` headers, rejection of unsigned `fg_jwt_*` tokens, blocking Path B passwordless login in runtime routes, preventing faculty role/department self-escalation, blocking cross-department & cross-institution reads/writes, enforcing signed URL expiry, confirming `audit_logs` immutability.
2. **Functional Integration Tests:** Department create/rename/archive (with dependent-record block), Faculty invite/role/status changes, real multipart Supabase upload/replace/download/preview/delete with orphan rollback, permissions grant/revoke sync + audit logging, optional approval/resubmission cycle, announcements, support tickets, CSV/PDF reports.
3. **Frontend & Responsive QA:** TypeScript (`npx tsc --noEmit` passing cleanly), Vite + Esbuild production build (`npm run build`), `npm test`, and Chromium live browser verification on Admin/HOD and Faculty routes in Light & Dark modes across desktop (`1440px`), tablet (`768px`), and mobile (`390px`).

---

## 14. Risks and Decisions Requiring Confirmation Before Implementation

1. **HOD (`head_of_dept`) Scope & Multi-Institution Requirement:**
   - Should Faculty Guard support **multiple independent institutions** (`institutions` table) right away, or **single institution with department-scoped `head_of_dept`** (where `head_of_dept` manages only their assigned department and full `admin` manages all departments)?
2. **Document Approval Workflow Default:**
   - Prompt 2 & Prompt 5 state approval workflow should be configurable and not silently required for every upload. Confirm whether **approval should default to `OFF` (direct active vault upload, toggleable ON in Admin Settings)** or `ON` for new institutions.
3. **Auth Testing Strategy (`firebaseVerificationTest.js`):**
   - `server/test/firebaseVerificationTest.js` currently calls Path B passwordless `POST /api/auth/login` (`{ email }`). Confirm updating that test harness alongside tightening `/auth/login` so production API strictly requires verified Firebase `idToken` (plus optional WebAuthn/OTP) with zero passwordless bypass.
4. **Outbound Email Provider:**
   - `.env` currently has empty `GMAIL_USER`, `GMAIL_APP_PASSWORD`, and `RESEND_API_KEY`. Faculty invitations, email verification links, and password resets work natively via Firebase Client/Admin, while branded custom emails require configuring either Gmail App Password or Resend later.
5. **Cleanup of Legacy Unused Files & Remote Branch Merge Strategy:**
   - Confirm integrating the executive styling ideas from `origin/feature/admin-faculty-premium-overhaul` directly during Prompt 1/Prompt 2 on `master`, and removing unused legacy duplicates (`src/components/efferd/**`, unused root `*Page.jsx` files, `src/services/apiClient.js`) so `npx tsc --noEmit` passes cleanly without exclusions.
