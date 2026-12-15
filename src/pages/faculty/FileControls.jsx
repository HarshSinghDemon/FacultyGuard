/**
 * FILE-FIRST PERMISSIONS MANAGEMENT — Theme C (Warm Editorial)
 * Flow:
 * 1. Display clean table of documents (filename, department, owner, current access status).
 * 2. User clicks a document row to open a compact permission drawer.
 * 3. Authorized owners/admins adjust who can open the file and save directly to Supabase.
 */

import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  FileText,
  Lock,
  Users,
  Globe,
  UserCheck,
  X,
  Plus,
  CheckCircle2,
  AlertCircle,
  SlidersHorizontal,
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell.jsx';
import { SupabaseStatusBanner } from '../../components/common/SupabaseStatusBanner.jsx';
import { ShimmerText } from '../../components/transitions/index.jsx';
import { apiClient } from '../../shared/api/client.js';
import { useAuthStore } from '../../shared/store/authStore.js';

export function FacultyFileControlsPage() {
  const { user } = useAuthStore();
  const [searchParams] = useSearchParams();
  const initialDocId = searchParams.get('doc');

  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [supabaseStatus, setSupabaseStatus] = useState(null);

  const [selectedDoc, setSelectedDoc] = useState(null);
  const [accessLevel, setAccessLevel] = useState('Only me');
  const [chosenPeople, setChosenPeople] = useState([]);
  const [newPersonEmail, setNewPersonEmail] = useState('');
  const [maxDownloadsPerDay, setMaxDownloadsPerDay] = useState(5);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadDocuments = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/documents');
      const rawList = res.data?.documents || [];
      const userEmail = (user?.email || '').toLowerCase();
      const list = rawList.filter(
        (d) =>
          user?.role === 'admin' ||
          (user?.id && d.ownerId === user.id) ||
          (userEmail && (d.ownerEmail || '').toLowerCase() === userEmail)
      );
      setDocuments(list);
      if (res.data?.storageUnavailable && res.data?.supabaseStatus) {
        setSupabaseStatus(res.data.supabaseStatus);
      } else {
        setSupabaseStatus(null);
      }
      if (initialDocId) {
        const found = list.find((d) => d.id === initialDocId);
        if (found) openDrawer(found);
      }
    } catch {
      setFeedback({ type: 'error', text: 'Unable to load files.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocuments();
  }, []);

  const openDrawer = (doc) => {
    setSelectedDoc(doc);
    setAccessLevel(doc.accessLevel || 'Only me');
    setChosenPeople(Array.isArray(doc.chosenPeople) ? doc.chosenPeople : []);
    setMaxDownloadsPerDay(doc.thresholds?.maxDownloadsPerDay || 5);
  };

  const handleAddPerson = () => {
    const clean = newPersonEmail.trim().toLowerCase();
    if (!clean || !clean.includes('@') || chosenPeople.includes(clean)) return;
    setChosenPeople((prev) => [...prev, clean]);
    setNewPersonEmail('');
  };

  const handleSavePermissions = async () => {
    if (!selectedDoc) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await apiClient.post(`/faculty/documents/${selectedDoc.id}/controls`, {
        accessLevel,
        chosenPeople,
        thresholds: {
          ...(selectedDoc.thresholds || {}),
          maxDownloadsPerDay: Number(maxDownloadsPerDay) || 5,
        },
      });
      if (res.data?.document) {
        setDocuments((prev) =>
          prev.map((d) => (d.id === selectedDoc.id ? res.data.document : d))
        );
        setSelectedDoc(res.data.document);
      }
      setFeedback({ type: 'success', text: `Permissions updated for "${selectedDoc.title}".` });
      setTimeout(() => setFeedback(null), 4000);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Unable to update permissions.',
      });
    } finally {
      setSaving(false);
    }
  };

  const permissionOptions = [
    { key: 'Only me', label: 'Only me', desc: 'Private to you and institutional admins.', icon: Lock },
    { key: 'My department', label: 'My department', desc: 'Staff in your department can open this file.', icon: Users },
    { key: 'Chosen people', label: 'Chosen people', desc: 'Only the email addresses listed below.', icon: UserCheck },
    { key: 'Institution', label: 'Entire institution', desc: 'All verified staff across departments.', icon: Globe },
  ];

  return (
    <AppShell role="faculty" title="Permissions" breadcrumbs={['Permissions']}>
      <div className="space-y-6">
        <div className="pb-4 border-b border-[var(--ws-border)]">
          <h1 className="font-editorial text-3xl font-medium text-[var(--ws-text)]">
            File permissions
          </h1>
          <p className="text-sm text-[var(--ws-text-secondary)] mt-1">
            Manage who can view or download documents you own.
          </p>
        </div>

        <SupabaseStatusBanner status={supabaseStatus} onRetry={loadDocuments} />

        {feedback && (
          <div
            className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
              feedback.type === 'success'
                ? 'bg-[var(--status-safe-bg)] border-[var(--status-safe-border)] text-[var(--status-safe-text)]'
                : 'bg-[var(--status-alert-bg)] border-[var(--status-alert-border)] text-[var(--status-alert-text)]'
            }`}
          >
            {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* CLEAN FILE-FIRST TABLE */}
        <div className="bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-2xl overflow-hidden">
          {loading ? (
            <div className="p-10 text-center text-xs">
              <ShimmerText text="Loading documents..." />
            </div>
          ) : documents.length === 0 ? (
            <div className="p-10 text-center text-xs text-[var(--ws-text-secondary)]">
              Upload a document in My Documents to manage who can access it.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--ws-surface-alt)] text-[var(--ws-text-secondary)] border-b border-[var(--ws-border)]">
                  <tr>
                    <th className="px-5 py-3 font-medium">Document</th>
                    <th className="px-5 py-3 font-medium">Department</th>
                    <th className="px-5 py-3 font-medium">Owner</th>
                    <th className="px-5 py-3 font-medium">Current access</th>
                    <th className="px-5 py-3 font-medium text-right">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ws-border)]">
                  {documents.map((doc) => (
                    <tr
                      key={doc.id}
                      onClick={() => openDrawer(doc)}
                      className={`hover:bg-[var(--ws-surface-alt)] transition-colors cursor-pointer ${
                        selectedDoc?.id === doc.id ? 'bg-[var(--ws-accent-soft)]/50' : ''
                      }`}
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <FileText className="w-4 h-4 text-[var(--ws-accent)]" />
                          <span className="text-sm font-medium text-[var(--ws-text)]">{doc.title}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-[var(--ws-text-secondary)]">{doc.department}</td>
                      <td className="px-5 py-3.5 text-[var(--ws-text-secondary)]">{doc.ownerName}</td>
                      <td className="px-5 py-3.5">
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-[var(--status-safe-bg)] text-[var(--status-safe-text)] font-medium">
                          {doc.accessLevel}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openDrawer(doc);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface)] hover:bg-[var(--ws-surface-alt)] text-xs font-medium text-[var(--ws-text)] cursor-pointer"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--ws-accent)]" />
                          <span>Edit access</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* COMPACT PERMISSION DRAWER (ONLY OPEN AFTER SELECTING A FILE) */}
      {selectedDoc && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#141812]/45 backdrop-blur-xs">
          <div className="w-full max-w-md bg-[var(--ws-surface)] border-l border-[var(--ws-border)] h-full flex flex-col justify-between shadow-2xl">
            <div className="p-6 border-b border-[var(--ws-border)] flex items-start justify-between bg-[var(--ws-surface-alt)]">
              <div className="min-w-0 pr-3">
                <div className="text-xs text-[var(--ws-text-secondary)]">{selectedDoc.department}</div>
                <h2 className="font-editorial text-xl font-medium text-[var(--ws-text)] truncate mt-0.5">
                  {selectedDoc.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDoc(null)}
                className="p-1.5 rounded-lg text-[var(--ws-text-secondary)] hover:bg-[var(--ws-surface-subtle)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto flex-1">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[var(--ws-text)]">Who can open this file</div>
                <div className="space-y-2">
                  {permissionOptions.map((opt) => {
                    const Icon = opt.icon;
                    const active = accessLevel === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setAccessLevel(opt.key)}
                        className={`w-full text-left p-3.5 rounded-xl border flex items-start gap-3 transition-colors cursor-pointer ${
                          active
                            ? 'bg-[var(--ws-accent-soft)] border-[var(--ws-accent)] text-[var(--ws-text)]'
                            : 'bg-[var(--ws-surface)] border-[var(--ws-border)] text-[var(--ws-text-secondary)] hover:bg-[var(--ws-surface-alt)]'
                        }`}
                      >
                        <Icon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${active ? 'text-[var(--ws-accent)]' : 'text-[var(--ws-text-muted)]'}`} />
                        <div>
                          <div className="text-xs font-semibold text-[var(--ws-text)]">{opt.label}</div>
                          <div className="text-[11px] text-[var(--ws-text-secondary)] mt-0.5">{opt.desc}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {accessLevel === 'Chosen people' && (
                <div className="p-4 rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] space-y-3">
                  <div className="text-xs font-medium text-[var(--ws-text)]">Authorized email addresses</div>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={newPersonEmail}
                      onChange={(e) => setNewPersonEmail(e.target.value)}
                      placeholder="colleague@college.edu"
                      className="flex-1 px-3 py-1.5 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface)] text-xs text-[var(--ws-text)]"
                    />
                    <button
                      type="button"
                      onClick={handleAddPerson}
                      className="px-3 py-1.5 rounded-lg bg-[var(--ws-accent)] text-[var(--ws-accent-fg)] text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  </div>

                  {chosenPeople.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {chosenPeople.map((email) => (
                        <span
                          key={email}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--ws-surface)] border border-[var(--ws-border)] text-[11px] text-[var(--ws-text)]"
                        >
                          <span>{email}</span>
                          <button
                            type="button"
                            onClick={() => setChosenPeople((prev) => prev.filter((e) => e !== email))}
                            className="text-[var(--ws-text-muted)] hover:text-[var(--status-alert-text)] cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--ws-text)]">
                  Daily download limit per user
                </label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={maxDownloadsPerDay}
                  onChange={(e) => setMaxDownloadsPerDay(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] text-xs text-[var(--ws-text)]"
                />
              </div>
            </div>

            <div className="p-5 border-t border-[var(--ws-border)] bg-[var(--ws-surface-alt)] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedDoc(null)}
                className="px-4 py-2 rounded-xl border border-[var(--ws-border)] text-xs text-[var(--ws-text-secondary)] cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleSavePermissions}
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-[var(--ws-accent)] hover:bg-[var(--ws-accent-hover)] text-[var(--ws-accent-fg)] text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Permissions'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default FacultyFileControlsPage;
