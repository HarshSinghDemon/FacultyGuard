/**
 * LAYER 1 — ZUSTAND AUTH STORE
 * Holds authenticated user session, cryptographically signed accessToken, and clean logout/profile sync helpers.
 */

import { create } from 'zustand';
import { auth, signOut } from '../firebase/config.js';
import { clearScopedCache, syncCacheScope } from '../cache/scopedCache.js';

const USER_STORAGE_KEY = 'faculty_guard_user';
const TOKEN_STORAGE_KEY = 'faculty_guard_token';

const getInitialUser = () => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const getInitialToken = () => {
  if (typeof window === 'undefined') return null;
  try {
    const tok = localStorage.getItem(TOKEN_STORAGE_KEY);
    // Reject any stale legacy unsigned fg_jwt_ tokens on load
    if (tok && tok.startsWith('fg_jwt_')) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      return null;
    }
    return tok || null;
  } catch {
    return null;
  }
};

const initialUser = getInitialUser();
const initialToken = getInitialToken();

export const useAuthStore = create((set, get) => ({
  user: initialToken ? initialUser : null,
  accessToken: initialToken,
  isAuthenticated: Boolean(initialUser && initialToken),
  isLoading: false,
  error: null,

  setAuth: (user, accessToken) => {
    const resolvedToken = accessToken || get().accessToken;
    if (typeof window !== 'undefined') {
      try {
        if (user) localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
        if (resolvedToken) localStorage.setItem(TOKEN_STORAGE_KEY, resolvedToken);
      } catch (err) {
        console.error('Failed to save user session:', err);
      }
    }
    syncCacheScope(user);
    set({
      user,
      accessToken: resolvedToken,
      isAuthenticated: Boolean(user && resolvedToken),
      error: null,
    });
  },

  updateUser: (updatedProfile) => {
    const merged = { ...(get().user || {}), ...updatedProfile };
    syncCacheScope(merged);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(merged));
      } catch {
        // Ignore storage error
      }
    }
    set({ user: merged });
  },

  clearAuth: async () => {
    clearScopedCache();
    const token = get().accessToken;
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem(USER_STORAGE_KEY);
        localStorage.removeItem(TOKEN_STORAGE_KEY);
      } catch {
        // Ignore storage error
      }
    }
    set({
      user: null,
      accessToken: null,
      isAuthenticated: false,
      error: null,
    });

    if (token) {
      fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    if (auth) {
      try {
        await signOut(auth);
      } catch {
        // Ignore signOut failures
      }
    }
  },

  refreshToken: (newToken) => {
    if (typeof window !== 'undefined' && newToken) {
      try {
        localStorage.setItem(TOKEN_STORAGE_KEY, newToken);
      } catch {
        // Ignore
      }
    }
    set({ accessToken: newToken });
  },
  setError: (error) => set({ error }),
  setLoading: (isLoading) => set({ isLoading }),
}));
