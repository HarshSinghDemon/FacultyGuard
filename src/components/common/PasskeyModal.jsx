/**
 * PasskeyModal.jsx — Single-Device Platform WebAuthn Passkey Dialog
 * Uses genuine browser WebAuthn APIs (`navigator.credentials.create` / `.get`)
 * strictly on this device (`authenticatorAttachment: "platform"`, Windows Hello / Touch ID / biometrics).
 * Initiates immediately upon opening with no QR codes or cross-device pairing UI.
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  KeyRound,
  CheckCircle2,
  X,
  Loader2,
  Fingerprint,
  AlertCircle,
} from 'lucide-react';
import { apiClient } from '../../shared/api/client.js';
import { useAuthStore } from '../../shared/store/authStore.js';
import {
  isWebAuthnSupported,
  runWebAuthnRegistration,
  runWebAuthnAuthentication,
  formatWebAuthnError,
} from '../../shared/webauthn/clientWebAuthn.js';

function getDefaultPlatformDeviceLabel() {
  if (typeof navigator === 'undefined') return 'This Device Passkey';
  const ua = navigator.userAgent || '';
  if (ua.includes('Windows')) return 'Windows Hello';
  if (ua.includes('Mac')) return 'MacBook Touch ID';
  if (ua.includes('Android')) return 'Android Biometrics';
  return 'This Device Passkey';
}

export function PasskeyModal({
  isOpen,
  onClose,
  mode = 'register',
  userEmail = '',
  onSuccess = null,
}) {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const initiatedForOpenRef = useRef(false);
  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  const webAuthnReady = isWebAuthnSupported();

  const handleDevicePasskey = useCallback(async () => {
    if (!webAuthnReady) {
      setStatus('error');
      setStatusMessage(
        'This device or browser does not support platform passkeys. Please use password sign-in.'
      );
      return;
    }

    setLoading(true);
    setStatus('waiting');
    setStatusMessage(
      mode === 'login'
        ? 'Confirm your passkey prompt (Windows Hello, PIN, fingerprint, or face)...'
        : 'Follow your device prompt (Windows Hello, PIN, fingerprint, or face) to register a passkey...'
    );

    try {
      if (mode === 'register') {
        const challengeRes = await apiClient.post('/auth/passkey/register-challenge', {
          email: userEmail,
        });
        const { sessionId, publicKeyOptions } = challengeRes.data || {};
        if (!sessionId || !publicKeyOptions) {
          throw new Error('Server did not return WebAuthn registration options.');
        }

        const credential = await runWebAuthnRegistration(publicKeyOptions);

        const verifyRes = await apiClient.post('/auth/passkey/register-verify', {
          sessionId,
          deviceName: getDefaultPlatformDeviceLabel(),
          credential,
        });

        setStatus('success');
        setStatusMessage('Passkey verified and registered on this device.');
        setTimeout(() => {
          onSuccess?.(verifyRes.data);
          onClose?.();
        }, 800);
      } else {
        const cleanEmail = (userEmail || '').trim().toLowerCase();
        const challengeRes = await apiClient.post('/auth/passkey/login-challenge', {
          email: cleanEmail || undefined,
        });
        const { sessionId, publicKeyOptions } = challengeRes.data || {};
        if (!sessionId || !publicKeyOptions) {
          throw new Error('Server did not return passkey sign-in options.');
        }

        const credential = await runWebAuthnAuthentication(publicKeyOptions);

        const verifyRes = await apiClient.post('/auth/passkey/login-verify', {
          sessionId,
          credential,
        });

        if (verifyRes.data?.success && verifyRes.data.accessToken) {
          setStatus('success');
          setStatusMessage('Passkey verified. Signing you in...');
          setAuth(verifyRes.data.user, verifyRes.data.accessToken);
          const isAdminDest =
            verifyRes.data.user.role === 'admin' || verifyRes.data.user.role === 'head_of_dept';
          setTimeout(() => {
            onClose?.();
            navigate(isAdminDest ? '/admin/dashboard' : '/faculty/dashboard', { replace: true });
          }, 600);
        } else {
          throw new Error(verifyRes.data?.message || 'Passkey sign-in failed.');
        }
      }
    } catch (err) {
      setStatus('error');
      setStatusMessage(formatWebAuthnError(err));
    } finally {
      setLoading(false);
    }
  }, [webAuthnReady, mode, userEmail, onSuccess, onClose, setAuth, navigate]);

  useEffect(() => {
    if (!isOpen) {
      initiatedForOpenRef.current = false;
      setStatus('idle');
      setStatusMessage('');
      setLoading(false);
      return;
    }

    // Immediately initiate the native WebAuthn ceremony once per dialog open (StrictMode-safe).
    if (!initiatedForOpenRef.current) {
      initiatedForOpenRef.current = true;
      handleDevicePasskey();
    }
  }, [isOpen, handleDevicePasskey]);

  if (!isOpen) return null;

  const buttonLabel =
    mode === 'login' ? 'Sign in with passkey' : 'Register passkey on this device';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C1D18]/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="passkey-dialog-title"
    >
      <div className="relative w-full max-w-md bg-[var(--ws-surface)] rounded-2xl border border-[var(--ws-border)] shadow-xl overflow-hidden p-6 sm:p-7 space-y-5">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close passkey dialog"
          className="absolute top-5 right-5 p-1.5 rounded-lg text-[var(--ws-text-secondary)] hover:bg-[var(--ws-surface-alt)] hover:text-[var(--ws-text)] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-1.5 pr-8">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--ws-accent-subtle)] text-[11px] font-medium text-[var(--ws-accent)]">
            <KeyRound className="w-3 h-3" />
            <span>Platform WebAuthn Passkey</span>
          </div>
          <h2 id="passkey-dialog-title" className="font-editorial text-2xl font-medium text-[var(--ws-text)]">
            {mode === 'login' ? 'Sign in with passkey' : 'Register passkey on this device'}
          </h2>
          <p className="text-xs text-[var(--ws-text-secondary)] leading-relaxed">
            {mode === 'login'
              ? 'Authenticate using your Windows Hello PIN, fingerprint, face recognition, or built-in device passkey.'
              : 'Uses this device’s built-in authenticator (Windows Hello, Touch ID, PIN, or biometrics). Password login remains active.'}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[var(--ws-surface-alt)] border border-[var(--ws-border)] space-y-1.5">
          <div className="flex items-center gap-2">
            <Fingerprint className="w-4 h-4 text-[var(--ws-accent)]" />
            <span className="text-xs font-semibold text-[var(--ws-text)]">
              On-device biometric &amp; PIN protection
            </span>
          </div>
          <p className="text-xs text-[var(--ws-text-secondary)] leading-relaxed">
            {webAuthnReady
              ? mode === 'login'
                ? userEmail
                  ? `Verifying passkey for ${userEmail} on this device.`
                  : 'Select your registered passkey from the browser prompt for this device.'
                : 'Your passkey private key stays hardware-bound on this device and is verified cryptographically by the server.'
              : 'This browser or context does not support platform passkeys. Password sign-in remains available.'}
          </p>
        </div>

        {statusMessage && (
          <div
            role={status === 'error' ? 'alert' : 'status'}
            className={`p-3 rounded-xl text-xs font-medium flex items-start gap-2 ${
              status === 'success'
                ? 'bg-[var(--status-safe-bg)] text-[var(--status-safe-text)] border border-[var(--status-safe-border)]'
                : status === 'error'
                ? 'bg-[var(--status-alert-bg)] text-[var(--status-alert-text)] border border-[var(--status-alert-border)]'
                : 'bg-[var(--ws-surface-alt)] text-[var(--ws-text-secondary)] border border-[var(--ws-border)]'
            }`}
          >
            {status === 'success' ? (
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
            ) : status === 'error' ? (
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            ) : (
              <Loader2 className="w-4 h-4 flex-shrink-0 mt-0.5 animate-spin text-[var(--ws-accent)]" />
            )}
            <span>{statusMessage}</span>
          </div>
        )}

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleDevicePasskey}
            disabled={loading || !webAuthnReady || status === 'success'}
            className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--ws-accent)] hover:bg-[var(--ws-accent-hover)] text-[var(--ws-accent-fg)] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Waiting for device prompt...</span>
              </>
            ) : (
              <>
                <Fingerprint className="w-4 h-4" />
                <span>{status === 'error' ? `Retry: ${buttonLabel}` : buttonLabel}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] hover:bg-[var(--ws-surface-alt)] text-xs font-medium text-[var(--ws-text-secondary)] cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default PasskeyModal;
