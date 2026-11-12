/**
 * MinimalFeatureShowcase.jsx — Section 4: Minimal Product Feature Showcase
 * Soft Botanical Enterprise · Sage × Warm Ivory × Tomato
 * 4 concise feature presentations with asymmetric layout & generous whitespace:
 * 1. DOCUMENT VAULT: "Keep academic documents organized and protected."
 * 2. ACCESS MONITORING: "Know who accessed documents and when."
 * 3. RISK INTELLIGENCE: "Understand unusual activity through explainable insights."
 * 4. INSTITUTIONAL CONTROL: "Manage users, permissions and audit activity."
 * No artificial status badges, no technical footnotes.
 */

import React, { useState } from 'react';
import { FolderLock, Eye, Activity, ShieldCheck, ArrowUpRight, Check, Lock, Sparkles } from 'lucide-react';

const features = [
  {
    id: 'vault',
    title: 'Document Vault',
    description: 'Keep academic documents organized and protected.',
    icon: FolderLock,
    stat: 'AES-256 GCM',
    detail: 'Encrypted storage with granular departmental segregation and access keys.',
    colSpan: 'lg:col-span-7',
  },
  {
    id: 'monitoring',
    title: 'Access Monitoring',
    description: 'Know who accessed documents and when.',
    icon: Eye,
    stat: 'Real-time telemetry',
    detail: 'Continuous surveillance of opens, downloads, and device origins.',
    colSpan: 'lg:col-span-5',
  },
  {
    id: 'intelligence',
    title: 'Risk Intelligence',
    description: 'Understand unusual activity through explainable insights.',
    icon: Activity,
    stat: 'SHAP causal factors',
    detail: 'Calibrated anomaly scoring without black-box guesswork.',
    colSpan: 'lg:col-span-5',
  },
  {
    id: 'control',
    title: 'Institutional Control',
    description: 'Manage users, permissions and audit activity.',
    icon: ShieldCheck,
    stat: 'Immutable ledger',
    detail: 'Role-based access enforcement and cryptographic audit trail.',
    colSpan: 'lg:col-span-7',
  },
];

export function MinimalFeatureShowcase() {
  const [activeFeature, setActiveFeature] = useState(null);

  return (
    <section id="platform" className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8 pt-4 pb-8 scroll-mt-24">
      {/* SECTION HEADER */}
      <div className="border-b border-[#DFE4D9] dark:border-[#454D42] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#9CAF88]">
            CORE CAPABILITIES
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-[#242922] dark:text-[#F7F5EF] mt-1">
            Engineered for academic authority
          </h2>
        </div>
        <p className="text-xs text-[#536052] dark:text-[#D1D6CA] max-w-xs sm:text-right">
          Four foundational pillars safeguarding institutional scholarship.
        </p>
      </div>

      {/* ASYMMETRIC GRID (7 cols + 5 cols / 5 cols + 7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {features.map((item) => {
          const Icon = item.icon;
          const isSelected = activeFeature === item.id;

          return (
            <div
              key={item.id}
              onClick={() => setActiveFeature(isSelected ? null : item.id)}
              className={`${item.colSpan} bg-[#FFFFFF] dark:bg-[#30382F] border border-[#DFE4D9] dark:border-[#454D42] rounded-2xl p-6 sm:p-7 shadow-2xs hover:border-[#9CAF88] dark:hover:border-[#9CAF88] transition-all duration-200 cursor-pointer flex flex-col justify-between group`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-[#EEF1E9] dark:bg-[#282F26] flex items-center justify-center text-[#9CAF88] group-hover:scale-105 transition-transform">
                    <Icon className="w-5 h-5 text-[#9CAF88]" />
                  </div>
                  <span className="text-[11px] font-mono text-[#838A7E] dark:text-[#8E9888]">
                    {item.stat}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h3 className="font-serif text-xl font-bold text-[#242922] dark:text-[#F7F5EF]">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#536052] dark:text-[#D1D6CA] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-[#DFE4D9]/60 dark:border-[#454D42]/60 flex items-center justify-between text-xs text-[#838A7E] dark:text-[#8E9888]">
                <span className="text-[11px]">{item.detail}</span>
                <span className="text-[#9CAF88] group-hover:text-[#E85D3F] transition-colors">
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default MinimalFeatureShowcase;
