/**
 * DESIGN SYSTEM & STYLE SHOWCASE — Warm Editorial Dual-Identity Workspace System
 * Displays core palette tokens, Admin vs Faculty themes, and every shared primitive.
 */

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderOpen, ShieldCheck, SlidersHorizontal, Users } from 'lucide-react';
import { FacultyGuardLogo } from '../components/common/FacultyGuardLogo.jsx';
import { ThemeToggle } from '../components/common/ThemeToggle.jsx';
import { Button } from '../components/common/Button.jsx';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '../components/common/Card.jsx';
import { Input, Select, SearchField } from '../components/common/FormFields.jsx';
import { DataTable, Pagination } from '../components/common/DataTable.jsx';
import { Tabs } from '../components/common/Tabs.jsx';
import { ConfirmDialog } from '../components/common/ConfirmDialog.jsx';
import { EmptyState, ErrorState, Avatar, Breadcrumbs } from '../components/common/FeedbackStates.jsx';
import { RiskPill, CategoryBadge } from '../components/common/RiskBadge.jsx';
import { RiskScoreGauge } from '../components/common/RiskScoreGauge.jsx';
import { PasswordInput } from '../components/common/PasswordInput.jsx';
import { AdminControlHeader } from '../components/admin/AdminControlHeader.jsx';
import { SecurityNodeCubes } from '../components/admin/SecurityNodeCubes.jsx';
import { AdminConnectivityCard } from '../components/threeui/AdminConnectivityCard.tsx';
import { DocumentVaultLayers } from '../components/threeui/DocumentVaultLayers.tsx';

