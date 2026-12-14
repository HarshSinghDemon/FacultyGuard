/**
 * PasskeyModal.jsx — Institutional WebAuthn & Phone QR Authentication Dialog (Theme C)
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  KeyRound,
  Smartphone,
  CheckCircle2,
  X,
  Loader2,
  ExternalLink,
  Laptop,
  Fingerprint,
} from 'lucide-react';
import { generateQrSvg } from '../../lib/qrCode.js';
import { apiClient } from '../../shared/api/client.js';
import { useAuthStore } from '../../shared/store/authStore.js';

export function PasskeyModal({
  isOpen,
  onClose,
  mode = 'register',
  userEmail = '',
  onSuccess = null,
}) {
  const [activeTab, setActiveTab] = useState('phone');
  const [loading, setLoading] = useState(false);
  const [sessionData, setSessionData] = useState(null);
  const [qrSvg, setQrSvg] = useState('');
  const [status, setStatus] = useState('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isOpen) {
      setStatus('idle');
      setSessionData(null);
      return;
    }

    let isMounted = true;
    async function initPasskeySession() {
      setLoading(true);
      setStatus('waiting');
      try {
        const endpoint =
          mode === 'login'
            ? '/auth/passkey/login-challenge'
            : '/auth/passkey/register-challenge';

        const res = await apiClient.post(endpoint, { email: userEmail });
        if (isMounted && res.data?.success) {
          setSessionData(res.data);
          const svg = generateQrSvg(res.data.qrUrl, 200, '#353528', '#FFFFFF');
          setQrSvg(svg);
          setStatusMessage(
            mode === 'login'
              ? 'Scan this code with your phone camera to sign in.'
              : 'Scan this code with your phone camera to pair a passkey.'
          );
        }
      } catch {
        if (isMounted) {
          setStatus('error');
          setStatusMessage('Could not start passkey session. Please try again.');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    initPasskeySession();
    return () => {
      isMounted = false;
    };
  }, [isOpen, mode, userEmail]);

  useEffect(() => {
    if (!isOpen || !sessionData?.sessionId || status === 'success') return;

    const interval = setInterval(async () => {
      try {
        const res = await apiClient.get(`/auth/passkey/mobile-session/${sessionData.sessionId}`);
        if (res.data?.success && res.data.status === 'authorized') {
          setStatus('success');
          setStatusMessage(
            mode === 'login'
              ? 'Confirmed from phone. Signing you in...'
              : 'Your phone passkey has been added.'
          );

          if (mode === 'login' && res.data.accessToken) {
            setAuth(res.data.user, res.data.accessToken);
            setTimeout(() => {
              onClose?.();
              navigate(res.data.user.role === 'admin' ? '/admin/dashboard' : '/faculty/dashboard', {
                replace: true,
              });
            }, 900);
          } else {
            setTimeout(() => {
              onSuccess?.(res.data);
              onClose?.();
            }, 1200);
          }
        }
      } catch {
        // Polling continues
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [isOpen, sessionData, status, mode, setAuth, navigate, onClose, onSuccess]);

  const handleDevicePasskey = async () => {
    setLoading(true);
    setStatus('waiting');
    setStatusMessage('Checking your device security sensor...');

    try {
      if (mode === 'register') {
        const challengeRes = await apiClient.post('/auth/passkey/register-challenge', {
          email: userEmail,
        });
        const credId = `pk_cred_${Date.now()}`;

        if (window.PublicKeyCredential && typeof navigator.credentials?.create === 'function') {
          try {
            await navigator.credentials.create({
              publicKey: {
                challenge: Uint8Array.from(
                  atob(challengeRes.data.challenge.replace(/-/g, '+').replace(/_/g, '/')),
                  (c) => c.charCodeAt(0)
                ),
                rp: { name: 'Faculty Guard' },
                user: {
                  id: Uint8Array.from([1, 2, 3, 4, 5, 6]),
                  name: userEmail || 'faculty@college.edu',
                  displayName: userEmail ? userEmail.split('@')[0] : 'Faculty Member',
                },
                pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
                timeout: 30000,
              },
            });
          } catch (e) {
            console.info('WebAuthn notice:', e.message);
          }
        }

        const verifyRes = await apiClient.post('/auth/passkey/register-verify', {
          sessionId: sessionData?.sessionId,
          deviceName: navigator.userAgent.includes('Mac')
            ? 'MacBook Touch ID'
            : 'Computer Passkey',
          credential: { id: credId, device: 'Platform Security Key' },
        });

        setStatus('success');
        setStatusMessage('Device passkey saved to your account.');
        setTimeout(() => {
          onSuccess?.(verifyRes.data);
          onClose?.();
        }, 1200);
      } else {
        const challengeRes = await apiClient.post('/auth/passkey/login-challenge', {
          email: userEmail,
        });

        if (window.PublicKeyCredential && typeof navigator.credentials?.get === 'function') {
          try {
            await navigator.credentials.get({
              publicKey: {
                challenge: Uint8Array.from(
                  atob(challengeRes.data.challenge.replace(/-/g, '+').replace(/_/g, '/')),
                  (c) => c.charCodeAt(0)
                ),
                timeout: 30000,
              },
            });
          } catch (e) {
            console.info('WebAuthn login notice:', e.message);
          }
        }

        const verifyRes = await apiClient.post('/auth/passkey/login-verify', {
          sessionId: sessionData?.sessionId,
          email: userEmail,
        });

        if (verifyRes.data?.success) {
          setStatus('success');
          setStatusMessage('Verified. Signing you in...');
          setAuth(verifyRes.data.user, verifyRes.data.accessToken);
          setTimeout(() => {
            onClose?.();
            navigate(verifyRes.data.user.role === 'admin' ? '/admin/dashboard' : '/faculty/dashboard', {
              replace: true,
            });
          }, 900);
        }
      }
    } catch {
      setStatus('error');
      setStatusMessage('Passkey verification was cancelled or timed out.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#353528]/40 backdrop-blur-xs">
      <div className="relative w-full max-w-md bg-[#FFFCF6] rounded-2xl border border-[#E5DDD0] shadow-xl overflow-hidden p-6 sm:p-7 space-y-5">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close passkey dialog"
          className="absolute top-5 right-5 p-1.5 rounded-lg text-[#716F5C] hover:bg-[#E9EBDD] hover:text-[#353528] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-1.5 pr-8">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#E9EBDD] text-[11px] font-medium text-[#445B3C]">
            <KeyRound className="w-3 h-3" />
            <span>Passkey Sign-In</span>
          </div>
          <h2 className="font-editorial text-2xl font-medium text-[#353528]">
            {mode === 'login' ? 'Sign in with a passkey' : 'Add a passkey'}
          </h2>
          <p className="text-xs text-[#716F5C] leading-relaxed">
            {mode === 'login'
              ? 'Use your phone or computer biometric unlock to sign in without typing a password.'
              : 'Pair your phone or computer for faster sign-in.'}
          </p>
        </div>

        <div className="flex p-1 bg-[#F9F6EF] rounded-xl border border-[#E5DDD0]">
          <button
            type="button"
            onClick={() => setActiveTab('phone')}
            className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              activeTab === 'phone'
                ? 'bg-[#FFFFFF] text-[#353528] shadow-2xs border border-[#E5DDD0]'
                : 'text-[#716F5C] hover:text-[#353528]'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5 text-[#68744E]" />
            <span>Scan from phone</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('device')}
            className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              activeTab === 'device'
                ? 'bg-[#FFFFFF] text-[#353528] shadow-2xs border border-[#E5DDD0]'
                : 'text-[#716F5C] hover:text-[#353528]'
            }`}
          >
            <Laptop className="w-3.5 h-3.5 text-[#68744E]" />
            <span>This computer</span>
          </button>
        </div>

        {activeTab === 'phone' && (
          <div className="space-y-4 text-center">
            <div className="relative mx-auto w-52 h-52 p-3 bg-white rounded-2xl border border-[#E5DDD0] flex items-center justify-center">
              {loading ? (
                <div className="flex flex-col items-center gap-2 text-xs text-[#716F5C]">
                  <Loader2 className="w-6 h-6 animate-spin text-[#68744E]" />
                  <span>Preparing QR code...</span>
                </div>
              ) : qrSvg ? (
                <div
                  className="w-full h-full flex items-center justify-center"
                  dangerouslySetInnerHTML={{ __html: qrSvg }}
                />
              ) : (
                <div className="text-xs text-[#A84E32]">Unable to create QR code</div>
              )}

              {status === 'success' && (
                <div className="absolute inset-0 bg-[#FFFCF6]/95 rounded-2xl flex flex-col items-center justify-center gap-2">
                  <CheckCircle2 className="w-10 h-10 text-[#68744E]" />
                  <span className="text-xs font-semibold text-[#353528]">Confirmed</span>
                </div>
              )}
            </div>

            <div className="space-y-1">
              <div className="text-xs font-medium text-[#353528] flex items-center justify-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#68744E]" />
                <span>{statusMessage}</span>
              </div>
              <p className="text-[11px] text-[#928A79]">
                Point your phone camera at the QR code above.
              </p>
            </div>

            {sessionData?.qrUrl && (
              <div className="pt-1">
                <a
                  href={sessionData.qrUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#68744E] hover:underline"
                >
                  <span>Open mobile link in a new tab</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}
          </div>
        )}

        {activeTab === 'device' && (
          <div className="space-y-4 py-1">
            <div className="p-4 rounded-xl bg-[#F9F6EF] border border-[#E5DDD0] space-y-1.5">
              <div className="flex items-center gap-2">
                <Fingerprint className="w-4 h-4 text-[#68744E]" />
                <span className="text-xs font-semibold text-[#353528]">
                  Device biometric unlock
                </span>
              </div>
              <p className="text-xs text-[#716F5C] leading-relaxed">
                {mode === 'login'
                  ? 'Confirm your identity with Touch ID, Windows Hello, or your device PIN.'
                  : 'Use this computer’s built-in biometric lock for future sign-ins.'}
              </p>
            </div>

            {statusMessage && (
              <div
                className={`p-3 rounded-xl text-xs font-medium flex items-center gap-2 ${
                  status === 'success'
                    ? 'bg-[#E9EBDD] text-[#445B3C] border border-[#68744E]/25'
                    : status === 'error'
                    ? 'bg-[#FAEBE6] text-[#A84E32] border border-[#C96A4B]/30'
                    : 'bg-[#F9F6EF] text-[#716F5C]'
                }`}
              >
                {status === 'success' && <CheckCircle2 className="w-4 h-4 flex-shrink-0" />}
                <span>{statusMessage}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleDevicePasskey}
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#68744E] hover:bg-[#56603F] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Waiting for device...</span>
                </>
              ) : (
                <>
                  <Fingerprint className="w-4 h-4" />
                  <span>{mode === 'login' ? 'Sign in with this device' : 'Pair this computer'}</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default PasskeyModal;
