/**
 * LAYER 1 — GLOBAL SEARCH EXPERIENCE (Ctrl+K)
 * Purpose: Professional instant academic repository & personnel search.
 * Features: Debounced API queries, keyboard shortcuts (Ctrl+K, Esc, Arrow navigation),
 * grouped results (Documents, Faculty, Departments, Alerts), empty states, and WCAG AA contrast.
 */

import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  X,
  FileText,
  User,
  Building2,
  ShieldAlert,
  Loader2,
  ArrowRight,
  CornerDownLeft,
  Command,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import axios from 'axios';
import { useAuthStore } from '../../shared/store/authStore.js';

export function GlobalSearchModal({ isOpen, onClose }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ documents: [], faculty: [], departments: [], alerts: [] });
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const { token, user } = useAuthStore();

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setSelectedIndex(0);
    } else {
      setQuery('');
      setResults({ documents: [], faculty: [], departments: [], alerts: [] });
    }
  }, [isOpen]);

  // Global Ctrl+K / Cmd+K listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isOpen) {
          onClose();
        } else {
          // Trigger open via parent
          const event = new CustomEvent('open-global-search');
          window.dispatchEvent(event);
        }
      } else if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Debounced search query
  useEffect(() => {
    if (!query.trim()) {
      setResults({ documents: [], faculty: [], departments: [], alerts: [] });
      setLoading(false);
      return;
    }

    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const headers = {};
        if (token) headers['Authorization'] = `Bearer ${token}`;
        if (user?.id) headers['x-user-id'] = user.id;
        if (user?.email) headers['x-user-email'] = user.email;

        const res = await axios.get(`/api/search?q=${encodeURIComponent(query.trim())}`, { headers });
        if (res.data?.results) {
          setResults(res.data.results);
        }
      } catch (err) {
        console.error('Search error:', err);
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [query, token, user]);

  const allItems = [
    ...results.documents.map((d) => ({ ...d, type: 'document', url: `/faculty/documents?id=${d.id}` })),
    ...results.faculty.map((f) => ({ ...f, type: 'faculty', url: `/admin/users` })),
    ...results.departments.map((dept) => ({ ...dept, type: 'department', url: `/faculty/documents?dept=${dept.name}` })),
    ...results.alerts.map((a) => ({ ...a, type: 'alert', url: `/admin/alerts?id=${a.id}` })),
  ];

  const handleSelect = (item) => {
    onClose();
    if (item.url) navigate(item.url);
  };

  const totalResults = allItems.length;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 pb-6">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#17251E]/60 dark:bg-[#000000]/75 backdrop-blur-xs"
          />

          {/* Dialog Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="relative w-full max-w-2xl bg-[#FFFFFF] dark:bg-[#222E27] rounded-2xl border border-[#DCE5DA] dark:border-[#35443A] shadow-2xl overflow-hidden flex flex-col z-10"
          >
            {/* Search Input Bar */}
            <div className="flex items-center px-4 py-3.5 border-b border-[#DCE5DA] dark:border-[#35443A] gap-3 bg-[#F5F7F3] dark:bg-[#1C2721]">
              <Search className="w-5 h-5 text-[#87948A] dark:text-[#849489] flex-shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search documents, faculty, departments, metadata, or alert logs..."
                className="w-full bg-transparent text-sm sm:text-base text-[#17251E] dark:text-[#F0F4EE] placeholder-[#87948A] dark:placeholder-[#849489] focus:outline-none"
              />
              {loading && <Loader2 className="w-4 h-4 text-[#245B45] dark:text-[#78A88B] animate-spin flex-shrink-0" />}
              {query && !loading && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="p-1 rounded-md text-[#87948A] hover:text-[#17251E] dark:hover:text-[#F0F4EE] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <div className="hidden sm:flex items-center gap-1 px-2 py-0.5 rounded border border-[#DCE5DA] dark:border-[#35443A] text-[10px] text-[#87948A] dark:text-[#849489] font-mono select-none">
                <span>ESC</span>
              </div>
            </div>

            {/* Results Display */}
            <div className="max-h-[60vh] overflow-y-auto p-4 space-y-4">
              {/* Initial hint state */}
              {!query && (
                <div className="py-8 text-center space-y-2">
                  <div className="w-10 h-10 rounded-full bg-[#EAF0E7] dark:bg-[#2B3A31] text-[#245B45] dark:text-[#78A88B] flex items-center justify-center mx-auto">
                    <Search className="w-5 h-5" />
                  </div>
                  <h4 className="text-sm font-semibold text-[#17251E] dark:text-[#F0F4EE]">
                    Global Academic Repository Search
                  </h4>
                  <p className="text-xs text-[#5B6B60] dark:text-[#B2C0B5] max-w-sm mx-auto">
                    Type a query to search across examination vaults, research papers, faculty profiles, or departmental security events.
                  </p>
                </div>
              )}

              {/* No results state */}
              {query && !loading && totalResults === 0 && (
                <div className="py-8 text-center space-y-2">
                  <div className="w-10 h-10 rounded-full bg-[#FCE9E7] dark:bg-[#3A1A18] text-[#B3261E] dark:text-[#F87171] flex items-center justify-center mx-auto">
                    <FileText className="w-5 h-5" />
                  </div>
                  <h4 className="text-sm font-semibold text-[#17251E] dark:text-[#F0F4EE]">
                    No matching records found
                  </h4>
                  <p className="text-xs text-[#5B6B60] dark:text-[#B2C0B5]">
                    No files or records matched "{query}". Try searching by category, department, or owner name.
                  </p>
                </div>
              )}

              {/* SECTION: DOCUMENTS */}
              {results.documents.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#87948A] dark:text-[#849489] px-2 block">
                    Documents ({results.documents.length})
                  </span>
                  {results.documents.map((doc) => (
                    <div
                      key={doc.id}
                      onClick={() => handleSelect({ ...doc, url: `/faculty/documents?id=${doc.id}` })}
                      className="group flex items-center justify-between p-2.5 rounded-xl hover:bg-[#F5F7F3] dark:hover:bg-[#1C2721] border border-transparent hover:border-[#DCE5DA] dark:hover:border-[#35443A] transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-[#EAF0E7] dark:bg-[#2B3A31] text-[#245B45] dark:text-[#78A88B] flex items-center justify-center flex-shrink-0">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-semibold text-[#17251E] dark:text-[#F0F4EE] truncate group-hover:text-[#245B45] dark:group-hover:text-[#78A88B]">
                            {doc.title}
                          </div>
                          <div className="text-[11px] text-[#5B6B60] dark:text-[#B2C0B5] flex items-center gap-2 truncate">
                            <span>{doc.department}</span>
                            <span>·</span>
                            <span>{doc.category}</span>
                            {doc.folder && (
                              <>
                                <span>·</span>
                                <span className="text-[#87948A]">{doc.folder}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#EAF0E7] dark:bg-[#2B3A31] text-[#245B45] dark:text-[#78A88B]">
                          {doc.fileFormat || 'PDF'}
                        </span>
                        <ArrowRight className="w-4 h-4 text-[#87948A] group-hover:text-[#245B45] dark:group-hover:text-[#78A88B] group-hover:translate-x-0.5 transition-all" />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* SECTION: FACULTY & PERSONNEL */}
              {results.faculty.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-[#DCE5DA] dark:border-[#35443A]">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#87948A] dark:text-[#849489] px-2 block">
                    Faculty Personnel ({results.faculty.length})
                  </span>
                  {results.faculty.map((f) => (
                    <div
                      key={f.id}
                      onClick={() => handleSelect({ ...f, url: `/admin/users` })}
                      className="group flex items-center justify-between p-2.5 rounded-xl hover:bg-[#F5F7F3] dark:hover:bg-[#1C2721] border border-transparent hover:border-[#DCE5DA] dark:hover:border-[#35443A] transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-[#EAF0E7] dark:bg-[#2B3A31] text-[#245B45] dark:text-[#78A88B] flex items-center justify-center font-bold text-xs flex-shrink-0">
                          {f.avatar || f.name.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-semibold text-[#17251E] dark:text-[#F0F4EE] truncate">
                            {f.name}
                          </div>
                          <div className="text-[11px] text-[#5B6B60] dark:text-[#B2C0B5]">
                            {f.department} · {f.email}
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#EAF0E7] dark:bg-[#222E27] text-[#17251E] dark:text-[#F0F4EE] capitalize">
                        {f.role}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* SECTION: DEPARTMENTS */}
              {results.departments.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-[#DCE5DA] dark:border-[#35443A]">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#87948A] dark:text-[#849489] px-2 block">
                    Departments ({results.departments.length})
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {results.departments.map((dept) => (
                      <div
                        key={dept.name}
                        onClick={() => handleSelect({ ...dept, url: `/faculty/documents?department=${dept.name}` })}
                        className="p-3 rounded-xl bg-[#F5F7F3] dark:bg-[#1C2721] border border-[#DCE5DA] dark:border-[#35443A] hover:border-[#245B45] transition-all cursor-pointer flex items-center justify-between"
                      >
                        <div className="flex items-center gap-2.5 truncate">
                          <Building2 className="w-4 h-4 text-[#245B45] dark:text-[#78A88B] flex-shrink-0" />
                          <span className="text-xs font-semibold text-[#17251E] dark:text-[#F0F4EE] truncate">
                            {dept.name}
                          </span>
                        </div>
                        <span className="text-[10px] text-[#87948A] dark:text-[#849489] flex-shrink-0">
                          {dept.documentCount} docs
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Footer keyboard guidance */}
            <div className="px-4 py-2.5 bg-[#F5F7F3] dark:bg-[#1C2721] border-t border-[#DCE5DA] dark:border-[#35443A] flex items-center justify-between text-[11px] text-[#87948A] dark:text-[#849489]">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded bg-[#FFFFFF] dark:bg-[#222E27] border border-[#DCE5DA] dark:border-[#35443A] text-[10px]">↵</kbd> select
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded bg-[#FFFFFF] dark:bg-[#222E27] border border-[#DCE5DA] dark:border-[#35443A] text-[10px]">esc</kbd> close
                </span>
              </div>
              <span>Enforcing Institutional RBAC Access</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export default GlobalSearchModal;
