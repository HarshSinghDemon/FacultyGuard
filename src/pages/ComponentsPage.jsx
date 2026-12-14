/**
 * DESIGN SYSTEM & STYLE SHOWCASE — Theme C (Warm Editorial)
 * Displays the confirmed Olive, Sand & Terracotta palette and core UI primitives.
 */

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FacultyGuardLogo } from '../components/common/FacultyGuardLogo.jsx';
import { Button } from '../components/common/Button.jsx';
import { RiskPill, CategoryBadge } from '../components/common/RiskBadge.jsx';
import { RiskScoreGauge } from '../components/common/RiskScoreGauge.jsx';
import { PasswordInput } from '../components/common/PasswordInput.jsx';
import { SecurityNodeCubes } from '../components/admin/SecurityNodeCubes.jsx';
import { AdminConnectivityCard } from '../components/threeui/AdminConnectivityCard.tsx';
import { DocumentVaultLayers } from '../components/threeui/DocumentVaultLayers.tsx';

export function ComponentsPage() {
  const [samplePw, setSamplePw] = useState('');

  const palette = [
    { name: 'Warm background', hex: '#F6F1E8' },
    { name: 'Card background', hex: '#FFFCF6' },
    { name: 'Pale olive', hex: '#E9EBDD' },
    { name: 'Soft sand', hex: '#E8D2B5' },
    { name: 'Olive primary', hex: '#68744E' },
    { name: 'Terracotta accent', hex: '#C96A4B' },
    { name: 'Primary charcoal', hex: '#353528' },
    { name: 'Secondary text', hex: '#716F5C' },
  ];

  return (
    <div className="min-h-screen bg-[#F6F1E8] text-[#353528] p-6 sm:p-10 lg:p-12">
      <div className="max-w-5xl mx-auto space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E5DDD0]">
          <div>
            <Link to="/" className="inline-block mb-3">
              <FacultyGuardLogo />
            </Link>
            <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[#353528]">
              Warm Editorial Design System
            </h1>
            <p className="text-sm text-[#716F5C] mt-1">
              Olive, sand, and terracotta primitives for Faculty Guard.
            </p>
          </div>
          <Link to="/">
            <Button variant="secondary" size="small">
              Back to Home
            </Button>
          </Link>
        </div>

        <section className="space-y-4">
          <h2 className="font-editorial text-2xl font-medium text-[#353528]">Palette</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {palette.map((item) => (
              <div key={item.name} className="bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl p-3 space-y-2">
                <div
                  className="h-12 rounded-xl border border-[#E5DDD0]"
                  style={{ backgroundColor: item.hex }}
                />
                <div className="text-xs font-semibold text-[#353528]">{item.name}</div>
                <div className="font-mono text-[11px] text-[#716F5C]">{item.hex}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="font-editorial text-2xl font-medium text-[#353528]">Controls & Indicators</h2>
          <div className="bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl p-6 space-y-6">
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary">Primary Olive</Button>
              <Button variant="accent">Terracotta Action</Button>
              <Button variant="secondary">Secondary Soft</Button>
              <Button variant="ghost">Ghost</Button>
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[#E5DDD0]">
              <RiskPill level="Routine" />
              <RiskPill level="Unusual" />
              <RiskPill level="Needs attention" />
              <CategoryBadge category="Exam Papers" />
              <CategoryBadge category="Research" />
              <CategoryBadge category="Lab Manual" />
              <RiskScoreGauge score={24} size={52} />
            </div>
            <div className="max-w-sm pt-4 border-t border-[#E5DDD0]">
              <PasswordInput
                id="showcase-pw"
                name="password"
                label="Interactive password field"
                value={samplePw}
                onChange={(e) => setSamplePw(e.target.value)}
                placeholder="Type to test password visibility"
              />
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="font-editorial text-2xl font-medium text-[#353528]">
            ThreeUI Community Architecture Visualizations
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <AdminConnectivityCard departmentCount={7} memberCount={0} />
            <SecurityNodeCubes />
          </div>
          <div className="bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl p-6 flex flex-col sm:flex-row items-center gap-6">
            <DocumentVaultLayers className="mx-0 flex-shrink-0" />
            <div className="space-y-1">
              <div className="text-sm font-semibold text-[#353528]">
                Document Vault — Layered Planes
              </div>
              <p className="text-xs text-[#716F5C] leading-relaxed">
                Subtle architectural depth visual shown in empty vault states without obscuring data tables.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
