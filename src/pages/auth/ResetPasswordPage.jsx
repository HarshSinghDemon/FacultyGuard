/**
 * RESET PASSWORD PAGE — Theme C (Warm Editorial)
 */

import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Check, AlertCircle, Loader2, ArrowRight } from 'lucide-react';
import { FacultyGuardLogo } from '../../components/common/FacultyGuardLogo.jsx';
import { ThemeToggle } from '../../components/common/ThemeToggle.jsx';
import { PasswordInput } from '../../components/common/PasswordInput.jsx';
import { DecorIcon } from '../../components/common/DecorIcon.jsx';
import {
  auth,
  confirmPasswordReset,
  verifyPasswordResetCode,
} from '../../shared/firebase/config.js';
import { apiClient } from '../../shared/api/client.js';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const oobCode = searchParams.get('oobCode') || searchParams.get('code') || '';
  const initialEmail = searchParams.get('email') || '';

  const [email, setEmail] = useState(initialEmail);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [verifyingCode, setVerifyingCode] = useState(Boolean(oobCode));
  const [codeValid, setCodeValid] = useState(!oobCode);
  const [errorMessage, setErrorMessage] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!oobCode || !auth) {
      setVerifyingCode(false);
      return;
    }

    verifyPasswordResetCode(auth, oobCode)
      .then((accountEmail) => {
        setEmail(accountEmail);
        setCodeValid(true);
      })
      .catch(() => {
        setCodeValid(false);
        setErrorMessage('This password reset link is invalid or has expired. Please request a new one.');
      })
      .finally(() => {
        setVerifyingCode(false);
      });
  }, [oobCode]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (newPassword.length < 8) {
      setErrorMessage('Password must be at least 8 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      if (oobCode && auth && codeValid) {
        await confirmPasswordReset(auth, oobCode, newPassword);
      }

      await apiClient.post('/auth/reset-password', {
        email,
        newPassword,
        confirmPassword,
        oobCode,
      });

      setSuccess(true);
    } catch (err) {
      setErrorMessage(
        err.response?.data?.message || err.message || 'Unable to update password. Please request a new reset link.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--ws-bg)] text-[var(--ws-text)] flex flex-col justify-between p-4 sm:p-6 transition-colors duration-200">
      <div className="max-w-5xl mx-auto w-full flex items-center justify-between pt-2">
        <Link to="/">
          <FacultyGuardLogo />
        </Link>
        <ThemeToggle variant="icon" />
      </div>

      <div className="max-w-md w-full mx-auto my-8">
        <div className="relative border border-[var(--ws-border)] rounded-3xl bg-[var(--ws-surface)] p-7 sm:p-9 shadow-xs">
          <DecorIcon position="top-left" />
          <DecorIcon position="top-right" />
          <DecorIcon position="bottom-left" />
          <DecorIcon position="bottom-right" />

          {verifyingCode ? (
            <div className="py-12 text-center space-y-3">
              <Loader2 className="w-7 h-7 animate-spin text-[#68744E] mx-auto" />
              <p className="text-xs text-[#716F5C]">Checking reset link...</p>
            </div>
          ) : success ? (
            <div className="text-center space-y-5 py-4">
              <div className="w-12 h-12 rounded-full bg-[#E9EBDD] text-[#68744E] flex items-center justify-center mx-auto">
                <Check className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h2 className="font-editorial text-2xl font-medium text-[#353528]">
                  Password updated
                </h2>
                <p className="text-xs text-[#716F5C]">
                  Your password has been updated. You can now sign in.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/login', { replace: true })}
                className="w-full py-3 px-6 rounded-xl bg-[#68744E] hover:bg-[#56603F] text-white font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Return to Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <h1 className="font-editorial text-2xl font-medium text-[#353528]">
                  Create a new password
                </h1>
                <p className="text-xs text-[#716F5C] mt-1">
                  Enter a new password of at least 8 characters.
                </p>
              </div>

              {errorMessage && (
                <div className="p-3 rounded-xl bg-[#FAEBE6] border border-[#C96A4B]/30 text-[#A84E32] text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {email && (
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-[#353528]">Account</label>
                    <input
                      type="text"
                      disabled
                      value={email}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5DDD0] text-xs text-[#716F5C] bg-[#F9F6EF] cursor-not-allowed"
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <label htmlFor="new-password" className="block text-xs font-medium text-[#353528]">
                    New password
                  </label>
                  <PasswordInput
                    id="new-password"
                    name="newPassword"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    required
                    disabled={loading}
                    autoComplete="new-password"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="confirm-new-password" className="block text-xs font-medium text-[#353528]">
                    Confirm new password
                  </label>
                  <PasswordInput
                    id="confirm-new-password"
                    name="confirmPassword"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your new password"
                    required
                    disabled={loading}
                    autoComplete="new-password"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-6 rounded-xl bg-[#68744E] hover:bg-[#56603F] text-white font-semibold text-xs shadow-2xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Updating password...</span>
                    </>
                  ) : (
                    <>
                      <span>Update Password</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              <div className="pt-3 border-t border-[#E5DDD0] text-center text-xs text-[#716F5C]">
                Return to{' '}
                <Link to="/login" className="text-[#68744E] font-semibold hover:underline">
                  Sign In
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="max-w-5xl mx-auto w-full text-center pb-2 text-xs text-[#928A79]">
        Faculty Guard · Password recovery
      </div>
    </div>
  );
}

export default ResetPasswordPage;
