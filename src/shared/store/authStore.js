/**
 * LAYER 1 — PRESENTATION STATE (ZUSTAND AUTH STORE)
 * Purpose: In-memory authentication state holding user profile, token, and role capabilities.
 * Security Mandate: Access tokens live strictly in memory (never written to localStorage or sessionStorage).
 */

import { create } from 'zustand';

const getInitialUser = () => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('faculty_guard_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const initialUser = getInitialUser();

export const useAuthStore = create((set, get) => ({
  user: initialUser,
  accessToken: initialUser ? `fg_jwt_${initialUser.id || 'usr'}_init` : null,
  isAuthenticated: Boolean(initialUser),
  isLoading: false,
  error: null,

  /**
   * Sets authenticated user session
   */
  setAuth: (user, accessToken) => {
    if (typeof window !== 'undefined' && user) {
      try {
        localStorage.setItem('faculty_guard_user', JSON.stringify(user));
      } catch (err) {
        console.error('Failed to save user session:', err);
      }
    }
    set({
      user,
      accessToken,
      isAuthenticated: true,
      error: null
    });
  },

  /**
   * Clears session in memory on logout or invalid refresh
   */
  clearAuth: () => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem('faculty_guard_user');
      } catch (err) {
        console.error('Failed to clear user session:', err);
      }
    }
    set({
      user: null,
      accessToken: null,
      isAuthenticated: false,
      error: null
    });
  },

  /**
   * Refreshes access token in memory
   */
  refreshToken: (newToken) => {
    set({ accessToken: newToken });
  },

  /**
   * Sets login error state
   */
  setError: (error) => {
    set({ error });
  },

  /**
   * Sets loading state
   */
  setLoading: (isLoading) => {
    set({ isLoading });
  }
}));
