/**
 * PERSISTENT THEME TOGGLE — Accessible Light / Dark Switch
 * Uses Transitions.dev IconSwap and adapts seamlessly across Admin, Faculty, and Public surfaces.
 */

import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext.jsx';
import { IconSwap } from '../transitions/index.jsx';
import { cn } from '../../lib/utils.js';

export function ThemeToggle({ variant = 'icon', className = '' }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  if (variant === 'pill') {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        aria-pressed={isDark}
        className={cn(
          'inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] text-xs font-medium text-[var(--ws-text)] hover:border-[var(--ws-accent)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ws-accent)]',
          className
        )}
      >
        <IconSwap
          state={isDark ? 'b' : 'a'}
          iconA={<Sun className="w-3.5 h-3.5 text-[var(--color-terracotta)]" />}
          iconB={<Moon className="w-3.5 h-3.5 text-[var(--bg-sand)]" />}
        />
        <span>{isDark ? 'Dark mode' : 'Light mode'}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={isDark}
      className={cn(
        'w-9 h-9 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] hover:border-[var(--ws-accent)] inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ws-accent)]',
        className
      )}
    >
      <IconSwap
        state={isDark ? 'b' : 'a'}
        iconA={<Sun className="w-4 h-4 text-[#B47228]" />}
        iconB={<Moon className="w-4 h-4 text-[#E8D2B5]" />}
      />
    </button>
  );
}

export default ThemeToggle;
