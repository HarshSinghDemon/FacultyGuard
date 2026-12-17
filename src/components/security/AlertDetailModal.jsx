/**
 * SECURITY CENTRE — 6-SECTION PLAIN-LANGUAGE ALERT DETAIL VIEW (PHASE 7)
 * Sections:
 *   1. What happened?
 *   2. Who was involved?
 *   3. When did it happen?
 *   4. IP address? (with Copy action & optional approximate geo note)
 *   5. Why should I check this?
 *   6. What can I do? (Review, View user history, View affected files, Mark as Normal, Escalate to Admin, Revoke session)
 * Statuses: Needs Review | Under Review | Resolved | Marked as Normal
 */

import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X,
  User,
  CheckCircle2,
  AlertTriangle,
  LogOut,
  ArrowUpRight,
  FileWarning,
  ChevronDown,
  ChevronUp,
  History,
  FileText,
  Copy,
  Check,
  ShieldCheck,
  Clock,
} from 'lucide-react';
import { apiClient } from '../../shared/api/client.js';
import { Button } from '../common/Button.jsx';
import { Avatar, Skeleton } from '../common/FeedbackStates.jsx';
import { IpAddressBadge } from '../common/IpAddressBadge.jsx';

function statusBadgeStyle(tone = 'warn') {
  if (tone === 'alert') {
    return 'bg-[var(--status-alert-bg)] text-[var(--status-alert-text)] border-[var(--status-alert-border)]';
  }
  if (tone === 'warn') {
    return 'bg-[var(--status-warn-bg)] text-[var(--status-warn-text)] border-[var(--status-warn-border)]';
  }
  return 'bg-[var(--status-safe-bg)] text-[var(--status-safe-text)] border-[var(--status-safe-border)]';
}

