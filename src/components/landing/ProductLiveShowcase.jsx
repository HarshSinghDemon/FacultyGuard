/**
 * ProductLiveShowcase.jsx — Section 5: Real Product Interface Showcase
 * Soft Botanical Enterprise · Sage × Warm Ivory × Tomato
 * Real application components: Document Vault & Weekly Access Telemetry preview.
 */

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  ShieldCheck,
  Eye,
  SlidersHorizontal,
  ChevronRight,
  ArrowUpRight,
  Download,
  Lock,
  BarChart3
} from 'lucide-react';

const sampleDocs = [
  { id: '1', name: 'Physics Sem 3 paper.pdf', dept: 'Physics', accesses: 3, risk: '0.91 High', riskColor: 'bg-[#FCE9E7] text-[#E85D3F]' },
  { id: '2', name: 'Thin film study draft.pdf', dept: 'Physics', accesses: 1, risk: '0.58 Med', riskColor: 'bg-[#FEF3C7] text-[#D97706]' },
  { id: '3', name: 'Physics Sem 3 answer key.pdf', dept: 'Physics', accesses: 1, risk: '0.74 High', riskColor: 'bg-[#FCE9E7] text-[#E85D3F]' },
  { id: '4', name: 'Sem 2 question bank.xlsx', dept: 'Physics', accesses: 1, risk: '0.09 Safe', riskColor: 'bg-[#E5F4EB] text-[#2D6A4F]' },
  { id: '5', name: 'Optics lab manual.docx', dept: 'Physics', accesses: 1, risk: '0.04 Safe', riskColor: 'bg-[#E5F4EB] text-[#2D6A4F]' },
];

export function ProductLiveShowcase() {
  const [selectedDoc, setSelectedDoc] = useState(sampleDocs[0]);

  return (
    <section id="security" className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6 pt-4 pb-12 scroll-mt-24">
      {/* SECTION HEADER */}
      <div className="border-b border-[#DFE4D9] dark:border-[#454D42] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#9CAF88]">
            PRODUCT EXPERIENCE
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-[#242922] dark:text-[#F7F5EF] mt-1">
            Institutional intelligence in practice
          </h2>
        </div>
        <Link
          to="/signup"
          className="text-xs font-semibold text-[#E85D3F] hover:underline inline-flex items-center gap-1"
        >
          <span>Open live workspace</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* SHOWCASE FRAME */}
      <div className="rounded-3xl border border-[#DFE4D9] dark:border-[#454D42] bg-[#FFFFFF] dark:bg-[#30382F] p-6 sm:p-8 shadow-xs space-y-6">
        
        {/* TOP STATUS STRIP */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#DFE4D9] dark:border-[#454D42]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#EEF1E9] dark:bg-[#282F26] flex items-center justify-center text-[#9CAF88]">
              <Lock className="w-4 h-4 text-[#9CAF88]" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#242922] dark:text-[#F7F5EF]">
                Academic Repository Enclave · Active
              </div>
              <div className="text-[11px] text-[#536052] dark:text-[#D1D6CA]">
                5 files guarded · Weekly digest synchronized
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full text-[10px] font-semibold bg-[#E5F4EB] text-[#2D6A4F] border border-[#2D6A4F]/20">
              Zero Vulnerabilities
            </span>
            <span className="px-3 py-1 rounded-full text-[10px] font-semibold bg-[#EEF1E9] text-[#536052] border border-[#DFE4D9]">
              SHA-256 Ledger
            </span>
          </div>
        </div>

        {/* DATA GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: DOCUMENT REPOSITORY (7 cols) */}
          <div className="lg:col-span-7 space-y-2">
            <div className="text-[11px] font-mono text-[#838A7E] uppercase tracking-wider pb-1">
              Guarded Documents
            </div>
            <div className="space-y-2">
              {sampleDocs.map((doc) => {
                const isSelected = selectedDoc.id === doc.id;
                return (
                  <div
                    key={doc.id}
                    onClick={() => setSelectedDoc(doc)}
                    className={`p-3.5 rounded-xl border transition-all duration-150 cursor-pointer flex items-center justify-between ${
                      isSelected
                        ? 'border-[#9CAF88] bg-[#EEF1E9]/60 dark:bg-[#282F26] shadow-2xs'
                        : 'border-[#DFE4D9] dark:border-[#454D42] bg-[#FFFFFF] dark:bg-[#30382F] hover:bg-[#EEF1E9]/30'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 pr-3">
                      <FileText className="w-4 h-4 text-[#9CAF88] flex-shrink-0" />
                      <div className="truncate">
                        <div className="text-xs font-semibold text-[#242922] dark:text-[#F7F5EF] truncate">
                          {doc.name}
                        </div>
                        <div className="text-[10px] text-[#838A7E] dark:text-[#8E9888]">
                          {doc.dept} · {doc.accesses} access{doc.accesses === 1 ? '' : 'es'}
                        </div>
                      </div>
                    </div>

                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold ${doc.riskColor} border border-current/20 flex-shrink-0`}>
                      {doc.risk}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* RIGHT: REAL-TIME TELEMETRY CARD (5 cols) */}
          <div className="lg:col-span-5 bg-[#EEF1E9] dark:bg-[#282F26] rounded-2xl border border-[#DFE4D9] dark:border-[#454D42] p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#DFE4D9] dark:border-[#454D42]">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#536052] dark:text-[#D1D6CA] font-bold">
                DOCUMENT TELEMETRY
              </span>
              <span className="text-[10px] text-[#838A7E]">Live Audit</span>
            </div>

            <div className="space-y-2">
              <h4 className="font-serif text-lg font-bold text-[#242922] dark:text-[#F7F5EF]">
                {selectedDoc.name}
              </h4>
              <p className="text-xs text-[#536052] dark:text-[#D1D6CA] leading-relaxed">
                Monitored for unusual access volume, off-campus device changes, and atypical review times.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs pt-1">
              <div className="p-3 rounded-xl bg-white dark:bg-[#30382F] border border-[#DFE4D9] dark:border-[#454D42] space-y-1">
                <span className="text-[10px] text-[#838A7E] block uppercase">Weekly Opens</span>
                <span className="font-serif text-2xl font-bold text-[#242922] dark:text-[#F7F5EF]">
                  {selectedDoc.accesses}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-white dark:bg-[#30382F] border border-[#DFE4D9] dark:border-[#454D42] space-y-1">
                <span className="text-[10px] text-[#838A7E] block uppercase">Anomaly Score</span>
                <span className="font-serif text-2xl font-bold text-[#E85D3F]">
                  {selectedDoc.risk.split(' ')[0]}
                </span>
              </div>
            </div>

            <div className="pt-2">
              <Link
                to="/signup"
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-[#E85D3F] hover:bg-[#CF5037] text-white text-xs font-semibold shadow-2xs transition-colors"
              >
                <span>Protect This Repository</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}

export default ProductLiveShowcase;
