/**
 * @efferd/footer-3 — Institutional Footer
 * Clean rounded header border, multi-column academic links, system health badge, and Sora brand typography.
 * Mandatory 5-Brand Color System: Linen (#F0ECE5), Obsidian (#111318), Gold (#C7A86B), Deep Green (#263B37), Sage (#7AA88E).
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, CheckCircle2, Lock, ExternalLink } from 'lucide-react';
import { FacultyGuardLogo } from '../common/FacultyGuardLogo.jsx';

const footerSections = [
  {
    title: 'Platform',
    links: [
      { label: 'Overview', href: '/' },
      { label: 'Weekly Digest', href: '#digest' },
      { label: 'Live Telemetry', href: '#how-it-works' },
      { label: 'SHAP Causal Engine', href: '#security' },
    ],
  },
  {
    title: 'Roles',
    links: [
      { label: 'Faculty Members', href: '/login' },
      { label: 'Department Chairs', href: '/login' },
      { label: 'Security Admin', href: '/admin/login' },
      { label: 'Audit Compliance', href: '/admin/login' },
    ],
  },
  {
    title: 'Governance',
    links: [
      { label: 'FERPA Alignment', href: '#' },
      { label: 'Encryption Standards', href: '#' },
      { label: 'Audit Retention', href: '#' },
      { label: 'Zero-Knowledge Vaults', href: '#' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Documentation', href: '#' },
      { label: 'API Reference', href: '#' },
      { label: 'Incident Protocol', href: '#' },
      { label: 'Support & Escalation', href: '#' },
    ],
  },
];

export function EfferdFooter() {
  return (
    <footer className="relative w-full border-t border-[#DDD8CE] dark:border-[#30383A] bg-[#FAF8F4]/80 dark:bg-[#171B20]/80 backdrop-blur-md pt-12 pb-8 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-8">
          {/* BRAND COLUMN */}
          <div className="lg:col-span-2 space-y-4">
            <FacultyGuardLogo subtitle="ACADEMIC VAULT" />
            <p className="text-xs text-[#555D59] dark:text-[#BBB9B0] leading-relaxed max-w-sm">
              Faculty Guard provides zero-trust academic integrity intelligence. Real-time document telemetry, causal anomaly detection, and automated faculty digests.
            </p>

            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#E5F4EB] dark:bg-[#163023] text-[#237A53] dark:text-[#4ADE80] text-[11px] font-mono font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Telemetry Engine: Active (99.98%)</span>
            </div>
          </div>

          {/* LINK COLUMNS */}
          {footerSections.map((sec) => (
            <div key={sec.title} className="space-y-3">
              <h4 className="font-heading font-semibold text-xs tracking-wider uppercase text-[#111318] dark:text-[#F0ECE5]">
                {sec.title}
              </h4>
              <ul className="space-y-2">
                {sec.links.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      className="text-xs text-[#555D59] dark:text-[#BBB9B0] hover:text-[#111318] dark:hover:text-[#F0ECE5] transition-colors"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* BOTTOM STRIP */}
        <div className="pt-8 border-t border-[#DDD8CE] dark:border-[#30383A] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-[#838780] dark:text-[#767E80]">
          <div>
            © {new Date().getFullYear()} Faculty Guard Systems, Inc. All rights reserved.
          </div>
          <div className="flex items-center gap-6">
            <a href="#" className="hover:underline">Privacy Notice</a>
            <a href="#" className="hover:underline">Security Baseline</a>
            <Link to="/admin/login" className="hover:underline text-[#263B37] dark:text-[#7AA88E]">
              Admin Portal
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default EfferdFooter;
