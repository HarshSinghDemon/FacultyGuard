/**
 * FacultyProductGallery.tsx — Original Interactive Product Gallery
 * Independent alternative inspired by product gallery showcases (no Pro assets/source).
 * Displays 1 featured live-component application preview + 4 selectable cards.
 * Keyboard accessible (ArrowLeft/ArrowRight), restrained motion, respects prefers-reduced-motion,
 * and contains zero fabricated security counts or synthetic alerts.
 */

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShieldCheck,
  FolderLock,
  Activity,
  BarChart3,
  FileText,
  Lock,
} from 'lucide-react';
import { CategoryBadge, RiskPill } from '../common/RiskBadge.jsx';
import {
  InputClearWithDissolve,
  ToggleSwitch,
  Tooltip,
  LearnMoreHover,
} from '../transitions/index.jsx';
import {
  DocumentStackIllustration,
  DocumentSearchIllustration,
  SecurityNodeNetworkSvg,
} from './OriginalIllustrations';

type GalleryTabId = 'admin-overview' | 'document-vault' | 'security-activity' | 'weekly-report';

interface GalleryItem {
  id: GalleryTabId;
  title: string;
  subtitle: string;
  badge: string;
  icon: React.ComponentType<{ className?: string }>;
  route: string;
  ctaLabel: string;
}

const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'admin-overview',
    title: 'Administrator overview',
    subtitle: 'Department isolation & review queue',
    badge: 'Administration',
    icon: ShieldCheck,
    route: '/admin/login',
    ctaLabel: 'Open admin console',
  },
  {
    id: 'document-vault',
    title: 'Faculty document vault',
    subtitle: 'Private department folders & search',
    badge: 'Storage',
    icon: FolderLock,
    route: '/login',
    ctaLabel: 'Open faculty portal',
  },
  {
    id: 'security-activity',
    title: 'Security activity',
    subtitle: 'Plain-language sharing & access rules',
    badge: 'Controls',
    icon: Activity,
    route: '/login',
    ctaLabel: 'Manage access rules',
  },
  {
    id: 'weekly-report',
    title: 'Weekly report',
    subtitle: 'Honest digests with prior-week context',
    badge: 'Reporting',
    icon: BarChart3,
    route: '/admin/login',
    ctaLabel: 'View weekly audit report',
  },
];

const PREVIEW_FILES = [
  { id: 'prev-1', name: 'Course Syllabus Outline', note: 'Department scoped', category: 'Curriculum & Syllabus', pill: 'Routine' },
  { id: 'prev-2', name: 'Final Examination Paper', note: 'Restricted storage', category: 'Exam Papers', pill: 'Protected' },
  { id: 'prev-3', name: 'Laboratory Safety Manual', note: 'Shared within unit', category: 'Lab Manual', pill: 'Routine' },
];

