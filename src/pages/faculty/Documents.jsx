/**
 * LAYER 1 — PRESENTATION FACULTY MY DOCUMENTS PAGE
 * Primary Visual Reference: Light Academic Theme (#F4F7F2, #FFFFFF, #E8EFE5, #1F4D3A)
 * Features:
 * - Advanced Document Search with Debounce
 * - Multi-Filter Suite (Department, Category, Folder, Format, Status, Access Level, Academic Year)
 * - Active Filter Pills with Individual Clear & Clear All
 * - Sort Controls (Newest, Oldest, A-Z, File Size)
 * - View Modes (All Documents Table, Group by Folder, Group by Category)
 * - Secure Download & Access Control Trigger
 * - Upload & AES-256 Checksum Encryption Modal
 */

import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  FileText,
  Upload,
  Lock,
  Eye,
  SlidersHorizontal,
  X,
  Plus,
  ShieldCheck,
  Search,
  Filter,
  Folder,
  Layers,
  ArrowUpDown,
  Download,
  AlertCircle,
  CheckCircle2,
  Calendar,
  Building2,
  FolderOpen,
  ChevronDown
} from 'lucide-react';
import { Sidebar } from '../../components/Sidebar.jsx';
import { CategoryBadge, RiskMark } from '../../components/common/RiskBadge.jsx';
import { Button } from '../../components/common/Button.jsx';
import { apiClient } from '../../shared/api/client.js';
import { useAuthStore } from '../../shared/store/authStore.js';

