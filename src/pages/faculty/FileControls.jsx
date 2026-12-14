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

export function FacultyFileControlsPage() {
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
      const list = res.data?.documents || [];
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
        <div className="pb-4 border-b border-[#E5DDD0]">
          <h1 className="font-editorial text-3xl font-medium text-[#353528]">
            File permissions
          </h1>
          <p className="text-sm text-[#716F5C] mt-1">
            Select a document below to review or adjust who can open it.
          </p>
        </div>

        <SupabaseStatusBanner status={supabaseStatus} onRetry={loadDocuments} />

        {feedback && (
          <div
            className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
              feedback.type === 'success'
                ? 'bg-[#E9EBDD] border-[#68744E]/25 text-[#445B3C]'
                : 'bg-[#FAEBE6] border-[#C96A4B]/30 text-[#A84E32]'
            }`}
          >
            {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* CLEAN FILE-FIRST TABLE */}
        <div className="bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl overflow-hidden">
          {loading ? (
            <div className="p-10 text-center text-xs">
              <ShimmerText text="Loading documents..." />
            </div>
          ) : documents.length === 0 ? (
            <div className="p-10 text-center text-xs text-[#716F5C]">
              No documents available to manage.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F9F6EF] text-[#716F5C] border-b border-[#E5DDD0]">
                  <tr>
                    <th className="px-5 py-3 font-medium">Document</th>
                    <th className="px-5 py-3 font-medium">Department</th>
                    <th className="px-5 py-3 font-medium">Owner</th>
                    <th className="px-5 py-3 font-medium">Current access</th>
                    <th className="px-5 py-3 font-medium text-right">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DDD0]">
                  {documents.map((doc) => (
                    <tr
                      key={doc.id}
                      onClick={() => openDrawer(doc)}
                      className={`hover:bg-[#F9F6EF] transition-colors cursor-pointer ${
                        selectedDoc?.id === doc.id ? 'bg-[#E9EBDD]/50' : ''
                      }`}
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <FileText className="w-4 h-4 text-[#68744E]" />
                          <span className="text-sm font-medium text-[#353528]">{doc.title}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-[#716F5C]">{doc.department}</td>
                      <td className="px-5 py-3.5 text-[#716F5C]">{doc.ownerName}</td>
                      <td className="px-5 py-3.5">
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#E9EBDD] text-[#445B3C] font-medium">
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
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5DDD0] bg-[#FFFFFF] hover:bg-[#E9EBDD] text-xs font-medium text-[#353528] cursor-pointer"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5 text-[#68744E]" />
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
        <div className="fixed inset-0 z-50 flex justify-end bg-[#353528]/35 backdrop-blur-xs">
          <div className="w-full max-w-md bg-[#FFFCF6] border-l border-[#E5DDD0] h-full flex flex-col justify-between shadow-2xl">
            <div className="p-6 border-b border-[#E5DDD0] flex items-start justify-between bg-[#F9F6EF]">
              <div className="min-w-0 pr-3">
                <div className="text-xs text-[#716F5C]">{selectedDoc.department}</div>
                <h2 className="font-editorial text-xl font-medium text-[#353528] truncate mt-0.5">
                  {selectedDoc.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDoc(null)}
                className="p-1.5 rounded-lg text-[#716F5C] hover:bg-[#E9EBDD] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto flex-1">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#353528]">Who can open this file</div>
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
                            ? 'bg-[#E9EBDD] border-[#68744E] text-[#353528]'
                            : 'bg-[#FFFFFF] border-[#E5DDD0] text-[#716F5C] hover:bg-[#F9F6EF]'
                        }`}
                      >
                        <Icon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${active ? 'text-[#68744E]' : 'text-[#928A79]'}`} />
                        <div>
                          <div className="text-xs font-semibold text-[#353528]">{opt.label}</div>
                          <div className="text-[11px] text-[#716F5C] mt-0.5">{opt.desc}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {accessLevel === 'Chosen people' && (
                <div className="p-4 rounded-xl bg-[#F9F6EF] border border-[#E5DDD0] space-y-3">
                  <div className="text-xs font-medium text-[#353528]">Authorized email addresses</div>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={newPersonEmail}
                      onChange={(e) => setNewPersonEmail(e.target.value)}
                      placeholder="colleague@college.edu"
                      className="flex-1 px-3 py-1.5 rounded-lg border border-[#E5DDD0] bg-[#FFFFFF] text-xs"
                    />
                    <button
                      type="button"
                      onClick={handleAddPerson}
                      className="px-3 py-1.5 rounded-lg bg-[#68744E] text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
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
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FFFFFF] border border-[#E5DDD0] text-[11px] text-[#353528]"
                        >
                          <span>{email}</span>
                          <button
                            type="button"
                            onClick={() => setChosenPeople((prev) => prev.filter((e) => e !== email))}
                            className="text-[#928A79] hover:text-[#A84E32] cursor-pointer"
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
                <label className="block text-xs font-medium text-[#353528]">
                  Daily download limit per user
                </label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={maxDownloadsPerDay}
                  onChange={(e) => setMaxDownloadsPerDay(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E5DDD0] bg-[#FFFFFF] text-xs text-[#353528]"
                />
              </div>
            </div>

            <div className="p-5 border-t border-[#E5DDD0] bg-[#F9F6EF] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedDoc(null)}
                className="px-4 py-2 rounded-xl border border-[#E5DDD0] text-xs text-[#716F5C] cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleSavePermissions}
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-[#68744E] hover:bg-[#56603F] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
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
