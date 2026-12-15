/**
 * LAYER 1 — AUTH CONTEXT, SESSION HYDRATION & GLOBAL TOAST PROVIDER
 * Keeps session synchronized cleanly with Firebase Auth and server-verified roles.
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuthStore } from '../shared/store/authStore.js';
import { auth, onAuthStateChanged } from '../shared/firebase/config.js';
import { apiClient } from '../shared/api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { user, accessToken, isAuthenticated, setAuth, clearAuth } = useAuthStore();
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!auth) return;
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser && fbUser.emailVerified && !useAuthStore.getState().accessToken) {
        try {
          const idToken = await fbUser.getIdToken();
          const res = await apiClient.post('/auth/firebase-session', { idToken });
          if (res.data?.user && res.data?.accessToken) {
            setAuth(res.data.user, res.data.accessToken);
          }
        } catch {
          // Leave unauthenticated until explicit sign-in
        }
      }
    });
    return () => unsubscribe();
  }, [setAuth]);

  // Periodically refresh user role/status from server if session is present
  useEffect(() => {
    if (!accessToken) return;
    let active = true;
    apiClient
      .get('/auth/me')
      .then((res) => {
        if (active && res.data?.user) {
          useAuthStore.getState().updateUser(res.data.user);
        }
      })
      .catch((err) => {
        if (active && (err?.response?.status === 401 || err?.response?.status === 403)) {
          clearAuth();
        }
      });
    return () => {
      active = false;
    };
  }, [accessToken, clearAuth]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast(null);
    }, 3500);
  };

  const logout = async () => {
    await clearAuth();
    showToast('Signed out');
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser: user,
        isAuthenticated,
        logout,
        toast,
        showToast,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
