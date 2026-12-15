/**
 * FACULTY GUARD BUTTON COMPONENT
 * Workspace & Theme-aware via CSS semantic variables (--ws-accent, --ws-surface, --ws-border, etc.).
 */

import React from 'react';

export function Button({
  children,
  variant = 'primary', // 'primary' | 'secondary' | 'accent' | 'executive' | 'sand' | 'outline' | 'dangerOutline' | 'ghost' | 'disabled'
  size = 'default',   // 'small' | 'default' | 'large'
  disabled = false,
  className = '',
  onClick,
  type = 'button',
  ...props
}) {
  const sizeStyles = {
    small: 'px-3 py-1.5 text-xs font-medium rounded-lg',
    default: 'px-4 py-2 text-xs sm:text-sm font-medium rounded-lg',
    large: 'px-5 py-2.5 text-sm font-medium rounded-xl',
  };

  const variantStyles = {
    primary:
      'bg-[var(--ws-accent)] text-[var(--ws-accent-fg)] hover:bg-[var(--ws-accent-hover)] border border-transparent shadow-2xs',
    secondary:
      'bg-[var(--ws-surface)] text-[var(--ws-text)] border border-[var(--ws-border)] hover:bg-[var(--ws-surface-alt)] hover:border-[var(--ws-border-strong)] shadow-2xs',
    accent:
      'bg-[#C96A4B] text-white hover:bg-[#B45A3D] border border-transparent shadow-2xs',
    executive:
      'bg-[#252D22] text-[#F6F1E8] hover:bg-[#313B2D] border border-[#384333] shadow-2xs',
    sand:
      'bg-[#E8D2B5] text-[#2C2D22] hover:bg-[#DEC29E] border border-[#D4B892] shadow-2xs',
    outline:
      'bg-transparent text-[var(--ws-accent)] border border-[var(--ws-accent)]/40 hover:bg-[var(--ws-accent-soft)] hover:border-[var(--ws-accent)]',
    dangerOutline:
      'bg-transparent text-[var(--status-alert-text)] border border-[var(--status-alert-border)] hover:bg-[var(--status-alert-bg)]',
    ghost:
      'bg-transparent text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] hover:bg-[var(--ws-surface-subtle)]',
    disabled:
      'bg-[var(--ws-disabled-bg)] text-[var(--ws-disabled-fg)] border border-transparent cursor-not-allowed shadow-none',
  };

  const effectiveVariant = disabled ? 'disabled' : variant;

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ws-accent)]/35 cursor-pointer disabled:cursor-not-allowed ${sizeStyles[size] || sizeStyles.default} ${variantStyles[effectiveVariant] || variantStyles.primary} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export default Button;
