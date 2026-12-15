/**
 * TERMS AND CONDITIONS PAGE (PHASE 13)
 * Template institutional governance terms — clearly marked placeholders for owner customization.
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { FileCheck2, ArrowLeft } from 'lucide-react';
import { EfferdHeader } from '../../components/landing/EfferdHeader.jsx';
import { EfferdFooter } from '../../components/landing/EfferdFooter.jsx';

export function TermsPage() {
  return (
    <div className="min-h-screen bg-[var(--ws-bg)] text-[var(--ws-text)] flex flex-col justify-between">
      <EfferdHeader />

      <main className="max-w-3xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
        <div className="space-y-3 border-b border-[var(--ws-border)] pb-6">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ws-accent)] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to home</span>
          </Link>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--ws-accent-subtle)] text-[var(--ws-accent)] text-xs font-medium ml-3">
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>Institutional Terms Template</span>
          </div>
          <h1 className="font-editorial text-4xl font-medium text-[var(--ws-text)]">Terms &amp; Conditions</h1>
          <p className="text-xs text-[var(--ws-text-secondary)]">
            Last updated: December 16, 2026 · Prepared for{' '}
            <span className="font-mono font-medium text-[var(--ws-text)]">[INSTITUTION LEGAL ENTITY NAME]</span>{' '}
            (Subject to institutional legal review prior to deployment.)
          </p>
        </div>

        <article className="space-y-6 text-sm text-[var(--ws-text-secondary)] leading-relaxed bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-2xl p-6 sm:p-8">
          <section className="space-y-2">
            <h2 className="font-editorial text-xl font-medium text-[var(--ws-text)]">1. Acceptable Institutional Use</h2>
            <p>
              Faculty Guard is provided exclusively for authorized academic, departmental, administrative, and examination-document workflows. Users agree not to upload malicious binaries, unlawful materials, or unauthorized copyrighted content outside institutional policy.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-editorial text-xl font-medium text-[var(--ws-text)]">2. Account &amp; Credential Responsibilities</h2>
            <p>
              Accounts are issued per verified individual. Faculty members and administrators must keep passwords, verification links, and passkeys confidential, and immediately report suspected unauthorized sign-ins through security notices or institutional IT support.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-editorial text-xl font-medium text-[var(--ws-text)]">3. Document Ownership &amp; Department Boundaries</h2>
            <p>
              Ownership and intellectual property rights over uploaded teaching materials and institutional documents remain governed by <span className="font-mono">[INSTITUTION NAME]</span> policy. Access controls (`Only me`, `My department`, explicit grants, or `Institution`) must be respected; attempting to bypass department isolation or signed-URL protections is strictly prohibited.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-editorial text-xl font-medium text-[var(--ws-text)]">4. Account Suspension &amp; Session Termination</h2>
            <p>
              Authorized Department Heads (within their assigned departments) and Institution Administrators may suspend accounts, revoke active sessions, or restrict suspicious documents during security investigations or administrative transitions. Actions are logged in the append-only audit trail.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-editorial text-xl font-medium text-[var(--ws-text)]">5. Service Availability &amp; Support</h2>
            <p>
              Platform administrators maintain backups and storage availability in good faith, without implied warranties beyond those defined in your institution&apos;s IT governance charter. For support inquiries:
            </p>
            <div className="p-4 rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] font-mono text-xs text-[var(--ws-text)] space-y-1">
              <div>Support Contact: [IT HELP DESK / REGISTRAR SUPPORT]</div>
              <div>Email: [support@institution.edu]</div>
            </div>
          </section>
        </article>
      </main>

      <EfferdFooter />
    </div>
  );
}

export default TermsPage;
