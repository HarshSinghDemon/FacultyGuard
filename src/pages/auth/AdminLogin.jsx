/**
 * LAYER 1 — PRESENTATION ADMIN LOGIN PAGE
 * Direction: Modern Academic Security Design System (Efferd Auth-2 Pattern)
 * Restricted Access Point for Registrar & Institutional Security Command.
 * Palette: Sage (#9CAF88), Off-White (#F7F5EF), Tomato Red (#E85D3F), Ink (#242922).
 * Priority 1: Bug-free password input (clean empty initial state, keyboard input, paste, autofill, show/hide).
 */

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield, Mail, ShieldAlert, Loader2, KeyRound, Fingerprint } from 'lucide-react';
import { FacultyGuardLogo } from '../../components/common/FacultyGuardLogo.jsx';
import { ThemeToggle } from '../../components/common/ThemeToggle.jsx';
import { PasswordInput } from '../../components/common/PasswordInput.jsx';
import { DecorIcon } from '../../components/common/DecorIcon.jsx';
import { PasskeyModal } from '../../components/common/PasskeyModal.jsx';
import { useAuthStore } from '../../shared/store/authStore.js';
import { apiClient } from '../../shared/api/client.js';

export function AdminLoginPage() {
  const [email, setEmail] = useState('priya.banerjee@college.edu');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showPasskeyModal, setShowPasskeyModal] = useState(false);

  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!email.trim()) {
      setErrorMessage('Please enter your administrative email.');
      return;
    }

    if (!password) {
      setErrorMessage('Please enter your master password.');
      return;
    }

    setLoading(true);

    try {
      const response = await apiClient.post('/auth/login', {
        email: email.trim().toLowerCase(),
        password,
        role: 'admin',
      });

      const { user, accessToken } = response.data;
      setAuth(user, accessToken);
      navigate('/admin/dashboard');
    } catch (err) {
      console.error('Admin login error:', err);
      setErrorMessage(
        err.response?.data?.message || 'Unauthorized admin credentials. Access attempt has been recorded.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F5EF] dark:bg-[#20251F] text-[#242922] dark:text-[#F7F5EF] flex flex-col justify-between p-4 sm:p-6 transition-colors selection:bg-[#E9EDE4] selection:text-[#242922]">
      {/* TOP BAR */}
      <div className="max-w-5xl mx-auto w-full flex items-center justify-between pt-2">
        <Link to="/">
          <FacultyGuardLogo subtitle="Security Command Console" />
        </Link>
        <ThemeToggle variant="icon" />
      </div>

      {/* CENTER AUTHENTICATION CARD */}
      <div className="max-w-md w-full mx-auto my-8">
        <div className="relative border border-[#DDE2D7] dark:border-[#424A40] rounded-3xl bg-[#FFFFFF] dark:bg-[#30382F] p-7 sm:p-9 shadow-xs overflow-hidden">
          <DecorIcon position="top-left" />
          <DecorIcon position="top-right" />
          <DecorIcon position="bottom-left" />
          <DecorIcon position="bottom-right" />

          <div className="space-y-6">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#E9EDE4] dark:bg-[#272E26] text-[#536052] dark:text-[#CBD2C5] text-[10px] font-mono font-bold uppercase tracking-wider mb-3 border border-[#DDE2D7] dark:border-[#424A40]">
                <Shield className="w-3.5 h-3.5 text-[#E85D3F]" />
                <span>Registrar &amp; Security Officers</span>
              </div>
              <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#242922] dark:text-[#F7F5EF]">
                Command Console
              </h1>
              <p className="text-xs text-[#536052] dark:text-[#CBD2C5] mt-1.5 leading-relaxed">
                Restricted access point for institutional administrators, forensic audit supervisors, and campus security staff.
              </p>
            </div>

            {/* ERROR NOTIFICATION */}
            {errorMessage && (
              <div className="p-3.5 rounded-xl bg-[#FDF1EE] dark:bg-[#3E1E1B] border border-[#E85D3F]/40 text-xs font-semibold text-[#E85D3F] dark:text-[#F87171] flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 flex-shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* ADMIN FORM */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-email"
                  className="block text-xs font-mono font-semibold uppercase tracking-wider text-[#536052] dark:text-[#CBD2C5]"
                >
                  Administrative Email
                </label>
                <div className="relative">
                  <Mail
                    aria-hidden="true"
                    className="w-4 h-4 text-[#7D8678] dark:text-[#8E9888] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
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
                    placeholder="admin@college.edu"
                    className="w-full bg-[#FFFFFF] dark:bg-[#30382F] border border-[#DDE2D7] dark:border-[#424A40] text-[#242922] dark:text-[#F7F5EF] rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#9CAF88]/20 focus:border-[#9CAF88]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-mono font-semibold uppercase tracking-wider text-[#536052] dark:text-[#CBD2C5]"
                >
                  Master Key / Password
                </label>

                {/* PRIORITY 1: BUG-FREE PASSWORD INPUT */}
                <PasswordInput
                  id="admin-password"
                  name="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter administrator key"
                  required
                  disabled={loading}
                  autoComplete="current-password"
                  hasError={Boolean(errorMessage)}
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-6 rounded-xl bg-[#E85D3F] hover:bg-[#CF5037] text-white text-xs font-semibold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Verifying Clearance...</span>
                    </>
                  ) : (
                    <>
                      <KeyRound className="w-4 h-4" />
                      <span>Authorize Administrative Session</span>
                    </>
                  )}
                </button>
              </div>

              {/* PASSKEY / PHONE BIOMETRICS OPTION */}
              <div className="pt-2">
                <div className="relative flex items-center justify-center py-2">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-[#DFE4D9] dark:border-[#454D42]" />
                  </div>
                  <span className="relative bg-[#FFFFFF] dark:bg-[#30382F] px-3 text-[10px] font-mono text-[#838A7E] uppercase">
                    or biometric
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setShowPasskeyModal(true)}
                  className="w-full py-2.5 px-4 rounded-xl border border-[#DFE4D9] dark:border-[#454D42] bg-[#EEF1E9] dark:bg-[#282F26] hover:bg-[#E2ECE0] dark:hover:bg-[#344033] text-[#242922] dark:text-[#F7F5EF] text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Fingerprint className="w-4 h-4 text-[#9CAF88]" />
                  <span>Sign In with Passkey / Phone</span>
                </button>
              </div>
            </form>

            <div className="pt-4 border-t border-[#DDE2D7] dark:border-[#424A40] text-center text-xs text-[#536052] dark:text-[#CBD2C5]">
              Looking for faculty login?{' '}
              <Link to="/login" className="text-[#242922] dark:text-[#F7F5EF] font-semibold hover:underline">
                Faculty portal
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM FOOTER */}
      <div className="max-w-5xl mx-auto w-full text-center pb-2 text-[11px] font-mono text-[#7D8678] dark:text-[#8E9888]">
        Security Command Console · Campus Institutional Defense
      </div>

      {/* PASSKEY & PHONE BIOMETRICS MODAL */}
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
