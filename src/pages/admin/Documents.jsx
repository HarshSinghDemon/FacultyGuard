/**
 * ADMINISTRATOR DOCUMENTS & ORGANIZATION — Theme C (Warm Editorial)
 * Real Supabase-backed inventory with department/category/status filtering,
 * private signed-URL preview/download, category & folder creation, and quarantine controls.
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  FileText,
  FolderPlus,
  Tag,
  Lock,
  Unlock,
  Download,
  ExternalLink,
  X,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell.jsx';
import { SupabaseStatusBanner } from '../../components/common/SupabaseStatusBanner.jsx';
import { CategoryBadge } from '../../components/common/RiskBadge.jsx';
import { InputClearWithDissolve, ShimmerText, Tooltip } from '../../components/transitions/index.jsx';
import {
  DocumentSearchIllustration,
} from '../../components/threeui/OriginalIllustrations.tsx';
import { DocumentVaultLayers } from '../../components/threeui/DocumentVaultLayers.tsx';
import { apiClient } from '../../shared/api/client.js';

export function AdminDocumentsPage() {
  const [documents, setDocuments] = useState([]);
  const [metadata, setMetadata] = useState({ departments: [], categories: [], folders: [] });
  const [supabaseStatus, setSupabaseStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [modalMode, setModalMode] = useState(null); // 'category' | 'folder' | null
  const [formState, setFormState] = useState({ name: '', description: '', department: '', category: '' });
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadDocuments = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/admin/documents');
      setDocuments(res.data?.documents || []);
      setMetadata(res.data?.metadata || { departments: [], categories: [], folders: [] });
      if (res.data?.storageUnavailable && res.data?.supabaseStatus) {
        setSupabaseStatus(res.data.supabaseStatus);
      } else {
        setSupabaseStatus(null);
      }
    } catch {
      setFeedback({ type: 'error', text: 'Failed to load institutional documents.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocuments();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return documents.filter((doc) => {
      if (deptFilter !== 'ALL' && doc.department !== deptFilter) return false;
      if (statusFilter !== 'ALL' && doc.status !== statusFilter) return false;
      if (q) {
        const hay = `${doc.title || ''} ${doc.department || ''} ${doc.ownerName || ''} ${doc.category || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [documents, search, deptFilter, statusFilter]);

  const handleOpenSignedUrl = async (doc, download = false) => {
    setFeedback(null);
    try {
      const res = await apiClient.get(`/documents/${doc.id}/signed-url${download ? '?download=1' : ''}`);
      if (res.data?.signedUrl) {
        window.open(res.data.signedUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Unable to open file link.',
      });
    }
  };

  const handleToggleQuarantine = async (doc) => {
    const nextStatus = doc.status === 'Quarantined' ? 'Active' : 'Quarantined';
    setFeedback(null);
    try {
      await apiClient.patch(`/admin/documents/${doc.id}/quarantine`, { status: nextStatus });
      setFeedback({
        type: 'success',
        text: nextStatus === 'Quarantined' ? `Restricted access to "${doc.title}".` : `Restored access to "${doc.title}".`,
      });
      await loadDocuments();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Could not update file status.',
      });
    }
  };

  const handleCreateMeta = async (e) => {
    e.preventDefault();
    if (!formState.name.trim()) return;
    setSaving(true);
    setFeedback(null);
    try {
      if (modalMode === 'category') {
        await apiClient.post('/documents/categories', {
          name: formState.name.trim(),
          description: formState.description.trim(),
        });
        setFeedback({ type: 'success', text: `Category "${formState.name.trim()}" created.` });
      } else {
        await apiClient.post('/documents/folders', {
          name: formState.name.trim(),
          department: formState.department || metadata.departments?.[0] || 'General',
          category: formState.category || 'General',
        });
        setFeedback({ type: 'success', text: `Folder "${formState.name.trim()}" created.` });
      }
      setModalMode(null);
      setFormState({ name: '', description: '', department: '', category: '' });
      await loadDocuments();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to save organization item.',
      });
    } finally {
      setSaving(false);
    }
  };

  const departmentsList = Array.from(
    new Set([
      ...(metadata.departments || []),
      ...documents.map((d) => d.department).filter(Boolean),
    ])
  ).sort();

  return (
    <AppShell role="admin" title="Documents" breadcrumbs={['Documents']}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#E5DDD0]">
          <div>
            <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[#353528]">
              Document vault
            </h1>
            <p className="text-sm text-[#716F5C] mt-1">
              Manage categories, folders, and access restrictions across departments.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setFormState({ name: '', description: '', department: '', category: '' });
                setModalMode('category');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E5DDD0] bg-[#FFFCF6] hover:bg-[#F9F6EF] text-xs font-medium text-[#353528] cursor-pointer"
            >
              <Tag className="w-3.5 h-3.5 text-[#68744E]" />
              <span>New category</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setFormState({
                  name: '',
                  description: '',
                  department: departmentsList[0] || '',
                  category: metadata.categories?.[0] || 'General',
                });
                setModalMode('folder');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#68744E] hover:bg-[#56603F] text-white text-xs font-semibold cursor-pointer"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>New folder</span>
            </button>
          </div>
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

        {/* FILTER TOOLBAR */}
        <div className="bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl p-4 flex flex-col md:flex-row md:items-center gap-3">
          <div className="flex-1">
            <InputClearWithDissolve
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClear={() => setSearch('')}
              placeholder="Search by document name, faculty owner, department, or category..."
            />
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-[#E5DDD0] bg-[#FFFFFF] text-xs text-[#353528]"
            >
              <option value="ALL">All departments</option>
              {departmentsList.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-[#E5DDD0] bg-[#FFFFFF] text-xs text-[#353528]"
            >
              <option value="ALL">All statuses</option>
              <option value="Active">Active</option>
              <option value="Quarantined">Restricted</option>
            </select>
          </div>
        </div>

        {/* TABLE */}
        <div className="bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-xs">
              <ShimmerText text="Loading institutional vault..." />
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              {documents.length === 0 ? (
                <DocumentVaultLayers />
              ) : (
                <DocumentSearchIllustration />
              )}
              <div className="text-sm font-medium text-[#353528]">No matching documents</div>
              <p className="text-xs text-[#716F5C]">
                {documents.length === 0
                  ? 'No files have been uploaded to private storage yet.'
                  : 'Try clearing or adjusting your search filters.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5DDD0] bg-[#F9F6EF] text-[11px] uppercase tracking-wider text-[#716F5C]">
                    <th className="py-3 px-5 font-semibold">Document</th>
                    <th className="py-3 px-4 font-semibold">Department</th>
                    <th className="py-3 px-4 font-semibold">Owner</th>
                    <th className="py-3 px-4 font-semibold">Category</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-5 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DDD0] text-sm">
                  {filtered.map((doc) => {
                    const isRestricted = doc.status === 'Quarantined';
                    return (
                      <tr key={doc.id} className="hover:bg-[#F9F6EF]/60 transition-colors">
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-2.5">
                            <FileText className="w-4 h-4 text-[#68744E] flex-shrink-0" />
                            <div className="min-w-0">
                              <div className="font-medium text-[#353528] truncate max-w-[260px]">
                                {doc.title}
                              </div>
                              <div className="text-[11px] text-[#928A79]">
                                {doc.fileSize || '—'} · {doc.folder || 'Root'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#535346]">{doc.department || '—'}</td>
                        <td className="py-3.5 px-4 text-xs text-[#535346]">{doc.ownerName || '—'}</td>
                        <td className="py-3.5 px-4">
                          <CategoryBadge category={doc.category || 'General'} />
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                              isRestricted
                                ? 'bg-[#FAEBE6] text-[#A84E32] border border-[#C96A4B]/30'
                                : 'bg-[#E9EBDD] text-[#445B3C] border border-[#68744E]/25'
                            }`}
                          >
                            {isRestricted ? 'Restricted' : 'Active'}
                          </span>
                        </td>
                        <td className="py-3.5 px-5">
                          <div className="flex items-center justify-end gap-1.5">
                            <Tooltip label="Open signed preview">
                              <button
                                type="button"
                                onClick={() => handleOpenSignedUrl(doc, false)}
                                aria-label="Open signed preview"
                                className="p-1.5 rounded-lg border border-[#E5DDD0] bg-[#FFFFFF] hover:bg-[#F9F6EF] text-[#353528] cursor-pointer"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </button>
                            </Tooltip>
                            <Tooltip label="Download file">
                              <button
                                type="button"
                                onClick={() => handleOpenSignedUrl(doc, true)}
                                aria-label="Download file"
                                className="p-1.5 rounded-lg border border-[#E5DDD0] bg-[#FFFFFF] hover:bg-[#F9F6EF] text-[#353528] cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </button>
                            </Tooltip>
                            <button
                              type="button"
                              onClick={() => handleToggleQuarantine(doc)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                                isRestricted
                                  ? 'bg-[#E9EBDD] text-[#445B3C] hover:bg-[#DCE0CE]'
                                  : 'bg-[#FAEBE6] text-[#A84E32] hover:bg-[#F5DDD5]'
                              }`}
                            >
                              {isRestricted ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                              <span>{isRestricted ? 'Restore' : 'Restrict'}</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* CATEGORY / FOLDER MODAL */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#353528]/35 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-[#FFFCF6] border border-[#E5DDD0] shadow-xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="font-editorial text-2xl font-medium text-[#353528]">
                {modalMode === 'category' ? 'Create category' : 'Create folder'}
              </h3>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="p-1 rounded-lg text-[#716F5C] hover:bg-[#F9F6EF] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateMeta} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#353528] mb-1.5">
                  {modalMode === 'category' ? 'Category name' : 'Folder name'}
                </label>
                <input
                  type="text"
                  required
                  value={formState.name}
                  onChange={(e) => setFormState((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder={modalMode === 'category' ? 'e.g. Exam Papers' : 'e.g. Semester 1'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5DDD0] bg-[#FFFFFF] text-sm text-[#353528] focus:outline-none focus:border-[#68744E]"
                />
              </div>

              {modalMode === 'category' ? (
                <div>
                  <label className="block text-xs font-medium text-[#353528] mb-1.5">
                    Short description (optional)
                  </label>
                  <input
                    type="text"
                    value={formState.description}
                    onChange={(e) => setFormState((prev) => ({ ...prev, description: e.target.value }))}
                    placeholder="Used to group confidential faculty files"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5DDD0] bg-[#FFFFFF] text-sm text-[#353528] focus:outline-none focus:border-[#68744E]"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#353528] mb-1.5">
                      Department
                    </label>
                    <input
                      type="text"
                      value={formState.department}
                      onChange={(e) => setFormState((prev) => ({ ...prev, department: e.target.value }))}
                      placeholder="e.g. Physics"
                      className="w-full px-3 py-2 rounded-xl border border-[#E5DDD0] bg-[#FFFFFF] text-xs text-[#353528]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#353528] mb-1.5">
                      Category
                    </label>
                    <input
                      type="text"
                      value={formState.category}
                      onChange={(e) => setFormState((prev) => ({ ...prev, category: e.target.value }))}
                      placeholder="e.g. General"
                      className="w-full px-3 py-2 rounded-xl border border-[#E5DDD0] bg-[#FFFFFF] text-xs text-[#353528]"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="px-4 py-2 rounded-xl border border-[#E5DDD0] bg-[#FFFCF6] text-xs font-medium text-[#353528] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-[#68744E] hover:bg-[#56603F] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
