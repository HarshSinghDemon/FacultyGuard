/**
 * SECTION 3 — MINIMAL PRODUCT FEATURE SHOWCASE
 * Replaces the obsolete animated simulation with four clean, useful product feature presentations:
 * A. SECURE DOCUMENT VAULT
 * B. INTELLIGENT ACCESS MONITORING
 * C. EXPLAINABLE RISK ANALYSIS
 * D. INSTITUTIONAL CONTROL
 * 5 Brand Tokens: Linen (#F0ECE5), Obsidian (#111318), Gold (#C7A86B), Deep Green (#263B37), Sage (#7AA88E).
 */

import React from 'react';
import {
  FolderOpen,
  Activity,
  Sparkles,
  Sliders,
  Lock,
  FileText,
  ShieldCheck,
  CheckCircle2,
  Users,
  Eye,
  BarChart3,
  Clock,
  ArrowRight,
  ShieldAlert
} from 'lucide-react';
import { RiskMark, RiskPill } from '../common/RiskBadge.jsx';

export function MinimalFeatureShowcase() {
  return (
    <section id="platform" className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12 pt-6">
      <div className="border-b border-[#DDD8CE] dark:border-[#30383A] pb-4">
        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#263B37] dark:text-[#7AA88E]">
          CORE ARCHITECTURE
        </span>
        <h2 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#111318] dark:text-[#F0ECE5] mt-1">
          Four Pillars of Academic Document Security
        </h2>
        <p className="text-xs sm:text-sm text-[#555D59] dark:text-[#BBB9B0] mt-1 max-w-xl">
          Purpose-built for university departments, exam boards, and research enclaves.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* PILLAR A: SECURE DOCUMENT VAULT */}
        <div className="bg-[#FAF8F4] dark:bg-[#1B2026] border border-[#DDD8CE] dark:border-[#30383A] rounded-2xl p-6 sm:p-7 shadow-xs space-y-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#E8E4DA] dark:bg-[#232A30] text-[#263B37] dark:text-[#7AA88E] flex items-center justify-center border border-[#DDD8CE] dark:border-[#30383A]">
                <FolderOpen className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#838780] font-semibold">
                  Pillar A
                </span>
                <h3 className="font-heading font-bold text-lg text-[#111318] dark:text-[#F0ECE5]">
                  Secure Document Vault
                </h3>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-[#555D59] dark:text-[#BBB9B0] leading-relaxed">
              Store upcoming midterms, finals, confidential grading rubrics, and research drafts in segregated departmental enclaves with strict role-based access.
            </p>

            {/* Feature points */}
            <ul className="space-y-2 text-xs text-[#555D59] dark:text-[#BBB9B0] pt-1">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#237A53] dark:text-[#4ADE80] flex-shrink-0" />
                <span><strong>Department Segregation:</strong> Physics cannot access English exam repositories without explicit clearance.</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#237A53] dark:text-[#4ADE80] flex-shrink-0" />
                <span><strong>Granular Permissions:</strong> Lock documents to "Only me", "My department", or explicit colleague lists.</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#237A53] dark:text-[#4ADE80] flex-shrink-0" />
                <span><strong>Cryptographic Storage:</strong> AES-256 encryption at rest with automated SHA-256 checksum verification.</span>
              </li>
            </ul>
          </div>

          {/* Simple Interface Preview */}
          <div className="p-3.5 rounded-xl border border-[#DDD8CE] dark:border-[#30383A] bg-[#FFFFFF] dark:bg-[#232A30] text-xs font-mono space-y-2">
            <div className="flex items-center justify-between text-[#838780] text-[10px] uppercase">
              <span>Vault Permission Matrix</span>
              <span className="text-[#237A53] dark:text-[#4ADE80]">Enforced</span>
            </div>
            <div className="flex justify-between items-center text-[11px] pt-1 border-t border-[#DDD8CE]/60 dark:border-[#30383A]/60">
              <span className="text-[#111318] dark:text-[#F0ECE5]">Midterm Exam Draft</span>
              <span className="text-[#263B37] dark:text-[#7AA88E] font-bold">Only Me · Private</span>
            </div>
          </div>
        </div>

        {/* PILLAR B: INTELLIGENT ACCESS MONITORING */}
        <div className="bg-[#FAF8F4] dark:bg-[#1B2026] border border-[#DDD8CE] dark:border-[#30383A] rounded-2xl p-6 sm:p-7 shadow-xs space-y-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#E8E4DA] dark:bg-[#232A30] text-[#263B37] dark:text-[#7AA88E] flex items-center justify-center border border-[#DDD8CE] dark:border-[#30383A]">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#838780] font-semibold">
                  Pillar B
                </span>
                <h3 className="font-heading font-bold text-lg text-[#111318] dark:text-[#F0ECE5]">
                  Intelligent Access Monitoring
                </h3>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-[#555D59] dark:text-[#BBB9B0] leading-relaxed">
              Every document open, preview, download, and permission change is recorded in real time. Anomalous activity triggers automated triage alerts without interfering with ordinary teaching.
            </p>

            <ul className="space-y-2 text-xs text-[#555D59] dark:text-[#BBB9B0] pt-1">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#237A53] dark:text-[#4ADE80] flex-shrink-0" />
                <span><strong>Access Tracking:</strong> Immediate timestamps, reader name, verified department, and network IP.</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#237A53] dark:text-[#4ADE80] flex-shrink-0" />
                <span><strong>Unusual Activity Flags:</strong> Detects off-hour spikes (e.g. 2:00 am access), foreign IP ranges, and device swaps.</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#237A53] dark:text-[#4ADE80] flex-shrink-0" />
                <span><strong>Incident History:</strong> Permanent chronological timeline for academic integrity committee reviews.</span>
              </li>
            </ul>
          </div>

          {/* Simple Interface Preview */}
          <div className="p-3.5 rounded-xl border border-[#DDD8CE] dark:border-[#30383A] bg-[#FFFFFF] dark:bg-[#232A30] text-xs font-mono space-y-2">
            <div className="flex items-center justify-between text-[#838780] text-[10px] uppercase">
              <span>Telemetry Monitor</span>
              <span className="text-[#237A53] dark:text-[#4ADE80]">Active</span>
            </div>
            <div className="flex justify-between items-center text-[11px] pt-1 border-t border-[#DDD8CE]/60 dark:border-[#30383A]/60">
              <span className="text-[#111318] dark:text-[#F0ECE5]">Dr. Meera Nair (Chem)</span>
              <span className="text-[#555D59] dark:text-[#BBB9B0]">Opened · 10:14 am · Verified</span>
            </div>
          </div>
        </div>

        {/* PILLAR C: EXPLAINABLE RISK ANALYSIS */}
        <div id="security" className="bg-[#FAF8F4] dark:bg-[#1B2026] border border-[#DDD8CE] dark:border-[#30383A] rounded-2xl p-6 sm:p-7 shadow-xs space-y-5 flex flex-col justify-between scroll-mt-24">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#E8E4DA] dark:bg-[#232A30] text-[#263B37] dark:text-[#7AA88E] flex items-center justify-center border border-[#DDD8CE] dark:border-[#30383A]">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#838780] font-semibold">
                  Pillar C
                </span>
                <h3 className="font-heading font-bold text-lg text-[#111318] dark:text-[#F0ECE5]">
                  Explainable Risk Analysis
                </h3>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-[#555D59] dark:text-[#BBB9B0] leading-relaxed">
              No black-box machine learning confusion: every flagged anomaly explains exactly what factors raised suspicion, allowing faculty chairs and deans to make informed decisions.
            </p>

            <ul className="space-y-2 text-xs text-[#555D59] dark:text-[#BBB9B0] pt-1">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#237A53] dark:text-[#4ADE80] flex-shrink-0" />
                <span><strong>Calibrated Scoring:</strong> Continuous 0 to 100 risk probability based on historical academic baselines.</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#237A53] dark:text-[#4ADE80] flex-shrink-0" />
                <span><strong>SHAP Causal Breakdown:</strong> Transparent contribution bars showing time delta, velocity, and departmental mismatch.</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#237A53] dark:text-[#4ADE80] flex-shrink-0" />
                <span><strong>Understandable Terms:</strong> Plain English explanations designed for academic department heads, not data scientists.</span>
              </li>
            </ul>
          </div>

          {/* Simple Interface Preview */}
          <div className="p-3.5 rounded-xl border border-[#DDD8CE] dark:border-[#30383A] bg-[#FFFFFF] dark:bg-[#232A30] text-xs font-mono space-y-2">
            <div className="flex items-center justify-between text-[#838780] text-[10px] uppercase">
              <span>Causal Factors Breakdown</span>
              <span className="text-[#C7A86B]">Score: 91/100</span>
            </div>
            <div className="flex justify-between items-center text-[11px] pt-1 border-t border-[#DDD8CE]/60 dark:border-[#30383A]/60">
              <span className="text-[#B3261E] dark:text-[#F87171]">+41 papers in 6 min</span>
              <span className="text-[#555D59] dark:text-[#BBB9B0]">+0.34 SHAP Weight</span>
            </div>
          </div>
        </div>

        {/* PILLAR D: INSTITUTIONAL CONTROL */}
        <div className="bg-[#FAF8F4] dark:bg-[#1B2026] border border-[#DDD8CE] dark:border-[#30383A] rounded-2xl p-6 sm:p-7 shadow-xs space-y-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#E8E4DA] dark:bg-[#232A30] text-[#263B37] dark:text-[#7AA88E] flex items-center justify-center border border-[#DDD8CE] dark:border-[#30383A]">
                <Sliders className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#838780] font-semibold">
                  Pillar D
                </span>
                <h3 className="font-heading font-bold text-lg text-[#111318] dark:text-[#F0ECE5]">
                  Institutional Control
                </h3>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-[#555D59] dark:text-[#BBB9B0] leading-relaxed">
              Equip campus administrators, registrars, and IT security teams with immediate quarantine levers, certified faculty directories, and exportable audit logs.
            </p>

            <ul className="space-y-2 text-xs text-[#555D59] dark:text-[#BBB9B0] pt-1">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#237A53] dark:text-[#4ADE80] flex-shrink-0" />
                <span><strong>Faculty Management:</strong> Provision, verify, and govern faculty members and department affiliations.</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#237A53] dark:text-[#4ADE80] flex-shrink-0" />
                <span><strong>Administrative Controls:</strong> One-click account suspension and emergency file download freeze.</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#237A53] dark:text-[#4ADE80] flex-shrink-0" />
                <span><strong>Automated Digests:</strong> Weekly structured summaries sent directly to verified institutional inboxes.</span>
              </li>
            </ul>
          </div>

          {/* Simple Interface Preview */}
          <div className="p-3.5 rounded-xl border border-[#DDD8CE] dark:border-[#30383A] bg-[#FFFFFF] dark:bg-[#232A30] text-xs font-mono space-y-2">
            <div className="flex items-center justify-between text-[#838780] text-[10px] uppercase">
              <span>Registrar Action Console</span>
              <span className="text-[#237A53] dark:text-[#4ADE80]">Ready</span>
            </div>
            <div className="flex justify-between items-center text-[11px] pt-1 border-t border-[#DDD8CE]/60 dark:border-[#30383A]/60">
              <span className="text-[#111318] dark:text-[#F0ECE5]">Emergency Lockdown Lever</span>
              <span className="text-[#263B37] dark:text-[#7AA88E] font-bold">Configured</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default MinimalFeatureShowcase;
