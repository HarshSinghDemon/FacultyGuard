/**
 * EMAIL VERIFICATION PAGE — Theme C (Warm Editorial)
 */

import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { CheckCircle2, AlertCircle, Mail, ArrowRight, Loader2 } from 'lucide-react';
import { FacultyGuardLogo } from '../components/common/FacultyGuardLogo.jsx';
import { ThemeToggle } from '../components/common/ThemeToggle.jsx';
import { DecorIcon } from '../components/common/DecorIcon.jsx';
import {
  auth,
  applyActionCode,
  sendEmailVerification,
  getVerificationActionCodeSettings,
  reload,
} from '../shared/firebase/config.js';
import { apiClient } from '../shared/api/client.js';
import { useAuthStore } from '../shared/store/authStore.js';

function maskEmail(emailStr) {
  if (!emailStr || !emailStr.includes('@')) return emailStr || '';
  const [local, domain] = emailStr.split('@');
  if (local.length <= 2) return `${local[0]}*@${domain}`;
  return `${local[0]}${'•'.repeat(Math.min(local.length - 2, 6))}${local[local.length - 1]}@${domain}`;
}

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();

  const oobCode = searchParams.get('oobCode') || '';
  const emailParam = searchParams.get('email') || '';

  const [status, setStatus] = useState(oobCode ? 'verifying' : 'pending');
  const [errorMessage, setErrorMessage] = useState('');
  const [toastMessage, setToastMessage] = useState('');
  const [verifiedUser, setVerifiedUser] = useState(null);
  const [cooldown, setCooldown] = useState(0);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => setCooldown((prev) => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  useEffect(() => {
    if (!oobCode) return;
    let isMounted = true;

    async function executeVerification() {
      setStatus('verifying');
      setErrorMessage('');
      try {
        if (auth) {
          try {
            await applyActionCode(auth, oobCode);
          } catch {}
        }

        const res = await apiClient.post('/auth/verify-action-code', {
          oobCode,
          email: emailParam,
        });

        if (!isMounted) return;
        setStatus(res.data?.alreadyVerified ? 'already_verified' : 'success');

        if (res.data?.user) {
          setVerifiedUser(res.data.user);
          if (res.data.accessToken) {
            setAuth(res.data.user, res.data.accessToken);
          }
        }
      } catch (err) {
        if (!isMounted) return;
        setStatus('error');
        setErrorMessage(
          err.response?.data?.message ||
            'This verification link has expired or has already been used.'
        );
      }
    }

    executeVerification();
    return () => {
      isMounted = false;
    };
  }, [oobCode, emailParam, setAuth]);

  const handleCheckStatus = async () => {
    setResending(true);
    setErrorMessage('');
    setToastMessage('');

    try {
      const currentUser = auth?.currentUser;
      if (currentUser) {
        try {
          await reload(currentUser);
        } catch {
          await currentUser.reload();
        }
        if (currentUser.emailVerified) {
          const idToken = await currentUser.getIdToken(true);
          const sessionRes = await apiClient.post('/auth/firebase-session', { idToken });
          const user = sessionRes.data.user;
          setAuth(user, sessionRes.data.accessToken);
          setVerifiedUser(user);
          setStatus('success');
          return;
        }
      }

      const targetEmail = (emailParam || '').trim().toLowerCase();
      let token = null;
      if (currentUser) {
        try {
          token = await currentUser.getIdToken(true);
        } catch {}
      }

      if (targetEmail || token) {
        const checkRes = await apiClient.post('/auth/check-verification', {
          email: targetEmail,
          idToken: token,
        });
        if (checkRes.data?.emailVerified) {
          setStatus('success');
          if (checkRes.data?.user) {
            setVerifiedUser(checkRes.data.user);
          }
          if (checkRes.data?.user && checkRes.data?.accessToken) {
            setAuth(checkRes.data.user, checkRes.data.accessToken);
          }
          return;
        }
      }

      setErrorMessage('Your email has not been verified yet. Please click the link sent to your inbox.');
    } catch {
      setErrorMessage('Could not confirm verification yet. Please check your inbox.');
    } finally {
      setResending(false);
    }
  };

  const handleResendLink = async () => {
    const targetEmail = (emailParam || '').trim().toLowerCase();
    if (!targetEmail || cooldown > 0 || resending) return;

    setResending(true);
    setErrorMessage('');
    setToastMessage('');

    try {
      if (auth?.currentUser) {
        await sendEmailVerification(auth.currentUser, getVerificationActionCodeSettings(targetEmail));
      } else {
        await apiClient.post('/auth/send-verification-link', { email: targetEmail });
      }
      setToastMessage(`Verification email sent to ${maskEmail(targetEmail)}`);
      setCooldown(60);
    } catch (err) {
      setErrorMessage(
        err.response?.data?.message || 'Unable to resend verification email right now.'
      );
    } finally {
      setResending(false);
    }
  };

  const handleProceed = () => {
    if (!verifiedUser) {
      navigate('/login', { replace: true });
      return;
    }
    const isAdminSide = verifiedUser.role === 'admin' || verifiedUser.role === 'head_of_dept';
    navigate(isAdminSide ? '/admin/dashboard' : '/faculty/dashboard', {
      replace: true,
    });
  };

  return (
    <div className="min-h-screen bg-[var(--ws-bg)] text-[var(--ws-text)] flex flex-col justify-between p-4 sm:p-6 transition-colors duration-200">
      <div className="max-w-md w-full mx-auto flex items-center justify-between pt-2">
        <Link to="/">
          <FacultyGuardLogo />
        </Link>
        <ThemeToggle variant="icon" />
      </div>

      <div className="max-w-md w-full mx-auto my-8">
        <div className="relative border border-[var(--ws-border)] rounded-3xl bg-[var(--ws-surface)] p-7 sm:p-9 shadow-xs text-center">
          <DecorIcon position="top-left" />
          <DecorIcon position="top-right" />
          <DecorIcon position="bottom-left" />
          <DecorIcon position="bottom-right" />

          {toastMessage && (
            <div className="mb-4 p-2.5 rounded-xl bg-[#E9EBDD] border border-[#68744E]/25 flex items-center gap-2 text-xs font-medium text-[#445B3C] text-left">
              <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
              <span>{toastMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div className="mb-4 p-2.5 rounded-xl bg-[#FAEBE6] border border-[#C96A4B]/30 flex items-start gap-2 text-xs font-medium text-[#A84E32] text-left">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {status === 'verifying' && (
            <div className="py-6 space-y-3">
              <Loader2 className="w-7 h-7 animate-spin text-[#68744E] mx-auto" />
              <h2 className="font-editorial text-2xl font-medium text-[#353528]">
                Verifying your email
              </h2>
              <p className="text-xs text-[#716F5C]">Please wait a moment.</p>
            </div>
          )}

          {(status === 'success' || status === 'already_verified') && (
            <div className="space-y-4 py-2">
              <div className="w-12 h-12 rounded-full bg-[#E9EBDD] text-[#68744E] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h2 className="font-editorial text-2xl font-medium text-[#353528]">
                  Email verified
                </h2>
                <p className="text-xs text-[#716F5C]">
                  Your Faculty Guard account is ready.
                </p>
              </div>
              <button
                type="button"
                onClick={handleProceed}
                className="w-full py-3 px-4 rounded-xl bg-[#68744E] hover:bg-[#56603F] text-white font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {status === 'pending' && (
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-full bg-[#E9EBDD] text-[#68744E] flex items-center justify-center mx-auto">
                <Mail className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h2 className="font-editorial text-2xl font-medium text-[#353528]">
                  Check your inbox
                </h2>
                <p className="text-xs text-[#716F5C]">We sent a verification link to</p>
                <div className="pt-1">
                  <span className="inline-block px-3 py-1 rounded-full bg-[#F9F6EF] border border-[#E5DDD0] text-xs font-mono text-[#353528]">
                    {maskEmail(emailParam) || 'your email address'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCheckStatus}
                disabled={resending}
                className="w-full py-3 px-4 rounded-xl bg-[#68744E] hover:bg-[#56603F] text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {resending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                <span>I&rsquo;ve verified my email</span>
              </button>

              <div>
                {cooldown > 0 ? (
                  <span className="text-xs font-mono text-[#928A79]">
                    Resend available in {cooldown}s
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleResendLink}
                    disabled={resending}
                    className="text-xs font-medium text-[#68744E] hover:underline cursor-pointer"
                  >
                    Resend verification email
                  </button>
                )}
              </div>
            </div>
          )}

          {status === 'error' && (
            <div className="space-y-4 py-2">
              <div className="w-12 h-12 rounded-full bg-[#FAEBE6] text-[#C96A4B] flex items-center justify-center mx-auto">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h2 className="font-editorial text-2xl font-medium text-[#353528]">
                Verification link expired
              </h2>
              <button
                type="button"
                onClick={handleResendLink}
                disabled={resending || cooldown > 0}
                className="w-full py-2.5 px-4 rounded-xl bg-[#68744E] hover:bg-[#56603F] text-white font-semibold text-xs cursor-pointer"
              >
                {cooldown > 0 ? `Wait ${cooldown}s` : 'Send a new verification link'}
              </button>
              <Link
                to="/login"
                className="block w-full py-2 px-4 rounded-xl border border-[#E5DDD0] text-[#716F5C] text-xs font-medium hover:bg-[#F9F6EF]"
              >
                Back to Sign In
              </Link>
            </div>
          )}
        </div>
      </div>

      <div className="max-w-md w-full mx-auto text-center pb-2 text-xs text-[#928A79]">
        Faculty Guard · Email Verification
      </div>
    </div>
  );
}

export default VerifyEmailPage;
