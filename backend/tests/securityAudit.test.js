import test from 'node:test';
import assert from 'node:assert/strict';

import { requireAdmin, resolveAdminUser } from '../src/middleware/authMiddleware.js';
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
