/**
 * LAYER 1 — ZUSTAND AUTH STORE
 * Holds authenticated user session, token, and clean logout/profile sync helpers.
 */

import { create } from 'zustand';
import { auth, signOut } from '../firebase/config.js';

const USER_STORAGE_KEY = 'faculty_guard_user';

const getInitialUser = () => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const initialUser = getInitialUser();

export const useAuthStore = create((set, get) => ({
  user: initialUser,
  accessToken: initialUser ? `fg_jwt_${initialUser.id || 'usr'}_session` : null,
  isAuthenticated: Boolean(initialUser),
  isLoading: false,
  error: null,

  setAuth: (user, accessToken) => {
    if (typeof window !== 'undefined' && user) {
      try {
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
      } catch (err) {
        console.error('Failed to save user session:', err);
      }
    }
    set({
      user,
      accessToken: accessToken || get().accessToken,
      isAuthenticated: Boolean(user),
      error: null,
    });
  },

  updateUser: (updatedProfile) => {
    const merged = { ...(get().user || {}), ...updatedProfile };
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(merged));
      } catch {}
    }
    set({ user: merged });
  },

  clearAuth: async () => {
    const token = get().accessToken;
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem(USER_STORAGE_KEY);
      } catch {}
    }
    set({
      user: null,
      accessToken: null,
      isAuthenticated: false,
      error: null,
    });

    // Best-effort server token revocation & Firebase client sign-out
    if (token) {
      fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    if (auth) {
      try {
        await signOut(auth);
      } catch {}
    }
  },

  refreshToken: (newToken) => set({ accessToken: newToken }),
  setError: (error) => set({ error }),
  setLoading: (isLoading) => set({ isLoading }),
}));
