/**
 * THEME TOGGLE BUTTON — FACULTY GUARD
 * Tactile micro-interaction switch between Light Mode (Default) and Dark Mode.
 * Powered by Transitions.dev IconSwap & Toggle primitives.
 * Mandatory 5-Brand Color System:
 * Linen (#F0ECE5), Obsidian (#111318), Gold (#C7A86B), Deep Green (#263B37), Sage (#7AA88E).
 */

import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext.jsx';
import { IconSwap } from '../transitions/index.jsx';

export function ThemeToggle({ className = '', variant = 'pill' }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  if (variant === 'icon') {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
        title={`Active: ${isDark ? 'Dark Mode' : 'Light Mode'} (Click to switch)`}
        className={`relative p-2 rounded-lg transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#263B37]/30 dark:focus:ring-[#C7A86B]/30 ${
          isDark
            ? 'bg-[#1B2026] text-[#C7A86B] hover:bg-[#232A30] border border-[#30383A]'
            : 'bg-[#FFFFFF] text-[#263B37] hover:bg-[#E8E4DA] border border-[#DDD8CE] shadow-xs'
        } ${className}`}
      >
        <IconSwap
          state={isDark ? 'b' : 'a'}
          iconA={<Moon className="w-4 h-4 text-[#263B37]" />}
          iconB={<Sun className="w-4 h-4 text-[#C7A86B]" />}
        />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      className={`group flex items-center justify-between gap-2.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#263B37]/30 dark:focus:ring-[#C7A86B]/30 ${
        isDark
          ? 'bg-[#1B2026] text-[#F0ECE5] hover:bg-[#232A30] border border-[#30383A]'
          : 'bg-[#FFFFFF] text-[#111318] hover:bg-[#E8E4DA] border border-[#DDD8CE] shadow-xs'
      } ${className}`}
    >
      <div className="flex items-center gap-2">
        <IconSwap
          state={isDark ? 'b' : 'a'}
          iconA={<Moon className="w-3.5 h-3.5 text-[#263B37]" />}
          iconB={<Sun className="w-3.5 h-3.5 text-[#C7A86B]" />}
        />
        <span className="font-sans font-medium tracking-wide">
          {isDark ? 'Dark theme' : 'Light theme'}
        </span>
      </div>

      <div
        className={`w-7 h-4 rounded-full p-0.5 transition-colors flex items-center ${
          isDark ? 'bg-[#7AA88E]' : 'bg-[#DDD8CE]'
        }`}
      >
        <div
          className={`w-3 h-3 rounded-full bg-white shadow-xs transition-transform transform ${
            isDark ? 'translate-x-3' : 'translate-x-0'
          }`}
        />
      </div>
    </button>
  );
}
