/**
 * LAYER 1 — PRESENTATION ADMIN LOGIN PAGE
 * Direction: Modern Academic Security Design System
 * Efferd: @efferd/auth-2 patterns
 * 5 Brand Tokens: Linen (#F0ECE5), Obsidian (#111318), Gold (#C7A86B), Deep Green (#263B37), Sage (#7AA88E).
 * Typography: Sora (headings), Inter (UI), JetBrains Mono (codes).
 */

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield, Lock, Mail, ShieldAlert, Loader2, KeyRound } from 'lucide-react';
import { FacultyGuardLogo } from '../../components/common/FacultyGuardLogo.jsx';
import { ThemeToggle } from '../../components/common/ThemeToggle.jsx';
import { DecorIcon } from '../../components/common/DecorIcon.jsx';
import { useAuthStore } from '../../shared/store/authStore.js';
import { apiClient } from '../../shared/api/client.js';

export function AdminLoginPage() {
  const [email, setEmail] = useState('priya.banerjee@college.edu');
  const [password, setPassword] = useState('••••••••••••');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setLoading(true);

    try {
      const response = await apiClient.post('/auth/login', {
        email,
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
    <div className="min-h-screen bg-[#F0ECE5] dark:bg-[#111318] text-[#111318] dark:text-[#F0ECE5] flex flex-col justify-center transition-colors">
      <div className="w-full min-h-screen grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT SIDE: Admin Credentials Form */}
        <div className="relative lg:col-span-6 bg-[#FAF8F4] dark:bg-[#1B2026] flex flex-col justify-between p-8 sm:p-14 lg:p-20 border-r border-[#DDD8CE] dark:border-[#30383A]">
          <DecorIcon position="top-left" />
          <DecorIcon position="bottom-left" />

          <div>
            <div className="flex items-center justify-between">
              <Link to="/">
                <FacultyGuardLogo subtitle="Security Command Console" />
              </Link>
              <ThemeToggle variant="icon" />
            </div>

            <div className="mt-12 max-w-md">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#263B37] text-[#F0ECE5] text-[10px] font-mono font-bold uppercase tracking-wider mb-4 shadow-xs">
                <Shield className="w-3.5 h-3.5 text-[#C7A86B]" />
                <span>Registrar &amp; Security Officers</span>
              </div>

              <h1 className="font-heading text-3xl sm:text-4xl font-bold text-[#111318] dark:text-[#F0ECE5] tracking-tight">
                Security Command Console
              </h1>
              <p className="text-sm text-[#555D59] dark:text-[#BBB9B0] mt-2">
                Restricted access point for institutional administrators, forensic audit supervisors, and campus security staff.
              </p>

              {errorMessage && (
                <div className="mt-5 p-3.5 rounded-xl bg-[#FCE9E7] dark:bg-[#3A1A18] border border-[#B3261E]/30 text-xs font-semibold text-[#B3261E] dark:text-[#F87171] flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 flex-shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* ADMIN FORM */}
              <form onSubmit={handleSubmit} className="mt-8 space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-mono font-semibold uppercase tracking-wider text-[#555D59] dark:text-[#BBB9B0]">
                    Administrative Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#838780] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      placeholder="admin@college.edu"
                      className="w-full bg-[#FFFFFF] dark:bg-[#232A30] border border-[#DDD8CE] dark:border-[#30383A] text-[#111318] dark:text-[#F0ECE5] rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#263B37] dark:focus:ring-[#C7A86B]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-mono font-semibold uppercase tracking-wider text-[#555D59] dark:text-[#BBB9B0]">
                      Master Key / Password
                    </label>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#838780] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      placeholder="••••••••••••"
                      className="w-full bg-[#FFFFFF] dark:bg-[#232A30] border border-[#DDD8CE] dark:border-[#30383A] text-[#111318] dark:text-[#F0ECE5] rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#263B37] dark:focus:ring-[#C7A86B]"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 px-6 rounded-xl bg-[#263B37] hover:bg-[#1D302C] text-[#F0ECE5] text-sm font-semibold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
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
              </form>

              <div className="mt-8 pt-6 border-t border-[#DDD8CE] dark:border-[#30383A] text-center text-xs text-[#555D59] dark:text-[#BBB9B0]">
                Looking for faculty login?{' '}
                <Link to="/login" className="text-[#263B37] dark:text-[#7AA88E] font-semibold hover:underline">
                  Faculty portal
                </Link>
              </div>
            </div>
          </div>

          <div className="text-[11px] font-mono text-[#838780] dark:text-[#767E80] mt-10 flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 text-[#263B37] dark:text-[#7AA88E]" />
            <span>Cryptographic Session Logs Active</span>
          </div>
        </div>

        {/* RIGHT SIDE: Admin Security Telemetry */}
        <div className="hidden lg:flex lg:col-span-6 bg-[#E8E4DA] dark:bg-[#171B20] flex-col justify-between p-12 lg:p-20">
          <div className="max-w-md mx-auto w-full space-y-6">
            <div className="p-4 rounded-xl border border-[#DDD8CE] dark:border-[#30383A] bg-[#FAF8F4] dark:bg-[#1B2026] text-xs text-[#555D59] dark:text-[#BBB9B0] space-y-2">
              <div className="font-heading font-semibold text-xs text-[#111318] dark:text-[#F0ECE5] uppercase tracking-wider">
                Authorized Personnel Only
              </div>
              <p className="leading-relaxed">
                All administrative access is monitored in compliance with university audit statutes and FERPA regulations. Unauthenticated attempts are logged with client fingerprints.
              </p>
            </div>

            <div className="p-4 rounded-xl border border-[#DDD8CE] dark:border-[#30383A] bg-[#FAF8F4] dark:bg-[#1B2026] space-y-3">
              <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#555D59] dark:text-[#BBB9B0]">
                Active Campus Status
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-2.5 rounded-lg bg-[#FFFFFF] dark:bg-[#232A30] border border-[#DDD8CE] dark:border-[#30383A]">
                  <span className="text-[10px] text-[#838780] block font-mono">Monitored Depts</span>
                  <span className="text-base font-bold font-mono text-[#111318] dark:text-[#F0ECE5]">14</span>
                </div>
                <div className="p-2.5 rounded-lg bg-[#FFFFFF] dark:bg-[#232A30] border border-[#DDD8CE] dark:border-[#30383A]">
                  <span className="text-[10px] text-[#838780] block font-mono">Active Nodes</span>
                  <span className="text-base font-bold font-mono text-[#237A53] dark:text-[#4ADE80]">100% OK</span>
                </div>
              </div>
            </div>
          </div>

          <div className="text-[11px] font-mono text-[#838780] dark:text-[#767E80] text-center">
            FG Administrative Control Layer · Vault v2.4
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminLoginPage;
