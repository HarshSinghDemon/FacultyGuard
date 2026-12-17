/**
 * LAYER 1 — PRESENTATION APP ROUTER WITH ROUTE-LEVEL CODE SPLITTING
 * Lazy-loads workspace and administrative routes so landing/sign-in bundles stay lean.
 */

import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { Toast } from './components/common/Toast.jsx';
import { GsapPageTransition } from './components/common/GsapPageTransition.jsx';
import { ProtectedRoute, PublicOnlyRoute } from './components/ProtectedRoute.jsx';
import { CookieConsentBanner } from './components/common/CookieConsentBanner.jsx';
import { RouteMetaSync } from './components/common/RouteMetaSync.jsx';

const lazyNamed = (importer, exportName) =>
  lazy(() => importer().then((mod) => ({ default: mod[exportName] })));

// Immediate lightweight public entry screens
import { LandingPage } from './pages/LandingPage.jsx';
import { LoginPage } from './pages/auth/Login.jsx';
import { AdminLoginPage } from './pages/auth/AdminLogin.jsx';

// Lazy-loaded Auth, Legal & Secondary Pages
const SignupPage = lazyNamed(() => import('./pages/auth/Signup.jsx'), 'SignupPage');
const ActivateAccountPage = lazyNamed(() => import('./pages/ActivateAccountPage.jsx'), 'ActivateAccountPage');
const VerifyEmailPage = lazyNamed(() => import('./pages/VerifyEmailPage.jsx'), 'VerifyEmailPage');
const ResetPasswordPage = lazyNamed(() => import('./pages/auth/ResetPasswordPage.jsx'), 'ResetPasswordPage');
const ComponentsPage = lazyNamed(() => import('./pages/ComponentsPage.jsx'), 'ComponentsPage');
const ProfilePage = lazyNamed(() => import('./pages/ProfilePage.jsx'), 'ProfilePage');
const SettingsPage = lazyNamed(() => import('./pages/SettingsPage.jsx'), 'SettingsPage');
const PrivacyPolicyPage = lazyNamed(() => import('./pages/legal/PrivacyPolicyPage.jsx'), 'PrivacyPolicyPage');
const TermsPage = lazyNamed(() => import('./pages/legal/TermsPage.jsx'), 'TermsPage');
const NotFoundPage = lazyNamed(() => import('./pages/NotFoundPage.jsx'), 'NotFoundPage');

// Lazy-loaded Faculty Pages
const FacultyOverviewPage = lazyNamed(() => import('./pages/faculty/Overview.jsx'), 'FacultyOverviewPage');
const FacultyDocumentsPage = lazyNamed(() => import('./pages/faculty/Documents.jsx'), 'FacultyDocumentsPage');
const FacultySharedWithMePage = lazyNamed(() => import('./pages/faculty/SharedWithMe.jsx'), 'FacultySharedWithMePage');
const FacultySubmissionsPage = lazyNamed(() => import('./pages/faculty/Submissions.jsx'), 'FacultySubmissionsPage');
const FacultyAccessHistoryPage = lazyNamed(() => import('./pages/faculty/AccessHistory.jsx'), 'FacultyAccessHistoryPage');
const FacultyReportsPage = lazyNamed(() => import('./pages/faculty/Reports.jsx'), 'FacultyReportsPage');
const FacultyFileControlsPage = lazyNamed(() => import('./pages/faculty/FileControls.jsx'), 'FacultyFileControlsPage');
const FacultyNoticesPage = lazyNamed(() => import('./pages/faculty/Notices.jsx'), 'FacultyNoticesPage');
const FacultySupportPage = lazyNamed(() => import('./pages/faculty/Support.jsx'), 'FacultySupportPage');

