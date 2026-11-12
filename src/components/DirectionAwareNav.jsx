/**
 * LAYER 1 — PRESENTATION DIRECTION-AWARE HORIZONTAL NAVBAR
 * Institutional Intelligence Aesthetic — Quiet Luxury × Academic Authority × Modern Enterprise SaaS
 * Light Palette: Background (#F5F7F3), Card (#FFFFFF), Primary Green (#245B45), Border (#DCE5DA), Text (#17251E).
 * Dark Palette: Background (#151B18), Card (#222E27), Primary Green (#78A88B), Border (#35443A), Text (#F0F4EE).
 * Orchestration:
 * - Direction-aware pill expansion on hover.
 * - Sticky top bar with glassmorphism blur.
 * - Integrated ThemeToggle & Global Search.
 */

import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Search } from 'lucide-react';
import { FacultyGuardLogo } from './common/FacultyGuardLogo.jsx';
import { ThemeToggle } from './common/ThemeToggle.jsx';
import { GlobalSearchModal } from './common/GlobalSearchModal.jsx';

function NavItem({ link, isActive, prefersReducedMotion }) {
  const [hovered, setHovered] = useState(false);
  const [transformOrigin, setTransformOrigin] = useState('left center');
  const navigate = useNavigate();

  const handleMouseEnter = (e) => {
    if (prefersReducedMotion) {
      setHovered(true);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    if (e.clientX < centerX) {
      setTransformOrigin('left center');
    } else {
      setTransformOrigin('right center');
    }
    setHovered(true);
  };

  const handleMouseLeave = () => {
    setHovered(false);
  };

  const handleClick = (e) => {
    if (link.isRoute) {
      e.preventDefault();
      navigate(link.href);
    } else if (link.href.startsWith('#')) {
      e.preventDefault();
      const el = document.querySelector(link.href);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  return (
    <motion.div
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
      className={`relative px-4 py-2 rounded-full cursor-pointer select-none text-xs sm:text-sm font-semibold transition-colors duration-200 ${
        isActive
          ? 'text-[#245B45] dark:text-[#78A88B]'
          : hovered
          ? 'text-[#17251E] dark:text-[#F0F4EE]'
          : 'text-[#5B6B60] dark:text-[#B2C0B5]'
      }`}
    >
      {/* DIRECTION-AWARE HOVER / ACTIVE HIGHLIGHT PILL */}
      <motion.div
        initial={false}
        animate={{
          scaleX: isActive || hovered ? 1 : 0,
          opacity: isActive ? 1 : hovered ? 0.8 : 0,
        }}
        transition={{
          duration: prefersReducedMotion ? 0.01 : 0.22,
          ease: [0.76, 0, 0.24, 1],
        }}
        className="dark:bg-[#78A88B]/20 bg-[#245B45]/10"
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: -1,
          borderRadius: '9999px',
          transformOrigin: transformOrigin,
        }}
      />
      <span>{link.label}</span>
    </motion.div>
  );
}

export default function DirectionAwareNav() {
  const location = useLocation();
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const handleOpen = () => setSearchOpen(true);
    window.addEventListener('open-global-search', handleOpen);
    return () => window.removeEventListener('open-global-search', handleOpen);
  }, []);

  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (e) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const navLinks = [
    { label: 'Platform Architecture', href: '#how-it-works', isRoute: false },
    { label: 'Faculty Vault', href: '/faculty', isRoute: true },
    { label: 'Admin Security', href: '/admin/alerts', isRoute: true },
    { label: 'Sign In', href: '/login', isRoute: true },
  ];

  return (
    <>
      <header className="sticky top-0 z-50 w-full transition-colors duration-200 bg-[#F5F7F3]/90 dark:bg-[#151B18]/90 backdrop-blur-md border-b border-[#DCE5DA] dark:border-[#35443A]">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between gap-4">
          {/* Left: Brand Logo */}
          <Link to="/" className="flex items-center gap-2 select-none cursor-pointer flex-shrink-0" aria-label="Faculty Guard Home">
            <FacultyGuardLogo subtitle="Academic Security SaaS" />
          </Link>

          {/* Center-Right: Search Button & Navigation */}
          <div className="flex items-center gap-3">
            {/* Quick Search Trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFFFFF] dark:bg-[#222E27] border border-[#DCE5DA] dark:border-[#35443A] text-[#87948A] dark:text-[#849489] hover:text-[#17251E] dark:hover:text-[#F0F4EE] text-xs font-medium shadow-2xs transition-all cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-[#245B45] dark:text-[#78A88B]" />
              <span className="hidden sm:inline">Search repository...</span>
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-[#EAF0E7] dark:bg-[#2B3A31] text-[10px] text-[#17251E] dark:text-[#F0F4EE] font-mono">
                Ctrl K
              </kbd>
            </button>

            {/* Nav Links */}
            <nav className="hidden md:flex items-center gap-1 sm:gap-2">
              {navLinks.map((link) => {
                const isActive = link.isRoute && location.pathname === link.href;
                return (
                  <NavItem
                    key={link.label}
                    link={link}
                    isActive={isActive}
                    prefersReducedMotion={prefersReducedMotion}
                  />
                );
              })}
            </nav>

            <div className="pl-3 border-l border-[#DCE5DA] dark:border-[#35443A]">
              <ThemeToggle variant="icon" />
            </div>
          </div>
        </div>
      </header>

      {/* Global Search Dialog */}
      <GlobalSearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
