/**
 * LAYER 2 — CRYPTOGRAPHIC WEBAUTHN PASSKEY VERIFIER (Zero Extra Dependencies)
 * Implements genuine server-side FIDO2 / WebAuthn registration attestation parsing
 * and assertion signature verification using Node's native `crypto` module.
 * Supports ES256 (COSE alg -7 / P-256) and RS256 (COSE alg -257 / RSA).
 */

import crypto from 'crypto';

// ── RFC 8949 MINIMAL DETERMINISTIC CBOR DECODER ──────────────────────────────
function readUint(buf, offset, additional) {
  if (additional < 24) return { value: additional, next: offset };
  if (additional === 24) return { value: buf.readUInt8(offset), next: offset + 1 };
  if (additional === 25) return { value: buf.readUInt16BE(offset), next: offset + 2 };
  if (additional === 26) return { value: buf.readUInt32BE(offset), next: offset + 4 };
  if (additional === 27) {
    const big = buf.readBigUInt64BE(offset);
    return { value: Number(big), next: offset + 8 };
  }
  throw new Error(`Unsupported CBOR length encoding: ${additional}`);
}

export function decodeCborValue(buf, offset = 0) {
  if (offset >= buf.length) throw new Error('Unexpected end of CBOR buffer');
  const initial = buf.readUInt8(offset);
  const major = initial >> 5;
  const additional = initial & 0x1f;
  let pos = offset + 1;

  if (major === 7) {
    if (additional === 20) return { value: false, next: pos };
    if (additional === 21) return { value: true, next: pos };
    if (additional === 22) return { value: null, next: pos };
    if (additional === 23) return { value: undefined, next: pos };
    throw new Error(`Unsupported CBOR simple value: ${additional}`);
  }

  const lenInfo = readUint(buf, pos, additional);
  pos = lenInfo.next;
  const count = lenInfo.value;

  if (major === 0) return { value: count, next: pos };
  if (major === 1) return { value: -1 - count, next: pos };
  if (major === 2) {
    if (pos + count > buf.length) throw new Error('CBOR byte string out of bounds');
    return { value: buf.subarray(pos, pos + count), next: pos + count };
  }
  if (major === 3) {
    if (pos + count > buf.length) throw new Error('CBOR text string out of bounds');
    return { value: buf.subarray(pos, pos + count).toString('utf8'), next: pos + count };
  }
  if (major === 4) {
    const arr = [];
    for (let i = 0; i < count; i++) {
      const item = decodeCborValue(buf, pos);
      arr.push(item.value);
      pos = item.next;
    }
    return { value: arr, next: pos };
  }
  if (major === 5) {
    const map = new Map();
    for (let i = 0; i < count; i++) {
      const k = decodeCborValue(buf, pos);
      const v = decodeCborValue(buf, k.next);
      map.set(k.value, v.value);
      pos = v.next;
    }
    return { value: map, next: pos };
  }

  throw new Error(`Unsupported CBOR major type: ${major}`);
}

function mapToObject(m) {
  if (!(m instanceof Map)) return m;
  const obj = {};
  for (const [k, v] of m.entries()) {
    obj[String(k)] = v instanceof Map ? mapToObject(v) : v;
  }
  return obj;
}

// ── COSE PUBLIC KEY TO NODE CRYPTO PEM CONVERTER ─────────────────────────────
function encodeDerLength(len) {
  if (len < 128) return Buffer.from([len]);
  const bytes = [];
  let n = len;
  while (n > 0) {
    bytes.unshift(n & 0xff);
    n >>= 8;
  }
  return Buffer.from([0x80 | bytes.length, ...bytes]);
}

function derWrap(tag, content) {
  return Buffer.concat([Buffer.from([tag]), encodeDerLength(content.length), content]);
}

