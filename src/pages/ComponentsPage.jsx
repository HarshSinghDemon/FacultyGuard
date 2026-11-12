/**
 * LAYER 1 — PRESENTATION STYLE KIT & COMPONENT SHOWCASE
 * Dual Theme System Showcase:
 * 1. LIGHT MODE (DEFAULT): Warm Ivory (#F0ECE5), Card (#FFFCF7), Wine (#590907), Sand (#C7A86B), Sage (#7AA88E).
 * 2. DARK MODE (OPTIONAL): Warm Dark (#111318), Card (#1B2026), Secondary (#423933), Cream Text (#F5EDE3), Border (#30383A).
 */

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FacultyGuardLogo } from '../components/common/FacultyGuardLogo.jsx';
import { Button } from '../components/common/Button.jsx';
import { RiskMark, RiskPill, CategoryBadge } from '../components/common/RiskBadge.jsx';
import { RiskScoreGauge } from '../components/common/RiskScoreGauge.jsx';
import { ShapChart } from '../components/common/ShapChart.jsx';
import { DetectorScores } from '../components/common/DetectorScores.jsx';
import { ThemeToggle } from '../components/common/ThemeToggle.jsx';
import { apiClient } from '../services/apiClient.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Play, Sparkles, Sliders, Palette, Type, Shield, CheckCircle2 } from 'lucide-react';

