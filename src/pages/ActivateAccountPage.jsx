/**
 * ACCOUNT ACTIVATION PAGE — Theme C (Warm Editorial)
 * Invitation-based activation form aligned with Faculty Guard light-first design.
 */

import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { FacultyGuardLogo } from '../components/common/FacultyGuardLogo.jsx';
import { ThemeToggle } from '../components/common/ThemeToggle.jsx';
import { PasswordInput } from '../components/common/PasswordInput.jsx';
import { Button } from '../components/common/Button.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { ShieldCheck, CheckCircle2 } from 'lucide-react';

export function ActivateAccountPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { showToast } = useAuth();

  const [name, setName] = useState(searchParams.get('name') || '');
  const [department, setDepartment] = useState(searchParams.get('dept') || '');
  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [inviteCode, setInviteCode] = useState(searchParams.get('code') || '');
  const [password, setPassword] = useState('');

  const handleActivate = (e) => {
    e.preventDefault();
    showToast('Continue creating your account with your invitation details.');
    navigate(`/signup?email=${encodeURIComponent(email)}&name=${encodeURIComponent(name)}`, { replace: true });
  };

  return (
    <div className="min-h-screen bg-[var(--ws-bg)] text-[var(--ws-text)] flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="max-w-3xl w-full bg-[var(--ws-surface)] rounded-3xl border border-[var(--ws-border)] shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-7 p-8 sm:p-10 space-y-6">
          <div className="flex items-center justify-between gap-3">
            <Link to="/">
              <FacultyGuardLogo />
            </Link>
            <div className="flex items-center gap-3">
              <ThemeToggle variant="icon" />
              <Link to="/login" className="text-xs font-medium text-[var(--ws-accent)] hover:underline">
                Sign In
              </Link>
            </div>
          </div>

          <div className="space-y-1">
            <h1 className="font-editorial text-3xl font-medium text-[var(--ws-text)]">
              Activate your invitation
            </h1>
            <p className="text-sm text-[var(--ws-text-secondary)]">
              Enter your institutional email and invitation code to finish setting up Faculty Guard.
            </p>
          </div>

          <form onSubmit={handleActivate} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-[var(--ws-text)] mb-1">Full name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Dr. Ananya Roy"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] text-sm text-[var(--ws-text)] focus:outline-none focus:border-[var(--ws-accent)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--ws-text)] mb-1">Department</label>
                <input
                  type="text"
                  required
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="Physics"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] text-sm text-[var(--ws-text)] focus:outline-none focus:border-[var(--ws-accent)]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--ws-text)] mb-1">Institutional email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@institution.edu"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] text-sm text-[var(--ws-text)] focus:outline-none focus:border-[var(--ws-accent)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--ws-text)] mb-1">Invitation code</label>
              <input
                type="text"
                required
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                placeholder="INV-2026-..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] text-sm font-mono text-[var(--ws-text)] focus:outline-none focus:border-[var(--ws-accent)]"
              />
            </div>

            <PasswordInput
              id="activate-password"
              name="password"
              label="Choose a password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              autoComplete="new-password"
              required
            />

            <Button type="submit" variant="primary" className="w-full">
              Continue activation
            </Button>
          </form>
        </div>

        <div className="lg:col-span-5 bg-[var(--ws-surface-alt)] border-t lg:border-t-0 lg:border-l border-[var(--ws-border)] p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="w-10 h-10 rounded-xl bg-[var(--ws-accent-subtle)] text-[var(--ws-accent)] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h2 className="font-editorial text-2xl font-medium text-[var(--ws-text)]">
              Protected department access
            </h2>
            <p className="text-xs text-[var(--ws-text-secondary)] leading-relaxed">
              Every activated faculty account is verified by email and scoped strictly to your academic department.
            </p>
          </div>

          <div className="space-y-2.5 text-xs text-[var(--ws-text-secondary)]">
            {[
              'Encrypted private storage for academic papers',
              'Plain-language notifications when files are opened',
              'Quick permission controls per colleague',
            ].map((item, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[var(--ws-accent)] flex-shrink-0 mt-0.5" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
