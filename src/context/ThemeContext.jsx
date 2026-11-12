/**
 * THEME CONTEXT — FACULTY GUARD
 * Dual Theme System:
 * 1. LIGHT MODE (DEFAULT): Warm Ivory (#F7F4EE), Card (#FFFCF7), Wine (#590907), Sand (#E8D2B5), Sage (#A5A79B).
 * 2. DARK MODE (OPTIONAL): Warm Dark (#292321), Card (#38302C), Secondary (#423933), Cream Text (#F5EDE3), Border (#514640).
 *
 * Requirements:
 * - Defaults to 'light' for first-time visitors.
 * - Persists in localStorage ('fg_theme').
 * - Restores saved theme on refresh & navigation without flickering.
 */

import React, { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext({
  theme: 'light',
  toggleTheme: () => {},
  setTheme: () => {},
});

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    if (typeof window === 'undefined') return 'light';
    try {
      const saved = localStorage.getItem('fg_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore
    }
    // Default to 'light' for all new visitors
    return 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
    }
    try {
      localStorage.setItem('fg_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

export default ThemeContext;
