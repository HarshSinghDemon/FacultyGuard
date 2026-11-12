/**
 * LAYER 1 — PRESENTATION NIKE-INSPIRED EXPANDABLE NAVBAR
 * Purpose: Fixed top bar with circular crimson trigger that expands into a full-screen blurred editorial navigation overlay.
 * Orchestration:
 * - Collapsed: Fixed top bar (z-index 50) with Faculty Guard logo and circular crimson menu trigger.
 * - Expanded: Full-screen #F9F9F7 backdrop-blur overlay sliding down with staggered serif navigation links.
 * - Accessibility: Escape key listener, backdrop click support, and prefers-reduced-motion skip.
 * - Session Persistence: Records opened state in sessionStorage.
 */

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { FacultyGuardLogo } from './common/FacultyGuardLogo.jsx';

export default function NikeNavbar() {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();

  // Check prefers-reduced-motion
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

  // Listen for Escape key to close the overlay
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Lock body scroll when overlay is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      sessionStorage.setItem('nike_menu_opened', 'true');
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const navLinks = [
    { label: 'How it works', href: '#how-it-works', isExternal: false },
    { label: 'For faculty', href: '/faculty', isRoute: true },
    { label: 'For administrators', href: '/admin/alerts', isRoute: true },
    { label: 'Log in', href: '/login', isRoute: true },
  ];

  const handleLinkClick = (link) => {
    setIsOpen(false);
    if (link.isRoute) {
      navigate(link.href);
    } else if (link.href.startsWith('#')) {
      const el = document.querySelector(link.href);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  // Animation variants for container overlay
  const overlayVariants = {
    hidden: prefersReducedMotion ? { opacity: 0 } : { y: '-100%' },
    visible: {
      y: 0,
      opacity: 1,
      transition: {
        duration: prefersReducedMotion ? 0.01 : 0.5,
        ease: [0.76, 0, 0.24, 1],
        when: 'beforeChildren',
        staggerChildren: prefersReducedMotion ? 0 : 0.08,
      },
    },
    exit: prefersReducedMotion
      ? { opacity: 0 }
      : {
          y: '-100%',
          transition: {
            duration: 0.4,
            ease: [0.76, 0, 0.24, 1],
            when: 'afterChildren',
          },
        },
  };

  // Animation variants for each staggered navigation link
  const linkVariants = {
    hidden: prefersReducedMotion ? { opacity: 0 } : { y: 40, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: {
        duration: prefersReducedMotion ? 0.01 : 0.4,
        ease: [0.25, 1, 0.5, 1],
      },
    },
    exit: prefersReducedMotion ? { opacity: 0 } : { y: -20, opacity: 0, transition: { duration: 0.2 } },
  };

  return (
    <>
      {/* 1. COLLAPSED TOP BAR (Transparent, fixed, z-index 50) */}
      <header className="fixed top-0 left-0 right-0 z-50 pointer-events-none">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          {/* Brand Logo */}
          <div className="pointer-events-auto">
            <Link
              to="/"
              className="flex items-center gap-2 select-none"
              aria-label="Faculty Guard Home"
              onClick={() => setIsOpen(false)}
            >
              <FacultyGuardLogo />
            </Link>
          </div>

          {/* Expandable Circular Menu Trigger */}
          <div className="pointer-events-auto">
            <button
              type="button"
              onClick={() => setIsOpen(true)}
              aria-label="Open Navigation Menu"
              className="w-11 h-11 rounded-full bg-[#C12E45] hover:bg-[#a8253b] active:scale-95 text-white flex items-center justify-center shadow-sm transition-all duration-150 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* 2. EXPANDED FULL-SCREEN OVERLAY */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            variants={overlayVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              width: '100vw',
              height: '100vh',
              zIndex: 60,
              backgroundColor: 'rgba(249, 249, 247, 0.96)',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
            }}
            className="flex flex-col justify-between p-6 md:p-12 overflow-hidden select-none"
          >
            {/* Top Bar inside Overlay: Logo & Close Button */}
            <div className="w-full max-w-7xl mx-auto flex items-center justify-between">
              <Link
                to="/"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-2 select-none"
              >
                <FacultyGuardLogo />
              </Link>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close Navigation Menu"
                className="w-11 h-11 rounded-full bg-[#1F2937]/5 hover:bg-[#C12E45] hover:text-white text-[#1F2937] flex items-center justify-center transition-colors duration-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Centered Large Serif Navigation Links */}
            <nav className="flex flex-col items-center justify-center gap-4 md:gap-6 my-auto">
              {navLinks.map((link) => (
                <motion.div key={link.label} variants={linkVariants}>
                  <button
                    type="button"
                    onClick={() => handleLinkClick(link)}
                    className="group relative font-heading font-bold text-[2rem] md:text-[3rem] font-bold text-[#1F2937] hover:text-[#C12E45] transition-colors duration-200 cursor-pointer text-center tracking-tight"
                    style={{
                      fontFamily: '"Playfair Display", Georgia, serif',
                    }}
                  >
                    {link.label}
                  </button>
                </motion.div>
              ))}
            </nav>

            {/* Bottom Sub-text / Footer Info */}
            <div className="w-full max-w-7xl mx-auto flex items-center justify-between text-xs text-[#6B7280] font-sans">
              <span>Faculty Guard — Academic Anomaly Intelligence</span>
              <span>Press ESC to close</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
