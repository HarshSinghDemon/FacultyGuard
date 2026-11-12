/**
 * @efferd/footer-3 — Institutional Academic Footer
 * Clean, simple, professional footer with genuine institutional links.
 * Palette: Sage (#9CAF88), Off-White (#F7F5EF), Tomato (#E85D3F), Border (#DDE2D7).
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { FacultyGuardLogo } from '../common/FacultyGuardLogo.jsx';

export function EfferdFooter() {
  return (
    <footer className="relative w-full border-t border-[#DDE2D7] dark:border-[#424A40] bg-[#FFFFFF]/80 dark:bg-[#272E26]/80 backdrop-blur-md pt-10 pb-8 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-2 max-w-md">
            <FacultyGuardLogo subtitle="ACADEMIC VAULT" />
            <p className="text-xs text-[#536052] dark:text-[#CBD2C5] leading-relaxed">
              Zero-trust document security and access intelligence for university faculties and research institutions.
            </p>
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#E9EDE4] dark:bg-[#30382F] text-[#487A5B] dark:text-[#86EFAC] text-xs font-mono font-medium border border-[#DDE2D7] dark:border-[#424A40]">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Telemetry Engine: Active (99.98%)</span>
          </div>
        </div>

        {/* BOTTOM STRIP */}
        <div className="pt-6 border-t border-[#DDE2D7] dark:border-[#424A40] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-[#7D8678] dark:text-[#8E9888]">
          <div>
            © {new Date().getFullYear()} Faculty Guard Systems. All rights reserved.
          </div>
          <div className="flex items-center gap-6">
            <Link to="/login" className="hover:underline text-[#242922] dark:text-[#F7F5EF]">
              Faculty Portal
            </Link>
            <Link to="/admin/login" className="hover:underline text-[#242922] dark:text-[#F7F5EF]">
              Admin Console
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default EfferdFooter;
