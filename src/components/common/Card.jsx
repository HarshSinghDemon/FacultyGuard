/**
 * REUSABLE CARD PRIMITIVES
 * Supports 'default', 'subtle', and 'executive' variants across Admin/Faculty Light & Dark modes.
 */

import React from 'react';
import { cn } from '../../lib/utils.js';

export function Card({
  children,
  variant = 'default', // 'default' | 'subtle' | 'executive'
  className = '',
  ...props
}) {
  const styles = {
    default: 'bg-[var(--ws-surface)] border border-[var(--ws-border)] text-[var(--ws-text)] shadow-2xs',
    subtle: 'bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] text-[var(--ws-text)]',
    executive: 'bg-[#252D22] border border-[#384333] text-[#F6F1E8]',
  };

  return (
    <div
      className={cn('rounded-2xl transition-colors', styles[variant] || styles.default, className)}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className = '', ...props }) {
  return (
    <div className={cn('px-6 pt-5 pb-3 flex items-start justify-between gap-4', className)} {...props}>
      {children}
    </div>
  );
}

export function CardTitle({ children, className = '', ...props }) {
  return (
    <h3 className={cn('font-editorial text-xl font-medium tracking-tight text-[var(--ws-text)]', className)} {...props}>
      {children}
    </h3>
  );
}

export function CardDescription({ children, className = '', ...props }) {
  return (
    <p className={cn('text-xs text-[var(--ws-text-secondary)] leading-relaxed', className)} {...props}>
      {children}
    </p>
  );
}

export function CardContent({ children, className = '', ...props }) {
  return (
    <div className={cn('px-6 pb-6', className)} {...props}>
      {children}
    </div>
  );
}

export function CardFooter({ children, className = '', ...props }) {
  return (
    <div className={cn('px-6 py-4 border-t border-[var(--ws-border)] flex items-center justify-between gap-3', className)} {...props}>
      {children}
    </div>
  );
}

export default Card;
