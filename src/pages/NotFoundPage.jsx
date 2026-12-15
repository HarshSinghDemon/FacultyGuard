/**
 * CUSTOM 404 PAGE (PHASE 18)
 * Matches Faculty Guard Warm Editorial design and adapts navigation action to user role.
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, ArrowLeft, Home } from 'lucide-react';
import { FacultyGuardLogo } from '../components/common/FacultyGuardLogo.jsx';
import { ThemeToggle } from '../components/common/ThemeToggle.jsx';
import { useAuthStore } from '../shared/store/authStore.js';

export function NotFoundPage() {
  const { isAuthenticated, user } = useAuthStore();
  const isAdminFamily = user?.role === 'admin' || user?.role === 'head_of_dept';
  const dashboardPath = isAdminFamily ? '/admin/dashboard' : '/faculty/dashboard';

  return (
    <div className="min-h-screen bg-[var(--ws-bg)] text-[var(--ws-text)] flex flex-col justify-between p-6">
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <Link to="/">
          <FacultyGuardLogo />
        </Link>
        <ThemeToggle variant="icon" />
      </header>

      <main className="max-w-lg w-full mx-auto my-auto bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-3xl p-8 sm:p-10 text-center space-y-5 shadow-xs">
        <div className="w-12 h-12 rounded-2xl bg-[var(--ws-accent-subtle)] text-[var(--ws-accent)] flex items-center justify-center mx-auto">
          <Compass className="w-6 h-6" />
        </div>
        <div className="text-xs font-mono uppercase tracking-widest text-[var(--ws-text-muted)]">
          404 · Page Not Found
        </div>
        <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[var(--ws-text)]">
          We couldn&apos;t locate that route.
        </h1>
        <p className="text-sm text-[var(--ws-text-secondary)] leading-relaxed">
          The page you requested may have moved, or your account does not have access to this workspace path.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {isAuthenticated && user ? (
            <Link
              to={dashboardPath}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--ws-accent)] hover:bg-[var(--ws-accent-hover)] text-[var(--ws-accent-fg)] text-xs font-semibold transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to {isAdminFamily ? 'Admin Console' : 'My Workspace'}</span>
            </Link>
          ) : (
            <>
              <Link
                to="/"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--ws-accent)] hover:bg-[var(--ws-accent-hover)] text-[var(--ws-accent-fg)] text-xs font-semibold transition-colors"
              >
                <Home className="w-3.5 h-3.5" />
                <span>Go to Homepage</span>
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface-alt)] text-xs font-medium text-[var(--ws-text)]"
              >
                <span>Sign In</span>
              </Link>
            </>
          )}
        </div>
      </main>

      <footer className="max-w-5xl w-full mx-auto text-center text-xs text-[var(--ws-text-muted)]">
        Faculty Guard · Institutional Academic Security
      </footer>
    </div>
  );
}

export default NotFoundPage;
