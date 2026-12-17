/**
 * LAYER 1 — ROLE-BASED ROUTE GUARDS & SESSION NAVIGATION CONTROL
 * - ProtectedRoute: Blocks unauthenticated or unverified access; enforces role boundaries.
 * - PublicOnlyRoute: Redirects already-authenticated users to their dashboard with `replace`
 *   so pressing browser Back cannot expose stale login or signup screens.
 */

import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../shared/store/authStore.js';

export function ProtectedRoute({ children, requiredRole, allowedRole }) {
  const { isAuthenticated, user } = useAuthStore();
  const location = useLocation();
  const role = requiredRole || allowedRole;

  if (!isAuthenticated || !user) {
    const loginTarget = role === 'admin' ? '/admin/login' : '/login';
    return <Navigate to={loginTarget} state={{ from: location }} replace />;
  }

  if (user.emailVerified === false || user.status === 'pending_verification') {
    return <Navigate to={`/verify-email?email=${encodeURIComponent(user.email)}`} replace />;
  }

  const isAdminFamily = (r) => r === 'admin' || r === 'head_of_dept';

  if (role) {
    const authorized =
      role === 'full_admin'
        ? user.role === 'admin'
        : role === 'admin'
          ? isAdminFamily(user.role)
          : user.role === role;
    if (!authorized) {
      const fallbackTarget = isAdminFamily(user.role) ? '/admin/dashboard' : '/faculty/dashboard';
      return <Navigate to={fallbackTarget} replace />;
    }
  }

  return children;
}

export function PublicOnlyRoute({ children }) {
  const { isAuthenticated, user } = useAuthStore();

  if (
    isAuthenticated &&
    user &&
    user.emailVerified !== false &&
    user.status !== 'pending_verification'
  ) {
    const isAdminFamily = user.role === 'admin' || user.role === 'head_of_dept';
    const target = isAdminFamily ? '/admin/dashboard' : '/faculty/dashboard';
    return <Navigate to={target} replace />;
  }

  return children;
}

export default ProtectedRoute;
