/**
 * LAYER 1 — PRESENTATION ROLE-BASED ACCESS CONTROL (RBAC) ROUTE WRAPPER
 * Purpose: Enforces authentication and specific role authorization (faculty vs. admin).
 * Redirect Behavior:
 * - Unauthenticated -> Appropriate login screen (/login for faculty, /admin/login for admin).
 * - Wrong Role -> Re-routes to user's assigned dashboard (/faculty/dashboard or /admin/dashboard).
 */

import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../shared/store/authStore.js';

export function ProtectedRoute({ children, requiredRole, allowedRole }) {
  const { isAuthenticated, user } = useAuthStore();
  const location = useLocation();
  const role = requiredRole || allowedRole;

  // If not authenticated, redirect to appropriate login
  if (!isAuthenticated || !user) {
    const loginTarget = role === 'admin' ? '/admin/login' : '/login';
    return <Navigate to={loginTarget} state={{ from: location }} replace />;
  }

  // Security Gate: Check server-side email verification status
  // Unverified accounts are strictly held at the branded verification portal
  if (user.emailVerified === false || user.status === 'pending_verification') {
    return <Navigate to={`/verify-email?email=${encodeURIComponent(user.email)}`} replace />;
  }

  // If role does not match, redirect to their authorized dashboard
  if (role && user.role !== role) {
    const fallbackTarget = user.role === 'admin' ? '/admin/dashboard' : '/faculty/dashboard';
    return <Navigate to={fallbackTarget} replace />;
  }

  return children;
}

export default ProtectedRoute;
