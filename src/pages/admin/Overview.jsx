/**
 * ADMINISTRATOR INSTITUTIONAL OVERVIEW — Theme C (Warm Editorial)
 * Real institutional data from /users, /documents, /alerts, and /departments.
 * Plain-English primary metrics with expandable SHAP/technical alert review via ShapDrawer.
 */

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldAlert,
  FolderOpen,
  Users,
  Building2,
  ArrowRight,
  CheckCircle2,
  Eye,
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell.jsx';
import { SupabaseStatusBanner } from '../../components/common/SupabaseStatusBanner.jsx';
import { RiskPill } from '../../components/common/RiskBadge.jsx';
import { ShapDrawer } from '../../components/common/ShapDrawer.jsx';
import { SecurityNodeCubes } from '../../components/admin/SecurityNodeCubes.jsx';
import { AdminConnectivityCard } from '../../components/threeui/AdminConnectivityCard.tsx';
import { NumberSubtleChange, ShimmerText, LearnMoreHover } from '../../components/transitions/index.jsx';
import { apiClient } from '../../shared/api/client.js';

export function AdminOverviewPage() {
  const [users, setUsers] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [supabaseStatus, setSupabaseStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [usersRes, docsRes, alertsRes, deptRes] = await Promise.all([
        apiClient.get('/users').catch(() => ({ data: { users: [] } })),
        apiClient.get('/admin/documents').catch(() => ({ data: { documents: [] } })),
        apiClient.get('/alerts').catch(() => ({ data: { alerts: [] } })),
        apiClient.get('/departments').catch(() => ({ data: { departments: [] } })),
      ]);

      setUsers(usersRes.data?.users || []);
      setDocuments(docsRes.data?.documents || []);
      setAlerts(alertsRes.data?.alerts || []);
      setDepartments(deptRes.data?.departments || []);

      const statusPayload =
        docsRes.data?.storageUnavailable && docsRes.data?.supabaseStatus
          ? docsRes.data.supabaseStatus
          : deptRes.data?.storageUnavailable && deptRes.data?.supabaseStatus
          ? deptRes.data.supabaseStatus
          : null;
      setSupabaseStatus(statusPayload);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openAlerts = alerts.filter((a) => a.status === 'Pending' || !a.status);
  const lockedAccounts = users.filter((u) => u.status === 'Locked' || u.status === 'Suspended');
  const quarantinedDocs = documents.filter((d) => d.status === 'Quarantined');

  const handleInspectAlert = (alert) => {
    setSelectedEvent({
      id: alert.id,
      userName: alert.userName || 'Faculty member',
      department: alert.department || 'Department',
      documentTitle: alert.documentTitle || 'Document activity',
      riskScore: alert.riskScore ?? 75,
      riskLevel: (alert.riskScore ?? 75) >= 70 ? 'Needs attention' : 'Unusual',
      timestamp: alert.createdAt || alert.timestamp,
      status: alert.status,
      action: alert.action || alert.summary,
      reasons: alert.reasons,
      shapFactors: alert.shapFactors,
    });
    setDrawerOpen(true);
  };

  const handleAlertAction = async (event, actionType) => {
    try {
      await apiClient.post(`/alerts/${event.id}/action`, { action: actionType });
      await loadData();
    } catch {}
  };

  const institutionalHealthy = openAlerts.length === 0 && quarantinedDocs.length === 0;

  return (
    <AppShell role="admin" title="Institutional Overview" breadcrumbs={['Overview']}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#E5DDD0]">
          <div>
            <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[#353528]">
              Institutional overview
            </h1>
            <p className="text-sm text-[#716F5C] mt-1">
              Academic vault health, faculty activity requiring review, and department organization.
            </p>
          </div>
          <Link
            to="/admin/reports"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#68744E] hover:bg-[#56603F] text-white text-xs font-semibold transition-colors"
          >
            <span>Weekly audit report</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <SupabaseStatusBanner status={supabaseStatus} onRetry={loadData} />

        {/* INSTITUTIONAL STATUS STRIP */}
        <div
          className={`rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            institutionalHealthy
              ? 'bg-[#E9EBDD] border-[#68744E]/25 text-[#353528]'
              : 'bg-[#FAEBE6] border-[#C96A4B]/30 text-[#353528]'
          }`}
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#FFFCF6] border border-[#E5DDD0] flex items-center justify-center flex-shrink-0">
              {institutionalHealthy ? (
                <CheckCircle2 className="w-4 h-4 text-[#68744E]" />
              ) : (
                <ShieldAlert className="w-4 h-4 text-[#C96A4B]" />
              )}
            </div>
            <div>
              <div className="text-sm font-semibold text-[#353528]">
                {institutionalHealthy
                  ? 'Institutional records are protected and stable'
                  : `${openAlerts.length} security item(s) need administrator review`}
              </div>
              <p className="text-xs text-[#716F5C] mt-0.5">
                {lockedAccounts.length > 0
                  ? `${lockedAccounts.length} account(s) currently paused for verification.`
                  : 'All active faculty accounts are operating within normal parameters.'}
              </p>
            </div>
          </div>
          {openAlerts.length > 0 && (
            <Link
              to="/admin/alerts"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#C96A4B] hover:bg-[#B45A3D] text-white text-xs font-semibold flex-shrink-0"
            >
              <span>Review alerts</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        {/* 4 KEY INSTITUTIONAL METRICS */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            to="/admin/alerts"
            className="bg-[#FFFCF6] border border-[#E5DDD0] hover:border-[#68744E] rounded-2xl p-5 space-y-2 transition-colors"
          >
            <div className="flex items-center justify-between text-xs text-[#716F5C]">
              <span>Alerts to review</span>
              <ShieldAlert className={`w-4 h-4 ${openAlerts.length > 0 ? 'text-[#C96A4B]' : 'text-[#68744E]'}`} />
            </div>
            <div className={`font-editorial text-4xl font-medium ${openAlerts.length > 0 ? 'text-[#C96A4B]' : 'text-[#353528]'}`}>
              <NumberSubtleChange value={loading ? 0 : openAlerts.length} />
            </div>
            <div className="text-[11px] text-[#928A79]">Pending admin action</div>
          </Link>

          <Link
            to="/admin/documents"
            className="bg-[#FFFCF6] border border-[#E5DDD0] hover:border-[#68744E] rounded-2xl p-5 space-y-2 transition-colors"
          >
            <div className="flex items-center justify-between text-xs text-[#716F5C]">
              <span>Protected files</span>
              <FolderOpen className="w-4 h-4 text-[#68744E]" />
            </div>
            <div className="font-editorial text-4xl font-medium text-[#353528]">
              <NumberSubtleChange value={loading ? 0 : documents.length} />
            </div>
            <div className="text-[11px] text-[#928A79]">
              {quarantinedDocs.length > 0 ? `${quarantinedDocs.length} restricted` : 'Private institutional storage'}
            </div>
          </Link>

          <Link
            to="/admin/users"
            className="bg-[#FFFCF6] border border-[#E5DDD0] hover:border-[#68744E] rounded-2xl p-5 space-y-2 transition-colors"
          >
            <div className="flex items-center justify-between text-xs text-[#716F5C]">
              <span>Faculty directory</span>
              <Users className="w-4 h-4 text-[#68744E]" />
            </div>
            <div className="font-editorial text-4xl font-medium text-[#353528]">
              <NumberSubtleChange value={loading ? 0 : users.length} />
            </div>
            <div className="text-[11px] text-[#928A79]">
              {lockedAccounts.length} temporarily paused
            </div>
          </Link>

          <Link
            to="/admin/users"
            className="bg-[#FFFCF6] border border-[#E5DDD0] hover:border-[#68744E] rounded-2xl p-5 space-y-2 transition-colors"
          >
            <div className="flex items-center justify-between text-xs text-[#716F5C]">
              <span>Departments</span>
              <Building2 className="w-4 h-4 text-[#68744E]" />
            </div>
            <div className="font-editorial text-4xl font-medium text-[#353528]">
              <NumberSubtleChange value={loading ? 0 : departments.length} />
            </div>
            <div className="text-[11px] text-[#928A79]">Active academic units</div>
          </Link>
        </div>

        {/* MAIN GRID: ITEMS NEEDING REVIEW + RECENT VAULT FILES */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-xl font-medium text-[#353528]">
                Activity needing review
              </h2>
              <Link to="/admin/alerts">
                <LearnMoreHover>View all alerts</LearnMoreHover>
              </Link>
            </div>

            {loading ? (
              <div className="py-10 text-center text-xs">
                <ShimmerText text="Checking institutional alerts..." />
              </div>
            ) : openAlerts.length === 0 ? (
              <div className="py-10 text-center rounded-xl bg-[#F9F6EF] border border-[#E5DDD0] text-xs text-[#716F5C]">
                No pending security alerts right now. All recent access falls within normal bounds.
              </div>
            ) : (
              <div className="divide-y divide-[#E5DDD0]">
                {openAlerts.slice(0, 6).map((alert) => (
                  <div key={alert.id} className="py-3.5 flex items-center justify-between gap-4">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-[#353528] truncate">
                          {alert.documentTitle || alert.summary || 'Document event'}
                        </span>
                        <RiskPill level={(alert.riskScore ?? 75) >= 70 ? 'Needs attention' : 'Unusual'} />
                      </div>
                      <div className="text-xs text-[#716F5C] truncate">
                        {alert.userName || 'Faculty member'} · {alert.department || 'Department'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleInspectAlert(alert)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5DDD0] bg-[#FFFFFF] hover:bg-[#F9F6EF] text-xs font-medium text-[#353528] flex-shrink-0 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#68744E]" />
                      <span>Inspect</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-[#FFFCF6] border border-[#E5DDD0] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-xl font-medium text-[#353528]">
                Recent vault uploads
              </h2>
              <Link to="/admin/documents">
                <LearnMoreHover>Manage files</LearnMoreHover>
              </Link>
            </div>

            {loading ? (
              <div className="py-10 text-center text-xs">
                <ShimmerText text="Loading documents..." />
              </div>
            ) : documents.length === 0 ? (
              <div className="py-10 text-center rounded-xl bg-[#F9F6EF] border border-[#E5DDD0] text-xs text-[#716F5C]">
                No real documents are stored yet. Faculty members can upload files once Supabase Storage is active.
              </div>
            ) : (
              <div className="divide-y divide-[#E5DDD0]">
                {documents.slice(0, 6).map((doc) => (
                  <div key={doc.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#353528] truncate">{doc.title}</div>
                      <div className="text-xs text-[#716F5C] truncate">
                        {doc.department || 'Department'} · {doc.ownerName || 'Faculty'}
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-medium flex-shrink-0 ${
                        doc.status === 'Quarantined'
                          ? 'bg-[#FAEBE6] text-[#A84E32] border border-[#C96A4B]/30'
                          : 'bg-[#E9EBDD] text-[#445B3C] border border-[#68744E]/25'
                      }`}
                    >
                      {doc.status === 'Quarantined' ? 'Restricted' : 'Active'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* COMPACT ARCHITECTURE & SECURITY HEALTH VISUALS (SECONDARY TO LIVE BACKEND METRICS) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <AdminConnectivityCard
            departmentCount={departments.length}
            memberCount={users.length}
          />
          <SecurityNodeCubes />
        </div>
      </div>

      <ShapDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        event={selectedEvent}
        onTakeAction={handleAlertAction}
      />
    </AppShell>
  );
}
