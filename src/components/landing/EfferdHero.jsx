/**
 * @efferd/hero-2 — Warm Editorial Hero Section (Theme C)
 * Palette: Warm background (#F6F1E8), Card (#FFFCF6), Pale olive (#E9EBDD),
 * Olive (#68744E), Sand (#E8D2B5), Terracotta (#C96A4B), Charcoal (#353528).
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, FolderLock, Lock, Eye, CheckCircle2 } from 'lucide-react';
import { DecorIcon } from '../common/DecorIcon.jsx';

export function EfferdHero() {
  return (
    <section className="relative w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-8 sm:pb-12">
      <div className="relative border border-[var(--ws-border)] rounded-3xl bg-[var(--ws-surface)] p-6 sm:p-10 lg:p-14 shadow-2xs overflow-visible">
        <DecorIcon position="top-left" />
        <DecorIcon position="top-right" />
        <DecorIcon position="bottom-left" />
        <DecorIcon position="bottom-right" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* LEFT: EDITORIAL COMPOSITION */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--status-safe-bg)] text-[var(--status-safe-text)] text-xs font-medium border border-[var(--status-safe-border)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C96A4B]" />
              <span>Academic Document Security</span>
            </div>

            <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[3.35rem] font-medium tracking-tight text-[var(--ws-text)] leading-[1.1]">
              Academic security, without the complexity.
            </h1>

            <p className="text-base sm:text-lg text-[var(--ws-text-secondary)] leading-relaxed max-w-xl">
              Organize academic documents, understand who accesses them and protect institutional research — all from one simple workspace.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[var(--ws-accent)] hover:bg-[var(--ws-accent-hover)] text-[var(--ws-accent-fg)] font-semibold text-sm shadow-2xs transition-colors"
              >
                <span>Sign In to Workspace</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <a
                href="#platform"
                className="text-sm font-medium text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] underline underline-offset-4 transition-colors"
              >
                Explore capabilities
              </a>
            </div>
          </div>

          {/* RIGHT: CALM OLIVE WORKSPACE ARCHITECTURE CARD */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[var(--ws-border-strong)] bg-[var(--ws-surface-subtle)] p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[var(--ws-border)]">
                <div className="flex items-center gap-2">
                  <FolderLock className="w-4 h-4 text-[var(--ws-accent)]" />
                  <span className="text-xs font-semibold text-[var(--ws-text)]">
                    Department Workspace
                  </span>
                </div>
                <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[var(--ws-surface)] text-[var(--status-safe-text)] border border-[var(--ws-border)]">
                  Private Storage
                </span>
              </div>

              <div className="space-y-2.5">
                <div className="p-3.5 rounded-xl bg-[var(--ws-surface)] border border-[var(--ws-border)] flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[var(--status-safe-bg)] text-[var(--status-safe-text)] flex items-center justify-center flex-shrink-0">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div className="space-y-0.5">
                    <div className="text-xs font-semibold text-[var(--ws-text)]">
                      Departmental Isolation
                    </div>
                    <p className="text-xs text-[var(--ws-text-secondary)]">
                      Files stay within their department unless shared explicitly.
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[var(--ws-surface)] border border-[var(--ws-border)] flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[var(--status-warn-bg)] text-[var(--status-warn-text)] flex items-center justify-center flex-shrink-0">
                    <Eye className="w-4 h-4" />
                  </div>
                  <div className="space-y-0.5">
                    <div className="text-xs font-semibold text-[var(--ws-text)]">
                      Clear Access Records
                    </div>
                    <p className="text-xs text-[var(--ws-text-secondary)]">
                      See who opened or downloaded a file in plain language.
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[var(--ws-surface)] border border-[var(--ws-border)] flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[var(--status-alert-bg)] text-[var(--status-alert-text)] flex items-center justify-center flex-shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div className="space-y-0.5">
                    <div className="text-xs font-semibold text-[var(--ws-text)]">
                      Actionable Notices
                    </div>
                    <p className="text-xs text-[var(--ws-text-secondary)]">
                      Simple alerts when unusual downloads or new sign-ins happen.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default EfferdHero;
