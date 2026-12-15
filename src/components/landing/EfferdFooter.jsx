/**
 * @efferd/footer-3 — Minimal Institutional Footer (Theme C)
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { FacultyGuardLogo } from '../common/FacultyGuardLogo.jsx';

export function EfferdFooter() {
  return (
    <footer className="relative w-full border-t border-[var(--ws-border)] bg-[var(--ws-surface)] pt-10 pb-8 px-4 sm:px-6 transition-colors duration-200">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-2 max-w-md">
            <FacultyGuardLogo />
            <p className="text-xs text-[var(--ws-text-secondary)] leading-relaxed">
              Academic document protection and clear access oversight for schools, faculties, and research institutions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[var(--ws-text-secondary)]">
            <a href="#platform" className="hover:text-[var(--ws-text)]">Platform</a>
            <a href="#security" className="hover:text-[var(--ws-text)]">Security</a>
            <Link to="/privacy-policy" className="hover:text-[var(--ws-text)]">Privacy Policy</Link>
            <Link to="/terms-and-conditions" className="hover:text-[var(--ws-text)]">Terms &amp; Conditions</Link>
            <Link to="/login" className="hover:text-[var(--ws-text)]">Faculty Sign In</Link>
            <Link to="/admin/login" className="hover:text-[var(--ws-text)]">Admin Console</Link>
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event('fg:open-cookie-settings'))}
              className="hover:text-[var(--ws-text)] underline-offset-2 hover:underline cursor-pointer"
            >
              Cookie Preferences
            </button>
          </div>
        </div>

        <div className="pt-5 border-t border-[var(--ws-border)] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--ws-text-muted)]">
          <div>© {new Date().getFullYear()} Faculty Guard</div>
          <div>Protected academic document workspace</div>
        </div>
      </div>
    </footer>
  );
}

export default EfferdFooter;
