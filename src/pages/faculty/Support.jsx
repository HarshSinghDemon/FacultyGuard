/**
 * FACULTY HELP & SUPPORT PAGE
 * Simple plain-language form to report upload issues, request file access, or contact an administrator.
 */

import React, { useEffect, useState } from 'react';
import { LifeBuoy, Send, CheckCircle2, AlertCircle } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell.jsx';
import { Button } from '../../components/common/Button.jsx';
import { Input, Select, Textarea } from '../../components/common/FormFields.jsx';
import { Card, CardContent } from '../../components/common/Card.jsx';
import { EmptyState } from '../../components/common/FeedbackStates.jsx';
import { apiClient } from '../../shared/api/client.js';

export function FacultySupportPage() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('upload_issue');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadTickets = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/support/tickets');
      setTickets(res.data?.tickets || []);
    } catch {
      setTickets([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTickets();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await apiClient.post('/support/tickets', { category, subject, message });
      setSubject('');
      setMessage('');
      setFeedback({
        type: 'success',
        text: 'Your request has been sent to your institutional support team.',
      });
      await loadTickets();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Could not submit request.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell role="faculty" title="Help & Support" breadcrumbs={['Help & Support']}>
      <div className="max-w-4xl space-y-6">
        <div className="pb-4 border-b border-[var(--ws-border)]">
          <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[var(--ws-text)]">
            Help &amp; support
          </h1>
          <p className="text-sm text-[var(--ws-text-secondary)] mt-1">
            Report an upload problem, request access to a file, or reach your department administrator.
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

        <Card>
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  id="sup-cat"
                  label="How can we help?"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="upload_issue">Report an upload issue</option>
                  <option value="access_request">Request access to a file</option>
                  <option value="document_problem">Report a document problem</option>
                  <option value="account_issue">Account or department question</option>
                </Select>
                <Input
                  id="sup-subj"
                  label="Subject"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Short summary of your request"
                />
              </div>

              <Textarea
                id="sup-msg"
                label="Details"
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share the document title or error message you saw..."
              />

              <div className="flex justify-end">
                <Button type="submit" variant="primary" size="small" disabled={submitting}>
                  <Send className="w-3.5 h-3.5 mr-1.5" />
                  {submitting ? 'Sending...' : 'Send Request'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-3">
          <h2 className="font-editorial text-xl font-medium text-[var(--ws-text)]">Your Support Requests</h2>
          {!loading && tickets.length === 0 ? (
            <Card>
              <EmptyState
                icon={LifeBuoy}
                title="No requests sent yet"
                description="Your previous help requests and administrator replies will appear here."
              />
            </Card>
          ) : (
            tickets.map((t) => (
              <Card key={t.id} className="p-5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-semibold text-sm text-[var(--ws-text)]">{t.subject}</div>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] text-[var(--ws-text)]">
                    {t.status}
                  </span>
                </div>
                <p className="text-xs text-[var(--ws-text-secondary)]">{t.message}</p>
                {t.resolution_notes && (
                  <div className="mt-2 p-3 rounded-xl bg-[var(--status-safe-bg)] border border-[var(--status-safe-border)] text-xs text-[var(--status-safe-text)]">
                    <strong>Administrator reply:</strong> {t.resolution_notes}
                  </div>
                )}
              </Card>
            ))
          )}
        </div>
      </div>
    </AppShell>
  );
}

export default FacultySupportPage;
