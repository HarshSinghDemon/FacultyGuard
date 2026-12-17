/**
 * FACULTY LOGIN PAGE — Prompt 6 Split Academic Experience
 * Splits an institutional visual/trust panel with a clean warm-ivory sign-in card.
 * Preserves Firebase Authentication, Email Verification redirect, Forgot Password, and Passkeys.
 */

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Mail,
  ArrowRight,
  AlertCircle,
  Loader2,
  Fingerprint,
  Lock,
  ShieldCheck,
  FolderLock,
} from 'lucide-react';
import { FacultyGuardLogo } from '../../components/common/FacultyGuardLogo.jsx';
import { ThemeToggle } from '../../components/common/ThemeToggle.jsx';
import { PasswordInput } from '../../components/common/PasswordInput.jsx';
import { PasskeyModal } from '../../components/common/PasskeyModal.jsx';
import { useAuthStore } from '../../shared/store/authStore.js';
import { apiClient } from '../../shared/api/client.js';
import {
  auth,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  getPasswordResetActionCodeSettings,
  reload,
} from '../../shared/firebase/config.js';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [showPasskeyModal, setShowPasskeyModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotSuccess, setForgotSuccess] = useState(false);
  const [forgotError, setForgotError] = useState('');

  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  const routeAfterAuth = (authenticatedUser) => {
    const isAdminSide = authenticatedUser.role === 'admin' || authenticatedUser.role === 'head_of_dept';
    navigate(isAdminSide ? '/admin/dashboard' : '/faculty/dashboard', { replace: true });
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    const targetEmail = (email || '').trim().toLowerCase();
    if (!targetEmail || !targetEmail.includes('@')) {
      setErrorMessage('Please enter a valid institutional email address.');
      return;
    }

    if (!password) {
      setErrorMessage('Please enter your password.');
      return;
    }

    setLoading(true);

    try {
      let firebaseUser = null;
      if (auth) {
        try {
          const cred = await signInWithEmailAndPassword(auth, targetEmail, password);
          firebaseUser = cred.user;
          try {
            await reload(firebaseUser);
          } catch {
            await firebaseUser.reload();
          }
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
                portal: 'faculty',
              })
              .catch(() => {});
            throw fbErr;
          }
        }
      }

      if (firebaseUser) {
        if (!firebaseUser.emailVerified) {
          navigate(`/verify-email?email=${encodeURIComponent(targetEmail)}`, { replace: true });
          return;
        }

        const idToken = await firebaseUser.getIdToken(true);
        const sessionRes = await apiClient.post('/auth/firebase-session', { idToken });
        const authenticated = sessionRes.data.user;
        const token = sessionRes.data.accessToken;
        setAuth(authenticated, token);
        routeAfterAuth(authenticated);
        return;
      }

      const apiRes = await apiClient.post('/auth/login', { email: targetEmail, password });
      const { user: backendUser, accessToken } = apiRes.data;
      setAuth(backendUser, accessToken);
      routeAfterAuth(backendUser);
    } catch (err) {
      if (err.response?.data?.emailVerified === false) {
        navigate(`/verify-email?email=${encodeURIComponent(targetEmail)}`, { replace: true });
        return;
      }
      let friendly = 'Invalid email or password. Please check your details and try again.';
      if (
        err.code === 'auth/user-not-found' ||
        err.code === 'auth/wrong-password' ||
        err.code === 'auth/invalid-credential'
      ) {
        friendly = 'Invalid email or password. Please check your details and try again.';
      } else if (err.code === 'auth/too-many-requests') {
        friendly = 'Too many failed attempts. Please wait a few minutes or reset your password.';
      } else if (err.response?.data?.message) {
        friendly = err.response.data.message;
      }
      setErrorMessage(friendly);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setForgotError('');
    setForgotSuccess(false);

    const target = (forgotEmail || '').trim().toLowerCase();
    if (!target || !target.includes('@')) {
      setForgotError('Please enter a valid email address.');
      return;
    }

    setForgotLoading(true);
    try {
      if (auth) {
        try {
          await sendPasswordResetEmail(auth, target, getPasswordResetActionCodeSettings(target));
        } catch (fbErr) {
          if (fbErr.code === 'auth/invalid-email') {
            setForgotError('Please enter a valid email address.');
            setForgotLoading(false);
            return;
          }
          if (fbErr.code === 'auth/too-many-requests') {
            setForgotError('Too many reset requests. Please try again later.');
            setForgotLoading(false);
            return;
          }
        }
      }

      await apiClient.post('/auth/forgot-password', { email: target }).catch(() => {});
      setForgotSuccess(true);
    } catch (err) {
      setForgotError(err.response?.data?.message || 'Unable to send reset instructions right now.');
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--ws-bg)] text-[var(--ws-text)] flex flex-col justify-between p-4 sm:p-6 transition-colors duration-200">
      <div className="max-w-5xl mx-auto w-full flex items-center justify-between pt-2">
        <Link to="/">
          <FacultyGuardLogo />
        </Link>
        <div className="flex items-center gap-3">
          <ThemeToggle variant="icon" />
          <Link to="/signup" className="text-xs font-medium text-[var(--ws-accent)] hover:underline">
            Create account
          </Link>
        </div>
      </div>

      <div className="max-w-5xl w-full mx-auto my-8 grid grid-cols-1 lg:grid-cols-12 rounded-3xl border border-[var(--ws-border)] bg-[var(--ws-surface)] overflow-hidden shadow-xs">
        {/* LEFT ACADEMIC BRAND PANEL */}
        <div className="lg:col-span-5 bg-[var(--ws-surface-subtle)] p-7 sm:p-9 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[var(--ws-border)]">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--ws-surface)] border border-[var(--ws-border)] text-[11px] font-medium text-[var(--ws-text)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C96A4B]" />
              Faculty Workspace
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-[var(--ws-text)] leading-snug">
              Protected storage built for academic teams.
            </h2>
            <p className="text-xs text-[var(--ws-text-secondary)] leading-relaxed">
              Sign in with your verified institutional account to access course files, exam papers, and departmental shares.
            </p>
          </div>

          <div className="space-y-3 pt-6 mt-6 border-t border-[var(--ws-border)] text-xs">
            <div className="flex items-start gap-2.5">
              <FolderLock className="w-4 h-4 text-[var(--ws-accent)] mt-0.5 flex-shrink-0" />
              <span className="text-[var(--ws-text-secondary)]">Department-scoped privacy and expiring file access links.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-[var(--ws-accent)] mt-0.5 flex-shrink-0" />
              <span className="text-[var(--ws-text-secondary)]">Verified email identity before opening shared materials.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[var(--ws-accent)] mt-0.5 flex-shrink-0" />
              <span className="text-[var(--ws-text-secondary)]">Clear activity logs you can inspect anytime.</span>
            </div>
          </div>
        </div>

        {/* RIGHT SIGN-IN FORM */}
        <div className="lg:col-span-7 p-7 sm:p-10 space-y-6">
          <div>
            <h1 className="font-editorial text-3xl font-medium tracking-tight text-[var(--ws-text)]">
              Sign in to Faculty Guard
            </h1>
            <p className="text-xs text-[var(--ws-text-secondary)] mt-1.5 leading-relaxed">
              Enter your institutional email and password to open your documents.
            </p>
          </div>

          {errorMessage && (
            <div className="p-3 rounded-xl bg-[var(--status-alert-bg)] border border-[var(--status-alert-border)] text-[var(--status-alert-text)] text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span className="leading-snug">{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="login-email" className="block text-xs font-medium text-[var(--ws-text)]">
                Email address
              </label>
              <div className="relative">
                <Mail
                  aria-hidden="true"
                  className="w-4 h-4 text-[var(--ws-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@college.edu"
                  autoComplete="email"
                  disabled={loading}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] text-[var(--ws-text)] text-sm focus:outline-none focus:border-[var(--ws-accent)] focus:ring-2 focus:ring-[var(--ws-accent)]/15 placeholder:text-[var(--ws-text-muted)]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="login-password" className="block text-xs font-medium text-[var(--ws-text)]">
                Password
              </label>

              <PasswordInput
                id="login-password"
                name="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
                disabled={loading}
                autoComplete="current-password"
                hasError={Boolean(errorMessage)}
              />

              <div className="flex justify-end pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setForgotEmail(email);
                    setForgotSuccess(false);
                    setForgotError('');
                    setShowForgotModal(true);
                  }}
                  className="text-xs font-medium text-[var(--ws-accent)] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-6 rounded-xl bg-[var(--ws-accent)] hover:bg-[var(--ws-accent-hover)] text-[var(--ws-accent-fg)] font-semibold text-xs shadow-2xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="pt-1">
              <div className="relative flex items-center justify-center py-2">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-[var(--ws-border)]" />
                </div>
                <span className="relative bg-[var(--ws-surface)] px-3 text-[11px] text-[var(--ws-text-muted)]">
                  or
                </span>
              </div>

              <button
                type="button"
                onClick={() => setShowPasskeyModal(true)}
                className="w-full py-2.5 px-4 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface-alt)] hover:bg-[var(--ws-surface-subtle)] text-[var(--ws-text)] text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Fingerprint className="w-4 h-4 text-[var(--ws-accent)]" />
                <span>Sign in with passkey</span>
              </button>
            </div>
          </form>

          <div className="pt-4 border-t border-[var(--ws-border)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ws-text-secondary)]">
            <span>
              New here?{' '}
              <Link to="/signup" className="text-[var(--ws-accent)] font-semibold hover:underline">
                Create an account
              </Link>
            </span>
            <Link to="/admin/login" className="text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] hover:underline">
              Administrator / HOD Console →
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto w-full text-center pb-2 text-xs text-[var(--ws-text-muted)]">
        Faculty Guard · Protected academic workspace
      </div>

      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141812]/50 backdrop-blur-xs">
          <div className="relative w-full max-w-sm rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] p-6 shadow-xl space-y-4">
            <h3 className="font-editorial text-xl font-medium text-[var(--ws-text)]">
              Reset your password
            </h3>
            <p className="text-xs text-[var(--ws-text-secondary)] leading-relaxed">
              Enter your registered email address and we will send a password reset link.
            </p>

            {forgotSuccess ? (
              <div className="space-y-4">
                <div className="p-3.5 rounded-xl bg-[var(--status-safe-bg)] border border-[var(--status-safe-border)] text-[var(--status-safe-text)] text-xs leading-relaxed">
                  If an account exists with this email address, you will receive password reset instructions shortly.
                </div>
                <div className="text-right">
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    className="px-4 py-2 rounded-xl bg-[var(--ws-accent)] text-[var(--ws-accent-fg)] font-semibold text-xs cursor-pointer"
                  >
                    Return to Sign In
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleForgotPassword} className="space-y-3">
                {forgotError && (
                  <div className="p-2.5 rounded-xl bg-[var(--status-alert-bg)] border border-[var(--status-alert-border)] text-[var(--status-alert-text)] text-xs">
                    {forgotError}
                  </div>
                )}
                <input
                  type="email"
                  required
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="name@college.edu"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] text-xs text-[var(--ws-text)] focus:outline-none focus:border-[var(--ws-accent)]"
                />
                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    className="px-3 py-2 text-xs text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="px-4 py-2 rounded-xl bg-[var(--ws-accent)] text-[var(--ws-accent-fg)] font-semibold text-xs cursor-pointer disabled:opacity-50"
                  >
                    {forgotLoading ? 'Sending...' : 'Send Reset Link'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      <PasskeyModal
        isOpen={showPasskeyModal}
        onClose={() => setShowPasskeyModal(false)}
        mode="login"
        userEmail={email}
      />
    </div>
  );
}

export default LoginPage;