function coseKeyToPem(coseMap) {
  const kty = coseMap.get(1);
  const alg = coseMap.get(3);

  // COSE EC2 Key (P-256 / ES256: kty=2, crv=1, alg=-7)
  if (kty === 2) {
    const crv = coseMap.get(-1);
    const x = coseMap.get(-2);
    const y = coseMap.get(-3);
    if (crv !== 1 || !Buffer.isBuffer(x) || !Buffer.isBuffer(y)) {
      throw new Error('Only P-256 (ES256) EC2 passkeys are supported for EC credentials.');
    }

    const uncompressedPoint = Buffer.concat([Buffer.from([0x04]), x, y]);
    // SPKI DER for id-ecPublicKey (1.2.840.10045.2.1) + prime256v1 (1.2.840.10045.3.1.7)
    const algId = derWrap(
      0x30,
      Buffer.concat([
        Buffer.from('06072a8648ce3d0201', 'hex'),
        Buffer.from('06082a8648ce3d030107', 'hex'),
      ])
    );
    const bitString = derWrap(0x03, Buffer.concat([Buffer.from([0x00]), uncompressedPoint]));
    const spki = derWrap(0x30, Buffer.concat([algId, bitString]));
    const b64 = spki.toString('base64').match(/.{1,64}/g).join('\n');
    return {
      publicKeyPem: `-----BEGIN PUBLIC KEY-----\n${b64}\n-----END PUBLIC KEY-----`,
      algorithm: alg || -7,
    };
  }

  // COSE RSA Key (RS256: kty=3, alg=-257)
  if (kty === 3) {
    const n = coseMap.get(-1);
    const e = coseMap.get(-2);
    if (!Buffer.isBuffer(n) || !Buffer.isBuffer(e)) {
      throw new Error('Invalid COSE RSA public key parameters.');
    }
    const padPositive = (b) => (b[0] & 0x80 ? Buffer.concat([Buffer.from([0x00]), b]) : b);
    const rsaPubKey = derWrap(
      0x30,
      Buffer.concat([derWrap(0x02, padPositive(n)), derWrap(0x02, padPositive(e))])
    );
    const algId = derWrap(
      0x30,
      Buffer.concat([Buffer.from('06092a864886f70d010101', 'hex'), Buffer.from('0500', 'hex')])
    );
    const bitString = derWrap(0x03, Buffer.concat([Buffer.from([0x00]), rsaPubKey]));
    const spki = derWrap(0x30, Buffer.concat([algId, bitString]));
    const b64 = spki.toString('base64').match(/.{1,64}/g).join('\n');
    return {
      publicKeyPem: `-----BEGIN PUBLIC KEY-----\n${b64}\n-----END PUBLIC KEY-----`,
      algorithm: alg || -257,
    };
  }

  throw new Error(`Unsupported COSE key type: ${kty}`);
}

// ── ORIGIN & RP ID RESOLUTION ────────────────────────────────────────────────
export function resolveExpectedWebAuthnContext(req) {
  const hostHeader = (req.get('host') || 'localhost:3000').toLowerCase();
  const hostname = hostHeader.split(':')[0];
  const isLocal = hostname === 'localhost' || hostname === '127.0.0.1';
  const rpId = process.env.WEBAUTHN_RP_ID || hostname;

  const proto =
    req.get('x-forwarded-proto')?.split(',')[0].trim() ||
    (isLocal ? 'http' : req.protocol || 'https');

  const expectedOrigins = new Set([`${proto}://${hostHeader}`]);
  if (process.env.APP_URL) {
    try {
      expectedOrigins.add(new URL(process.env.APP_URL).origin);
    } catch {}
  }
  if (isLocal) {
    expectedOrigins.add(`http://${hostHeader}`);
    expectedOrigins.add(`https://${hostHeader}`);
    expectedOrigins.add(`http://localhost:${hostHeader.split(':')[1] || '3000'}`);
  }

  return { rpId, expectedOrigins: Array.from(expectedOrigins) };
}

function parseClientDataJson(clientDataB64Url, expectedType, expectedChallenge, expectedOrigins) {
  if (!clientDataB64Url || typeof clientDataB64Url !== 'string') {
    throw new Error('Missing clientDataJSON in WebAuthn response.');
  }
  const jsonBuf = Buffer.from(clientDataB64Url, 'base64url');
  const clientData = JSON.parse(jsonBuf.toString('utf8'));

  if (clientData.type !== expectedType) {
    throw new Error(`Invalid WebAuthn ceremony type: ${clientData.type}`);
  }
  if (clientData.challenge !== expectedChallenge) {
    throw new Error('WebAuthn challenge mismatch or expired session.');
  }
  if (!expectedOrigins.includes(clientData.origin)) {
    throw new Error(`Unexpected WebAuthn origin (${clientData.origin}). Check domain / RP ID configuration.`);
  }

  return { clientData, clientDataHash: crypto.createHash('sha256').update(jsonBuf).digest() };
}