export function FacultyProductGallery() {
  const [activeId, setActiveId] = useState<GalleryTabId>('document-vault');
  const [vaultQuery, setVaultQuery] = useState('');
  const [deptRuleEnabled, setDeptRuleEnabled] = useState(true);
  const [ownerAlertEnabled, setOwnerAlertEnabled] = useState(true);

  const activeItem = GALLERY_ITEMS.find((item) => item.id === activeId) || GALLERY_ITEMS[0];

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = GALLERY_ITEMS[(idx + 1) % GALLERY_ITEMS.length];
      setActiveId(next.id);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = GALLERY_ITEMS[(idx - 1 + GALLERY_ITEMS.length) % GALLERY_ITEMS.length];
      setActiveId(prev.id);
    }
  };

  const filteredFiles = PREVIEW_FILES.filter((f) => {
    const q = vaultQuery.trim().toLowerCase();
    if (!q) return true;
    return `${f.name} ${f.category} ${f.note}`.toLowerCase().includes(q);
  });

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="rounded-3xl border border-[var(--ws-border)] bg-[var(--ws-surface)] p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[var(--ws-border)] pb-5">
          <div>
            <span className="text-xs font-medium text-[var(--ws-text-secondary)]">Product gallery</span>
            <h2 className="font-editorial text-2xl sm:text-3xl font-medium tracking-tight text-[var(--ws-text)] mt-1">
              One workspace for teachers and administrators
            </h2>
          </div>
          <p className="text-xs text-[var(--ws-text-secondary)] max-w-sm">
            Select any workspace view below to inspect real Faculty Guard controls.
          </p>
        </div>

        {/* FEATURED LARGE PREVIEW STAGE */}
        <div className="rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface-alt)] p-5 sm:p-7 overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeItem.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
            >
              {/* Left editorial explanation */}
              <div className="lg:col-span-5 space-y-4">
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[var(--status-safe-bg)] border border-[var(--ws-border)] text-[11px] font-medium text-[var(--ws-text-secondary)]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#E85D3F]" />
                  <span>{activeItem.badge}</span>
                </div>

                <h3 className="font-editorial text-2xl font-medium text-[var(--ws-text)]">
                  {activeItem.title}
                </h3>

                <p className="text-sm text-[var(--ws-text-secondary)] leading-relaxed">
                  {activeItem.id === 'admin-overview' &&
                    'Administrators see real open alerts, department directory health, and private storage status in one uncluttered screen.'}
                  {activeItem.id === 'document-vault' &&
                    'Faculty members organize exam papers, syllabi, and manuals by department and open files through expiring signed links.'}
                  {activeItem.id === 'security-activity' &&
                    'Teachers adjust sharing rules in plain language without needing technical security configuration.'}
                  {activeItem.id === 'weekly-report' &&
                    'Automated summaries reflect verified institution logs and report prior-week baselines transparently.'}
                </p>

                <div className="pt-1">
                  <Link to={activeItem.route} className="inline-block">
                    <LearnMoreHover className="text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]">
                      {activeItem.ctaLabel}
                    </LearnMoreHover>
                  </Link>
                </div>
              </div>

              {/* Right real-UI composition (zero fabricated stats) */}
              <div className="lg:col-span-7">
                {activeItem.id === 'admin-overview' && (
                  <div className="bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-2xl p-5 space-y-4">
                    <div className="flex items-center justify-between border-b border-[var(--ws-border)] pb-3">
                      <span className="text-xs font-semibold text-[var(--ws-text)]">
                        Institutional separation architecture
                      </span>
                      <RiskPill level="Routine" />
                    </div>
                    <SecurityNodeNetworkSvg />
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="p-3 rounded-xl bg-[var(--status-safe-bg)] border border-[var(--ws-border)]">
                        <div className="font-medium text-[var(--ws-text)]">Private storage bucket</div>
                        <div className="text-[var(--ws-text-secondary)] mt-0.5">Signed URLs valid 120s</div>
                      </div>
                      <div className="p-3 rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)]">
                        <div className="font-medium text-[var(--ws-text)]">Server role checks</div>
                        <div className="text-[var(--ws-text-secondary)] mt-0.5">Department scoped RBAC</div>
                      </div>
                    </div>
                  </div>
                )}

                {activeItem.id === 'document-vault' && (
                  <div className="bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-2xl p-5 space-y-4">
                    <InputClearWithDissolve
                      value={vaultQuery}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setVaultQuery(e.target.value)}
                      onClear={() => setVaultQuery('')}
                      placeholder="Try filtering vault items (e.g. Exam, Safety)..."
                      inputClassName="bg-[var(--ws-surface)] text-[var(--ws-text)] border-[var(--ws-border)] placeholder:text-[var(--ws-text-muted)]"
                    />
                    <div className="divide-y divide-[var(--ws-border)] border border-[var(--ws-border)] rounded-xl overflow-hidden">
                      {filteredFiles.length === 0 ? (
                        <div className="p-6 text-center space-y-2 bg-[var(--ws-surface-alt)]">
                          <DocumentSearchIllustration />
                          <div className="text-xs font-medium text-[var(--ws-text)]">
                            No preview items match "{vaultQuery}"
                          </div>
                        </div>
                      ) : (
                        filteredFiles.map((file) => (
                          <div
                            key={file.id}
                            className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 bg-[var(--ws-surface)]"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <FileText className="w-4 h-4 text-[var(--ws-accent)] flex-shrink-0" />
                              <div className="min-w-0">
                                <div className="text-xs font-medium text-[var(--ws-text)] truncate">
                                  {file.name}
                                </div>
                                <div className="text-[11px] text-[var(--ws-text-secondary)]">{file.note}</div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <CategoryBadge category={file.category} />
                              <Tooltip label={`Visibility: ${file.note}`}>
                                <span className="cursor-default">
                                  <RiskPill level={file.pill} />
                                </span>
                              </Tooltip>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {activeItem.id === 'security-activity' && (
                  <div className="bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-2xl p-5 space-y-3.5">
                    <div className="p-3.5 rounded-xl bg-[var(--status-safe-bg)] border border-[var(--ws-border)] flex items-center justify-between gap-4">
                      <div>
                        <div className="text-xs font-semibold text-[var(--ws-text)]">
                          Keep files restricted to my department
                        </div>
                        <div className="text-[11px] text-[var(--ws-text-secondary)]">
                          Blocks cross-department previews unless you name specific colleagues.
                        </div>
                      </div>
                      <ToggleSwitch checked={deptRuleEnabled} onChange={setDeptRuleEnabled} />
                    </div>

                    <div className="p-3.5 rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] flex items-center justify-between gap-4">
                      <div>
                        <div className="text-xs font-semibold text-[var(--ws-text)]">
                          Alert me on unusual download spikes
                        </div>
                        <div className="text-[11px] text-[var(--ws-text-secondary)]">
                          Creates a plain-English security notice when access habits change.
                        </div>
                      </div>
                      <ToggleSwitch checked={ownerAlertEnabled} onChange={setOwnerAlertEnabled} />
                    </div>
                  </div>
                )}

                {activeItem.id === 'weekly-report' && (
                  <div className="bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-2xl p-5 space-y-4">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <div className="text-xs font-semibold text-[var(--ws-text)]">
                          Weekly audit digest structure
                        </div>
                        <p className="text-[11px] text-[var(--ws-text-secondary)] mt-0.5">
                          Real counts populate from verified audit logs once faculty members open files.
                        </p>
                      </div>
                      <DocumentStackIllustration className="scale-75 origin-right" />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {['Total file opens', 'People who opened files', 'Items needing review'].map((col) => (
                        <div key={col} className="p-3.5 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface-alt)] space-y-1">
                          <div className="text-[11px] text-[var(--ws-text-secondary)]">{col}</div>
                          <div className="font-editorial text-xl font-medium text-[var(--ws-text)]">Live</div>
                          <div className="text-[10px] text-[var(--ws-text-muted)]">No prior week baseline</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* 4 SUPPORTING SELECTOR CARDS */}
        <div
          role="tablist"
          aria-label="Workspace preview views"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5"
        >
          {GALLERY_ITEMS.map((item, idx) => {
            const Icon = item.icon;
            const selected = item.id === activeId;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveId(item.id)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className={`text-left rounded-2xl p-4 border transition-all duration-200 motion-reduce:transition-none cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ws-accent)] ${
                  selected
                    ? 'bg-[var(--status-safe-bg)] border-[var(--ws-accent)] shadow-2xs -translate-y-0.5'
                    : 'bg-[var(--ws-surface-alt)] border-[var(--ws-border)] hover:bg-[var(--ws-surface-subtle)] hover:-translate-y-0.5'
                }`}
              >
                <div className="flex items-center justify-between mb-2.5">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      selected
                        ? 'bg-[var(--ws-surface)] text-[var(--ws-text)] border border-[var(--ws-border)]'
                        : 'bg-[var(--ws-surface)]/80 text-[var(--ws-text-secondary)]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  {selected && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--ws-text)]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#E85D3F]" />
                      Active
                    </span>
                  )}
                </div>
                <div className="text-sm font-medium text-[var(--ws-text)]">{item.title}</div>
                <div className="text-xs text-[var(--ws-text-secondary)] mt-0.5 leading-snug">{item.subtitle}</div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default FacultyProductGallery;
