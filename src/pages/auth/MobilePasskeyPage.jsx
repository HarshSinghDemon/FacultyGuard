/**
 * MOBILE PASSKEY AUTHORIZATION PAGE — Theme C
 */

import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Fingerprint, Smartphone, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { FacultyGuardLogo } from '../../components/common/FacultyGuardLogo.jsx';
import { apiClient } from '../../shared/api/client.js';

export function MobilePasskeyPage() {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('session') || '';
  const type = searchParams.get('type') || 'register';
  const emailParam = searchParams.get('email') || '';

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [deviceName, setDeviceName] = useState(() => {
    const ua = navigator.userAgent;
    if (/iPhone/i.test(ua)) return 'iPhone (Face ID)';
    if (/iPad/i.test(ua)) return 'iPad (Touch ID)';
    if (/Android/i.test(ua)) return 'Android Phone';
    return 'Mobile Device';
  });

  const handleAuthorize = async () => {
    if (!sessionId) {
      setError('This QR session has expired. Please scan a new code on your computer.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      if (window.PublicKeyCredential && typeof navigator.credentials?.create === 'function') {
        try {
          await navigator.credentials.create({
            publicKey: {
              challenge: new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]),
              rp: { name: 'Faculty Guard' },
              user: {
                id: new Uint8Array([1, 2, 3, 4]),
                name: emailParam || 'faculty@college.edu',
                displayName: 'Faculty Member',
              },
              pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
              timeout: 20000,
            },
          });
        } catch {}
      }

      const res = await apiClient.post('/auth/passkey/mobile-authorize', {
        sessionId,
        deviceName,
        email: emailParam,
      });

      if (res.data?.success) {
        setSuccess(true);
      } else {
        setError(res.data?.message || 'Unable to confirm passkey.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Authorization failed. Please scan a new code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F1E8] text-[#353528] flex flex-col justify-between p-6 max-w-md mx-auto">
      <div className="pt-4 flex items-center justify-between border-b border-[#E5DDD0] pb-4">
        <FacultyGuardLogo subtitle="Mobile Passkey" />
        <span className="w-2 h-2 rounded-full bg-[#68744E]" />
      </div>

      <div className="my-auto py-8 space-y-6">
        <div className="w-14 h-14 rounded-2xl bg-[#E9EBDD] border border-[#E5DDD0] flex items-center justify-center text-[#68744E] mx-auto">
          <Fingerprint className="w-7 h-7" />
        </div>

        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E9EBDD] text-xs font-medium text-[#445B3C]">
            <Smartphone className="w-3.5 h-3.5" />
            <span>Mobile Confirmation</span>
          </div>

          <h1 className="font-editorial text-3xl font-medium text-[#353528]">
            {type === 'login' ? 'Confirm Sign In' : 'Pair Phone Passkey'}
          </h1>

          <p className="text-xs text-[#716F5C] leading-relaxed max-w-xs mx-auto">
            {type === 'login'
              ? 'Approve the sign-in request on your computer.'
              : 'Use this phone to sign in quickly in the future.'}
          </p>

          {emailParam && (
            <div className="pt-1 font-mono text-xs text-[#716F5C]">
              {emailParam}
            </div>
          )}
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-[#FAEBE6] border border-[#C96A4B]/30 text-xs text-[#A84E32] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success ? (
          <div className="p-6 rounded-2xl bg-[#E9EBDD] border border-[#68744E]/25 text-center space-y-2.5">
            <CheckCircle2 className="w-10 h-10 text-[#68744E] mx-auto" />
            <h3 className="font-editorial text-xl font-medium text-[#353528]">
              {type === 'login' ? 'Signed in on computer' : 'Phone paired'}
            </h3>
            <p className="text-xs text-[#716F5C]">
              You can return to your computer now and close this tab.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-[#FFFCF6] border border-[#E5DDD0] space-y-1.5">
              <label className="block text-xs font-medium text-[#716F5C]">Device name</label>
              <input
                type="text"
                value={deviceName}
                onChange={(e) => setDeviceName(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#E5DDD0] bg-[#FFFFFF] text-[#353528]"
              />
            </div>

            <button
              type="button"
              onClick={handleAuthorize}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 px-6 rounded-xl bg-[#68744E] hover:bg-[#56603F] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Confirming...</span>
                </>
              ) : (
                <span>{type === 'login' ? 'Confirm Sign In' : 'Confirm Phone Pairing'}</span>
              )}
            </button>
          </div>
        )}
      </div>

      <div className="text-center text-xs text-[#928A79] pb-4">
        Faculty Guard · Mobile Passkey
      </div>
    </div>
  );
}

export default MobilePasskeyPage;