export function ComponentsPage() {
  const [samplePw, setSamplePw] = useState('');
  const [sampleName, setSampleName] = useState('');
  const [sampleDept, setSampleDept] = useState('Physics');
  const [searchValue, setSearchValue] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  const [page, setPage] = useState(1);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const palette = [
    { name: 'Warm Ivory Canvas', hex: '#F6F1E8' },
    { name: 'Elevated Surface', hex: '#FFFCF6' },
    { name: 'Pale Sage', hex: '#E9EBDD' },
    { name: 'Soft Sand', hex: '#E8D2B5' },
    { name: 'Deep Olive (Faculty CTA)', hex: '#68744E' },
    { name: 'Admin Olive Sidebar', hex: '#252D22' },
    { name: 'Terracotta Accent', hex: '#C96A4B' },
    { name: 'Deep Charcoal Text', hex: '#353528' },
  ];

  const sampleRows = [
    { id: 'doc-1', title: 'CS301 Mid-Term Rubric.pdf', dept: 'Computer Science', owner: 'Dr. Ananya Rao', level: 'Routine' },
    { id: 'doc-2', title: 'PHY204 Lab Safety Assessment.pdf', dept: 'Physics', owner: 'Prof. Harsh Singh', level: 'Unusual' },
    { id: 'doc-3', title: 'BIO112 Grant Proposal Draft.docx', dept: 'Biology', owner: 'Dr. Meera Nair', level: 'Needs attention' },
  ];

  const sampleColumns = [
    { key: 'title', label: 'Document', render: (row) => <span className="font-medium">{row.title}</span> },
    { key: 'dept', label: 'Department' },
    { key: 'owner', label: 'Custodian' },
    { key: 'level', label: 'Status', render: (row) => <RiskPill level={row.level} /> },
  ];

  return (
    <div className="min-h-screen bg-[var(--ws-bg)] text-[var(--ws-text)] p-6 sm:p-10 lg:p-12 transition-colors duration-200">
      <div className="max-w-6xl mx-auto space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--ws-border)]">
          <div>
            <Link to="/" className="inline-block mb-3">
              <FacultyGuardLogo subtitle="Design System" />
            </Link>
            <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[var(--ws-text)]">
              Faculty Guard Design System
            </h1>
            <p className="text-sm text-[var(--ws-text-secondary)] mt-1">
              Dual Light &amp; Dark visual language uniting Executive Admin Command &amp; Personal Faculty Workspace.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle variant="pill" />
            <Link to="/">
              <Button variant="secondary" size="small">
                Back to Home
              </Button>
            </Link>
          </div>
        </div>

        {/* PALETTE TOKENS */}
        <section className="space-y-4">
          <h2 className="font-editorial text-2xl font-medium text-[var(--ws-text)]">Core Palette Tokens</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {palette.map((item) => (
              <Card key={item.name} className="p-3 space-y-2">
                <div
                  className="h-12 rounded-xl border border-[var(--ws-border)]"
                  style={{ backgroundColor: item.hex }}
                />
                <div className="text-xs font-semibold text-[var(--ws-text)]">{item.name}</div>
                <div className="font-mono text-[11px] text-[var(--ws-text-secondary)]">{item.hex}</div>
              </Card>
            ))}
          </div>
        </section>

        {/* EXECUTIVE ADMIN MASTHEAD PREVIEW */}
        <section className="space-y-4 admin-workspace">
          <h2 className="font-editorial text-2xl font-medium text-[var(--ws-text)]">
            Admin Executive Control Identity
          </h2>
          <AdminControlHeader
            user={{ name: 'Registrar Office', role: 'admin', department: 'Administration' }}
            alerts={2}
            faculty={42}
            departments={6}
            documents={128}
          />
        </section>

        {/* BUTTONS, INDICATORS, FORMS & TABS */}
        <section className="space-y-4">
          <h2 className="font-editorial text-2xl font-medium text-[var(--ws-text)]">
            Shared Primitives &amp; Workspace Controls
          </h2>
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Interactive Component Matrix</CardTitle>
                <CardDescription>
                  Accessible controls with shared CSS variables across Light and Dark workspaces.
                </CardDescription>
              </div>
              <Breadcrumbs
                rootLabel="Design System"
                items={[{ label: 'Primitives' }, { label: 'Controls' }]}
              />
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="primary">Primary Olive</Button>
                <Button variant="executive">Executive Control</Button>
                <Button variant="accent">Terracotta Action</Button>
                <Button variant="sand">Soft Sand</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="dangerOutline" onClick={() => setConfirmOpen(true)}>
                  Open Confirm Dialog
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[var(--ws-border)]">
                <Avatar name="Harsh Singh" size="sm" />
                <Avatar name="Ananya Rao" size="md" />
                <RiskPill level="Routine" />
                <RiskPill level="Unusual" />
                <RiskPill level="Needs attention" />
                <CategoryBadge category="Exam Papers" />
                <CategoryBadge category="Research" />
                <CategoryBadge category="Lab Manual" />
                <RiskScoreGauge score={24} size={52} />
              </div>

              <Tabs
                activeTab={activeTab}
                onChange={setActiveTab}
                tabs={[
                  { id: 'overview', label: 'Overview', icon: ShieldCheck, count: 3 },
                  { id: 'faculty', label: 'Faculty Directory', icon: Users, count: 18 },
                  { id: 'controls', label: 'Policy Controls', icon: SlidersHorizontal },
                ]}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
                <Input
                  id="ds-name"
                  label="Academic Custodian"
                  value={sampleName}
                  onChange={(e) => setSampleName(e.target.value)}
                  placeholder="Dr. A. Sharma"
                  hint="Verified institutional display name"
                />
                <Select
                  id="ds-dept"
                  label="Department"
                  value={sampleDept}
                  onChange={(e) => setSampleDept(e.target.value)}
                >
                  <option value="Physics">Physics</option>
                  <option value="Computer Science">Computer Science</option>
                  <option value="Biology">Biology</option>
                </Select>
                <PasswordInput
                  id="showcase-pw"
                  name="password"
                  label="Interactive Password Input"
                  value={samplePw}
                  onChange={(e) => setSamplePw(e.target.value)}
                  placeholder="Type to verify visibility toggle"
                />
              </div>

              <div className="max-w-md">
                <SearchField
                  value={searchValue}
                  onChange={(e) => setSearchValue(e.target.value)}
                  onClear={() => setSearchValue('')}
                  placeholder="Search documents or departments..."
                />
              </div>
            </CardContent>
            <CardFooter>
              <span className="text-xs text-[var(--ws-text-secondary)]">
                Tab selected: <span className="font-mono font-medium text-[var(--ws-text)]">{activeTab}</span>
              </span>
              <span className="text-xs text-[var(--ws-text-muted)]">Keyboard ArrowLeft / ArrowRight enabled</span>
            </CardFooter>
          </Card>
        </section>

        {/* DATA TABLE, EMPTY & ERROR STATES */}
        <section className="space-y-4">
          <h2 className="font-editorial text-2xl font-medium text-[var(--ws-text)]">
            Structured Data Table &amp; Feedback States
          </h2>
          <DataTable columns={sampleColumns} rows={sampleRows} />
          <Pagination
            page={page}
            totalPages={3}
            totalItems={9}
            pageSize={3}
            onPageChange={setPage}
          />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
            <Card>
              <EmptyState
                icon={FolderOpen}
                title="No matching documents"
                description="Reset filters or upload a new protected file into your department archive."
              />
            </Card>
            <ErrorState
              title="Telemetry temporarily unavailable"
              message="Demonstrating consistent non-blocking alert feedback across workspaces."
              onRetry={() => setConfirmOpen(true)}
            />
          </div>
        </section>

        {/* THREEUI ARCHITECTURE VISUALS */}
        <section className="space-y-4">
          <h2 className="font-editorial text-2xl font-medium text-[var(--ws-text)]">
            ThreeUI Community Architecture Visualizations
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <AdminConnectivityCard departmentCount={6} memberCount={42} />
            <SecurityNodeCubes />
          </div>
          <Card className="p-6 flex flex-col sm:flex-row items-center gap-6">
            <DocumentVaultLayers className="mx-0 flex-shrink-0" />
            <div className="space-y-1">
              <div className="text-sm font-semibold text-[var(--ws-text)]">
                Document Vault — Layered Planes
              </div>
              <p className="text-xs text-[var(--ws-text-secondary)] leading-relaxed">
                Subtle architectural depth visual shown in empty vault states without obscuring data tables.
              </p>
            </div>
          </Card>
        </section>
      </div>

      <ConfirmDialog
        isOpen={confirmOpen}
        title="Verify confirmation modal"
        description="Confirmation dialogs use semantic surface, contrast, and Escape-key dismissal across both Light and Dark themes."
        confirmLabel="Understood"
        variant="primary"
        onConfirm={() => setConfirmOpen(false)}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}

export default ComponentsPage;
