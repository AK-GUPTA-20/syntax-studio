import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as OTPAuth from 'otpauth';
import './unitTestIsolation.js';

import {
  adminLogin,
  enrollAdminMfaStart,
  enrollAdminMfaConfirm,
  verifyAdminMfaChallenge,
  verifyAdminStepUp,
  getAdminMfaStatus,
  regenerateAdminRecoveryCodes,
  resetAdminMfa,
  adminLogout,
} from '../src/controllers/authController.js';
import {
  requireAdmin,
  requireStepUp,
  resolveAdminUser,
} from '../src/middleware/authMiddleware.js';
import { hppProtection } from '../src/middleware/hppProtection.js';
import { noSqlInjectionSanitizer } from '../src/middleware/noSqlInjectionSanitizer.js';
import { createFailClosedLimiterGuard } from '../src/middleware/rateLimiter.js';
import { validateUploadFile, sanitizeFolderPath } from '../src/utils/fileSecurity.js';
import { validateUrlForSsrf } from '../src/utils/ssrfProtection.js';
import { sanitizeLogData } from '../src/utils/logSanitizer.js';
import {
  generateAdminJwt,
  verifyAdminJwt,
  clearRevokedTokensForTest,
} from '../src/utils/jwtSecurity.js';
import {
  clearMfaForTest,
  getMfaStatus,
} from '../src/services/mfaService.js';
import { ADMIN_HOST_SESSION_COOKIE } from '../src/utils/cookieSession.js';
import { getAdminAuth } from '../src/firebase/firebaseAdmin.js';
import { config } from '../src/config/env.js';

function createMockRes() {
  return {
    statusCode: 200,
    headers: {},
    cookies: [],
    clearedCookies: [],
    payload: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.payload = body;
      return this;
    },
    setHeader(k, v) {
      this.headers[k.toLowerCase()] = v;
    },
    cookie(name, val, opts) {
      this.cookies.push({ name, val, opts });
    },
    clearCookie(name, opts) {
      this.clearedCookies.push({ name, opts });
    },
  };
}

function generateTotpCode(secretBase32, offsetSeconds = 0) {
  const totp = new OTPAuth.TOTP({
    issuer: 'Syntax Studio',
    label: 'admin@syntaxstudio.dev',
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
    secret: OTPAuth.Secret.fromBase32(secretBase32),
  });
  return totp.generate({ timestamp: Date.now() + offsetSeconds * 1000 });
}

