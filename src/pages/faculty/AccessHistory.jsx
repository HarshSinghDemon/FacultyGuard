/**
 * FACULTY ACCESS HISTORY PAGE — Theme C (Warm Editorial)
 * Real activity log from /api/audit with plain-English labels & CSV export.
 */

import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, Clock } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell.jsx';
import { SupabaseStatusBanner } from '../../components/common/SupabaseStatusBanner.jsx';
import { InputClearWithDissolve, ShimmerText } from '../../components/transitions/index.jsx';
import { RiskPill } from '../../components/common/RiskBadge.jsx';
import { apiClient } from '../../shared/api/client.js';

export function FacultyAccessHistoryPage() {
  const [searchParams] = useSearchParams();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [supabaseStatus, setSupabaseStatus] = useState(null);
  const [searchQuery, setSearchQuery] = useState(searchParams.get('doc') || '');
  const [actionFilter, setActionFilter] = useState('All');

  const loadLogs = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/audit');
      setLogs(res.data?.logs || []);
      if (res.data?.storageUnavailable && res.data?.supabaseStatus) {
        setSupabaseStatus(res.data.supabaseStatus);
      } else {
        setSupabaseStatus(null);
      }
    } catch {
      setLogs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const filteredLogs = useMemo(() => {
    return logs.filter((l) => {
      if (actionFilter !== 'All' && !(l.action || '').toLowerCase().includes(actionFilter.toLowerCase())) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          (l.item || '').toLowerCase().includes(q) ||
          (l.user || '').toLowerCase().includes(q) ||
          (l.action || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [logs, actionFilter, searchQuery]);

  const handleExportCSV = () => {
    const headers = 'Time,Person,Activity,Document,Status\n';
    const rows = filteredLogs
      .map((l) => `"${l.time}","${l.user}","${l.action}","${l.item}","${l.riskLevel || 'Normal'}"`)
      .join('\n');
    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `faculty_activity_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <AppShell role="faculty" title="Activity" breadcrumbs={['Activity']}>
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--ws-border)]">
          <div>
            <h1 className="font-editorial text-3xl font-medium text-[var(--ws-text)]">My activity</h1>
            <p className="text-sm text-[var(--ws-text-secondary)] mt-1">
              Personal history of your file uploads, opens, downloads, and permission updates.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportCSV}
            disabled={filteredLogs.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] hover:bg-[var(--ws-surface-alt)] text-xs font-medium text-[var(--ws-text)] cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>

        <SupabaseStatusBanner status={supabaseStatus} onRetry={loadLogs} />

        <div className="bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-2xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="flex-1">
            <InputClearWithDissolve
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by document or activity"
              inputClassName="bg-[var(--ws-surface)] text-[var(--ws-text)] border-[var(--ws-border)]"
            />
          </div>
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface)] text-xs text-[var(--ws-text)]"
          >
            <option value="All">All actions</option>
            <option value="Preview">Previewed</option>
            <option value="Download">Downloaded</option>
            <option value="Uploaded">Uploaded</option>
            <option value="Updated">Updated</option>
          </select>
        </div>

        <div className="bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-2xl overflow-hidden">
          {loading ? (
            <div className="p-10 text-center text-xs">
              <ShimmerText text="Loading activity history..." />
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <Clock className="w-7 h-7 mx-auto text-[var(--ws-text-muted)]" />
              <div className="text-sm font-medium text-[var(--ws-text)]">No personal activity recorded yet</div>
              <p className="text-xs text-[var(--ws-text-secondary)]">
                Your uploads, file opens, and sharing updates will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--ws-surface-alt)] text-[var(--ws-text-secondary)] border-b border-[var(--ws-border)]">
                  <tr>
                    <th className="px-5 py-3 font-medium">When</th>
                    <th className="px-5 py-3 font-medium">Person</th>
                    <th className="px-5 py-3 font-medium">Activity</th>
                    <th className="px-5 py-3 font-medium">Document</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ws-border)]">
                  {filteredLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-[var(--ws-surface-alt)]/70">
                      <td className="px-5 py-3.5 text-[var(--ws-text-secondary)] whitespace-nowrap">{log.time}</td>
                      <td className="px-5 py-3.5 font-medium text-[var(--ws-text)]">{log.user}</td>
                      <td className="px-5 py-3.5 text-[var(--ws-text)]">{log.action}</td>
                      <td className="px-5 py-3.5 text-[var(--ws-text-secondary)] max-w-[260px] [overflow-wrap:anywhere]" title={log.item}>
                        {log.item}
                      </td>
                      <td className="px-5 py-3.5">
                        <RiskPill level={log.riskLevel === 'High risk' ? 'Needs attention' : log.riskLevel || 'Normal'} />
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

export default FacultyAccessHistoryPage;
