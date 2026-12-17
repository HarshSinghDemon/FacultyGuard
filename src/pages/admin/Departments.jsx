/**
 * ADMIN / HOD DEPARTMENT MANAGEMENT
 * View, create, rename, archive/restore departments, inspect linked faculty & documents,
 * and prevent unsafe hard-deletion when dependent records exist.
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Plus,
  Pencil,
  Archive,
  RotateCcw,
  Trash2,
  Users,
  FolderOpen,
  X,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell.jsx';
import { SupabaseStatusBanner } from '../../components/common/SupabaseStatusBanner.jsx';
import { Button } from '../../components/common/Button.jsx';
import { Input, SearchField, Textarea } from '../../components/common/FormFields.jsx';
import { DataTable, Pagination } from '../../components/common/DataTable.jsx';
import { ConfirmDialog } from '../../components/common/ConfirmDialog.jsx';
import { EmptyState } from '../../components/common/FeedbackStates.jsx';
import { useAuthStore } from '../../shared/store/authStore.js';
import { apiClient } from '../../shared/api/client.js';

export function AdminDepartmentsPage() {
  const { user } = useAuthStore();
  const isFullAdmin = user?.role === 'admin';

  const [departments, setDepartments] = useState([]);
  const [users, setUsers] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [supabaseStatus, setSupabaseStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [formModal, setFormModal] = useState(null); // { mode: 'create' | 'edit', dept? }
  const [formValues, setFormValues] = useState({ name: '', code: '', description: '' });
  const [saving, setSaving] = useState(false);

  const [confirmAction, setConfirmAction] = useState(null); // { type: 'archive' | 'restore' | 'delete', dept }
  const [acting, setActing] = useState(false);

  const [selectedDept, setSelectedDept] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const loadAll = async () => {
    setLoading(true);
    let deptLoadError = null;
    try {
      const [deptRes, userRes, docRes] = await Promise.all([
        apiClient.get('/departments?includeArchived=true').catch((err) => {
          deptLoadError =
            err.response?.data?.message ||
            'Unable to load departments from the backend right now. Please retry.';
          return { data: { departments: [] } };
        }),
        apiClient.get('/users').catch(() => ({ data: { users: [] } })),
        apiClient.get('/admin/documents').catch(() => ({ data: { documents: [] } })),
      ]);

      let list = deptRes.data?.departments || [];
      if (!isFullAdmin && user?.department) {
        list = list.filter((d) => d.name.toLowerCase() === user.department.toLowerCase());
      }
      setDepartments(list);
      setUsers(userRes.data?.users || []);
      setDocuments(docRes.data?.documents || []);
      setSupabaseStatus(deptRes.data?.storageUnavailable ? deptRes.data.supabaseStatus : null);
      if (deptLoadError) {
        setFeedback({ type: 'error', text: deptLoadError });
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [user?.role, user?.department]);

  const enrichedDepts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return departments
      .map((d) => {
        const facultyCount = users.filter(
          (u) => (u.department || '').toLowerCase() === d.name.toLowerCase()
        ).length;
        const docCount = documents.filter(
          (doc) => (doc.department || '').toLowerCase() === d.name.toLowerCase()
        ).length;
        return { ...d, facultyCount, docCount };
      })
      .filter((d) => {
        if (!q) return true;
        return `${d.name} ${d.code || ''} ${d.description || ''}`.toLowerCase().includes(q);
      });
  }, [departments, users, documents, search]);

  const totalPages = Math.max(1, Math.ceil(enrichedDepts.length / pageSize));
  const pagedDepts = enrichedDepts.slice((page - 1) * pageSize, page * pageSize);

  const openCreate = () => {
    setFormValues({ name: '', code: '', description: '' });
    setFormModal({ mode: 'create' });
  };

  const openEdit = (dept) => {
    setFormValues({ name: dept.name || '', code: dept.code || '', description: dept.description || '' });
    setFormModal({ mode: 'edit', dept });
  };

  const handleSaveDepartment = async (e) => {
    e.preventDefault();
    if (!formValues.name.trim()) return;
    setSaving(true);
    setFeedback(null);
    try {
      if (formModal.mode === 'create') {
        await apiClient.post('/departments', formValues);
        setFeedback({ type: 'success', text: `Created department "${formValues.name.trim()}".` });
      } else {
        await apiClient.patch(`/departments/${formModal.dept.id}`, formValues);
        setFeedback({ type: 'success', text: `Updated department "${formValues.name.trim()}".` });
      }
      setFormModal(null);
      await loadAll();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Unable to save department.' });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmedAction = async () => {
    if (!confirmAction) return;
    setActing(true);
    setFeedback(null);
    try {
      const { type, dept } = confirmAction;
      if (type === 'delete') {
        await apiClient.delete(`/departments/${dept.id}`);
        setFeedback({ type: 'success', text: `Removed department "${dept.name}".` });
      } else {
        const archived = type === 'archive';
        await apiClient.post(`/departments/${dept.id}/archive`, { archived });
        setFeedback({
          type: 'success',
          text: archived ? `Archived "${dept.name}".` : `Restored "${dept.name}".`,
        });
      }
      setConfirmAction(null);
      await loadAll();
    } catch (err) {
      setConfirmAction(null);
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Department action failed.' });
    } finally {
      setActing(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Department',
      render: (d) => (
        <div>
          <div className="font-medium text-[var(--ws-text)] flex items-center gap-2">
            <span>{d.name}</span>
            {d.code && (
              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] text-[var(--ws-text-secondary)]">
                {d.code}
              </span>
            )}
          </div>
          {d.description && (
            <div className="text-xs text-[var(--ws-text-secondary)] truncate max-w-md">{d.description}</div>
          )}
        </div>
      ),
    },
    {
      key: 'facultyCount',
      label: 'Faculty',
      render: (d) => (
        <span className="inline-flex items-center gap-1.5 text-xs text-[var(--ws-text)] tabular-nums">
          <Users className="w-3.5 h-3.5 text-[var(--ws-accent)]" />
          {d.facultyCount}
        </span>
      ),
    },
    {
      key: 'docCount',
      label: 'Documents',
      render: (d) => (
        <span className="inline-flex items-center gap-1.5 text-xs text-[var(--ws-text)] tabular-nums">
          <FolderOpen className="w-3.5 h-3.5 text-[var(--ws-accent)]" />
          {d.docCount}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (d) => (
        <span
          className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${
            d.archived_at
              ? 'bg-[var(--status-warn-bg)] text-[var(--status-warn-text)] border-[var(--status-warn-border)]'
              : 'bg-[var(--status-safe-bg)] text-[var(--status-safe-text)] border-[var(--status-safe-border)]'
          }`}
        >
          {d.archived_at ? 'Archived' : 'Active'}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (d) => (
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedDept(d)}
            className="px-2.5 py-1 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface)] hover:bg-[var(--ws-surface-alt)] text-xs font-medium text-[var(--ws-text)] cursor-pointer"
          >
            Inspect
          </button>
          <button
            type="button"
            onClick={() => openEdit(d)}
            title="Edit department"
            aria-label={`Edit ${d.name}`}
            className="p-1.5 rounded-lg border border-[var(--ws-border)] text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          {isFullAdmin && (
            <>
              <button
                type="button"
                onClick={() => setConfirmAction({ type: d.archived_at ? 'restore' : 'archive', dept: d })}
                title={d.archived_at ? 'Restore department' : 'Archive department'}
                aria-label={d.archived_at ? `Restore ${d.name}` : `Archive ${d.name}`}
                className="p-1.5 rounded-lg border border-[var(--ws-border)] text-[var(--ws-text-secondary)] hover:text-[var(--status-warn-text)] cursor-pointer"
              >
                {d.archived_at ? <RotateCcw className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setConfirmAction({ type: 'delete', dept: d })}
                title="Delete department"
                aria-label={`Delete ${d.name}`}
                className="p-1.5 rounded-lg border border-[var(--ws-border)] text-[var(--ws-text-muted)] hover:text-[var(--status-alert-text)] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <AppShell role="admin" title="Departments" breadcrumbs={['Departments']}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[var(--ws-border)]">
          <div>
            <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[var(--ws-text)]">
              Departments
            </h1>
            <p className="text-sm text-[var(--ws-text-secondary)] mt-1">
              Manage academic units, codes, faculty assignments, and departmental archives.
            </p>
          </div>
          {isFullAdmin && (
            <Button variant="executive" size="small" onClick={openCreate}>
              <Plus className="w-4 h-4 mr-1.5" />
              Add Department
            </Button>
          )}
        </div>

        <SupabaseStatusBanner status={supabaseStatus} onRetry={loadAll} />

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
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            onClear={() => setSearch('')}
            placeholder="Search departments by name or code..."
          />
        </div>

        <DataTable
          columns={columns}
          rows={pagedDepts}
          loading={loading}
          emptyState={
            <EmptyState
              icon={Building2}
              title="No departments match"
              description="Try another filter or add an academic department."
            />
          }
        />

        <Pagination
          page={page}
          totalPages={totalPages}
          totalItems={enrichedDepts.length}
          pageSize={pageSize}
          onPageChange={setPage}
        />

        {selectedDept && (
          <div className="rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)] p-6 space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-[var(--ws-border)] pb-3">
              <div>
                <h2 className="font-editorial text-xl font-medium text-[var(--ws-text)]">
                  {selectedDept.name} Summary
                </h2>
                <p className="text-xs text-[var(--ws-text-secondary)] mt-0.5">
                  {selectedDept.description || 'Academic department records'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDept(null)}
                className="p-1.5 rounded-lg text-[var(--ws-text-muted)] hover:text-[var(--ws-text)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
              <div>
                <div className="font-semibold text-[var(--ws-text)] mb-2">
                  Assigned Faculty ({selectedDept.facultyCount})
                </div>
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {users
                    .filter((u) => (u.department || '').toLowerCase() === selectedDept.name.toLowerCase())
                    .map((u) => (
                      <div
                        key={u.id}
                        className="p-2.5 rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] flex justify-between"
                      >
                        <span className="font-medium text-[var(--ws-text)]">{u.name}</span>
                        <span className="text-[var(--ws-text-secondary)]">{u.role}</span>
                      </div>
                    ))}
                  {selectedDept.facultyCount === 0 && (
                    <div className="text-[var(--ws-text-muted)]">No faculty assigned yet.</div>
                  )}
                </div>
              </div>
              <div>
                <div className="font-semibold text-[var(--ws-text)] mb-2">
                  Department Documents ({selectedDept.docCount})
                </div>
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {documents
                    .filter((d) => (d.department || '').toLowerCase() === selectedDept.name.toLowerCase())
                    .map((doc) => (
                      <div
                        key={doc.id}
                        className="p-2.5 rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] flex justify-between"
                      >
                        <span className="font-medium text-[var(--ws-text)] truncate">{doc.title}</span>
                        <span className="text-[var(--ws-text-secondary)] ml-2">{doc.status}</span>
                      </div>
                    ))}
                  {selectedDept.docCount === 0 && (
                    <div className="text-[var(--ws-text-muted)]">No documents stored in this department.</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {formModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141812]/50 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-xl font-medium text-[var(--ws-text)]">
                {formModal.mode === 'create' ? 'Add department' : 'Edit department'}
              </h2>
              <button type="button" onClick={() => setFormModal(null)} className="text-[var(--ws-text-muted)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveDepartment} className="space-y-4">
              <Input
                id="dept-name"
                label="Department name"
                required
                disabled={formModal.mode === 'edit' && !isFullAdmin}
                value={formValues.name}
                onChange={(e) => setFormValues({ ...formValues, name: e.target.value })}
                placeholder="e.g. Data Science"
              />
              <Input
                id="dept-code"
                label="Department code"
                value={formValues.code}
                onChange={(e) => setFormValues({ ...formValues, code: e.target.value })}
                placeholder="DSC"
              />
              <Textarea
                id="dept-desc"
                label="Description"
                value={formValues.description}
                onChange={(e) => setFormValues({ ...formValues, description: e.target.value })}
                placeholder="Brief summary of academic unit..."
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="secondary" size="small" onClick={() => setFormModal(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="executive" size="small" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Department'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(confirmAction)}
        title={
          confirmAction?.type === 'delete'
            ? `Delete ${confirmAction?.dept?.name}?`
            : confirmAction?.type === 'archive'
            ? `Archive ${confirmAction?.dept?.name}?`
            : `Restore ${confirmAction?.dept?.name}?`
        }
        description={
          confirmAction?.type === 'delete'
            ? 'Departments with linked faculty or documents cannot be deleted. Archive instead if records still reference it.'
            : 'Archived departments remain preserved cleanly for historical audits.'
        }
        confirmLabel={
          confirmAction?.type === 'delete'
            ? 'Delete'
            : confirmAction?.type === 'archive'
            ? 'Archive'
            : 'Restore'
        }
        variant={confirmAction?.type === 'delete' ? 'danger' : 'primary'}
        loading={acting}
        onConfirm={handleConfirmedAction}
        onCancel={() => setConfirmAction(null)}
      />
    </AppShell>
  );
}

export default AdminDepartmentsPage;
