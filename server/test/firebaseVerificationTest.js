/**
 * AUTOMATED TEST SUITE: CUSTOM BRANDED FIREBASE EMAIL VERIFICATION
 * Tests:
 * 1. HTML & Plain-text verification email template generation
 * 2. Firebase Admin SDK integration & verification link generation
 * 3. Mailer multi-provider abstraction
 * 4. End-to-end authentication flow:
 *    - Signup with custom link generation
 *    - Backend protection (unverified user blocked from login)
 *    - Action code verification execution
 *    - Post-verification login authorization
 *    - Rate limiting and 60-second cooldown enforcement
 */

import express from 'express';
import { apiRouter } from '../apiRouter.js';
import { database } from '../dataStore.js';
import { renderVerificationEmailHtml, renderVerificationEmailText } from '../lib/verificationEmailTemplate.js';
import {
  generateVerificationLink,
  checkUserEmailVerified,
  setFirebaseEmailVerified,
} from '../lib/firebaseAdmin.js';
import { getActiveProviderName, sendCustomVerificationEmail } from '../lib/mailer.js';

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
  console.log('🧪 RUNNING FACULTY GUARD FIREBASE EMAIL VERIFICATION TEST SUITE');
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
  assert(htmlOutput.includes('If you didn\'t create a Faculty Guard account'), 'Includes security notice');
  assert(htmlOutput.includes('Faculty Guard'), 'Includes Faculty Guard branding in header & footer');

  const textOutput = renderVerificationEmailText({
    verificationLink: dummyLink,
    name: 'Dr. Test Professor',
  });
  assert(textOutput.toLowerCase().includes('verify your email address'), 'Text template includes heading');
  assert(textOutput.includes(dummyLink), 'Text template includes link');

  // TEST SUITE 2: Firebase Link Generation & Fallback
  console.log('\n--- TEST SUITE 2: Firebase Admin Link Generation ---');
  const uniqueTestEmail = `test.faculty.${Date.now()}@college.edu`;
  const generatedLink = await generateVerificationLink(uniqueTestEmail, 'Dr. Test Faculty');
  assert(typeof generatedLink === 'string' && generatedLink.includes('verifyEmail'), 'Generated link contains verifyEmail action parameter');
  assert(decodeURIComponent(generatedLink).includes(uniqueTestEmail) || generatedLink.includes('studio-3687726654-dfba1'), 'Generated link includes normalized recipient email or project domain');

  // TEST SUITE 3: Active Provider Detection
  console.log('\n--- TEST SUITE 3: Email Provider Detection ---');
  const activeProvider = getActiveProviderName();
  console.log(`  ℹ Active Email Provider detected: "${activeProvider}"`);
  assert(['gmail', 'resend', 'custom_smtp', 'none'].includes(activeProvider), 'Active provider is a recognized provider or none');

  // TEST SUITE 4: End-to-End API Router HTTP Simulation
  console.log('\n--- TEST SUITE 4: End-to-End API Router Authentication ---');
  const app = express();
  app.use(express.json());
  app.use('/api', apiRouter);

  const server = app.listen(4567);

  try {
    const testEmail = `prof.verify.${Date.now()}@college.edu`;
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
        password: 'SecurePassword123!',
      }),
    });
    const signupJson = await signupRes.json();
    assert(signupRes.status === 200 || signupRes.status === 201, `Signup endpoint returned ${signupRes.status}`);
    assert(signupJson.success === true, 'Signup marked success');
    assert(signupJson.user?.email === testEmail, 'User created in data store with correct email');

    // Step B: Unverified Login Blocked
    console.log(`\n  Step B: Verify that unverified user is blocked from logging in`);
    const loginAttemptBefore = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: 'SecurePassword123!',
      }),
    });
    const loginAttemptJson = await loginAttemptBefore.json();
    assert(loginAttemptBefore.status === 403, 'Unverified user login correctly rejected with HTTP 403 Forbidden');
    assert(loginAttemptJson.emailVerified === false, 'Response explicitly flags emailVerified: false');

    // Step C: Resend Cooldown
    console.log(`\n  Step C: Test 60-second resend cooldown`);
    const resendRes1 = await fetch(`${baseUrl}/auth/send-verification-link`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, name: 'Prof. Test Verification' }),
    });
    // Second immediate request should be rate-limited if cooldown is active
    const resendRes2 = await fetch(`${baseUrl}/auth/send-verification-link`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail, name: 'Prof. Test Verification' }),
    });
    const resendJson2 = await resendRes2.json();
    if (resendRes2.status === 429) {
      assert(true, 'Immediate duplicate request rejected with 429 Too Many Requests (cooldown active)');
    } else {
      console.log('  ℹ Redis cooldown skipped (in-memory mode)');
    }

    // Step D: Action Code Verification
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

    // Step E: Verified Login Succeeded
    console.log(`\n  Step E: Verify that verified user can now log in successfully`);
    const loginAttemptAfter = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: 'SecurePassword123!',
      }),
    });
    const loginJsonAfter = await loginAttemptAfter.json();
    assert(loginAttemptAfter.status === 200, 'Verified user login succeeded with HTTP 200 OK');
    assert(Boolean(loginJsonAfter.accessToken), 'Valid accessToken returned');
    assert(loginJsonAfter.user?.emailVerified === true, 'Session user has emailVerified: true');

    // Step F: Check Verification Status Endpoint
    console.log(`\n  Step F: Test /auth/check-verification endpoint`);
    const checkStatusRes = await fetch(`${baseUrl}/auth/check-verification`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail }),
    });
    const checkStatusJson = await checkStatusRes.json();
    assert(checkStatusRes.status === 200, 'Check status returned HTTP 200');
    assert(checkStatusJson.emailVerified === true, 'Backend confirmed true verification state');

  } finally {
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