// ── REGISTRATION VERIFICATION ────────────────────────────────────────────────
export function verifyWebAuthnRegistration({
  credential,
  expectedChallenge,
  expectedOrigins,
  expectedRpId,
}) {
  if (!credential?.response?.clientDataJSON || !credential?.response?.attestationObject) {
    throw new Error('Incomplete WebAuthn registration response from authenticator.');
  }

  parseClientDataJson(
    credential.response.clientDataJSON,
    'webauthn.create',
    expectedChallenge,
    expectedOrigins
  );

  const attBuf = Buffer.from(credential.response.attestationObject, 'base64url');
  const decodedAtt = mapToObject(decodeCborValue(attBuf, 0).value);
  const authData = decodedAtt?.authData;
  if (!Buffer.isBuffer(authData) || authData.length < 55) {
    throw new Error('Invalid WebAuthn authenticatorData payload.');
  }

  const rpIdHash = authData.subarray(0, 32);
  const expectedRpIdHash = crypto.createHash('sha256').update(expectedRpId).digest();
  if (!crypto.timingSafeEqual(rpIdHash, expectedRpIdHash)) {
    throw new Error(`RP ID hash mismatch for "${expectedRpId}".`);
  }

  const flags = authData.readUInt8(32);
  const userPresent = (flags & 0x01) !== 0;
  const attestedCredDataPresent = (flags & 0x40) !== 0;
  const backedUp = (flags & 0x10) !== 0;

  if (!userPresent) throw new Error('Authenticator did not confirm user presence.');
  if (!attestedCredDataPresent) throw new Error('Authenticator did not return attested credential data.');

  const signCount = authData.readUInt32BE(33);
  const aaguid = authData.subarray(37, 53).toString('hex');
  const credIdLen = authData.readUInt16BE(53);
  const credStart = 55;
  const credEnd = credStart + credIdLen;
  if (credEnd > authData.length) {
    throw new Error('Malformed credential ID length in authData.');
  }

  const rawCredentialId = authData.subarray(credStart, credEnd).toString('base64url');
  const coseKeyBytes = authData.subarray(credEnd);
  const coseDecoded = decodeCborValue(coseKeyBytes, 0).value;
  if (!(coseDecoded instanceof Map)) {
    throw new Error('Invalid COSE public key structure in attestation.');
  }

  const { publicKeyPem, algorithm } = coseKeyToPem(coseDecoded);

  return {
    credentialId: credential.id || rawCredentialId,
    publicKeyPem,
    algorithm,
    signCount,
    aaguid,
    backedUp,
    transports: Array.isArray(credential.response.transports) ? credential.response.transports : [],
  };
}

// ── AUTHENTICATION ASSERTION VERIFICATION ────────────────────────────────────
export function verifyWebAuthnAuthentication({
  credential,
  storedCredential,
  expectedChallenge,
  expectedOrigins,
  expectedRpId,
}) {
  if (
    !credential?.response?.clientDataJSON ||
    !credential?.response?.authenticatorData ||
    !credential?.response?.signature
  ) {
    throw new Error('Incomplete WebAuthn assertion response.');
  }

  if (!storedCredential?.publicKeyPem) {
    throw new Error('No registered passkey public key found on this account.');
  }

  const { clientDataHash } = parseClientDataJson(
    credential.response.clientDataJSON,
    'webauthn.get',
    expectedChallenge,
    expectedOrigins
  );

  const authData = Buffer.from(credential.response.authenticatorData, 'base64url');
  if (authData.length < 37) {
    throw new Error('Invalid WebAuthn authenticatorData length.');
  }

  const rpIdHash = authData.subarray(0, 32);
  const expectedRpIdHash = crypto.createHash('sha256').update(expectedRpId).digest();
  if (!crypto.timingSafeEqual(rpIdHash, expectedRpIdHash)) {
    throw new Error(`RP ID mismatch during passkey sign-in for "${expectedRpId}".`);
  }

  const flags = authData.readUInt8(32);
  if ((flags & 0x01) === 0) {
    throw new Error('User presence flag was not set by authenticator.');
  }

  const nextSignCount = authData.readUInt32BE(33);
  const prevSignCount = Number(storedCredential.signCount || 0);
  // Platform authenticators (e.g., Windows Hello / synced passkeys) may legitimately emit signCount=0;
  // enforce strict monotonic increment whenever non-zero counters are reported.
  if (prevSignCount > 0 && nextSignCount > 0 && nextSignCount <= prevSignCount) {
    throw new Error('Passkey signature counter anomaly detected. Possible cloned authenticator.');
  }

  const signature = Buffer.from(credential.response.signature, 'base64url');
  const signedPayload = Buffer.concat([authData, clientDataHash]);
  const verifier = crypto.createVerify('SHA256');
  verifier.update(signedPayload);
  verifier.end();

  const isValid = verifier.verify(storedCredential.publicKeyPem, signature);
  if (!isValid) {
    throw new Error('Cryptographic passkey signature verification failed.');
  }

  return { verified: true, nextSignCount };
}
