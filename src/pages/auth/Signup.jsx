/**
 * LAYER 1 — PRESENTATION FACULTY SIGNUP PAGE
 * Direction: Modern Academic Security Design System (Efferd Auth-2 Pattern)
 * Palette: Sage (#9CAF88), Off-White (#F7F5EF), Tomato Red (#E85D3F), Ink (#242922).
 * Priority 1: 100% Functional Password and Confirm Password inputs.
 * Real Firebase Web SDK Account Creation + Email Verification Dispatch.
 */

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Building, ArrowRight, ShieldCheck, AlertCircle, Loader2, Fingerprint, Smartphone, KeyRound } from 'lucide-react';
import { FacultyGuardLogo } from '../../components/common/FacultyGuardLogo.jsx';
import { ThemeToggle } from '../../components/common/ThemeToggle.jsx';
import { PasswordInput } from '../../components/common/PasswordInput.jsx';
import { DecorIcon } from '../../components/common/DecorIcon.jsx';
import { PasskeyModal } from '../../components/common/PasskeyModal.jsx';
import { apiClient } from '../../shared/api/client.js';
import {
  auth,
  createUserWithEmailAndPassword,
  updateProfile,
  sendEmailVerification,
  getVerificationActionCodeSettings,
} from '../../shared/firebase/config.js';