test('MFA full lifecycle: enrollment gate, QR code, replay protection, attempt limit, recovery codes, step-up & logout revocation', async () => {
  await clearMfaForTest();
  clearRevokedTokensForTest();

  // Temporarily allow deterministic test password via ADMIN_ACCESS_TOKEN fallback if bcrypt hash password isn't known in env
  const originalAdminPass = config.adminPassword;
  config.adminPassword = 'Phase2Test!Password#2026';

  try {
    // 1. Admin login with password MUST NOT issue a session cookie before MFA setup/verify
    const loginRes = createMockRes();
    await adminLogin(
      {
        body: { password: config.adminPassword },
        ip: '127.0.0.1',
        headers: { 'user-agent': 'security-test' },
      },
      loginRes,
      (err) => { throw err; }
    );
    assert.equal(loginRes.statusCode, 200);
    assert.equal(loginRes.payload.data.authenticated, false);
    assert.equal(loginRes.payload.data.mfaSetupRequired, true);
    assert.equal(loginRes.cookies.length, 0);

    const setupToken = loginRes.payload.data.setupToken;
    assert.ok(setupToken);

    // Pre-session setup token must NEVER pass verifyAdminJwt or requireAdmin
    assert.throws(() => verifyAdminJwt(setupToken));
    const preAuthReq = {
      headers: { authorization: `Bearer ${setupToken}` },
      ip: '127.0.0.1',
      originalUrl: '/api/contact',
    };
    assert.equal(await resolveAdminUser(preAuthReq), null);

    // 2. Start MFA enrollment -> returns QR data URI & manual key; status never leaks secret
    const enrollStartRes = createMockRes();
    await enrollAdminMfaStart(
      { body: { setupToken }, headers: {}, ip: '127.0.0.1' },
      enrollStartRes,
      (err) => { throw err; }
    );
    assert.equal(enrollStartRes.statusCode, 200);
    assert.match(enrollStartRes.payload.data.qrDataUrl, /^data:image\/png;base64,/);
    const secretBase32 = enrollStartRes.payload.data.manualEntryKey;
    assert.ok(secretBase32 && secretBase32.length >= 16);

    const preStatus = await getMfaStatus();
    assert.equal(preStatus.enrolled, false);
    assert.equal(preStatus.pendingSetup, true);
    assert.equal('encryptedSecret' in preStatus, false);

    // 3. Confirm MFA with wrong code fails (401)
    const badConfirmRes = createMockRes();
    await enrollAdminMfaConfirm(
      { body: { setupToken, code: '000000' }, headers: {}, ip: '127.0.0.1' },
      badConfirmRes,
      (err) => { throw err; }
    );
    assert.equal(badConfirmRes.statusCode, 401);

    // 4. Confirm MFA with valid live TOTP activates MFA, issues HttpOnly cookie + 8 recovery codes
    const codeStep0 = generateTotpCode(secretBase32, -30);
    const confirmRes = createMockRes();
    await enrollAdminMfaConfirm(
      {
        body: { setupToken, code: codeStep0 },
        headers: { 'x-forwarded-proto': 'https', 'user-agent': 'security-test' },
        ip: '127.0.0.1',
      },
      confirmRes,
      (err) => { throw err; }
    );
    assert.equal(confirmRes.statusCode, 200);
    assert.equal(confirmRes.payload.data.authenticated, true);
    const recoveryCodes = confirmRes.payload.data.recoveryCodes;
    assert.equal(recoveryCodes.length, 8);
    const sessionCookie = confirmRes.cookies.find((c) => c.name === ADMIN_HOST_SESSION_COOKIE);
    assert.ok(sessionCookie?.val);
    assert.equal(sessionCookie.opts.httpOnly, true);
    assert.equal(sessionCookie.opts.sameSite, 'strict');

    // Setup token is single-use and cannot be reused after confirmation
    const replaySetupRes = createMockRes();
    await enrollAdminMfaStart(
      { body: { setupToken }, headers: {}, ip: '127.0.0.1' },
      replaySetupRes,
      (err) => { throw err; }
    );
    assert.equal(replaySetupRes.statusCode, 401);

    // 5. Status endpoint hides TOTP secret & recovery code hashes
    const statusRes = createMockRes();
    await getAdminMfaStatus({}, statusRes, (err) => { throw err; });
    assert.equal(statusRes.statusCode, 200);
    assert.equal(statusRes.payload.data.enrolled, true);
    assert.equal(statusRes.payload.data.remainingRecoveryCodes, 8);
    assert.equal(JSON.stringify(statusRes.payload).includes(secretBase32), false);

    // 6. Alternate login bypass prevention: Firebase admin claim WITHOUT mfaVerified is rejected when MFA active
    const adminAuth = getAdminAuth();
    if (adminAuth) {
      const origVerifyIdToken = adminAuth.verifyIdToken;
      try {
        adminAuth.verifyIdToken = async () => ({
          uid: 'firebase_admin_uid',
          email: 'admin@syntaxstudio.dev',
          admin: true,
        });
        const firebaseBypassReq = {
          headers: { authorization: 'Bearer firebase.admin.claim.without.mfa' },
          ip: '127.0.0.1',
        };
        assert.equal(await resolveAdminUser(firebaseBypassReq), null);
      } finally {
        adminAuth.verifyIdToken = origVerifyIdToken;
      }
    }

    // 7. Subsequent login triggers MFA challenge (no cookie before verification)
    const login2Res = createMockRes();
    await adminLogin(
      { body: { password: config.adminPassword }, ip: '127.0.0.1', headers: {} },
      login2Res,
      (err) => { throw err; }
    );
    assert.equal(login2Res.payload.data.mfaRequired, true);
    assert.equal(login2Res.payload.data.mfaSetupRequired, false);
    assert.equal(login2Res.cookies.length, 0);
    const challengeToken = login2Res.payload.data.challengeToken;

    // 8. Replay protection: reusing the same TOTP step (-30s) fails
    const replayTotpRes = createMockRes();
    await verifyAdminMfaChallenge(
      { body: { challengeToken, code: codeStep0 }, headers: {}, ip: '127.0.0.1' },
      replayTotpRes,
      (err) => { throw err; }
    );
    assert.equal(replayTotpRes.statusCode, 401);
    assert.match(replayTotpRes.payload.message, /already used/i);

    // 9. Valid current step TOTP completes MFA challenge cleanly
    const codeStepCurrent = generateTotpCode(secretBase32, 0);
    const verifyRes = createMockRes();
    await verifyAdminMfaChallenge(
      {
        body: { challengeToken, code: codeStepCurrent },
        headers: { 'x-forwarded-proto': 'https', 'user-agent': 'security-test' },
        ip: '127.0.0.1',
      },
      verifyRes,
      (err) => { throw err; }
    );
    assert.equal(verifyRes.statusCode, 200);
    assert.equal(verifyRes.payload.data.authenticated, true);
    const verifiedCookie = verifyRes.cookies.find((c) => c.name === ADMIN_HOST_SESSION_COOKIE);
    assert.ok(verifiedCookie?.val);

    // Single-use challengeToken cannot be replayed after success
    const replayChallengeRes = createMockRes();
    await verifyAdminMfaChallenge(
      { body: { challengeToken, code: generateTotpCode(secretBase32, 30) }, headers: {}, ip: '127.0.0.1' },
      replayChallengeRes,
      (err) => { throw err; }
    );
    assert.equal(replayChallengeRes.statusCode, 401);

    // 10. Exhausting wrong MFA challenge attempts revokes challenge token
    const login3Res = createMockRes();
    await adminLogin(
      { body: { password: config.adminPassword }, ip: '127.0.0.1', headers: {} },
      login3Res,
      (err) => { throw err; }
    );
    const bruteforceToken = login3Res.payload.data.challengeToken;
    for (let i = 0; i < 5; i += 1) {
      const failRes = createMockRes();
      await verifyAdminMfaChallenge(
        { body: { challengeToken: bruteforceToken, code: '999999' }, headers: {}, ip: '127.0.0.1' },
        failRes,
        (err) => { throw err; }
      );
      assert.equal(failRes.statusCode, 401);
    }
    const postExhaustRes = createMockRes();
    await verifyAdminMfaChallenge(
      { body: { challengeToken: bruteforceToken, recoveryCode: recoveryCodes[0] }, headers: {}, ip: '127.0.0.1' },
      postExhaustRes,
      (err) => { throw err; }
    );
    assert.equal(postExhaustRes.statusCode, 401);
    assert.match(postExhaustRes.payload.message, /already been used or invalidated/i);

    // 11. Recovery code works ONCE and cannot be reused
    const login4Res = createMockRes();
    await adminLogin(
      { body: { password: config.adminPassword }, ip: '127.0.0.1', headers: {} },
      login4Res,
      (err) => { throw err; }
    );
    const recoveryChallenge = login4Res.payload.data.challengeToken;
    const recSuccessRes = createMockRes();
    await verifyAdminMfaChallenge(
      { body: { challengeToken: recoveryChallenge, recoveryCode: recoveryCodes[0] }, headers: {}, ip: '127.0.0.1' },
      recSuccessRes,
      (err) => { throw err; }
    );
    assert.equal(recSuccessRes.statusCode, 200);
    assert.equal(recSuccessRes.payload.data.remainingRecoveryCodes, 7);

    // Reuse of recoveryCodes[0] must fail
    const login5Res = createMockRes();
    await adminLogin(
      { body: { password: config.adminPassword }, ip: '127.0.0.1', headers: {} },
      login5Res,
      (err) => { throw err; }
    );
    const recReuseRes = createMockRes();
    await verifyAdminMfaChallenge(
      {
        body: { challengeToken: login5Res.payload.data.challengeToken, recoveryCode: recoveryCodes[0] },
        headers: {},
        ip: '127.0.0.1',
      },
      recReuseRes,
      (err) => { throw err; }
    );
    assert.equal(recReuseRes.statusCode, 401);

    // 12. Step-Up enforcement rejects stale stepUpAt with 428 STEP_UP_REQUIRED and accepts fresh TOTP header
    const staleJwt = generateAdminJwt({
      uid: 'admin_primary',
      stepUpAt: Date.now() - 25 * 60 * 1000,
    });
    const staleReq = {
      headers: { authorization: `Bearer ${staleJwt}` },
      ip: '127.0.0.1',
      originalUrl: '/api/settings',
    };
    const staleDecoded = verifyAdminJwt(staleJwt);
    staleReq.adminUser = staleDecoded;
    const staleRes = createMockRes();
    let stepUpNext = false;
    await requireStepUp({ maxAgeSeconds: 15 * 60 })(staleReq, staleRes, () => { stepUpNext = true; });
    assert.equal(stepUpNext, false);
    assert.equal(staleRes.statusCode, 428);
    assert.equal(staleRes.payload.code, 'STEP_UP_REQUIRED');

    // Fresh +30s TOTP step in X-MFA-Step-Up header succeeds
    const stepUpReq = {
      headers: {
        authorization: `Bearer ${staleJwt}`,
        'x-mfa-step-up': generateTotpCode(secretBase32, 30),
      },
      adminUser: staleDecoded,
      ip: '127.0.0.1',
      originalUrl: '/api/settings',
    };
    const stepUpRes = createMockRes();
    await requireStepUp({ maxAgeSeconds: 15 * 60 })(stepUpReq, stepUpRes, () => { stepUpNext = true; });
    assert.equal(stepUpNext, true);

    // 13. Recovery code rotation & MFA reset work and invalidate active session
    const regenReq = {
      adminUser: verifyAdminJwt(verifiedCookie.val),
      ip: '127.0.0.1',
      headers: {},
    };
    const regenRes = createMockRes();
    await regenerateAdminRecoveryCodes(regenReq, regenRes, (err) => { throw err; });
    assert.equal(regenRes.statusCode, 200);
    assert.equal(regenRes.payload.data.recoveryCodes.length, 8);

    // Logout immediately revokes JWT jti so copied token stops working
    const logoutRes = createMockRes();
    await adminLogout(
      { headers: { authorization: `Bearer ${verifiedCookie.val}` }, ip: '127.0.0.1' },
      logoutRes
    );
    assert.equal(logoutRes.statusCode, 200);

    const postLogoutReq = {
      headers: { authorization: `Bearer ${verifiedCookie.val}` },
      ip: '127.0.0.1',
      originalUrl: '/api/contact',
    };
    const postLogoutRes = createMockRes();
    let adminAllowed = false;
    await requireAdmin(postLogoutReq, postLogoutRes, () => { adminAllowed = true; });
    assert.equal(adminAllowed, false);
    assert.equal(postLogoutRes.statusCode, 403);

    // Reset MFA clears config
    const resetRes = createMockRes();
    await resetAdminMfa(
      { adminUser: verifyAdminJwt(staleJwt), headers: {}, ip: '127.0.0.1' },
      resetRes,
      (err) => { throw err; }
    );
    assert.equal(resetRes.statusCode, 200);
    assert.equal((await getMfaStatus()).enrolled, false);
  } finally {
    config.adminPassword = originalAdminPass;
    await clearMfaForTest();
    clearRevokedTokensForTest();
  }
});

