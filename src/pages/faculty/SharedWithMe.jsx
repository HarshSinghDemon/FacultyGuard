/**
 * FACULTY SHARED WITH ME PAGE
 * Displays files explicitly shared with the signed-in faculty member or their department,
 * showing owner, granted permission level, expiry, and authorized Preview/Download actions.
 */

import React, { useEffect, useState } from 'react';
import { Share2, ExternalLink, Download, CheckCircle2, AlertCircle } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell.jsx';
import { CategoryBadge } from '../../components/common/RiskBadge.jsx';
import { Button } from '../../components/common/Button.jsx';
import { DataTable } from '../../components/common/DataTable.jsx';
import { EmptyState } from '../../components/common/FeedbackStates.jsx';
import { SearchField } from '../../components/common/FormFields.jsx';
import { apiClient } from '../../shared/api/client.js';

export function FacultySharedWithMePage() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState(null);

  const loadShared = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/faculty/shared');
      setDocuments(res.data?.documents || []);
    } catch {
      setFeedback({ type: 'error', text: 'Unable to load shared files right now.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadShared();
  }, []);

  const filtered = documents.filter((doc) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${doc.title || ''} ${doc.ownerName || ''} ${doc.department || ''} ${doc.category || ''}`
      .toLowerCase()
      .includes(q);
  });

  const handleOpen = async (doc, download = false) => {
    setFeedback(null);
    try {
      const res = await apiClient.get(`/documents/${doc.id}/signed-url${download ? '?download=1' : ''}`);
      if (res.data?.signedUrl) {
        window.open(res.data.signedUrl, '_blank', 'noopener,noreferrer');
        apiClient.post(`/documents/${doc.id}/download-confirmed`, { mode: download ? 'download' : 'preview' }).catch(() => {});
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Could not open this shared file.',
      });
    }
  };

  const columns = [
    {
      key: 'title',
      label: 'File',
      render: (doc) => (
        <div className="min-w-0">
          <div className="font-medium text-[var(--ws-text)] truncate max-w-[260px]">{doc.title}</div>
          <div className="text-[11px] text-[var(--ws-text-secondary)]">
            {doc.fileFormat} · {doc.fileSize}
          </div>
        </div>
      ),
    },
    {
      key: 'owner',
      label: 'Shared By',
      render: (doc) => (
        <div className="text-xs">
          <div className="font-medium text-[var(--ws-text)]">{doc.ownerName}</div>
          <div className="text-[var(--ws-text-secondary)]">{doc.department}</div>
        </div>
      ),
    },
    {
      key: 'category',
      label: 'Category & Access',
      render: (doc) => (
        <div className="space-y-1">
          <CategoryBadge category={doc.category} />
          <div className="text-[11px] text-[var(--ws-text-muted)]">
            {doc.sharedPermission?.canDownload ? 'View & Download' : 'View Only'}
            {doc.sharedPermission?.expiresAt
              ? ` · Expires ${new Date(doc.sharedPermission.expiresAt).toLocaleDateString()}`
              : ''}
          </div>
        </div>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (doc) => (
        <div className="inline-flex items-center gap-1.5">
          <Button variant="secondary" size="small" onClick={() => handleOpen(doc, false)}>
            <ExternalLink className="w-3.5 h-3.5 mr-1" /> Open
          </Button>
          {doc.sharedPermission?.canDownload !== false && (
            <Button variant="primary" size="small" onClick={() => handleOpen(doc, true)}>
              <Download className="w-3.5 h-3.5 mr-1" /> Download
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <AppShell role="faculty" title="Shared With Me" breadcrumbs={['Shared With Me']}>
      <div className="space-y-6">
        <div className="pb-4 border-b border-[var(--ws-border)]">
          <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[var(--ws-text)]">
            Shared with me
          </h1>
          <p className="text-sm text-[var(--ws-text-secondary)] mt-1">
            Documents shared with you or your department by colleagues and administrators.
          </p>
        </div>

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

        <div className="max-w-md">
          <SearchField
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onClear={() => setSearch('')}
            placeholder="Search shared documents by name or colleague..."
          />
        </div>

        <DataTable
          columns={columns}
          rows={filtered}
          loading={loading}
          emptyState={
            <EmptyState
              icon={Share2}
              title="No shared files right now"
              description="When another faculty member or administrator shares a document with you or your department, it will appear here."
            />
          }
        />
      </div>
    </AppShell>
  );
}

export default FacultySharedWithMePage;
