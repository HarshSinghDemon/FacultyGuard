/**
 * EXECUTIVE ADMIN / HOD COMMAND HEADER
 * Adapted cleanly from feature/admin-faculty-premium-overhaul without excessive blurs/decorative orbs.
 * Displays actual signed-in administrator name, role/department scope, date, real operational counts, and quick shortcuts.
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ShieldCheck, Command, BarChart3, FolderOpen } from 'lucide-react';
import { NumberSubtleChange } from '../transitions/index.jsx';

export function AdminControlHeader({
  user = null,
  alerts = 0,
  faculty = 0,
  departments = 0,
  documents = 0,
  loading = false,
}) {
  const isHod = user?.role === 'head_of_dept';
  const scopeLabel = isHod
    ? `Department HOD · ${user?.department || 'Assigned Department'}`
    : 'Institution-Wide Administration';

  const today = new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  return (
    <section
      aria-label="Institutional Command Summary"
      className="admin-control-header rounded-2xl p-6 sm:p-8"
    >
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-7">
        <div className="max-w-2xl space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[#E8D2B5]/25 bg-white/5 text-[#F6F1E8] text-[10px] font-semibold tracking-wider uppercase">
              <Command className="w-3 h-3 text-[#E8D2B5]" />
              <span>Faculty Guard Control</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#D2DBC2]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#9BAE78]" />
              <span>{scopeLabel}</span>
            </span>
          </div>

          <h1 className="font-editorial text-3xl sm:text-4xl font-medium tracking-tight text-[#FFFDF7] leading-tight">
            {user?.name ? `Welcome back, ${user.name}` : 'Institutional command centre'}
          </h1>

          <p className="text-sm text-[#DDD8CA] leading-relaxed max-w-xl">
            {isHod
              ? `Oversee faculty access, protected academic records, and audit activity for ${user?.department || 'your assigned department'}.`
              : 'Manage faculty directory access, department boundaries, protected academic records, and security audit trails from one authoritative console.'}
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Link
              to="/admin/users"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E8D2B5] hover:bg-[#DEC29E] text-[#252D22] text-xs font-semibold transition-colors"
            >
              <span>Manage Faculty</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              to="/admin/documents"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#F6F1E8]/20 bg-white/5 hover:bg-white/10 text-[#F6F1E8] text-xs font-medium transition-colors"
            >
              <FolderOpen className="w-3.5 h-3.5 text-[#E8D2B5]" />
              <span>Review Documents</span>
            </Link>
            <Link
              to="/admin/audit-log"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#F6F1E8]/20 bg-white/5 hover:bg-white/10 text-[#F6F1E8] text-xs font-medium transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#9BAE78]" />
              <span>Audit Logs</span>
            </Link>
            <Link
              to="/admin/reports"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#F6F1E8]/20 bg-white/5 hover:bg-white/10 text-[#F6F1E8] text-xs font-medium transition-colors"
            >
              <BarChart3 className="w-3.5 h-3.5 text-[#E8D2B5]" />
              <span>Weekly Report</span>
            </Link>
          </div>
        </div>

        <div className="w-full xl:w-[410px] space-y-2.5 flex-shrink-0">
          <div className="flex items-center justify-between text-[11px] text-[#BFC4B4]">
            <span className="uppercase tracking-wider font-medium">Live institutional scope</span>
            <span>{today}</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-2 gap-2.5">
            <div className="admin-control-stat">
              <span>Faculty members</span>
              <strong>
                <NumberSubtleChange value={loading ? 0 : faculty} />
              </strong>
              <small>Verified directory</small>
            </div>
            <div className="admin-control-stat">
              <span>Departments</span>
              <strong>
                <NumberSubtleChange value={loading ? 0 : departments} />
              </strong>
              <small>Academic units</small>
            </div>
            <div className="admin-control-stat">
              <span>Vault documents</span>
              <strong>
                <NumberSubtleChange value={loading ? 0 : documents} />
              </strong>
              <small>Private storage</small>
            </div>
            <div className="admin-control-stat">
              <span>Open alerts</span>
              <strong className={alerts > 0 ? '!text-[#F0A38B]' : ''}>
                <NumberSubtleChange value={loading ? 0 : alerts} />
              </strong>
              <small>{alerts > 0 ? 'Needs review' : 'No pending items'}</small>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default AdminControlHeader;
