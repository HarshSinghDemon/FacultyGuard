/**
 * FACULTY MY DOCUMENTS PAGE — Theme C (Warm Editorial)
 * - Zero fake demo files: displays real database/storage records or honest Supabase setup status.
 * - Real multipart binary file upload to private Supabase Storage with drag/drop, progress bar, cancel & retry.
 * - Compact filter toolbar with expandable More Filters panel & removable active filter chips.
 * - Real document actions: Preview (signed URL), Download (signed URL), Rename/Move, Permissions, Delete.
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  FileText,
  Upload,
  Eye,
  Download,
  SlidersHorizontal,
  X,
  Plus,
  Filter,
  FolderOpen,
  Trash2,
  Pencil,
  Loader2,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell.jsx';
import { SupabaseStatusBanner } from '../../components/common/SupabaseStatusBanner.jsx';
import { InputClearWithDissolve, ShimmerText } from '../../components/transitions/index.jsx';
import { CategoryBadge } from '../../components/common/RiskBadge.jsx';
import {
  DocumentStackIllustration,
  DocumentSearchIllustration,
} from '../../components/threeui/OriginalIllustrations.tsx';
import { FacultyUploadUplink } from '../../components/threeui/FacultyUploadUplink.tsx';
import { apiClient } from '../../shared/api/client.js';
import { useAuthStore } from '../../shared/store/authStore.js';

const ACCEPTED_FILE_EXTENSIONS = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg,.webp,.txt,.csv';
const MAX_FILE_BYTES = 25 * 1024 * 1024;

export function FacultyDocumentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [supabaseStatus, setSupabaseStatus] = useState(null);
  const [metadata, setMetadata] = useState({
    categories: [],
    departments: [],
    folders: [],
    fileFormats: [],
    accessLevels: ['Only me', 'My department', 'Institution', 'Chosen people'],
  });

  // Compact filters
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [selectedDept, setSelectedDept] = useState(searchParams.get('dept') || 'All');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'All');
  const [selectedFolder, setSelectedFolder] = useState('All');
  const [selectedFormat, setSelectedFormat] = useState('All');
  const [selectedAccess, setSelectedAccess] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);

  // Upload state
  const [showUploadModal, setShowUploadModal] = useState(searchParams.get('upload') === '1');
  const [selectedFile, setSelectedFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadDescription, setUploadDescription] = useState('');
  const [uploadCategory, setUploadCategory] = useState('Exam paper');
  const [uploadFolder, setUploadFolder] = useState('');
  const [uploadAccess, setUploadAccess] = useState('Only me');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [duplicateWarning, setDuplicateWarning] = useState(false);
  const uploadAbortRef = useRef(null);
  const fileInputRef = useRef(null);

  // Rename / move / delete / preview state
  const [feedback, setFeedback] = useState(null);
  const [editingDoc, setEditingDoc] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editFolder, setEditFolder] = useState('');
  const [deletingDoc, setDeletingDoc] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);

  const fetchDocuments = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.append('search', searchQuery.trim());
      if (selectedDept !== 'All') params.append('department', selectedDept);
      if (selectedCategory !== 'All') params.append('category', selectedCategory);
      if (selectedFolder !== 'All') params.append('folder', selectedFolder);
      if (selectedFormat !== 'All') params.append('fileFormat', selectedFormat);
      if (selectedAccess !== 'All') params.append('accessLevel', selectedAccess);
      if (dateFrom) params.append('dateFrom', dateFrom);
      if (dateTo) params.append('dateTo', dateTo);
      if (sortBy) params.append('sortBy', sortBy);

      const res = await apiClient.get(`/documents?${params.toString()}`);
      setDocuments(res.data?.documents || []);
      if (res.data?.metadata) setMetadata((prev) => ({ ...prev, ...res.data.metadata }));
      if (res.data?.storageUnavailable && res.data?.supabaseStatus) {
        setSupabaseStatus(res.data.supabaseStatus);
      } else {
        setSupabaseStatus(null);
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Unable to load documents.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchDocuments, 200);
    return () => clearTimeout(timer);
  }, [searchQuery, selectedDept, selectedCategory, selectedFolder, selectedFormat, selectedAccess, dateFrom, dateTo, sortBy]);

  const activeFilters = useMemo(() => {
    const list = [];
    if (searchQuery.trim()) list.push({ key: 'q', label: `"${searchQuery.trim()}"`, clear: () => setSearchQuery('') });
    if (selectedDept !== 'All') list.push({ key: 'dept', label: `Dept: ${selectedDept}`, clear: () => setSelectedDept('All') });
    if (selectedCategory !== 'All') list.push({ key: 'cat', label: `Category: ${selectedCategory}`, clear: () => setSelectedCategory('All') });
    if (selectedFolder !== 'All') list.push({ key: 'fld', label: `Folder: ${selectedFolder}`, clear: () => setSelectedFolder('All') });
    if (selectedFormat !== 'All') list.push({ key: 'fmt', label: `Type: ${selectedFormat}`, clear: () => setSelectedFormat('All') });
    if (selectedAccess !== 'All') list.push({ key: 'acc', label: `Access: ${selectedAccess}`, clear: () => setSelectedAccess('All') });
    if (dateFrom) list.push({ key: 'from', label: `From: ${dateFrom}`, clear: () => setDateFrom('') });
    if (dateTo) list.push({ key: 'to', label: `To: ${dateTo}`, clear: () => setDateTo('') });
    return list;
  }, [searchQuery, selectedDept, selectedCategory, selectedFolder, selectedFormat, selectedAccess, dateFrom, dateTo]);

  const clearAllFilters = () => {
    setSearchQuery('');
    setSelectedDept('All');
    setSelectedCategory('All');
    setSelectedFolder('All');
    setSelectedFormat('All');
    setSelectedAccess('All');
    setDateFrom('');
    setDateTo('');
    setSortBy('newest');
  };

  const handleFileSelect = (file) => {
    setUploadError('');
    setDuplicateWarning(false);
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      setUploadError('File exceeds the 25 MB upload limit.');
      return;
    }
    setSelectedFile(file);
    if (!uploadTitle) setUploadTitle(file.name);
  };

  const executeUpload = async (allowDuplicate = false) => {
    if (!selectedFile) {
      setUploadError('Please choose a file first.');
      return;
    }

    setIsUploading(true);
    setUploadError('');
    setDuplicateWarning(false);
    setUploadProgress(0);

    const controller = new AbortController();
    uploadAbortRef.current = controller;

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('title', (uploadTitle || selectedFile.name).trim());
    formData.append('description', uploadDescription.trim());
    formData.append('department', user?.department || 'Physics');
    formData.append('category', uploadCategory);
    formData.append('folder', uploadFolder);
    formData.append('accessLevel', uploadAccess);
    if (allowDuplicate) formData.append('allowDuplicate', 'true');

    try {
      await apiClient.post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        signal: controller.signal,
        onUploadProgress: (evt) => {
          if (evt.total) {
            setUploadProgress(Math.round((evt.loaded / evt.total) * 100));
          }
        },
      });

      setShowUploadModal(false);
      setSelectedFile(null);
      setUploadTitle('');
      setUploadDescription('');
      setUploadProgress(0);
      setSearchParams({});
      setFeedback({ type: 'success', text: 'Document uploaded and saved securely.' });
      fetchDocuments();
    } catch (err) {
      if (err.code === 'ERR_CANCELED') {
        setUploadError('Upload cancelled.');
      } else if (err.response?.status === 409 && err.response?.data?.duplicate) {
        setDuplicateWarning(true);
        setUploadError(err.response.data.message);
      } else {
        setUploadError(
          err.response?.data?.message || 'Upload failed. Check your connection or Supabase status.'
        );
      }
    } finally {
      setIsUploading(false);
      uploadAbortRef.current = null;
    }
  };

  const handleOpenOrDownload = async (doc, isDownload = false) => {
    try {
      const res = await apiClient.get(
        `/documents/${doc.id}/signed-url${isDownload ? '?download=1' : ''}`
      );
      if (res.data?.signedUrl) {
        if (isDownload) {
          const link = document.createElement('a');
          link.href = res.data.signedUrl;
          link.download = doc.title;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          setFeedback({ type: 'success', text: `Downloaded ${doc.title}` });
        } else {
          setPreviewDoc({ ...doc, signedUrl: res.data.signedUrl });
        }
        fetchDocuments();
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Unable to access this file.',
      });
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingDoc || !editTitle.trim()) return;
    try {
      await apiClient.patch(`/documents/${editingDoc.id}`, {
        title: editTitle.trim(),
        category: editCategory,
        folder: editFolder,
      });
      setEditingDoc(null);
      setFeedback({ type: 'success', text: 'Document updated.' });
      fetchDocuments();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Could not update document.' });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingDoc) return;
    try {
      await apiClient.delete(`/documents/${deletingDoc.id}`);
      setDeletingDoc(null);
      setFeedback({ type: 'success', text: 'Document deleted.' });
      fetchDocuments();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Could not delete document.' });
    }
  };

  return (
    <AppShell role="faculty" title="My Documents" breadcrumbs={['My Documents']}>
      <div className="space-y-5">
        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E5DDD0]">
          <div>
            <h1 className="font-editorial text-3xl font-medium text-[#353528]">My documents</h1>
            <p className="text-sm text-[#716F5C] mt-1">
              Upload, organize, preview, and manage access to your academic files.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setUploadError('');
              setDuplicateWarning(false);
              setShowUploadModal(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#68744E] hover:bg-[#56603F] text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Upload Document</span>
          </button>
        </div>

        <SupabaseStatusBanner status={supabaseStatus} onRetry={fetchDocuments} />

        {feedback && (
          <div
            className={`p-3.5 rounded-xl border text-xs font-medium flex items-center justify-between ${
              feedback.type === 'success'
                ? 'bg-[#E9EBDD] border-[#68744E]/25 text-[#445B3C]'
                : 'bg-[#FAEBE6] border-[#C96A4B]/30 text-[#A84E32]'
            }`}
          >
            <div className="flex items-center gap-2">
              {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
              <span>{feedback.text}</span>
            </div>
            <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* COMPACT FILTER TOOLBAR */}
        <div className="bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl p-4 space-y-3">
          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2.5">
            <div className="flex-1">
              <InputClearWithDissolve
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by title, owner, folder, or type"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by department"
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                className="px-3 py-2 rounded-lg border border-[#E5DDD0] bg-[#FFFFFF] text-xs text-[#353528]"
              >
                <option value="All">All departments</option>
                {(metadata.departments || []).map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>

              <select
                aria-label="Filter by category"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-3 py-2 rounded-lg border border-[#E5DDD0] bg-[#FFFFFF] text-xs text-[#353528]"
              >
                <option value="All">All categories</option>
                {(metadata.categories || []).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>

              <select
                aria-label="Sort documents"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-2 rounded-lg border border-[#E5DDD0] bg-[#FFFFFF] text-xs text-[#353528]"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="alphabetical">A to Z</option>
                <option value="fileSize">File size</option>
              </select>

              <button
                type="button"
                onClick={() => setMoreFiltersOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium cursor-pointer ${
                  moreFiltersOpen
                    ? 'bg-[#E9EBDD] border-[#68744E]/40 text-[#353528]'
                    : 'bg-[#F9F6EF] border-[#E5DDD0] text-[#716F5C] hover:text-[#353528]'
                }`}
              >
                <Filter className="w-3.5 h-3.5" />
                <span>More filters</span>
              </button>
            </div>
          </div>

          {moreFiltersOpen && (
            <div className="pt-3 border-t border-[#E5DDD0] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
              <div>
                <label className="block text-[11px] text-[#716F5C] mb-1">Folder</label>
                <select
                  value={selectedFolder}
                  onChange={(e) => setSelectedFolder(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E5DDD0] bg-[#FFFFFF] text-[#353528]"
                >
                  <option value="All">All folders</option>
                  {(metadata.folders || []).map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-[#716F5C] mb-1">File type</label>
                <select
                  value={selectedFormat}
                  onChange={(e) => setSelectedFormat(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E5DDD0] bg-[#FFFFFF] text-[#353528]"
                >
                  <option value="All">All formats</option>
                  {(metadata.fileFormats || []).map((fmt) => (
                    <option key={fmt} value={fmt}>{fmt}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-[#716F5C] mb-1">Who can open</label>
                <select
                  value={selectedAccess}
                  onChange={(e) => setSelectedAccess(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E5DDD0] bg-[#FFFFFF] text-[#353528]"
                >
                  <option value="All">Any access</option>
                  {(metadata.accessLevels || []).map((lvl) => (
                    <option key={lvl} value={lvl}>{lvl}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-[#716F5C] mb-1">Uploaded from</label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E5DDD0] bg-[#FFFFFF] text-[#353528]"
                />
              </div>

              <div>
                <label className="block text-[11px] text-[#716F5C] mb-1">Uploaded to</label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E5DDD0] bg-[#FFFFFF] text-[#353528]"
                />
              </div>
            </div>
          )}

          {activeFilters.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {activeFilters.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={f.clear}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#E9EBDD] text-[#353528] text-[11px] font-medium cursor-pointer"
                >
                  <span>{f.label}</span>
                  <X className="w-3 h-3 text-[#716F5C]" />
                </button>
              ))}
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-xs font-medium text-[#C96A4B] hover:underline ml-1 cursor-pointer"
              >
                Clear filters
              </button>
            </div>
          )}
        </div>

        {/* DOCUMENT LIST TABLE */}
        <div className="bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-xs">
              <ShimmerText text="Loading documents..." />
            </div>
          ) : documents.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              {activeFilters.length > 0 ? (
                <DocumentSearchIllustration />
              ) : (
                <DocumentStackIllustration />
              )}
              <div className="text-sm font-medium text-[#353528]">
                {supabaseStatus ? 'Storage is currently offline' : 'No matching documents'}
              </div>
              <p className="text-xs text-[#716F5C] max-w-sm mx-auto">
                {supabaseStatus
                  ? 'Connect or restore your Supabase project above to upload and browse documents.'
                  : activeFilters.length > 0
                  ? 'Try clearing one of your filters or searching with different keywords.'
                  : 'Upload your first document to store it safely in your department workspace.'}
              </p>
              {!supabaseStatus && (
                <button
                  type="button"
                  onClick={() => setShowUploadModal(true)}
                  className="px-4 py-2 rounded-xl bg-[#68744E] hover:bg-[#56603F] text-white text-xs font-semibold cursor-pointer"
                >
                  Upload Document
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F9F6EF] text-[#716F5C] border-b border-[#E5DDD0]">
                  <tr>
                    <th className="px-5 py-3 font-medium">Document</th>
                    <th className="px-5 py-3 font-medium">Department &amp; Category</th>
                    <th className="px-5 py-3 font-medium">Who can open</th>
                    <th className="px-5 py-3 font-medium">Size</th>
                    <th className="px-5 py-3 font-medium">Uploaded</th>
                    <th className="px-5 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DDD0]">
                  {documents.map((doc) => (
                    <tr key={doc.id} className="hover:bg-[#F9F6EF]/70 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-[#E9EBDD] text-[#68744E] flex items-center justify-center flex-shrink-0">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-medium text-[#353528] text-sm">{doc.title}</div>
                            <div className="text-[11px] text-[#716F5C]">
                              {doc.ownerName} {doc.folder ? `· ${doc.folder}` : ''}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="text-[#353528]">{doc.department}</span>
                          <CategoryBadge category={doc.category} />
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-[#353528]">{doc.accessLevel}</td>
                      <td className="px-5 py-3.5 text-[#716F5C]">{doc.fileSize}</td>
                      <td className="px-5 py-3.5 text-[#716F5C]">{doc.uploadDate}</td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenOrDownload(doc, false)}
                            title="Preview"
                            className="p-1.5 rounded-lg text-[#716F5C] hover:text-[#353528] hover:bg-[#E9EBDD] cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenOrDownload(doc, true)}
                            title="Download"
                            className="p-1.5 rounded-lg text-[#716F5C] hover:text-[#353528] hover:bg-[#E9EBDD] cursor-pointer"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate(`/faculty/file-controls?doc=${doc.id}`)}
                            title="Permissions"
                            className="p-1.5 rounded-lg text-[#716F5C] hover:text-[#353528] hover:bg-[#E9EBDD] cursor-pointer"
                          >
                            <SlidersHorizontal className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingDoc(doc);
                              setEditTitle(doc.title);
                              setEditCategory(doc.category);
                              setEditFolder(doc.folder || '');
                            }}
                            title="Rename or move"
                            className="p-1.5 rounded-lg text-[#716F5C] hover:text-[#353528] hover:bg-[#E9EBDD] cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingDoc(doc)}
                            title="Delete"
                            className="p-1.5 rounded-lg text-[#928A79] hover:text-[#A84E32] hover:bg-[#FAEBE6] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* REAL FILE UPLOAD MODAL */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#353528]/40 backdrop-blur-xs">
          <div className="bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5DDD0]">
              <h2 className="font-editorial text-xl font-medium text-[#353528]">Upload document</h2>
              <button
                type="button"
                onClick={() => {
                  if (isUploading) uploadAbortRef.current?.abort();
                  setShowUploadModal(false);
                }}
                className="text-[#716F5C] hover:text-[#353528] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {uploadError && (
              <div className="p-3 rounded-xl bg-[#FAEBE6] border border-[#C96A4B]/30 text-xs text-[#A84E32] space-y-2">
                <div>{uploadError}</div>
                {duplicateWarning && (
                  <button
                    type="button"
                    onClick={() => executeUpload(true)}
                    className="px-3 py-1 rounded-lg bg-[#C96A4B] text-white font-medium cursor-pointer"
                  >
                    Upload copy anyway
                  </button>
                )}
              </div>
            )}

            {/* Drag and Drop Area */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                if (e.dataTransfer.files?.[0]) handleFileSelect(e.dataTransfer.files[0]);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-colors ${
                isDragging
                  ? 'border-[#68744E] bg-[#E9EBDD]/60'
                  : 'border-[#D4C8B6] bg-[#F9F6EF] hover:border-[#68744E]'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPTED_FILE_EXTENSIONS}
                onChange={(e) => handleFileSelect(e.target.files?.[0])}
                className="hidden"
              />
              <Upload className="w-6 h-6 mx-auto text-[#68744E] mb-2" />
              {selectedFile ? (
                <div className="space-y-0.5">
                  <div className="text-xs font-semibold text-[#353528]">{selectedFile.name}</div>
                  <div className="text-[11px] text-[#716F5C]">
                    {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB · Click to change file
                  </div>
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="text-xs font-medium text-[#353528]">
                    Drop a file here, or click to browse
                  </div>
                  <div className="text-[11px] text-[#928A79]">
                    PDF, Word, Excel, PowerPoint, or images up to 25 MB
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2 space-y-1">
                <label className="block font-medium text-[#353528]">Document title</label>
                <input
                  type="text"
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  placeholder="Enter file title"
                  className="w-full px-3 py-2 rounded-xl border border-[#E5DDD0] bg-[#FFFFFF] text-[#353528]"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-medium text-[#353528]">Category</label>
                <select
                  value={uploadCategory}
                  onChange={(e) => setUploadCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E5DDD0] bg-[#FFFFFF] text-[#353528]"
                >
                  {(metadata.categories.length > 0
                    ? metadata.categories
                    : ['Exam paper', 'Research', 'Curriculum & Syllabus', 'Lab Manual', 'Administrative']
                  ).map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="block font-medium text-[#353528]">Who can open</label>
                <select
                  value={uploadAccess}
                  onChange={(e) => setUploadAccess(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E5DDD0] bg-[#FFFFFF] text-[#353528]"
                >
                  <option value="Only me">Only me</option>
                  <option value="My department">My department</option>
                  <option value="Institution">Everyone at institution</option>
                  <option value="Chosen people">Chosen people</option>
                </select>
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="block font-medium text-[#353528]">Folder (optional)</label>
                <input
                  type="text"
                  value={uploadFolder}
                  onChange={(e) => setUploadFolder(e.target.value)}
                  placeholder="e.g. Semester 3 Finals"
                  className="w-full px-3 py-2 rounded-xl border border-[#E5DDD0] bg-[#FFFFFF] text-[#353528]"
                />
              </div>
            </div>

            {isUploading && (
              <FacultyUploadUplink progress={uploadProgress} fileName={selectedFile?.name} />
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              {isUploading ? (
                <button
                  type="button"
                  onClick={() => uploadAbortRef.current?.abort()}
                  className="px-4 py-2 rounded-xl border border-[#C96A4B]/40 text-xs font-medium text-[#A84E32] cursor-pointer"
                >
                  Cancel upload
                </button>
              ) : (
                <>
                  {uploadError && !duplicateWarning && (
                    <button
                      type="button"
                      onClick={() => executeUpload(false)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E5DDD0] text-xs font-medium text-[#353528] cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Retry</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowUploadModal(false)}
                    className="px-4 py-2 rounded-xl border border-[#E5DDD0] text-xs text-[#716F5C] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => executeUpload(false)}
                    disabled={!selectedFile}
                    className="px-5 py-2 rounded-xl bg-[#68744E] hover:bg-[#56603F] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    Upload File
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* PREVIEW MODAL */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#353528]/50 backdrop-blur-xs">
          <div className="bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl max-w-4xl w-full h-[82vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-3.5 border-b border-[#E5DDD0] flex items-center justify-between bg-[#F9F6EF]">
              <div className="text-sm font-semibold text-[#353528] truncate">{previewDoc.title}</div>
              <div className="flex items-center gap-2">
                <a
                  href={previewDoc.signedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-[#68744E] text-white text-xs font-medium"
                >
                  Open in new tab
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="p-1.5 text-[#716F5C] hover:text-[#353528] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <iframe
              src={previewDoc.signedUrl}
              title={previewDoc.title}
              className="flex-1 w-full bg-white border-0"
            />
          </div>
        </div>
      )}

      {/* RENAME / MOVE MODAL */}
      {editingDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#353528]/40 backdrop-blur-xs">
          <form
            onSubmit={handleSaveEdit}
            className="bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-editorial text-xl font-medium text-[#353528]">Rename or move document</h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-[#353528] mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E5DDD0] bg-[#FFFFFF]"
                />
              </div>
              <div>
                <label className="block font-medium text-[#353528] mb-1">Category</label>
                <input
                  type="text"
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E5DDD0] bg-[#FFFFFF]"
                />
              </div>
              <div>
                <label className="block font-medium text-[#353528] mb-1">Folder</label>
                <input
                  type="text"
                  value={editFolder}
                  onChange={(e) => setEditFolder(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E5DDD0] bg-[#FFFFFF]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingDoc(null)}
                className="px-4 py-2 rounded-xl border border-[#E5DDD0] text-xs text-[#716F5C] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#68744E] text-white text-xs font-semibold cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* DELETE CONFIRMATION DIALOG */}
      {deletingDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#353528]/40 backdrop-blur-xs">
          <div className="bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-xl">
            <h3 className="font-editorial text-xl font-medium text-[#353528]">Delete document?</h3>
            <p className="text-xs text-[#716F5C] leading-relaxed">
              This will permanently remove <span className="font-semibold text-[#353528]">{deletingDoc.title}</span> from storage. This cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingDoc(null)}
                className="px-4 py-2 rounded-xl border border-[#E5DDD0] text-xs text-[#716F5C] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-[#C96A4B] hover:bg-[#B45A3D] text-white text-xs font-semibold cursor-pointer"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default FacultyDocumentsPage;
