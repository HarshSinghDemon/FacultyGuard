/**
 * LAYER 1 — PRESENTATION ADMIN ALL DOCUMENTS PAGE
 * Primary Visual Reference: Light Academic Theme (#F4F7F2, #FFFFFF, #E8EFE5, #1F4D3A)
 * Features:
 * - Full Institutional Repository Oversight across all departments
 * - Category & Folder Management for Administrators
 * - Real-time Search & Filter by Department, Category, Folder, Format, and Quarantine State
 * - Emergency Cryptographic Quarantine & Key Revocation Controls
 * - Force Re-encryption Action
 */

import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FolderOpen,
  FileText,
  ShieldAlert,
  ShieldCheck,
  Ban,
  CheckCircle2,
  Filter,
  Search,
  Lock,
  Layers,
  Archive,
  Plus,
  RefreshCw,
  Folder,
  Tag,
  X,
  Building2
} from 'lucide-react';
import { Sidebar } from '../../components/Sidebar.jsx';
import { CategoryBadge, RiskMark, RiskPill } from '../../components/common/RiskBadge.jsx';
import { Button } from '../../components/common/Button.jsx';
import { apiClient } from '../../shared/api/client.js';

export function AdminDocumentsPage() {
  const [documents, setDocuments] = useState([]);
  const [categories, setCategories] = useState([]);
  const [folders, setFolders] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedDept, setSelectedDept] = useState('All');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedFolder, setSelectedFolder] = useState('All');
  const [selectedFormat, setSelectedFormat] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [feedback, setFeedback] = useState('');

  // Modals for Category and Folder Management
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderDept, setNewFolderDept] = useState('Physics');
  const [newFolderCat, setNewFolderCat] = useState('Exam paper');

  const navigate = useNavigate();

  const loadAll = async () => {
    setLoading(true);
    try {
      const [docsRes, catRes, foldRes] = await Promise.all([
        apiClient.get('/admin/documents'),
        apiClient.get('/documents/categories'),
        apiClient.get('/documents/folders')
      ]);
      setDocuments(docsRes.data?.documents || []);
      setCategories(catRes.data?.categories || []);
      setFolders(foldRes.data?.folders || []);
    } catch (err) {
      console.error('Error fetching admin docs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const departments = ['All', 'Physics', 'English', 'Chemistry', 'Mathematics', 'Computer Science', 'Registrar office'];
  const formats = ['All', 'PDF', 'DOCX', 'XLSX'];

  const handleToggleQuarantine = async (docId, currentStatus) => {
    const newStatus = currentStatus === 'quarantined' ? 'active' : 'quarantined';
    try {
      await apiClient.patch(`/admin/documents/${docId}/quarantine`, { status: newStatus });
      setDocuments((prev) =>
        prev.map((d) => (d.id === docId ? { ...d, status: newStatus } : d))
      );
      setFeedback(
        newStatus === 'quarantined'
          ? 'Document placed under cryptographic quarantine. Decryption keys revoked.'
          : 'Document released from quarantine and restored to authorized access.'
      );
      setTimeout(() => setFeedback(''), 4000);
    } catch (err) {
      console.error('Error updating quarantine:', err);
    }
  };

  const handleReEncrypt = async (docId) => {
    try {
      await apiClient.post(`/admin/documents/${docId}/re-encrypt`);
      setFeedback('Re-encryption complete. SHA-256 integrity seal refreshed.');
      setTimeout(() => setFeedback(''), 4000);
      loadAll();
    } catch (err) {
      console.error('Error re-encrypting:', err);
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      await apiClient.post('/documents/categories', {
        name: newCatName.trim(),
        description: newCatDesc.trim()
      });
      setShowCategoryModal(false);
      setNewCatName('');
      setNewCatDesc('');
      loadAll();
    } catch (err) {
      console.error('Error creating category:', err);
    }
  };

  const handleCreateFolder = async (e) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    try {
      await apiClient.post('/documents/folders', {
        name: newFolderName.trim(),
        department: newFolderDept,
        category: newFolderCat
      });
      setShowFolderModal(false);
      setNewFolderName('');
      loadAll();
    } catch (err) {
      console.error('Error creating folder:', err);
    }
  };

  const filteredDocs = useMemo(() => {
    return documents.filter((doc) => {
      if (selectedDept !== 'All' && doc.department !== selectedDept) return false;
      if (selectedCategory !== 'All' && doc.category !== selectedCategory) return false;
      if (selectedFolder !== 'All' && doc.folder !== selectedFolder) return false;
      if (selectedFormat !== 'All' && (doc.fileFormat || '').toUpperCase() !== selectedFormat) return false;
      if (selectedStatus !== 'All' && (doc.status || 'active') !== selectedStatus) return false;
      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        const matches =
          doc.title.toLowerCase().includes(q) ||
          (doc.description && doc.description.toLowerCase().includes(q)) ||
          doc.ownerName.toLowerCase().includes(q) ||
          (doc.checksum && doc.checksum.toLowerCase().includes(q));
        if (!matches) return false;
      }
      return true;
    });
  }, [documents, selectedDept, selectedCategory, selectedFolder, selectedFormat, selectedStatus, searchTerm]);

  return (
    <div className="flex min-h-screen bg-[#F0ECE5] dark:bg-[#111318] text-[#111318] dark:text-[#F0ECE5] transition-colors">
      <Sidebar role="admin" />

      <main className="flex-1 p-6 sm:p-10 max-w-7xl overflow-y-auto space-y-6 t-page-enter">
        {/* HEADER SECTION */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#DDD8CE] dark:border-[#30383A]">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8E4DA] dark:bg-[#1B2026] text-[#111318] dark:text-[#F0ECE5] text-[11px] font-bold uppercase tracking-wider mb-2 border border-[#DDD8CE] dark:border-[#30383A]">
              <Archive className="w-3.5 h-3.5 text-[#263B37] dark:text-[#7AA88E]" />
              <span>Campus Vault Oversight</span>
            </div>
            <h1 className="font-heading font-bold text-3xl sm:text-4xl font-bold tracking-tight text-[#111318] dark:text-[#F0ECE5]">
              All Institutional Documents
            </h1>
            <p className="text-sm text-[#555D59] dark:text-[#BBB9B0] mt-1">
              Global repository inventory, cryptographic access states, and emergency quarantine enforcement.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              onClick={() => setShowCategoryModal(true)}
              className="text-xs px-3.5 py-2"
            >
              <Tag className="w-3.5 h-3.5 mr-1" />
              <span>Manage Categories</span>
            </Button>
            <Button
              variant="secondary"
              onClick={() => setShowFolderModal(true)}
              className="text-xs px-3.5 py-2"
            >
              <Folder className="w-3.5 h-3.5 mr-1" />
              <span>Manage Folders</span>
            </Button>
          </div>
        </div>

        {/* FEEDBACK ALERT */}
        {feedback && (
          <div className="p-3.5 rounded-xl bg-[#E5F4EB] dark:bg-[#163023] border border-[#237A53]/30 text-xs font-semibold text-[#237A53] dark:text-[#4ADE80] flex items-center gap-2.5 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        {/* SEARCH & FILTERS BAR */}
        <div className="bg-[#FFFFFF] dark:bg-[#1B2026] p-5 rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] shadow-xs space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#838780] dark:text-[#767E80]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter by title, keyword, checksum, or uploader across all university departments..."
              className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-[#DDD8CE] dark:border-[#30383A] text-xs text-[#111318] dark:text-[#F0ECE5] bg-[#F0ECE5] dark:bg-[#1C2721] focus:outline-none focus:border-[#263B37] dark:focus:border-[#7AA88E] focus:ring-1 focus:ring-[#263B37] transition-colors"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#838780] hover:text-[#111318] dark:hover:text-[#F0ECE5] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-2 border-t border-[#DDD8CE]/60 dark:border-[#30383A]">
            {/* Department */}
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[#838780] dark:text-[#767E80] mb-1">
                Department
              </label>
              <select
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#DDD8CE] dark:border-[#30383A] text-xs text-[#111318] dark:text-[#F0ECE5] bg-[#FFFFFF] dark:bg-[#1C2721] focus:outline-none focus:border-[#263B37] cursor-pointer"
              >
                {departments.map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            {/* Category */}
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[#838780] dark:text-[#767E80] mb-1">
                Category
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#DDD8CE] dark:border-[#30383A] text-xs text-[#111318] dark:text-[#F0ECE5] bg-[#FFFFFF] dark:bg-[#1C2721] focus:outline-none focus:border-[#263B37] cursor-pointer"
              >
                <option value="All">All Categories</option>
                {categories.map(c => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </select>
            </div>

            {/* Folder */}
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[#838780] dark:text-[#767E80] mb-1">
                Folder
              </label>
              <select
                value={selectedFolder}
                onChange={(e) => setSelectedFolder(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#DDD8CE] dark:border-[#30383A] text-xs text-[#111318] dark:text-[#F0ECE5] bg-[#FFFFFF] dark:bg-[#1C2721] focus:outline-none focus:border-[#263B37] cursor-pointer"
              >
                <option value="All">All Folders</option>
                {folders.map(f => (
                  <option key={f.id} value={f.name}>{f.name}</option>
                ))}
              </select>
            </div>

            {/* File Format */}
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[#838780] dark:text-[#767E80] mb-1">
                Format
              </label>
              <select
                value={selectedFormat}
                onChange={(e) => setSelectedFormat(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#DDD8CE] dark:border-[#30383A] text-xs text-[#111318] dark:text-[#F0ECE5] bg-[#FFFFFF] dark:bg-[#1C2721] focus:outline-none focus:border-[#263B37] cursor-pointer"
              >
                {formats.map(fmt => (
                  <option key={fmt} value={fmt}>{fmt}</option>
                ))}
              </select>
            </div>

            {/* Quarantine Status */}
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[#838780] dark:text-[#767E80] mb-1">
                Vault Status
              </label>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#DDD8CE] dark:border-[#30383A] text-xs text-[#111318] dark:text-[#F0ECE5] bg-[#FFFFFF] dark:bg-[#1C2721] focus:outline-none focus:border-[#263B37] cursor-pointer"
              >
                <option value="All">All Statuses</option>
                <option value="active">Active & Encrypted</option>
                <option value="quarantined">Quarantined</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>
        </div>

        {/* DOCUMENTS TABLE */}
        <div className="bg-[#FFFFFF] dark:bg-[#1B2026] rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F0ECE5] dark:bg-[#1C2721] text-[#555D59] dark:text-[#BBB9B0] font-semibold border-b border-[#DDD8CE] dark:border-[#30383A] uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="px-5 py-3.5">Document Title</th>
                  <th className="px-5 py-3.5">Department</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Folder</th>
                  <th className="px-5 py-3.5">Uploader</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Administrative Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8CE]/50 dark:divide-[#30383A]">
                {filteredDocs.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="px-5 py-12 text-center text-[#838780] dark:text-[#767E80]">
                      No institutional documents matched your filters.
                    </td>
                  </tr>
                ) : (
                  filteredDocs.map((doc) => {
                    const isQuarantined = doc.status === 'quarantined';
                    return (
                      <tr
                        key={doc.id}
                        className={`transition-colors ${
                          isQuarantined
                            ? 'bg-[#FCE9E7]/50 dark:bg-[#3A1A18]/50 hover:bg-[#FCE9E7]/70'
                            : 'hover:bg-[#F0ECE5] dark:hover:bg-[#111318]/50'
                        }`}
                      >
                        <td className="px-5 py-4 font-semibold text-[#111318] dark:text-[#F0ECE5] whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            <div className="p-1.5 rounded-lg bg-[#E8E4DA] dark:bg-[#232A30] text-[#263B37] dark:text-[#7AA88E]">
                              <FileText className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="font-semibold">{doc.title}</div>
                              <div className="text-[10px] text-[#838780] dark:text-[#767E80] font-mono">
                                {doc.checksum ? doc.checksum.substring(0, 20) + '...' : 'AES-256'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-[#555D59] dark:text-[#BBB9B0] whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 font-medium">
                            <Building2 className="w-3.5 h-3.5 text-[#838780] dark:text-[#767E80]" />
                            <span>{doc.department}</span>
                          </span>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <CategoryBadge category={doc.category} />
                        </td>
                        <td className="px-5 py-4 text-[#555D59] dark:text-[#BBB9B0] whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium">
                            <Folder className="w-3.5 h-3.5 text-[#263B37] dark:text-[#7AA88E]" />
                            <span>{doc.folder || 'Unassigned'}</span>
                          </span>
                        </td>
                        <td className="px-5 py-4 text-[#555D59] dark:text-[#BBB9B0] whitespace-nowrap">
                          {doc.ownerName}
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          {isQuarantined ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FCE9E7] text-[#B3261E] dark:bg-[#3A1A18] dark:text-[#F87171] border border-[#B3261E]/30">
                              <Ban className="w-3 h-3" />
                              <span>Quarantined</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#E5F4EB] text-[#237A53] dark:bg-[#163023] dark:text-[#4ADE80] border border-[#237A53]/30">
                              <ShieldCheck className="w-3 h-3" />
                              <span>Active</span>
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => handleReEncrypt(doc.id)}
                              title="Force Re-encryption"
                              className="px-2.5 py-1 rounded-lg border border-[#DDD8CE] dark:border-[#30383A] bg-[#FFFFFF] dark:bg-[#1C2721] hover:bg-[#E8E4DA] dark:hover:bg-[#232A30] text-[11px] font-semibold text-[#555D59] dark:text-[#BBB9B0] transition-colors cursor-pointer inline-flex items-center gap-1"
                            >
                              <RefreshCw className="w-3 h-3" />
                              <span>Re-seal</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleQuarantine(doc.id, doc.status)}
                              className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                                isQuarantined
                                  ? 'bg-[#E5F4EB] hover:bg-[#DDD8CE] text-[#237A53] dark:bg-[#163023] dark:text-[#4ADE80]'
                                  : 'bg-[#FCE9E7] hover:bg-[#F9D6D2] text-[#B3261E] dark:bg-[#3A1A18] dark:text-[#F87171]'
                              }`}
                            >
                              {isQuarantined ? 'Release' : 'Quarantine'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* MANAGE CATEGORIES MODAL */}
        {showCategoryModal && (
          <div className="fixed inset-0 z-50 bg-[#1C2B22]/55 dark:bg-[#000000]/70 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-[#FFFFFF] dark:bg-[#1E2E24] rounded-2xl max-w-md w-full p-6 border border-[#D8E2D3] dark:border-[#2C4234] shadow-2xl space-y-5 animate-fadeIn">
              <div className="flex items-center justify-between pb-3 border-b border-[#D8E2D3] dark:border-[#2C4234]">
                <div className="flex items-center gap-2">
                  <Tag className="w-5 h-5 text-[#1F4D3A] dark:text-[#D5E6D8]" />
                  <h3 className="font-heading font-bold text-lg font-bold text-[#1C2B22] dark:text-[#F1F6F2]">
                    Document Categories
                  </h3>
                </div>
                <button onClick={() => setShowCategoryModal(false)} className="text-[#86948B] hover:text-[#1C2B22] cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-2 max-h-48 overflow-y-auto">
                {categories.map(c => (
                  <div key={c.id} className="p-2.5 rounded-xl bg-[#F4F7F2] dark:bg-[#17241C] border border-[#D8E2D3] dark:border-[#2C4234] flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-[#1C2B22] dark:text-[#F1F6F2]">{c.name}</div>
                      <div className="text-[10px] text-[#86948B] dark:text-[#768D7F]">{c.description || 'No description'}</div>
                    </div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleCreateCategory} className="pt-2 border-t border-[#D8E2D3] dark:border-[#2C4234] space-y-3 text-xs">
                <div>
                  <label className="block text-xs font-semibold text-[#1C2B22] dark:text-[#F1F6F2] mb-1">
                    New Category Name
                  </label>
                  <input
                    type="text"
                    required
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="e.g. Committee Minutes"
                    className="w-full px-3 py-2 rounded-xl border border-[#D8E2D3] dark:border-[#2C4234] text-xs text-[#1C2B22] dark:text-[#F1F6F2] bg-[#FFFFFF] dark:bg-[#17241C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1C2B22] dark:text-[#F1F6F2] mb-1">
                    Description
                  </label>
                  <input
                    type="text"
                    value={newCatDesc}
                    onChange={(e) => setNewCatDesc(e.target.value)}
                    placeholder="e.g. Official record of faculty board resolutions"
                    className="w-full px-3 py-2 rounded-xl border border-[#D8E2D3] dark:border-[#2C4234] text-xs text-[#1C2B22] dark:text-[#F1F6F2] bg-[#FFFFFF] dark:bg-[#17241C] focus:outline-none"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button variant="secondary" onClick={() => setShowCategoryModal(false)}>
                    Close
                  </Button>
                  <Button variant="primary" type="submit">
                    Add Category
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MANAGE FOLDERS MODAL */}
        {showFolderModal && (
          <div className="fixed inset-0 z-50 bg-[#1C2B22]/55 dark:bg-[#000000]/70 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-[#FFFFFF] dark:bg-[#1E2E24] rounded-2xl max-w-md w-full p-6 border border-[#D8E2D3] dark:border-[#2C4234] shadow-2xl space-y-5 animate-fadeIn">
              <div className="flex items-center justify-between pb-3 border-b border-[#D8E2D3] dark:border-[#2C4234]">
                <div className="flex items-center gap-2">
                  <Folder className="w-5 h-5 text-[#1F4D3A] dark:text-[#D5E6D8]" />
                  <h3 className="font-heading font-bold text-lg font-bold text-[#1C2B22] dark:text-[#F1F6F2]">
                    Repository Folders
                  </h3>
                </div>
                <button onClick={() => setShowFolderModal(false)} className="text-[#86948B] hover:text-[#1C2B22] cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-2 max-h-48 overflow-y-auto">
                {folders.map(f => (
                  <div key={f.id} className="p-2.5 rounded-xl bg-[#F4F7F2] dark:bg-[#17241C] border border-[#D8E2D3] dark:border-[#2C4234] flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-[#1C2B22] dark:text-[#F1F6F2]">{f.name}</div>
                      <div className="text-[10px] text-[#86948B] dark:text-[#768D7F]">{f.department} · {f.category}</div>
                    </div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleCreateFolder} className="pt-2 border-t border-[#D8E2D3] dark:border-[#2C4234] space-y-3 text-xs">
                <div>
                  <label className="block text-xs font-semibold text-[#1C2B22] dark:text-[#F1F6F2] mb-1">
                    New Folder Name
                  </label>
                  <input
                    type="text"
                    required
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    placeholder="e.g. Master Rubrics 2026"
                    className="w-full px-3 py-2 rounded-xl border border-[#D8E2D3] dark:border-[#2C4234] text-xs text-[#1C2B22] dark:text-[#F1F6F2] bg-[#FFFFFF] dark:bg-[#17241C] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#1C2B22] dark:text-[#F1F6F2] mb-1">
                      Department
                    </label>
                    <select
                      value={newFolderDept}
                      onChange={(e) => setNewFolderDept(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#D8E2D3] dark:border-[#2C4234] text-xs text-[#1C2B22] dark:text-[#F1F6F2] bg-[#FFFFFF] dark:bg-[#17241C] focus:outline-none"
                    >
                      {departments.filter(d => d !== 'All').map(d => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1C2B22] dark:text-[#F1F6F2] mb-1">
                      Category
                    </label>
                    <select
                      value={newFolderCat}
                      onChange={(e) => setNewFolderCat(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#D8E2D3] dark:border-[#2C4234] text-xs text-[#1C2B22] dark:text-[#F1F6F2] bg-[#FFFFFF] dark:bg-[#17241C] focus:outline-none"
                    >
                      {categories.map(c => (
                        <option key={c.id} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button variant="secondary" onClick={() => setShowFolderModal(false)}>
                    Close
                  </Button>
                  <Button variant="primary" type="submit">
                    Add Folder
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default AdminDocumentsPage;
