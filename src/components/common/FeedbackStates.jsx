/**
 * SHARED FEEDBACK, SKELETON, AVATAR & BREADCRUMB PRIMITIVES
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { cn } from '../../lib/utils.js';

export function EmptyState({
  illustration = null,
  icon: Icon = null,
  title = 'Nothing here yet',
  description = '',
  action = null,
  className = '',
}) {
  return (
    <div className={cn('p-10 text-center space-y-3', className)}>
      {illustration ? (
        <div className="flex justify-center">{illustration}</div>
      ) : Icon ? (
        <div className="w-10 h-10 rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] text-[var(--ws-text-muted)] flex items-center justify-center mx-auto">
          <Icon className="w-5 h-5" />
        </div>
      ) : null}
      <div className="space-y-1">
        <div className="text-sm font-semibold text-[var(--ws-text)]">{title}</div>
        {description && (
          <p className="text-xs text-[var(--ws-text-secondary)] max-w-md mx-auto leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {action && <div className="pt-1 flex justify-center">{action}</div>}
    </div>
  );
}

export function Skeleton({ className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={cn('rounded-lg bg-[var(--ws-surface-subtle)] animate-pulse motion-reduce:animate-none', className)}
    />
  );
}

export function ErrorState({
  title = 'Could not load records',
  message = 'An unexpected issue prevented loading this section.',
  onRetry = null,
  className = '',
}) {
  return (
    <div
      role="alert"
      className={cn(
        'rounded-2xl border border-[var(--status-alert-border)] bg-[var(--status-alert-bg)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4',
        className
      )}
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="w-4 h-4 text-[var(--status-alert-text)] mt-0.5 flex-shrink-0" />
        <div className="space-y-0.5">
          <div className="text-sm font-semibold text-[var(--status-alert-text)]">{title}</div>
          <p className="text-xs text-[var(--ws-text-secondary)]">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--ws-surface)] border border-[var(--ws-border)] text-xs font-medium text-[var(--ws-text)] hover:bg-[var(--ws-surface-alt)] cursor-pointer flex-shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Retry</span>
        </button>
      )}
    </div>
  );
}

export function Avatar({ name = '', src = null, size = 'md', className = '' }) {
  const initials =
    name
      .split(' ')
      .filter(Boolean)
      .map((n) => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'FG';

  const sizeMap = {
    sm: 'w-7 h-7 text-[11px]',
    md: 'w-9 h-9 text-xs',
    lg: 'w-12 h-12 text-sm',
  };

  if (src) {
    return (
      <img
        src={src}
        alt={name || 'User avatar'}
        className={cn('rounded-full object-cover border border-[var(--ws-border)]', sizeMap[size] || sizeMap.md, className)}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={cn(
        'rounded-full bg-[var(--ws-accent-soft)] text-[var(--status-safe-text)] font-semibold flex items-center justify-center flex-shrink-0',
        sizeMap[size] || sizeMap.md,
        className
      )}
    >
      {initials}
    </div>
  );
}

export function Breadcrumbs({ rootLabel = 'Workspace', rootTo = null, items = [], className = '' }) {
  return (
    <nav aria-label="Breadcrumb" className={cn('flex items-center gap-2 text-xs text-[var(--ws-text-secondary)] truncate', className)}>
      {rootTo ? (
        <Link to={rootTo} className="font-medium text-[var(--ws-text)] hover:underline truncate">
          {rootLabel}
        </Link>
      ) : (
        <span className="font-medium text-[var(--ws-text)] truncate">{rootLabel}</span>
      )}
      {items.map((item, idx) => {
        const label = typeof item === 'string' ? item : item.label;
        const to = typeof item === 'object' ? item.to : null;
        const isLast = idx === items.length - 1;
        return (
          <React.Fragment key={idx}>
            <span className="text-[var(--ws-text-muted)]" aria-hidden="true">/</span>
            {to && !isLast ? (
              <Link to={to} className="hover:underline truncate">
                {label}
              </Link>
            ) : (
              <span className={cn(isLast && 'text-[var(--ws-text)] font-medium', 'truncate')}>
                {label}
              </span>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}
