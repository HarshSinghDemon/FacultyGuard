/**
 * ADMIN / HOD DOCUMENT OVERSIGHT
 * Scoped vault inventory with owner/department/type/date/status filters, pagination,
 * metadata inspector, signed-URL preview & download, restrict/restore, archive, and category/folder creation.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  FolderPlus,
  Tag,
  Lock,
  Unlock,
  Download,
  ExternalLink,
  Archive,
  RotateCcw,
  KeyRound,
  X,
  CheckCircle2,
  AlertCircle,
  Upload,
  UploadCloud,
  Loader2,
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell.jsx';
import { SupabaseStatusBanner } from '../../components/common/SupabaseStatusBanner.jsx';
import { CategoryBadge } from '../../components/common/RiskBadge.jsx';
import { Button } from '../../components/common/Button.jsx';
import { Input, Select, SearchField } from '../../components/common/FormFields.jsx';
import { DataTable, Pagination } from '../../components/common/DataTable.jsx';
import { ConfirmDialog } from '../../components/common/ConfirmDialog.jsx';
import { DocumentVaultLayers } from '../../components/threeui/DocumentVaultLayers.tsx';
import { useAuthStore } from '../../shared/store/authStore.js';
import { apiClient } from '../../shared/api/client.js';

export function AdminDocumentsPage() {
  const { user } = useAuthStore();
  const isFullAdmin = user?.role === 'admin';

  const [documents, setDocuments] = useState([]);
  const [metadata, setMetadata] = useState({ departments: [], categories: [], folders: [], fileFormats: [] });
  const [supabaseStatus, setSupabaseStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [ownerFilter, setOwnerFilter] = useState('');
  const [formatFilter, setFormatFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const [inspectDoc, setInspectDoc] = useState(null);
  const [modalMode, setModalMode] = useState(null); // 'category' | 'folder' | null
  const [formState, setFormState] = useState({ name: '', description: '', department: '', category: '' });
  const [confirmDocAction, setConfirmDocAction] = useState(null); // { type: 'quarantine' | 'archive', doc }
  const [saving, setSaving] = useState(false);
  const [openingDocId, setOpeningDocId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  // Admin / HOD Upload Modal State (Phase 4A)
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadDept, setUploadDept] = useState(user?.department || 'Administration');
  const [uploadCategory, setUploadCategory] = useState('Administrative');
  const [uploadAccess, setUploadAccess] = useState('My department');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [duplicateWarning, setDuplicateWarning] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [maxUploadMb, setMaxUploadMb] = useState(25);
  const [allowedExtStr, setAllowedExtStr] = useState('pdf,doc,docx,xls,xlsx,ppt,pptx,png,jpg,jpeg,webp,txt,csv');

  const loadDocuments = async () => {
    setLoading(true);
    try {
      const [res, policyRes] = await Promise.all([
        apiClient.get('/admin/documents'),
        apiClient.get('/settings/public').catch(() => ({ data: {} })),
      ]);
      setDocuments(res.data?.documents || []);
      setMetadata(res.data?.metadata || { departments: [], categories: [], folders: [], fileFormats: [] });
      setSupabaseStatus(res.data?.storageUnavailable ? res.data.supabaseStatus : null);
      if (policyRes.data?.policy?.maxUploadMb) setMaxUploadMb(Number(policyRes.data.policy.maxUploadMb));
      if (policyRes.data?.policy?.allowedExtensions) setAllowedExtStr(policyRes.data.policy.allowedExtensions);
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
    const oq = ownerFilter.trim().toLowerCase();
    return documents.filter((doc) => {
      if (deptFilter !== 'ALL' && (doc.department || '').toLowerCase() !== deptFilter.toLowerCase()) return false;
      if (formatFilter !== 'ALL' && (doc.fileFormat || '').toUpperCase() !== formatFilter.toUpperCase()) return false;
      if (statusFilter !== 'ALL' && (doc.status || 'active').toLowerCase() !== statusFilter.toLowerCase()) return false;
      if (oq && !(doc.ownerName || '').toLowerCase().includes(oq) && !(doc.ownerEmail || '').toLowerCase().includes(oq)) {
        return false;
      }
      if (dateFrom && doc.createdAt) {
        if (new Date(doc.createdAt) < new Date(dateFrom)) return false;
      }
      if (q) {
        const hay = `${doc.title || ''} ${doc.department || ''} ${doc.ownerName || ''} ${doc.category || ''} ${doc.folder || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [documents, search, deptFilter, ownerFilter, formatFilter, statusFilter, dateFrom]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pagedDocs = filtered.slice((page - 1) * pageSize, page * pageSize);

  const handleOpenSignedUrl = async (doc, download = false) => {
    if (openingDocId === doc.id) return;
    setOpeningDocId(doc.id);
    setFeedback(null);
    try {
      const res = await apiClient.get(`/documents/${doc.id}/signed-url${download ? '?download=1' : ''}`);
      if (res.data?.signedUrl) {
        window.open(res.data.signedUrl, '_blank', 'noopener,noreferrer');
        apiClient.post(`/documents/${doc.id}/download-confirmed`, { mode: download ? 'download' : 'preview' }).catch(() => {});
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Unable to generate signed link.' });
    } finally {
      setOpeningDocId(null);
    }
  };

  const handleSelectAdminFile = (file) => {
    if (!file) return;
    setUploadError('');
    setDuplicateWarning(false);
    const ext = file.name.includes('.') ? file.name.split('.').pop().toLowerCase() : '';
    const allowedSet = new Set(allowedExtStr.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean));
    if (!allowedSet.has(ext)) {
      setUploadError(`Unsupported file type ".${ext || 'unknown'}". Allowed: ${allowedExtStr.toUpperCase()}.`);
      return;
    }
    if (file.size > maxUploadMb * 1024 * 1024) {
      setUploadError(`File exceeds the ${maxUploadMb} MB institutional limit.`);
      return;
    }
    setUploadFile(file);
    if (!uploadTitle) setUploadTitle(file.name);
  };

  const handleAdminUploadSubmit = async (e, allowDuplicate = false) => {
    if (e) e.preventDefault();
    if (!uploadFile) {
      setUploadError('Please choose a file to upload.');
      return;
    }
    setIsUploading(true);
    setUploadError('');
    setUploadProgress(0);
    try {
      const fd = new FormData();
      fd.append('file', uploadFile);
      fd.append('title', (uploadTitle || uploadFile.name).trim());
      fd.append('department', isFullAdmin ? uploadDept : user?.department || 'Physics');
      fd.append('category', uploadCategory);
      fd.append('accessLevel', uploadAccess);
      if (allowDuplicate) fd.append('allowDuplicate', 'true');

      await apiClient.post('/documents/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (evt) => {
          if (evt.total) setUploadProgress(Math.round((evt.loaded / evt.total) * 100));
        },
      });
      setUploadOpen(false);
      setUploadFile(null);
      setUploadTitle('');
      setDuplicateWarning(false);
      setFeedback({ type: 'success', text: 'Document stored privately in Supabase Storage and logged.' });
      await loadDocuments();
    } catch (err) {
      if (err.response?.status === 409 && err.response?.data?.duplicate) {
        setDuplicateWarning(true);
        setUploadError(err.response.data.message);
      } else {
        setUploadError(err.response?.data?.message || 'Upload failed. Retry below.');
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handleConfirmedDocAction = async () => {
    if (!confirmDocAction) return;
    setSaving(true);
    setFeedback(null);
    try {
      const { type, doc } = confirmDocAction;
      if (type === 'quarantine') {
        const isQ = (doc.status || '').toLowerCase() === 'quarantined';
        const nextStatus = isQ ? 'active' : 'quarantined';
        await apiClient.patch(`/admin/documents/${doc.id}/quarantine`, { status: nextStatus });
        setFeedback({
          type: 'success',
          text: nextStatus === 'quarantined' ? `Restricted access to "${doc.title}".` : `Restored access to "${doc.title}".`,
        });
      } else {
        const isArch = (doc.status || '').toLowerCase() === 'archived';
        await apiClient.post(`/documents/${doc.id}/archive`, { archived: !isArch });
        setFeedback({
          type: 'success',
          text: !isArch ? `Archived "${doc.title}".` : `Restored "${doc.title}".`,
        });
      }
      setConfirmDocAction(null);
      await loadDocuments();
    } catch (err) {
      setConfirmDocAction(null);
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Could not update document status.' });
    } finally {
      setSaving(false);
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
          department: formState.department || user?.department || metadata.departments?.[0] || 'General',
          category: formState.category || 'General',
        });
        setFeedback({ type: 'success', text: `Folder "${formState.name.trim()}" created.` });
      }
      setModalMode(null);
      setFormState({ name: '', description: '', department: '', category: '' });
      await loadDocuments();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to save organization item.' });
    } finally {
      setSaving(false);
    }
  };

  const departmentsList = Array.from(
    new Set([
      ...(isFullAdmin ? metadata.departments || [] : [user?.department].filter(Boolean)),
      ...documents.map((d) => d.department).filter(Boolean),
    ])
  ).sort();

  const formatsList = Array.from(new Set(documents.map((d) => d.fileFormat).filter(Boolean))).sort();

  const columns = [
    {
      key: 'title',
      label: 'Document',
      render: (doc) => (
        <div className="min-w-0 max-w-[220px] sm:max-w-[280px]">
          <div
            className="font-medium text-[var(--ws-text)] [overflow-wrap:anywhere] line-clamp-2"
            title={doc.title}
          >
            {doc.title}
          </div>
          <div className="text-[11px] text-[var(--ws-text-secondary)]">
            {doc.fileFormat} · {doc.fileSize} · {doc.uploadDate}
          </div>
        </div>
      ),
    },
    {
      key: 'owner',
      label: 'Custodian & Dept',
      render: (doc) => (
        <div className="text-xs">
          <div className="font-medium text-[var(--ws-text)]">{doc.ownerName}</div>
          <div className="text-[var(--ws-text-secondary)]">{doc.department}</div>
        </div>
      ),
    },
    {
      key: 'category',
      label: 'Category',
      render: (doc) => (
        <div className="space-y-1">
          <CategoryBadge category={doc.category} />
          <div className="text-[11px] text-[var(--ws-text-muted)]">{doc.accessLevel}</div>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (doc) => {
        const s = (doc.status || 'active').toLowerCase();
        const tone =
          s === 'quarantined'
            ? 'bg-[var(--status-alert-bg)] text-[var(--status-alert-text)] border-[var(--status-alert-border)]'
            : s === 'archived'
            ? 'bg-[var(--status-warn-bg)] text-[var(--status-warn-text)] border-[var(--status-warn-border)]'
            : 'bg-[var(--status-safe-bg)] text-[var(--status-safe-text)] border-[var(--status-safe-border)]';
        return (
          <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${tone}`}>
            {s === 'quarantined' ? 'Restricted' : s === 'archived' ? 'Archived' : 'Active'}
          </span>
        );
      },
    },
    {
      key: 'actions',
      label: 'Oversight',
      align: 'right',
      render: (doc) => {
        const isQ = (doc.status || '').toLowerCase() === 'quarantined';
        const isArch = (doc.status || '').toLowerCase() === 'archived';
        return (
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => setInspectDoc(doc)}
              className="px-2 py-1 rounded-lg border border-[var(--ws-border)] text-xs text-[var(--ws-text)] hover:bg-[var(--ws-surface-alt)] cursor-pointer"
            >
              Details
            </button>
            <button
              type="button"
              onClick={() => handleOpenSignedUrl(doc, false)}
              title="Open preview"
              aria-label={`Preview ${doc.title}`}
              className="p-1.5 rounded-lg border border-[var(--ws-border)] text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleOpenSignedUrl(doc, true)}
              title="Download"
              aria-label={`Download ${doc.title}`}
              className="p-1.5 rounded-lg border border-[var(--ws-border)] text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setConfirmDocAction({ type: 'quarantine', doc })}
              title={isQ ? 'Restore access' : 'Restrict access'}
              aria-label={isQ ? `Restore ${doc.title}` : `Restrict ${doc.title}`}
              className={`p-1.5 rounded-lg border border-[var(--ws-border)] cursor-pointer ${
                isQ
                  ? 'text-[var(--status-safe-text)] hover:bg-[var(--status-safe-bg)]'
                  : 'text-[var(--status-alert-text)] hover:bg-[var(--status-alert-bg)]'
              }`}
            >
              {isQ ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => setConfirmDocAction({ type: 'archive', doc })}
              title={isArch ? 'Unarchive document' : 'Archive document'}
              aria-label={isArch ? `Unarchive ${doc.title}` : `Archive ${doc.title}`}
              className="p-1.5 rounded-lg border border-[var(--ws-border)] text-[var(--ws-text-secondary)] hover:text-[var(--status-warn-text)] cursor-pointer"
            >
              {isArch ? <RotateCcw className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <AppShell role="admin" title="Documents" breadcrumbs={['Documents']}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[var(--ws-border)]">
          <div>
            <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[var(--ws-text)]">
              Document oversight
            </h1>
            <p className="text-sm text-[var(--ws-text-secondary)] mt-1">
              Inspect stored documents within your authorized scope, manage taxonomy, and control access status.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/admin/permissions">
              <Button variant="secondary" size="small">
                <KeyRound className="w-3.5 h-3.5 mr-1.5" />
                Permissions Matrix
              </Button>
            </Link>
            <Button
              variant="secondary"
              size="small"
              onClick={() => {
                setFormState({ name: '', description: '', department: '', category: '' });
                setModalMode('category');
              }}
            >
              <Tag className="w-3.5 h-3.5 mr-1.5" />
              New Category
            </Button>
            <Button
              variant="secondary"
              size="small"
              onClick={() => {
                setFormState({ name: '', description: '', department: departmentsList[0] || '', category: '' });
                setModalMode('folder');
              }}
            >
              <FolderPlus className="w-3.5 h-3.5 mr-1.5" />
              New Folder
            </Button>
            <Button
              variant="executive"
              size="small"
              onClick={() => {
                setUploadError('');
                setDuplicateWarning(false);
                setUploadDept(isFullAdmin ? departmentsList[0] || 'Administration' : user?.department || 'Physics');
                setUploadOpen(true);
              }}
            >
              <Upload className="w-3.5 h-3.5 mr-1.5" />
              Upload Document
            </Button>
          </div>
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

        {/* FILTER TOOLBAR */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2">
            <SearchField
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              onClear={() => setSearch('')}
              placeholder="Search title, category, folder..."
            />
          </div>
          <Input
            placeholder="Filter by owner..."
            value={ownerFilter}
            onChange={(e) => {
              setOwnerFilter(e.target.value);
              setPage(1);
            }}
          />
          <Select value={deptFilter} onChange={(e) => { setDeptFilter(e.target.value); setPage(1); }}>
            <option value="ALL">All Departments</option>
            {departmentsList.map((d) => <option key={d} value={d}>{d}</option>)}
          </Select>
          <Select value={formatFilter} onChange={(e) => { setFormatFilter(e.target.value); setPage(1); }}>
            <option value="ALL">All File Types</option>
            {formatsList.map((f) => <option key={f} value={f}>{f}</option>)}
          </Select>
          <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="ALL">All Statuses</option>
            <option value="active">Active</option>
            <option value="quarantined">Restricted</option>
            <option value="archived">Archived</option>
          </Select>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--ws-text-secondary)]">
          <label className="inline-flex items-center gap-2">
            <span>Uploaded since:</span>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
              className="px-2.5 py-1 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface)] text-[var(--ws-text)]"
            />
          </label>
          {(search || deptFilter !== 'ALL' || ownerFilter || formatFilter !== 'ALL' || statusFilter !== 'ALL' || dateFrom) && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setDeptFilter('ALL');
                setOwnerFilter('');
                setFormatFilter('ALL');
                setStatusFilter('ALL');
                setDateFrom('');
              }}
              className="text-[var(--ws-accent)] hover:underline cursor-pointer"
            >
              Clear filters
            </button>
          )}
        </div>

        <DataTable
          columns={columns}
          rows={pagedDocs}
          loading={loading}
          emptyState={
            <div className="p-8 flex flex-col items-center text-center gap-4">
              <DocumentVaultLayers />
              <div className="space-y-1">
                <div className="text-sm font-semibold text-[var(--ws-text)]">No matching documents</div>
                <p className="text-xs text-[var(--ws-text-secondary)]">
                  No documents match the current filters inside your authorized vault scope.
                </p>
              </div>
            </div>
          }
        />

        <Pagination
          page={page}
          totalPages={totalPages}
          totalItems={filtered.length}
          pageSize={pageSize}
          onPageChange={setPage}
        />
      </div>

      {/* METADATA & OWNERSHIP INSPECTOR MODAL */}
      {inspectDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141812]/50 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] shadow-xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-[var(--ws-border)] pb-3">
              <div className="min-w-0 flex-1">
                <h2 className="font-editorial text-xl font-medium text-[var(--ws-text)] [overflow-wrap:anywhere]">
                  {inspectDoc.title}
                </h2>
                <div className="text-xs text-[var(--ws-text-secondary)]">
                  {inspectDoc.department} · {inspectDoc.category}
                </div>
              </div>
              <button type="button" onClick={() => setInspectDoc(null)} className="text-[var(--ws-text-muted)] cursor-pointer flex-shrink-0">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)]">
                <div className="text-[var(--ws-text-muted)]">Owner</div>
                <div className="font-medium text-[var(--ws-text)] mt-0.5">{inspectDoc.ownerName}</div>
                <div className="text-[var(--ws-text-secondary)]">{inspectDoc.ownerEmail}</div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)]">
                <div className="text-[var(--ws-text-muted)]">Access Level</div>
                <div className="font-medium text-[var(--ws-text)] mt-0.5">{inspectDoc.accessLevel}</div>
                <div className="text-[var(--ws-text-secondary)]">{inspectDoc.securityClassification}</div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)]">
                <div className="text-[var(--ws-text-muted)]">Format &amp; Size</div>
                <div className="font-medium text-[var(--ws-text)] mt-0.5">{inspectDoc.fileFormat} · {inspectDoc.fileSize}</div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)]">
                <div className="text-[var(--ws-text-muted)]">Checksum</div>
                <div className="font-mono text-[11px] text-[var(--ws-text)] mt-0.5 truncate">{inspectDoc.checksum || 'N/A'}</div>
              </div>
            </div>
            {inspectDoc.description && (
              <p className="text-xs text-[var(--ws-text-secondary)] leading-relaxed">{inspectDoc.description}</p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" size="small" onClick={() => handleOpenSignedUrl(inspectDoc, false)}>
                <ExternalLink className="w-3.5 h-3.5 mr-1.5" /> Preview
              </Button>
              <Button variant="executive" size="small" onClick={() => handleOpenSignedUrl(inspectDoc, true)}>
                <Download className="w-3.5 h-3.5 mr-1.5" /> Download
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* NEW CATEGORY OR FOLDER MODAL */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141812]/50 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-xl font-medium text-[var(--ws-text)]">
                {modalMode === 'category' ? 'Create document category' : 'Create department folder'}
              </h2>
              <button type="button" onClick={() => setModalMode(null)} className="text-[var(--ws-text-muted)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateMeta} className="space-y-4">
              <Input
                id="meta-name"
                label="Name"
                required
                value={formState.name}
                onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                placeholder={modalMode === 'category' ? 'e.g. Accreditation Files' : 'e.g. Semester 2 Question Banks'}
              />
              {modalMode === 'folder' ? (
                <Select
                  id="meta-dept"
                  label="Department"
                  disabled={!isFullAdmin}
                  value={formState.department}
                  onChange={(e) => setFormState({ ...formState, department: e.target.value })}
                >
                  {departmentsList.map((d) => <option key={d} value={d}>{d}</option>)}
                </Select>
              ) : (
                <Input
                  id="meta-desc"
                  label="Description"
                  value={formState.description}
                  onChange={(e) => setFormState({ ...formState, description: e.target.value })}
                />
              )}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="secondary" size="small" onClick={() => setModalMode(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="executive" size="small" disabled={saving}>
                  {saving ? 'Saving...' : 'Create'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADMIN / HOD DOCUMENT UPLOAD MODAL (PHASE 4A) */}
      {uploadOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141812]/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="adm-upload-modal-title"
        >
          <div className="w-full max-w-lg rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 id="adm-upload-modal-title" className="font-editorial text-xl font-medium text-[var(--ws-text)]">
                Upload protected document
              </h2>
              <button type="button" onClick={() => setUploadOpen(false)} className="text-[var(--ws-text-muted)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => handleAdminUploadSubmit(e, false)} className="space-y-4">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  if (e.dataTransfer.files?.[0]) handleSelectAdminFile(e.dataTransfer.files[0]);
                }}
                className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors ${
                  isDragging
                    ? 'border-[var(--ws-accent)] bg-[var(--ws-accent-subtle)]'
                    : 'border-[var(--ws-border)] bg-[var(--ws-surface-alt)]'
                }`}
              >
                <UploadCloud className="w-7 h-7 text-[var(--ws-accent)] mx-auto mb-2" />
                {uploadFile ? (
                  <div className="text-xs font-medium text-[var(--ws-text)] [overflow-wrap:anywhere]">
                    {uploadFile.name} ({(uploadFile.size / (1024 * 1024)).toFixed(2)} MB)
                  </div>
                ) : (
                  <p className="text-xs text-[var(--ws-text-secondary)]">
                    Drag and drop a file here, or select from your computer (max {maxUploadMb} MB)
                  </p>
                )}
                <label className="mt-3 inline-block px-3.5 py-1.5 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface)] text-xs font-medium text-[var(--ws-text)] cursor-pointer hover:border-[var(--ws-accent)]">
                  <span>Browse files</span>
                  <input
                    type="file"
                    className="sr-only"
                    onChange={(e) => e.target.files?.[0] && handleSelectAdminFile(e.target.files[0])}
                  />
                </label>
              </div>

              <Input
                id="adm-upload-title"
                label="Display title"
                required
                value={uploadTitle}
                onChange={(e) => setUploadTitle(e.target.value)}
                placeholder="Document title"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Select
                  id="adm-upload-dept"
                  label="Target Department"
                  disabled={!isFullAdmin}
                  value={uploadDept}
                  onChange={(e) => setUploadDept(e.target.value)}
                >
                  {isFullAdmin && <option value="Institution-wide">Institution-wide</option>}
                  {departmentsList.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </Select>
                <Select
                  id="adm-upload-cat"
                  label="Category"
                  value={uploadCategory}
                  onChange={(e) => setUploadCategory(e.target.value)}
                >
                  {(metadata.categories?.length ? metadata.categories : ['Administrative', 'Exam paper', 'Research', 'Curriculum & Syllabus', 'Lab Manual']).map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </Select>
              </div>

              <Select
                id="adm-upload-access"
                label="Initial Visibility"
                value={uploadAccess}
                onChange={(e) => setUploadAccess(e.target.value)}
              >
                <option value="Only me">Only me (Private)</option>
                <option value="My department">My department</option>
                {isFullAdmin && <option value="Institution">Institution-wide</option>}
              </Select>

              {isUploading && (
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-[var(--ws-text-secondary)]">
                    <span>Uploading encrypted object to Supabase Storage...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[var(--ws-surface-alt)] overflow-hidden">
                    <div className="h-full bg-[var(--ws-accent)] transition-all" style={{ width: `${uploadProgress}%` }} />
                  </div>
                </div>
              )}

              {uploadError && (
                <div className="p-3 rounded-xl border border-[var(--status-alert-border)] bg-[var(--status-alert-bg)] text-xs text-[var(--status-alert-text)] space-y-2">
                  <div>{uploadError}</div>
                  {duplicateWarning ? (
                    <Button type="button" size="small" variant="secondary" onClick={() => handleAdminUploadSubmit(null, true)}>
                      Upload another copy anyway
                    </Button>
                  ) : (
                    <Button type="button" size="small" variant="secondary" onClick={() => handleAdminUploadSubmit(null, false)}>
                      Retry upload
                    </Button>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2">
                <Button type="button" variant="secondary" size="small" onClick={() => setUploadOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="executive" size="small" disabled={isUploading || !uploadFile}>
                  {isUploading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    'Upload to Vault'
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(confirmDocAction)}
        title={
          confirmDocAction?.type === 'quarantine'
            ? (confirmDocAction.doc.status || '').toLowerCase() === 'quarantined'
              ? `Restore access to "${confirmDocAction.doc.title}"?`
              : `Restrict access to "${confirmDocAction.doc.title}"?`
            : (confirmDocAction?.doc?.status || '').toLowerCase() === 'archived'
            ? `Unarchive "${confirmDocAction?.doc?.title}"?`
            : `Archive "${confirmDocAction?.doc?.title}"?`
        }
        description="This status update is enforced immediately on all downloads and signed links and written permanently to the audit log."
        confirmLabel="Confirm"
        variant={confirmDocAction?.type === 'quarantine' ? 'danger' : 'primary'}
        loading={saving}
        onConfirm={handleConfirmedDocAction}
        onCancel={() => setConfirmDocAction(null)}
      />
    </AppShell>
  );
}

export default AdminDocumentsPage;
