/**
 * LAYER 1 — FIREBASE CLIENT SDK INITIALIZATION (REACT FRONTEND)
 */

import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  confirmPasswordReset,
  verifyPasswordResetCode,
  signOut,
  updateProfile,
  applyActionCode,
  checkActionCode,
  onAuthStateChanged,
  isSignInWithEmailLink,
  signInWithEmailLink,
  reload,
  getIdToken,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

let app = null;
let auth = null;

try {
  if (firebaseConfig.apiKey && !firebaseConfig.apiKey.includes('YOUR_')) {
    app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    auth = getAuth(app);
  }
} catch (err) {
  console.warn('[Firebase-Client] Initialization warning:', err.message);
}

export function getVerificationActionCodeSettings(email = '') {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
  const appUrl = (import.meta.env.VITE_APP_URL || origin).replace(/\/$/, '');
  return {
    url: `${appUrl}/verify-email${email ? `?email=${encodeURIComponent(email.trim().toLowerCase())}` : ''}`,
    handleCodeInApp: true,
  };
}

export function getPasswordResetActionCodeSettings(email = '') {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
  const appUrl = (import.meta.env.VITE_APP_URL || origin).replace(/\/$/, '');
  return {
    url: `${appUrl}/reset-password${email ? `?email=${encodeURIComponent(email.trim().toLowerCase())}` : ''}`,
    handleCodeInApp: true,
  };
}

export {
  app,
  auth,
  firebaseConfig,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  confirmPasswordReset,
  verifyPasswordResetCode,
  signOut,
  updateProfile,
  applyActionCode,
  checkActionCode,
  onAuthStateChanged,
  isSignInWithEmailLink,
  signInWithEmailLink,
  reload,
  getIdToken,
};

export default auth;
