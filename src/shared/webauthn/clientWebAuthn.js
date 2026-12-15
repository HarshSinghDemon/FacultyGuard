/**
 * LAYER 1 — BROWSER WEBAUTHN SERIALIZATION & PLATFORM PASSKEY GUARD
 * Wraps genuine `navigator.credentials.create()` and `navigator.credentials.get()` ceremonies
 * strictly for this device's platform authenticator (`authenticatorAttachment: "platform"`).
 */

export function isWebAuthnSupported() {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.PublicKeyCredential) &&
    typeof navigator.credentials?.create === 'function' &&
    typeof navigator.credentials?.get === 'function'
  );
}

export async function isPlatformPasskeySupported() {
  if (!isWebAuthnSupported() || !window.isSecureContext) {
    return false;
  }
  if (typeof window.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable !== 'function') {
    return false;
  }
  try {
    return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

export function base64UrlToUint8Array(base64url) {
  const b64 = String(base64url || '').replace(/-/g, '+').replace(/_/g, '/');
  const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
  const raw = atob(b64 + pad);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    bytes[i] = raw.charCodeAt(i);
  }
  return bytes;
}

export function bufferToBase64Url(buf) {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function formatWebAuthnError(err) {
  const name = err?.name || '';
  if (err?.response?.data?.message) return err.response.data.message;
  if (name === 'PlatformAuthenticatorUnavailableError' || name === 'NotSupportedError' || name === 'ConstraintError') {
    return 'This device does not support platform passkeys (Windows Hello, Touch ID, or device biometrics). Password login remains available.';
  }
  if (name === 'NotAllowedError') {
    return 'Passkey verification was cancelled, timed out, or this device declined the authentication prompt. Password login remains available.';
  }
  if (name === 'InvalidStateError') {
    return 'This device already has a passkey registered for this account.';
  }
  if (name === 'SecurityError') {
    return 'Passkeys require HTTPS or localhost. Check that your browser origin matches the domain.';
  }
  return err?.message || 'Passkey verification failed. Please retry or use password sign-in.';
}

export async function runWebAuthnRegistration(publicKeyOptions) {
  if (!isWebAuthnSupported()) {
    const unsupportedErr = new Error(
      'This device or browser does not support WebAuthn platform passkeys. Password login remains available.'
    );
    unsupportedErr.name = 'PlatformAuthenticatorUnavailableError';
    throw unsupportedErr;
  }
  if (!window.isSecureContext) {
    throw new Error('Passkey registration requires a secure HTTPS or localhost origin.');
  }

  const platformAvailable = await isPlatformPasskeySupported();
  if (!platformAvailable) {
    const noPlatformErr = new Error(
      'This device does not support the requested platform passkey registration method (Windows Hello, Touch ID, or device biometrics).'
    );
    noPlatformErr.name = 'PlatformAuthenticatorUnavailableError';
    throw noPlatformErr;
  }

  const creationOptions = {
    publicKey: {
      challenge: base64UrlToUint8Array(publicKeyOptions.challenge),
      rp: publicKeyOptions.rp,
      user: {
        id: base64UrlToUint8Array(publicKeyOptions.user.id),
        name: publicKeyOptions.user.name,
        displayName: publicKeyOptions.user.displayName,
      },
      pubKeyCredParams: publicKeyOptions.pubKeyCredParams,
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        residentKey: publicKeyOptions.authenticatorSelection?.residentKey || 'preferred',
        userVerification: publicKeyOptions.authenticatorSelection?.userVerification || 'required',
      },
      excludeCredentials: (publicKeyOptions.excludeCredentials || []).map((c) => ({
        ...c,
        id: base64UrlToUint8Array(c.id),
      })),
      timeout: publicKeyOptions.timeout || 60000,
      attestation: publicKeyOptions.attestation || 'none',
    },
  };

  const cred = await navigator.credentials.create(creationOptions);
  if (!cred) throw new Error('No credential returned from authenticator.');

  return {
    id: cred.id,
    rawId: bufferToBase64Url(cred.rawId),
    type: cred.type,
    response: {
      clientDataJSON: bufferToBase64Url(cred.response.clientDataJSON),
      attestationObject: bufferToBase64Url(cred.response.attestationObject),
      transports:
        typeof cred.response.getTransports === 'function'
          ? cred.response.getTransports()
          : ['internal'],
    },
  };
}

export async function runWebAuthnAuthentication(publicKeyOptions) {
  if (!isWebAuthnSupported()) {
    const unsupportedErr = new Error('This device or browser does not support WebAuthn passkeys.');
    unsupportedErr.name = 'PlatformAuthenticatorUnavailableError';
    throw unsupportedErr;
  }
  if (!window.isSecureContext) {
    throw new Error('Passkey sign-in requires a secure HTTPS or localhost origin.');
  }

  const requestOptions = {
    publicKey: {
      challenge: base64UrlToUint8Array(publicKeyOptions.challenge),
      rpId: publicKeyOptions.rpId,
      allowCredentials: (publicKeyOptions.allowCredentials || []).map((c) => ({
        ...c,
        id: base64UrlToUint8Array(c.id),
      })),
      userVerification: publicKeyOptions.userVerification || 'required',
      timeout: publicKeyOptions.timeout || 60000,
    },
  };

  const assertion = await navigator.credentials.get(requestOptions);
  if (!assertion) throw new Error('No assertion returned from authenticator.');

  return {
    id: assertion.id,
    rawId: bufferToBase64Url(assertion.rawId),
    type: assertion.type,
    response: {
      clientDataJSON: bufferToBase64Url(assertion.response.clientDataJSON),
      authenticatorData: bufferToBase64Url(assertion.response.authenticatorData),
      signature: bufferToBase64Url(assertion.response.signature),
      userHandle: assertion.response.userHandle
        ? bufferToBase64Url(assertion.response.userHandle)
        : null,
    },
  };
}
