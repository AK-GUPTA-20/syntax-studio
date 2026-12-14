import test from 'node:test';
import assert from 'node:assert/strict';
import './unitTestIsolation.js';

import { requireAdmin, requireRole, resolveAdminUser } from '../src/middleware/authMiddleware.js';
import { csrfProtection } from '../src/middleware/csrfProtection.js';
import {
  setAdminSessionCookies,
  clearAdminSessionCookies,
  ADMIN_HOST_SESSION_COOKIE,
  CSRF_COOKIE_NAME,
} from '../src/utils/cookieSession.js';
import { validateZod, zodVerificationOtpSchema, zodIdParamSchema } from '../src/validators/zodMiddleware.js';
import { generateVerificationProof, checkEmailVerification } from '../src/services/verificationService.js';
import { generateConfirmationEmailHtml, generateInvoiceEmailHtml } from '../src/services/emailService.js';
import { generateAdminJwt } from '../src/utils/jwtSecurity.js';
import {
  createBlogPost,
  getAllBlogPosts,
  getBlogPostBySlug,
  deleteBlogPost,
} from '../src/controllers/blogController.js';
import { getAdminAuth } from '../src/firebase/firebaseAdmin.js';

function mockRes() {
  return {
    statusCode: 200,
    payload: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.payload = body;
      return this;
    },
  };
}

test('requireAdmin accepts valid signed admin JWT and rejects missing or malformed tokens', async () => {
  // Missing token -> 401
  const missingReq = { headers: {}, ip: '127.0.0.1', originalUrl: '/api/contact' };
  const missingRes = mockRes();
  let nextCalled = false;
  await requireAdmin(missingReq, missingRes, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, false);
  assert.equal(missingRes.statusCode, 401);

  // Valid admin JWT -> next()
  const adminToken = generateAdminJwt({ uid: 'admin_test', email: 'admin@syntaxstudio.dev' });
  const okReq = {
    headers: { authorization: `Bearer ${adminToken}` },
    ip: '127.0.0.1',
    originalUrl: '/api/contact',
  };
  const okRes = mockRes();
  nextCalled = false;
  await requireAdmin(okReq, okRes, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true);
  assert.equal(okReq.adminUser.role, 'admin');
});

test('resolveAdminUser rejects regular Firebase user tokens without admin claim', async () => {
  const adminAuth = getAdminAuth();
  if (!adminAuth) return;

  const originalVerify = adminAuth.verifyIdToken;
  try {
    adminAuth.verifyIdToken = async () => ({
      uid: 'phone_visitor_uid',
      phone_number: '+919876543210',
      admin: false,
    });

    const req = {
      headers: { authorization: 'Bearer fake.firebase.id.token' },
      ip: '127.0.0.1',
      originalUrl: '/api/contact',
    };
    const resolved = await resolveAdminUser(req);
    assert.equal(resolved, null);

    const res = mockRes();
    let nextCalled = false;
    await requireAdmin(req, res, () => {
      nextCalled = true;
    });
    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 403);
  } finally {
    adminAuth.verifyIdToken = originalVerify;
  }
});

test('Blog endpoints hide unpublished drafts from public callers but allow authenticated admins', async () => {
  const adminToken = generateAdminJwt({ uid: 'admin_test', email: 'admin@syntaxstudio.dev' });
  const slug = `draft-sec-test-${Date.now()}`;
  const createReq = {
    headers: { authorization: `Bearer ${adminToken}` },
    ip: '127.0.0.1',
    adminUser: { email: 'admin@syntaxstudio.dev' },
    body: {
      title: 'Draft Security Audit Article',
      slug,
      excerpt: 'Internal draft excerpt for test.',
      content: 'Detailed draft article content for security regression test.',
      author: 'Akshat Gupta',
      published: false,
      tags: ['security'],
    },
  };
  const createRes = mockRes();
  await createBlogPost(createReq, createRes, (err) => {
    throw err;
  });
  assert.equal(createRes.statusCode, 201);
  const createdId = createRes.payload.data.id;

  try {
    // Public caller with ?includeDrafts=true must NOT receive unpublished draft
    const pubListRes = mockRes();
    await getAllBlogPosts({ query: { includeDrafts: 'true' }, headers: {} }, pubListRes, (err) => {
      throw err;
    });
    assert.equal(pubListRes.statusCode, 200);
    assert.equal(
      pubListRes.payload.data.some((p) => p.slug === slug),
      false
    );

    // Public caller requesting draft slug directly must receive 404
    const pubSlugRes = mockRes();
    await getBlogPostBySlug({ params: { slug }, headers: {} }, pubSlugRes, (err) => {
      throw err;
    });
    assert.equal(pubSlugRes.statusCode, 404);

    // Admin caller with ?includeDrafts=true and direct slug MUST receive draft
    const adminListRes = mockRes();
    await getAllBlogPosts(
      { query: { includeDrafts: 'true' }, headers: { authorization: `Bearer ${adminToken}` } },
      adminListRes,
      (err) => {
        throw err;
      }
    );
    assert.equal(
      adminListRes.payload.data.some((p) => p.slug === slug),
      true
    );

    const adminSlugRes = mockRes();
    await getBlogPostBySlug(
      { params: { slug }, headers: { authorization: `Bearer ${adminToken}` } },
      adminSlugRes,
      (err) => {
        throw err;
      }
    );
    assert.equal(adminSlugRes.statusCode, 200);
    assert.equal(adminSlugRes.payload.data.published, false);
  } finally {
    const delRes = mockRes();
    await deleteBlogPost(
      { params: { id: createdId }, headers: {}, ip: '127.0.0.1', adminUser: { email: 'admin@syntaxstudio.dev' } },
      delRes,
      () => {}
    );
  }
});

