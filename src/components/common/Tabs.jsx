/**
 * ACCESSIBLE TAB GROUP PRIMITIVE
 * Supports keyboard Left/Right navigation and 'pill' | 'underline' variants.
 */

import React from 'react';
import { cn } from '../../lib/utils.js';

export function Tabs({
  tabs = [], // [{ id, label, count?, icon?: Component }]
  activeTab,
  onChange,
  variant = 'underline', // 'underline' | 'pill'
  ariaLabel = 'Section tabs',
  className = '',
}) {
  const handleKeyDown = (e, idx) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      onChange?.(tabs[(idx + 1) % tabs.length]?.id);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onChange?.(tabs[(idx - 1 + tabs.length) % tabs.length]?.id);
    }
  };

  if (variant === 'pill') {
    return (
      <div
        role="tablist"
        aria-label={ariaLabel}
        className={cn(
          'inline-flex flex-wrap items-center gap-1 p-1 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface-alt)]',
          className
        )}
      >
        {tabs.map((tab, idx) => {
          const selected = tab.id === activeTab;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => onChange?.(tab.id)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ws-accent)]',
                selected
                  ? 'bg-[var(--ws-surface)] text-[var(--ws-text)] shadow-2xs border border-[var(--ws-border)]'
                  : 'text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]'
              )}
            >
              {Icon && <Icon className="w-3.5 h-3.5" />}
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className="font-mono text-[10px] opacity-75">({tab.count})</span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn('flex items-center gap-2 border-b border-[var(--ws-border)] overflow-x-auto', className)}
    >
      {tabs.map((tab, idx) => {
        const selected = tab.id === activeTab;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange?.(tab.id)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={cn(
              'inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ws-accent)]',
              selected
                ? 'border-[var(--ws-accent)] text-[var(--ws-text)]'
                : 'border-transparent text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]'
            )}
          >
            {Icon && <Icon className="w-3.5 h-3.5" />}
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span className="font-mono text-[10px] opacity-75">({tab.count})</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default Tabs;