test('Rate-limiter fail-closed guard returns 503 when Redis is configured but unavailable for auth routes, and fails open for public routes', async () => {
  let innerCalled = 0;
  const dummyLimiter = (req, res, next) => {
    innerCalled += 1;
    next();
  };

  const authGuard = createFailClosedLimiterGuard({
    limiter: dummyLimiter,
    failClosed: true,
    checkConfigured: () => true,
    checkReady: () => false,
  });

  const authRes = createMockRes();
  let authNext = false;
  authGuard({ ip: '127.0.0.1' }, authRes, () => { authNext = true; });
  assert.equal(authNext, false);
  assert.equal(authRes.statusCode, 503);
  assert.equal(authRes.headers['retry-after'], '30');
  assert.equal(innerCalled, 0);

  const publicGuard = createFailClosedLimiterGuard({
    limiter: dummyLimiter,
    failClosed: false,
    checkConfigured: () => true,
    checkReady: () => false,
  });

  const pubRes = createMockRes();
  let pubNext = false;
  publicGuard({ ip: '127.0.0.1' }, pubRes, () => { pubNext = true; });
  assert.equal(pubNext, true);
  assert.equal(innerCalled, 1);
});

test('API negative security tests: HPP, NoSQL injection, Prototype Pollution, SSRF, File Upload SVG/spoofing & Log redaction', () => {
  // 1. HPP duplicate query param rejected
  const hpp = hppProtection();
  const hppRes = createMockRes();
  let hppNext = false;
  hpp({ query: { limit: ['10', '999999'] } }, hppRes, () => { hppNext = true; });
  assert.equal(hppNext, false);
  assert.equal(hppRes.statusCode, 400);

  // 2a. NoSQL injection in query rejects immediately with 400
  const nosqlQueryRes = createMockRes();
  let nosqlQueryNext = false;
  noSqlInjectionSanitizer(
    { body: {}, query: { '$where': '1==1' }, params: {}, headers: {}, ip: '127.0.0.1', originalUrl: '/api/projects' },
    nosqlQueryRes,
    () => { nosqlQueryNext = true; }
  );
  assert.equal(nosqlQueryNext, false);
  assert.equal(nosqlQueryRes.statusCode, 400);

  // 2b. NoSQL injection & prototype pollution in body stripped cleanly
  const maliciousPayload = JSON.parse('{"email":{"$gt":""},"__proto__":{"polluted":true},"name":"Test"}');
  const nosqlReq = { body: maliciousPayload, query: {}, params: {}, headers: {}, ip: '127.0.0.1', originalUrl: '/api/contact' };
  const nosqlRes = createMockRes();
  let nosqlNext = false;
  noSqlInjectionSanitizer(nosqlReq, nosqlRes, () => { nosqlNext = true; });
  assert.equal(nosqlNext, true);
  assert.equal('$gt' in (nosqlReq.body.email || {}), false);
  assert.equal(Object.prototype.hasOwnProperty.call(nosqlReq.body, '__proto__'), false);
  assert.equal(Object.prototype.polluted, undefined);

  // 3. SSRF blocks metadata, loopback, private subnets
  assert.equal(validateUrlForSsrf('http://169.254.169.254/latest/meta-data/').isSafe, false);
  assert.equal(validateUrlForSsrf('http://127.0.0.1:5000/api/auth/verify').isSafe, false);
  assert.equal(validateUrlForSsrf('http://localhost:8080/internal').isSafe, false);
  assert.equal(validateUrlForSsrf('https://ik.imagekit.io/syntax/demo.png').isSafe, true);

  // 4. Upload validation rejects SVG XSS polyglot, spoofed plain text, and sanitizes traversal paths
  const svgBase64 = 'data:image/svg+xml;base64,' + Buffer.from('<svg onload="alert(1)"></svg>').toString('base64');
  assert.equal(validateUploadFile(svgBase64, 'avatar.svg').isValid, false);

  const spoofedPng = 'data:image/png;base64,' + Buffer.from('NOT_A_REAL_PNG_FILE').toString('base64');
  assert.equal(validateUploadFile(spoofedPng, 'payload.png').isValid, false);

  const cleanFolder = sanitizeFolderPath('../../etc/passwd/syntax-studio');
  assert.equal(cleanFolder.includes('..'), false);

  // 5. Log sanitizer strips MFA secrets, recovery codes, and QR URLs
  const redacted = sanitizeLogData({
    totpSecret: 'JBSWY3DPEHPK3PXP',
    recoveryCodes: ['ABCDE-FGHIJ'],
    qrDataUrl: 'data:image/png;base64,secret',
    challengeToken: 'jwt.token.here',
    safeField: 'visible',
  });
  assert.equal(redacted.totpSecret, '[REDACTED]');
  assert.equal(redacted.recoveryCodes, '[REDACTED]');
  assert.equal(redacted.qrDataUrl, '[REDACTED]');
  assert.equal(redacted.challengeToken, '[REDACTED]');
  assert.equal(redacted.safeField, 'visible');
});

test('Edge SEO fallback template fetch restricts host header to verified allowlist', () => {
  const seoSource = fs.readFileSync(
    path.resolve(process.cwd(), '..', 'frontend', 'api', 'seo.mjs'),
    'utf8'
  );
  assert.match(seoSource, /ALLOWED_TEMPLATE_HOSTS/);
  assert.match(seoSource, /syntax-studio-sigma\.vercel\.app/);
});
