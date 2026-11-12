/**
 * LAYER 1 — PRESENTATION LANDING NAVBAR (SKIPER42 HOVER LINK EFFECT)
 * Purpose: Top navigation bar with responsive hover and zoom effects via Motion.
 * Orchestration:
 * - Motion (`whileHover`): 1.05 scale zoom effect with 150ms smooth transition.
 * - Color transition: Text shifts smoothly to Crimson accent (#C12E45).
 * - Impeccable accessibility: Respects prefers-reduced-motion.
 */

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FacultyGuardLogo } from './FacultyGuardLogo.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { motion } from 'motion/react';

export function Navbar() {
  const navigate = useNavigate();
  const { isAuthenticated, currentUser } = useAuth();
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    const handler = (e) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  // Skiper42 / Vengeance UI fast & smooth hover configuration (150ms)
  const hoverAnimation = prefersReducedMotion
    ? {}
    : {
        scale: 1.05,
        color: '#C12E45',
        transition: { duration: 0.15, ease: 'easeOut' }
      };

  return (
    <header className="w-full bg-[#F9F9F7] border-b border-[#E5E7EB]/70 sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        
        {/* LOGO WITH HOVER ZOOM */}
        <motion.div
          whileHover={prefersReducedMotion ? {} : { scale: 1.05, transition: { duration: 0.15, ease: 'easeOut' } }}
          className="inline-flex items-center"
        >
          <Link to="/" className="flex items-center gap-2 select-none" aria-label="Faculty Guard Home">
            <FacultyGuardLogo />
          </Link>
        </motion.div>

        {/* NAVIGATION LINKS */}
        <nav className="hidden md:flex items-center gap-8 text-sm text-[#4B5563]">
          <motion.a
            href="#how-it-works"
            whileHover={hoverAnimation}
            className="inline-block cursor-pointer font-medium select-none"
          >
            How it works
          </motion.a>

          <motion.a
            href="#faculty-features"
            whileHover={hoverAnimation}
            className="inline-block cursor-pointer font-medium select-none"
          >
            For faculty
          </motion.a>

          <motion.a
            href="#admin-features"
            whileHover={hoverAnimation}
            className="inline-block cursor-pointer font-medium select-none"
          >
            For administrators
          </motion.a>

          <motion.div
            whileHover={prefersReducedMotion ? {} : { scale: 1.05, transition: { duration: 0.15, ease: 'easeOut' } }}
          >
            <Link
              to="/components"
              className="inline-block text-xs font-mono bg-stone-100 px-2.5 py-1 rounded text-stone-700 hover:text-[#C12E45] transition-colors"
            >
              Style Kit
            </Link>
          </motion.div>
        </nav>

        {/* AUTH BUTTON */}
        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <motion.button
              whileHover={prefersReducedMotion ? {} : { scale: 1.03, transition: { duration: 0.15, ease: 'easeOut' } }}
              whileTap={prefersReducedMotion ? {} : { scale: 0.98 }}
              onClick={() => navigate(currentUser.role === 'admin' ? '/admin/alerts' : '/faculty')}
              className="bg-[#C12E45] hover:bg-[#A82439] active:bg-[#8D1C2E] text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors shadow-xs"
            >
              Go to {currentUser.role === 'admin' ? 'Admin Portal' : 'Faculty Dashboard'}
            </motion.button>
          ) : (
            <motion.div
              whileHover={prefersReducedMotion ? {} : { scale: 1.04, transition: { duration: 0.15, ease: 'easeOut' } }}
              whileTap={prefersReducedMotion ? {} : { scale: 0.98 }}
            >
              <Link
                to="/login"
                className="inline-block bg-[#C12E45] hover:bg-[#A82439] active:bg-[#8D1C2E] text-white text-sm font-medium px-5 py-2 rounded-lg transition-colors shadow-xs"
              >
                Log in
              </Link>
            </motion.div>
          )}
        </div>
      </div>
    </header>
  );
}

