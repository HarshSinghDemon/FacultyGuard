/**
 * ADMIN / HOD ANNOUNCEMENTS PUBLISHER
 * Send institutional or department-scoped announcements and inspect read counts.
 */

import React, { useEffect, useState } from 'react';
import { Megaphone, Send, CheckCircle2, AlertCircle } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell.jsx';
import { Button } from '../../components/common/Button.jsx';
import { Input, Select, Textarea } from '../../components/common/FormFields.jsx';
import { Card, CardContent } from '../../components/common/Card.jsx';
import { EmptyState } from '../../components/common/FeedbackStates.jsx';
import { useAuthStore } from '../../shared/store/authStore.js';
import { apiClient } from '../../shared/api/client.js';

export function AdminAnnouncementsPage() {
  const { user } = useAuthStore();
  const isFullAdmin = user?.role === 'admin';

  const [announcements, setAnnouncements] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [scope, setScope] = useState(isFullAdmin ? 'institution' : 'department');
  const [department, setDepartment] = useState(user?.department || 'Physics');
  const [priority, setPriority] = useState('normal');
  const [publishing, setPublishing] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [annRes, deptRes] = await Promise.all([
        apiClient.get('/announcements').catch(() => ({ data: { announcements: [] } })),
        apiClient.get('/departments').catch(() => ({ data: { departments: [] } })),
      ]);
      setAnnouncements(annRes.data?.announcements || []);
      setDepartments(deptRes.data?.departments || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handlePublish = async (e) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setPublishing(true);
    setFeedback(null);
    try {
      await apiClient.post('/announcements', { title, body, scope, department, priority });
      setTitle('');
      setBody('');
      setFeedback({ type: 'success', text: 'Announcement published to authorized recipients.' });
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Unable to publish announcement.' });
    } finally {
      setPublishing(false);
    }
  };

  return (
    <AppShell role="admin" title="Announcements" breadcrumbs={['Announcements']}>
      <div className="space-y-6">
        <div className="pb-4 border-b border-[var(--ws-border)]">
          <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[var(--ws-text)]">
            Announcements &amp; notices
          </h1>
          <p className="text-sm text-[var(--ws-text-secondary)] mt-1">
            Broadcast policy guidance, security reminders, or departmental deadlines.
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
            <form onSubmit={handlePublish} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Input
                  id="ann-title"
                  label="Headline"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="End-of-term exam paper handling reminder"
                />
                {isFullAdmin ? (
                  <Select id="ann-scope" label="Audience Scope" value={scope} onChange={(e) => setScope(e.target.value)}>
                    <option value="institution">Entire Institution</option>
                    <option value="department">Specific Department</option>
                  </Select>
                ) : (
                  <Input id="ann-scope-locked" label="Audience Scope" value={`Department: ${user?.department}`} readOnly />
                )}

                {scope === 'department' && isFullAdmin ? (
                  <Select id="ann-dept" label="Department" value={department} onChange={(e) => setDepartment(e.target.value)}>
                    {departments.map((d) => (
                      <option key={d.id} value={d.name}>{d.name}</option>
                    ))}
                  </Select>
                ) : (
                  <Select id="ann-priority" label="Priority" value={priority} onChange={(e) => setPriority(e.target.value)}>
                    <option value="normal">Standard Notice</option>
                    <option value="important">Important Policy Notice</option>
                  </Select>
                )}
              </div>

              <Textarea
                id="ann-body"
                label="Message"
                required
                rows={3}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write a clear notice for faculty members (avoid embedding private file URLs)..."
              />

              <div className="flex justify-end">
                <Button type="submit" variant="executive" size="small" disabled={publishing}>
                  <Send className="w-3.5 h-3.5 mr-1.5" />
                  {publishing ? 'Publishing...' : 'Publish Announcement'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-3">
          <h2 className="font-editorial text-xl font-medium text-[var(--ws-text)]">Published History</h2>
          {!loading && announcements.length === 0 ? (
            <Card>
              <EmptyState
                icon={Megaphone}
                title="No announcements published yet"
                description="Create a notice above to inform departments or the entire institution."
              />
            </Card>
          ) : (
            announcements.map((a) => (
              <Card key={a.id} className="p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-[var(--ws-text)]">{a.title}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[var(--ws-surface-subtle)] text-[var(--ws-text-secondary)]">
                      {a.scope === 'institution' ? 'Institution-wide' : a.department}
                    </span>
                    {a.priority === 'important' && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[var(--status-alert-bg)] text-[var(--status-alert-text)]">
                        Important
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-[var(--ws-text-muted)]">
                    Read by {a.readCount || 0} · {new Date(a.created_at).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-xs text-[var(--ws-text-secondary)] leading-relaxed">{a.body}</p>
              </Card>
            ))
          )}
        </div>
      </div>
    </AppShell>
  );
}

export default AdminAnnouncementsPage;