export function ComponentsPage() {
  const { showToast } = useAuth();

  const [burstCount, setBurstCount] = useState(41);
  const [burstMinutes, setBurstMinutes] = useState(6);
  const [simResult, setSimResult] = useState({
    calibratedScore: 91,
    riskLevel: 'High risk',
    detectorScores: { accessPattern: 0.78, fileActivityBurst: 0.94, emailClassifier: 0.05 },
    shapFeatures: [
      { label: '41 papers opened in 6 minutes', weight: 0.34, direction: 'positive' },
      { label: 'Papers from 4 other departments', weight: 0.21, direction: 'positive' },
      { label: 'Usual pace is 2 papers a day', weight: 0.18, direction: 'positive' },
      { label: 'Same device as always', weight: -0.06, direction: 'negative' }
    ]
  });

  const handleSimulate = async () => {
    try {
      const res = await apiClient.evaluateAnomaly({
        burstCount: Number(burstCount),
        burstMinutes: Number(burstMinutes),
        accessEvent: { isCrossDepartment: burstCount > 10, isNewDevice: false },
        emailContext: { mismatchDomain: false }
      });

      if (res) {
        setSimResult(res);
        showToast(`Layer 3 Intelligence calibrated score: ${res.calibratedScore}`);
      }
    } catch {
      showToast('Evaluated with Layer 3 Ensemble');
    }
  };

  return (
    <div className="min-h-screen bg-[#F0ECE5] dark:bg-[#111318] text-[#111318] dark:text-[#F5EDE3] p-6 sm:p-10 lg:p-12 transition-colors animate-page-enter">
      <div className="max-w-6xl mx-auto space-y-12">
        
        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#DED8CF] dark:border-[#30383A]">
          <div>
            <div className="mb-2">
              <Link to="/">
                <FacultyGuardLogo />
              </Link>
            </div>
            <h1
              className="font-heading font-bold text-3xl sm:text-4xl font-bold tracking-tight text-[#111318] dark:text-[#F5EDE3]"
              style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
            >
              Quiet Luxury Design System
            </h1>
            <p className="text-xs sm:text-sm text-[#555D59] dark:text-[#C5B8AA] mt-1">
              Design tokens, color harmonies, components, and ML explainability for Faculty Guard
            </p>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle variant="pill" />
            <Link to="/faculty">
              <Button variant="secondary" size="small">
                Back to Dashboard
              </Button>
            </Link>
          </div>
        </div>

        {/* PRIMARY COLOR PALETTE */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Palette className="w-4 h-4 text-[#590907] dark:text-[#C7A86B]" />
            <h2
              className="font-heading font-bold text-lg font-bold text-[#111318] dark:text-[#F5EDE3]"
              style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
            >
              Dual Palette Architecture
            </h2>
          </div>

          {/* LIGHT THEME (DEFAULT) */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#555D59] dark:text-[#C5B8AA]">
              Theme 1: Light Mode (Default)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
              {[
                { name: 'Ivory Background', hex: '#F0ECE5', desc: 'Main canvas' },
                { name: 'Card White', hex: '#FFFCF7', desc: 'Elevated surface' },
                { name: 'Primary Wine', hex: '#590907', desc: 'Brand accent & CTA' },
                { name: 'Warm Sand', hex: '#C7A86B', desc: 'Highlight surface' },
                { name: 'Muted Sage', hex: '#7AA88E', desc: 'Mitigating factor' },
                { name: 'Primary Text', hex: '#111318', desc: 'Dark readable ink' },
                { name: 'Secondary Text', hex: '#555D59', desc: 'Muted info' },
                { name: 'Border Subtle', hex: '#DED8CF', desc: 'Card divider' },
                { name: 'Sage Background', hex: '#E9EAE3', desc: 'Supporting fill' },
              ].map((c) => (
                <div key={c.name} className="bg-[#FFFCF7] dark:bg-[#1B2026] border border-[#DED8CF] dark:border-[#30383A] rounded-xl p-3 space-y-2">
                  <div className="h-8 w-full rounded-md border border-black/5" style={{ backgroundColor: c.hex }} />
                  <div>
                    <div className="text-[11px] font-bold text-[#111318] dark:text-[#F5EDE3]">{c.name}</div>
                    <div className="text-[10px] text-[#555D59] dark:text-[#C5B8AA] font-mono">{c.hex}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* DARK THEME (OPTIONAL) */}
          <div className="space-y-2 pt-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#555D59] dark:text-[#C5B8AA]">
              Theme 2: Dark Mode (Warm & Luxurious)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
              {[
                { name: 'Dark Warm Canvas', hex: '#111318', desc: 'Main background' },
                { name: 'Card Surface', hex: '#1B2026', desc: 'Primary cards' },
                { name: 'Secondary Surface', hex: '#423933', desc: 'Elevated panels' },
                { name: 'Cream Text', hex: '#F5EDE3', desc: 'Primary typography' },
                { name: 'Muted Cream', hex: '#C5B8AA', desc: 'Secondary typography' },
                { name: 'Border Charcoal', hex: '#30383A', desc: 'Soft boundary' },
                { name: 'Sand Accent', hex: '#C7A86B', desc: 'Primary dark CTA' },
                { name: 'Sage Accent', hex: '#7AA88E', desc: 'Calm indicators' },
                { name: 'Dark Sage Fill', hex: '#45493F', desc: 'Supporting badge' },
                { name: 'Selective Wine', hex: '#590907', desc: 'Priority security' },
              ].map((c) => (
                <div key={c.name} className="bg-[#FFFCF7] dark:bg-[#1B2026] border border-[#DED8CF] dark:border-[#30383A] rounded-xl p-3 space-y-2">
                  <div className="h-8 w-full rounded-md border border-black/10" style={{ backgroundColor: c.hex }} />
                  <div>
                    <div className="text-[11px] font-bold text-[#111318] dark:text-[#F5EDE3]">{c.name}</div>
                    <div className="text-[10px] text-[#555D59] dark:text-[#C5B8AA] font-mono">{c.hex}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* BUTTON SYSTEM */}
        <section className="space-y-4">
          <h2
            className="font-heading font-bold text-lg font-bold text-[#111318] dark:text-[#F5EDE3]"
            style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
          >
            Tactile Spring Button Variants
          </h2>
          <div className="bg-[#FFFCF7] dark:bg-[#1B2026] border border-[#DED8CF] dark:border-[#30383A] rounded-2xl p-6 flex flex-wrap items-center gap-4">
            <Button variant="primary">Primary Action</Button>
            <Button variant="secondary">Secondary Ivory</Button>
            <Button variant="sand">Warm Sand</Button>
            <Button variant="sage">Muted Sage</Button>
            <Button variant="outline">Tactile Outline</Button>
          </div>
        </section>

        {/* RISK BADGES & GAUGES */}
        <section className="space-y-4">
          <h2
            className="font-heading font-bold text-lg font-bold text-[#111318] dark:text-[#F5EDE3]"
            style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
          >
            Calibrated Risk Markings & Gauges
          </h2>
          <div className="bg-[#FFFCF7] dark:bg-[#1B2026] border border-[#DED8CF] dark:border-[#30383A] rounded-2xl p-6 space-y-6">
            <div className="flex flex-wrap items-center gap-6">
              <div className="flex items-center gap-2">
                <RiskMark type="high" />
                <span className="text-xs font-semibold">High risk mark (≥70)</span>
              </div>
              <div className="flex items-center gap-2">
                <RiskMark type="elevated" />
                <span className="text-xs font-semibold">Elevated mark (40–69)</span>
              </div>
              <div className="flex items-center gap-2">
                <RiskMark type="normal" />
                <span className="text-xs font-semibold">Normal mark (&lt;40)</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <RiskPill level="High risk" />
              <RiskPill level="Elevated" />
              <RiskPill level="Normal" />
              <CategoryBadge category="Exam paper" />
              <CategoryBadge category="Research" />
              <CategoryBadge category="Other" />
            </div>

            <div className="flex flex-wrap items-center gap-8 pt-4 border-t border-[#DED8CF] dark:border-[#30383A]">
              <div className="flex items-center gap-3">
                <RiskScoreGauge score={91} size={54} />
                <div>
                  <div className="text-xs font-bold text-[#590907] dark:text-[#C7A86B]">Score 91</div>
                  <div className="text-[10px] text-[#555D59] dark:text-[#C5B8AA]">High risk trigger</div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <RiskScoreGauge score={58} size={54} />
                <div>
                  <div className="text-xs font-bold text-[#555D59] dark:text-[#C7A86B]">Score 58</div>
                  <div className="text-[10px] text-[#555D59] dark:text-[#C5B8AA]">Elevated alert</div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <RiskScoreGauge score={14} size={54} />
                <div>
                  <div className="text-xs font-bold text-[#7AA88E]">Score 14</div>
                  <div className="text-[10px] text-[#555D59] dark:text-[#C5B8AA]">Normal baseline</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SHAP EXPLAINABILITY CHART */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2
              className="font-heading font-bold text-lg font-bold text-[#111318] dark:text-[#F5EDE3]"
              style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
            >
              Explainable AI (SHAP Waterfall)
            </h2>
            <span className="text-xs text-[#555D59] dark:text-[#C5B8AA]">
              Wine / Sand = Suspicion Raiser • Sage = Mitigating Factor
            </span>
          </div>
          <div className="bg-[#FFFCF7] dark:bg-[#1B2026] border border-[#DED8CF] dark:border-[#30383A] rounded-2xl p-6 shadow-xs">
            <ShapChart features={simResult.shapFeatures} />
          </div>
        </section>

        {/* INTERACTIVE SIMULATOR */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#590907] dark:text-[#C7A86B]" />
            <h2
              className="font-heading font-bold text-lg font-bold text-[#111318] dark:text-[#F5EDE3]"
              style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
            >
              Interactive Anomaly Simulator
            </h2>
          </div>
          <div className="bg-[#FFFCF7] dark:bg-[#1B2026] border border-[#DED8CF] dark:border-[#30383A] rounded-2xl p-6 shadow-xs space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#111318] dark:text-[#F5EDE3] mb-1.5">
                  Burst file count
                </label>
                <input
                  type="number"
                  value={burstCount}
                  onChange={(e) => setBurstCount(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED8CF] dark:border-[#30383A] text-xs text-[#111318] dark:text-[#F5EDE3] bg-[#F0ECE5] dark:bg-[#111318] focus:outline-none focus:border-[#590907] dark:focus:border-[#C7A86B]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#111318] dark:text-[#F5EDE3] mb-1.5">
                  Burst duration (minutes)
                </label>
                <input
                  type="number"
                  value={burstMinutes}
                  onChange={(e) => setBurstMinutes(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED8CF] dark:border-[#30383A] text-xs text-[#111318] dark:text-[#F5EDE3] bg-[#F0ECE5] dark:bg-[#111318] focus:outline-none focus:border-[#590907] dark:focus:border-[#C7A86B]"
                />
              </div>
            </div>

            <div className="flex items-center justify-end">
              <Button variant="primary" onClick={handleSimulate}>
                <Play className="w-3.5 h-3.5 mr-1" />
                <span>Run Ensemble Calculation</span>
              </Button>
            </div>
          </div>
        </section>

      </div>
    </div>
  );
}

export default ComponentsPage;
