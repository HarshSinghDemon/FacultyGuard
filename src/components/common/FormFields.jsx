/**
 * SHARED ACCESSIBLE FORM PRIMITIVES
 * Input, Select, Textarea, and SearchField bound to workspace CSS tokens.
 */

import React from 'react';
import { Search } from 'lucide-react';
import { InputClearWithDissolve } from '../transitions/index.jsx';
import { cn } from '../../lib/utils.js';

const baseFieldClass =
  'w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] px-3.5 py-2.5 text-sm text-[var(--ws-text)] placeholder:text-[var(--ws-text-muted)] focus:outline-none focus:border-[var(--ws-accent)] focus:ring-2 focus:ring-[var(--ws-accent)]/20 disabled:bg-[var(--ws-disabled-bg)] disabled:text-[var(--ws-disabled-fg)] disabled:cursor-not-allowed transition-colors';

export function Input({
  id,
  label,
  hint,
  error,
  className = '',
  inputClassName = '',
  ...props
}) {
  const errorId = error && id ? `${id}-error` : undefined;
  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <label htmlFor={id} className="block text-xs font-medium text-[var(--ws-text)]">
          {label}
        </label>
      )}
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={errorId}
        className={cn(
          baseFieldClass,
          error && 'border-[#C96A4B] focus:border-[#C96A4B] focus:ring-[#C96A4B]/20',
          inputClassName
        )}
        {...props}
      />
      {error ? (
        <p id={errorId} className="text-[11px] font-medium text-[var(--status-alert-text)]">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[11px] text-[var(--ws-text-muted)]">{hint}</p>
      ) : null}
    </div>
  );
}

export function Select({
  id,
  label,
  error,
  children,
  className = '',
  selectClassName = '',
  ...props
}) {
  const errorId = error && id ? `${id}-error` : undefined;
  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <label htmlFor={id} className="block text-xs font-medium text-[var(--ws-text)]">
          {label}
        </label>
      )}
      <select
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={errorId}
        className={cn(baseFieldClass, 'py-2 text-xs sm:text-sm', selectClassName)}
        {...props}
      >
        {children}
      </select>
      {error && (
        <p id={errorId} className="text-[11px] font-medium text-[var(--status-alert-text)]">
          {error}
        </p>
      )}
    </div>
  );
}

export function Textarea({ id, label, error, className = '', rows = 3, ...props }) {
  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <label htmlFor={id} className="block text-xs font-medium text-[var(--ws-text)]">
          {label}
        </label>
      )}
      <textarea
        id={id}
        rows={rows}
        aria-invalid={Boolean(error)}
        className={cn(baseFieldClass, 'resize-y')}
        {...props}
      />
      {error && (
        <p className="text-[11px] font-medium text-[var(--status-alert-text)]">{error}</p>
      )}
    </div>
  );
}

export function SearchField({ value, onChange, onClear, placeholder = 'Search...', className = '' }) {
  return (
    <div className={cn('relative flex items-center w-full', className)}>
      <Search className="w-4 h-4 text-[var(--ws-text-muted)] absolute left-3 pointer-events-none z-10" />
      <InputClearWithDissolve
        value={value}
        onChange={onChange}
        onClear={onClear}
        placeholder={placeholder}
        inputClassName="pl-9 bg-[var(--ws-surface)] text-[var(--ws-text)] border-[var(--ws-border)] placeholder:text-[var(--ws-text-muted)]"
      />
    </div>
  );
}