// Lazy-loaded Admin Pages
const AdminOverviewPage = lazyNamed(() => import('./pages/admin/Overview.jsx'), 'AdminOverviewPage');
const AdminUsersPage = lazyNamed(() => import('./pages/admin/Users.jsx'), 'AdminUsersPage');
const AdminDepartmentsPage = lazyNamed(() => import('./pages/admin/Departments.jsx'), 'AdminDepartmentsPage');
const AdminDocumentsPage = lazyNamed(() => import('./pages/admin/Documents.jsx'), 'AdminDocumentsPage');
const AdminApprovalsPage = lazyNamed(() => import('./pages/admin/Approvals.jsx'), 'AdminApprovalsPage');
const AdminPermissionsPage = lazyNamed(() => import('./pages/admin/Permissions.jsx'), 'AdminPermissionsPage');
const AdminAlertsPage = lazyNamed(() => import('./pages/admin/Alerts.jsx'), 'AdminAlertsPage');
const AdminAuditLogPage = lazyNamed(() => import('./pages/admin/AuditLog.jsx'), 'AdminAuditLogPage');
const AdminReportsPage = lazyNamed(() => import('./pages/admin/Reports.jsx'), 'AdminReportsPage');
const AdminWeeklyReportsPage = lazyNamed(() => import('./pages/admin/WeeklyReports.jsx'), 'AdminWeeklyReportsPage');
const AdminAnnouncementsPage = lazyNamed(() => import('./pages/admin/Announcements.jsx'), 'AdminAnnouncementsPage');
const AdminSettingsPage = lazyNamed(() => import('./pages/admin/Settings.jsx'), 'AdminSettingsPage');
const AdminSupportPage = lazyNamed(() => import('./pages/admin/Support.jsx'), 'AdminSupportPage');

// Lazy-loaded Security Centre Pages
const SecurityOverviewPage = lazyNamed(() => import('./pages/admin/security/SecurityOverview.jsx'), 'SecurityOverviewPage');
const LoginAnomaliesPage = lazyNamed(() => import('./pages/admin/security/LoginAnomalies.jsx'), 'LoginAnomaliesPage');
const InsiderThreatsPage = lazyNamed(() => import('./pages/admin/security/InsiderThreats.jsx'), 'InsiderThreatsPage');
const InvestigationsPage = lazyNamed(() => import('./pages/admin/security/Investigations.jsx'), 'InvestigationsPage');
const DetectionSettingsPage = lazyNamed(() => import('./pages/admin/security/DetectionSettings.jsx'), 'DetectionSettingsPage');

function RouteFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--ws-bg,#F6F1E8)] text-xs text-[var(--ws-text-secondary,#62604F)]">
      Loading Faculty Guard...
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <RouteMetaSync />
          <GsapPageTransition>
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                {/* Public Landing, Legal & Authentication */}
                <Route path="/" element={<LandingPage />} />
                <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
                <Route path="/terms-and-conditions" element={<TermsPage />} />
                <Route
                  path="/login"
                  element={
                    <PublicOnlyRoute>
                      <LoginPage />
                    </PublicOnlyRoute>
                  }
                />
                <Route
                  path="/signup"
                  element={
                    <PublicOnlyRoute>
                      <SignupPage />
                    </PublicOnlyRoute>
                  }
                />
                <Route
                  path="/admin/login"
                  element={
                    <PublicOnlyRoute>
                      <AdminLoginPage />
                    </PublicOnlyRoute>
                  }
                />
                <Route path="/activate" element={<ActivateAccountPage />} />
                <Route path="/verify-email" element={<VerifyEmailPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />

                {/* Faculty Portal */}
                <Route path="/faculty" element={<Navigate to="/faculty/dashboard" replace />} />
                <Route path="/faculty/dashboard" element={<ProtectedRoute allowedRole="faculty"><FacultyOverviewPage /></ProtectedRoute>} />
                <Route path="/faculty/documents" element={<ProtectedRoute allowedRole="faculty"><FacultyDocumentsPage /></ProtectedRoute>} />
                <Route path="/faculty/shared" element={<ProtectedRoute allowedRole="faculty"><FacultySharedWithMePage /></ProtectedRoute>} />
                <Route path="/faculty/submissions" element={<ProtectedRoute allowedRole="faculty"><FacultySubmissionsPage /></ProtectedRoute>} />
                <Route path="/faculty/access-history" element={<ProtectedRoute allowedRole="faculty"><FacultyAccessHistoryPage /></ProtectedRoute>} />
                <Route path="/faculty/reports" element={<ProtectedRoute allowedRole="faculty"><FacultyReportsPage /></ProtectedRoute>} />
                <Route path="/faculty/file-controls" element={<ProtectedRoute allowedRole="faculty"><FacultyFileControlsPage /></ProtectedRoute>} />
                <Route path="/faculty/notices" element={<ProtectedRoute allowedRole="faculty"><FacultyNoticesPage /></ProtectedRoute>} />
                <Route path="/faculty/support" element={<ProtectedRoute allowedRole="faculty"><FacultySupportPage /></ProtectedRoute>} />
                <Route path="/faculty/profile" element={<ProtectedRoute allowedRole="faculty"><ProfilePage role="faculty" /></ProtectedRoute>} />
                <Route path="/faculty/settings" element={<ProtectedRoute allowedRole="faculty"><SettingsPage /></ProtectedRoute>} />

                {/* Administrator Portal */}
                <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
                <Route path="/admin/dashboard" element={<ProtectedRoute allowedRole="admin"><AdminOverviewPage /></ProtectedRoute>} />
                <Route path="/admin/users" element={<ProtectedRoute allowedRole="admin"><AdminUsersPage /></ProtectedRoute>} />
                <Route path="/admin/departments" element={<ProtectedRoute allowedRole="admin"><AdminDepartmentsPage /></ProtectedRoute>} />
                <Route path="/admin/documents" element={<ProtectedRoute allowedRole="admin"><AdminDocumentsPage /></ProtectedRoute>} />
                <Route path="/admin/approvals" element={<ProtectedRoute allowedRole="admin"><AdminApprovalsPage /></ProtectedRoute>} />
                <Route path="/admin/permissions" element={<ProtectedRoute allowedRole="admin"><AdminPermissionsPage /></ProtectedRoute>} />
                <Route path="/admin/alerts" element={<ProtectedRoute allowedRole="admin"><AdminAlertsPage /></ProtectedRoute>} />

                {/* Simplified 3-Item Security Centre + aliases */}
                <Route path="/admin/security" element={<ProtectedRoute allowedRole="admin"><SecurityOverviewPage /></ProtectedRoute>} />
                <Route path="/admin/security/signin-activity" element={<ProtectedRoute allowedRole="admin"><LoginAnomaliesPage /></ProtectedRoute>} />
                <Route path="/admin/security/unusual-signins" element={<Navigate to="/admin/security/signin-activity" replace />} />
                <Route path="/admin/security/login-anomalies" element={<Navigate to="/admin/security/signin-activity" replace />} />
                <Route path="/admin/security/file-activity" element={<ProtectedRoute allowedRole="admin"><InsiderThreatsPage /></ProtectedRoute>} />
                <Route path="/admin/security/unusual-file-activity" element={<Navigate to="/admin/security/file-activity" replace />} />
                <Route path="/admin/security/insider-threats" element={<Navigate to="/admin/security/file-activity" replace />} />
                <Route path="/admin/security/review-activity" element={<ProtectedRoute allowedRole="admin"><InvestigationsPage /></ProtectedRoute>} />
                <Route path="/admin/security/investigations" element={<Navigate to="/admin/security/review-activity" replace />} />
                <Route path="/admin/security/settings" element={<ProtectedRoute allowedRole="full_admin"><DetectionSettingsPage /></ProtectedRoute>} />

                <Route path="/admin/audit-log" element={<ProtectedRoute allowedRole="admin"><AdminAuditLogPage /></ProtectedRoute>} />
                <Route path="/admin/reports" element={<ProtectedRoute allowedRole="admin"><AdminReportsPage /></ProtectedRoute>} />
                <Route path="/admin/weekly-reports" element={<ProtectedRoute allowedRole="admin"><AdminWeeklyReportsPage /></ProtectedRoute>} />
                <Route path="/admin/announcements" element={<ProtectedRoute allowedRole="admin"><AdminAnnouncementsPage /></ProtectedRoute>} />
                <Route path="/admin/support" element={<ProtectedRoute allowedRole="admin"><AdminSupportPage /></ProtectedRoute>} />
                <Route path="/admin/audit" element={<Navigate to="/admin/audit-log" replace />} />
                <Route path="/admin/settings" element={<ProtectedRoute allowedRole="admin"><AdminSettingsPage /></ProtectedRoute>} />
                <Route path="/admin/profile" element={<ProtectedRoute allowedRole="admin"><ProfilePage role="admin" /></ProtectedRoute>} />

                <Route path="/components" element={<ComponentsPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </GsapPageTransition>
          <CookieConsentBanner />
          <Toast />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
