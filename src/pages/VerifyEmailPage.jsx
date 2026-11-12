/**
 * LAYER 1 — PRESENTATION EMAIL VERIFICATION PAGE
 * Route: /verify-email
 * Direction: Modern Academic Security Design System (Efferd Auth-2 Pattern)
 * Palette: Sage (#9CAF88), Off-White (#F7F5EF), Tomato Red (#E85D3F), Ink (#242922).
 * Fulfills Priority 5 exact email verification criteria:
 * - Compact clean card.
 * - Short instructions.
 * - Masked email address.
 * - Verification status.
 * - Resend action with 60-second cooldown.
 * - Zero development-only links or debug messages.
 */

import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, CheckCircle2, AlertCircle, Mail, ArrowRight, Loader2 } from 'lucide-react';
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
  if (local.length <= 2) {
    return `${local[0]}*@${domain}`;
  }
  const maskedLocal = local[0] + '•'.repeat(Math.min(local.length - 2, 6)) + local[local.length - 1];
  return `${maskedLocal}@${domain}`;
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
    let timer = null;
    if (cooldown > 0) {
      timer = setInterval(() => {
        setCooldown((prev) => prev - 1);
      }, 1000);
    }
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
          } catch (codeErr) {
            console.warn('[VerifyEmailPage] applyActionCode notice:', codeErr.code || codeErr.message);
          }
        }

        const res = await apiClient.post('/auth/verify-action-code', {
          oobCode,
          email: emailParam,
        });

        if (!isMounted) return;

        if (res.data?.alreadyVerified) {
          setStatus('already_verified');
        } else {
          setStatus('success');
        }

        if (res.data?.user) {
          setVerifiedUser(res.data.user);
          if (res.data.accessToken) {
            setAuth(res.data.user, res.data.accessToken);
          }
        }
      } catch (err) {
        console.error('[VerifyEmailPage] Verification error:', err);
        if (!isMounted) return;
        setStatus('error');
        setErrorMessage(
          err.response?.data?.message ||
            'This verification link has expired or has already been used. Please request a new link.'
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
          const token = sessionRes.data.accessToken || `fg_jwt_${user.id}_${Date.now()}`;
          setAuth(user, token);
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

        if (checkRes.data?.emailVerified && checkRes.data?.user) {
          setStatus('success');
          setVerifiedUser(checkRes.data.user);
          if (checkRes.data.accessToken) {
            setAuth(checkRes.data.user, checkRes.data.accessToken);
          }
          return;
        }
      }

      setErrorMessage('Your account will be ready once your email address has been verified.');
    } catch (err) {
      console.error('[VerifyEmailPage] Check error:', err);
      setErrorMessage('Your account will be ready once your email address has been verified.');
    } finally {
      setResending(false);
    }
  };

  const handleResendLink = async () => {
    const targetEmail = (emailParam || '').trim().toLowerCase();
    if (!targetEmail) return;

    if (cooldown > 0 || resending) return;

    setResending(true);
    setErrorMessage('');
    setToastMessage('');

    try {
      if (auth?.currentUser) {
        const actionCodeSettings = getVerificationActionCodeSettings(targetEmail);
        await sendEmailVerification(auth.currentUser, actionCodeSettings);
      } else {
        await apiClient.post('/auth/send-verification-link', { email: targetEmail });
      }

      setToastMessage(`Verification email sent to ${targetEmail}`);
      setCooldown(60);
    } catch (err) {
      console.error('[VerifyEmailPage] Resend error:', err);
      if (err.code === 'auth/too-many-requests') {
        setErrorMessage('Too many requests. Please wait a moment before requesting another email.');
      } else {
        const msg = err.response?.data?.message || err.message?.replace('Firebase: ', '') || 'Failed to dispatch verification email.';
        setErrorMessage(msg);
      }
    } finally {
      setResending(false);
    }
  };

  const handleProceed = () => {
    if (verifiedUser?.role === 'admin') {
      navigate('/admin/dashboard');
    } else {
      navigate('/faculty/dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F5EF] dark:bg-[#20251F] text-[#242922] dark:text-[#F7F5EF] flex flex-col justify-between p-4 sm:p-6 transition-colors selection:bg-[#E9EDE4] selection:text-[#242922]">
      {/* Top Header */}
      <div className="max-w-md w-full mx-auto flex items-center justify-between pt-2">
        <Link to="/">
          <FacultyGuardLogo subtitle="Email Verification" />
        </Link>
        <ThemeToggle variant="icon" />
      </div>

      {/* Main Verification Card */}
      <div className="max-w-md w-full mx-auto my-8">
        <div className="relative border border-[#DDE2D7] dark:border-[#424A40] rounded-3xl bg-[#FFFFFF] dark:bg-[#30382F] p-7 sm:p-9 shadow-xs overflow-hidden text-center">
          <DecorIcon position="top-left" />
          <DecorIcon position="top-right" />
          <DecorIcon position="bottom-left" />
          <DecorIcon position="bottom-right" />

          {/* Feedback messages */}
          {toastMessage && (
            <div className="mb-4 p-2.5 rounded-xl bg-[#EDF5F0] dark:bg-[#1B3526] border border-[#9CAF88]/40 flex items-center gap-2 text-xs font-medium text-[#487A5B] dark:text-[#86EFAC] text-left">
              <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">{toastMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div className="mb-4 p-2.5 rounded-xl bg-[#FDF1EE] dark:bg-[#3E1E1B] border border-[#E85D3F]/40 flex items-start gap-2 text-xs font-medium text-[#E85D3F] dark:text-[#F87171] text-left">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <div className="leading-snug">{errorMessage}</div>
            </div>
          )}

          {/* STATE 1: VERIFYING */}
          {status === 'verifying' && (
            <div className="py-6 space-y-4">
              <div className="w-12 h-12 rounded-full bg-[#E9EDE4] dark:bg-[#272E26] text-[#9CAF88] border border-[#DDE2D7] dark:border-[#424A40] flex items-center justify-center mx-auto">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
              <div className="space-y-1">
                <h2 className="text-xl font-heading font-bold text-[#242922] dark:text-[#F7F5EF] tracking-tight">
                  Verifying Credentials
                </h2>
                <p className="text-xs text-[#536052] dark:text-[#CBD2C5]">
                  Validating cryptographic token with institutional directory...
                </p>
              </div>
            </div>
          )}

          {/* STATE 2: SUCCESS / ALREADY VERIFIED */}
          {(status === 'success' || status === 'already_verified') && (
            <div className="space-y-4 py-2">
              <div className="w-12 h-12 rounded-full bg-[#EDF5F0] dark:bg-[#1B3526] text-[#487A5B] dark:text-[#86EFAC] border border-[#9CAF88]/40 flex items-center justify-center mx-auto shadow-xs">
                <CheckCircle2 className="w-6 h-6" />
              </div>

              <div className="space-y-1">
                <h2 className="text-2xl font-heading font-bold text-[#242922] dark:text-[#F7F5EF] tracking-tight">
                  Email Verified
                </h2>
                <p className="text-xs text-[#536052] dark:text-[#CBD2C5]">
                  Your institutional clearance has been verified. You now have access to your department vault.
                </p>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleProceed}
                  className="w-full py-3 px-4 rounded-xl bg-[#9CAF88] hover:bg-[#8A9D76] text-[#242922] font-semibold text-xs shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Launch Protected Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STATE 3: PENDING (WAITING FOR USER TO CLICK LINK) */}
          {status === 'pending' && (
            <div className="space-y-4 text-center">
              <div className="w-12 h-12 rounded-full bg-[#E9EDE4] dark:bg-[#272E26] text-[#9CAF88] border border-[#DDE2D7] dark:border-[#424A40] flex items-center justify-center mx-auto shadow-xs">
                <Mail className="w-6 h-6 stroke-[1.75]" />
              </div>

              <div className="space-y-1">
                <h2 className="font-heading text-2xl font-bold text-[#242922] dark:text-[#F7F5EF] tracking-tight">
                  Check your inbox
                </h2>
                <p className="text-xs text-[#536052] dark:text-[#CBD2C5]">
                  We've sent a verification email to
                </p>
                <div className="pt-1">
                  <span className="inline-block px-3 py-1 rounded-full bg-[#E9EDE4] dark:bg-[#272E26] border border-[#DDE2D7] dark:border-[#424A40] text-xs font-mono font-medium text-[#242922] dark:text-[#F7F5EF]">
                    {maskEmail(emailParam) || 'your institutional email'}
                  </span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#E9EDE4]/40 dark:bg-[#272E26]/40 border border-[#DDE2D7] dark:border-[#424A40] text-left text-xs space-y-1">
                <div className="font-semibold text-[#242922] dark:text-[#F7F5EF] flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#9CAF88]" />
                  <span>One last step</span>
                </div>
                <p className="text-[11.5px] text-[#536052] dark:text-[#CBD2C5] leading-relaxed">
                  Your account will be ready once your email address has been verified. Click the link in the email to activate your clearance.
                </p>
              </div>

              <button
                type="button"
                onClick={handleCheckStatus}
                disabled={resending}
                className="w-full py-3 px-4 rounded-xl bg-[#9CAF88] hover:bg-[#8A9D76] text-[#242922] text-xs font-semibold shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {resending ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Checking status...</span>
                  </>
                ) : (
                  <span>I've verified my email</span>
                )}
              </button>

              <div className="text-center pt-1">
                {cooldown > 0 ? (
                  <span className="text-[11.5px] font-mono text-[#7D8678] dark:text-[#8E9888]">
                    Resend available in {cooldown}s
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleResendLink}
                    disabled={resending}
                    className="text-[11.5px] font-medium text-[#536052] dark:text-[#CBD2C5] hover:text-[#242922] dark:hover:text-[#F7F5EF] hover:underline cursor-pointer disabled:opacity-60 transition-colors"
                  >
                    Resend verification email
                  </button>
                )}
              </div>
            </div>
          )}

          {/* STATE 4: ERROR */}
          {status === 'error' && (
            <div className="space-y-4 py-2">
              <div className="w-12 h-12 rounded-full bg-[#FDF1EE] dark:bg-[#3E1E1B] text-[#E85D3F] dark:text-[#F87171] border border-[#E85D3F]/40 flex items-center justify-center mx-auto">
                <AlertCircle className="w-6 h-6" />
              </div>

              <div className="space-y-1">
                <h2 className="text-xl font-heading font-bold text-[#242922] dark:text-[#F7F5EF] tracking-tight">
                  Verification Expired
                </h2>
                <p className="text-xs text-[#536052] dark:text-[#CBD2C5]">
                  {errorMessage || 'The verification token was not recognized or has timed out.'}
                </p>
              </div>

              <div className="pt-2 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleResendLink}
                  disabled={resending || cooldown > 0}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#9CAF88] hover:bg-[#8A9D76] text-[#242922] font-semibold text-xs shadow-xs transition-all cursor-pointer disabled:opacity-60"
                >
                  {cooldown > 0 ? `Wait ${cooldown}s to resend` : 'Request New Verification Email'}
                </button>
                <Link
                  to="/login"
                  className="w-full py-2 px-4 rounded-xl border border-[#DDE2D7] dark:border-[#424A40] text-[#536052] dark:text-[#CBD2C5] text-xs font-medium hover:bg-[#E9EDE4] dark:hover:bg-[#272E26] transition-colors"
                >
                  Back to Sign In
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom info */}
      <div className="max-w-md w-full mx-auto text-center pb-2 text-[11px] font-mono text-[#7D8678] dark:text-[#8E9888]">
        Faculty Guard Academic Security · Instant Action Code Stamping
      </div>
    </div>
  );
}

export default VerifyEmailPage;
