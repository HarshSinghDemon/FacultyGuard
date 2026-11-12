/**
 * LAYER 1 — RESET PASSWORD PAGE
 * Route: /reset-password
 * Direction: Modern Academic Security Design System (Efferd Auth-2 Pattern)
 * Palette: Sage (#9CAF88), Off-White (#F7F5EF), Tomato Red (#E85D3F), Ink (#242922).
 * Priority 1: Bug-free new password and confirm password inputs (keyboard, paste, autofill, show/hide).
 */

import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Check, AlertCircle, Loader2, ArrowRight, ShieldCheck } from 'lucide-react';
import axios from 'axios';
import { FacultyGuardLogo } from '../../components/common/FacultyGuardLogo.jsx';
import { ThemeToggle } from '../../components/common/ThemeToggle.jsx';
import { PasswordInput } from '../../components/common/PasswordInput.jsx';
import { DecorIcon } from '../../components/common/DecorIcon.jsx';
import { auth } from '../../shared/firebase/config.js';
import { confirmPasswordReset, verifyPasswordResetCode } from 'firebase/auth';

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
      .catch((err) => {
        console.warn('Firebase reset code verification:', err.message);
        setCodeValid(false);
        setErrorMessage('This password reset link is invalid or has expired. Please request a new one.');
      })
      .finally(() => {
        setVerifyingCode(false);
      });
  }, [oobCode]);

  const calculateStrength = (pwd) => {
    if (!pwd) return { label: 'Empty', score: 0 };
    if (pwd.length < 8) return { label: 'Too short', score: 1 };
    if (!/[A-Z]/.test(pwd) || !/[0-9]/.test(pwd)) return { label: 'Moderate', score: 2 };
    return { label: 'Strong', score: 3 };
  };

  const strength = calculateStrength(newPassword);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (newPassword.length < 8) {
      setErrorMessage('Password must be at least 8 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('Passwords do not match. Please re-type your new password.');
      return;
    }

    setLoading(true);

    try {
      if (oobCode && auth && codeValid) {
        await confirmPasswordReset(auth, oobCode, newPassword);
      }

      await axios.post('/api/auth/reset-password', {
        email,
        newPassword,
        confirmPassword,
        oobCode,
      });

      setSuccess(true);
    } catch (err) {
      console.error('Password reset error:', err);
      const msg = err.response?.data?.message || err.message || 'Failed to update password. Please try again.';
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F5EF] dark:bg-[#20251F] text-[#242922] dark:text-[#F7F5EF] flex flex-col justify-between p-4 sm:p-6 transition-colors selection:bg-[#E9EDE4] selection:text-[#242922]">
      {/* TOP HEADER */}
      <div className="max-w-5xl mx-auto w-full flex items-center justify-between pt-2">
        <Link to="/">
          <FacultyGuardLogo subtitle="Password Recovery" />
        </Link>
        <ThemeToggle variant="icon" />
      </div>

      {/* CENTER CARD */}
      <div className="max-w-md w-full mx-auto my-8">
        <div className="relative border border-[#DDE2D7] dark:border-[#424A40] rounded-3xl bg-[#FFFFFF] dark:bg-[#30382F] p-7 sm:p-9 shadow-xs overflow-hidden">
          <DecorIcon position="top-left" />
          <DecorIcon position="top-right" />
          <DecorIcon position="bottom-left" />
          <DecorIcon position="bottom-right" />

          {verifyingCode ? (
            <div className="py-12 text-center space-y-4">
              <Loader2 className="w-8 h-8 animate-spin text-[#9CAF88] mx-auto" />
              <p className="text-xs font-mono text-[#536052] dark:text-[#CBD2C5]">
                Validating security link...
              </p>
            </div>
          ) : success ? (
            <div className="text-center space-y-5 py-4">
              <div className="w-12 h-12 rounded-full bg-[#E9EDE4] dark:bg-[#272E26] text-[#487A5B] dark:text-[#86EFAC] flex items-center justify-center mx-auto border border-[#DDE2D7] dark:border-[#424A40]">
                <Check className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h2 className="font-heading text-2xl font-bold tracking-tight text-[#242922] dark:text-[#F7F5EF]">
                  Password Updated
                </h2>
                <p className="text-xs text-[#536052] dark:text-[#CBD2C5]">
                  Your institutional master credentials have been reset. You may now sign in.
                </p>
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="w-full py-3 px-6 rounded-xl bg-[#9CAF88] hover:bg-[#8A9D76] text-[#242922] font-semibold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                >
                  <span>Proceed to Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#E9EDE4] dark:bg-[#272E26] text-[#536052] dark:text-[#CBD2C5] text-[10px] font-mono font-bold uppercase tracking-wider mb-2.5 border border-[#DDE2D7] dark:border-[#424A40]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#9CAF88]" />
                  <span>Credential Re-issuance</span>
                </div>
                <h1 className="font-heading text-2xl font-bold tracking-tight text-[#242922] dark:text-[#F7F5EF]">
                  Create New Password
                </h1>
                <p className="text-xs text-[#536052] dark:text-[#CBD2C5] mt-1">
                  Choose a passphrase meeting academic security standards.
                </p>
              </div>

              {errorMessage && (
                <div className="p-3 rounded-xl bg-[#FDF1EE] dark:bg-[#3E1E1B] border border-[#E85D3F]/40 text-[#E85D3F] dark:text-[#F87171] text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {email && (
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-[#242922] dark:text-[#F7F5EF]">
                      Target Account
                    </label>
                    <input
                      type="text"
                      disabled
                      value={email}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDE2D7] dark:border-[#424A40] text-xs text-[#7D8678] dark:text-[#8E9888] bg-[#E9EDE4]/40 dark:bg-[#272E26]/40 cursor-not-allowed"
                    />
                  </div>
                )}

                {/* PRIORITY 1: BUG-FREE NEW PASSWORD INPUT */}
                <div className="space-y-1">
                  <label htmlFor="new-password" className="block text-xs font-semibold text-[#242922] dark:text-[#F7F5EF]">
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

                  {newPassword && (
                    <div className="pt-1 space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-[#536052] dark:text-[#CBD2C5]">
                        <span>Complexity</span>
                        <span className="font-semibold text-[#242922] dark:text-[#F7F5EF]">{strength.label}</span>
                      </div>
                      <div className="h-1 w-full bg-[#E9EDE4] dark:bg-[#272E26] rounded-full overflow-hidden flex gap-1">
                        <div
                          className={`h-full rounded-full transition-all duration-200 ${
                            strength.score >= 1 ? 'bg-[#E85D3F]' : 'bg-transparent'
                          }`}
                          style={{ width: '33.3%' }}
                        />
                        <div
                          className={`h-full rounded-full transition-all duration-200 ${
                            strength.score >= 2 ? 'bg-[#B47228]' : 'bg-transparent'
                          }`}
                          style={{ width: '33.3%' }}
                        />
                        <div
                          className={`h-full rounded-full transition-all duration-200 ${
                            strength.score >= 3 ? 'bg-[#9CAF88]' : 'bg-transparent'
                          }`}
                          style={{ width: '33.3%' }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* PRIORITY 1: BUG-FREE CONFIRM NEW PASSWORD INPUT */}
                <div className="space-y-1">
                  <label htmlFor="confirm-new-password" className="block text-xs font-semibold text-[#242922] dark:text-[#F7F5EF]">
                    Confirm new password
                  </label>
                  <PasswordInput
                    id="confirm-new-password"
                    name="confirmPassword"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-type your password"
                    required
                    disabled={loading}
                    autoComplete="new-password"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 px-6 rounded-xl bg-[#9CAF88] hover:bg-[#8A9D76] text-[#242922] font-semibold text-xs shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Updating Credentials...</span>
                      </>
                    ) : (
                      <>
                        <span>Save New Password</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </form>

              <div className="pt-3 border-t border-[#DDE2D7] dark:border-[#424A40] text-center text-xs text-[#536052] dark:text-[#CBD2C5]">
                Return to{' '}
                <Link to="/login" className="text-[#242922] dark:text-[#F7F5EF] font-semibold hover:underline">
                  Sign In
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM FOOTER */}
      <div className="max-w-5xl mx-auto w-full text-center pb-2 text-[11px] font-mono text-[#7D8678] dark:text-[#8E9888]">
        Faculty Guard Academic Security · Cryptographic Passphrase Stamping
      </div>
    </div>
  );
}

export default ResetPasswordPage;
