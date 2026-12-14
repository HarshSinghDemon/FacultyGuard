/**
 * ADMINISTRATOR AUDIT LOG — Theme C (Warm Editorial)
 * Real chronological institutional activity trail from /admin/audit-logs
 * with CSV export via /admin/audit-logs/export.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { Download, ClipboardList, CheckCircle2, AlertCircle } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell.jsx';
import { InputClearWithDissolve, ShimmerText } from '../../components/transitions/index.jsx';
import { apiClient } from '../../shared/api/client.js';

export function AdminAuditLogPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [exporting, setExporting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/admin/audit-logs');
      setLogs(res.data?.logs || res.data?.auditLogs || []);
    } catch {
      setFeedback({ type: 'error', text: 'Unable to load institutional audit records.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const actionTypes = useMemo(() => {
    return Array.from(new Set(logs.map((l) => l.action).filter(Boolean))).sort();
  }, [logs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((log) => {
      if (actionFilter !== 'ALL' && log.action !== actionFilter) return false;
      if (q) {
        const hay = `${log.actor || log.actorName || ''} ${log.action || ''} ${log.target || ''} ${log.details || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [logs, search, actionFilter]);

  const handleExportCsv = async () => {
    setExporting(true);
    setFeedback(null);
    try {
      const res = await apiClient.get('/admin/audit-logs/export', { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `faculty-guard-audit-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setFeedback({ type: 'success', text: 'Audit CSV downloaded.' });
    } catch {
      setFeedback({ type: 'error', text: 'Failed to export audit CSV.' });
    } finally {
      setExporting(false);
    }
  };

  return (
    <AppShell role="admin" title="Audit Log" breadcrumbs={['Audit Log']}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#E5DDD0]">
          <div>
            <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[#353528]">
              Audit log
            </h1>
            <p className="text-sm text-[#716F5C] mt-1">
              Permanent chronological record of document actions, permission changes, and security reviews.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={exporting}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#68744E] hover:bg-[#56603F] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{exporting ? 'Exporting...' : 'Export CSV'}</span>
          </button>
        </div>

        {feedback && (
          <div
            className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
              feedback.type === 'success'
                ? 'bg-[#E9EBDD] border-[#68744E]/25 text-[#445B3C]'
                : 'bg-[#FAEBE6] border-[#C96A4B]/30 text-[#A84E32]'
            }`}
          >
            {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span>{feedback.text}</span>
          </div>
        )}

        <div className="bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl p-4 flex flex-col md:flex-row md:items-center gap-3">
          <div className="flex-1">
            <InputClearWithDissolve
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClear={() => setSearch('')}
              placeholder="Search by actor, document, action, or event detail..."
            />
          </div>
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[#E5DDD0] bg-[#FFFFFF] text-xs text-[#353528]"
          >
            <option value="ALL">All actions</option>
            {actionTypes.map((act) => (
              <option key={act} value={act}>{act}</option>
            ))}
          </select>
        </div>

        <div className="bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-xs">
              <ShimmerText text="Loading audit entries..." />
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center space-y-1">
              <ClipboardList className="w-6 h-6 text-[#68744E] mx-auto mb-2" />
              <div className="text-sm font-medium text-[#353528]">No audit entries found</div>
              <p className="text-xs text-[#716F5C]">
                Recorded activity across documents, logins, and alerts will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5DDD0] bg-[#F9F6EF] text-[11px] uppercase tracking-wider text-[#716F5C]">
                    <th className="py-3 px-5 font-semibold">Timestamp</th>
                    <th className="py-3 px-4 font-semibold">Actor</th>
                    <th className="py-3 px-4 font-semibold">Action</th>
                    <th className="py-3 px-4 font-semibold">Target</th>
                    <th className="py-3 px-5 font-semibold">Summary</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DDD0] text-sm">
                  {filtered.map((entry, idx) => (
                    <tr key={entry.id || idx} className="hover:bg-[#F9F6EF]/60">
                      <td className="py-3.5 px-5 font-mono text-[11px] text-[#716F5C] whitespace-nowrap">
                        {entry.timestamp || entry.createdAt
                          ? new Date(entry.timestamp || entry.createdAt).toLocaleString()
                          : '—'}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium text-[#353528]">
                        {entry.actor || entry.actorName || 'System'}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-block px-2 py-0.5 rounded bg-[#E9EBDD] text-[#445B3C] font-mono text-[11px]">
                          {entry.action || 'EVENT'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#535346]">
                        {entry.target || '—'}
                      </td>
                      <td className="py-3.5 px-5 text-xs text-[#716F5C]">
                        {entry.details || entry.summary || 'Recorded event'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
