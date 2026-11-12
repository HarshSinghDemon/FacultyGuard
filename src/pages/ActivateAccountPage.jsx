/**
 * LAYER 1 — PRESENTATION ACTIVATE ACCOUNT PAGE
 * Direction: Quiet Luxury × Academic Authority × Modern Enterprise SaaS
 * Palette: Deep Wine (#590907), Warm Sand (#C7A86B), Muted Sage (#7AA88E), Warm Ivory (#F0ECE5)
 */

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FacultyGuardLogo } from '../components/common/FacultyGuardLogo.jsx';
import { Button } from '../components/common/Button.jsx';
import { RiskMark } from '../components/common/RiskBadge.jsx';
import { ThemeToggle } from '../components/common/ThemeToggle.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { ShieldCheck, Lock, Sparkles, CheckCircle2 } from 'lucide-react';

export function ActivateAccountPage() {
  const navigate = useNavigate();
  const { login, showToast } = useAuth();

  const [name, setName] = useState('Ananya Roy');
  const [department, setDepartment] = useState('Physics');
  const [email, setEmail] = useState('ananya.roy@college.edu');
  const [inviteCode, setInviteCode] = useState('INV-PHYS-2026-9081');
  const [password, setPassword] = useState('');

  const alertsPreview = [
    { title: '41 exam papers opened in 6 minutes', sub: 'Prof. Rahul Sen, 10:42 am', score: 91, type: 'high' },
    { title: 'Possible impersonation email to the Registrar', sub: 'Sender posing as Prof. Imran Sheikh, 10:24 am', score: 74, type: 'high' },
    { title: 'Login from a new device', sub: 'Dr. Meera Nair, 10:37 am', score: 58, type: 'elevated' },
    { title: '1.8 GB of research files downloaded', sub: 'Dr. Sana Khan, 9:58 am', score: 47, type: 'elevated' }
  ];

  const handleActivate = (e) => {
    e.preventDefault();
    showToast('Account successfully activated with AES-256 keys generated');
    login(email, 'faculty').then(() => {
      navigate('/faculty');
    });
  };

  const getStrengthLevel = () => {
    if (!password) return 0;
    if (password.length < 6) return 1;
    if (password.length < 8) return 2;
    if (password.length < 12) return 3;
    return 4;
  };

  const strength = getStrengthLevel();

  return (
    <div className="min-h-screen bg-[#F0ECE5] dark:bg-[#111318] text-[#111318] dark:text-[#F5EDE3] flex items-center justify-center p-4 sm:p-6 lg:p-8 transition-colors">
      <div className="max-w-4xl w-full bg-[#FFFCF7] dark:bg-[#423933] rounded-3xl border border-[#DED8CF] dark:border-[#30383A] shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        
        {/* LEFT FORM */}
        <div className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-6">
              <Link to="/">
                <FacultyGuardLogo subtitle="Institutional Key Generation" />
              </Link>
              <ThemeToggle variant="icon" />
            </div>

            <div className="space-y-1 mb-6">
              <h1 className="font-heading font-bold text-3xl font-bold text-[#111318] dark:text-[#F5EDE3]">
                Activate Your Account
              </h1>
              <p className="text-sm text-[#555D59] dark:text-[#C5B8AA]">
                Accounts are provisioned by registrar invitation to protect university examination repositories.
              </p>
            </div>

            <form onSubmit={handleActivate} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#111318] dark:text-[#F5EDE3] mb-1">
                    Full name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ananya Roy"
                    className="w-full px-3 py-2 rounded-xl border border-[#DED8CF] dark:border-[#30383A] text-sm text-[#111318] dark:text-[#F5EDE3] focus:outline-none focus:border-[#590907] dark:focus:border-[#C7A86B] bg-[#F0ECE5]/50 dark:bg-[#1B2026]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#111318] dark:text-[#F5EDE3] mb-1">
                    Department
                  </label>
                  <input
                    type="text"
                    required
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="Physics"
                    className="w-full px-3 py-2 rounded-xl border border-[#DED8CF] dark:border-[#30383A] text-sm text-[#111318] dark:text-[#F5EDE3] focus:outline-none focus:border-[#590907] dark:focus:border-[#C7A86B] bg-[#F0ECE5]/50 dark:bg-[#1B2026]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111318] dark:text-[#F5EDE3] mb-1">
                  College institutional email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ananya.roy@college.edu"
                  className="w-full px-3 py-2 rounded-xl border border-[#DED8CF] dark:border-[#30383A] text-sm text-[#111318] dark:text-[#F5EDE3] focus:outline-none focus:border-[#590907] dark:focus:border-[#C7A86B] bg-[#F0ECE5]/50 dark:bg-[#1B2026]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111318] dark:text-[#F5EDE3] mb-1">
                  Institutional invitation code
                </label>
                <input
                  type="text"
                  required
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  placeholder="INV-PHYS-2026-9081"
                  className="w-full px-3 py-2 rounded-xl border border-[#DED8CF] dark:border-[#30383A] text-sm text-[#111318] dark:text-[#F5EDE3] font-mono focus:outline-none focus:border-[#590907] dark:focus:border-[#C7A86B] bg-[#F0ECE5]/50 dark:bg-[#1B2026]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111318] dark:text-[#F5EDE3] mb-1">
                  Create master passphrase
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create your password"
                  className="w-full px-3 py-2 rounded-xl border border-[#DED8CF] dark:border-[#30383A] text-sm text-[#111318] dark:text-[#F5EDE3] focus:outline-none focus:border-[#590907] dark:focus:border-[#C7A86B] bg-[#F0ECE5]/50 dark:bg-[#1B2026]"
                />

                {/* Password strength bar: Wine / Sand / Sage */}
                <div className="flex items-center gap-1.5 mt-2">
                  {[1, 2, 3, 4].map((step) => (
                    <div
                      key={step}
                      className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                        strength >= step
                          ? strength >= 3
                            ? 'bg-[#5D735C] dark:bg-[#7F997E]'
                            : strength === 2
                            ? 'bg-[#B47D42] dark:bg-[#D4A163]'
                            : 'bg-[#590907] dark:bg-[#C93B37]'
                          : 'bg-[#DED8CF] dark:bg-[#30383A]'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="pt-2">
                <Button type="submit" variant="primary" size="large" className="w-full">
                  Activate Faculty Vault
                </Button>
              </div>
            </form>
          </div>

          <div className="pt-6 border-t border-[#DED8CF] dark:border-[#30383A] text-center text-xs text-[#555D59] dark:text-[#C5B8AA]">
            Already active?{' '}
            <Link to="/login" className="text-[#590907] dark:text-[#C7A86B] font-semibold hover:underline">
              Log in directly
            </Link>
          </div>
        </div>

        {/* RIGHT PREVIEW */}
        <div className="hidden lg:flex lg:col-span-6 bg-[#F0ECE1] dark:bg-[#151110] p-8 sm:p-10 flex-col justify-between border-l border-[#DED8CF] dark:border-[#30383A]">
          <div className="space-y-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C7A86B]/40 text-[#590907] text-xs font-heading font-bold font-bold uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Zero-Trust Architecture</span>
              </div>
              <h3 className="font-heading font-bold text-2xl font-bold text-[#111318] dark:text-[#F5EDE3]">
                Autonomous Security Telemetry
              </h3>
              <p className="text-xs text-[#555D59] dark:text-[#C5B8AA] leading-relaxed">
                Faculty Guard runs continuous Isolation Forest algorithms to detect examination paper leaks and access spikes.
              </p>
            </div>

            <div className="space-y-2.5">
              {alertsPreview.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-[#FFFCF7] dark:bg-[#1B2026] border border-[#DED8CF] dark:border-[#30383A] flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0 pr-2">
                    <RiskMark type={item.type} />
                    <div className="truncate">
                      <div className="font-semibold text-[#111318] dark:text-[#F5EDE3] truncate">{item.title}</div>
                      <div className="text-[10px] text-[#555D59] dark:text-[#C5B8AA]">{item.sub}</div>
                    </div>
                  </div>
                  <span className="font-mono font-bold text-[#111318] dark:text-[#F5EDE3] flex-shrink-0">
                    {item.score}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="text-xs text-[#555D59] dark:text-[#C5B8AA] flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 text-[#590907] dark:text-[#C7A86B]" />
            <span>End-to-End Key Wrapping with WebCrypto Enclave</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ActivateAccountPage;
