/**
 * LAYER 1 — AUTH CONTEXT & GLOBAL TOAST PROVIDER
 * Delegates session state to useAuthStore without unsafe unauthenticated demo fallbacks.
 */

import React, { createContext, useContext, useState } from 'react';
import { useAuthStore } from '../shared/store/authStore.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { user, isAuthenticated, clearAuth } = useAuthStore();
  const [toast, setToast] = useState(null);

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
