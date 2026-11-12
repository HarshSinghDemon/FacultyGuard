/**
 * LAYER 1 — PRESENTATION ADMIN SYSTEM SETTINGS PAGE
 * Quiet Luxury × Academic Authority × Modern Enterprise SaaS
 * Institution-wide threat calibration, ensemble threshold sensitivity, domain whitelisting, and emergency lockdown switch.
 */

import React, { useState, useEffect } from 'react';
import {
  AlertOctagon,
  Save,
  RotateCcw,
  CheckCircle2,
  Globe,
  Clock,
  Cpu,
  SlidersHorizontal
} from 'lucide-react';
import { Sidebar } from '../../components/Sidebar.jsx';
import { apiClient } from '../../shared/api/client.js';

export function AdminSettingsPage() {
  const [sensitivity, setSensitivity] = useState('Medium');
  const [burstWindowMinutes, setBurstWindowMinutes] = useState(10);
  const [burstThresholdCount, setBurstThresholdCount] = useState(5);
  const [allowedDomains, setAllowedDomains] = useState('college.edu, univ.ac.in, iit.ac.in');
  const [sessionTimeout, setSessionTimeout] = useState(60);
  const [emergencyLockdown, setEmergencyLockdown] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await apiClient.get('/admin/settings');
        if (res.data.settings) {
          const s = res.data.settings;
          setSensitivity(s.sensitivity || 'Medium');
          setBurstWindowMinutes(s.burstWindowMinutes || 10);
          setBurstThresholdCount(s.burstThresholdCount || 5);
          setAllowedDomains(s.allowedDomains || 'college.edu, univ.ac.in, iit.ac.in');
          setSessionTimeout(s.sessionTimeout || 60);
          setEmergencyLockdown(s.emergencyLockdown || false);
        }
      } catch (err) {
        console.error('Error fetching settings:', err);
      }
    };
    fetchSettings();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await apiClient.post('/admin/settings', {
        sensitivity,
        burstWindowMinutes: Number(burstWindowMinutes),
        burstThresholdCount: Number(burstThresholdCount),
        allowedDomains,
        sessionTimeout: Number(sessionTimeout),
        emergencyLockdown,
      });
      setFeedback('Institutional threat parameters calibrated and verified across all intelligence nodes.');
      setTimeout(() => setFeedback(''), 4000);
    } catch (err) {
      console.error('Error saving settings:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetDefaults = () => {
    setSensitivity('Medium');
    setBurstWindowMinutes(10);
    setBurstThresholdCount(5);
    setAllowedDomains('college.edu, univ.ac.in, iit.ac.in');
    setSessionTimeout(60);
    setEmergencyLockdown(false);
    setFeedback('Restored to default ISO-27001 institutional parameters.');
    setTimeout(() => setFeedback(''), 3000);
  };

  return (
    <div className="flex min-h-screen bg-[#F5F7F3] dark:bg-[#151B18] text-[#17251E] dark:text-[#F0F4EE] transition-colors">
      <Sidebar role="admin" />

      <main className="flex-1 p-6 sm:p-10 max-w-4xl overflow-y-auto t-page-enter">
        <div className="mb-8">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF0E7] dark:bg-[#222E27] text-[#17251E] dark:text-[#F0F4EE] text-[10px] font-bold uppercase tracking-wider mb-2 border border-[#DCE5DA] dark:border-[#35443A]">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#245B45] dark:text-[#78A88B]" />
            <span>Campus Threat Engine</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-[#17251E] dark:text-[#F0F4EE]">
            System settings & threat tuning
          </h1>
          <p className="text-sm text-[#5B6B60] dark:text-[#B2C0B5] mt-1.5">
            Ensemble calibration parameters, burst detection windows, academic domain whitelists, and emergency isolation.
          </p>
        </div>

        {feedback && (
          <div className="mb-6 p-4 rounded-2xl bg-[#E5F4EB] dark:bg-[#163023] border border-[#237A53]/30 text-xs font-semibold text-[#237A53] dark:text-[#4ADE80] flex items-center gap-2.5 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 text-[#237A53] flex-shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-6">
          {/* Emergency Lockdown Toggle */}
          <div
            className={`p-6 rounded-2xl border transition-all ${
              emergencyLockdown
                ? 'bg-[#FCE9E7] border-[#B3261E] dark:bg-[#3A1A18] dark:border-[#F87171]'
                : 'bg-[#FFFFFF] dark:bg-[#222E27] border-[#DCE5DA] dark:border-[#35443A]'
            } shadow-xs`}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                <div
                  className={`p-3 rounded-xl ${
                    emergencyLockdown
                      ? 'bg-[#B3261E] text-white'
                      : 'bg-[#FCE9E7] text-[#B3261E] dark:bg-[#3A1A18] dark:text-[#F87171]'
                  }`}
                >
                  <AlertOctagon className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-serif text-lg font-bold text-[#17251E] dark:text-[#F0F4EE]">
                    Emergency Institution Lockdown
                  </h3>
                  <p className="text-xs text-[#5B6B60] dark:text-[#B2C0B5] mt-1 max-w-lg leading-relaxed">
                    Immediately suspends all document downloads, decryptions, and external shares campus-wide. Read-only metadata view remains for administrative investigation.
                  </p>
                </div>
              </div>

              <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                <input
                  type="checkbox"
                  checked={emergencyLockdown}
                  onChange={(e) => setEmergencyLockdown(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-12 h-6 bg-[#DCE5DA] dark:bg-[#35443A] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-6 peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#B3261E]"></div>
              </label>
            </div>
          </div>

          {/* Anomaly Detection Sensitivity */}
          <div className="bg-[#FFFFFF] dark:bg-[#222E27] rounded-2xl border border-[#DCE5DA] dark:border-[#35443A] shadow-xs p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-[#DCE5DA] dark:border-[#35443A]">
              <Cpu className="w-5 h-5 text-[#245B45] dark:text-[#78A88B]" />
              <h3 className="font-serif text-base font-bold text-[#17251E] dark:text-[#F0F4EE]">
                Anomaly Detector Sensitivity
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              {[
                { level: 'Low', desc: 'Alerts only on extreme statistical anomalies (Score > 85).' },
                { level: 'Medium', desc: 'Balanced calibration for academic exam seasons (Score > 70).' },
                { level: 'High', desc: 'Strict zero-tolerance surveillance during active test sessions (Score > 50).' }
              ].map((opt) => (
                <div
                  key={opt.level}
                  onClick={() => setSensitivity(opt.level)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all ${
                    sensitivity === opt.level
                      ? 'border-[#245B45] dark:border-[#78A88B] bg-[#EAF0E7] dark:bg-[#2B3A31] text-[#17251E] dark:text-[#F0F4EE]'
                      : 'border-[#DCE5DA] dark:border-[#35443A] bg-[#F5F7F3] dark:bg-[#1C2721] hover:bg-[#EAF0E7]/40 text-[#5B6B60] dark:text-[#B2C0B5]'
                  }`}
                >
                  <div className="text-xs font-bold text-[#17251E] dark:text-[#F0F4EE] flex items-center justify-between">
                    <span>{opt.level} Sensitivity</span>
                    {sensitivity === opt.level && (
                      <span className="w-2.5 h-2.5 rounded-full bg-[#245B45] dark:bg-[#78A88B]" />
                    )}
                  </div>
                  <div className="text-[0.72rem] text-[#5B6B60] dark:text-[#B2C0B5] mt-1.5 leading-relaxed">
                    {opt.desc}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Burst Detector Window */}
          <div className="bg-[#FFFFFF] dark:bg-[#222E27] rounded-2xl border border-[#DCE5DA] dark:border-[#35443A] shadow-xs p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-[#DCE5DA] dark:border-[#35443A]">
              <Clock className="w-5 h-5 text-[#245B45] dark:text-[#78A88B]" />
              <h3 className="font-serif text-base font-bold text-[#17251E] dark:text-[#F0F4EE]">
                Burst Detector Parameters
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#17251E] dark:text-[#F0F4EE] mb-1.5">
                  Time Window (minutes)
                </label>
                <input
                  type="number"
                  min="1"
                  max="60"
                  value={burstWindowMinutes}
                  onChange={(e) => setBurstWindowMinutes(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE5DA] dark:border-[#35443A] text-xs text-[#17251E] dark:text-[#F0F4EE] bg-[#F5F7F3] dark:bg-[#1C2721] focus:outline-none focus:border-[#245B45]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#17251E] dark:text-[#F0F4EE] mb-1.5">
                  Threshold Count (files)
                </label>
                <input
                  type="number"
                  min="2"
                  max="50"
                  value={burstThresholdCount}
                  onChange={(e) => setBurstThresholdCount(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE5DA] dark:border-[#35443A] text-xs text-[#17251E] dark:text-[#F0F4EE] bg-[#F5F7F3] dark:bg-[#1C2721] focus:outline-none focus:border-[#245B45]"
                />
              </div>
            </div>
          </div>

          {/* Domain Restrictions & Sessions */}
          <div className="bg-[#FFFFFF] dark:bg-[#222E27] rounded-2xl border border-[#DCE5DA] dark:border-[#35443A] shadow-xs p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-[#DCE5DA] dark:border-[#35443A]">
              <Globe className="w-5 h-5 text-[#245B45] dark:text-[#78A88B]" />
              <h3 className="font-serif text-base font-bold text-[#17251E] dark:text-[#F0F4EE]">
                Institutional Whitelist & Session Lifecycle
              </h3>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#17251E] dark:text-[#F0F4EE] mb-1.5">
                  Permitted Faculty Email Domains (comma-separated)
                </label>
                <input
                  type="text"
                  value={allowedDomains}
                  onChange={(e) => setAllowedDomains(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE5DA] dark:border-[#35443A] text-xs text-[#17251E] dark:text-[#F0F4EE] bg-[#F5F7F3] dark:bg-[#1C2721] focus:outline-none focus:border-[#245B45]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#17251E] dark:text-[#F0F4EE] mb-1.5">
                  Session Token Inactivity Timeout (minutes)
                </label>
                <input
                  type="number"
                  min="15"
                  max="480"
                  value={sessionTimeout}
                  onChange={(e) => setSessionTimeout(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8E2D3] dark:border-[#2C4234] text-xs text-[#1C2B22] dark:text-[#F4F7F2] bg-[#F4F7F2] dark:bg-[#121C16] focus:outline-none focus:border-[#1F4D3A]"
                />
              </div>
            </div>
          </div>

          {/* Action Bar */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={handleResetDefaults}
              className="px-5 py-2.5 rounded-full border border-[#DCE5DA] dark:border-[#35443A] bg-[#FFFFFF] dark:bg-[#222E27] hover:bg-[#EAF0E7] text-xs font-semibold text-[#5B6B60] dark:text-[#B2C0B5] flex items-center gap-2 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset to default</span>
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2.5 rounded-full bg-[#245B45] hover:bg-[#194735] dark:bg-[#78A88B] dark:text-[#151B18] text-white text-xs font-semibold shadow-xs flex items-center gap-2 cursor-pointer disabled:opacity-60 transition-all"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Calibrating...' : 'Save settings'}</span>
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}

export default AdminSettingsPage;
