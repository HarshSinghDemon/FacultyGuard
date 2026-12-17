/**
 * ADMIN / HOD LOGIN PAGE — Prompt 6 Executive Split Experience
 * Supports both full Institution Administrators (`admin`) and Heads of Department (`head_of_dept`).
 * Verifies credentials via Firebase ID Token / verified server login cleanly.
 */

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield, Mail, ShieldAlert, Loader2, KeyRound, Fingerprint, Building2, Lock } from 'lucide-react';
import { FacultyGuardLogo } from '../../components/common/FacultyGuardLogo.jsx';
import { ThemeToggle } from '../../components/common/ThemeToggle.jsx';
import { PasswordInput } from '../../components/common/PasswordInput.jsx';
import { PasskeyModal } from '../../components/common/PasskeyModal.jsx';
import { useAuthStore } from '../../shared/store/authStore.js';
import { apiClient } from '../../shared/api/client.js';
import { auth, signInWithEmailAndPassword, reload } from '../../shared/firebase/config.js';

export function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showPasskeyModal, setShowPasskeyModal] = useState(false);

  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  const finishAdminAuth = (user, accessToken) => {
    const allowed = user?.role === 'admin' || user?.role === 'head_of_dept';
    if (!allowed) {
      setErrorMessage('This account does not have administrator or department HOD privileges.');
      return;
    }
    setAuth(user, accessToken);
    navigate('/admin/dashboard', { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    const targetEmail = email.trim().toLowerCase();
    if (!targetEmail) {
      setErrorMessage('Please enter your administrator email.');
      return;
    }

    if (!password) {
      setErrorMessage('Please enter your password.');
      return;
    }

    setLoading(true);

    try {
      if (auth) {
        try {
          const cred = await signInWithEmailAndPassword(auth, targetEmail, password);
          try {
            await reload(cred.user);
          } catch {
            await cred.user.reload();
          }
          if (!cred.user.emailVerified) {
            navigate(`/verify-email?email=${encodeURIComponent(targetEmail)}`, { replace: true });
            return;
          }
          const idToken = await cred.user.getIdToken(true);
          const sessionRes = await apiClient.post('/auth/login', { idToken });
          finishAdminAuth(sessionRes.data.user, sessionRes.data.accessToken);
          return;
        } catch (fbErr) {
          if (
            fbErr.code === 'auth/wrong-password' ||
            fbErr.code === 'auth/invalid-credential' ||
            fbErr.code === 'auth/user-not-found' ||
            fbErr.code === 'auth/too-many-requests'
          ) {
            apiClient
              .post('/auth/failed-login-event', {
                email: targetEmail,
                reason: fbErr.code,
                portal: 'admin',
              })
              .catch(() => {});
            throw fbErr;
          }
        }
      }

      const response = await apiClient.post('/auth/login', {
        email: targetEmail,
        password,
      });
      finishAdminAuth(response.data.user, response.data.accessToken);
    } catch (err) {
      setErrorMessage(
        err.response?.data?.message || 'Unable to verify administrator credentials.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen admin-workspace bg-[var(--ws-bg)] text-[var(--ws-text)] flex flex-col justify-between p-4 sm:p-6 transition-colors duration-200">
      <div className="max-w-5xl mx-auto w-full flex items-center justify-between pt-2">
        <Link to="/">
          <FacultyGuardLogo subtitle="Administration" />
        </Link>
        <div className="flex items-center gap-3">
          <ThemeToggle variant="icon" />
          <Link to="/login" className="text-xs font-medium text-[var(--ws-accent)] hover:underline">
            Faculty sign in
          </Link>
        </div>
      </div>

      <div className="max-w-5xl w-full mx-auto my-8 grid grid-cols-1 lg:grid-cols-12 rounded-3xl border border-[var(--ws-border)] bg-[var(--ws-surface)] overflow-hidden shadow-xs">
        {/* EXECUTIVE DARK-OLIVE LEFT BRAND PANEL */}
        <div className="lg:col-span-5 bg-[#252D22] text-[#F6F1E8] p-7 sm:p-9 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#E8D2B5]/30 bg-white/5 text-[#E8D2B5] text-[11px] font-medium">
              <Shield className="w-3.5 h-3.5" />
              <span>Security Command Centre</span>
            </div>
            <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-[#FFFDF7] leading-snug">
              Institutional oversight &amp; departmental governance.
            </h2>
            <p className="text-xs text-[#C7CCB8] leading-relaxed">
              Manage authorized faculty, department boundaries, review queues, permissions, and audit trails from one command workspace.
            </p>
          </div>

          <div className="space-y-3 pt-6 mt-6 border-t border-[#384333] text-xs text-[#C7CCB8]">
            <div className="flex items-start gap-2.5">
              <Building2 className="w-4 h-4 text-[#E8D2B5] mt-0.5 flex-shrink-0" />
              <span>Role-scoped access separates institution-wide Administrators from Department HODs.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-[#E8D2B5] mt-0.5 flex-shrink-0" />
              <span>Cryptographically verified tokens enforce backend &amp; database isolation.</span>
            </div>
          </div>
        </div>

        {/* RIGHT ADMIN SIGN-IN CARD */}
        <div className="lg:col-span-7 p-7 sm:p-10 space-y-6">
          <div>
            <h1 className="font-editorial text-3xl font-medium tracking-tight text-[var(--ws-text)]">
              Administrator Sign In
            </h1>
            <p className="text-xs text-[var(--ws-text-secondary)] mt-1.5 leading-relaxed">
              Sign in with your verified Administrator or Department HOD credentials.
            </p>
          </div>

          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-[var(--status-alert-bg)] border border-[var(--status-alert-border)] text-xs font-medium text-[var(--status-alert-text)] flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="admin-email" className="block text-xs font-medium text-[var(--ws-text)]">
                Administrator email
              </label>
              <div className="relative">
                <Mail
                  aria-hidden="true"
                  className="w-4 h-4 text-[var(--ws-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <input
                  id="admin-email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={loading}
                  autoComplete="email"
                  placeholder="priya.banerjee@college.edu"
                  className="w-full bg-[var(--ws-surface)] border border-[var(--ws-border)] text-[var(--ws-text)] rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ws-accent)]/20 focus:border-[var(--ws-accent)] placeholder:text-[var(--ws-text-muted)]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-password" className="block text-xs font-medium text-[var(--ws-text)]">
                Password
              </label>

              <PasswordInput
                id="admin-password"
                name="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
                disabled={loading}
                autoComplete="current-password"
                hasError={Boolean(errorMessage)}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-6 rounded-xl bg-[#252D22] hover:bg-[#1B2219] text-[#F6F1E8] text-xs font-semibold transition-colors shadow-2xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <KeyRound className="w-4 h-4" />
                  <span>Sign In to Admin Console</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowPasskeyModal(true)}
              className="w-full py-2.5 px-4 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface-alt)] hover:bg-[var(--ws-surface-subtle)] text-[var(--ws-text)] text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Fingerprint className="w-4 h-4 text-[var(--ws-accent)]" />
              <span>Sign in with passkey</span>
            </button>
          </form>

          <div className="pt-4 border-t border-[var(--ws-border)] text-center text-xs text-[var(--ws-text-secondary)]">
            Looking for teacher access?{' '}
            <Link to="/login" className="text-[var(--ws-accent)] font-semibold hover:underline">
              Faculty Sign In
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto w-full text-center pb-2 text-xs text-[var(--ws-text-muted)]">
        Faculty Guard · Institutional Administration
      </div>

      <PasskeyModal
        isOpen={showPasskeyModal}
        onClose={() => setShowPasskeyModal(false)}
        mode="login"
        userEmail={email}
      />
    </div>
  );
}

export default AdminLoginPage;