export function SignupPage() {
  const [fullName, setFullName] = useState('');
  const [department, setDepartment] = useState('Physics');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showPasskeyPrompt, setShowPasskeyPrompt] = useState(false);
  const [showPasskeyModal, setShowPasskeyModal] = useState(false);
  const [createdEmail, setCreatedEmail] = useState('');

  const navigate = useNavigate();

  const calculateStrength = (pwd) => {
    if (!pwd) return { label: 'Empty', score: 0 };
    if (pwd.length < 6) return { label: 'Weak', score: 1 };
    if (pwd.length < 10 || !/[A-Z]/.test(pwd) || !/[0-9]/.test(pwd)) {
      return { label: 'Fair', score: 2 };
    }
    return { label: 'Strong', score: 3 };
  };

  const strength = calculateStrength(password);

  const handleSignupSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!fullName.trim()) {
      setErrorMessage('Please enter your full name.');
      return;
    }

    const targetEmail = (email || '').trim().toLowerCase();
    if (!targetEmail || !targetEmail.includes('@')) {
      setErrorMessage('Please enter a valid institutional email address.');
      return;
    }

    if (!password) {
      setErrorMessage('Please create a secure password.');
      return;
    }

    if (password.length < 8) {
      setErrorMessage('Password must be at least 8 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match. Please re-type your confirm password.');
      return;
    }

    setLoading(true);

    try {
      let createdUser = null;

      // 1. Create account with Firebase Web SDK
      if (auth) {
        const userCredential = await createUserWithEmailAndPassword(auth, targetEmail, password);
        createdUser = userCredential.user;

        if (fullName) {
          try {
            await updateProfile(createdUser, { displayName: fullName.trim() });
          } catch (profileErr) {
            console.warn('Profile name update:', profileErr.message);
          }
        }

        const actionCodeSettings = getVerificationActionCodeSettings(targetEmail);
        await sendEmailVerification(createdUser, actionCodeSettings);
      }

      // 2. Synchronize to backend database / in-memory store
      try {
        await apiClient.post('/auth/register-sync', {
          email: targetEmail,
          name: fullName.trim() || targetEmail.split('@')[0],
          department,
          uid: createdUser?.uid || `usr_${Date.now()}`,
          role: 'faculty',
        });
      } catch (syncErr) {
        console.warn('Backend sync warning:', syncErr.message);
      }

      // 3. Prompt user for Phone Passkey setup or proceed to verification
      setCreatedEmail(targetEmail);
      setShowPasskeyPrompt(true);
    } catch (err) {
      console.error('Registration error:', err);
      let friendly = 'Account registration could not be completed. Please try again.';
      if (err.code === 'auth/email-already-in-use') {
        friendly = 'An account with this institutional address already exists. Please sign in instead.';
      } else if (err.code === 'auth/invalid-email') {
        friendly = 'Institutional email format is invalid. Please check and try again.';
      } else if (err.code === 'auth/weak-password') {
        friendly = 'Chosen password does not meet institutional security standards.';
      } else if (err.code === 'auth/too-many-requests') {
        friendly = 'Rate limit reached. Please wait a moment before requesting another account.';
      } else if (err.response?.data?.message) {
        friendly = err.response.data.message;
      } else if (err.message) {
        friendly = err.message.replace('Firebase: ', '');
      }
      setErrorMessage(friendly);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F5EF] dark:bg-[#20251F] text-[#242922] dark:text-[#F7F5EF] flex flex-col justify-between p-4 sm:p-6 transition-colors selection:bg-[#E9EDE4] selection:text-[#242922]">
      {/* TOP BAR */}
      <div className="max-w-5xl mx-auto w-full flex items-center justify-between pt-2">
        <Link to="/">
          <FacultyGuardLogo subtitle="Faculty Onboarding" />
        </Link>
        <ThemeToggle variant="icon" />
      </div>

      {/* CENTER AUTHENTICATION CARD (@efferd/auth-2) */}
      <div className="max-w-md w-full mx-auto my-6 sm:my-8">
        <div className="relative border border-[#DDE2D7] dark:border-[#424A40] rounded-3xl bg-[#FFFFFF] dark:bg-[#30382F] p-7 sm:p-9 shadow-xs overflow-hidden">
          <DecorIcon position="top-left" />
          <DecorIcon position="top-right" />
          <DecorIcon position="bottom-left" />
          <DecorIcon position="bottom-right" />

          <div className="space-y-5">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#E9EDE4] dark:bg-[#272E26] text-[#536052] dark:text-[#CBD2C5] text-[10px] font-mono font-bold uppercase tracking-wider mb-2.5 border border-[#DDE2D7] dark:border-[#424A40]">
                <Building className="w-3.5 h-3.5 text-[#9CAF88]" />
                <span>Institutional Registry</span>
              </div>
              <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#242922] dark:text-[#F7F5EF]">
                Request Vault Access
              </h1>
              <p className="text-xs text-[#536052] dark:text-[#CBD2C5] mt-1 leading-relaxed">
                Create your faculty credentials to secure examinations, course notes, and research documents.
              </p>
            </div>

            {/* ERROR NOTIFICATION */}
            {errorMessage && (
              <div className="p-3 rounded-xl bg-[#FDF1EE] dark:bg-[#3E1E1B] border border-[#E85D3F]/40 text-[#E85D3F] dark:text-[#F87171] text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span className="leading-snug">{errorMessage}</span>
              </div>
            )}

            {/* SIGN UP FORM */}
            <form onSubmit={handleSignupSubmit} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="signup-name" className="block text-xs font-semibold text-[#242922] dark:text-[#F7F5EF]">
                    Full name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#7D8678] dark:text-[#8E9888] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="signup-name"
                      name="name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Prof. Ananya Roy"
                      disabled={loading}
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#DDE2D7] dark:border-[#424A40] bg-[#FFFFFF] dark:bg-[#30382F] text-xs text-[#242922] dark:text-[#F7F5EF] focus:outline-none focus:border-[#9CAF88] focus:ring-1 focus:ring-[#9CAF88]"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label htmlFor="signup-dept" className="block text-xs font-semibold text-[#242922] dark:text-[#F7F5EF]">
                    Department
                  </label>
                  <select
                    id="signup-dept"
                    name="department"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    disabled={loading}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE2D7] dark:border-[#424A40] bg-[#FFFFFF] dark:bg-[#30382F] text-xs text-[#242922] dark:text-[#F7F5EF] focus:outline-none focus:border-[#9CAF88] focus:ring-1 focus:ring-[#9CAF88]"
                  >
                    <option value="Physics">Physics</option>
                    <option value="Chemistry">Chemistry</option>
                    <option value="Mathematics">Mathematics</option>
                    <option value="Computer Science">Computer Science</option>
                    <option value="English">English</option>
                    <option value="Biology">Biology</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="signup-email" className="block text-xs font-semibold text-[#242922] dark:text-[#F7F5EF]">
                  Institutional email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#7D8678] dark:text-[#8E9888] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="signup-email"
                    name="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="faculty@college.edu"
                    autoComplete="email"
                    disabled={loading}
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#DDE2D7] dark:border-[#424A40] bg-[#FFFFFF] dark:bg-[#30382F] text-xs text-[#242922] dark:text-[#F7F5EF] focus:outline-none focus:border-[#9CAF88] focus:ring-1 focus:ring-[#9CAF88]"
                  />
                </div>
              </div>

              {/* PRIORITY 1: FULLY WORKING PASSWORD INPUT */}
              <div className="space-y-1">
                <label htmlFor="signup-password" className="block text-xs font-semibold text-[#242922] dark:text-[#F7F5EF]">
                  Password
                </label>
                <PasswordInput
                  id="signup-password"
                  name="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create password (min 8 chars)"
                  required
                  disabled={loading}
                  autoComplete="new-password"
                />

                {/* Minimal 3-Bar Strength Indicator */}
                {password && (
                  <div className="pt-1 space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-[#536052] dark:text-[#CBD2C5]">
                      <span>Strength</span>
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

              {/* PRIORITY 1: FULLY WORKING CONFIRM PASSWORD INPUT */}
              <div className="space-y-1">
                <label htmlFor="signup-confirm-password" className="block text-xs font-semibold text-[#242922] dark:text-[#F7F5EF]">
                  Confirm password
                </label>
                <PasswordInput
                  id="signup-confirm-password"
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
                  className="w-full py-3 px-6 rounded-xl bg-[#E85D3F] hover:bg-[#CF5037] text-white font-semibold text-xs shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Creating Faculty Account...</span>
                    </>
                  ) : (
                    <>
                      <span>Complete Registration</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>

            <div className="pt-3 border-t border-[#DFE4D9] dark:border-[#454D42] text-center text-xs text-[#536052] dark:text-[#CBD2C5]">
              Already registered?{' '}
              <Link to="/login" className="text-[#242922] dark:text-[#F7F5EF] font-semibold hover:underline">
                Sign in directly
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM FOOTER */}
      <div className="max-w-5xl mx-auto w-full text-center pb-2 text-[11px] font-mono text-[#7D8678] dark:text-[#8E9888]">
        Faculty Guard Academic Security · Automated Institutional Directory Verification
      </div>

      {/* POST-SIGNUP PASSKEY ENROLLMENT PROMPT */}
      {showPasskeyPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#20251F]/60 backdrop-blur-xs animate-in fade-in-50">
          <div className="w-full max-w-md bg-white dark:bg-[#30382F] rounded-2xl border border-[#DFE4D9] dark:border-[#454D42] shadow-xl p-6 sm:p-7 space-y-5 text-center">
            <div className="w-14 h-14 rounded-2xl bg-[#EEF1E9] dark:bg-[#282F26] flex items-center justify-center text-[#9CAF88] mx-auto border border-[#DFE4D9] dark:border-[#454D42]">
              <Fingerprint className="w-7 h-7 text-[#9CAF88]" />
            </div>

            <div className="space-y-1.5">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#9CAF88]">
                ACCOUNT CREATED
              </span>
              <h2 className="font-serif text-2xl font-bold text-[#242922] dark:text-[#F7F5EF]">
                Set Up Phone Passkey
              </h2>
              <p className="text-xs text-[#536052] dark:text-[#D1D6CA] leading-relaxed max-w-sm mx-auto">
                Scan a QR code from your phone camera to pair it as a biometric passkey. In the future, you can sign in instantly using Face ID or fingerprint without typing a password.
              </p>
            </div>

            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowPasskeyPrompt(false);
                  setShowPasskeyModal(true);
                }}
                className="w-full py-3 px-5 rounded-xl bg-[#E85D3F] hover:bg-[#CF5037] text-white text-xs font-semibold shadow-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Smartphone className="w-4 h-4" />
                <span>Scan with Phone Camera</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowPasskeyPrompt(false);
                  navigate(`/verify-email?email=${encodeURIComponent(createdEmail)}&sent=true`);
                }}
                className="w-full py-2.5 px-4 rounded-xl border border-[#DFE4D9] dark:border-[#454D42] bg-[#EEF1E9] dark:bg-[#282F26] text-[#536052] dark:text-[#D1D6CA] hover:text-[#242922] text-xs font-medium cursor-pointer transition-colors"
              >
                Skip for now &amp; verify email
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WEBAUTHN & PHONE QR MODAL */}
      <PasskeyModal
        isOpen={showPasskeyModal}
        onClose={() => {
          setShowPasskeyModal(false);
          navigate(`/verify-email?email=${encodeURIComponent(createdEmail)}&sent=true`);
        }}
        mode="register"
        userEmail={createdEmail}
        onSuccess={() => {
          navigate(`/verify-email?email=${encodeURIComponent(createdEmail)}&sent=true&passkey=ready`);
        }}
      />
    </div>
  );
}

export default SignupPage;
