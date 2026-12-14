import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'http';
import './unitTestIsolation.js';

import {
  getOrLoadCached,
  invalidateCacheNamespace,
  clearAllResponseCache,
  getResponseCacheStats,
  resetResponseCacheStats,
  sendPublicCachedResponse,
} from '../src/utils/responseCache.js';
import {
  recordRateLimitHit,
  flushRateLimitAuditMetrics,
  getRateLimitAggregationStats,
  getAuditLogs,
  MAX_AUDIT_PAGE_SIZE,
} from '../src/services/auditLogger.js';
import { FirestoreService } from '../src/services/firestoreService.js';
import {
  getProjects,
  getSettings,
  getTeam,
  createProjectApi,
  updateSettingsApi,
  getBlogPosts,
  getClientCacheStats,
  resetClientCacheForTest,
} from '../../frontend/src/api/client.js';

test('ResponseCache coalesces concurrent misses, serves warm hits, and invalidates namespaces', async () => {
  clearAllResponseCache();
  resetResponseCacheStats();

  let loaderCalls = 0;
  const loader = async () => {
    loaderCalls += 1;
    await new Promise((r) => setTimeout(r, 25));
    return [{ id: 'p1', title: 'Cached Project' }];
  };

  // 20 simultaneous cache misses must share 1 underlying loader execution
  const concurrent = await Promise.all(
    Array.from({ length: 20 }, () => getOrLoadCached('projects:list:all', loader))
  );
  assert.equal(loaderCalls, 1);
  assert.equal(concurrent[0].data[0].title, 'Cached Project');

  // Subsequent warm hit must not call loader
  const hit = await getOrLoadCached('projects:list:all', loader);
  assert.equal(hit.cacheStatus, 'HIT');
  assert.equal(loaderCalls, 1);

  const stats = getResponseCacheStats();
  assert.equal(stats.misses, 1);
  assert.equal(stats.coalesced, 19);
  assert.equal(stats.hits, 1);

  // Invalidate namespace and confirm next read reloads
  const removed = invalidateCacheNamespace('projects');
  assert.equal(removed, 1);
  await getOrLoadCached('projects:list:all', loader);
  assert.equal(loaderCalls, 2);
});

test('sendPublicCachedResponse sets Cache-Control, ETag, and returns 304 on matching If-None-Match', async () => {
  const headers = {};
  let statusCode = 200;
  let ended = false;
  let jsonBody = null;

  const res = {
    setHeader(k, v) {
      headers[k.toLowerCase()] = v;
    },
    status(code) {
      statusCode = code;
      return this;
    },
    json(body) {
      jsonBody = body;
      return this;
    },
    end() {
      ended = true;
      return this;
    },
  };

  const payload = [{ id: 's1', title: 'Engineering' }];
  sendPublicCachedResponse(res, { headers: {} }, 'OK', payload, { cacheStatus: 'MISS' });
  assert.equal(statusCode, 200);
  assert.equal(headers['cache-control'], 'public, max-age=30, stale-while-revalidate=120');
  assert.ok(headers.etag?.startsWith('W/"'));
  assert.equal(jsonBody.success, true);

  // Conditional GET with matching ETag -> 304 Not Modified
  const res304 = {
    headers: {},
    setHeader(k, v) {
      this.headers[k.toLowerCase()] = v;
    },
    status(code) {
      statusCode = code;
      return this;
    },
    json() {
      throw new Error('Should not send JSON body on 304');
    },
    end() {
      ended = true;
      return this;
    },
  };
  sendPublicCachedResponse(
    res304,
    { headers: { 'if-none-match': headers.etag } },
    'OK',
    payload,
    { etag: headers.etag, cacheStatus: 'HIT' }
  );
  assert.equal(statusCode, 304);
  assert.equal(ended, true);
});

test('recordRateLimitHit aggregates 429 bursts without 1:1 Firestore writes', async () => {
  await flushRateLimitAuditMetrics();
  let createCalls = 0;
  let lastCreated = null;
  const origCreate = FirestoreService.prototype.create;
  FirestoreService.prototype.create = async function (data) {
    if (this.collectionName === 'auditLogs') {
      createCalls += 1;
      lastCreated = data;
      return { ...data, id: data.id || 'audit_mock' };
    }
    return origCreate.apply(this, arguments);
  };

  try {
    for (let i = 0; i < 50; i++) {
      recordRateLimitHit({
        routeGroup: 'public_read',
        limiter: 'publicReadLimiter',
        ip: '203.0.113.10',
        path: '/api/projects?foo=secret_token_should_strip',
      });
    }

    // Zero Firestore writes occurred synchronously during the 50-hit burst
    assert.equal(createCalls, 0);
    const aggStats = getRateLimitAggregationStats();
    assert.equal(aggStats.pendingBlockedCount, 50);

    // Flush produces a single aggregated summary record
    const flushed = await flushRateLimitAuditMetrics();
    assert.equal(flushed, 1);
    assert.equal(createCalls, 1);
    assert.equal(lastCreated.details.blockedCount, 50);
    assert.equal(lastCreated.details.routeGroup, 'public_read');
    assert.equal(lastCreated.details.samplePath, '/api/projects');
    assert.ok(lastCreated.ip.startsWith('ip_'));
    assert.equal(lastCreated.ip.includes('203.0.113.10'), false);
  } finally {
    FirestoreService.prototype.create = origCreate;
  }
});

