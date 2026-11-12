/**
 * @efferd/header-2 — Institutional Enterprise Header
 * Clean, compact header with exact links:
 * - Faculty Guard logo
 * - Platform
 * - Security
 * - For Institutions
 * - Sign In
 * - Primary Action: "Access Vault"
 * Palette: Sage (#9CAF88), Off-White (#F7F5EF), Tomato (#E85D3F), Border (#DDE2D7).
 */

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, X, ArrowRight } from 'lucide-react';
import { FacultyGuardLogo } from '../common/FacultyGuardLogo.jsx';
import { ThemeToggle } from '../common/ThemeToggle.jsx';
import { cn } from '../../lib/utils.js';

export const publicNavLinks = [
  { label: 'Platform', href: '#platform' },
  { label: 'Security', href: '#security' },
  { label: 'For Institutions', href: '#for-institutions' },
];

export function EfferdHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleNavClick = (e, href) => {
    if (href.startsWith('#')) {
      e.preventDefault();
      const el = document.querySelector(href);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
      setMobileOpen(false);
    }
  };

  return (
    <header
      className={cn(
        'sticky top-0 z-50 w-full transition-all duration-300 ease-out px-4 py-3 max-w-6xl mx-auto',
        scrolled && 'md:top-2 md:max-w-4xl'
      )}
    >
      <div
        className={cn(
          'flex h-14 w-full items-center justify-between px-4 sm:px-6 rounded-2xl border transition-all duration-300',
          scrolled
            ? 'bg-[#FFFFFF]/95 dark:bg-[#30382F]/95 backdrop-blur-md border-[#DDE2D7] dark:border-[#424A40] shadow-xs'
            : 'bg-[#FFFFFF]/80 dark:bg-[#30382F]/80 backdrop-blur-xs border-[#DDE2D7]/70 dark:border-[#424A40]/70'
        )}
      >
        {/* LOGO */}
        <Link to="/" className="flex items-center gap-2 group">
          <FacultyGuardLogo subtitle="ACADEMIC VAULT" />
        </Link>

        {/* DESKTOP NAV */}
        <nav className="hidden md:flex items-center gap-1">
          {publicNavLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              onClick={(e) => handleNavClick(e, link.href)}
              className="px-3 py-1.5 text-xs font-medium text-[#536052] dark:text-[#CBD2C5] hover:text-[#242922] dark:hover:text-[#F7F5EF] rounded-lg transition-colors hover:bg-[#E9EDE4] dark:hover:bg-[#384237]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* ACTIONS */}
        <div className="hidden md:flex items-center gap-2.5">
          <ThemeToggle variant="icon" />

          <Link
            to="/login"
            className="px-3.5 py-1.5 text-xs font-medium text-[#242922] dark:text-[#F7F5EF] hover:bg-[#E9EDE4] dark:hover:bg-[#384237] rounded-lg transition-colors"
          >
            Sign In
          </Link>

          <Link
            to="/signup"
            className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-xl bg-[#9CAF88] hover:bg-[#8A9D76] text-[#242922] shadow-xs transition-all hover:translate-y-[-0.5px]"
          >
            <span>Access Vault</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* MOBILE TOGGLE */}
        <div className="flex md:hidden items-center gap-2">
          <ThemeToggle variant="icon" />
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 rounded-xl text-[#536052] dark:text-[#CBD2C5] hover:bg-[#E9EDE4] dark:hover:bg-[#384237]"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* MOBILE DRAWER */}
      {mobileOpen && (
        <div className="md:hidden mt-2 p-4 rounded-2xl bg-[#FFFFFF] dark:bg-[#30382F] border border-[#DDE2D7] dark:border-[#424A40] shadow-xl space-y-3">
          <div className="flex flex-col space-y-1">
            {publicNavLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={(e) => handleNavClick(e, link.href)}
                className="px-3 py-2 text-xs font-medium text-[#536052] dark:text-[#CBD2C5] hover:text-[#242922] dark:hover:text-[#F7F5EF] rounded-lg hover:bg-[#E9EDE4] dark:hover:bg-[#384237]"
              >
                {link.label}
              </a>
            ))}
          </div>

          <div className="pt-3 border-t border-[#DDE2D7] dark:border-[#424A40] flex flex-col gap-2">
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="w-full text-center py-2 text-xs font-medium text-[#242922] dark:text-[#F7F5EF] rounded-xl border border-[#DDE2D7] dark:border-[#424A40]"
            >
              Sign In
            </Link>
            <Link
              to="/signup"
              onClick={() => setMobileOpen(false)}
              className="w-full text-center py-2 text-xs font-semibold rounded-xl bg-[#9CAF88] text-[#242922]"
            >
              Access Vault
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

export default EfferdHeader;