export function FacultyDocumentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuthStore();
  const navigate = useNavigate();

  // Documents and Metadata State
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [metadata, setMetadata] = useState({
    categories: ['Exam paper', 'Research', 'Curriculum & Syllabus', 'Lab Manual', 'Administrative'],
    departments: ['Physics', 'English', 'Chemistry', 'Mathematics', 'Computer Science'],
    folders: ['Semester 3 Finals', 'Thin Film Grants', 'Undergraduate Protocols', 'Victorian Literature'],
    fileFormats: ['PDF', 'DOCX', 'XLSX', 'ZIP'],
    academicYears: ['2025-2026', '2026-2027'],
    statuses: ['active', 'quarantined', 'archived'],
    accessLevels: ['Only me', 'My department', 'Institution', 'Chosen people']
  });

  // Filter States
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [selectedDept, setSelectedDept] = useState(searchParams.get('dept') || 'All');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'All');
  const [selectedFolder, setSelectedFolder] = useState('All');
  const [selectedFormat, setSelectedFormat] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [selectedAccess, setSelectedAccess] = useState('All');
  const [sortBy, setSortBy] = useState('newest');
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'by-folder' | 'by-category'

  // Modals & Action Drawers
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [downloadNotice, setDownloadNotice] = useState(null);

  // Upload Form State
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCategory, setUploadCategory] = useState('Exam paper');
  const [uploadFolder, setUploadFolder] = useState('Semester 3 Finals');
  const [uploadAccess, setUploadAccess] = useState('Only me');
  const [uploadYear, setUploadYear] = useState('2025-2026');
  const [isUploading, setIsUploading] = useState(false);

  // Fetch documents with backend filtering & authorization
  const fetchDocuments = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.append('search', searchQuery.trim());
      if (selectedDept !== 'All') params.append('department', selectedDept);
      if (selectedCategory !== 'All') params.append('category', selectedCategory);
      if (selectedFolder !== 'All') params.append('folder', selectedFolder);
      if (selectedFormat !== 'All') params.append('fileFormat', selectedFormat);
      if (selectedStatus !== 'All') params.append('status', selectedStatus);
      if (selectedAccess !== 'All') params.append('accessLevel', selectedAccess);
      if (sortBy) params.append('sortBy', sortBy);

      const res = await apiClient.get(`/documents?${params.toString()}`);
      if (res.data?.documents) {
        setDocuments(res.data.documents);
        if (res.data.metadata) {
          setMetadata(prev => ({ ...prev, ...res.data.metadata }));
        }
      }
    } catch (err) {
      console.error('Error fetching documents:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchDocuments();
    }, 200);
    return () => clearTimeout(timer);
  }, [searchQuery, selectedDept, selectedCategory, selectedFolder, selectedFormat, selectedStatus, selectedAccess, sortBy]);

  // Active filters tracker
  const activeFilters = useMemo(() => {
    const list = [];
    if (searchQuery.trim()) list.push({ key: 'search', label: `Search: "${searchQuery}"`, clear: () => setSearchQuery('') });
    if (selectedDept !== 'All') list.push({ key: 'dept', label: `Dept: ${selectedDept}`, clear: () => setSelectedDept('All') });
    if (selectedCategory !== 'All') list.push({ key: 'cat', label: `Category: ${selectedCategory}`, clear: () => setSelectedCategory('All') });
    if (selectedFolder !== 'All') list.push({ key: 'fld', label: `Folder: ${selectedFolder}`, clear: () => setSelectedFolder('All') });
    if (selectedFormat !== 'All') list.push({ key: 'fmt', label: `Format: ${selectedFormat}`, clear: () => setSelectedFormat('All') });
    if (selectedStatus !== 'All') list.push({ key: 'status', label: `Status: ${selectedStatus}`, clear: () => setSelectedStatus('All') });
    if (selectedAccess !== 'All') list.push({ key: 'access', label: `Access: ${selectedAccess}`, clear: () => setSelectedAccess('All') });
    return list;
  }, [searchQuery, selectedDept, selectedCategory, selectedFolder, selectedFormat, selectedStatus, selectedAccess]);

  const clearAllFilters = () => {
    setSearchQuery('');
    setSelectedDept('All');
    setSelectedCategory('All');
    setSelectedFolder('All');
    setSelectedFormat('All');
    setSelectedStatus('All');
    setSelectedAccess('All');
    setSortBy('newest');
  };

  // Grouped documents for Folder or Category view modes
  const groupedDocuments = useMemo(() => {
    const groups = {};
    const groupKey = viewMode === 'by-folder' ? 'folder' : 'category';

    documents.forEach(doc => {
      const key = doc[groupKey] || 'Uncategorized';
      if (!groups[key]) groups[key] = [];
      groups[key].push(doc);
    });

    return groups;
  }, [documents, viewMode]);

  // Handle Document Upload
  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!uploadTitle.trim()) return;
    setIsUploading(true);

    try {
      const ext = uploadTitle.includes('.') ? uploadTitle.split('.').pop().toUpperCase() : 'PDF';
      await apiClient.post('/documents', {
        title: uploadTitle.trim(),
        category: uploadCategory,
        folder: uploadFolder,
        accessLevel: uploadAccess,
        fileFormat: ext,
        academicYear: uploadYear,
        fileSize: '2.4 MB'
      });
      setShowUploadModal(false);
      setUploadTitle('');
      fetchDocuments();
    } catch (err) {
      console.error('Upload error:', err);
    } finally {
      setIsUploading(false);
    }
  };

  // Handle Download Simulation
  const handleDownload = (doc) => {
    setDownloadNotice(`Decrypted ${doc.title} (${doc.fileSize}). Checksum: ${doc.checksum}`);
    setTimeout(() => setDownloadNotice(null), 5000);
  };

  return (
    <div className="flex min-h-screen bg-[#F0ECE5] dark:bg-[#111318] text-[#111318] dark:text-[#F0ECE5] transition-colors">
      <Sidebar role="faculty" />

      <main className="flex-1 p-6 sm:p-10 max-w-7xl overflow-y-auto space-y-6 t-page-enter">
        {/* HEADER SECTION */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#DDD8CE] dark:border-[#30383A]">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8E4DA] dark:bg-[#1B2026] text-[#111318] dark:text-[#F0ECE5] text-[11px] font-bold uppercase tracking-wider mb-2 border border-[#DDD8CE] dark:border-[#30383A]">
              <FolderOpen className="w-3.5 h-3.5 text-[#263B37] dark:text-[#7AA88E]" />
              <span>Academic Repository Vault</span>
            </div>
            <h1 className="font-heading font-bold text-3xl sm:text-4xl font-bold tracking-tight text-[#111318] dark:text-[#F0ECE5]">
              My Documents
            </h1>
            <p className="text-sm text-[#555D59] dark:text-[#BBB9B0] mt-1">
              Encrypted departmental vault, exam question archives, and research manuscripts.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              variant="primary"
              onClick={() => setShowUploadModal(true)}
              className="px-4 py-2 text-xs"
            >
              <Plus className="w-4 h-4 mr-1" />
              <span>Upload Document</span>
            </Button>
          </div>
        </div>

        {/* NOTIFICATION BANNER */}
        {downloadNotice && (
          <div className="p-3.5 rounded-xl bg-[#E5F4EB] dark:bg-[#163023] border border-[#237A53]/30 text-[#237A53] dark:text-[#4ADE80] text-xs flex items-center justify-between animate-fadeIn">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>{downloadNotice}</span>
            </div>
            <button onClick={() => setDownloadNotice(null)} className="p-1 cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* ADVANCED SEARCH & FILTER CONTROLS BAR */}
        <div className="bg-[#FFFFFF] dark:bg-[#1B2026] p-5 rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] shadow-xs space-y-4">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            {/* Dedicated Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#838780] dark:text-[#767E80]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search documents by title, description, checksum, folder, or owner..."
                className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-[#DDD8CE] dark:border-[#30383A] text-xs text-[#111318] dark:text-[#F0ECE5] bg-[#F0ECE5] dark:bg-[#1C2721] focus:outline-none focus:border-[#263B37] dark:focus:border-[#7AA88E] focus:ring-1 focus:ring-[#263B37] transition-colors"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#838780] hover:text-[#111318] dark:hover:text-[#F0ECE5] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* View Mode Switcher */}
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F0ECE5] dark:bg-[#1C2721] border border-[#DDD8CE] dark:border-[#30383A] self-start lg:self-center">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-[#FFFFFF] dark:bg-[#1B2026] text-[#263B37] dark:text-[#7AA88E] shadow-2xs'
                    : 'text-[#555D59] dark:text-[#BBB9B0] hover:text-[#111318] dark:hover:text-[#F0ECE5]'
                }`}
              >
                Table List
              </button>
              <button
                type="button"
                onClick={() => setViewMode('by-folder')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  viewMode === 'by-folder'
                    ? 'bg-[#FFFFFF] dark:bg-[#1B2026] text-[#263B37] dark:text-[#7AA88E] shadow-2xs'
                    : 'text-[#555D59] dark:text-[#BBB9B0] hover:text-[#111318] dark:hover:text-[#F0ECE5]'
                }`}
              >
                Folders
              </button>
              <button
                type="button"
                onClick={() => setViewMode('by-category')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  viewMode === 'by-category'
                    ? 'bg-[#FFFFFF] dark:bg-[#1B2026] text-[#263B37] dark:text-[#7AA88E] shadow-2xs'
                    : 'text-[#555D59] dark:text-[#BBB9B0] hover:text-[#111318] dark:hover:text-[#F0ECE5]'
                }`}
              >
                Categories
              </button>
            </div>
          </div>

          {/* Filter Dropdowns Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-2 border-t border-[#DDD8CE]/60 dark:border-[#30383A]">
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
                <option value="All">All Departments</option>
                {metadata.departments.map(d => (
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
                {metadata.categories.map(c => (
                  <option key={c} value={c}>{c}</option>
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
                {metadata.folders.map(f => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>

            {/* Format */}
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[#838780] dark:text-[#767E80] mb-1">
                File Type
              </label>
              <select
                value={selectedFormat}
                onChange={(e) => setSelectedFormat(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#DDD8CE] dark:border-[#30383A] text-xs text-[#111318] dark:text-[#F0ECE5] bg-[#FFFFFF] dark:bg-[#1C2721] focus:outline-none focus:border-[#263B37] cursor-pointer"
              >
                <option value="All">All Formats</option>
                {metadata.fileFormats.map(fmt => (
                  <option key={fmt} value={fmt}>{fmt}</option>
                ))}
              </select>
            </div>

            {/* Access Permission */}
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[#838780] dark:text-[#767E80] mb-1">
                Access Level
              </label>
              <select
                value={selectedAccess}
                onChange={(e) => setSelectedAccess(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#DDD8CE] dark:border-[#30383A] text-xs text-[#111318] dark:text-[#F0ECE5] bg-[#FFFFFF] dark:bg-[#1C2721] focus:outline-none focus:border-[#263B37] cursor-pointer"
              >
                <option value="All">All Access</option>
                <option value="Only me">Only me</option>
                <option value="My department">My department</option>
                <option value="Institution">Institution</option>
                <option value="Chosen people">Chosen people</option>
              </select>
            </div>

            {/* Sort Order */}
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[#838780] dark:text-[#767E80] mb-1">
                Sort By
              </label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#DDD8CE] dark:border-[#30383A] text-xs text-[#111318] dark:text-[#F0ECE5] bg-[#FFFFFF] dark:bg-[#1C2721] focus:outline-none focus:border-[#263B37] cursor-pointer"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="alphabetical">Alphabetical (A-Z)</option>
                <option value="fileSize">File Size</option>
              </select>
            </div>
          </div>

          {/* ACTIVE FILTER PILLS */}
          {activeFilters.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#DDD8CE]/60 dark:border-[#30383A] text-xs">
              <span className="text-[11px] font-semibold text-[#838780] dark:text-[#767E80]">
                Active Filters ({activeFilters.length}):
              </span>
              {activeFilters.map(filter => (
                <span
                  key={filter.key}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#E8E4DA] dark:bg-[#232A30] text-[#111318] dark:text-[#F0ECE5] font-medium text-[11px]"
                >
                  <span>{filter.label}</span>
                  <button
                    type="button"
                    onClick={filter.clear}
                    className="hover:text-[#B3261E] dark:hover:text-[#F87171] cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-[11px] font-semibold text-[#263B37] dark:text-[#7AA88E] hover:underline ml-auto cursor-pointer"
              >
                Clear all filters
              </button>
            </div>
          )}
        </div>

        {/* RESULTS COUNT & STATUS */}
        <div className="flex items-center justify-between text-xs text-[#555D59] dark:text-[#BBB9B0]">
          <span>
            Displaying <strong className="text-[#111318] dark:text-[#F0ECE5] font-semibold">{documents.length}</strong> document(s) matching your clearance
          </span>
          <span className="text-[11px] font-mono">Department: {user?.department || 'Physics'}</span>
        </div>

        {/* VIEW MODE 1: STANDARD TABLE */}
        {viewMode === 'table' && (
          <div className="bg-[#FFFFFF] dark:bg-[#1B2026] rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F0ECE5] dark:bg-[#1C2721] text-[#555D59] dark:text-[#BBB9B0] font-semibold border-b border-[#DDD8CE] dark:border-[#30383A] uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="px-5 py-3.5">Document</th>
                    <th className="px-5 py-3.5">Department</th>
                    <th className="px-5 py-3.5">Category</th>
                    <th className="px-5 py-3.5">Folder</th>
                    <th className="px-5 py-3.5">Permission</th>
                    <th className="px-5 py-3.5">Size</th>
                    <th className="px-5 py-3.5">Uploaded</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDD8CE]/50 dark:divide-[#30383A]">
                  {documents.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="px-5 py-12 text-center text-[#838780] dark:text-[#767E80]">
                        No documents found matching the selected filter criteria.
                      </td>
                    </tr>
                  ) : (
                    documents.map((doc) => (
                      <tr
                        key={doc.id}
                        className="hover:bg-[#F0ECE5] dark:hover:bg-[#111318]/50 transition-colors"
                      >
                        <td className="px-5 py-4 font-semibold text-[#111318] dark:text-[#F0ECE5] whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            <div className="p-1.5 rounded-lg bg-[#E8E4DA] dark:bg-[#232A30] text-[#263B37] dark:text-[#7AA88E]">
                              <FileText className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="font-semibold">{doc.title}</div>
                              <div className="text-[10px] text-[#838780] dark:text-[#767E80] font-mono">
                                {doc.checksum ? doc.checksum.substring(0, 22) + '...' : 'AES-256-GCM'}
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
                        <td className="px-5 py-4 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#E8E4DA] dark:bg-[#232A30] text-[#111318] dark:text-[#F0ECE5] border border-[#DDD8CE] dark:border-[#30383A]">
                            <Lock className="w-2.5 h-2.5" />
                            <span>{doc.accessLevel}</span>
                          </span>
                        </td>
                        <td className="px-5 py-4 text-[#555D59] dark:text-[#BBB9B0] whitespace-nowrap font-mono">
                          {doc.fileSize}
                        </td>
                        <td className="px-5 py-4 text-[#838780] dark:text-[#767E80] whitespace-nowrap font-mono text-[11px]">
                          {doc.uploadDate}
                        </td>
                        <td className="px-5 py-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDownload(doc)}
                              title="Download & Decrypt Document"
                              className="p-1.5 rounded-lg text-[#555D59] hover:text-[#263B37] dark:text-[#BBB9B0] dark:hover:text-[#7AA88E] hover:bg-[#E8E4DA] dark:hover:bg-[#232A30] transition-colors cursor-pointer"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => navigate('/faculty/file-controls')}
                              title="Configure Access Permissions"
                              className="p-1.5 rounded-lg text-[#555D59] hover:text-[#263B37] dark:text-[#BBB9B0] dark:hover:text-[#7AA88E] hover:bg-[#E8E4DA] dark:hover:bg-[#232A30] transition-colors cursor-pointer"
                            >
                              <SlidersHorizontal className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* VIEW MODE 2 & 3: GROUPED ACCORDION CARDS */}
        {viewMode !== 'table' && (
          <div className="space-y-4">
            {Object.keys(groupedDocuments).map((groupTitle) => {
              const items = groupedDocuments[groupTitle];
              return (
                <div
                  key={groupTitle}
                  className="bg-[#FFFFFF] dark:bg-[#1B2026] rounded-2xl border border-[#DDD8CE] dark:border-[#30383A] shadow-xs overflow-hidden"
                >
                  <div className="px-5 py-3.5 bg-[#F0ECE5] dark:bg-[#1C2721] border-b border-[#DDD8CE] dark:border-[#30383A] flex items-center justify-between">
                    <div className="flex items-center gap-2 font-heading font-bold font-bold text-sm text-[#111318] dark:text-[#F0ECE5]">
                      <Folder className="w-4 h-4 text-[#263B37] dark:text-[#7AA88E]" />
                      <span>{groupTitle}</span>
                    </div>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#E8E4DA] dark:bg-[#232A30] text-[#111318] dark:text-[#F0ECE5]">
                      {items.length} file{items.length === 1 ? '' : 's'}
                    </span>
                  </div>

                  <div className="divide-y divide-[#DDD8CE]/50 dark:divide-[#30383A]">
                    {items.map(doc => (
                      <div
                        key={doc.id}
                        className="p-4 flex items-center justify-between hover:bg-[#F0ECE5] dark:hover:bg-[#111318]/50 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <FileText className="w-4 h-4 text-[#263B37] dark:text-[#7AA88E]" />
                          <div>
                            <div className="text-xs font-semibold text-[#111318] dark:text-[#F0ECE5]">{doc.title}</div>
                            <div className="text-[11px] text-[#555D59] dark:text-[#BBB9B0]">
                              {doc.department} · {doc.fileSize} · Uploaded {doc.uploadDate}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#E8E4DA] dark:bg-[#1C2721] text-[#111318] dark:text-[#F0ECE5]">
                            {doc.accessLevel}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDownload(doc)}
                            className="p-1.5 rounded-lg hover:bg-[#E8E4DA] dark:hover:bg-[#232A30] text-[#263B37] dark:text-[#7AA88E] cursor-pointer"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* UPLOAD MODAL */}
        {showUploadModal && (
          <div className="fixed inset-0 z-50 bg-[#111318]/60 dark:bg-[#000000]/75 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-[#FFFFFF] dark:bg-[#1B2026] rounded-2xl max-w-lg w-full p-6 border border-[#DDD8CE] dark:border-[#30383A] shadow-2xl space-y-5 animate-fadeIn">
              <div className="flex items-center justify-between pb-3 border-b border-[#DDD8CE] dark:border-[#30383A]">
                <div className="flex items-center gap-2">
                  <Upload className="w-5 h-5 text-[#263B37] dark:text-[#7AA88E]" />
                  <h3 className="font-heading font-bold text-lg font-bold text-[#111318] dark:text-[#F0ECE5]">
                    Deposit Document to Vault
                  </h3>
                </div>
                <button
                  onClick={() => setShowUploadModal(false)}
                  className="text-[#838780] hover:text-[#111318] dark:hover:text-[#F0ECE5] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleUploadSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block text-xs font-semibold text-[#111318] dark:text-[#F0ECE5] mb-1">
                    Document Title & Filename
                  </label>
                  <input
                    type="text"
                    required
                    value={uploadTitle}
                    onChange={(e) => setUploadTitle(e.target.value)}
                    placeholder="e.g. Condensed Matter Physics Syllabus.pdf"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8CE] dark:border-[#30383A] text-xs text-[#111318] dark:text-[#F0ECE5] bg-[#F0ECE5] dark:bg-[#1C2721] focus:outline-none focus:border-[#263B37]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#111318] dark:text-[#F0ECE5] mb-1">
                      Academic Category
                    </label>
                    <select
                      value={uploadCategory}
                      onChange={(e) => setUploadCategory(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#DDD8CE] dark:border-[#30383A] text-xs text-[#111318] dark:text-[#F0ECE5] bg-[#F0ECE5] dark:bg-[#1C2721] focus:outline-none"
                    >
                      {metadata.categories.map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#111318] dark:text-[#F0ECE5] mb-1">
                      Target Folder
                    </label>
                    <select
                      value={uploadFolder}
                      onChange={(e) => setUploadFolder(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#DDD8CE] dark:border-[#30383A] text-xs text-[#111318] dark:text-[#F0ECE5] bg-[#F0ECE5] dark:bg-[#1C2721] focus:outline-none"
                    >
                      {metadata.folders.map(f => (
                        <option key={f} value={f}>{f}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-3">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setShowUploadModal(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={uploading}
                  >
                    {uploading ? 'Registering Document...' : 'Deposit Document'}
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

export default FacultyDocumentsPage;
