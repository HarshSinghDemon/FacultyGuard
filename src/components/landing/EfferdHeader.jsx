/**
 * @efferd/header-2 — Institutional Enterprise Header
 * Soft Botanical Enterprise · Sage × Warm Ivory × Tomato
 * - Faculty Guard wordmark in editorial serif
 * - Compact navigation: Platform, Security, Institutions
 * - Sign In as quiet secondary link
 * - One restrained tomato-red primary CTA ("Explore Vault")
 */

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X, ArrowRight } from 'lucide-react';
import { FacultyGuardLogo } from '../common/FacultyGuardLogo.jsx';
import { ThemeToggle } from '../common/ThemeToggle.jsx';
import { cn } from '../../lib/utils.js';

export const publicNavLinks = [
  { label: 'Platform', href: '#platform' },
  { label: 'Security', href: '#security' },
  { label: 'Institutions', href: '#institutions' },
];

export function EfferdHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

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
        scrolled && 'md:top-2 md:max-w-5xl'
      )}
    >
      <div
        className={cn(
          'flex h-14 w-full items-center justify-between px-4 sm:px-6 rounded-2xl border transition-all duration-300',
          scrolled
            ? 'bg-[#FFFFFF]/95 dark:bg-[#30382F]/95 backdrop-blur-md border-[#DFE4D9] dark:border-[#454D42] shadow-2xs'
            : 'bg-[#FFFFFF]/80 dark:bg-[#30382F]/80 backdrop-blur-xs border-[#DFE4D9]/80 dark:border-[#454D42]/80'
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
              className="px-3.5 py-1.5 text-xs font-medium text-[#536052] dark:text-[#D1D6CA] hover:text-[#242922] dark:hover:text-[#F7F5EF] rounded-lg transition-colors hover:bg-[#EEF1E9] dark:hover:bg-[#282F26]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* ACTIONS */}
        <div className="hidden md:flex items-center gap-3">
          <ThemeToggle variant="icon" />

          <Link
            to="/login"
            className="px-3.5 py-1.5 text-xs font-medium text-[#536052] dark:text-[#D1D6CA] hover:text-[#242922] dark:hover:text-[#F7F5EF] hover:bg-[#EEF1E9] dark:hover:bg-[#282F26] rounded-xl transition-colors"
          >
            Sign In
          </Link>

          {/* PRIMARY BUTTON: TOMATO RED */}
          <Link
            to="/signup"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl bg-[#E85D3F] hover:bg-[#CF5037] text-white shadow-2xs transition-all cursor-pointer"
          >
            <span>Explore Vault</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* MOBILE HAMBURGER BUTTON */}
        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle variant="icon" />
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 rounded-xl text-[#536052] dark:text-[#D1D6CA] hover:bg-[#EEF1E9] dark:hover:bg-[#282F26]"
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* MOBILE DRAWER */}
      {mobileOpen && (
        <div className="md:hidden mt-2 p-4 rounded-2xl bg-[#FFFFFF] dark:bg-[#30382F] border border-[#DFE4D9] dark:border-[#454D42] shadow-lg space-y-3 animate-in fade-in-50 duration-200">
          <nav className="flex flex-col space-y-1">
            {publicNavLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={(e) => handleNavClick(e, link.href)}
                className="px-3 py-2 text-sm font-medium text-[#536052] dark:text-[#D1D6CA] hover:text-[#242922] dark:hover:text-[#F7F5EF] rounded-lg hover:bg-[#EEF1E9] dark:hover:bg-[#282F26]"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="pt-3 border-t border-[#DFE4D9] dark:border-[#454D42] flex flex-col gap-2">
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="w-full text-center py-2 text-xs font-medium text-[#242922] dark:text-[#F7F5EF] hover:bg-[#EEF1E9] dark:hover:bg-[#282F26] rounded-xl"
            >
              Sign In
            </Link>

            <Link
              to="/signup"
              onClick={() => setMobileOpen(false)}
              className="w-full text-center py-2.5 text-xs font-semibold rounded-xl bg-[#E85D3F] hover:bg-[#CF5037] text-white shadow-2xs"
            >
              Explore Vault
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

export default EfferdHeader;
