/**
 * DATA TABLE & PAGINATION PRIMITIVES
 * Structured executive table layout + accessible Pagination bar.
 */

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/utils.js';

export function DataTable({
  columns = [],
  rows = [],
  rowKey = (row, idx) => row.id ?? idx,
  loading = false,
  emptyState = null,
  onRowClick = null,
  className = '',
}) {
  if (loading) {
    return (
      <div
        className={cn(
          'rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)] p-6 space-y-3',
          className
        )}
      >
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-10 rounded-lg bg-[var(--ws-surface-alt)] animate-pulse" />
        ))}
      </div>
    );
  }

  if (!rows || rows.length === 0) {
    return (
      <div
        className={cn(
          'rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)] overflow-hidden',
          className
        )}
      >
        {emptyState || (
          <div className="p-10 text-center text-xs text-[var(--ws-text-secondary)]">
            No records available.
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={cn(
        'rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)] overflow-hidden',
        className
      )}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[var(--ws-border)] bg-[var(--ws-surface-alt)] text-[11px] uppercase tracking-wider text-[var(--ws-text-secondary)]">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    'py-3 px-4 first:pl-5 last:pr-5 font-semibold whitespace-nowrap',
                    col.align === 'right' && 'text-right',
                    col.headerClassName
                  )}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--ws-border)] text-sm">
            {rows.map((row, rIdx) => (
              <tr
                key={rowKey(row, rIdx)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn(
                  'transition-colors hover:bg-[var(--ws-surface-alt)]/75',
                  onRowClick && 'cursor-pointer'
                )}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn(
                      'py-3.5 px-4 first:pl-5 last:pr-5 text-[var(--ws-text)]',
                      col.align === 'right' && 'text-right',
                      col.cellClassName
                    )}
                  >
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function Pagination({
  page = 1,
  totalPages = 1,
  totalItems = 0,
  pageSize = 20,
  onPageChange,
  className = '',
}) {
  if (totalItems === 0 && totalPages <= 1) return null;

  const safeTotalPages = Math.max(1, totalPages);
  const start = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);

  return (
    <div
      className={cn(
        'flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1 pt-2 text-xs text-[var(--ws-text-secondary)]',
        className
      )}
    >
      <div>
        Showing <span className="font-medium text-[var(--ws-text)] tabular-nums">{start}</span>–
        <span className="font-medium text-[var(--ws-text)] tabular-nums">{end}</span> of{' '}
        <span className="font-medium text-[var(--ws-text)] tabular-nums">{totalItems}</span>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange?.(page - 1)}
          aria-label="Previous page"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface)] text-[var(--ws-text)] disabled:opacity-45 disabled:cursor-not-allowed hover:bg-[var(--ws-surface-alt)] cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Previous</span>
        </button>

        <span className="px-2.5 font-mono text-[11px] text-[var(--ws-text)] tabular-nums">
          {page} / {safeTotalPages}
        </span>

        <button
          type="button"
          disabled={page >= safeTotalPages}
          onClick={() => onPageChange?.(page + 1)}
          aria-label="Next page"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface)] text-[var(--ws-text)] disabled:opacity-45 disabled:cursor-not-allowed hover:bg-[var(--ws-surface-alt)] cursor-pointer"
        >
          <span>Next</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
