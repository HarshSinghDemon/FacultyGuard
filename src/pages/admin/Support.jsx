/**
 * ADMIN / HOD SUPPORT & EXCEPTIONS CONSOLE
 * Inspect upload problems, access requests, account issues, and respond with resolution notes.
 */

import React, { useEffect, useState } from 'react';
import { LifeBuoy, CheckCircle2, AlertCircle, X } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell.jsx';
import { Button } from '../../components/common/Button.jsx';
import { Select, Textarea } from '../../components/common/FormFields.jsx';
import { DataTable } from '../../components/common/DataTable.jsx';
import { EmptyState } from '../../components/common/FeedbackStates.jsx';
import { apiClient } from '../../shared/api/client.js';

export function AdminSupportPage() {
  const [tickets, setTickets] = useState([]);
  const [systemStatus, setSystemStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTicket, setActiveTicket] = useState(null);
  const [nextStatus, setNextStatus] = useState('in_review');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [ticketRes, statusRes] = await Promise.all([
        apiClient.get('/support/tickets').catch(() => ({ data: { tickets: [] } })),
        apiClient.get('/system/status').catch(() => ({ data: null })),
      ]);
      setTickets(ticketRes.data?.tickets || []);
      setSystemStatus(statusRes.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openTicketModal = (ticket) => {
    setActiveTicket(ticket);
    setNextStatus(ticket.status || 'in_review');
    setResolutionNotes(ticket.resolution_notes || '');
  };

  const handleSaveTicket = async (e) => {
    e.preventDefault();
    if (!activeTicket) return;
    setSaving(true);
    setFeedback(null);
    try {
      await apiClient.patch(`/support/tickets/${activeTicket.id}`, {
        status: nextStatus,
        resolutionNotes,
      });
      setActiveTicket(null);
      setFeedback({ type: 'success', text: 'Support ticket updated and faculty notified.' });
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Unable to update ticket.' });
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: 'subject',
      label: 'Request / Issue',
      render: (t) => (
        <div>
          <div className="font-medium text-[var(--ws-text)]">{t.subject}</div>
          <div className="text-xs text-[var(--ws-text-secondary)]">
            {t.category.replace('_', ' ')} · {t.department}
          </div>
        </div>
      ),
    },
    {
      key: 'user_name',
      label: 'Reporter',
      render: (t) => (
        <div className="text-xs">
          <div className="font-medium text-[var(--ws-text)]">{t.user_name}</div>
          <div className="text-[var(--ws-text-secondary)]">{t.user_email}</div>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (t) => {
        const tone =
          t.status === 'resolved' || t.status === 'closed'
            ? 'bg-[var(--status-safe-bg)] text-[var(--status-safe-text)]'
            : 'bg-[var(--status-warn-bg)] text-[var(--status-warn-text)]';
        return <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${tone}`}>{t.status}</span>;
      },
    },
    {
      key: 'actions',
      label: 'Action',
      align: 'right',
      render: (t) => (
        <Button variant="secondary" size="small" onClick={() => openTicketModal(t)}>
          Respond
        </Button>
      ),
    },
  ];

  return (
    <AppShell role="admin" title="Support & Exceptions" breadcrumbs={['Support']}>
      <div className="space-y-6">
        <div className="pb-4 border-b border-[var(--ws-border)]">
          <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[var(--ws-text)]">
            Support &amp; system diagnostics
          </h1>
          <p className="text-sm text-[var(--ws-text-secondary)] mt-1">
            Review faculty access requests, upload issue reports, and live backend health status.
          </p>
        </div>

        {systemStatus && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)]">
              <div className="text-[var(--ws-text-muted)]">Authentication Service</div>
              <div className="text-sm font-semibold text-[var(--ws-text)] mt-1">{systemStatus.auth?.provider}</div>
            </div>
            <div className="p-4 rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)]">
              <div className="text-[var(--ws-text-muted)]">Database &amp; Storage</div>
              <div className="text-sm font-semibold text-[var(--ws-text)] mt-1">{systemStatus.database?.type}</div>
            </div>
            <div className="p-4 rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)]">
              <div className="text-[var(--ws-text-muted)]">Outbound Email Delivery</div>
              <div className="text-sm font-semibold text-[var(--ws-text)] mt-1">
                {systemStatus.email?.activeProvider === 'none' ? 'Not configured (SMTP/Resend optional)' : systemStatus.email?.activeProvider}
              </div>
            </div>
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

        <DataTable
          columns={columns}
          rows={tickets}
          loading={loading}
          emptyState={
            <EmptyState
              icon={LifeBuoy}
              title="No open support tickets"
              description="Requests submitted from the Faculty Support page will appear here for review."
            />
          }
        />
      </div>

      {activeTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141812]/50 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-xl font-medium text-[var(--ws-text)]">Respond to Ticket</h2>
              <button type="button" onClick={() => setActiveTicket(null)} className="text-[var(--ws-text-muted)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3.5 rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] text-xs space-y-1">
              <div className="font-semibold text-[var(--ws-text)]">{activeTicket.subject}</div>
              <p className="text-[var(--ws-text-secondary)]">{activeTicket.message}</p>
            </div>
            <form onSubmit={handleSaveTicket} className="space-y-4">
              <Select id="ticket-status" label="Ticket Status" value={nextStatus} onChange={(e) => setNextStatus(e.target.value)}>
                <option value="open">Open</option>
                <option value="in_review">In Review</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </Select>
              <Textarea
                id="ticket-reply"
                label="Resolution notes"
                value={resolutionNotes}
                onChange={(e) => setResolutionNotes(e.target.value)}
                placeholder="Write clear resolution steps for the faculty member..."
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="secondary" size="small" onClick={() => setActiveTicket(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="executive" size="small" disabled={saving}>
                  {saving ? 'Updating...' : 'Save Response'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default AdminSupportPage;
