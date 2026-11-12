/**
 * SecurityBenefits.jsx — Section 4: Why Academic Institutions Choose Faculty Guard
 * Minimal Product Feature Showcase
 * Mandatory 5-Brand Color System: Linen (#F0ECE5), Obsidian (#111318), Gold (#C7A86B), Deep Green (#263B37), Sage (#7AA88E).
 * Typography: Sora (headings), Inter (body/UI), JetBrains Mono (codes).
 */

import React from 'react';
import {
  FlaskConical,
  FileCheck2,
  BrainCircuit,
  Zap,
  CheckCircle2,
  Lock,
  ArrowRight
} from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { LearnMoreHover } from '../transitions/index.jsx';

const institutionalBenefits = [
  {
    id: 'research-ip',
    icon: FlaskConical,
    tag: 'RESEARCH IP SAFEGUARD',
    tagColor: 'text-[#C7A86B] bg-[#C7A86B]/10 border-[#C7A86B]/30',
    title: 'Research IP Protection',
    description:
      'Prevent unreleased grant proposals, clinical trial drafts, and pre-publication findings from silent exfiltration or unauthorized department dissemination.',
    metrics: 'AES-256 GCM encrypted at rest · Ephemeral access tokens',
    highlights: [
      'Automatic watermark embedding with requester credentials',
      'Instant departmental quarantine on bulk file download',
      'Pre-publication paper access history audit trail'
    ]
  },
  {
    id: 'exam-security',
    icon: FileCheck2,
    tag: 'INTEGRITY GUARANTEE',
    tagColor: 'text-[#263B37] dark:text-[#7AA88E] bg-[#263B37]/10 dark:bg-[#7AA88E]/10 border-[#263B37]/20 dark:border-[#7AA88E]/20',
    title: 'Exam Paper Security',
    description:
      'Cryptographically audit every view, preview, or export attempt prior to scheduled examinations. Eliminate internal exam leaks with immutable access logs.',
    metrics: 'Cryptographic SHA-256 access stamping · Zero blind spots',
    highlights: [
      'Time-fenced access windows per academic term',
      'Role-isolated print and preview permissions',
      'Dean-level incident alerts for off-hour exam key requests'
    ]
  },
  {
    id: 'explainable-anomaly',
    icon: BrainCircuit,
    tag: 'CAUSAL INTELLIGENCE',
    tagColor: 'text-[#7AA88E] bg-[#7AA88E]/10 border-[#7AA88E]/30',
    title: 'Explainable Anomaly Detection',
    description:
      'Distinguish legitimate late-night grading from anomalous exfiltration using multi-factor behavioral scoring and transparent SHAP causal explanations.',
    metrics: 'SHAP score breakdown · Contextual faculty grading patterns',
    highlights: [
      'Multi-factor evaluation: hour, location, device & velocity',
      'Clear, plain-English justifications for flagged events',
      'Zero black-box decisions — every alert is fully audit-ready'
    ]
  },
  {
    id: 'zero-friction',
    icon: Zap,
    tag: 'SEAMLESS ADOPTION',
    tagColor: 'text-[#263B37] dark:text-[#F0ECE5] bg-[#E8E4DA] dark:bg-[#232A30] border-[#DDD8CE] dark:border-[#30383A]',
    title: 'Zero Friction for Educators',
    description:
      'Drag-and-drop secure repository with automatic watermarking and access notifications. Faculty get peace of mind without workflow disruption.',
    metrics: 'Native browser interface · No clunky desktop agents',
    highlights: [
      'Weekly report digests delivered directly to faculty inbox',
      'One-click file revocation and emergency lock',
      'Integration with university SSO and Firebase Auth'
    ]
  }
];

export function SecurityBenefits() {
  return (
    <section id="for-institutions" className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12 pt-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#DDD8CE] dark:border-[#30383A] pb-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#E8E4DA] dark:bg-[#232A30] text-[#263B37] dark:text-[#7AA88E] text-[10px] font-mono font-semibold tracking-wider uppercase">
            <span>INSTITUTIONAL TRUST</span>
          </div>
          <h2 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#111318] dark:text-[#F0ECE5]">
            Why academic institutions choose Faculty Guard
          </h2>
          <p className="text-xs sm:text-sm text-[#555D59] dark:text-[#BBB9B0] leading-relaxed">
            Standard cloud storage provides basic permissions, but zero visibility into exfiltration patterns or compromised credentials. Faculty Guard adds an intelligent academic telemetry layer.
          </p>
        </div>

        <div className="shrink-0 flex items-center gap-3">
          <div className="px-3 py-2 rounded-xl border border-[#DDD8CE] dark:border-[#30383A] bg-[#FAF8F4] dark:bg-[#1B2026] text-right">
            <div className="text-[10px] font-mono uppercase text-[#838780] dark:text-[#767E80]">Audit Coverage</div>
            <div className="font-heading text-base font-bold text-[#263B37] dark:text-[#7AA88E]">100% Tamper-Proof</div>
          </div>
        </div>
      </div>

      {/* 4 Core Pillars Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {institutionalBenefits.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.id}
              className="bg-[#FAF8F4] dark:bg-[#1B2026] rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] p-6 sm:p-7 flex flex-col justify-between hover:border-[#263B37]/40 dark:hover:border-[#7AA88E]/40 transition-all shadow-xs group"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-[#E8E4DA] dark:bg-[#232A30] flex items-center justify-center text-[#263B37] dark:text-[#7AA88E] group-hover:scale-105 transition-transform">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span
                    className={cn(
                      'text-[10px] font-mono font-semibold px-2.5 py-0.5 rounded-full border',
                      item.tagColor
                    )}
                  >
                    {item.tag}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h3 className="font-heading text-lg font-bold text-[#111318] dark:text-[#F0ECE5]">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#555D59] dark:text-[#BBB9B0] leading-relaxed">
                    {item.description}
                  </p>
                </div>

                {/* Highlights List */}
                <div className="pt-2 border-t border-[#DDD8CE]/60 dark:border-[#30383A]/60 space-y-2">
                  {item.highlights.map((highlight, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-xs text-[#111318] dark:text-[#F0ECE5]">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#263B37] dark:text-[#7AA88E] shrink-0 mt-0.5" />
                      <span className="leading-tight">{highlight}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bottom Tag */}
              <div className="pt-5 mt-4 border-t border-[#DDD8CE]/60 dark:border-[#30383A]/60 flex items-center justify-between text-[11px] font-mono text-[#838780] dark:text-[#767E80]">
                <span>{item.metrics}</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default SecurityBenefits;
