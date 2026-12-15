/**
 * LAYER 1 — PRESENTATION APP ROUTER & GSAP ORCHESTRATION
 * Purpose: Top-level routing with GSAP timeline page transition sequences.
 * Orchestration:
 * - GSAP: Master of page-to-page navigation transitions (smooth 200ms slide-and-fade).
 * - AuthProvider & Toast: Global state & feedback.
 */

import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { Toast } from './components/common/Toast.jsx';
import { GsapPageTransition } from './components/common/GsapPageTransition.jsx';
// Preloader removed for clean enterprise SaaS load
import { ProtectedRoute, PublicOnlyRoute } from './components/ProtectedRoute.jsx';

// Public & Auth Pages
import { LandingPage } from './pages/LandingPage.jsx';
import { LoginPage } from './pages/auth/Login.jsx';
import { SignupPage } from './pages/auth/Signup.jsx';
import { AdminLoginPage } from './pages/auth/AdminLogin.jsx';
import { ActivateAccountPage } from './pages/ActivateAccountPage.jsx';
import { VerifyEmailPage } from './pages/VerifyEmailPage.jsx';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage.jsx';
import { ComponentsPage } from './pages/ComponentsPage.jsx';
import { ProfilePage } from './pages/ProfilePage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';
import { PrivacyPolicyPage } from './pages/legal/PrivacyPolicyPage.jsx';
import { TermsPage } from './pages/legal/TermsPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';
import { CookieConsentBanner } from './components/common/CookieConsentBanner.jsx';
import { RouteMetaSync } from './components/common/RouteMetaSync.jsx';

// Faculty Dashboard Pages
import { FacultyOverviewPage } from './pages/faculty/Overview.jsx';
import { FacultyDocumentsPage } from './pages/faculty/Documents.jsx';
import { FacultySharedWithMePage } from './pages/faculty/SharedWithMe.jsx';
import { FacultySubmissionsPage } from './pages/faculty/Submissions.jsx';
import { FacultyAccessHistoryPage } from './pages/faculty/AccessHistory.jsx';
import { FacultyReportsPage } from './pages/faculty/Reports.jsx';
import { FacultyFileControlsPage } from './pages/faculty/FileControls.jsx';
import { FacultyNoticesPage } from './pages/faculty/Notices.jsx';
import { FacultySupportPage } from './pages/faculty/Support.jsx';

// Admin Dashboard Pages
import { AdminOverviewPage } from './pages/admin/Overview.jsx';
import { AdminUsersPage } from './pages/admin/Users.jsx';
import { AdminDepartmentsPage } from './pages/admin/Departments.jsx';
import { AdminDocumentsPage } from './pages/admin/Documents.jsx';
import { AdminApprovalsPage } from './pages/admin/Approvals.jsx';
import { AdminPermissionsPage } from './pages/admin/Permissions.jsx';
import { AdminAlertsPage } from './pages/admin/Alerts.jsx';
import { AdminAuditLogPage } from './pages/admin/AuditLog.jsx';
import { AdminReportsPage } from './pages/admin/Reports.jsx';
import { AdminWeeklyReportsPage } from './pages/admin/WeeklyReports.jsx';
import { AdminAnnouncementsPage } from './pages/admin/Announcements.jsx';
import { AdminSettingsPage } from './pages/admin/Settings.jsx';
import { AdminSupportPage } from './pages/admin/Support.jsx';

export default function App() {
  return (
    <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <RouteMetaSync />
            <GsapPageTransition>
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

              {/* Faculty Portal (Protected) */}
              <Route
                path="/faculty"
                element={<Navigate to="/faculty/dashboard" replace />}
              />
              <Route
                path="/faculty/dashboard"
                element={
                  <ProtectedRoute allowedRole="faculty">
                    <FacultyOverviewPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/faculty/documents"
                element={
                  <ProtectedRoute allowedRole="faculty">
                    <FacultyDocumentsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/faculty/shared"
                element={
                  <ProtectedRoute allowedRole="faculty">
                    <FacultySharedWithMePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/faculty/submissions"
                element={
                  <ProtectedRoute allowedRole="faculty">
                    <FacultySubmissionsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/faculty/access-history"
                element={
                  <ProtectedRoute allowedRole="faculty">
                    <FacultyAccessHistoryPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/faculty/reports"
                element={
                  <ProtectedRoute allowedRole="faculty">
                    <FacultyReportsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/faculty/file-controls"
                element={
                  <ProtectedRoute allowedRole="faculty">
                    <FacultyFileControlsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/faculty/notices"
                element={
                  <ProtectedRoute allowedRole="faculty">
                    <FacultyNoticesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/faculty/support"
                element={
                  <ProtectedRoute allowedRole="faculty">
                    <FacultySupportPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/faculty/profile"
                element={
                  <ProtectedRoute allowedRole="faculty">
                    <ProfilePage role="faculty" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/faculty/settings"
                element={
                  <ProtectedRoute allowedRole="faculty">
                    <SettingsPage />
                  </ProtectedRoute>
                }
              />

              {/* Administrator Portal (Protected) */}
              <Route
                path="/admin"
                element={<Navigate to="/admin/dashboard" replace />}
              />
              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute allowedRole="admin">
                    <AdminOverviewPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <ProtectedRoute allowedRole="admin">
                    <AdminUsersPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/departments"
                element={
                  <ProtectedRoute allowedRole="admin">
                    <AdminDepartmentsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/documents"
                element={
                  <ProtectedRoute allowedRole="admin">
                    <AdminDocumentsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/approvals"
                element={
                  <ProtectedRoute allowedRole="admin">
                    <AdminApprovalsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/permissions"
                element={
                  <ProtectedRoute allowedRole="admin">
                    <AdminPermissionsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/alerts"
                element={
                  <ProtectedRoute allowedRole="admin">
                    <AdminAlertsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/audit-log"
                element={
                  <ProtectedRoute allowedRole="admin">
                    <AdminAuditLogPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/reports"
                element={
                  <ProtectedRoute allowedRole="admin">
                    <AdminReportsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/weekly-reports"
                element={
                  <ProtectedRoute allowedRole="admin">
                    <AdminWeeklyReportsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/announcements"
                element={
                  <ProtectedRoute allowedRole="admin">
                    <AdminAnnouncementsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/support"
                element={
                  <ProtectedRoute allowedRole="admin">
                    <AdminSupportPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/audit"
                element={<Navigate to="/admin/audit-log" replace />}
              />
              <Route
                path="/admin/settings"
                element={
                  <ProtectedRoute allowedRole="admin">
                    <AdminSettingsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/profile"
                element={
                  <ProtectedRoute allowedRole="admin">
                    <ProfilePage role="admin" />
                  </ProtectedRoute>
                }
              />

              {/* Design System & Components Showcase */}
              <Route path="/components" element={<ComponentsPage />} />

              {/* Custom 404 */}
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </GsapPageTransition>
          <CookieConsentBanner />
          <Toast />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
