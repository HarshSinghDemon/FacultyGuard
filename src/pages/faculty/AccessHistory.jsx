/**
 * LAYER 1 — PRESENTATION FACULTY ACCESS HISTORY PAGE
 * Quiet Luxury × Academic Authority × Modern Enterprise SaaS
 * Comprehensive access log with multi-dimensional filtering, CSV export, and SHAP drawer explanations.
 */

import React, { useState } from 'react';
import {
  Download,
  FileText,
  ArrowRight,
  Clock
} from 'lucide-react';
import { Sidebar } from '../../components/Sidebar.jsx';
import { RiskScoreGauge } from '../../components/common/RiskScoreGauge.jsx';
import { ShapDrawer } from '../../components/common/ShapDrawer.jsx';

export function FacultyAccessHistoryPage() {
  const [dateRange, setDateRange] = useState('Today');
  const [docFilter, setDocFilter] = useState('All');
  const [actionFilter, setActionFilter] = useState('All');
  const [riskFilter, setRiskFilter] = useState('All');
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const initialLogs = [
    {
      id: 'acc_1',
      time: '10:42 am (2 hours ago)',
      user: 'Prof. Rahul Sen',
      department: 'English',
      document: 'Physics Sem 3 paper.pdf',
      action: 'Opened',
      ip: '192.168.1.102',
      riskScore: 91,
      riskLevel: 'High risk',
      summary: '41 examination files opened across 4 departments in 6 minutes.',
      shapFeatures: [
        { label: '41 papers opened in 6 minutes', weight: 0.34, direction: 'positive' },
        { label: 'Papers from 4 other departments', weight: 0.21, direction: 'positive' },
        { label: 'Usual pace is 2 papers a day', weight: 0.18, direction: 'positive' },
        { label: 'Same device as always', weight: -0.06, direction: 'negative' }
      ]
    },
    {
      id: 'acc_2',
      time: '10:31 am (2.5 hours ago)',
      user: 'Dr. Ananya Roy',
      department: 'Physics',
      document: 'Physics Sem 3 paper.pdf',
      action: 'Uploaded',
      ip: '192.168.1.45',
      riskScore: 6,
      riskLevel: 'Normal',
      summary: 'Standard owner upload from registered departmental terminal.'
    },
    {
      id: 'acc_3',
      time: '10:14 am (3 hours ago)',
      user: 'Dr. Meera Nair',
      department: 'Chemistry',
      document: 'Thin film study draft.pdf',
      action: 'Downloaded',
      ip: '192.168.1.88',
      riskScore: 58,
      riskLevel: 'Elevated',
      summary: 'Authentication from unfamiliar Linux workstation during lecture hours.'
    },
    {
      id: 'acc_4',
      time: '9:50 am (3.5 hours ago)',
      user: 'Dr. Imran Sheikh',
      department: 'Mathematics',
      document: 'Sem 2 question bank.xlsx',
      action: 'Opened',
      ip: '192.168.1.32',
      riskScore: 18,
      riskLevel: 'Normal',
      summary: 'Permitted inter-department question review.'
    },
    {
      id: 'acc_5',
      time: 'Yesterday, 4:15 pm',
      user: 'Dr. Sana Khan',
      department: 'Computer Science',
      document: 'Optics lab manual.docx',
      action: 'Shared',
      ip: '192.168.1.120',
      riskScore: 47,
      riskLevel: 'Elevated',
      summary: 'Volume transfer to external drive.'
    },
    {
      id: 'acc_6',
      time: 'Yesterday, 2:00 pm',
      user: 'Dev Mukherjee',
      department: 'Biology',
      document: 'Physics Sem 3 answer key.pdf',
      action: 'Printed',
      ip: '192.168.1.99',
      riskScore: 84,
      riskLevel: 'High risk',
      summary: 'Attempted spool print of unreleased exam answer key.'
    }
  ];

  // Filtering
  const filteredLogs = initialLogs.filter((log) => {
    if (docFilter !== 'All' && !log.document.includes(docFilter)) return false;
    if (actionFilter !== 'All' && log.action !== actionFilter) return false;
    if (riskFilter !== 'All' && log.riskLevel !== riskFilter) return false;
    return true;
  });

  const handleExportCSV = () => {
    const headers = 'Time,User,Department,Document,Action,IP,RiskScore,RiskLevel\n';
    const rows = filteredLogs
      .map(
        (l) =>
          `"${l.time}","${l.user}","${l.department}","${l.document}","${l.action}","${l.ip}",${l.riskScore},"${l.riskLevel}"`
      )
      .join('\n');
    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `faculty_access_history_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const openDrawer = (log) => {
    setSelectedEvent(log);
    setIsDrawerOpen(true);
  };

  return (
    <div className="flex min-h-screen bg-[#F0ECE5] dark:bg-[#111318] text-[#111318] dark:text-[#F0ECE5] transition-colors">
      <Sidebar role="faculty" />

      <main className="flex-1 p-6 sm:p-10 max-w-6xl overflow-y-auto t-page-enter">
        {/* Header with Export */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8E4DA] dark:bg-[#1B2026] text-[#111318] dark:text-[#F0ECE5] text-[10px] font-bold uppercase tracking-wider mb-2 border border-[#DDD8CE] dark:border-[#30383A]">
              <Clock className="w-3.5 h-3.5 text-[#263B37] dark:text-[#7AA88E]" />
              <span>Immutable Activity Log</span>
            </div>
            <h1 className="font-heading font-bold text-3xl sm:text-4xl font-bold tracking-tight text-[#111318] dark:text-[#F0ECE5]">
              Access history
            </h1>
            <p className="text-sm text-[#555D59] dark:text-[#BBB9B0] mt-1.5">
              Forensic audit log of all access events recorded against your departmental files.
            </p>
          </div>

          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#DDD8CE] dark:border-[#30383A] bg-[#FFFFFF] dark:bg-[#1B2026] hover:bg-[#E8E4DA] dark:hover:bg-[#232A30] text-xs font-semibold text-[#111318] dark:text-[#F0ECE5] shadow-xs transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#555D59] dark:text-[#BBB9B0]" />
            <span>Export CSV</span>
          </button>
        </div>

        {/* Filters Toolbar */}
        <div className="bg-[#FFFFFF] dark:bg-[#1B2026] p-4 rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] shadow-xs mb-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[0.7rem] font-bold text-[#555D59] dark:text-[#BBB9B0] uppercase tracking-wider mb-1">
              Date Range
            </label>
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#DDD8CE] dark:border-[#30383A] text-xs text-[#111318] dark:text-[#F0ECE5] bg-[#F0ECE5] dark:bg-[#1C2721] focus:outline-none focus:border-[#263B37] cursor-pointer"
            >
              <option value="Today">Today</option>
              <option value="This week">This week</option>
              <option value="This month">This month</option>
              <option value="Custom">Custom Range</option>
            </select>
          </div>

          <div>
            <label className="block text-[0.7rem] font-bold text-[#555D59] dark:text-[#BBB9B0] uppercase tracking-wider mb-1">
              Document
            </label>
            <select
              value={docFilter}
              onChange={(e) => setDocFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#DDD8CE] dark:border-[#30383A] text-xs text-[#111318] dark:text-[#F0ECE5] bg-[#F0ECE5] dark:bg-[#1C2721] focus:outline-none focus:border-[#263B37] cursor-pointer"
            >
              <option value="All">All Documents</option>
              <option value="Physics Sem 3">Physics Sem 3 paper.pdf</option>
              <option value="answer key">Physics Sem 3 answer key.pdf</option>
              <option value="Thin film">Thin film study draft.pdf</option>
              <option value="question bank">Sem 2 question bank.xlsx</option>
            </select>
          </div>

          <div>
            <label className="block text-[0.7rem] font-bold text-[#555D59] dark:text-[#BBB9B0] uppercase tracking-wider mb-1">
              Action
            </label>
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#DDD8CE] dark:border-[#30383A] text-xs text-[#111318] dark:text-[#F0ECE5] bg-[#F0ECE5] dark:bg-[#1C2721] focus:outline-none focus:border-[#263B37] cursor-pointer"
            >
              <option value="All">All Actions</option>
              <option value="Opened">Opened</option>
              <option value="Downloaded">Downloaded</option>
              <option value="Shared">Shared</option>
              <option value="Printed">Printed</option>
              <option value="Uploaded">Uploaded</option>
            </select>
          </div>

          <div>
            <label className="block text-[0.7rem] font-bold text-[#555D59] dark:text-[#BBB9B0] uppercase tracking-wider mb-1">
              Risk Level
            </label>
            <select
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#DDD8CE] dark:border-[#30383A] text-xs text-[#111318] dark:text-[#F0ECE5] bg-[#F0ECE5] dark:bg-[#1C2721] focus:outline-none focus:border-[#263B37] cursor-pointer"
            >
              <option value="All">All Levels</option>
              <option value="Normal">Normal</option>
              <option value="Elevated">Elevated</option>
              <option value="High risk">High risk</option>
            </select>
          </div>
        </div>

        {/* History Table */}
        <div className="bg-[#FFFFFF] dark:bg-[#1B2026] rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F0ECE5] dark:bg-[#1C2721] text-[#555D59] dark:text-[#BBB9B0] font-semibold border-b border-[#DDD8CE] dark:border-[#30383A] uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-5 py-3.5">Time</th>
                  <th className="px-5 py-3.5">Academic Staff</th>
                  <th className="px-5 py-3.5">Document</th>
                  <th className="px-5 py-3.5">Action</th>
                  <th className="px-5 py-3.5">IP Address</th>
                  <th className="px-5 py-3.5 text-center">Risk Score</th>
                  <th className="px-5 py-3.5 text-right">SHAP Explanation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8CE]/50 dark:divide-[#30383A]/60">
                {filteredLogs.map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-[#F0ECE5] dark:hover:bg-[#111318]/50 transition-colors"
                  >
                    <td className="px-5 py-4 text-[#555D59] dark:text-[#BBB9B0] whitespace-nowrap font-mono text-[11px]">
                      {log.time}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <div className="font-semibold text-[#111318] dark:text-[#F0ECE5]">{log.user}</div>
                      <div className="text-[0.7rem] text-[#555D59] dark:text-[#BBB9B0]">{log.department}</div>
                    </td>
                    <td className="px-5 py-4 font-semibold text-[#111318] dark:text-[#F0ECE5] whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <FileText className="w-3.5 h-3.5 text-[#263B37] dark:text-[#7AA88E]" />
                        <span>{log.document}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#E8E4DA] dark:bg-[#232A30] text-[#263B37] dark:text-[#7AA88E] font-mono text-[0.7rem] border border-[#DDD8CE] dark:border-[#30383A]">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-[#555D59] dark:text-[#BBB9B0] font-mono whitespace-nowrap">
                      {log.ip}
                    </td>
                    <td className="px-5 py-4 text-center whitespace-nowrap">
                      <div className="inline-flex items-center justify-center">
                        <RiskScoreGauge score={log.riskScore} size={36} strokeWidth={4} />
                      </div>
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openDrawer(log)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#263B37] dark:text-[#7AA88E] hover:underline cursor-pointer"
                      >
                        <span>Why this was flagged</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Slide-in SHAP Drawer */}
      <ShapDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        event={selectedEvent}
      />
    </div>
  );
}

export default FacultyAccessHistoryPage;
