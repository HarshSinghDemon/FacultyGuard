/**
 * LAYER 1 — PRESENTATION EMAIL VERIFICATION RESULT PAGE
 * Route: /verify-email
 * Direction: Quiet Luxury × Academic Authority × Modern Enterprise SaaS
 * Palette: Deep Wine (#590907), Warm Sand (#C7A86B), Muted Sage (#7AA88E), Warm Ivory (#F0ECE5)
 * Handles:
 * - Firebase action code verification via `applyActionCode(auth, oobCode)` and backend validation.
 * - Exact text requirements: "Check your inbox", "One last step", "Your account will be ready once your email address has been verified.", "I've verified my email", "Resend verification email".
 * - Cleaned of all development links, debug text, and environment variable references.
 */

import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Mail,
  ArrowRight,
  Loader2,
  Lock,
} from 'lucide-react';
import { FacultyGuardLogo } from '../components/common/FacultyGuardLogo.jsx';
import { ThemeToggle } from '../components/common/ThemeToggle.jsx';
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
            console.warn('[VerifyEmailPage] Client applyActionCode notice:', codeErr.code || codeErr.message);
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
        if (!isMounted) return;
        console.error('[VerifyEmailPage] Verification error:', err);
        const msg =
          err.response?.data?.message ||
          'This email verification link is invalid or has expired. Please request a new verification email below.';
        setErrorMessage(msg);
        setStatus('error');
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
      let currentUser = auth?.currentUser;
      if (currentUser) {
        try {
          await reload(currentUser);
        } catch {
          await currentUser.reload();
        }

        const idToken = await currentUser.getIdToken(true);
        if (currentUser.emailVerified) {
          const sessionRes = await apiClient.post('/auth/firebase-session', { idToken });
          setStatus('success');
          setVerifiedUser(sessionRes.data.user);
          setAuth(sessionRes.data.user, sessionRes.data.accessToken);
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
    <div className="min-h-screen bg-[#F0ECE5] dark:bg-[#111318] text-[#111318] dark:text-[#F5EDE3] flex flex-col justify-between py-8 px-4 sm:px-6 transition-colors">
      {/* Top Header */}
      <div className="max-w-[420px] w-full mx-auto flex items-center justify-between pb-4">
        <Link to="/">
          <FacultyGuardLogo subtitle="Email Verification" />
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle variant="icon" />
        </div>
      </div>

      {/* Main Verification Card (max-width ~420px) */}
      <div className="max-w-[420px] w-full mx-auto my-auto">
        <div className="bg-[#FFFCF7] dark:bg-[#1B2026] rounded-2xl border border-[#DED8CF] dark:border-[#30383A] shadow-2xl overflow-hidden p-6 sm:p-7 text-center">
          {/* Toast Notification */}
          {toastMessage && (
            <div className="mb-4 p-2.5 rounded-xl bg-[#F0F4EF] dark:bg-[#20271F] border border-[#CCD7CA] dark:border-[#384337] flex items-center gap-2 text-xs font-medium text-[#334632] dark:text-[#A7BAA6] text-left">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#5D735C] flex-shrink-0" />
              <span className="truncate">{toastMessage}</span>
            </div>
          )}

          {/* Error Message */}
          {errorMessage && (
            <div className="mb-4 p-2.5 rounded-xl bg-[#F9EAEA] dark:bg-[#341211] border border-[#EAC4C3] dark:border-[#5C2220] flex items-start gap-2 text-xs font-medium text-[#590907] dark:text-[#F39896] text-left">
              <AlertCircle className="w-4 h-4 text-[#590907] dark:text-[#E54844] flex-shrink-0 mt-0.5" />
              <div className="leading-snug">{errorMessage}</div>
            </div>
          )}

          <AnimatePresence mode="wait">
            {/* ═══════════════ STATE 1: VERIFYING ═══════════════ */}
            {status === 'verifying' && (
              <motion.div
                key="verifying"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="py-6 space-y-4"
              >
                <div className="w-13 h-13 rounded-full bg-[#C7A86B]/40 dark:bg-[#C7A86B]/20 text-[#590907] dark:text-[#C7A86B] border border-[#C7A86B]/80 flex items-center justify-center mx-auto">
                  <Loader2 className="w-6 h-6 animate-spin" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-xl font-heading font-bold font-bold text-[#111318] dark:text-[#F5EDE3] tracking-tight">
                    Verifying Credentials
                  </h2>
                  <p className="text-xs text-[#555D59] dark:text-[#C5B8AA]">
                    Validating cryptographic token with Faculty Guard...
                  </p>
                </div>
              </motion.div>
            )}

            {/* ═══════════════ STATE 2: SUCCESS ═══════════════ */}
            {status === 'success' && (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="space-y-4"
              >
                <div className="w-13 h-13 rounded-full bg-[#F0F4EF] dark:bg-[#20271F] text-[#5D735C] dark:text-[#7F997E] border border-[#CCD7CA] flex items-center justify-center mx-auto shadow-xs">
                  <CheckCircle2 className="w-6 h-6" />
                </div>

                <div className="space-y-1">
                  <h2 className="text-2xl font-heading font-bold font-bold text-[#111318] dark:text-[#F5EDE3] tracking-tight">
                    Email Verified
                  </h2>
                  <p className="text-xs text-[#555D59] dark:text-[#C5B8AA]">
                    Your account has been activated and granted repository clearance.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-[#F0ECE5] dark:bg-[#423933] border border-[#DED8CF] dark:border-[#30383A] text-left text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[#555D59] dark:text-[#C5B8AA]">Account</span>
                    <span className="font-semibold text-[#111318] dark:text-[#F5EDE3] font-mono">
                      {maskEmail(verifiedUser?.email || emailParam)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#555D59] dark:text-[#C5B8AA]">Clearance</span>
                    <span className="font-semibold text-[#5D735C] dark:text-[#7F997E] inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Active</span>
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleProceed}
                  className="w-full py-3.5 px-4 rounded-xl bg-[#590907] hover:bg-[#430605] dark:bg-[#7E1815] text-[#FFFCF7] text-xs font-semibold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Proceed to Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </motion.div>
            )}

            {/* ═══════════════ STATE 3: ALREADY VERIFIED ═══════════════ */}
            {status === 'already_verified' && (
              <motion.div
                key="already_verified"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="space-y-4"
              >
                <div className="w-13 h-13 rounded-full bg-[#C7A86B]/40 dark:bg-[#C7A86B]/20 text-[#590907] dark:text-[#C7A86B] border border-[#C7A86B]/80 flex items-center justify-center mx-auto shadow-xs">
                  <ShieldCheck className="w-6 h-6" />
                </div>

                <div className="space-y-1">
                  <h2 className="text-2xl font-heading font-bold font-bold text-[#111318] dark:text-[#F5EDE3] tracking-tight">
                    Already Verified
                  </h2>
                  <p className="text-xs text-[#555D59] dark:text-[#C5B8AA]">
                    Your account is already active. You can log in directly.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="w-full py-3 px-4 rounded-xl bg-[#590907] hover:bg-[#430605] dark:bg-[#7E1815] text-[#FFFCF7] text-xs font-semibold shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Log in to your account</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </motion.div>
            )}

            {/* ═══════════════ STATE 4: PENDING / ERROR ═══════════════ */}
            {(status === 'error' || status === 'pending') && (
              <motion.div
                key="pending"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="space-y-4"
              >
                {/* 2. Email icon inside refined Warm Sand circle */}
                <div className="w-13 h-13 rounded-full bg-[#C7A86B]/40 dark:bg-[#C7A86B]/20 text-[#590907] dark:text-[#C7A86B] border border-[#C7A86B]/80 flex items-center justify-center mx-auto shadow-xs">
                  <Mail className="w-6 h-6 stroke-[1.75]" />
                </div>

                {/* 3. Heading & 4. Text & 5. Masked email */}
                <div className="space-y-1">
                  <h2 className="font-heading font-bold text-2xl font-bold text-[#111318] dark:text-[#F5EDE3] tracking-tight">
                    {status === 'error' ? 'Verification Link Expired' : 'Check your inbox'}
                  </h2>
                  <p className="text-xs text-[#555D59] dark:text-[#C5B8AA]">
                    {status === 'error'
                      ? 'This link has expired or has already been used.'
                      : "We've sent a verification email to"}
                  </p>
                  {emailParam && (
                    <div className="pt-1">
                      <span className="inline-block px-3 py-1 rounded-full bg-[#C7A86B]/30 dark:bg-[#C7A86B]/15 border border-[#C7A86B]/70 text-xs font-medium text-[#111318] dark:text-[#F5EDE3] font-mono tracking-tight">
                        {maskEmail(emailParam)}
                      </span>
                    </div>
                  )}
                </div>

                {/* 6. Information card: "One last step" */}
                <div className="p-3.5 rounded-xl bg-[#F0ECE5] dark:bg-[#423933] border border-[#DED8CF] dark:border-[#30383A] text-left text-xs space-y-1">
                  <div className="font-semibold text-[#111318] dark:text-[#F5EDE3] flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#590907] dark:text-[#C7A86B]" />
                    <span>One last step</span>
                  </div>
                  <p className="leading-relaxed text-[11.5px] text-[#555D59] dark:text-[#C5B8AA]">
                    Your account will be ready once your email address has been verified.
                  </p>
                </div>

                {/* 7. Primary button: "I've verified my email" */}
                <button
                  type="button"
                  onClick={handleCheckStatus}
                  disabled={resending}
                  className="w-full py-3.5 px-4 rounded-xl bg-[#590907] hover:bg-[#430605] dark:bg-[#7E1815] text-[#FFFCF7] text-xs font-semibold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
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

                {/* 8. Secondary action: "Resend verification email" */}
                {emailParam && (
                  <div className="text-center pt-0.5">
                    {cooldown > 0 ? (
                      <span className="text-[11.5px] text-[#555D59] dark:text-[#C5B8AA]">
                        Resend available in {cooldown}s
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleResendLink}
                        disabled={resending}
                        className="text-[11.5px] font-medium text-[#555D59] dark:text-[#C5B8AA] hover:text-[#590907] dark:hover:text-[#C7A86B] hover:underline cursor-pointer disabled:opacity-60 transition-colors"
                      >
                        Resend verification email
                      </button>
                    )}
                  </div>
                )}

                <div className="pt-2 border-t border-[#DED8CF] dark:border-[#30383A] text-center">
                  <Link to="/login" className="text-xs font-medium text-[#555D59] dark:text-[#C5B8AA] hover:text-[#111318] dark:hover:text-[#F5EDE3] transition-colors">
                    &larr; Back to sign in
                  </Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* 9. Minimal footer */}
      <div className="text-center text-xs text-[#555D59] dark:text-[#C5B8AA] py-3 flex items-center justify-center gap-1.5">
        <Lock className="w-3.5 h-3.5" />
        <span>Faculty Guard · Secure Academic Management</span>
      </div>
    </div>
  );
}

export default VerifyEmailPage;