test('HttpOnly SameSite=Strict cookie sessions and RBAC requireRole work together', async () => {
  const adminToken = generateAdminJwt({ uid: 'admin_cookie_test', email: 'admin@syntaxstudio.dev' });
  const recordedCookies = [];
  const recordedHeaders = {};
  const res = {
    cookie(name, val, opts) {
      recordedCookies.push({ name, val, opts });
    },
    setHeader(k, v) {
      recordedHeaders[k.toLowerCase()] = v;
    },
  };

  const csrfToken = setAdminSessionCookies({ headers: { 'x-forwarded-proto': 'https' } }, res, adminToken);
  assert.match(csrfToken, /^[a-f0-9]{64}$/);
  const sessionCookie = recordedCookies.find((c) => c.name === ADMIN_HOST_SESSION_COOKIE);
  assert.ok(sessionCookie);
  assert.equal(sessionCookie.opts.httpOnly, true);
  assert.equal(sessionCookie.opts.secure, true);
  assert.equal(sessionCookie.opts.sameSite, 'strict');
  assert.equal(sessionCookie.opts.path, '/');

  // Verify requireAdmin + requireRole accept cookie auth without Bearer header
  const req = {
    headers: {
      cookie: `${ADMIN_HOST_SESSION_COOKIE}=${adminToken}; ${CSRF_COOKIE_NAME}=${csrfToken}`,
    },
    ip: '127.0.0.1',
    originalUrl: '/api/contact',
  };
  const authRes = mockRes();
  let authNext = false;
  await requireAdmin(req, authRes, () => {
    authNext = true;
  });
  assert.equal(authNext, true);
  assert.equal(req.adminUser.role, 'admin');

  let rbacAllowed = false;
  requireRole('admin')(req, mockRes(), () => {
    rbacAllowed = true;
  });
  assert.equal(rbacAllowed, true);

  // Wrong RBAC role must fail with 403
  const deniedRes = mockRes();
  let rbacDeniedNext = false;
  requireRole('superadmin')(req, deniedRes, () => {
    rbacDeniedNext = true;
  });
  assert.equal(rbacDeniedNext, false);
  assert.equal(deniedRes.statusCode, 403);

  // Logout clears cookies and issues Clear-Site-Data header
  const logoutCookies = [];
  const logoutHeaders = {};
  clearAdminSessionCookies(
    { headers: { 'x-forwarded-proto': 'https' } },
    {
      cookie(name, val, opts) {
        logoutCookies.push({ name, val, opts });
      },
      setHeader(k, v) {
        logoutHeaders[k.toLowerCase()] = v;
      },
    }
  );
  assert.equal(logoutHeaders['clear-site-data'], '"cookies", "storage"');
  assert.ok(logoutCookies.some((c) => c.name === ADMIN_HOST_SESSION_COOKIE && c.opts.maxAge === 0));

  // Cross-site HTTPS request (e.g. Vercel frontend -> Render backend) MUST emit SameSite=None; Secure
  const crossSiteCookies = [];
  setAdminSessionCookies(
    {
      headers: {
        'x-forwarded-proto': 'https',
        origin: 'https://syntax-studio-sigma.vercel.app',
        host: 'syntax-studio-backend-0up1.onrender.com',
      },
    },
    {
      cookie(name, val, opts) {
        crossSiteCookies.push({ name, val, opts });
      },
    },
    adminToken
  );
  const crossSiteSession = crossSiteCookies.find((c) => c.name === ADMIN_HOST_SESSION_COOKIE);
  const crossSiteCsrf = crossSiteCookies.find((c) => c.name === CSRF_COOKIE_NAME);
  assert.ok(crossSiteSession && crossSiteCsrf);
  assert.equal(crossSiteSession.opts.sameSite, 'none');
  assert.equal(crossSiteSession.opts.secure, true);
  assert.equal(crossSiteSession.opts.httpOnly, true);
  assert.equal(crossSiteCsrf.opts.sameSite, 'none');
  assert.equal(crossSiteCsrf.opts.secure, true);
});

