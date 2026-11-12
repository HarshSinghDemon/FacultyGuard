/**
 * LAYER 1 — RESET PASSWORD PAGE
 * Flow: User clicks email reset link, inputs new password & confirmation, validates complexity, and updates credentials.
 * Direction: Institutional Intelligence Aesthetic
 * Palette: Forest Green (#245B45), Surface Card (#FFFFFF), Page (#F5F7F3), Border (#DCE5DA), Text (#17251E)
 */

import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, Eye, EyeOff, Check, AlertCircle, Loader2, ArrowRight, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import axios from 'axios';
import { FacultyGuardLogo } from '../../components/common/FacultyGuardLogo.jsx';
import { ThemeToggle } from '../../components/common/ThemeToggle.jsx';
import { Button } from '../../components/common/Button.jsx';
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
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [verifyingCode, setVerifyingCode] = useState(Boolean(oobCode));
  const [codeValid, setCodeValid] = useState(!oobCode); // Default true if no code in URL
  const [errorMessage, setErrorMessage] = useState('');
  const [success, setSuccess] = useState(false);

  // Verify Firebase action code if present in link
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
      // 1. If Firebase oobCode is valid, complete reset via Firebase Web SDK
      if (oobCode && auth && codeValid) {
        await confirmPasswordReset(auth, oobCode, newPassword);
      }

      // 2. Sync credential update to backend router
      await axios.post('/api/auth/reset-password', {
        email,
        newPassword,
        confirmPassword,
        oobCode
      });

      setSuccess(true);
    } catch (err) {
      console.error('Password reset error:', err);
      const msg = err.response?.data?.message || err.message || 'Failed to update password. Please try again.';
      setErrorMessage(msg.replace('Firebase: ', ''));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7F3] dark:bg-[#151B18] text-[#17251E] dark:text-[#F0F4EE] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 transition-colors">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex items-center justify-between pb-6">
          <Link to="/">
            <FacultyGuardLogo subtitle="Institutional Security" />
          </Link>
          <ThemeToggle variant="icon" />
        </div>

        <div className="bg-[#FFFFFF] dark:bg-[#222E27] py-8 px-6 shadow-xl rounded-2xl border border-[#DCE5DA] dark:border-[#35443A] sm:px-10 space-y-6">
          {verifyingCode ? (
            <div className="py-12 text-center space-y-3">
              <Loader2 className="w-6 h-6 animate-spin text-[#245B45] dark:text-[#78A88B] mx-auto" />
              <p className="text-xs text-[#5B6B60] dark:text-[#B2C0B5]">Verifying security reset token...</p>
            </div>
          ) : success ? (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center space-y-4 py-4">
              <div className="w-12 h-12 rounded-full bg-[#E5F4EB] dark:bg-[#163023] text-[#237A53] dark:text-[#4ADE80] flex items-center justify-center mx-auto border border-[#237A53]/30">
                <Check className="w-6 h-6 stroke-[2.5]" />
              </div>
              <h2 className="font-serif text-2xl font-bold tracking-tight text-[#17251E] dark:text-[#F0F4EE]">
                Password Updated
              </h2>
              <p className="text-xs text-[#5B6B60] dark:text-[#B2C0B5] leading-relaxed">
                Your institutional credentials have been securely updated. You can now log in to the Faculty Guard repository.
              </p>
              <div className="pt-2">
                <Button
                  variant="primary"
                  onClick={() => navigate('/login')}
                  className="w-full rounded-full"
                >
                  <span>Sign In with New Password</span>
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </motion.div>
          ) : (
            <div>
              <div className="space-y-1 mb-6">
                <h2 className="font-serif text-2xl font-bold tracking-tight text-[#17251E] dark:text-[#F0F4EE]">
                  Set New Password
                </h2>
                <p className="text-xs text-[#5B6B60] dark:text-[#B2C0B5]">
                  Please enter a new password meeting university academic security standards.
                </p>
              </div>

              {errorMessage && (
                <div className="mb-4 p-3 rounded-xl bg-[#FCE9E7] dark:bg-[#3A1A18] border border-[#B3261E]/30 text-[#B3261E] dark:text-[#F87171] text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {email && (
                  <div>
                    <label className="block text-xs font-semibold text-[#17251E] dark:text-[#F0F4EE] mb-1">
                      Account
                    </label>
                    <input
                      type="text"
                      disabled
                      value={email}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE5DA] dark:border-[#35443A] text-xs text-[#87948A] dark:text-[#849489] bg-[#F5F7F3] dark:bg-[#151B18] cursor-not-allowed"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-[#17251E] dark:text-[#F0F4EE] mb-1">
                    New password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE5DA] dark:border-[#35443A] text-xs text-[#17251E] dark:text-[#F0F4EE] focus:outline-none focus:border-[#245B45] dark:focus:border-[#78A88B] focus:ring-1 focus:ring-[#245B45] bg-[#FFFFFF] dark:bg-[#151B18] pr-9 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#87948A] hover:text-[#17251E] dark:hover:text-[#F0F4EE] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  {newPassword && (
                    <div className="mt-2 space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-[#5B6B60] dark:text-[#B2C0B5]">
                        <span>Complexity</span>
                        <span className="font-semibold text-[#17251E] dark:text-[#F0F4EE]">{strength.label}</span>
                      </div>
                      <div className="h-1 w-full bg-[#DCE5DA] dark:bg-[#35443A] rounded-full overflow-hidden flex gap-1">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            strength.score >= 1 ? 'bg-[#B3261E]' : 'bg-transparent'
                          }`}
                          style={{ width: '33.3%' }}
                        />
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            strength.score >= 2 ? 'bg-[#A15C07]' : 'bg-transparent'
                          }`}
                          style={{ width: '33.3%' }}
                        />
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            strength.score >= 3 ? 'bg-[#237A53]' : 'bg-transparent'
                          }`}
                          style={{ width: '33.3%' }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#17251E] dark:text-[#F0F4EE] mb-1">
                    Confirm new password
                  </label>
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-type password"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE5DA] dark:border-[#35443A] text-xs text-[#17251E] dark:text-[#F0F4EE] focus:outline-none focus:border-[#245B45] dark:focus:border-[#78A88B] focus:ring-1 focus:ring-[#245B45] bg-[#FFFFFF] dark:bg-[#151B18] transition-colors"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={loading}
                  variant="primary"
                  className="w-full py-3 rounded-full"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin mr-2" />
                      <span>Updating password...</span>
                    </>
                  ) : (
                    <span>Update Password</span>
                  )}
                </Button>

                <div className="pt-2 text-center">
                  <Link
                    to="/login"
                    className="text-xs text-[#5B6B60] dark:text-[#B2C0B5] hover:text-[#245B45] dark:hover:text-[#78A88B] hover:underline"
                  >
                    Return to Sign In
                  </Link>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ResetPasswordPage;
