/**
 * LAYER 1 — PRESENTATION LOGIN PAGE
 * Purpose: Authentication portal matching Screenshot 84 with React-Bits particle atmosphere.
 * Polish: Taste audit applied; animated soft gradient background + React-Bits ambient particles; 200ms page enter; crisp token alignment.
 */

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FacultyGuardLogo } from '../components/common/FacultyGuardLogo.jsx';
import { Button } from '../components/common/Button.jsx';
import { RiskMark } from '../components/common/RiskBadge.jsx';
import { Particles } from '../components/react-bits/Particles.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { motion } from 'motion/react';

export function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState('ananya.roy@college.edu');
  const [password, setPassword] = useState('••••••••••••');
  const [keepLoggedIn, setKeepLoggedIn] = useState(true);
  const [selectedRole, setSelectedRole] = useState('faculty');
  const [isLoading, setIsLoading] = useState(false);

  const alertsPreview = [
    { title: '41 exam papers opened in 6 minutes', sub: 'Prof. Rahul Sen, 10:42 am', score: 91, type: 'high' },
    { title: 'Possible impersonation email to the Registrar', sub: 'Sender posing as Prof. Imran Sheikh, 10:24 am', score: 74, type: 'high' },
    { title: 'Login from a new device', sub: 'Dr. Meera Nair, 10:37 am', score: 58, type: 'elevated' },
    { title: '1.8 GB of research files downloaded', sub: 'Dr. Sana Khan, 9:58 am', score: 47, type: 'elevated' }
  ];

  const handleSubmit = async (e) => {
    e?.preventDefault();
    setIsLoading(true);
    try {
      const user = await login(email, selectedRole);
      if (user?.role === 'admin') {
        navigate('/admin/alerts');
      } else {
        navigate('/faculty');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickDemo = (role, userEmail) => {
    setEmail(userEmail);
    setSelectedRole(role);
    login(userEmail, role).then((user) => {
      navigate(user?.role === 'admin' ? '/admin/alerts' : '/faculty');
    });
  };

  return (
    <div className="relative min-h-screen animate-subtle-gradient flex items-center justify-center p-4 sm:p-6 lg:p-8 overflow-hidden">
      {/* React-Bits Ambient Particle Layer */}
      <Particles particleCount={24} particleColor="#C12E45" minRadius={1} maxRadius={2.2} minSpeed={0.1} maxSpeed={0.35} />

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
        className="relative z-10 max-w-4xl w-full bg-white rounded-3xl border border-[#E5E7EB] shadow-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12"
      >
        {/* LEFT COLUMN: LOGIN FORM */}
        <div className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-between">
          <div>
            <div className="mb-6">
              <Link to="/">
                <FacultyGuardLogo />
              </Link>
            </div>

            <div className="space-y-1 mb-8">
              <h1 className="font-heading font-bold text-3xl font-bold text-[#1F2937]">Welcome back</h1>
              <p className="text-sm text-[#6B7280]">
                Log in with your college account. You will see the pages for your role.
              </p>
            </div>

            {/* Quick Demo Switcher */}
            <div className="mb-6 p-2.5 bg-[#F9F9F7] border border-[#E5E7EB] rounded-xl text-xs space-y-1.5">
              <div className="text-[11px] font-semibold text-[#6B7280] uppercase tracking-wider">
                Quick 1-Click Login
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleQuickDemo('faculty', 'ananya.roy@college.edu')}
                  className={`flex-1 py-1.5 px-2 rounded-lg font-medium border text-center transition-all ${
                    selectedRole === 'faculty'
                      ? 'bg-[#C12E45] text-white border-[#C12E45]'
                      : 'bg-white text-[#374151] border-[#E5E7EB] hover:bg-stone-50'
                  }`}
                >
                  Faculty (Dr. Roy)
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickDemo('admin', 'priya.banerjee@college.edu')}
                  className={`flex-1 py-1.5 px-2 rounded-lg font-medium border text-center transition-all ${
                    selectedRole === 'admin'
                      ? 'bg-[#C12E45] text-white border-[#C12E45]'
                      : 'bg-white text-[#374151] border-[#E5E7EB] hover:bg-stone-50'
                  }`}
                >
                  Admin (Registrar)
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                  College email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@college.edu"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm text-[#1F2937] placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#C12E45]/20 focus:border-[#C12E45] transition-all bg-[#F9F9F7]/50"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm text-[#1F2937] placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#C12E45]/20 focus:border-[#C12E45] transition-all bg-[#F9F9F7]/50"
                />
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <label className="flex items-center gap-2 text-[#4B5563] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={keepLoggedIn}
                    onChange={(e) => setKeepLoggedIn(e.target.checked)}
                    className="rounded border-[#E5E7EB] text-[#C12E45] focus:ring-[#C12E45]/20 accent-[#C12E45]"
                  />
                  Keep me logged in
                </label>
                <button type="button" className="text-[#C12E45] hover:underline font-medium">
                  Forgot password?
                </button>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="large"
                disabled={isLoading}
                className="w-full py-3 mt-2 font-semibold"
              >
                {isLoading ? 'Authenticating...' : 'Log in'}
              </Button>
            </form>
          </div>

          <div className="pt-6 text-center text-xs text-[#6B7280] space-y-2">
            <p>Sessions end automatically when you are inactive.</p>
            <p>
              Have an invite?{' '}
              <Link to="/activate" className="text-[#C12E45] font-semibold hover:underline">
                Activate your account
              </Link>
            </p>
          </div>
        </div>

        {/* RIGHT COLUMN: BRAND PREVIEW PANE */}
        <div className="lg:col-span-6 bg-[#FDF2F4] p-8 sm:p-10 flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-[#E5E7EB]/80">
          <div className="space-y-3.5">
            {alertsPreview.map((item, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.22, delay: idx * 0.05 }}
                className="flex items-center justify-between p-3 rounded-xl bg-white/80 backdrop-blur-xs border border-white/90 shadow-xs hover:shadow-sm transition-shadow"
              >
                <div className="flex items-start gap-2.5">
                  <div className="mt-1 flex-shrink-0">
                    <RiskMark type={item.type} />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-[#1F2937] leading-tight">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-[#6B7280] mt-0.5">
                      {item.sub}
                    </div>
                  </div>
                </div>
                <span className="font-heading font-bold font-bold text-sm text-[#1F2937] pl-3">
                  {item.score}
                </span>
              </motion.div>
            ))}
          </div>

          <div className="pt-8 space-y-2">
            <h2 className="font-heading font-bold text-2xl sm:text-3xl font-bold text-[#1F2937] leading-tight">
              Every action on an exam paper is recorded, and unusual ones are flagged.
            </h2>
            <p className="text-xs text-[#6B7280] font-medium">
              What administrators see
            </p>
          </div>
        </div>

      </motion.div>
    </div>
  );
}
