/**
 * @efferd/header-2 — Institutional Header
 * Responsive scroll-aware navbar with mobile drawer, theme switcher, and global search trigger.
 * Mandatory 5-Brand Color System: Linen (#F0ECE5), Obsidian (#111318), Gold (#C7A86B), Deep Green (#263B37), Sage (#7AA88E).
 */

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, X, Search, ShieldCheck } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { FacultyGuardLogo } from '../common/FacultyGuardLogo.jsx';
import { ThemeToggle } from '../common/ThemeToggle.jsx';
import { GlobalSearchModal } from '../common/GlobalSearchModal.jsx';

export const navLinks = [
  { label: 'Capabilities', href: '#features' },
  { label: 'How it Works', href: '#how-it-works' },
  { label: 'Weekly Digest', href: '#digest' },
  { label: 'Security & Auth', href: '#security' },
];

export function EfferdHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 15);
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
    <>
      <header
        className={cn(
          'sticky top-0 z-50 mx-auto w-full max-w-6xl transition-all duration-300 ease-out px-4 py-3',
          scrolled && 'md:top-3 md:max-w-4xl'
        )}
      >
        <div
          className={cn(
            'flex h-14 w-full items-center justify-between px-4 sm:px-6 rounded-2xl border transition-all duration-300',
            scrolled
              ? 'bg-[#FAF8F4]/90 dark:bg-[#1B2026]/90 backdrop-blur-md border-[#DDD8CE] dark:border-[#30383A] shadow-md shadow-black/5'
              : 'bg-transparent border-transparent'
          )}
        >
          {/* LOGO */}
          <Link to="/" className="flex items-center gap-2 group">
            <FacultyGuardLogo subtitle="ACADEMIC VAULT" />
          </Link>

          {/* DESKTOP NAV */}
          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => (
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
          <div className="hidden md:flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="p-2 text-[#555D59] dark:text-[#BBB9B0] hover:text-[#111318] dark:hover:text-[#F0ECE5] hover:bg-[#E8E4DA]/60 dark:hover:bg-[#232A30] rounded-lg transition-colors"
              title="Global Search (Ctrl+K)"
            >
              <Search className="w-4 h-4" />
            </button>

            <ThemeToggle variant="icon" />

            <Link
              to="/login"
              className="px-3.5 py-1.5 text-xs font-medium text-[#111318] dark:text-[#F0ECE5] hover:bg-[#E8E4DA]/60 dark:hover:bg-[#232A30] rounded-lg transition-colors"
            >
              Sign In
            </Link>

            <Link
              to="/signup"
              className="px-4 py-1.5 text-xs font-medium rounded-lg bg-[#263B37] hover:bg-[#1D302C] text-[#F0ECE5] shadow-xs transition-all hover:shadow-sm"
            >
              Access Vault
            </Link>
          </div>

          {/* MOBILE MENU TOGGLE */}
          <div className="flex md:hidden items-center gap-2">
            <ThemeToggle variant="icon" />
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="p-2 rounded-lg border border-[#DDD8CE] dark:border-[#30383A] bg-[#FAF8F4] dark:bg-[#1B2026] text-[#111318] dark:text-[#F0ECE5]"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* MOBILE DRAWER */}
        {mobileOpen && (
          <div className="md:hidden mt-2 p-4 rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] bg-[#FAF8F4] dark:bg-[#1B2026] shadow-xl space-y-4 animate-in fade-in-50 duration-200">
            <div className="flex flex-col space-y-1">
              {navLinks.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  onClick={(e) => handleNavClick(e, link.href)}
                  className="px-3 py-2 text-sm font-medium text-[#555D59] dark:text-[#BBB9B0] hover:text-[#111318] dark:hover:text-[#F0ECE5] rounded-lg hover:bg-[#E8E4DA] dark:hover:bg-[#232A30]"
                >
                  {link.label}
                </a>
              ))}
            </div>

            <div className="pt-2 border-t border-[#DDD8CE] dark:border-[#30383A] flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setSearchOpen(true);
                }}
                className="flex items-center gap-2 w-full px-3 py-2 text-sm text-[#555D59] dark:text-[#BBB9B0] rounded-lg border border-[#DDD8CE] dark:border-[#30383A]"
              >
                <Search className="w-4 h-4" />
                <span>Search documents & audits...</span>
              </button>

              <div className="grid grid-cols-2 gap-2 pt-2">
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
                  Get Access
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      <GlobalSearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}

export default EfferdHeader;
