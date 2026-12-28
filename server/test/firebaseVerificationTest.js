/**
 * AUTOMATED TEST SUITE: FIREBASE EMAIL VERIFICATION, AUTH HARDENING & RBAC BOUNDARIES
 * Updated per Prompt 4 & Prompt 8 without weakening authentication.
 */

import 'dotenv/config';
import crypto from 'crypto';
import http from 'http';
import { getAuth } from 'firebase-admin/auth';
import { app as testApp } from '../app.js';
import vercelApiHandler from '../../api/index.js';
import { issueSignedSessionToken } from '../lib/sessionAuth.js';
import { supabaseClient } from '../lib/supabase.js';
import { renderVerificationEmailHtml, renderVerificationEmailText } from '../lib/verificationEmailTemplate.js';
import {
  generateVerificationLink,
  normalizeFirebasePrivateKey,
  resolveFirebaseCredentialConfig,
} from '../lib/firebaseAdmin.js';
import { getActiveProviderName } from '../lib/mailer.js';

function cborEncodeUint(major, num) {
  if (num < 24) return Buffer.from([(major << 5) | num]);
  if (num < 256) return Buffer.from([(major << 5) | 24, num]);
  const b = Buffer.allocUnsafe(3);
  b[0] = (major << 5) | 25;
  b.writeUInt16BE(num, 1);
  return b;
}

function encodeCborSimpleMap(entries) {
  const parts = [cborEncodeUint(5, entries.length)];
  for (const [k, v] of entries) {
    if (typeof k === 'number') {
      parts.push(k >= 0 ? cborEncodeUint(0, k) : cborEncodeUint(1, -1 - k));
    } else {
      const kb = Buffer.from(k, 'utf8');
      parts.push(cborEncodeUint(3, kb.length), kb);
    }
    if (typeof v === 'number') {
      parts.push(v >= 0 ? cborEncodeUint(0, v) : cborEncodeUint(1, -1 - v));
    } else if (Buffer.isBuffer(v)) {
      parts.push(cborEncodeUint(2, v.length), v);
    } else if (typeof v === 'string') {
      const sb = Buffer.from(v, 'utf8');
      parts.push(cborEncodeUint(3, sb.length), sb);
    }
  }
  return Buffer.concat(parts);
}

let totalTests = 0;
let passedTests = 0;

function assert(condition, message) {
  totalTests++;
  if (condition) {
    console.log(`  ✓ PASS: ${message}`);
    passedTests++;
  } else {
    console.error(`  ✗ FAIL: ${message}`);
    throw new Error(`Assertion failed: ${message}`);
  }
}

