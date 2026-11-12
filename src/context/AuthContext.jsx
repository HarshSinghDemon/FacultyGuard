/**
 * LAYER 1 — PRESENTATION AUTH CONTEXT
 * Purpose: Manages client-side authentication state, RBAC role switcher, and global toast notifications.
 * Rule: Layer 1 interacts strictly with Layer 2 REST endpoints.
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiClient } from '../services/apiClient.js';

const AuthContext = createContext(null);

const DEFAULT_FACULTY = {
  id: 'usr_1',
  name: 'Dr. Ananya Roy',
  department: 'Physics',
  email: 'ananya.roy@college.edu',
  role: 'faculty',
  status: 'active',
  avatar: 'AR'
};

const DEFAULT_ADMIN = {
  id: 'usr_5',
  name: 'Priya Banerjee',
  department: 'Registrar office',
  email: 'priya.banerjee@college.edu',
  role: 'admin',
  status: 'active',
  avatar: 'PB'
};

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('faculty_guard_user');
    return saved ? JSON.parse(saved) : DEFAULT_FACULTY;
  });

  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('faculty_guard_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('faculty_guard_user');
    }
  }, [currentUser]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast(null);
    }, 3500);
  };

  const login = async (email, role = 'faculty') => {
    try {
      const res = await apiClient.login(email, role);
      if (res.user) {
        setCurrentUser(res.user);
        showToast(`Welcome back, ${res.user.name}`);
        return res.user;
      }
    } catch {
      // Fallback local session if server not reachable
      const user = role === 'admin' ? DEFAULT_ADMIN : { ...DEFAULT_FACULTY, email: email || DEFAULT_FACULTY.email };
      setCurrentUser(user);
      showToast(`Logged in as ${user.name}`);
      return user;
    }
  };

  const switchRole = (role) => {
    const newUser = role === 'admin' ? DEFAULT_ADMIN : DEFAULT_FACULTY;
    setCurrentUser(newUser);
    showToast(`Switched view to ${role === 'admin' ? 'Administrator' : 'Faculty'}`);
  };

  const logout = () => {
    setCurrentUser(null);
    showToast('Signed out successfully');
  };

  return (
    <AuthContext.Provider value={{
      currentUser,
      isAuthenticated: Boolean(currentUser),
      login,
      logout,
      switchRole,
      toast,
      showToast
    }}>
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
