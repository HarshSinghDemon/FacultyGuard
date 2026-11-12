/**
 * LAYER 1 — PRESENTATION FACULTY FILE CONTROLS PAGE
 * Quiet Luxury × Academic Authority × Modern Enterprise SaaS
 * Fine-grained access policy configuration, anomaly thresholds, and bulk category propagation.
 */

import React, { useState, useEffect } from 'react';
import {
  SlidersHorizontal,
  Lock,
  Users,
  UserCheck,
  Save,
  RotateCcw,
  CheckCircle2,
  Clock,
  HardDrive,
  DownloadCloud,
  FileText
} from 'lucide-react';
import { Sidebar } from '../../components/Sidebar.jsx';
import { CategoryBadge } from '../../components/common/RiskBadge.jsx';
import { apiClient } from '../../shared/api/client.js';

export function FacultyFileControlsPage() {
  const [documents, setDocuments] = useState([]);
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [savingDocId, setSavingDocId] = useState(null);

  useEffect(() => {
    const fetchDocs = async () => {
      try {
        const res = await apiClient.get('/documents');
        const list = (res.data.documents || []).map((doc) => ({
          ...doc,
          accessLevel: doc.accessLevel || 'Only me',
          chosenPeople: doc.chosenPeople || ['Dr. Meera Nair (Chemistry)', 'Dr. Imran Sheikh (Maths)'],
          thresholds: {
            maxDownloads: doc.thresholds?.maxDownloadsPerDay || 5,
            maxSizeMB: doc.thresholds?.maxSizeMB || 20,
            startTime: '08:00',
            endTime: '20:00',
          },
        }));
        setDocuments(list);
      } catch (err) {
        console.error('Error loading documents:', err);
      }
    };
    fetchDocs();
  }, []);

  const handleAccessChange = (id, newAccess) => {
    setDocuments((prev) =>
      prev.map((d) => (d.id === id ? { ...d, accessLevel: newAccess } : d))
    );
  };

  const handleThresholdChange = (id, field, value) => {
    setDocuments((prev) =>
      prev.map((d) =>
        d.id === id
          ? {
              ...d,
              thresholds: { ...d.thresholds, [field]: value },
            }
          : d
      )
    );
  };

  const handleSaveDoc = async (doc) => {
    setSavingDocId(doc.id);
    try {
      await apiClient.post(`/faculty/documents/${doc.id}/controls`, {
        accessLevel: doc.accessLevel,
        thresholds: {
          maxDownloadsPerDay: Number(doc.thresholds.maxDownloads),
          maxSizeMB: Number(doc.thresholds.maxSizeMB),
          allowedHours: `${doc.thresholds.startTime} - ${doc.thresholds.endTime}`,
        },
        chosenPeople: doc.chosenPeople,
      });

      setFeedbackMessage(`Cryptographic security policy updated and signed for ${doc.title}.`);
      setTimeout(() => setFeedbackMessage(''), 4000);
    } catch (err) {
      console.error('Error saving controls:', err);
    } finally {
      setSavingDocId(null);
    }
  };

  const handleResetDoc = (id) => {
    setDocuments((prev) =>
      prev.map((d) =>
        d.id === id
          ? {
              ...d,
              accessLevel: 'Only me',
              thresholds: {
                maxDownloads: 5,
                maxSizeMB: 20,
                startTime: '08:00',
                endTime: '20:00',
              },
            }
          : d
      )
    );
    setFeedbackMessage('Restored to default institutional baseline parameters.');
    setTimeout(() => setFeedbackMessage(''), 3000);
  };

  const handleBulkApply = async (category) => {
    try {
      await apiClient.post('/faculty/documents/bulk-controls', {
        category,
        accessLevel: category === 'Exam paper' ? 'Only me' : 'My department',
        thresholds: {
          maxDownloadsPerDay: category === 'Exam paper' ? 3 : 10,
          maxSizeMB: 25,
        },
      });
      setFeedbackMessage(`Bulk policy synchronized across all ${category} files.`);
      setTimeout(() => setFeedbackMessage(''), 4000);
    } catch (err) {
      console.error('Bulk update error:', err);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#F0ECE5] dark:bg-[#111318] text-[#111318] dark:text-[#F0ECE5] transition-colors">
      <Sidebar role="faculty" />

      <main className="flex-1 p-6 sm:p-10 max-w-6xl overflow-y-auto t-page-enter">
        <div className="mb-8">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8E4DA] dark:bg-[#1B2026] text-[#111318] dark:text-[#F0ECE5] text-[10px] font-bold uppercase tracking-wider mb-2 border border-[#DDD8CE] dark:border-[#30383A]">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#263B37] dark:text-[#7AA88E]" />
            <span>Vault Security Tuning</span>
          </div>
          <h1 className="font-heading font-bold text-3xl sm:text-4xl font-bold tracking-tight text-[#111318] dark:text-[#F0ECE5]">
            File controls & security policies
          </h1>
          <p className="text-sm text-[#555D59] dark:text-[#BBB9B0] mt-1.5">
            Configure access clearances, download ceilings, allowed viewing hours, and anomaly thresholds.
          </p>
        </div>

        {feedbackMessage && (
          <div className="mb-6 p-4 rounded-2xl bg-[#E5F4EB] dark:bg-[#163023] border border-[#237A53]/30 text-xs font-semibold text-[#237A53] dark:text-[#4ADE80] flex items-center gap-2.5 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 text-[#237A53] flex-shrink-0" />
            <span>{feedbackMessage}</span>
          </div>
        )}

        {/* Document Policy Cards */}
        <div className="space-y-6 mb-10">
          {documents.map((doc) => (
            <div
              key={doc.id}
              className="bg-[#FFFFFF] dark:bg-[#1B2026] rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] shadow-xs p-6 space-y-6 t-lift"
            >
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#DDD8CE] dark:border-[#30383A] gap-2">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-[#E8E4DA] dark:bg-[#232A30] text-[#263B37] dark:text-[#7AA88E]">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-heading font-bold text-base font-bold text-[#111318] dark:text-[#F0ECE5]">
                      {doc.title}
                    </h3>
                    <div className="text-xs text-[#555D59] dark:text-[#BBB9B0] mt-0.5">
                      Uploaded {doc.uploadDate} • Size {doc.fileSize}
                    </div>
                  </div>
                </div>
                <CategoryBadge category={doc.category} />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Permissions Column */}
                <div className="space-y-3">
                  <label className="block text-xs font-semibold text-[#111318] dark:text-[#F0ECE5] uppercase tracking-wider">
                    Current Access Permission
                  </label>

                  <div className="space-y-2">
                    {[
                      {
                        key: 'Only me',
                        label: 'Only me',
                        desc: 'Strict isolation. Nobody else in the college can decrypt or download.',
                        icon: Lock,
                      },
                      {
                        key: 'My department',
                        label: 'My department',
                        desc: 'Physics faculty members can view with forensic audit logging.',
                        icon: Users,
                      },
                      {
                        key: 'Chosen people',
                        label: 'Chosen people',
                        desc: 'Explicit whitelist of vetted academic collaborators.',
                        icon: UserCheck,
                      },
                    ].map((perm) => {
                      const Icon = perm.icon;
                      const isSelected = doc.accessLevel === perm.key;
                      return (
                        <div
                          key={perm.key}
                          onClick={() => handleAccessChange(doc.id, perm.key)}
                          className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-start gap-3 ${
                            isSelected
                              ? 'border-[#263B37] dark:border-[#7AA88E] bg-[#E8E4DA] dark:bg-[#232A30] text-[#111318] dark:text-[#F0ECE5]'
                              : 'border-[#DDD8CE] dark:border-[#30383A] bg-[#F0ECE5] dark:bg-[#1C2721] hover:bg-[#E8E4DA]/40 text-[#555D59] dark:text-[#BBB9B0]'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`perm-${doc.id}`}
                            checked={isSelected}
                            onChange={() => handleAccessChange(doc.id, perm.key)}
                            className="mt-1 text-[#263B37] focus:ring-[#263B37] cursor-pointer"
                          />
                          <div className="flex-1">
                            <div className="text-xs font-bold flex items-center gap-1.5 text-[#111318] dark:text-[#F0ECE5]">
                              <Icon className="w-3.5 h-3.5 text-[#263B37] dark:text-[#7AA88E]" />
                              <span>{perm.label}</span>
                            </div>
                            <div className="text-[0.72rem] text-[#555D59] dark:text-[#BBB9B0] mt-0.5">
                              {perm.desc}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {doc.accessLevel === 'Chosen people' && (
                    <div className="p-3.5 bg-[#F4F7F2] dark:bg-[#121C16] rounded-xl border border-[#D8E2D3] dark:border-[#2C4234] text-xs space-y-1.5">
                      <div className="text-[0.7rem] font-semibold text-[#52635A] dark:text-[#A3B899]">
                        Authorized Collaborators:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {doc.chosenPeople.map((person, i) => (
                          <span
                            key={i}
                            className="px-2.5 py-0.5 rounded-full bg-white dark:bg-[#1E2E24] border border-[#D8E2D3] dark:border-[#2C4234] text-[0.7rem] text-[#1C2B22] dark:text-[#F4F7F2]"
                          >
                            {person}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Threshold Controls Column */}
                <div className="space-y-4">
                  <label className="block text-xs font-semibold text-[#1C2B22] dark:text-[#F4F7F2] uppercase tracking-wider">
                    Threshold & Anomaly Triggers
                  </label>

                  <div className="space-y-3.5">
                    <div>
                      <label className="flex items-center justify-between text-xs text-[#1C2B22] dark:text-[#F4F7F2] mb-1.5">
                        <span className="flex items-center gap-1.5">
                          <DownloadCloud className="w-3.5 h-3.5 text-[#1F4D3A] dark:text-[#D5E6D8]" />
                          Alert me when downloads exceed:
                        </span>
                        <span className="font-mono font-semibold text-[#1F4D3A] dark:text-[#D5E6D8]">{doc.thresholds.maxDownloads} / day</span>
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="50"
                        value={doc.thresholds.maxDownloads}
                        onChange={(e) =>
                          handleThresholdChange(doc.id, 'maxDownloads', e.target.value)
                        }
                        className="w-full px-3.5 py-2 rounded-xl border border-[#D8E2D3] dark:border-[#2C4234] text-xs text-[#1C2B22] dark:text-[#F4F7F2] bg-[#F4F7F2] dark:bg-[#121C16] focus:outline-none focus:border-[#1F4D3A]"
                      />
                    </div>

                    <div>
                      <label className="flex items-center justify-between text-xs text-[#1C2B22] dark:text-[#F4F7F2] mb-1.5">
                        <span className="flex items-center gap-1.5">
                          <HardDrive className="w-3.5 h-3.5 text-[#1F4D3A] dark:text-[#D5E6D8]" />
                          Alert me when file size accessed exceeds:
                        </span>
                        <span className="font-mono font-semibold text-[#1F4D3A] dark:text-[#D5E6D8]">{doc.thresholds.maxSizeMB} MB</span>
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="500"
                        value={doc.thresholds.maxSizeMB}
                        onChange={(e) =>
                          handleThresholdChange(doc.id, 'maxSizeMB', e.target.value)
                        }
                        className="w-full px-3.5 py-2 rounded-xl border border-[#D8E2D3] dark:border-[#2C4234] text-xs text-[#1C2B22] dark:text-[#F4F7F2] bg-[#F4F7F2] dark:bg-[#121C16] focus:outline-none focus:border-[#1F4D3A]"
                      />
                    </div>

                    <div>
                      <label className="flex items-center justify-between text-xs text-[#1C2B22] dark:text-[#F4F7F2] mb-1.5">
                        <span className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[#1F4D3A] dark:text-[#D5E6D8]" />
                          Permitted viewing window:
                        </span>
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <span className="text-[0.65rem] text-[#52635A] dark:text-[#A3B899]">Start time</span>
                          <input
                            type="time"
                            value={doc.thresholds.startTime}
                            onChange={(e) =>
                              handleThresholdChange(doc.id, 'startTime', e.target.value)
                            }
                            className="w-full px-2.5 py-1.5 rounded-xl border border-[#D8E2D3] dark:border-[#2C4234] text-xs text-[#1C2B22] dark:text-[#F4F7F2] bg-[#F4F7F2] dark:bg-[#121C16] focus:outline-none focus:border-[#1F4D3A]"
                          />
                        </div>
                        <div>
                          <span className="text-[0.65rem] text-[#52635A] dark:text-[#A3B899]">End time</span>
                          <input
                            type="time"
                            value={doc.thresholds.endTime}
                            onChange={(e) =>
                              handleThresholdChange(doc.id, 'endTime', e.target.value)
                            }
                            className="w-full px-2.5 py-1.5 rounded-xl border border-[#D8E2D3] dark:border-[#2C4234] text-xs text-[#1C2B22] dark:text-[#F4F7F2] bg-[#F4F7F2] dark:bg-[#121C16] focus:outline-none focus:border-[#1F4D3A]"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="pt-4 border-t border-[#D8E2D3] dark:border-[#2C4234] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => handleResetDoc(doc.id)}
                  className="px-4 py-2 rounded-full border border-[#D8E2D3] dark:border-[#2C4234] hover:bg-[#F4F7F2] dark:hover:bg-[#121C16] text-xs font-semibold text-[#52635A] dark:text-[#A3B899] flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset to default</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveDoc(doc)}
                  disabled={savingDocId === doc.id}
                  className="px-5 py-2 rounded-full bg-[#1F4D3A] hover:bg-[#163A2B] dark:bg-[#D5E6D8] dark:text-[#143528] text-white text-xs font-semibold shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-60 transition-all"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{savingDocId === doc.id ? 'Signing...' : 'Save policy'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Bulk Actions Section */}
        <section className="bg-white dark:bg-[#1E2E24] rounded-2xl border border-[#D8E2D3] dark:border-[#2C4234] shadow-xs p-6 space-y-4">
          <div>
            <h3
              className="font-heading font-bold text-lg font-bold text-[#1C2B22] dark:text-[#F4F7F2]"
              style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
            >
              Bulk policy propagation
            </h3>
            <p className="text-xs text-[#52635A] dark:text-[#A3B899]">
              Propagate uniform access rules and strict alerting policies across all documents of a classification.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <button
              type="button"
              onClick={() => handleBulkApply('Exam paper')}
              className="p-5 rounded-2xl border border-[#D8E2D3] dark:border-[#2C4234] hover:border-[#1F4D3A] dark:hover:border-[#D5E6D8] bg-[#F4F7F2] dark:bg-[#121C16] hover:bg-[#E8EFE5]/40 text-left transition-all cursor-pointer space-y-1.5"
            >
              <div className="font-semibold text-xs text-[#1C2B22] dark:text-[#F4F7F2]">
                Apply strict controls to all exam papers
              </div>
              <div className="text-[0.72rem] text-[#52635A] dark:text-[#A3B899]">
                Enforces "Only me" vault isolation, 3 downloads/day ceiling, and priority anomaly alerts.
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleBulkApply('Research')}
              className="p-5 rounded-2xl border border-[#D8E2D3] dark:border-[#2C4234] hover:border-[#1F4D3A] dark:hover:border-[#D5E6D8] bg-[#F4F7F2] dark:bg-[#121C16] hover:bg-[#E8EFE5]/40 text-left transition-all cursor-pointer space-y-1.5"
            >
              <div className="font-semibold text-xs text-[#1C2B22] dark:text-[#F4F7F2]">
                Apply collaborative controls to all research
              </div>
              <div className="text-[0.72rem] text-[#52635A] dark:text-[#A3B899]">
                Configures "My department" access with 10 downloads/day baseline threshold.
              </div>
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}

export default FacultyFileControlsPage;
