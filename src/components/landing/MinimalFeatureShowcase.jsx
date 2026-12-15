/**
 * MinimalFeatureShowcase.jsx — Four Core Capabilities (Theme C)
 */

import React from 'react';
import { FolderLock, Eye, MessageSquareText, Building2 } from 'lucide-react';

const features = [
  {
    id: 'vault',
    title: 'Document Vault',
    description: 'Keep important academic files organized and protected.',
    icon: FolderLock,
    tone: 'bg-[var(--status-safe-bg)] text-[var(--status-safe-text)]',
    span: 'lg:col-span-7',
  },
  {
    id: 'monitoring',
    title: 'Access Monitoring',
    description: 'Know who accessed your documents and when.',
    icon: Eye,
    tone: 'bg-[var(--status-warn-bg)] text-[var(--status-warn-text)]',
    span: 'lg:col-span-5',
  },
  {
    id: 'insights',
    title: 'Security Insights',
    description: 'Understand unusual activity in plain language.',
    icon: MessageSquareText,
    tone: 'bg-[var(--status-alert-bg)] text-[var(--status-alert-text)]',
    span: 'lg:col-span-5',
  },
  {
    id: 'control',
    title: 'Institutional Control',
    description: 'Manage faculty, departments and permissions in one place.',
    icon: Building2,
    tone: 'bg-[var(--status-safe-bg)] text-[var(--status-safe-text)]',
    span: 'lg:col-span-7',
  },
];

export function MinimalFeatureShowcase() {
  return (
    <section id="platform" className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6 pt-4 pb-8 scroll-mt-24">
      <div className="border-b border-[var(--ws-border)] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <span className="text-xs font-medium text-[var(--ws-accent)]">Platform</span>
          <h2 className="font-editorial text-2xl sm:text-3xl font-medium tracking-tight text-[var(--ws-text)] mt-1">
            Built for everyday clarity
          </h2>
        </div>
        <p className="text-sm text-[var(--ws-text-secondary)] max-w-sm">
          Four essential tools designed for teachers and academic administrators.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {features.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.id}
              className={`${item.span} bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6`}
            >
              <div className={`w-10 h-10 rounded-xl ${item.tone} flex items-center justify-center`}>
                <Icon className="w-5 h-5" />
              </div>

              <div className="space-y-1.5">
                <h3 className="font-editorial text-xl font-medium text-[var(--ws-text)]">
                  {item.title}
                </h3>
                <p className="text-sm text-[var(--ws-text-secondary)] leading-relaxed">
                  {item.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default MinimalFeatureShowcase;
