/**
 * FACULTY SUBMISSIONS & REVIEW STATUS PAGE
 * Tracks document submission reviews when institutional approval workflow is enabled.
 * Never fabricates a review workflow when approvalRequired is OFF.
 */

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckSquare, RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell.jsx';
import { Button } from '../../components/common/Button.jsx';
import { DataTable } from '../../components/common/DataTable.jsx';
import { EmptyState } from '../../components/common/FeedbackStates.jsx';
import { Textarea } from '../../components/common/FormFields.jsx';
import { apiClient } from '../../shared/api/client.js';

export function FacultySubmissionsPage() {
  const [submissions, setSubmissions] = useState([]);
  const [approvalRequired, setApprovalRequired] = useState(false);
  const [loading, setLoading] = useState(true);
  const [resubmitDocId, setResubmitDocId] = useState(null);
  const [resubmitNotes, setResubmitNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/submissions');
      setSubmissions(res.data?.submissions || []);
      setApprovalRequired(Boolean(res.data?.approvalRequired));
    } catch {
      setFeedback({ type: 'error', text: 'Could not load submissions status.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleResubmit = async (e) => {
    e.preventDefault();
    if (!resubmitDocId) return;
    setSaving(true);
    setFeedback(null);
    try {
      await apiClient.post(`/documents/${resubmitDocId}/submit`, { notes: resubmitNotes });
      setResubmitDocId(null);
      setResubmitNotes('');
      setFeedback({ type: 'success', text: 'Resubmitted for review.' });
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Unable to resubmit.' });
    } finally {
      setSaving(false);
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
            Version {s.version_number || 1} · {new Date(s.submitted_at).toLocaleDateString()}
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Review Status',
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
      key: 'decision_notes',
      label: 'Reviewer Feedback',
      render: (s) => (
        <div className="text-xs text-[var(--ws-text-secondary)] max-w-sm">
          {s.decision_notes || (s.status === 'pending' ? 'Awaiting review' : 'No notes recorded')}
        </div>
      ),
    },
    {
      key: 'actions',
      label: 'Action',
      align: 'right',
      render: (s) =>
        s.status === 'changes_requested' || s.status === 'rejected' ? (
          <Button
            variant="primary"
            size="small"
            onClick={() => {
              setResubmitDocId(s.document_id);
              setResubmitNotes('');
            }}
          >
            <RefreshCw className="w-3.5 h-3.5 mr-1" /> Resubmit
          </Button>
        ) : (
          <span className="text-xs text-[var(--ws-text-muted)]">
            {s.reviewer_name ? `Reviewed by ${s.reviewer_name}` : '—'}
          </span>
        ),
    },
  ];

  return (
    <AppShell role="faculty" title="Submissions" breadcrumbs={['Submissions']}>
      <div className="space-y-6">
        <div className="pb-4 border-b border-[var(--ws-border)]">
          <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[var(--ws-text)]">
            Submissions &amp; review status
          </h1>
          <p className="text-sm text-[var(--ws-text-secondary)] mt-1">
            Check reviewer comments and resend updated documents when requested.
          </p>
        </div>

        {!approvalRequired && !loading && (
          <div className="rounded-2xl border border-[var(--status-info-border)] bg-[var(--status-info-bg)] p-6 space-y-3">
            <div className="text-sm font-semibold text-[var(--ws-text)]">
              Direct uploads are active
            </div>
            <p className="text-xs text-[var(--ws-text-secondary)] leading-relaxed">
              Your institution currently does not require document pre-approval before storing files. Uploaded files are available immediately in My Documents.
            </p>
            <Link to="/faculty/documents" className="inline-block">
              <Button variant="primary" size="small">Go to My Documents</Button>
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

        {approvalRequired && (
          <DataTable
            columns={columns}
            rows={submissions}
            loading={loading}
            emptyState={
              <EmptyState
                icon={CheckSquare}
                title="No submissions sent yet"
                description="Use the Submit button on any document in My Documents to request review."
              />
            }
          />
        )}
      </div>

      {resubmitDocId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141812]/50 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] shadow-xl p-6 space-y-4">
            <h2 className="font-editorial text-xl font-medium text-[var(--ws-text)]">Resubmit document</h2>
            <p className="text-xs text-[var(--ws-text-secondary)]">
              If you replaced the file in My Documents, add a brief note below before resending for review.
            </p>
            <form onSubmit={handleResubmit} className="space-y-4">
              <Textarea
                id="resubmit-note"
                label="Notes for reviewer"
                value={resubmitNotes}
                onChange={(e) => setResubmitNotes(e.target.value)}
                placeholder="Updated answer rubric and formatting..."
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="secondary" size="small" onClick={() => setResubmitDocId(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="small" disabled={saving}>
                  {saving ? 'Sending...' : 'Resubmit'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default FacultySubmissionsPage;
