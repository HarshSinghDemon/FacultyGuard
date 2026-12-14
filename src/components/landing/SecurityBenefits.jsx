/**
 * SecurityBenefits.jsx — For Teachers & For Institutions (Theme C)
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Shield } from 'lucide-react';
import { LearnMoreHover } from '../transitions/index.jsx';

export function SecurityBenefits() {
  return (
    <section id="security" className="max-w-6xl mx-auto px-4 sm:px-6 py-6 scroll-mt-24">
      <div id="institutions" className="grid grid-cols-1 md:grid-cols-2 gap-5 scroll-mt-24">
        <div className="rounded-2xl border border-[#DDE2D7] bg-[#FFFFFF] p-7 space-y-4">
          <div className="w-9 h-9 rounded-xl bg-[#E9EDE4] text-[#536052] flex items-center justify-center">
            <BookOpen className="w-4 h-4" />
          </div>
          <div className="space-y-1.5">
            <h3 className="font-editorial text-xl font-medium text-[#242922]">
              For Faculty &amp; Teachers
            </h3>
            <p className="text-sm text-[#536052] leading-relaxed">
              Upload exam papers, lecture packs, and drafts into organized department folders. See plain-English notices whenever a file needs your review.
            </p>
          </div>
          <Link to="/login" className="inline-block">
            <LearnMoreHover>Open Faculty Portal</LearnMoreHover>
          </Link>
        </div>

        <div className="rounded-2xl border border-[#DDE2D7] bg-[#F7F5EF] p-7 space-y-4">
          <div className="w-9 h-9 rounded-xl bg-[#E8D2B5] text-[#242922] flex items-center justify-center">
            <Shield className="w-4 h-4" />
          </div>
          <div className="space-y-1.5">
            <h3 className="font-editorial text-xl font-medium text-[#242922]">
              For Institutions &amp; Registrars
            </h3>
            <p className="text-sm text-[#536052] leading-relaxed">
              Enforce departmental access boundaries, manage verified faculty accounts, inspect unusual downloads, and export clear weekly audit summaries.
            </p>
          </div>
          <Link to="/admin/login" className="inline-block">
            <LearnMoreHover className="text-[#C96A4B] hover:text-[#B45A3D]">
              Open Administration Console
            </LearnMoreHover>
          </Link>
        </div>
      </div>
    </section>
  );
}

export default SecurityBenefits;