export function AlertDetailModal({
  alertId,
  onClose,
  onActionComplete = () => {},
}) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [detail, setDetail] = useState(null);
  const [copiedUuid, setCopiedUuid] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const [pendingAction, setPendingAction] = useState(null);
  const [actionReason, setActionReason] = useState('');
  const [confirmChecked, setConfirmChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadDetail = async (signal) => {
    if (!alertId) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get(`/security/alerts/${alertId}`, { signal });
      setDetail(res.data?.detail || null);
    } catch (err) {
      if (err.name === 'CanceledError' || err.code === 'ERR_CANCELED') return;
      setError(err.response?.data?.message || 'Could not load event details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!alertId) return undefined;
    const controller = new AbortController();
    loadDetail(controller.signal);
    setPendingAction(null);
    setActionReason('');
    setConfirmChecked(false);
    setFeedback(null);
    setShowAdvanced(false);
    setShowHistory(false);
    return () => controller.abort();
  }, [alertId]);

  if (!alertId) return null;

  const copyUuid = async (uuid) => {
    try {
      await navigator.clipboard.writeText(uuid);
      setCopiedUuid(true);
      setTimeout(() => setCopiedUuid(false), 1800);
    } catch {}
  };

  const executeResponseAction = async (e) => {
    e.preventDefault();
    if (!pendingAction || !detail) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      if (pendingAction.kind === 'status') {
        await apiClient.post(`/security/alerts/${alertId}/status`, {
          status: pendingAction.value,
          reason: actionReason,
        });
        setFeedback({
          type: 'success',
          text:
            pendingAction.value === 'false_positive'
              ? 'Marked as Normal. Original security log preserved.'
              : pendingAction.value === 'investigating'
                ? 'Status set to Under Review.'
                : 'Marked as Resolved.',
        });
      } else {
        const res = await apiClient.post('/security/response-action', {
          action: pendingAction.value,
          targetUserId: detail.userInfo?.id,
          documentId: detail.alertSummary?.documentId || null,
          alertId,
          investigationId: detail.investigation?.id || null,
          reason: actionReason,
          confirmed: true,
        });
        setFeedback({ type: 'success', text: res.data?.message || 'Action completed.' });
      }

      setPendingAction(null);
      setActionReason('');
      setConfirmChecked(false);
      await loadDetail();
      onActionComplete();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Could not complete action.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const s = detail?.simpleSummary || {};
  const u = detail?.userInfo || {};
  const adv = detail?.advancedDetails || null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end bg-[#141812]/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Security Event Details"
    >
      <div className="w-full max-w-2xl h-full bg-[var(--ws-surface)] border-l border-[var(--ws-border)] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[var(--ws-border)] flex items-center justify-between gap-4 bg-[var(--ws-surface-alt)]">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ws-text-muted)]">
                Security Event Details
              </span>
              {s.plainStatus && (
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${statusBadgeStyle(
                    s.plainTone
                  )}`}
                >
                  {s.plainStatus}
                </span>
              )}
            </div>
            <h2 className="font-editorial text-lg font-medium text-[var(--ws-text)] truncate mt-0.5">
              {s.title || 'Loading event...'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="p-2 rounded-lg text-[var(--ws-text-muted)] hover:text-[var(--ws-text)] hover:bg-[var(--ws-surface-subtle)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {loading ? (
            <div className="space-y-4">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-28 w-full" />
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl border border-[var(--status-alert-border)] bg-[var(--status-alert-bg)] text-xs text-[var(--status-alert-text)]">
              {error}
            </div>
          ) : (
            detail && (
              <>
                {feedback && (
                  <div
                    className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                      feedback.type === 'error'
                        ? 'bg-[var(--status-alert-bg)] border-[var(--status-alert-border)] text-[var(--status-alert-text)]'
                        : 'bg-[var(--status-safe-bg)] border-[var(--status-safe-border)] text-[var(--status-safe-text)]'
                    }`}
                  >
                    {feedback.type === 'error' ? (
                      <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                    )}
                    <span>{feedback.text}</span>
                  </div>
                )}

                {/* 1. What happened? */}
                <section className="rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] p-4 space-y-1.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--ws-text-muted)]">
                    What happened?
                  </h3>
                  <p className="text-sm text-[var(--ws-text)] leading-relaxed">{s.whatHappened}</p>
                  {s.affectedFile && (
                    <div className="text-xs text-[var(--ws-text-secondary)] pt-1">
                      File: <strong className="text-[var(--ws-text)]">{s.affectedFile}</strong> ({s.accessOutcome || 'Recorded'})
                    </div>
                  )}
                </section>

                {/* 2. Who was involved? */}
                <section className="rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface-alt)] p-4 space-y-2.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--ws-text-muted)] flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5" />
                    <span>Who was involved?</span>
                  </h3>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={u.name} size="md" />
                      <div>
                        <div className="text-sm font-semibold text-[var(--ws-text)]">{u.name}</div>
                        <div className="text-xs text-[var(--ws-text-secondary)]">
                          Department: {u.department} {u.email && u.email !== '—' ? `· ${u.email}` : ''}
                        </div>
                      </div>
                    </div>
                    {u.id && (
                      <button
                        type="button"
                        onClick={() => copyUuid(u.id)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--ws-surface)] border border-[var(--ws-border)] text-[11px] font-mono text-[var(--ws-text)] hover:bg-[var(--ws-surface-subtle)] cursor-pointer"
                      >
                        <span>UUID: {u.id}</span>
                        {copiedUuid ? (
                          <Check className="w-3 h-3 text-[var(--status-safe-text)]" />
                        ) : (
                          <Copy className="w-3 h-3 text-[var(--ws-text-muted)]" />
                        )}
                      </button>
                    )}
                  </div>
                </section>

                {/* 3. When did it happen? & 4. IP address? */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <section className="rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] p-4 space-y-1.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--ws-text-muted)] flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      <span>When did it happen?</span>
                    </h3>
                    <div className="text-xs font-medium text-[var(--ws-text)]">
                      {s.occurredAt ? new Date(s.occurredAt).toLocaleString() : '—'}
                    </div>
                    {s.deviceInfo && (
                      <div className="text-[11px] text-[var(--ws-text-muted)] truncate" title={s.deviceInfo}>
                        Device: {s.deviceInfo}
                      </div>
                    )}
                  </section>

                  <section className="rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] p-4 space-y-1.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--ws-text-muted)]">
                      IP address?
                    </h3>
                    <IpAddressBadge ip={s.ipAddress} geoLocation={s.geoLocation} />
                    <p className="text-[10px] text-[var(--ws-text-muted)] leading-snug pt-0.5">
                      {s.ipPrivacyNote}
                    </p>
                  </section>
                </div>

                {/* 5. Why should I check this? */}
                <section className="rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] p-4 space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--ws-text-muted)]">
                    Why should I check this?
                  </h3>
                  <p className="text-xs text-[var(--ws-text)] leading-relaxed">{s.whyFlaggedPlain}</p>
                  <div className="p-2.5 rounded-lg bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] text-xs text-[var(--ws-text-secondary)]">
                    {s.recommendedNextStep}
                  </div>
                </section>

                {/* 6. What can I do? */}
                <section className="rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] p-4 space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--ws-text-muted)]">
                    What can I do?
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="executive"
                      size="small"
                      onClick={() =>
                        setPendingAction({
                          kind: 'status',
                          value: 'investigating',
                          label: 'Mark as Under Review',
                          requireReason: false,
                        })
                      }
                    >
                      <span>Review</span>
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="small"
                      onClick={() => setShowHistory(!showHistory)}
                    >
                      <History className="w-3.5 h-3.5" />
                      <span>{showHistory ? 'Hide user history' : 'View user history'}</span>
                    </Button>
                    {s.affectedFile && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="small"
                        onClick={() => {
                          onClose();
                          navigate('/admin/documents');
                        }}
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>View affected files</span>
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="secondary"
                      size="small"
                      onClick={() =>
                        setPendingAction({
                          kind: 'status',
                          value: 'false_positive',
                          label: 'Mark as Normal',
                        })
                      }
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Mark as Normal</span>
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="small"
                      onClick={() =>
                        setPendingAction({
                          kind: 'status',
                          value: 'resolved',
                          label: 'Mark as Resolved',
                        })
                      }
                    >
                      <span>Resolve</span>
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="small"
                      onClick={() =>
                        setPendingAction({
                          kind: 'response',
                          value: 'escalate_investigation',
                          label: 'Escalate to Admin',
                          highImpact: true,
                        })
                      }
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      <span>Escalate to Admin</span>
                    </Button>
                    {u.id && (
                      <Button
                        type="button"
                        variant="danger"
                        size="small"
                        onClick={() =>
                          setPendingAction({
                            kind: 'response',
                            value: 'revoke_sessions',
                            label: 'Revoke session',
                            highImpact: true,
                          })
                        }
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Revoke session</span>
                      </Button>
                    )}
                    {detail.alertSummary?.documentId && (
                      <Button
                        type="button"
                        variant="danger"
                        size="small"
                        onClick={() =>
                          setPendingAction({
                            kind: 'response',
                            value: 'restrict_file',
                            label: 'Restrict affected file',
                            highImpact: true,
                          })
                        }
                      >
                        <FileWarning className="w-3.5 h-3.5" />
                        <span>Restrict file</span>
                      </Button>
                    )}
                  </div>

                  {showHistory && (
                    <div className="pt-2 border-t border-[var(--ws-border)] space-y-2">
                      <div className="text-xs font-medium text-[var(--ws-text)]">
                        Recent User Activity (±48 hours)
                      </div>
                      {(detail.evidenceTimeline || []).length === 0 ? (
                        <p className="text-xs text-[var(--ws-text-muted)]">No surrounding activity recorded.</p>
                      ) : (
                        <div className="max-h-44 overflow-y-auto divide-y divide-[var(--ws-border)] text-xs">
                          {detail.evidenceTimeline.map((item) => (
                            <div key={item.id} className="py-2 flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <div className="truncate text-[var(--ws-text)] font-medium">
                                  {item.eventType.replace(/_/g, ' ')}
                                  {item.documentTitle ? ` · ${item.documentTitle}` : ''}
                                </div>
                                <div className="text-[10px] font-mono text-[var(--ws-text-muted)]">
                                  {item.networkLabel || 'IP unavailable in local development.'}
                                </div>
                              </div>
                              <span className="text-[11px] text-[var(--ws-text-muted)] flex-shrink-0">
                                {new Date(item.timestamp).toLocaleString()}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </section>

                {/* Confirmation Box */}
                {pendingAction && (
                  <form
                    onSubmit={executeResponseAction}
                    className="rounded-xl border-2 border-[#C96A4B] bg-[var(--ws-surface-alt)] p-4 space-y-3"
                  >
                    <div className="text-xs font-semibold text-[var(--ws-text)]">
                      Confirm: {pendingAction.label}
                    </div>
                    <textarea
                      required={pendingAction.requireReason !== false}
                      rows={2}
                      value={actionReason}
                      onChange={(e) => setActionReason(e.target.value)}
                      placeholder="Write a brief note explaining this decision (saved permanently)..."
                      className="w-full rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface)] p-2.5 text-xs text-[var(--ws-text)] focus:outline-none focus:ring-2 focus:ring-[var(--ws-accent)]"
                    />
                    {pendingAction.highImpact && (
                      <label className="flex items-center gap-2 text-xs text-[var(--ws-text)] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={confirmChecked}
                          onChange={(e) => setConfirmChecked(e.target.checked)}
                          required
                        />
                        <span>I confirm I have reviewed the activity details above and this action is justified.</span>
                      </label>
                    )}
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="small"
                        onClick={() => {
                          setPendingAction(null);
                          setActionReason('');
                          setConfirmChecked(false);
                        }}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        variant={pendingAction.highImpact ? 'danger' : 'executive'}
                        size="small"
                        disabled={submitting || (pendingAction.highImpact && !confirmChecked)}
                      >
                        {submitting ? 'Saving...' : 'Confirm'}
                      </Button>
                    </div>
                  </form>
                )}

                {/* Optional Admin-Only Technical Diagnostics */}
                {detail.viewerIsFullAdmin && adv && (
                  <section className="rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface-alt)] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setShowAdvanced(!showAdvanced)}
                      className="w-full px-4 py-3 flex items-center justify-between text-xs font-medium text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] cursor-pointer"
                    >
                      <span>Technical Details (Admins Only)</span>
                      {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>

                    {showAdvanced && (
                      <div className="p-4 pt-0 space-y-3 border-t border-[var(--ws-border)] text-xs">
                        <div className="pt-3 text-[11px] font-mono text-[var(--ws-text-secondary)]">
                          Pipeline: {adv.mlAnalysis.canonicalPipeline} ({adv.mlAnalysis.modelVersion}) · Mode:{' '}
                          {adv.mlAnalysis.deploymentMode} · Shadow Score: {adv.mlAnalysis.anomalyScore ?? '—'} · AE
                          Novelty: {adv.mlAnalysis.aeNoveltyScore ?? '—'}
                        </div>
                        {adv.mlAnalysis.topDrivers?.length > 0 && (
                          <div className="space-y-1">
                            <div className="font-semibold text-[var(--ws-text)]">Automated Signals</div>
                            {adv.mlAnalysis.topDrivers.map((d) => (
                              <div key={d.feature} className="flex justify-between font-mono text-[11px] text-[var(--ws-text-secondary)]">
                                <span>{d.label}</span>
                                <span>{d.contribution}</span>
                              </div>
                            ))}
                          </div>
                        )}
                        <p className="text-[11px] text-[var(--ws-text-muted)]">{adv.mlAnalysis.scoreDisclaimer}</p>
                      </div>
                    )}
                  </section>
                )}
              </>
            )
          )}
        </div>
      </div>
    </div>
  );
}