async function runTestSuite() {
  console.log('\n=============================================================');
  console.log('🧪 RUNNING FACULTY GUARD AUTHENTICATION & SECURITY TEST SUITE');
  console.log('=============================================================\n');

  // TEST SUITE 1: Custom Branded Email Template
  console.log('--- TEST SUITE 1: Custom Branded Email Template ---');
  const dummyLink = 'https://facultyguard.vercel.app/verify-email?mode=verifyEmail&oobCode=XYZ_TEST_CODE';
  const htmlOutput = renderVerificationEmailHtml({
    verificationLink: dummyLink,
    name: 'Dr. Test Professor',
    email: 'test.professor@college.edu',
  });

  assert(htmlOutput.includes('#111827'), 'Header contains dark navy color (#111827)');
  assert(htmlOutput.includes('#2563EB'), 'Verification button contains primary blue color (#2563EB)');
  assert(htmlOutput.includes('VERIFY MY EMAIL'), 'Button text is "VERIFY MY EMAIL"');
  assert(htmlOutput.includes('Hello Dr. Test Professor,'), 'Includes personalized greeting');
  assert(htmlOutput.includes('Verify your email address'), 'Includes "Verify your email address" heading');
  assert(htmlOutput.includes(dummyLink), 'Includes the actual verification link');
  assert(htmlOutput.includes("If you didn't create a Faculty Guard account"), 'Includes security notice');
  assert(htmlOutput.includes('Faculty Guard'), 'Includes Faculty Guard branding in header & footer');

  const textOutput = renderVerificationEmailText({
    verificationLink: dummyLink,
    name: 'Dr. Test Professor',
  });
  assert(textOutput.toLowerCase().includes('verify your email address'), 'Text template includes heading');
  assert(textOutput.includes(dummyLink), 'Text template includes link');

  // TEST SUITE 1B: Firebase Private Key Parsing & Vercel Env Precedence
  console.log('\n--- TEST SUITE 1B: Firebase Admin Vercel Env Precedence & Key Parsing ---');
  const fakePem = '-----BEGIN PRIVATE KEY-----\nMIIEvAIBADANBgkqhkiG9w0BAQEF\n-----END PRIVATE KEY-----';
  const quotedEscaped = `"${fakePem.replace(/\n/g, '\\n')}"`;
  const doubleEscaped = fakePem.replace(/\n/g, '\\\\n');
  const crlfPem = fakePem.replace(/\n/g, '\r\n');
  const b64Pem = Buffer.from(fakePem, 'utf8').toString('base64');

  assert(normalizeFirebasePrivateKey(quotedEscaped) === fakePem, 'Normalizes quoted escaped \\n Firebase private key');
  assert(normalizeFirebasePrivateKey(doubleEscaped) === fakePem, 'Normalizes double-escaped \\\\n Firebase private key');
  assert(normalizeFirebasePrivateKey(crlfPem) === fakePem, 'Normalizes CRLF newlines in Firebase private key');
  assert(normalizeFirebasePrivateKey(b64Pem) === fakePem, 'Decodes base64-encoded PEM private key cleanly');
  assert(normalizeFirebasePrivateKey('YOUR_PRIVATE_KEY') === null, 'Rejects placeholder private key safely');

  const vercelEnvResolved = resolveFirebaseCredentialConfig(
    {
      VERCEL: '1',
      FIREBASE_SERVICE_ACCOUNT_PATH: 'C:\\faculty gaurd\\firebase-service-account.json',
      FIREBASE_PROJECT_ID: 'proj-vercel-test',
      FIREBASE_CLIENT_EMAIL: 'svc@proj-vercel-test.iam.gserviceaccount.com',
      FIREBASE_PRIVATE_KEY: quotedEscaped,
    },
    process.cwd()
  );
  assert(
    vercelEnvResolved?.source === 'FIREBASE_ENV_VARS' &&
      vercelEnvResolved?.credential?.projectId === 'proj-vercel-test' &&
      vercelEnvResolved?.credential?.privateKey === fakePem,
    'Vercel runtime prefers FIREBASE_PROJECT_ID/CLIENT_EMAIL/PRIVATE_KEY over Windows file path'
  );

  const jsonEnvResolved = resolveFirebaseCredentialConfig(
    {
      VERCEL: '1',
      FIREBASE_SERVICE_ACCOUNT_KEY: Buffer.from(
        JSON.stringify({
          project_id: 'proj-json-test',
          client_email: 'json@proj-json-test.iam.gserviceaccount.com',
          private_key: fakePem.replace(/\n/g, '\\n'),
        }),
        'utf8'
      ).toString('base64'),
    },
    process.cwd()
  );
  assert(
    jsonEnvResolved?.source === 'FIREBASE_SERVICE_ACCOUNT_KEY' &&
      jsonEnvResolved?.credential?.projectId === 'proj-json-test',
    'Parses base64-encoded FIREBASE_SERVICE_ACCOUNT_KEY JSON cleanly'
  );

  const localFallbackResolved = resolveFirebaseCredentialConfig(
    {
      FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID,
      FIREBASE_CLIENT_EMAIL: process.env.FIREBASE_CLIENT_EMAIL,
      FIREBASE_SERVICE_ACCOUNT_PATH: './firebase-service-account.json',
    },
    process.cwd()
  );
  assert(
    Boolean(localFallbackResolved?.source?.startsWith('LOCAL_FILE:')) &&
      Boolean(localFallbackResolved?.credential?.privateKey?.includes('BEGIN PRIVATE KEY')),
    'Preserves local JSON file fallback when FIREBASE_PRIVATE_KEY is unset'
  );

  // TEST SUITE 2: Firebase Link Generation
  console.log('\n--- TEST SUITE 2: Firebase Admin Link Generation ---');
  const uniqueTestEmail = `test.faculty.${Date.now()}@college.edu`;
  const generatedLink = await generateVerificationLink(uniqueTestEmail, 'Dr. Test Faculty');
  assert(
    typeof generatedLink === 'string' && generatedLink.includes('verifyEmail'),
    'Generated link contains verifyEmail action parameter'
  );
  assert(
    decodeURIComponent(generatedLink).includes(uniqueTestEmail) || generatedLink.includes('studio-3687726654-dfba1'),
    'Generated link includes normalized recipient email or project domain'
  );

  // TEST SUITE 3: Active Provider Detection
  console.log('\n--- TEST SUITE 3: Email Provider Detection ---');
  const activeProvider = getActiveProviderName();
  console.log(`  ℹ Active Email Provider detected: "${activeProvider}"`);
  assert(['gmail', 'resend', 'custom_smtp', 'none'].includes(activeProvider), 'Active provider is recognized');

  // TEST SUITE 4: End-to-End API Auth, Security Headers, WebAuthn & RBAC
  console.log('\n--- TEST SUITE 4: End-to-End Auth, WebAuthn & RBAC Enforcement ---');
  const server = testApp.listen(4567);

  const tsSuffix = Date.now();
  const testEmail = `prof.verify.${tsSuffix}@college.edu`;
  const hodEmail = `hod.physics.${tsSuffix}@college.edu`;
  const otherDeptFacultyEmail = `faculty.chem.${tsSuffix}@college.edu`;
  const adminEmail = `admin.inst.${tsSuffix}@college.edu`;

  try {
    const password = 'SecurePassword123!';
    const baseUrl = 'http://localhost:4567/api';

    // Step A: Signup
    console.log(`\n  Step A: Signup with ${testEmail}`);
    const signupRes = await fetch(`${baseUrl}/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Prof. Test Verification',
        email: testEmail,
        department: 'Physics',
        password,
      }),
    });
    const signupJson = await signupRes.json();
    assert(signupRes.status === 200 || signupRes.status === 201, `Signup endpoint returned ${signupRes.status}`);
    assert(signupJson.success === true, 'Signup marked success');
    assert(signupJson.user?.email === testEmail, 'User created with correct email');
    assert(signupJson.user?.role === 'faculty', 'Signup defaults strictly to faculty role');

    // Step B: Unverified login & passwordless login rejection
    console.log(`\n  Step B: Verify unverified user and passwordless login are rejected`);
    const passwordlessAttempt = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail }),
    });
    assert(passwordlessAttempt.status === 401, 'Passwordless login without password/token rejected with HTTP 401');

    const wrongPasswordAttempt = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password: 'WrongPassword999!' }),
    });
    assert(wrongPasswordAttempt.status === 401, 'Wrong password rejected with HTTP 401');

    const unverifiedAttempt = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password }),
    });
    const unverifiedJson = await unverifiedAttempt.json();
    assert(unverifiedAttempt.status === 403, 'Unverified user login rejected with HTTP 403 Forbidden');
    assert(unverifiedJson.emailVerified === false, 'Response explicitly flags emailVerified: false');

    // Step C: Security Checks against Header/Token Spoofing
    console.log(`\n  Step C: Verify anti-spoofing (x-user-email and forged fg_jwt_ rejected)`);
    const spoofHeaderRes = await fetch(`${baseUrl}/users`, {
      headers: { 'x-user-email': 'priya.banerjee@college.edu' },
    });
    assert(spoofHeaderRes.status === 401 || spoofHeaderRes.status === 403, 'Forged x-user-email header rejected');

    const forgedJwtRes = await fetch(`${baseUrl}/users`, {
      headers: { Authorization: `Bearer fg_jwt_usr_5_forged` },
    });
    assert(forgedJwtRes.status === 401 || forgedJwtRes.status === 403, 'Unsigned fg_jwt_ token rejected');

    // Step D: Action code verification
    console.log(`\n  Step D: Verify action code execution`);
    const verifyActionRes = await fetch(`${baseUrl}/auth/verify-action-code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        oobCode: 'valid_test_token_sample',
      }),
    });
    const verifyActionJson = await verifyActionRes.json();
    assert(verifyActionRes.status === 200, 'Action code verification returned HTTP 200');
    assert(verifyActionJson.success === true, 'Verification marked success');
    assert(verifyActionJson.user?.emailVerified === true, 'User record marked emailVerified: true');
    assert(verifyActionJson.user?.status === 'active', 'User status transitioned to "active"');

    // Step E: Verified password sign-in succeeds cleanly via real Firebase Identity Toolkit
    console.log(`\n  Step E: Verify authenticated login with verified Firebase password`);
    const loginAfter = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, password }),
    });
    const loginJsonAfter = await loginAfter.json();
    assert(loginAfter.status === 200, 'Verified user password login succeeded with HTTP 200');
    assert(
      typeof loginJsonAfter.accessToken === 'string' && loginJsonAfter.accessToken.startsWith('fg_tok_'),
      'Cryptographically signed fg_tok_ accessToken returned'
    );

    const facultyToken = loginJsonAfter.accessToken;

    // Step F: RBAC Boundary Verification (Faculty cannot call Admin APIs or switch departments)
    console.log(`\n  Step F: Verify RBAC & department isolation for signed-in Faculty user`);
    const meRes = await fetch(`${baseUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${facultyToken}` },
    });
    assert(meRes.status === 200, 'Signed session resolves /auth/me with HTTP 200');

    const facultyAdminRoute = await fetch(`${baseUrl}/users`, {
      headers: { Authorization: `Bearer ${facultyToken}` },
    });
    assert(facultyAdminRoute.status === 403, 'Faculty user blocked from Admin /users API (403)');

    const selfDeptEscalation = await fetch(`${baseUrl}/profile`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${facultyToken}`,
      },
      body: JSON.stringify({ department: 'Administration' }),
    });
    assert(selfDeptEscalation.status === 403, 'Faculty cannot reassign their own department (403)');

    // Step G: Verify /auth/check-verification does not leak tokens without idToken
    const checkStatusRes = await fetch(`${baseUrl}/auth/check-verification`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail }),
    });
    const checkStatusJson = await checkStatusRes.json();
    assert(checkStatusRes.status === 200, 'Check verification status returned HTTP 200');
    assert(checkStatusJson.emailVerified === true, 'Backend confirmed true verification state');
    assert(checkStatusJson.accessToken === null, 'Check status without idToken does not issue session token');

    // Step H: Public-to-auth institutional policy endpoint & Unauthenticated endpoint guards
    console.log(`\n  Step H: Verify /settings/public default OFF policy & 401 unauthenticated guards`);
    const unauthSettingsRes = await fetch(`${baseUrl}/settings/public`);
    assert(unauthSettingsRes.status === 401, 'Unauthenticated /settings/public blocked with HTTP 401');

    const pubSettingsRes = await fetch(`${baseUrl}/settings/public`, {
      headers: { Authorization: `Bearer ${facultyToken}` },
    });
    const pubSettingsJson = await pubSettingsRes.json();
    assert(pubSettingsRes.status === 200, 'Authenticated /settings/public returned HTTP 200');
    assert(pubSettingsJson.policy?.approvalRequired === false, 'Default document approval workflow is OFF (false)');

    for (const protectedPath of ['/admin/documents', '/permissions', '/submissions', '/support/tickets']) {
      const unauthRes = await fetch(`${baseUrl}${protectedPath}`);
      assert(unauthRes.status === 401, `Unauthenticated ${protectedPath} blocked with HTTP 401`);
    }

    // Faculty RBAC boundary checks on extended routes
    const facultySettingsPost = await fetch(`${baseUrl}/admin/settings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${facultyToken}` },
      body: JSON.stringify({ approvalRequired: true }),
    });
    assert(facultySettingsPost.status === 403, 'Faculty cannot mutate /admin/settings (403)');

    const facultyCreateDept = await fetch(`${baseUrl}/departments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${facultyToken}` },
      body: JSON.stringify({ name: 'Unauthorized Dept', code: 'UND' }),
    });
    assert(facultyCreateDept.status === 403, 'Faculty cannot create departments (403)');

    const facultyReviewSub = await fetch(`${baseUrl}/submissions/sub_fake/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${facultyToken}` },
      body: JSON.stringify({ decision: 'approved' }),
    });
    assert(facultyReviewSub.status === 403, 'Faculty cannot review document submissions (403)');

    // Step I: Real HOD (Physics) vs Full Admin RBAC scope checks
    console.log(`\n  Step I: Verify HOD department-scope isolation and Full Admin institution scope`);
    if (supabaseClient) {
      await supabaseClient.from('profiles').insert([
        { email: hodEmail, full_name: 'Dr. HOD Physics', department_name: 'Physics', role: 'head_of_dept', status: 'active', email_verified: true },
        { email: otherDeptFacultyEmail, full_name: 'Dr. Chem Faculty', department_name: 'Chemistry', role: 'faculty', status: 'active', email_verified: true },
        { email: adminEmail, full_name: 'Admin Inst', department_name: 'Administration', role: 'admin', status: 'active', email_verified: true },
      ]);
    }

    const hodToken = issueSignedSessionToken({
      id: `hod_${tsSuffix}`,
      email: hodEmail,
      role: 'head_of_dept',
      department: 'Physics',
    });
    const adminToken = issueSignedSessionToken({
      id: `admin_${tsSuffix}`,
      email: adminEmail,
      role: 'admin',
      department: 'Administration',
    });

    const hodUsersRes = await fetch(`${baseUrl}/users`, {
      headers: { Authorization: `Bearer ${hodToken}` },
    });
    const hodUsersJson = await hodUsersRes.json();
    assert(hodUsersRes.status === 200, 'HOD allowed on GET /users (HTTP 200)');
    const hodLeakedChem = (hodUsersJson.users || []).some((u) => u.department === 'Chemistry');
    assert(!hodLeakedChem, 'HOD /users list strictly excludes Chemistry faculty');

    const hodSettingsPost = await fetch(`${baseUrl}/admin/settings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${hodToken}` },
      body: JSON.stringify({ approvalRequired: true }),
    });
    assert(hodSettingsPost.status === 403, 'HOD blocked from global POST /admin/settings (403)');

    const hodCreateDept = await fetch(`${baseUrl}/departments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${hodToken}` },
      body: JSON.stringify({ name: 'HOD Rogue Dept', code: 'HRD' }),
    });
    assert(hodCreateDept.status === 403, 'HOD blocked from POST /departments (403)');

    const adminSettingsGet = await fetch(`${baseUrl}/admin/settings`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(adminSettingsGet.status === 200, 'Full Admin accesses GET /admin/settings (200)');

    const adminUsersRes = await fetch(`${baseUrl}/users`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const adminUsersJson = await adminUsersRes.json();
    assert(adminUsersRes.status === 200, 'Full Admin accesses institution-wide GET /users (200)');
    assert(
      !supabaseClient || (adminUsersJson.users || []).some((u) => u.department === 'Chemistry'),
      'Full Admin sees cross-department faculty including Chemistry'
    );

    const chemUserRow = (adminUsersJson.users || []).find((u) => u.email === otherDeptFacultyEmail);
    const adminUserRow = (adminUsersJson.users || []).find((u) => u.email === adminEmail);

    // Step J: Security headers, Honeypot bot block, Cross-Dept HOD Audit/Account blocks
    console.log('\n  Step J: Verify security headers, bot honeypot, reports & HOD cross-dept audit blocks');
    const healthResp = await fetch(`${baseUrl}/health`);
    assert(healthResp.headers.get('x-content-type-options') === 'nosniff', 'Header X-Content-Type-Options: nosniff set');
    assert(healthResp.headers.get('x-frame-options') === 'DENY', 'Header X-Frame-Options: DENY set');
    assert(
      (healthResp.headers.get('cache-control') || '').includes('no-store'),
      'Private /api Cache-Control: no-store set'
    );

    const botTrapRes = await fetch(`${baseUrl}/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Bot', email: 'bot@college.edu', department: 'Physics', website: 'http://spam.example' }),
    });
    assert(botTrapRes.status === 400, 'Honeypot spam signup rejected cleanly with HTTP 400');

    if (chemUserRow?.id) {
      const hodChemAudit = await fetch(`${baseUrl}/audit/users/${chemUserRow.id}`, {
        headers: { Authorization: `Bearer ${hodToken}` },
      });
      assert(hodChemAudit.status === 403, 'HOD blocked from cross-department user audit drill-down (403)');

      const hodChemSuspend = await fetch(`${baseUrl}/users/${chemUserRow.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${hodToken}` },
        body: JSON.stringify({ status: 'suspended', reason: 'Cross-dept test' }),
      });
      assert(hodChemSuspend.status === 403, 'HOD blocked from suspending Chemistry user (403)');
    }

    if (adminUserRow?.id) {
      const hodRevokeAdmin = await fetch(`${baseUrl}/users/${adminUserRow.id}/revoke-sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${hodToken}` },
        body: JSON.stringify({ reason: 'Unauthorized attempt' }),
      });
      assert(hodRevokeAdmin.status === 403, 'HOD blocked from revoking Admin account sessions (403)');
    }

    // Verify Reports analytics & Storage summary return real structured responses without errors
    const [facReportRes, hodReportRes, storageSumRes] = await Promise.all([
      fetch(`${baseUrl}/reports/analytics`, { headers: { Authorization: `Bearer ${facultyToken}` } }),
      fetch(`${baseUrl}/reports/analytics?department=Chemistry`, { headers: { Authorization: `Bearer ${hodToken}` } }),
      fetch(`${baseUrl}/admin/storage-summary`, { headers: { Authorization: `Bearer ${adminToken}` } }),
    ]);
    const hodReportJson = await hodReportRes.json();
    const storageSumJson = await storageSumRes.json();
    assert(facReportRes.status === 200, 'Faculty personal analytics report returns HTTP 200');
    assert(
      hodReportRes.status === 200 && (hodReportJson.analytics?.scope || '').includes('Physics'),
      'HOD report remains scoped to Physics even when ?department=Chemistry supplied'
    );
    assert(
      storageSumRes.status === 200 && storageSumJson.storage?.bucketPrivate === true,
      'Admin storage summary returns private bucket configuration'
    );

    // Step K: Real Cryptographic WebAuthn Passkey Registration & Sign-In Assertion Test
    console.log('\n  Step K: Verify real FIDO2/WebAuthn P-256 registration & login signature verification');
    const regChallRes = await fetch(`${baseUrl}/auth/passkey/register-challenge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${facultyToken}` },
      body: JSON.stringify({ email: testEmail }),
    });
    const regChallJson = await regChallRes.json();
    assert(regChallRes.status === 200 && Boolean(regChallJson.publicKeyOptions?.challenge), 'WebAuthn registration challenge generated');
    assert(
      regChallJson.publicKeyOptions?.authenticatorSelection?.authenticatorAttachment === 'platform' &&
      regChallJson.publicKeyOptions?.authenticatorSelection?.userVerification === 'required' &&
      !regChallJson.qrUrl,
      'Registration enforces platform authenticator, user verification, and omits QR cross-device pairing'
    );

    const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
    const jwk = publicKey.export({ format: 'jwk' });
    const xBuf = Buffer.from(jwk.x, 'base64url');
    const yBuf = Buffer.from(jwk.y, 'base64url');
    const cosePubKey = encodeCborSimpleMap([
      [1, 2],
      [3, -7],
      [-1, 1],
      [-2, xBuf],
      [-3, yBuf],
    ]);
    const rpIdHash = crypto.createHash('sha256').update(regChallJson.publicKeyOptions.rp.id).digest();
    const credIdRaw = crypto.randomBytes(16);
    const credIdB64 = credIdRaw.toString('base64url');
    const flagsBuf = Buffer.from([0x41]); // UP + AT
    const signCountBuf = Buffer.alloc(4);
    signCountBuf.writeUInt32BE(1, 0);
    const aaguidBuf = Buffer.alloc(16, 0);
    const credLenBuf = Buffer.alloc(2);
    credLenBuf.writeUInt16BE(credIdRaw.length, 0);
    const authDataReg = Buffer.concat([rpIdHash, flagsBuf, signCountBuf, aaguidBuf, credLenBuf, credIdRaw, cosePubKey]);
    const attObj = encodeCborSimpleMap([
      ['fmt', 'none'],
      ['attStmt', Buffer.from([0xa0])],
      ['authData', authDataReg],
    ]);
    // Fix raw empty CBOR map inside attObj manually by re-encoding with real map
    const attParts = [cborEncodeUint(5, 3)];
    for (const [k, v] of [['fmt', 'none'], ['authData', authDataReg]]) {
      const kb = Buffer.from(k, 'utf8');
      attParts.push(cborEncodeUint(3, kb.length), kb);
      if (Buffer.isBuffer(v)) attParts.push(cborEncodeUint(2, v.length), v);
      else {
        const sb = Buffer.from(v, 'utf8');
        attParts.push(cborEncodeUint(3, sb.length), sb);
      }
    }
    attParts.push(cborEncodeUint(3, 7), Buffer.from('attStmt', 'utf8'), cborEncodeUint(5, 0));
    const validAttObj = Buffer.concat(attParts);
    const regClientData = Buffer.from(
      JSON.stringify({
        type: 'webauthn.create',
        challenge: regChallJson.publicKeyOptions.challenge,
        origin: `http://${regChallJson.publicKeyOptions.rp.id === 'localhost' ? '127.0.0.1:4567' : regChallJson.publicKeyOptions.rp.id}:4567`.replace(':4567:4567', ':4567'),
      })
    );
    // Use exact http://localhost:4567 origin expected by Express localhost host
    const regClientDataLocal = Buffer.from(
      JSON.stringify({
        type: 'webauthn.create',
        challenge: regChallJson.publicKeyOptions.challenge,
        origin: 'http://localhost:4567',
      })
    );
    void attObj;
    void regClientData;

    const regVerifyRes = await fetch(`${baseUrl}/auth/passkey/register-verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${facultyToken}` },
      body: JSON.stringify({
        sessionId: regChallJson.sessionId,
        deviceName: 'Test ECDSA Key',
        credential: {
          id: credIdB64,
          rawId: credIdB64,
          type: 'public-key',
          response: {
            clientDataJSON: regClientDataLocal.toString('base64url'),
            attestationObject: validAttObj.toString('base64url'),
            transports: ['internal'],
          },
        },
      }),
    });
    assert(regVerifyRes.status === 200, 'WebAuthn ECDSA registration attested & verified (200)');

    // Perform cryptographic assertion sign-in
    const loginChallRes = await fetch(`${baseUrl}/auth/passkey/login-challenge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail }),
    });
    const loginChallJson = await loginChallRes.json();
    assert(loginChallRes.status === 200 && Boolean(loginChallJson.publicKeyOptions?.challenge), 'WebAuthn login challenge issued');

    const authClientData = Buffer.from(
      JSON.stringify({
        type: 'webauthn.get',
        challenge: loginChallJson.publicKeyOptions.challenge,
        origin: 'http://localhost:4567',
      })
    );
    const authSignCount = Buffer.alloc(4);
    authSignCount.writeUInt32BE(2, 0);
    const authDataLogin = Buffer.concat([rpIdHash, Buffer.from([0x01]), authSignCount]);
    const clientDataHash = crypto.createHash('sha256').update(authClientData).digest();
    const signer = crypto.createSign('SHA256');
    signer.update(Buffer.concat([authDataLogin, clientDataHash]));
    signer.end();
    const derSig = signer.sign(privateKey);

    const loginPasskeyVerify = await fetch(`${baseUrl}/auth/passkey/login-verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: loginChallJson.sessionId,
        credential: {
          id: credIdB64,
          rawId: credIdB64,
          type: 'public-key',
          response: {
            clientDataJSON: authClientData.toString('base64url'),
            authenticatorData: authDataLogin.toString('base64url'),
            signature: derSig.toString('base64url'),
          },
        },
      }),
    });
    const loginPasskeyJson = await loginPasskeyVerify.json();
    assert(
      loginPasskeyVerify.status === 200 && Boolean(loginPasskeyJson.accessToken?.startsWith('fg_tok_')),
      'Cryptographic WebAuthn login verified and signed session issued (200)'
    );

    // Verify discoverable (email-less) passkey login flow as well
    const discChallRes = await fetch(`${baseUrl}/auth/passkey/login-challenge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    const discChallJson = await discChallRes.json();
    assert(discChallRes.status === 200 && Boolean(discChallJson.publicKeyOptions?.challenge), 'Discoverable (email-less) passkey challenge issued');

    const discClientData = Buffer.from(
      JSON.stringify({
        type: 'webauthn.get',
        challenge: discChallJson.publicKeyOptions.challenge,
        origin: 'http://localhost:4567',
      })
    );
    const discSignCount = Buffer.alloc(4);
    discSignCount.writeUInt32BE(0, 0); // Simulate platform authenticator reporting signCount=0
    const discAuthData = Buffer.concat([rpIdHash, Buffer.from([0x05]), discSignCount]);
    const discClientDataHash = crypto.createHash('sha256').update(discClientData).digest();
    const discSigner = crypto.createSign('SHA256');
    discSigner.update(Buffer.concat([discAuthData, discClientDataHash]));
    discSigner.end();
    const discVerifyRes = await fetch(`${baseUrl}/auth/passkey/login-verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: discChallJson.sessionId,
        credential: {
          id: credIdB64,
          rawId: credIdB64,
          type: 'public-key',
          response: {
            clientDataJSON: discClientData.toString('base64url'),
            authenticatorData: discAuthData.toString('base64url'),
            signature: discSigner.sign(privateKey).toString('base64url'),
          },
        },
      }),
    });
    const discVerifyJson = await discVerifyRes.json();
    assert(
      discVerifyRes.status === 200 && Boolean(discVerifyJson.accessToken?.startsWith('fg_tok_')),
      'Discoverable passkey login verified credential against user UUID and issued signed session (200)'
    );

    // Step L: Account suspension + forced session revocation immediately invalidates active token
    console.log('\n  Step L: Verify real suspension & session token invalidation');
    const facUsersList = await (await fetch(`${baseUrl}/users`, { headers: { Authorization: `Bearer ${adminToken}` } })).json();
    const facUserRow = (facUsersList.users || []).find((u) => u.email === testEmail);
    if (facUserRow?.id) {
      const noReasonRes = await fetch(`${baseUrl}/users/${facUserRow.id}/revoke-sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ reason: '' }),
      });
      assert(noReasonRes.status === 400, 'Session revocation rejects empty reason (400)');

      const suspendRes = await fetch(`${baseUrl}/users/${facUserRow.id}/revoke-sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ reason: 'Automated suspension test', suspendAccount: true }),
      });
      assert(suspendRes.status === 200, 'Admin suspended Faculty account & terminated active sessions (200)');

      const revokedTokenMe = await fetch(`${baseUrl}/auth/me`, {
        headers: { Authorization: `Bearer ${facultyToken}` },
      });
      assert(revokedTokenMe.status === 401, 'Previously valid faculty session token rejected after revocation (401)');
    }

    const statusRes = await fetch(`${baseUrl}/system/status`);
    const statusJson = await statusRes.json();
    assert(
      statusRes.status === 200 &&
        typeof statusJson.auth?.active === 'boolean' &&
        statusJson.auth?.active === true &&
        statusJson.auth?.provider === 'FIREBASE_ADMIN',
      '/api/system/status reports live boolean Firebase Admin status accurately'
    );

    // Step M: Public department loading, Vercel catch-all handler, & signup validation
    console.log('\n  Step M: Verify public departments API, Vercel catch-all routing, & signup validation');
    const pubDeptRes = await fetch(`${baseUrl}/public/departments`);
    const pubDeptJson = await pubDeptRes.json();
    assert(pubDeptRes.status === 200 && pubDeptJson.success === true, 'Unauthenticated GET /api/public/departments returns HTTP 200');
    assert(pubDeptJson.state === 'ready', 'Public departments payload returns state === "ready"');
    assert(
      Boolean(pubDeptRes.headers.get('x-request-id')) && pubDeptJson.requestId === pubDeptRes.headers.get('x-request-id'),
      'Response includes matching X-Request-Id correlation header and JSON requestId'
    );
    const pubDepts = pubDeptJson.departments || [];
    assert(pubDepts.length > 0, `Public departments list is non-empty (${pubDepts.length} active departments)`);
    assert(
      pubDepts.every((d) => d.id && d.name && !('description' in d) && !('archived_by' in d) && !('archived_at' in d)),
      'Public departments API returns minimal projection without internal fields'
    );

    // Verify Vercel entrypoint api/index.js preserves /api/public/departments both directly and via ?__fg_path=
    const vercelServer = http.createServer(vercelApiHandler).listen(0);
    try {
      const vercelPort = vercelServer.address().port;
      const vercelPubRes = await fetch(`http://127.0.0.1:${vercelPort}/api/public/departments`);
      const vercelPubJson = await vercelPubRes.json();
      assert(
        vercelPubRes.status === 200 && vercelPubJson.state === 'ready' && (vercelPubJson.departments || []).length === pubDepts.length,
        'Vercel entrypoint api/index.js preserves /api/public/departments subpath accurately'
      );

      const vercelRewriteRes = await fetch(`http://127.0.0.1:${vercelPort}/api/index?__fg_path=public/departments`);
      const vercelRewriteJson = await vercelRewriteRes.json();
      assert(
        vercelRewriteRes.status === 200 &&
          vercelRewriteJson.state === 'ready' &&
          (vercelRewriteJson.departments || []).length === pubDepts.length,
        'Vercel rewrite /api/index?__fg_path=public/departments preserves subpath accurately'
      );
    } finally {
      vercelServer.close();
    }

    // Verify tampered / nonexistent department is rejected at signup & register-sync, and role escalation is blocked
    const firstActiveDept = pubDepts[0];
    const invalidDeptSignup = await fetch(`${baseUrl}/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Tamper User',
        email: `tamper_${tsSuffix}@college.edu`,
        departmentId: '00000000-0000-0000-0000-000000000000',
        department: 'Invented Rogue Dept',
        password: 'ValidPassword123!',
      }),
    });
    assert(invalidDeptSignup.status === 400, 'POST /auth/signup rejects nonexistent department with HTTP 400');

    const invalidDeptSync = await fetch(`${baseUrl}/auth/register-sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Tamper Sync User',
        email: `tampersync_${tsSuffix}@college.edu`,
        departmentId: '00000000-0000-0000-0000-000000000000',
        department: 'Invented Rogue Dept',
        role: 'admin',
      }),
    });
    assert(invalidDeptSync.status === 400, 'POST /auth/register-sync rejects nonexistent department with HTTP 400');

    const validSyncEmail = `deptsync_${tsSuffix}@college.edu`;
    const validSyncRes = await fetch(`${baseUrl}/auth/register-sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Prof. Dept Sync',
        email: validSyncEmail,
        departmentId: firstActiveDept.id,
        department: firstActiveDept.name,
        role: 'admin', // Attempt privilege escalation via signup payload
      }),
    });
    const validSyncJson = await validSyncRes.json();
    assert(
      (validSyncRes.status === 200 || validSyncRes.status === 201) &&
        validSyncJson.user?.role === 'faculty' &&
        validSyncJson.user?.department === firstActiveDept.name,
      'POST /auth/register-sync enforces role="faculty" and persists active institutional department'
    );
    if (supabaseClient) {
      await supabaseClient.from('profiles').delete().eq('email', validSyncEmail);
    }

    // Admin creates -> duplicate guard -> public signup reflects -> archive hides -> HOD/Faculty 403 -> restore -> delete cleanup
    const tempDeptName = `QA Robotics ${tsSuffix}`;
    let createdDeptId = null;
    try {
      const adminCreateDeptRes = await fetch(`${baseUrl}/departments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ name: tempDeptName, code: `QAR${String(tsSuffix).slice(-4)}` }),
      });
      const adminCreateDeptJson = await adminCreateDeptRes.json();
      createdDeptId = adminCreateDeptJson.department?.id || null;
      assert(
        adminCreateDeptRes.status === 201 && Boolean(createdDeptId),
        'Admin creates new active department (HTTP 201)'
      );

      const dupDeptRes = await fetch(`${baseUrl}/departments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ name: tempDeptName.toLowerCase(), code: `DUP${String(tsSuffix).slice(-4)}` }),
      });
      assert(dupDeptRes.status === 409, 'Case-insensitive duplicate department rejected with HTTP 409');

      const pubAfterCreate = await (await fetch(`${baseUrl}/public/departments`)).json();
      assert(
        (pubAfterCreate.departments || []).some((d) => d.id === createdDeptId),
        'Newly created active department immediately appears in GET /api/public/departments'
      );

      const chemFacultyToken = issueSignedSessionToken({
        id: `chem_${tsSuffix}`,
        email: otherDeptFacultyEmail,
        role: 'faculty',
        department: 'Chemistry',
      });
      const facCreateBlock = await fetch(`${baseUrl}/departments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${chemFacultyToken}` },
        body: JSON.stringify({ name: `Fac Rogue ${tsSuffix}`, code: 'FRG' }),
      });
      assert(facCreateBlock.status === 403, 'Faculty blocked from creating departments (HTTP 403)');

      const hodArchiveBlock = await fetch(`${baseUrl}/departments/${createdDeptId}/archive`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${hodToken}` },
        body: JSON.stringify({ archived: true }),
      });
      assert(hodArchiveBlock.status === 403, 'HOD blocked from archiving institution departments (HTTP 403)');

      const adminArchiveRes = await fetch(`${baseUrl}/departments/${createdDeptId}/archive`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ archived: true }),
      });
      assert(adminArchiveRes.status === 200, 'Admin archives test department (HTTP 200)');

      const pubAfterArchive = await (await fetch(`${baseUrl}/public/departments`)).json();
      assert(
        !(pubAfterArchive.departments || []).some((d) => d.id === createdDeptId),
        'Archived department disappears from public signup GET /api/public/departments'
      );

      const archivedDeptSignup = await fetch(`${baseUrl}/auth/register-sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Archived Dept User',
          email: `arch_${tsSuffix}@college.edu`,
          departmentId: createdDeptId,
          department: tempDeptName,
        }),
      });
      assert(archivedDeptSignup.status === 400, 'Signup against archived department rejected with HTTP 400');

      const adminRestoreRes = await fetch(`${baseUrl}/departments/${createdDeptId}/archive`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ archived: false }),
      });
      assert(adminRestoreRes.status === 200, 'Admin restores test department (HTTP 200)');

      const pubAfterRestore = await (await fetch(`${baseUrl}/public/departments`)).json();
      assert(
        (pubAfterRestore.departments || []).some((d) => d.id === createdDeptId),
        'Restored department reappears in GET /api/public/departments'
      );
    } finally {
      if (createdDeptId) {
        await fetch(`${baseUrl}/departments/${createdDeptId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${adminToken}` },
        }).catch(() => {});
      }
    }
  } finally {
    if (supabaseClient) {
      await supabaseClient
        .from('profiles')
        .delete()
        .in('email', [testEmail, hodEmail, otherDeptFacultyEmail, adminEmail]);
    }
    try {
      const fbUser = await getAuth().getUserByEmail(testEmail);
      if (fbUser?.uid) await getAuth().deleteUser(fbUser.uid);
    } catch {
      // Ignore Firebase cleanup if user already absent
    }
    server.close();
  }

  console.log('\n=============================================================');
  console.log(`🎉 ALL TESTS COMPLETED: ${passedTests}/${totalTests} PASSED`);
  console.log('=============================================================\n');
}

runTestSuite().catch((err) => {
  console.error('\n❌ TEST SUITE FAILED:', err);
  process.exit(1);
});
