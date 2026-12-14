/**
 * ADMIN LOGIN PAGE — Theme C (Warm Editorial: Olive, Sand & Terracotta)
 */

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield, Mail, ShieldAlert, Loader2, KeyRound, Fingerprint } from 'lucide-react';
import { FacultyGuardLogo } from '../../components/common/FacultyGuardLogo.jsx';
import { PasswordInput } from '../../components/common/PasswordInput.jsx';
import { DecorIcon } from '../../components/common/DecorIcon.jsx';
import { PasskeyModal } from '../../components/common/PasskeyModal.jsx';
import { useAuthStore } from '../../shared/store/authStore.js';
import { apiClient } from '../../shared/api/client.js';

export function AdminLoginPage() {
  const [email, setEmail] = useState('');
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
      setErrorMessage('Please enter your administrator email.');
      return;
    }

    if (!password) {
      setErrorMessage('Please enter your password.');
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
      if (user.role !== 'admin') {
        setErrorMessage('This account does not have administrator privileges.');
        return;
      }
      setAuth(user, accessToken);
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setErrorMessage(
        err.response?.data?.message || 'Unable to verify administrator credentials.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F1E8] text-[#353528] flex flex-col justify-between p-4 sm:p-6 selection:bg-[#E9EBDD]">
      <div className="max-w-5xl mx-auto w-full flex items-center justify-between pt-2">
        <Link to="/">
          <FacultyGuardLogo subtitle="Administration" />
        </Link>
        <Link to="/login" className="text-xs font-medium text-[#68744E] hover:underline">
          Faculty sign in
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
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#F6EAD8] text-[#8F5B1B] text-xs font-medium mb-3">
                <Shield className="w-3.5 h-3.5" />
                <span>Security Administration</span>
              </div>
              <h1 className="font-editorial text-3xl font-medium tracking-tight text-[#353528]">
                Administrator Sign In
              </h1>
              <p className="text-xs text-[#716F5C] mt-1.5 leading-relaxed">
                Sign in with your registrar or security administrator credentials.
              </p>
            </div>

            {errorMessage && (
              <div className="p-3.5 rounded-xl bg-[#FAEBE6] border border-[#C96A4B]/30 text-xs font-medium text-[#A84E32] flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 flex-shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="admin-email" className="block text-xs font-medium text-[#353528]">
                  Administrator email
                </label>
                <div className="relative">
                  <Mail
                    aria-hidden="true"
                    className="w-4 h-4 text-[#928A79] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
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
                    placeholder="priya.banerjee@college.edu"
                    className="w-full bg-[#FFFFFF] border border-[#E5DDD0] text-[#353528] rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#68744E]/15 focus:border-[#68744E] placeholder:text-[#928A79]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="admin-password" className="block text-xs font-medium text-[#353528]">
                  Password
                </label>

                <PasswordInput
                  id="admin-password"
                  name="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  disabled={loading}
                  autoComplete="current-password"
                  hasError={Boolean(errorMessage)}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-6 rounded-xl bg-[#68744E] hover:bg-[#56603F] text-white text-xs font-semibold transition-colors shadow-2xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <KeyRound className="w-4 h-4" />
                    <span>Sign In to Admin Console</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowPasskeyModal(true)}
                className="w-full py-2.5 px-4 rounded-xl border border-[#E5DDD0] bg-[#F9F6EF] hover:bg-[#E9EBDD] text-[#353528] text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Fingerprint className="w-4 h-4 text-[#68744E]" />
                <span>Sign in with Passkey / Phone</span>
              </button>
            </form>

            <div className="pt-4 border-t border-[#E5DDD0] text-center text-xs text-[#716F5C]">
              Looking for teacher access?{' '}
              <Link to="/login" className="text-[#68744E] font-semibold hover:underline">
                Faculty Sign In
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto w-full text-center pb-2 text-xs text-[#928A79]">
        Faculty Guard · Institutional Administration
      </div>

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
