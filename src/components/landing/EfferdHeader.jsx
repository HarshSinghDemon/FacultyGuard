/**
 * @efferd/header-2 — Institutional Enterprise Header
 * Public Header for Faculty Guard.
 * Navigation: Platform, Security, For Institutions, Sign In + Primary CTA.
 * 5 Brand Tokens: Linen (#F0ECE5), Obsidian (#111318), Gold (#C7A86B), Deep Green (#263B37), Sage (#7AA88E).
 */

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, X, Shield, ArrowRight } from 'lucide-react';
import { FacultyGuardLogo } from '../common/FacultyGuardLogo.jsx';
import { ThemeToggle } from '../common/ThemeToggle.jsx';
import { IconSwap } from '../transitions/index.jsx';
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
            ? 'bg-[#FAF8F4]/95 dark:bg-[#1B2026]/95 backdrop-blur-md border-[#DDD8CE] dark:border-[#30383A] shadow-sm'
            : 'bg-[#FAF8F4]/80 dark:bg-[#1B2026]/80 backdrop-blur-xs border-[#DDD8CE]/60 dark:border-[#30383A]/60'
        )}
      >
        {/* LOGO */}
        <Link to="/" className="flex items-center gap-2 group">
          <FacultyGuardLogo subtitle="ACADEMIC VAULT" />
        </Link>

        {/* DESKTOP RELEVANT DESTINATIONS */}
        <nav className="hidden md:flex items-center gap-1">
          {publicNavLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              onClick={(e) => handleNavClick(e, link.href)}
              className="px-3 py-1.5 text-xs font-medium text-[#555D59] dark:text-[#BBB9B0] hover:text-[#111318] dark:hover:text-[#F0ECE5] rounded-lg transition-colors hover:bg-[#E8E4DA]/60 dark:hover:bg-[#232A30]"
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
            className="px-3.5 py-1.5 text-xs font-medium text-[#111318] dark:text-[#F0ECE5] hover:bg-[#E8E4DA]/60 dark:hover:bg-[#232A30] rounded-lg transition-colors"
          >
            Sign In
          </Link>

          <Link
            to="/signup"
            className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg bg-[#263B37] hover:bg-[#1D302C] text-[#F0ECE5] shadow-xs transition-all hover:translate-y-[-0.5px]"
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
            className="p-2 rounded-lg border border-[#DDD8CE] dark:border-[#30383A] bg-[#FAF8F4] dark:bg-[#1B2026] text-[#111318] dark:text-[#F0ECE5]"
            aria-label="Toggle navigation"
          >
            <IconSwap
              state={mobileOpen ? 'b' : 'a'}
              iconA={<Menu className="w-4 h-4" />}
              iconB={<X className="w-4 h-4" />}
            />
          </button>
        </div>
      </div>

      {/* MOBILE DRAWER */}
      {mobileOpen && (
        <div className="md:hidden mt-2 p-4 rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] bg-[#FAF8F4] dark:bg-[#1B2026] shadow-xl space-y-3 animate-in fade-in-50 duration-200">
          <div className="flex flex-col space-y-1">
            {publicNavLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={(e) => handleNavClick(e, link.href)}
                className="px-3 py-2 text-xs font-medium text-[#555D59] dark:text-[#BBB9B0] hover:text-[#111318] dark:hover:text-[#F0ECE5] rounded-lg hover:bg-[#E8E4DA] dark:hover:bg-[#232A30]"
              >
                {link.label}
              </a>
            ))}
          </div>

          <div className="pt-2 border-t border-[#DDD8CE] dark:border-[#30383A] grid grid-cols-2 gap-2">
            <Link
              to="/login"
              className="w-full text-center py-2 text-xs font-semibold rounded-lg border border-[#DDD8CE] dark:border-[#30383A] text-[#111318] dark:text-[#F0ECE5]"
            >
              Sign In
            </Link>
            <Link
              to="/signup"
              className="w-full text-center py-2 text-xs font-semibold rounded-lg bg-[#263B37] text-[#F0ECE5]"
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
