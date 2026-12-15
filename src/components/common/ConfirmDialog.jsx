/**
 * CONFIRMATION DIALOG PRIMITIVE
 * Accessible modal dialog for sensitive or destructive actions with Escape/backdrop support.
 */

import React, { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { Button } from './Button.jsx';

export function ConfirmDialog({
  isOpen,
  title = 'Confirm action',
  description = '',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger', // 'danger' | 'primary'
  loading = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === 'Escape' && !loading) onCancel?.();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, loading, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141812]/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fg-confirm-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-[var(--ws-surface)] border border-[var(--ws-border)] shadow-xl p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                variant === 'danger'
                  ? 'bg-[var(--status-alert-bg)] text-[var(--status-alert-text)]'
                  : 'bg-[var(--ws-accent-soft)] text-[var(--ws-accent)]'
              }`}
            >
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div className="space-y-1">
              <h3 id="fg-confirm-title" className="font-editorial text-xl font-medium text-[var(--ws-text)]">
                {title}
              </h3>
              {description && (
                <p className="text-xs text-[var(--ws-text-secondary)] leading-relaxed">{description}</p>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            aria-label="Close dialog"
            className="p-1 rounded-lg text-[var(--ws-text-muted)] hover:text-[var(--ws-text)] hover:bg-[var(--ws-surface-alt)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button variant="secondary" size="small" disabled={loading} onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button
            variant={variant === 'danger' ? 'accent' : 'primary'}
            size="small"
            disabled={loading}
            onClick={onConfirm}
          >
            {loading ? 'Processing...' : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmDialog;
