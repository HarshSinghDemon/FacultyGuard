/**
 * SECURITY CENTRE — REVIEW ACTIVITY
 * Simple activity-review workflow for Admins and HODs:
 *   New | Under Review | Resolved | Marked as Normal | Escalated to Admin
 * Displays reviewer identity, review timestamp, recorded reason, and preserves
 * an immutable append-only history without deleting original security events.
 */

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  FolderSearch,
  Plus,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  MessageSquarePlus,
  ArrowUpRight,
  Lock,
} from 'lucide-react';
import { AppShell } from '../../../components/layout/AppShell.jsx';
import { Select } from '../../../components/common/FormFields.jsx';
import { Button } from '../../../components/common/Button.jsx';
import { EmptyState, ErrorState, Skeleton } from '../../../components/common/FeedbackStates.jsx';
import { apiClient } from '../../../shared/api/client.js';
import { useAuthStore } from '../../../shared/store/authStore.js';

const REVIEW_STATUSES = [
  { value: 'new', label: 'New' },
  { value: 'in_progress', label: 'Under Review' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'false_positive', label: 'Marked as Normal' },
  { value: 'escalated', label: 'Escalated to Admin' },
];

export function InvestigationsPage() {
  const { user } = useAuthStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const isHod = user?.role === 'head_of_dept';

  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [selectedCaseId, setSelectedCaseId] = useState(searchParams.get('case') || null);
  const [caseDetail, setCaseDetail] = useState(null);
  const [caseActions, setCaseActions] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);

  const [newCaseOpen, setNewCaseOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSummary, setNewSummary] = useState('');

  const [noteText, setNoteText] = useState('');
  const [statusChoice, setStatusChoice] = useState('');
  const [resolutionReason, setResolutionReason] = useState('');
  const [escalateReason, setEscalateReason] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadCases = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get('/security/investigations', {
        params: { status: statusFilter },
      });
      const list = res.data?.investigations || [];
      setCases(list);
      if (!selectedCaseId && list.length > 0) {
        setSelectedCaseId(list[0].id);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load review items.');
    } finally {
      setLoading(false);
    }
  };

  const loadCaseDetail = async (id) => {
    if (!id) return;
    setDetailLoading(true);
    try {
      const res = await apiClient.get(`/security/investigations/${id}`);
      setCaseDetail(res.data?.investigation || null);
      setCaseActions(res.data?.actions || []);
      setStatusChoice(res.data?.investigation?.status || 'new');
    } catch {
      setCaseDetail(null);
      setCaseActions([]);
    } finally {
      setDetailLoading(false);
    }
  };

  useEffect(() => {
    loadCases();
  }, [statusFilter]);

  useEffect(() => {
    if (selectedCaseId) {
      loadCaseDetail(selectedCaseId);
    }
  }, [selectedCaseId]);

  const handleCreateCase = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await apiClient.post('/security/investigations', {
        title: newTitle.trim(),
        summary: newSummary.trim(),
        severity: 'medium',
        department: user?.department || 'General',
        note: 'Added to Review Activity.',
      });
      setNewCaseOpen(false);
      setNewTitle('');
      setNewSummary('');
      await loadCases();
      if (res.data?.investigation?.id) {
        setSelectedCaseId(res.data.investigation.id);
        setSearchParams({ case: res.data.investigation.id }, { replace: true });
      }
      setFeedback({ type: 'success', text: 'Review item created.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Could not create review item.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim() || !selectedCaseId) return;
    setSubmitting(true);
    try {
      await apiClient.post(`/security/investigations/${selectedCaseId}/notes`, {
        note: noteText.trim(),
      });
      setNoteText('');
      await loadCaseDetail(selectedCaseId);
      setFeedback({ type: 'success', text: 'Review note saved to history.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Could not save note.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    if (!selectedCaseId || !statusChoice) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await apiClient.patch(`/security/investigations/${selectedCaseId}`, {
        status: statusChoice,
        resolutionReason: resolutionReason.trim() || undefined,
      });
      setResolutionReason('');
      await Promise.all([loadCases(), loadCaseDetail(selectedCaseId)]);
      setFeedback({ type: 'success', text: 'Review status updated. Original event history preserved.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Could not update status.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleEscalate = async () => {
    if (!selectedCaseId || escalateReason.trim().length < 4) {
      setFeedback({ type: 'error', text: 'Enter a short reason before escalating to Admin.' });
      return;
    }
    setSubmitting(true);
    try {
      await apiClient.post(`/security/investigations/${selectedCaseId}/escalate`, {
        reason: escalateReason.trim(),
      });
      setEscalateReason('');
      await Promise.all([loadCases(), loadCaseDetail(selectedCaseId)]);
      setFeedback({ type: 'success', text: 'Escalated to institution Admin.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Could not escalate item.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      role="admin"
      title="Review Activity"
      subtitle={
        isHod
          ? `Track review progress and recorded decisions within ${user?.department || 'your department'}`
          : 'Review unusual events, record clear reasons, and keep a permanent audit history'
      }
      actions={
        <div className="flex items-center gap-2">
          <Button type="button" variant="secondary" size="small" onClick={loadCases} disabled={loading}>
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </Button>
          <Button type="button" variant="executive" size="small" onClick={() => setNewCaseOpen(true)}>
            <Plus className="w-3.5 h-3.5" />
            <span>New Review Item</span>
          </Button>
        </div>
      }
    >
      <div className="space-y-5 max-w-6xl">
        {feedback && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
              feedback.type === 'error'
                ? 'bg-[var(--status-alert-bg)] border-[var(--status-alert-border)] text-[var(--status-alert-text)]'
                : 'bg-[var(--status-safe-bg)] border-[var(--status-safe-border)] text-[var(--status-safe-text)]'
            }`}
          >
            {feedback.type === 'error' ? <AlertTriangle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
            <span>{feedback.text}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Review Queue */}
          <div className="rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] overflow-hidden flex flex-col">
            <div className="p-4 border-b border-[var(--ws-border)]">
              <Select
                id="rev-status-filter"
                label="Review Status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="All">All Review Items</option>
                {REVIEW_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </Select>
            </div>
            {error ? (
              <div className="p-4">
                <ErrorState message={error} onRetry={loadCases} />
              </div>
            ) : loading ? (
              <div className="p-4 space-y-2">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : cases.length === 0 ? (
              <EmptyState
                icon={FolderSearch}
                title="No activity waiting for review"
                description="Assign an event for review from Overview, Unusual Sign-ins, or Unusual File Activity."
              />
            ) : (
              <div className="divide-y divide-[var(--ws-border)] max-h-[560px] overflow-y-auto">
                {cases.map((c) => {
                  const selected = c.id === selectedCaseId;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedCaseId(c.id)}
                      className={`w-full text-left p-4 transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[var(--ws-surface-alt)] border-l-4 border-l-[#C96A4B]'
                          : 'hover:bg-[var(--ws-surface-alt)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-[var(--ws-text-muted)]">{c.department}</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] border border-[var(--ws-border)] text-[var(--ws-text-secondary)]">
                          {c.plainStatus || c.status}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-[var(--ws-text)] mt-1">{c.title}</div>
                      <div className="text-[11px] text-[var(--ws-text-muted)] mt-0.5">
                        Reviewer: {c.assignedTo || c.openedBy || 'Unassigned'}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Review Workspace */}
          <div className="lg:col-span-2 rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] p-6 space-y-5">
            {detailLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : !caseDetail ? (
              <EmptyState
                icon={FolderSearch}
                title="Select an item to review"
                description="Choose a row from the list on the left to record notes or update its review status."
              />
            ) : (
              <>
                <div className="border-b border-[var(--ws-border)] pb-4 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-[var(--ws-text-muted)]">
                      {caseDetail.department} · Status: <strong>{caseDetail.plainStatus || caseDetail.status}</strong>
                    </div>
                    <h2 className="font-editorial text-xl font-medium text-[var(--ws-text)] mt-1">
                      {caseDetail.title}
                    </h2>
                    {caseDetail.targetUserName && (
                      <div className="text-xs text-[var(--ws-text-secondary)] mt-1">
                        Person involved: <strong>{caseDetail.targetUserName}</strong>{' '}
                        {caseDetail.targetUserEmail ? `(${caseDetail.targetUserEmail})` : ''}
                      </div>
                    )}
                    {caseDetail.resolutionReason && (
                      <div className="mt-2 p-2.5 rounded-lg bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] text-xs text-[var(--ws-text)]">
                        <strong>Recorded conclusion:</strong> {caseDetail.resolutionReason}
                      </div>
                    )}
                  </div>
                  <div className="text-xs text-right text-[var(--ws-text-muted)]">
                    <div>Opened by {caseDetail.openedBy}</div>
                    <div>{new Date(caseDetail.createdAt).toLocaleString()}</div>
                  </div>
                </div>

                {/* Status Update Form */}
                <form
                  onSubmit={handleStatusUpdate}
                  className="rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] p-4 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Select
                      id="case-status"
                      label="Review Status"
                      value={statusChoice}
                      onChange={(e) => setStatusChoice(e.target.value)}
                    >
                      {REVIEW_STATUSES.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </Select>
                    <div className="flex flex-col justify-end">
                      <Button type="submit" variant="executive" size="small" disabled={submitting}>
                        Update Review Status
                      </Button>
                    </div>
                  </div>
                  {(statusChoice === 'resolved' || statusChoice === 'false_positive') && (
                    <input
                      type="text"
                      required
                      value={resolutionReason}
                      onChange={(e) => setResolutionReason(e.target.value)}
                      placeholder="Required: brief reason why this is Resolved or Marked as Normal..."
                      className="w-full rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface)] px-3 py-2 text-xs text-[var(--ws-text)]"
                    />
                  )}
                </form>

                {/* Escalate */}
                {!caseDetail.escalated && (
                  <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                    <input
                      type="text"
                      value={escalateReason}
                      onChange={(e) => setEscalateReason(e.target.value)}
                      placeholder="Need central Admin review? Enter a brief note..."
                      className="flex-1 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface-alt)] px-3 py-2 text-xs text-[var(--ws-text)]"
                    />
                    <Button type="button" variant="danger" size="small" onClick={handleEscalate} disabled={submitting}>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      <span>Escalate to Admin</span>
                    </Button>
                  </div>
                )}

                {/* Append-Only Review History */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-semibold uppercase tracking-wider text-[var(--ws-text-muted)] flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5" />
                      <span>Review History (Permanent &amp; Append-Only)</span>
                    </div>
                    <span className="text-[11px] text-[var(--ws-text-muted)]">{caseActions.length} entries</span>
                  </div>

                  <form onSubmit={handleAddNote} className="flex gap-2">
                    <input
                      type="text"
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      placeholder="Add a review note (who checked, what the user confirmed)..."
                      className="flex-1 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface-alt)] px-3 py-2 text-xs text-[var(--ws-text)]"
                    />
                    <Button type="submit" variant="secondary" size="small" disabled={submitting || !noteText.trim()}>
                      <MessageSquarePlus className="w-3.5 h-3.5" />
                      <span>Save Note</span>
                    </Button>
                  </form>

                  <div className="max-h-64 overflow-y-auto divide-y divide-[var(--ws-border)] border border-[var(--ws-border)] rounded-xl">
                    {caseActions.length === 0 ? (
                      <div className="p-4 text-xs text-[var(--ws-text-muted)]">No review notes recorded yet.</div>
                    ) : (
                      caseActions.map((act) => (
                        <div key={act.id} className="p-3 text-xs flex items-start justify-between gap-3">
                          <div>
                            <div className="font-medium text-[var(--ws-text)]">
                              <span>{act.actorName || act.actorEmail}</span>
                              <span className="ml-2 text-[11px] text-[var(--ws-text-muted)]">
                                · {act.actionType.replace(/[:_]/g, ' ')}
                              </span>
                            </div>
                            <p className="text-[var(--ws-text-secondary)] mt-1">{act.notes}</p>
                          </div>
                          <div className="text-[11px] text-[var(--ws-text-muted)] whitespace-nowrap">
                            {new Date(act.createdAt).toLocaleString()}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Create Review Item Modal */}
      {newCaseOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141812]/55 backdrop-blur-xs">
          <form
            onSubmit={handleCreateCase}
            className="w-full max-w-md rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] shadow-xl p-6 space-y-4"
          >
            <h2 className="font-editorial text-lg font-medium text-[var(--ws-text)]">Start New Review Item</h2>
            <div>
              <label className="block text-xs font-medium text-[var(--ws-text)] mb-1">Summary Title</label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Check evening download burst on exam bank"
                className="w-full rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface-alt)] px-3 py-2 text-xs text-[var(--ws-text)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ws-text)] mb-1">Notes</label>
              <textarea
                rows={3}
                value={newSummary}
                onChange={(e) => setNewSummary(e.target.value)}
                placeholder="Write what needs checking..."
                className="w-full rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface-alt)] px-3 py-2 text-xs text-[var(--ws-text)]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" size="small" onClick={() => setNewCaseOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="executive" size="small" disabled={submitting}>
                {submitting ? 'Saving...' : 'Create'}
              </Button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
