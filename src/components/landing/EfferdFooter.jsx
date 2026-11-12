/**
 * @efferd/footer-3 — Minimal Institutional Academic Footer
 * Soft Botanical Enterprise · Sage × Warm Ivory × Tomato
 * Purposeful links, no social spam or placeholder text.
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Shield } from 'lucide-react';
import { FacultyGuardLogo } from '../common/FacultyGuardLogo.jsx';

export function EfferdFooter() {
  return (
    <footer className="relative w-full border-t border-[#DFE4D9] dark:border-[#454D42] bg-[#FFFFFF]/80 dark:bg-[#282F26]/80 backdrop-blur-md pt-10 pb-8 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-2 max-w-md">
            <FacultyGuardLogo subtitle="ACADEMIC VAULT" />
            <p className="text-xs text-[#536052] dark:text-[#D1D6CA] leading-relaxed">
              Zero-trust document security and access intelligence for university faculties, registrars, and academic research institutions.
            </p>
          </div>

          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EEF1E9] dark:bg-[#30382F] text-[#2D6A4F] dark:text-[#86EFAC] text-xs font-mono font-medium border border-[#DFE4D9] dark:border-[#454D42]">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Vault Ledger: Active &amp; Synced</span>
          </div>
        </div>

        {/* BOTTOM STRIP */}
        <div className="pt-6 border-t border-[#DFE4D9] dark:border-[#454D42] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-[#838A7E] dark:text-[#8E9888]">
          <div>
            © {new Date().getFullYear()} Faculty Guard Systems. All rights reserved.
          </div>
          <div className="flex items-center gap-6">
            <Link to="/login" className="hover:underline text-[#242922] dark:text-[#F7F5EF]">
              Faculty Portal
            </Link>
            <Link to="/admin/login" className="hover:underline text-[#242922] dark:text-[#F7F5EF]">
              Security Command
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default EfferdFooter;
