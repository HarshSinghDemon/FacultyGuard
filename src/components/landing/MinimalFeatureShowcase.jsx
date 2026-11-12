/**
 * MinimalFeatureShowcase.jsx — Section 4: Minimal Product Feature Showcase
 * Fulfills Priority 4 exact requirements:
 * Exactly four concise features:
 * 1. DOCUMENT SECURITY: "Keep academic documents organized and protected."
 * 2. ACCESS MONITORING: "Know who accessed documents and when."
 * 3. INTELLIGENT RISK ANALYSIS: "Understand unusual activity with explainable risk insights."
 * 4. INSTITUTIONAL CONTROL: "Manage faculty access, permissions and audit records."
 * Clean, compact cards. One simple icon. One short heading. One concise description.
 * Palette: Sage (#9CAF88), Off-White (#F7F5EF), Tomato (#E85D3F), Border (#DDE2D7).
 */

import React from 'react';
import { ShieldCheck, Eye, BrainCircuit, Sliders } from 'lucide-react';

const features = [
  {
    id: 'doc-security',
    icon: ShieldCheck,
    title: 'Document Security',
    description: 'Keep academic documents organized and protected.',
    tag: 'ENCRYPTED REPOSITORY',
    accent: 'text-[#9CAF88]',
    borderHover: 'hover:border-[#9CAF88]/60',
  },
  {
    id: 'access-monitoring',
    icon: Eye,
    title: 'Access Monitoring',
    description: 'Know who accessed documents and when.',
    tag: 'REAL-TIME TELEMETRY',
    accent: 'text-[#E85D3F]',
    borderHover: 'hover:border-[#E85D3F]/60',
  },
  {
    id: 'risk-analysis',
    icon: BrainCircuit,
    title: 'Intelligent Risk Analysis',
    description: 'Understand unusual activity with explainable risk insights.',
    tag: 'CAUSAL INTELLIGENCE',
    accent: 'text-[#9CAF88]',
    borderHover: 'hover:border-[#9CAF88]/60',
  },
  {
    id: 'institutional-control',
    icon: Sliders,
    title: 'Institutional Control',
    description: 'Manage faculty access, permissions and audit records.',
    tag: 'ADMINISTRATIVE AUTHORITY',
    accent: 'text-[#E85D3F]',
    borderHover: 'hover:border-[#E85D3F]/60',
  },
];

export function MinimalFeatureShowcase() {
  return (
    <section id="platform" className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8 pt-2 scroll-mt-24">
      <div className="border-b border-[#DDE2D7] dark:border-[#424A40] pb-4">
        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#9CAF88]">
          CORE CAPABILITIES
        </span>
        <h2 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#242922] dark:text-[#F7F5EF] mt-1">
          Designed for academic clarity and control
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {features.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.id}
              className={`bg-[#FFFFFF] dark:bg-[#30382F] border border-[#DDE2D7] dark:border-[#424A40] rounded-2xl p-6 shadow-2xs flex flex-col justify-between transition-all duration-200 ${item.borderHover} group`}
            >
              <div className="space-y-4">
                <div className="w-10 h-10 rounded-xl bg-[#E9EDE4] dark:bg-[#272E26] flex items-center justify-center text-[#242922] dark:text-[#F7F5EF] group-hover:scale-105 transition-transform">
                  <Icon className={`w-5 h-5 ${item.accent}`} />
                </div>

                <div className="space-y-1.5">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[#7D8678] dark:text-[#8E9888] font-semibold">
                    {item.tag}
                  </span>
                  <h3 className="font-heading font-bold text-base text-[#242922] dark:text-[#F7F5EF]">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[#536052] dark:text-[#CBD2C5] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-[#DDE2D7]/60 dark:border-[#424A40]/60 flex items-center justify-between text-[11px] font-mono text-[#7D8678] dark:text-[#8E9888]">
                <span>Status</span>
                <span className="font-semibold text-[#9CAF88]">Verified</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default MinimalFeatureShowcase;
