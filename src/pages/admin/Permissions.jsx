/**
 * ADMIN / HOD CENTRALIZED FILE PERMISSIONS MATRIX
 * View document access grants, grant View/Download/Edit permissions to users or departments with expiry,
 * and revoke access with confirmation & audit logging.
 */

import React, { useEffect, useState } from 'react';
import { KeyRound, Plus, Trash2, CheckCircle2, AlertCircle } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell.jsx';
import { Button } from '../../components/common/Button.jsx';
import { Input, Select, SearchField } from '../../components/common/FormFields.jsx';
import { DataTable } from '../../components/common/DataTable.jsx';
import { ConfirmDialog } from '../../components/common/ConfirmDialog.jsx';
import { EmptyState } from '../../components/common/FeedbackStates.jsx';
import { useAuthStore } from '../../shared/store/authStore.js';
import { apiClient } from '../../shared/api/client.js';

export function AdminPermissionsPage() {
  const { user: currentUser } = useAuthStore();
  const isFullAdmin = currentUser?.role === 'admin';

  const [documents, setDocuments] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [directoryUsers, setDirectoryUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [selectedDocId, setSelectedDocId] = useState('');
  const [loading, setLoading] = useState(true);

  const [granteeType, setGranteeType] = useState('email');
  const [granteeValue, setGranteeValue] = useState('');
  const [canDownload, setCanDownload] = useState(true);
  const [canEdit, setCanEdit] = useState(false);
  const [expiresAt, setExpiresAt] = useState('');
  const [granting, setGranting] = useState(false);

  const [revokeTarget, setRevokeTarget] = useState(null);
  const [revoking, setRevoking] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadPermissions = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/permissions');
      const docs = res.data?.documents || [];
      setDocuments(docs);
      setPermissions(res.data?.permissions || []);
      setDirectoryUsers(res.data?.users || []);
      if (!selectedDocId && docs.length > 0) {
        setSelectedDocId(docs[0].id);
      }
    } catch {
      setFeedback({ type: 'error', text: 'Unable to load document permissions.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPermissions();
  }, []);

  const docMap = new Map(documents.map((d) => [d.id, d]));

  const filteredUsersList = directoryUsers.filter((u) => {
    if (deptFilter !== 'ALL' && (u.department || '').toLowerCase() !== deptFilter.toLowerCase()) {
      return false;
    }
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return `${u.name} ${u.email} ${u.department}`.toLowerCase().includes(q);
  });

  const departmentChoices = Array.from(
    new Set([...directoryUsers.map((u) => u.department), ...documents.map((d) => d.department)].filter(Boolean))
  ).sort();

  const visiblePerms = permissions.filter((p) => {
    if (selectedDocId && p.document_id !== selectedDocId) return false;
    const doc = docMap.get(p.document_id);
    if (deptFilter !== 'ALL' && doc && (doc.department || '').toLowerCase() !== deptFilter.toLowerCase()) {
      return false;
    }
    return true;
  });

  const handleGrant = async (e) => {
    e.preventDefault();
    if (!selectedDocId || !granteeValue.trim()) return;
    setGranting(true);
    setFeedback(null);
    try {
      await apiClient.post(`/documents/${selectedDocId}/permissions`, {
        granteeEmail: granteeType === 'email' ? granteeValue.trim() : null,
        granteeDepartment: granteeType === 'department' ? granteeValue.trim() : null,
        canView: true,
        canDownload,
        canEdit,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
      });
      setGranteeValue('');
      setExpiresAt('');
      setFeedback({ type: 'success', text: 'Access grant saved and recorded in the audit log.' });
      await loadPermissions();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Could not grant permission.' });
    } finally {
      setGranting(false);
    }
  };

  const handleRevokeConfirm = async () => {
    if (!revokeTarget) return;
    setRevoking(true);
    setFeedback(null);
    try {
      await apiClient.delete(`/documents/${revokeTarget.document_id}/permissions/${revokeTarget.id}`);
      setRevokeTarget(null);
      setFeedback({ type: 'success', text: 'Permission revoked and recorded.' });
      await loadPermissions();
    } catch (err) {
      setRevokeTarget(null);
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to revoke permission.' });
    } finally {
      setRevoking(false);
    }
  };

  const columns = [
    {
      key: 'document_id',
      label: 'Document',
      render: (p) => {
        const doc = docMap.get(p.document_id);
        return (
          <div>
            <div className="font-medium text-[var(--ws-text)]">{doc?.title || p.document_id}</div>
            <div className="text-xs text-[var(--ws-text-secondary)]">{doc?.department || 'Department'}</div>
          </div>
        );
      },
    },
    {
      key: 'grantee',
      label: 'Authorized User / Dept',
      render: (p) => (
        <span className="text-xs font-medium text-[var(--ws-text)]">
          {p.grantee_email || (p.grantee_department ? `Dept: ${p.grantee_department}` : 'Specified')}
        </span>
      ),
    },
    {
      key: 'level',
      label: 'Permissions',
      render: (p) => (
        <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--status-safe-bg)] text-[var(--status-safe-text)]">
          {p.permission_level || (p.can_edit ? 'manage' : p.can_download ? 'download' : 'view')}
        </span>
      ),
    },
    {
      key: 'granted_by_email',
      label: 'Granted By',
      render: (p) => (
        <div className="text-xs text-[var(--ws-text-secondary)]">
          <div>{p.granted_by_email}</div>
          {p.expires_at && (
            <div className="text-[10px]">Expires {new Date(p.expires_at).toLocaleDateString()}</div>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      label: 'Revoke',
      align: 'right',
      render: (p) => (
        <button
          type="button"
          onClick={() => setRevokeTarget(p)}
          aria-label="Revoke permission"
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--ws-border)] text-xs text-[var(--status-alert-text)] hover:bg-[var(--status-alert-bg)] cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Revoke
        </button>
      ),
    },
  ];

  return (
    <AppShell role="admin" title="File Permissions" breadcrumbs={['File Permissions']}>
      <div className="space-y-6">
        <div className="pb-4 border-b border-[var(--ws-border)]">
          <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[var(--ws-text)]">
            File permissions
          </h1>
          <p className="text-sm text-[var(--ws-text-secondary)] mt-1">
            Inspect active document access lists, grant scoped permissions with optional expiry, or revoke grants immediately.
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

        <form
          onSubmit={handleGrant}
          className="rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)] p-6 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[var(--ws-text)]">Grant Document Access</h2>
            {isFullAdmin && departmentChoices.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-[var(--ws-text-secondary)]">Filter department:</span>
                <select
                  aria-label="Filter permissions by department"
                  value={deptFilter}
                  onChange={(e) => setDeptFilter(e.target.value)}
                  className="px-2.5 py-1 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface-alt)] text-xs text-[var(--ws-text)]"
                >
                  <option value="ALL">All Departments</option>
                  {departmentChoices.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <Select
              id="perm-doc"
              label="Document"
              value={selectedDocId}
              onChange={(e) => setSelectedDocId(e.target.value)}
            >
              <option value="">All Scoped Documents ({documents.length})</option>
              {documents.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title} ({d.department})
                </option>
              ))}
            </Select>

            <Select
              id="perm-type"
              label="Recipient Type"
              value={granteeType}
              onChange={(e) => {
                setGranteeType(e.target.value);
                setGranteeValue('');
              }}
            >
              <option value="email">Faculty / Staff Account</option>
              <option value="department">Department Name</option>
            </Select>

            {granteeType === 'email' ? (
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--ws-text)]">Search &amp; Pick User</label>
                <SearchField
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  onClear={() => setUserSearch('')}
                  placeholder="Search user name or email..."
                />
                <select
                  aria-label="Select recipient user"
                  value={granteeValue}
                  onChange={(e) => setGranteeValue(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] text-xs text-[var(--ws-text)]"
                >
                  <option value="">Choose recipient ({filteredUsersList.length})</option>
                  {filteredUsersList.map((u) => (
                    <option key={u.id} value={u.email}>
                      {u.name} ({u.email} · {u.department})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <Select
                id="perm-grantee"
                label="Department"
                value={granteeValue}
                onChange={(e) => setGranteeValue(e.target.value)}
              >
                <option value="">Choose department</option>
                {departmentChoices.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </Select>
            )}

            <Input
              id="perm-expiry"
              type="date"
              label="Expiry Date (optional)"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[var(--ws-border)]">
            <div className="flex items-center gap-5 text-xs text-[var(--ws-text)]">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked readOnly className="rounded accent-[#68744E]" />
                <span>View access</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={canDownload}
                  onChange={(e) => setCanDownload(e.target.checked)}
                  className="rounded accent-[#68744E]"
                />
                <span>Allow download</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={canEdit}
                  onChange={(e) => setCanEdit(e.target.checked)}
                  className="rounded accent-[#68744E]"
                />
                <span>Allow manage</span>
              </label>
            </div>

            <Button type="submit" variant="executive" size="small" disabled={granting || !selectedDocId || !granteeValue.trim()}>
              <Plus className="w-3.5 h-3.5 mr-1.5" />
              {granting ? 'Granting...' : 'Grant Access'}
            </Button>
          </div>
        </form>

        <DataTable
          columns={columns}
          rows={visiblePerms}
          loading={loading}
          emptyState={
            <EmptyState
              icon={KeyRound}
              title="No explicit permission grants"
              description="Select a document above to add individual or departmental sharing permissions."
            />
          }
        />
      </div>

      <ConfirmDialog
        isOpen={Boolean(revokeTarget)}
        title="Revoke document access?"
        description="The recipient will lose explicit access immediately. This revocation is permanently written to the audit trail."
        confirmLabel="Revoke Access"
        variant="danger"
        loading={revoking}
        onConfirm={handleRevokeConfirm}
        onCancel={() => setRevokeTarget(null)}
      />
    </AppShell>
  );
}

export default AdminPermissionsPage;
