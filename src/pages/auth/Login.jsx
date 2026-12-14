/**
 * LOGIN PAGE — Theme C (Warm Editorial: Olive, Sand & Terracotta)
 * @efferd/auth-2 pattern, Firebase Authentication, Forgot Password modal, and Passkey login.
 */

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, ArrowRight, AlertCircle, Loader2, Fingerprint } from 'lucide-react';
import { FacultyGuardLogo } from '../../components/common/FacultyGuardLogo.jsx';
import { PasswordInput } from '../../components/common/PasswordInput.jsx';
import { DecorIcon } from '../../components/common/DecorIcon.jsx';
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
            throw fbErr;
          }
          console.warn('Firebase signin fallback check:', fbErr.message);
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

        navigate(authenticated.role === 'admin' ? '/admin/dashboard' : '/faculty/dashboard', {
          replace: true,
        });
        return;
      }

      const apiRes = await apiClient.post('/auth/login', { email: targetEmail, password });
      const { user: backendUser, accessToken } = apiRes.data;
      setAuth(backendUser, accessToken);

      navigate(backendUser.role === 'admin' ? '/admin/dashboard' : '/faculty/dashboard', {
        replace: true,
      });
    } catch (err) {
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
          // For auth/user-not-found or network, fall through cleanly to avoid account enumeration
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
    <div className="min-h-screen bg-[#F6F1E8] text-[#353528] flex flex-col justify-between p-4 sm:p-6 selection:bg-[#E9EBDD]">
      <div className="max-w-5xl mx-auto w-full flex items-center justify-between pt-2">
        <Link to="/">
          <FacultyGuardLogo />
        </Link>
        <Link to="/signup" className="text-xs font-medium text-[#68744E] hover:underline">
          Create account
        </Link>
      </div>

      <div className="max-w-md w-full mx-auto my-8">
        <div className="relative border border-[#E5DDD0] rounded-3xl bg-[#FFFCF6] p-7 sm:p-9 shadow-xs">
          <DecorIcon position="top-left" />
          <DecorIcon position="top-right" />
          <DecorIcon position="bottom-left" />
          <DecorIcon position="bottom-right" />

          <div className="space-y-6">
            <div>
              <h1 className="font-editorial text-3xl font-medium tracking-tight text-[#353528]">
                Sign in to Faculty Guard
              </h1>
              <p className="text-xs text-[#716F5C] mt-1.5 leading-relaxed">
                Enter your institutional email and password to open your documents.
              </p>
            </div>

            {errorMessage && (
              <div className="p-3 rounded-xl bg-[#FAEBE6] border border-[#C96A4B]/30 text-[#A84E32] text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span className="leading-snug">{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="login-email" className="block text-xs font-medium text-[#353528]">
                  Email address
                </label>
                <div className="relative">
                  <Mail
                    aria-hidden="true"
                    className="w-4 h-4 text-[#928A79] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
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
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#E5DDD0] bg-[#FFFFFF] text-[#353528] text-sm focus:outline-none focus:border-[#68744E] focus:ring-2 focus:ring-[#68744E]/15 placeholder:text-[#928A79]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="login-password" className="block text-xs font-medium text-[#353528]">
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
                    className="text-xs font-medium text-[#68744E] hover:text-[#56603F] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-6 rounded-xl bg-[#68744E] hover:bg-[#56603F] text-white font-semibold text-xs shadow-2xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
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
                    <div className="w-full border-t border-[#E5DDD0]" />
                  </div>
                  <span className="relative bg-[#FFFCF6] px-3 text-[11px] text-[#928A79]">
                    or
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setShowPasskeyModal(true)}
                  className="w-full py-2.5 px-4 rounded-xl border border-[#E5DDD0] bg-[#F9F6EF] hover:bg-[#E9EBDD] text-[#353528] text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Fingerprint className="w-4 h-4 text-[#68744E]" />
                  <span>Sign in with Passkey / Phone</span>
                </button>
              </div>
            </form>

            <div className="pt-4 border-t border-[#E5DDD0] space-y-2 text-center text-xs text-[#716F5C]">
              <p>
                New to Faculty Guard?{' '}
                <Link to="/signup" className="text-[#68744E] font-semibold hover:underline">
                  Create an account
                </Link>
              </p>
              <p>
                Administrator?{' '}
                <Link to="/admin/login" className="text-[#716F5C] hover:text-[#353528] hover:underline">
                  Open admin console
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto w-full text-center pb-2 text-xs text-[#928A79]">
        Faculty Guard · Protected academic workspace
      </div>

      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#353528]/40 backdrop-blur-xs">
          <div className="relative w-full max-w-sm rounded-2xl bg-[#FFFCF6] border border-[#E5DDD0] p-6 shadow-xl space-y-4">
            <h3 className="font-editorial text-xl font-medium text-[#353528]">
              Reset your password
            </h3>
            <p className="text-xs text-[#716F5C] leading-relaxed">
              Enter your registered email address and we will send a password reset link.
            </p>

            {forgotSuccess ? (
              <div className="space-y-4">
                <div className="p-3.5 rounded-xl bg-[#E9EBDD] border border-[#68744E]/25 text-[#445B3C] text-xs leading-relaxed">
                  If an account exists with this email address, you will receive password reset instructions shortly.
                </div>
                <div className="text-right">
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    className="px-4 py-2 rounded-xl bg-[#68744E] hover:bg-[#56603F] text-white font-semibold text-xs cursor-pointer"
                  >
                    Return to Sign In
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleForgotPassword} className="space-y-3">
                {forgotError && (
                  <div className="p-2.5 rounded-xl bg-[#FAEBE6] border border-[#C96A4B]/30 text-[#A84E32] text-xs">
                    {forgotError}
                  </div>
                )}
                <input
                  type="email"
                  required
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="name@college.edu"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5DDD0] bg-[#FFFFFF] text-xs text-[#353528] focus:outline-none focus:border-[#68744E]"
                />
                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    className="px-3 py-2 text-xs text-[#716F5C] hover:text-[#353528] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="px-4 py-2 rounded-xl bg-[#68744E] hover:bg-[#56603F] text-white font-semibold text-xs cursor-pointer disabled:opacity-50"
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
