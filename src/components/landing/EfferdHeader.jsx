/**
 * @efferd/header-2 — Warm Editorial Navigation Header (Theme C)
 */

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X, ArrowRight } from 'lucide-react';
import { FacultyGuardLogo } from '../common/FacultyGuardLogo.jsx';
import { ThemeToggle } from '../common/ThemeToggle.jsx';
import { IconSwap } from '../transitions/index.jsx';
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
    const handleScroll = () => setScrolled(window.scrollY > 16);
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
          'flex h-14 w-full items-center justify-between px-4 sm:px-6 rounded-2xl border transition-all duration-300 backdrop-blur-md',
          scrolled
            ? 'bg-[var(--ws-surface)]/95 border-[var(--ws-border)] shadow-xs'
            : 'bg-[var(--ws-surface)]/85 border-[var(--ws-border)]'
        )}
      >
        <Link to="/" className="flex items-center gap-2">
          <FacultyGuardLogo />
        </Link>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1">
          {publicNavLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              onClick={(e) => handleNavClick(e, link.href)}
              className="px-3.5 py-1.5 text-xs font-medium text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] rounded-lg transition-colors hover:bg-[var(--ws-surface-subtle)]/70"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-2.5">
          <ThemeToggle variant="icon" />

          <Link
            to="/login"
            className="px-3.5 py-1.5 text-xs font-medium text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] hover:bg-[var(--ws-surface-alt)] rounded-lg transition-colors"
          >
            Sign In
          </Link>

          <Link
            to="/signup"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-[var(--ws-accent)] hover:bg-[var(--ws-accent-hover)] text-[var(--ws-accent-fg)] shadow-2xs transition-colors"
          >
            <span>Get Started</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="md:hidden flex items-center gap-1.5">
          <ThemeToggle variant="icon" />
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 rounded-xl text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] hover:bg-[var(--ws-surface-subtle)]/60 cursor-pointer"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            <IconSwap
              state={mobileOpen ? 'b' : 'a'}
              iconA={<Menu className="w-5 h-5" />}
              iconB={<X className="w-5 h-5" />}
            />
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden mt-2 p-4 rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] shadow-lg space-y-3">
          <nav className="flex flex-col space-y-1">
            {publicNavLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={(e) => handleNavClick(e, link.href)}
                className="px-3 py-2 text-sm font-medium text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] rounded-lg hover:bg-[var(--ws-surface-subtle)]/60"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="pt-3 border-t border-[var(--ws-border)] flex flex-col gap-2">
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="w-full text-center py-2.5 text-xs font-medium text-[var(--ws-text)] bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] rounded-xl"
            >
              Sign In
            </Link>

            <Link
              to="/signup"
              onClick={() => setMobileOpen(false)}
              className="w-full text-center py-2.5 text-xs font-semibold rounded-xl bg-[var(--ws-accent)] hover:bg-[var(--ws-accent-hover)] text-[var(--ws-accent-fg)]"
            >
              Get Started
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

export default EfferdHeader;
