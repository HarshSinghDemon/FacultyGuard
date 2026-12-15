/**
 * PRIVACY POLICY PAGE (PHASE 13)
 * Transparent institutional data & security template for review by legal/institution administrators.
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, ArrowLeft } from 'lucide-react';
import { EfferdHeader } from '../../components/landing/EfferdHeader.jsx';
import { EfferdFooter } from '../../components/landing/EfferdFooter.jsx';

export function PrivacyPolicyPage() {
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
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Institutional Privacy Notice</span>
          </div>
          <h1 className="font-editorial text-4xl font-medium text-[var(--ws-text)]">Privacy Policy</h1>
          <p className="text-xs text-[var(--ws-text-secondary)]">
            Last updated: December 16, 2026 · Policy Template for{' '}
            <span className="font-mono font-medium text-[var(--ws-text)]">[INSTITUTION LEGAL ENTITY NAME]</span>{' '}
            (Review by institutional counsel required prior to external publication.)
          </p>
        </div>

        <article className="space-y-6 text-sm text-[var(--ws-text-secondary)] leading-relaxed bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-2xl p-6 sm:p-8">
          <section className="space-y-2">
            <h2 className="font-editorial text-xl font-medium text-[var(--ws-text)]">1. Account Information Collected</h2>
            <p>
              When an account is registered or provisioned, Faculty Guard records your full name, institutional email address, assigned academic department, role (`faculty`, `head_of_dept`, or `admin`), email verification status, optional designation, and registered WebAuthn passkey public keys (hardware private keys never leave your device).
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-editorial text-xl font-medium text-[var(--ws-text)]">2. Uploaded Documents &amp; File Metadata</h2>
            <p>
              Academic files uploaded to the platform are stored in private institutional object storage alongside metadata such as display title, department, category, folder, file format, byte size, academic year, and explicit sharing permissions.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-editorial text-xl font-medium text-[var(--ws-text)]">3. File Access Tracking, IP Addresses &amp; Audit Logs</h2>
            <p>
              To protect institutional research and examination integrity, authenticated file operations (uploads, preview link issuance, signed downloads, permission grants/revocations, account suspensions, and sign-ins) generate append-only audit events capturing user UUID, role, department, timestamp, client User-Agent, and server-verified network IP address obtained from trusted hosting headers. Access logs are restricted strictly by role and never exposed publicly.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-editorial text-xl font-medium text-[var(--ws-text)]">4. Cookies &amp; Optional Analytics</h2>
            <p>
              Essential local storage and security tokens are required to keep you signed in and enforce role permissions. Optional public page analytics run only when you grant consent via the Cookie Preferences control and never capture file contents or personal account credentials.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-editorial text-xl font-medium text-[var(--ws-text)]">5. Service Providers &amp; Retention</h2>
            <p>
              Authentication services are backed by Google Firebase Auth and data/storage persistence by Supabase PostgreSQL &amp; Storage, subject to the institution&apos;s configured data retention window (default 365 days in institutional policy settings) and applicable academic data-protection laws.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-editorial text-xl font-medium text-[var(--ws-text)]">6. Your Rights &amp; Institutional Contact</h2>
            <p>
              Faculty members may inspect their own personal activity logs, download or remove their own documents (where policy permits), and update profile details. To request correction, export, or administrative review of account records, contact:
            </p>
            <div className="p-4 rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] font-mono text-xs text-[var(--ws-text)] space-y-1">
              <div>Data Protection Contact: [INSTITUTION PRIVACY OFFICER / REGISTRAR]</div>
              <div>Email: [privacy@institution.edu]</div>
              <div>Address: [INSTITUTION CAMPUS ADDRESS]</div>
            </div>
          </section>
        </article>
      </main>

      <EfferdFooter />
    </div>
  );
}

export default PrivacyPolicyPage;