test('getAuditLogs uses bounded queryOrdered with cursor pagination instead of full-collection getAll', async () => {
  const origGetAll = FirestoreService.prototype.getAll;
  const origQueryOrdered = FirestoreService.prototype.queryOrdered;

  let getAllCalled = false;
  let queryArgs = null;

  FirestoreService.prototype.getAll = async function () {
    getAllCalled = true;
    return origGetAll.apply(this, arguments);
  };
  FirestoreService.prototype.queryOrdered = async function (opts) {
    queryArgs = opts;
    return [
      { id: 'a2', eventType: 'AUTH_LOGIN_SUCCESS', timestamp: '2026-12-10T02:00:00.000Z' },
      { id: 'a1', eventType: 'SETTINGS_UPDATED', timestamp: '2026-12-10T01:00:00.000Z' },
    ];
  };

  try {
    const logs = await getAuditLogs({ limit: 999, cursor: '2026-12-10T03:00:00.000Z' });
    assert.equal(getAllCalled, false);
    assert.equal(queryArgs.orderByField, 'timestamp');
    assert.equal(queryArgs.direction, 'desc');
    assert.equal(queryArgs.limit, MAX_AUDIT_PAGE_SIZE);
    assert.equal(queryArgs.startAfterCursor, '2026-12-10T03:00:00.000Z');
    assert.equal(logs.length, 2);
  } finally {
    FirestoreService.prototype.getAll = origGetAll;
    FirestoreService.prototype.queryOrdered = origQueryOrdered;
  }
});

test('FirestoreService.update avoids redundant second document read', async () => {
  const svc = new FirestoreService('projects');
  let getCalls = 0;
  let updateCalls = 0;
  const origDbGetter = Object.getOwnPropertyDescriptor(FirestoreService.prototype, 'db');

  Object.defineProperty(svc, 'db', {
    get() {
      return {
        collection() {
          return {
            doc(id) {
              return {
                async get() {
                  getCalls += 1;
                  return { id, exists: true, data: () => ({ id, title: 'Old' }) };
                },
                async update() {
                  updateCalls += 1;
                },
              };
            },
          };
        },
      };
    },
  });

  const updated = await svc.update('p1', { title: 'New' });
  assert.equal(getCalls, 1);
  assert.equal(updateCalls, 1);
  assert.equal(updated.title, 'New');
  assert.equal(updated.id, 'p1');
  if (origDbGetter) {
    // No global prototype was mutated
  }
});

test('Frontend client deduplicates concurrent identical GETs, caches warm hits, and invalidates on updates', async () => {
  resetClientCacheForTest();
  const origFetch = globalThis.fetch;
  let fetchCount = 0;
  const requestedUrls = [];

  globalThis.fetch = async (url) => {
    fetchCount += 1;
    requestedUrls.push(String(url));
    await new Promise((r) => setTimeout(r, 15));
    return {
      ok: true,
      status: 200,
      async json() {
        return {
          success: true,
          data: url.includes('/settings')
            ? { companyName: 'Syntax Studio', fetchCount }
            : [{ id: '1', title: 'Item' }],
        };
      },
    };
  };

  try {
    // 5 simultaneous getSettings() calls (simulating Navbar + Footer + Page + Components) -> 1 HTTP call
    const settingsResults = await Promise.all([
      getSettings(),
      getSettings(),
      getSettings(),
      getSettings(),
      getSettings(),
    ]);
    assert.equal(fetchCount, 1);
    assert.equal(settingsResults[0].companyName, 'Syntax Studio');

    // Warm cache hit -> still 1 HTTP call
    await getSettings();
    assert.equal(fetchCount, 1);

    // Simultaneous getTeam() + getProjects() -> 1 HTTP call each
    await Promise.all([getTeam(), getTeam(), getProjects(), getProjects()]);
    assert.equal(fetchCount, 3);

    // Admin settings update invalidates settings cache
    await updateSettingsApi({ companyName: 'Syntax Studio v2' }, 'fake.jwt.token');
    assert.equal(fetchCount, 4);

    // Next getSettings() fetches fresh data
    await getSettings();
    assert.equal(fetchCount, 5);

    // Admin includeDrafts blog fetch bypasses public cache every time
    await getBlogPosts({ includeDrafts: true });
    await getBlogPosts({ includeDrafts: true });
    assert.equal(fetchCount, 7);

    const stats = getClientCacheStats();
    assert.ok(stats.deduped >= 6);
    assert.ok(stats.cacheHits >= 1);
  } finally {
    globalThis.fetch = origFetch;
    resetClientCacheForTest();
  }
});

test('Rate limiter includes Retry-After header on 429 responses', async () => {
  const express = (await import('express')).default;
  const { authLimiter } = await import('../src/middleware/rateLimiter.js');
  const testApp = express();
  testApp.post('/login-test', authLimiter, (req, res) => res.json({ ok: true }));

  const srv = http.createServer(testApp);
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const port = srv.address().port;

  try {
    const limitMax = process.env.NODE_ENV === 'development' ? 50 : 5;
    for (let i = 0; i < limitMax; i++) {
      const okRes = await fetch(`http://127.0.0.1:${port}/login-test`, { method: 'POST' });
      assert.equal(okRes.status, 200);
    }
    const blockedRes = await fetch(`http://127.0.0.1:${port}/login-test`, { method: 'POST' });
    assert.equal(blockedRes.status, 429);
    const retryAfter = Number(blockedRes.headers.get('retry-after'));
    assert.ok(Number.isFinite(retryAfter) && retryAfter > 0);
  } finally {
    await flushRateLimitAuditMetrics().catch(() => {});
    srv.close();
  }
});
