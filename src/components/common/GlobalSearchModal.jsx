/**
 * GLOBAL SEARCH MODAL (Ctrl+K / Cmd+K) — Theme C
 */

import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, FileText, User, Building2, Loader2, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { DocumentSearchIllustration } from '../threeui/OriginalIllustrations.tsx';
import { apiClient } from '../../shared/api/client.js';
import { useAuthStore } from '../../shared/store/authStore.js';

export function GlobalSearchModal({ isOpen, onClose }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ documents: [], faculty: [], departments: [], alerts: [] });
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery('');
      setResults({ documents: [], faculty: [], departments: [], alerts: [] });
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isOpen) {
          onClose();
        } else {
          window.dispatchEvent(new CustomEvent('open-global-search'));
        }
      } else if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!query.trim()) {
      setResults({ documents: [], faculty: [], departments: [], alerts: [] });
      setLoading(false);
      return;
    }

    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await apiClient.get(`/search?q=${encodeURIComponent(query.trim())}`);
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
  }, [query]);

  const handleSelect = (url) => {
    onClose();
    if (url) navigate(url);
  };

  const totalResults =
    results.documents.length +
    results.faculty.length +
    results.departments.length +
    results.alerts.length;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 pb-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#353528]/35 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -6 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="relative w-full max-w-2xl bg-[#FFFCF6] rounded-2xl border border-[#E5DDD0] shadow-xl overflow-hidden flex flex-col z-10"
          >
            <div className="flex items-center px-4 py-3.5 border-b border-[#E5DDD0] gap-3 bg-[#F9F6EF]">
              <Search className="w-4 h-4 text-[#928A79] flex-shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search documents, departments, or people"
                className="w-full bg-transparent text-sm text-[#353528] placeholder-[#928A79] focus:outline-none"
              />
              {loading && <Loader2 className="w-4 h-4 text-[#68744E] animate-spin flex-shrink-0" />}
              {query && !loading && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="p-1 rounded-md text-[#928A79] hover:text-[#353528] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <span className="hidden sm:inline-block px-2 py-0.5 rounded border border-[#E5DDD0] bg-[#FFFFFF] text-[10px] text-[#928A79] font-mono select-none">
                ESC
              </span>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-4 space-y-4">
              {!query && (
                <div className="py-8 text-center space-y-1.5">
                  <p className="text-sm font-medium text-[#353528]">Search your workspace</p>
                  <p className="text-xs text-[#716F5C] max-w-sm mx-auto">
                    Find documents by title, category, folder, or department.
                  </p>
                </div>
              )}

              {query && !loading && totalResults === 0 && (
                <div className="py-8 text-center space-y-2">
                  <DocumentSearchIllustration />
                  <p className="text-sm font-medium text-[#353528]">No matching records</p>
                  <p className="text-xs text-[#716F5C]">
                    Nothing matched &ldquo;{query}&rdquo; in your authorized workspace.
                  </p>
                </div>
              )}

              {results.documents.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-xs font-medium text-[#928A79] px-2 block">
                    Documents ({results.documents.length})
                  </span>
                  {results.documents.map((doc) => (
                    <div
                      key={doc.id}
                      onClick={() =>
                        handleSelect(
                          isAdmin
                            ? `/admin/documents?q=${encodeURIComponent(doc.title)}`
                            : `/faculty/documents?q=${encodeURIComponent(doc.title)}`
                        )
                      }
                      className="group flex items-center justify-between p-2.5 rounded-xl hover:bg-[#F9F6EF] border border-transparent hover:border-[#E5DDD0] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-[#E9EBDD] text-[#68744E] flex items-center justify-center flex-shrink-0">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-[#353528] truncate">
                            {doc.title}
                          </div>
                          <div className="text-xs text-[#716F5C] flex items-center gap-1.5 truncate">
                            <span>{doc.department}</span>
                            <span>·</span>
                            <span>{doc.category}</span>
                            {doc.folder && (
                              <>
                                <span>·</span>
                                <span className="text-[#928A79]">{doc.folder}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-[#F9F6EF] border border-[#E5DDD0] text-[#716F5C]">
                          {doc.fileFormat || 'FILE'}
                        </span>
                        <ArrowRight className="w-4 h-4 text-[#928A79] group-hover:text-[#68744E]" />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {isAdmin && results.faculty.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-[#E5DDD0]">
                  <span className="text-xs font-medium text-[#928A79] px-2 block">
                    People ({results.faculty.length})
                  </span>
                  {results.faculty.map((f) => (
                    <div
                      key={f.id}
                      onClick={() => handleSelect('/admin/users')}
                      className="flex items-center justify-between p-2.5 rounded-xl hover:bg-[#F9F6EF] border border-transparent hover:border-[#E5DDD0] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-[#E9EBDD] text-[#445B3C] flex items-center justify-center font-medium text-xs flex-shrink-0">
                          {f.avatar || f.name?.charAt(0) || 'F'}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-[#353528] truncate">{f.name}</div>
                          <div className="text-xs text-[#716F5C]">
                            {f.department} · {f.email}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-[#F9F6EF] border border-[#E5DDD0] text-[#716F5C] capitalize">
                        {f.role}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {results.departments.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-[#E5DDD0]">
                  <span className="text-xs font-medium text-[#928A79] px-2 block">
                    Departments ({results.departments.length})
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {results.departments.map((dept) => (
                      <div
                        key={dept.name}
                        onClick={() =>
                          handleSelect(
                            isAdmin
                              ? `/admin/documents?dept=${encodeURIComponent(dept.name)}`
                              : `/faculty/documents?dept=${encodeURIComponent(dept.name)}`
                          )
                        }
                        className="p-3 rounded-xl bg-[#F9F6EF] border border-[#E5DDD0] hover:border-[#68744E] transition-colors cursor-pointer flex items-center justify-between"
                      >
                        <div className="flex items-center gap-2 truncate">
                          <Building2 className="w-4 h-4 text-[#68744E] flex-shrink-0" />
                          <span className="text-xs font-medium text-[#353528] truncate">{dept.name}</span>
                        </div>
                        <span className="text-[11px] text-[#928A79] flex-shrink-0">
                          {dept.documentCount} files
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="px-4 py-2.5 bg-[#F9F6EF] border-t border-[#E5DDD0] flex items-center justify-between text-[11px] text-[#928A79]">
              <div className="flex items-center gap-3">
                <span>Press ESC to close</span>
              </div>
              <span>Department permissions enforced</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export default GlobalSearchModal;
