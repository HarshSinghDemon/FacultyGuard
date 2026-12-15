/**
 * ADMIN / HOD DOCUMENT APPROVAL & REVIEW QUEUE
 * Active only when institutional_settings.approvalRequired is enabled (default OFF).
 */

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckSquare, ExternalLink, CheckCircle2, AlertCircle, SlidersHorizontal, X } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell.jsx';
import { Button } from '../../components/common/Button.jsx';
import { DataTable } from '../../components/common/DataTable.jsx';
import { Textarea } from '../../components/common/FormFields.jsx';
import { EmptyState } from '../../components/common/FeedbackStates.jsx';
import { apiClient } from '../../shared/api/client.js';

export function AdminApprovalsPage() {
  const [submissions, setSubmissions] = useState([]);
  const [approvalRequired, setApprovalRequired] = useState(false);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [loading, setLoading] = useState(true);
  const [reviewModal, setReviewModal] = useState(null); // { sub, decision }
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadQueue = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get(`/submissions?status=${statusFilter}`);
      setSubmissions(res.data?.submissions || []);
      setApprovalRequired(Boolean(res.data?.approvalRequired));
    } catch {
      setFeedback({ type: 'error', text: 'Unable to load review queue.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQueue();
  }, [statusFilter]);

  const handleOpenPreview = async (docId) => {
    try {
      const res = await apiClient.get(`/documents/${docId}/signed-url`);
      if (res.data?.signedUrl) window.open(res.data.signedUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Unable to open document.' });
    }
  };

  const handleSubmitDecision = async (e) => {
    e.preventDefault();
    if (!reviewModal) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await apiClient.post(`/submissions/${reviewModal.sub.id}/review`, {
        decision: reviewModal.decision,
        decisionNotes: notes,
      });
      setFeedback({ type: 'success', text: `Recorded decision for "${reviewModal.sub.document_title}".` });
      setReviewModal(null);
      setNotes('');
      await loadQueue();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Could not save review decision.' });
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      key: 'document_title',
      label: 'Document',
      render: (s) => (
        <div>
          <div className="font-medium text-[var(--ws-text)]">{s.document_title}</div>
          <div className="text-xs text-[var(--ws-text-secondary)]">
            {s.department} · Rev v{s.version_number || 1}
          </div>
        </div>
      ),
    },
    {
      key: 'submitter_name',
      label: 'Submitted By',
      render: (s) => (
        <div className="text-xs">
          <div className="font-medium text-[var(--ws-text)]">{s.submitter_name}</div>
          <div className="text-[var(--ws-text-secondary)]">{s.submitter_email}</div>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (s) => {
        const tone =
          s.status === 'approved'
            ? 'bg-[var(--status-safe-bg)] text-[var(--status-safe-text)]'
            : s.status === 'rejected'
            ? 'bg-[var(--status-alert-bg)] text-[var(--status-alert-text)]'
            : 'bg-[var(--status-warn-bg)] text-[var(--status-warn-text)]';
        return <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${tone}`}>{s.status.replace('_', ' ')}</span>;
      },
    },
    {
      key: 'actions',
      label: 'Review',
      align: 'right',
      render: (s) => (
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleOpenPreview(s.document_id)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--ws-border)] text-xs text-[var(--ws-text)] hover:bg-[var(--ws-surface-alt)] cursor-pointer"
          >
            <ExternalLink className="w-3 h-3" /> Open
          </button>
          {s.status === 'pending' && (
            <>
              <button
                type="button"
                onClick={() => {
                  setNotes('');
                  setReviewModal({ sub: s, decision: 'approve' });
                }}
                className="px-2.5 py-1 rounded-lg bg-[var(--status-safe-bg)] text-[var(--status-safe-text)] text-xs font-medium cursor-pointer"
              >
                Approve
              </button>
              <button
                type="button"
                onClick={() => {
                  setNotes('');
                  setReviewModal({ sub: s, decision: 'request_changes' });
                }}
                className="px-2.5 py-1 rounded-lg bg-[var(--status-warn-bg)] text-[var(--status-warn-text)] text-xs font-medium cursor-pointer"
              >
                Changes
              </button>
              <button
                type="button"
                onClick={() => {
                  setNotes('');
                  setReviewModal({ sub: s, decision: 'reject' });
                }}
                className="px-2.5 py-1 rounded-lg bg-[var(--status-alert-bg)] text-[var(--status-alert-text)] text-xs font-medium cursor-pointer"
              >
                Reject
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <AppShell role="admin" title="Approvals" breadcrumbs={['Approvals']}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[var(--ws-border)]">
          <div>
            <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[var(--ws-text)]">
              Document review queue
            </h1>
            <p className="text-sm text-[var(--ws-text-secondary)] mt-1">
              Inspect faculty submissions, approve publications, or request revisions with documented feedback.
            </p>
          </div>
          <Link to="/admin/settings">
            <Button variant="secondary" size="small">
              <SlidersHorizontal className="w-3.5 h-3.5 mr-1.5" />
              Workflow Policy
            </Button>
          </Link>
        </div>

        {!approvalRequired && !loading && (
          <div className="rounded-2xl border border-[var(--status-info-border)] bg-[var(--status-info-bg)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-xs text-[var(--status-info-text)] space-y-1">
              <div className="font-semibold text-sm text-[var(--ws-text)]">
                Approval workflow is currently OFF (Direct Upload Mode)
              </div>
              <p>
                Faculty documents go directly into institutional storage without awaiting review. Enable the approval requirement in Institutional Settings if you want pre-publication review.
              </p>
            </div>
            <Link to="/admin/settings">
              <Button variant="executive" size="small">Configure in Settings</Button>
            </Link>
          </div>
        )}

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

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'pending', label: 'Pending Review' },
            { id: 'changes_requested', label: 'Changes Requested' },
            { id: 'approved', label: 'Approved' },
            { id: 'rejected', label: 'Rejected' },
            { id: 'All', label: 'All History' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-medium border cursor-pointer transition-colors ${
                statusFilter === f.id
                  ? 'bg-[var(--ws-accent)] text-[var(--ws-accent-fg)] border-[var(--ws-accent)]'
                  : 'bg-[var(--ws-surface)] text-[var(--ws-text-secondary)] border-[var(--ws-border)]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <DataTable
          columns={columns}
          rows={submissions}
          loading={loading}
          emptyState={
            <EmptyState
              icon={CheckSquare}
              title="Queue is clear"
              description="No submissions match the selected review status."
            />
          }
        />
      </div>

      {reviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141812]/50 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-xl font-medium text-[var(--ws-text)]">
                {reviewModal.decision === 'approve'
                  ? 'Approve Submission'
                  : reviewModal.decision === 'request_changes'
                  ? 'Request Changes'
                  : 'Reject Submission'}
              </h2>
              <button type="button" onClick={() => setReviewModal(null)} className="text-[var(--ws-text-muted)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[var(--ws-text-secondary)]">
              Document: <span className="font-semibold text-[var(--ws-text)]">{reviewModal.sub.document_title}</span>
            </p>
            <form onSubmit={handleSubmitDecision} className="space-y-4">
              <Textarea
                id="review-notes"
                label={reviewModal.decision === 'approve' ? 'Reviewer notes (optional)' : 'Feedback for faculty (required)'}
                required={reviewModal.decision !== 'approve'}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Record review guidance or approval note..."
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="secondary" size="small" onClick={() => setReviewModal(null)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant={reviewModal.decision === 'reject' ? 'accent' : 'executive'}
                  size="small"
                  disabled={submitting}
                >
                  {submitting ? 'Saving...' : 'Confirm Decision'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default AdminApprovalsPage;
