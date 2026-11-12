/**
 * THEME TOGGLE BUTTON — FACULTY GUARD
 * Tactile micro-interaction switch between Light Mode (Default) and Dark Mode.
 * Palette: Light (#F5F7F3 / #FFFFFF / #DCE5DA / #245B45) vs Dark (#151B18 / #222E27 / #35443A / #78A88B)
 */

import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { motion } from 'motion/react';
import { useTheme } from '../../context/ThemeContext.jsx';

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
        className={`relative p-2 rounded-lg transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#245B45]/25 dark:focus:ring-[#78A88B]/30 ${
          isDark
            ? 'bg-[#222E27] text-[#78A88B] hover:bg-[#2B3A31] border border-[#35443A]'
            : 'bg-[#FFFFFF] text-[#245B45] hover:bg-[#EAF0E7] border border-[#DCE5DA] shadow-2xs'
        } ${className}`}
      >
        <motion.div
          key={theme}
          initial={{ rotate: -30, opacity: 0, scale: 0.85 }}
          animate={{ rotate: 0, opacity: 1, scale: 1 }}
          transition={{ duration: 0.15 }}
        >
          {isDark ? (
            <Sun className="w-4 h-4 text-[#D5B477]" />
          ) : (
            <Moon className="w-4 h-4 text-[#245B45]" />
          )}
        </motion.div>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      className={`group flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#245B45]/25 dark:focus:ring-[#78A88B]/30 ${
        isDark
          ? 'bg-[#222E27] text-[#F0F4EE] border border-[#35443A] hover:bg-[#2B3A31]'
          : 'bg-[#FFFFFF] text-[#17251E] border border-[#DCE5DA] hover:bg-[#EAF0E7] shadow-2xs'
      } ${className}`}
    >
      <span className="flex items-center gap-1.5 text-[11px] font-mono">
        {isDark ? (
          <>
            <Sun className="w-3.5 h-3.5 text-[#D5B477]" />
            <span>Dark</span>
          </>
        ) : (
          <>
            <Moon className="w-3.5 h-3.5 text-[#245B45]" />
            <span>Light</span>
          </>
        )}
      </span>
      <span
        className={`w-1.5 h-1.5 rounded-full transition-colors ${
          isDark ? 'bg-[#78A88B]' : 'bg-[#245B45]'
        }`}
      />
    </button>
  );
}

export default ThemeToggle;
