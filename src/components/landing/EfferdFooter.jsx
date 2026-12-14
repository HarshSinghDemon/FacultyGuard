/**
 * @efferd/footer-3 — Minimal Institutional Footer (Theme C)
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { FacultyGuardLogo } from '../common/FacultyGuardLogo.jsx';

export function EfferdFooter() {
  return (
    <footer className="relative w-full border-t border-[#E5DDD0] bg-[#FFFCF6] pt-10 pb-8 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-2 max-w-md">
            <FacultyGuardLogo />
            <p className="text-xs text-[#716F5C] leading-relaxed">
              Academic document protection and clear access oversight for schools, faculties, and research institutions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#716F5C]">
            <a href="#platform" className="hover:text-[#353528]">Platform</a>
            <a href="#security" className="hover:text-[#353528]">Security</a>
            <Link to="/login" className="hover:text-[#353528]">Faculty Sign In</Link>
            <Link to="/admin/login" className="hover:text-[#353528]">Admin Console</Link>
          </div>
        </div>

        <div className="pt-5 border-t border-[#E5DDD0] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#928A79]">
          <div>© {new Date().getFullYear()} Faculty Guard</div>
          <div>Protected academic document workspace</div>
        </div>
      </div>
    </footer>
  );
}

export default EfferdFooter;