test('CSRF double-submit enforces matching X-CSRF-Token header for cookie-authenticated mutations', () => {
  const adminToken = generateAdminJwt({ uid: 'csrf_test', email: 'admin@syntaxstudio.dev' });
  const csrfToken = 'a'.repeat(64);

  // Mismatched CSRF header on cookie session -> 403 BLOCKED
  const badReq = {
    method: 'POST',
    originalUrl: '/api/projects',
    ip: '127.0.0.1',
    headers: {
      origin: 'https://syntax-studio-sigma.vercel.app',
      cookie: `${ADMIN_HOST_SESSION_COOKIE}=${adminToken}; ${CSRF_COOKIE_NAME}=${csrfToken}`,
      'content-type': 'application/json',
      'x-csrf-token': 'b'.repeat(64),
    },
  };
  const badRes = mockRes();
  let badNext = false;
  csrfProtection(badReq, badRes, () => {
    badNext = true;
  });
  assert.equal(badNext, false);
  assert.equal(badRes.statusCode, 403);

  // Matching X-CSRF-Token header -> allowed
  const goodReq = {
    ...badReq,
    headers: {
      ...badReq.headers,
      'x-csrf-token': csrfToken,
    },
  };
  let goodNext = false;
  csrfProtection(goodReq, mockRes(), () => {
    goodNext = true;
  });
  assert.equal(goodNext, true);
});

test('Zod validation middleware rejects malformed verification OTPs and invalid resource IDs', () => {
  const middleware = validateZod({ params: zodIdParamSchema, body: zodVerificationOtpSchema });
  const invalidRes = mockRes();
  let called = false;
  middleware(
    {
      params: { id: '../etc/passwd' },
      body: { email: 'not-an-email', otp: '12ab' },
    },
    invalidRes,
    () => {
      called = true;
    }
  );
  assert.equal(called, false);
  assert.equal(invalidRes.statusCode, 400);

  let validCalled = false;
  const validReq = {
    params: { id: 'inquiry_12345' },
    body: { email: 'client@example.com', otp: '123456' },
  };
  middleware(validReq, mockRes(), () => {
    validCalled = true;
  });
  assert.equal(validCalled, true);
});

test('checkEmailVerification prevents unauthenticated email enumeration without valid HMAC proof', async () => {
  const victimEmail = 'founder@enterprise.io';
  const proof = generateVerificationProof(victimEmail);

  // Without proof -> strictly rejected even if record was previously verified
  const noProof = await checkEmailVerification(victimEmail, '');
  assert.equal(noProof, false);

  // Malformed length / tampered proof -> safely returns false (no timingSafeEqual throw)
  const badProof = await checkEmailVerification(victimEmail, 'invalid.short');
  assert.equal(badProof, false);

  // Wrong email bound to proof -> rejected
  const crossEmail = await checkEmailVerification('attacker@evil.io', proof);
  assert.equal(crossEmail, false);

  // Valid matching email + HMAC proof -> accepted
  const validProof = await checkEmailVerification(victimEmail, proof);
  assert.equal(validProof, true);
});

test('Email HTML templates escape user-controlled fields and block dangerous href schemes', () => {
  const confirmHtml = generateConfirmationEmailHtml({
    name: '<script>alert(1)</script>',
    projectType: '<img src=x onerror=alert(2)>',
    budget: '₹10,000',
    timeline: '2 Weeks',
    inquiryId: 'inq_1',
  });
  assert.equal(confirmHtml.includes('<script>alert(1)</script>'), false);
  assert.equal(confirmHtml.includes('&lt;script&gt;alert(1)&lt;&#x2F;script&gt;'), true);

  const invoiceHtml = generateInvoiceEmailHtml({
    name: '<b>Client</b>',
    projectType: 'Web App',
    quotedAmount: 50000,
    advanceAmount: 20000,
    paymentLink: 'javascript:alert(1)',
    invoiceNotes: '<svg onload=alert(3)>',
  });
  assert.equal(invoiceHtml.includes('javascript:alert(1)'), false);
  assert.equal(invoiceHtml.includes('<svg onload=alert(3)>'), false);
});
