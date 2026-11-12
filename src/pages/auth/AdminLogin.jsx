/**
 * LAYER 1 — PRESENTATION ADMIN LOGIN PAGE
 * Direction: Institutional Intelligence Aesthetic
 * Light Theme (Default): Canvas (#F5F7F3), Sidebar (#EAF0E7), Card (#FFFFFF), Forest Green (#245B45), Border (#DCE5DA), Primary Text (#17251E).
 * Dark Theme: Dark Canvas (#151B18), Card (#222E27), Border (#35443A), Light Text (#F0F4EE).
 */

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield, Lock, Mail, ShieldAlert, Loader2, KeyRound } from 'lucide-react';
import { FacultyGuardLogo } from '../../components/common/FacultyGuardLogo.jsx';
import { ThemeToggle } from '../../components/common/ThemeToggle.jsx';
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
    <div className="min-h-screen bg-[#F5F7F3] dark:bg-[#151B18] text-[#17251E] dark:text-[#F0F4EE] flex flex-col justify-center transition-colors">
      <div className="w-full min-h-screen grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT SIDE: Admin Credentials Form */}
        <div className="lg:col-span-6 bg-[#FFFFFF] dark:bg-[#222E27] flex flex-col justify-between p-8 sm:p-14 lg:p-20 border-r border-[#DCE5DA] dark:border-[#35443A]">
          <div>
            <div className="flex items-center justify-between">
              <Link to="/">
                <FacultyGuardLogo subtitle="Security Command Console" />
              </Link>
              <ThemeToggle variant="icon" />
            </div>

            <div className="mt-12 max-w-md">
              {/* Distinct Admin Badge */}
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#245B45] text-white dark:bg-[#78A88B] dark:text-[#151B18] text-xs font-serif font-bold uppercase tracking-wider mb-4 shadow-xs border border-transparent">
                <Shield className="w-3.5 h-3.5" />
                <span>Registrar &amp; IT Security Officers</span>
              </div>

              <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#17251E] dark:text-[#F0F4EE] tracking-tight">
                Security Command Console
              </h1>
              <p className="text-sm text-[#5B6B60] dark:text-[#B2C0B5] mt-2">
                Restricted access point for institutional administrators, forensic audit supervisors, and registrar staff.
              </p>

              {errorMessage && (
                <div className="mt-5 p-3.5 rounded-xl bg-[#FCE9E7] dark:bg-[#3A1A18] border border-[#B3261E]/30 text-xs font-semibold text-[#B3261E] dark:text-[#F87171] flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 flex-shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-8 space-y-5">
                <div>
                  <label className="block text-xs font-semibold text-[#17251E] dark:text-[#F0F4EE] mb-1.5">
                    Administrator institutional email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#5B6B60] dark:text-[#B2C0B5] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@college.edu"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#DCE5DA] dark:border-[#35443A] text-sm text-[#17251E] dark:text-[#F0F4EE] focus:outline-none focus:border-[#245B45] bg-[#F5F7F3] dark:bg-[#151B18]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#17251E] dark:text-[#F0F4EE] mb-1.5">
                    Master key passphrase
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#5B6B60] dark:text-[#B2C0B5] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#DCE5DA] dark:border-[#35443A] text-sm text-[#17251E] dark:text-[#F0F4EE] focus:outline-none focus:border-[#245B45] bg-[#F5F7F3] dark:bg-[#151B18]"
                    />
                  </div>
                </div>

                <div className="p-3.5 bg-[#F5F7F3] dark:bg-[#151B18] rounded-xl border border-[#DCE5DA] dark:border-[#35443A] text-[0.75rem] text-[#5B6B60] dark:text-[#B2C0B5] flex items-start gap-2.5">
                  <KeyRound className="w-4 h-4 text-[#245B45] dark:text-[#78A88B] flex-shrink-0 mt-0.5" />
                  <span>
                    Administrative sessions enforce hardware-isolated token issuance, multi-tenant directory boundary validation, and automated inactivity timeout.
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-4 rounded-full bg-[#245B45] hover:bg-[#194735] dark:bg-[#78A88B] dark:hover:bg-[#91B99F] text-white dark:text-[#151B18] text-sm font-semibold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Verifying clearance...</span>
                    </>
                  ) : (
                    <span>Enter Security Command Console</span>
                  )}
                </button>
              </form>

              <div className="mt-8 pt-6 border-t border-[#DCE5DA] dark:border-[#35443A] text-center">
                <p className="text-xs text-[#5B6B60] dark:text-[#B2C0B5]">
                  Standard educator clearance?{' '}
                  <Link to="/login" className="text-[#245B45] dark:text-[#78A88B] font-semibold hover:underline">
                    Faculty portal
                  </Link>
                </p>
              </div>
            </div>
          </div>

          <div className="text-[0.75rem] text-[#87948A] dark:text-[#849489] mt-10">
            Faculty Guard Security Architecture · Tier 4 Hardened Enclave
          </div>
        </div>

        {/* RIGHT SIDE: Administrative Telemetry & Overview */}
        <div className="hidden lg:flex lg:col-span-6 bg-[#EAF0E7] dark:bg-[#1C2721] text-[#17251E] dark:text-[#F0F4EE] flex-col justify-between p-12 lg:p-20 relative overflow-hidden">
          <div className="max-w-md mx-auto w-full space-y-8">
            <div className="space-y-3">
              <span className="text-xs font-mono uppercase tracking-widest text-[#245B45] dark:text-[#78A88B] font-semibold">
                System Enclave 01 Active
              </span>
              <h2 className="font-serif text-3xl font-bold leading-tight">
                Campus-Wide Examination Guard Telemetry
              </h2>
              <p className="text-xs text-[#5B6B60] dark:text-[#B2C0B5] leading-relaxed">
                Autonomous real-time anomaly detection across department repositories, file access bursts, and impersonation email threats.
              </p>
            </div>

            <div className="bg-[#FFFFFF] dark:bg-[#222E27] rounded-2xl p-6 border border-[#DCE5DA] dark:border-[#35443A] shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#DCE5DA] dark:border-[#35443A]">
                <span className="text-xs font-semibold text-[#245B45] dark:text-[#78A88B] uppercase tracking-wider">
                  Active Security Enclaves
                </span>
                <span className="text-[10px] font-mono text-[#237A53] dark:text-[#4ADE80] font-bold">OPTIMAL</span>
              </div>
              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between py-1 border-b border-[#DCE5DA]/40 dark:border-[#35443A]">
                  <span className="text-[#5B6B60] dark:text-[#B2C0B5]">Access Pattern Engine</span>
                  <span className="font-mono text-[#245B45] dark:text-[#78A88B] font-semibold">Calibrated</span>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-[#DCE5DA]/40 dark:border-[#35443A]">
                  <span className="text-[#5B6B60] dark:text-[#B2C0B5]">Activity Burst Detector</span>
                  <span className="font-mono text-[#245B45] dark:text-[#78A88B] font-semibold">5 events / 10 min</span>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-[#DCE5DA]/40 dark:border-[#35443A]">
                  <span className="text-[#5B6B60] dark:text-[#B2C0B5]">Impersonation Classifier</span>
                  <span className="font-mono text-[#245B45] dark:text-[#78A88B] font-semibold">SPF/DKIM/Headers</span>
                </div>
                <div className="flex items-center justify-between py-1">
                  <span className="text-[#5B6B60] dark:text-[#B2C0B5]">SHAP Explanations</span>
                  <span className="font-mono text-[#237A53] dark:text-[#4ADE80] font-bold">Enabled</span>
                </div>
              </div>
            </div>
          </div>

          <div className="text-center text-xs text-[#5B6B60] dark:text-[#B2C0B5]">
            Strict Audit Logging Enforced · All Session IP Addresses Recorded
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminLoginPage;
