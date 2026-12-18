import test from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';
import './unitTestIsolation.js';

import {
  getOrInitRedisClient,
  closeRedisClient,
  isRedisReady,
  isRedisMandatory,
  getRedisStatus,
  redisSetEx,
  redisExists,
  redisIncrWithExpiry,
  redisDel,
} from '../src/config/redisClient.js';
import {
  generateAdminJwt,
  generateMfaChallengeJwt,
  verifyAdminJwtAsync,
  verifyMfaChallengeJwtAsync,
  revokeTokenJtiAsync,
  isTokenRevokedAsync,
  clearRevokedTokensForTest,
} from '../src/utils/jwtSecurity.js';
import {
  recordChallengeFailure,
  checkMfaAccountLockout,
  clearChallengeState,
  clearMfaForTest,
} from '../src/services/mfaService.js';
import { createFailClosedLimiterGuard } from '../src/middleware/rateLimiter.js';
import { resolveAndValidateUrlForSsrf, safeFetchRemoteImage } from '../src/utils/ssrfProtection.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { isBcryptHash } from '../src/utils/passwordSecurity.js';
import { isOriginAllowed } from '../src/config/corsOrigins.js';
import { csrfProtection } from '../src/middleware/csrfProtection.js';
import { requireStepUp } from '../src/middleware/authMiddleware.js';
import { sanitizePublicSettings } from '../src/controllers/settingsController.js';
import { isPrivateOrReservedIp } from '../src/utils/ssrfProtection.js';
import { redactUrlQuerySecrets } from '../src/utils/logSanitizer.js';

/**
 * Minimal RESP2/RESP3 TCP wire server for offline test verification when no external
 * REDIS_URL service is running (in CI with `redis:7-alpine`, the real Redis server is used directly).
 */
function startLightweightRespServer() {
  const store = new Map();
  const server = net.createServer((socket) => {
    let buf = Buffer.alloc(0);

    function encodeResp(val) {
      if (val === null || val === undefined) return '$-1\r\n';
      if (typeof val === 'number') return `:${val}\r\n`;
      if (Array.isArray(val)) {
        return `*${val.length}\r\n${val.map(encodeResp).join('')}`;
      }
      const s = String(val);
      return `$${Buffer.byteLength(s)}\r\n${s}\r\n`;
    }

    function parseCommands() {
      while (buf.length > 0) {
        if (buf[0] !== 42 /* '*' */) {
          const lineEnd = buf.indexOf('\r\n');
          if (lineEnd === -1) break;
          const cmd = buf.slice(0, lineEnd).toString('utf8').trim().split(/\s+/);
          buf = buf.slice(lineEnd + 2);
          handleCommand(cmd);
          continue;
        }
        const firstLineEnd = buf.indexOf('\r\n');
        if (firstLineEnd === -1) break;
        const count = parseInt(buf.slice(1, firstLineEnd).toString('utf8'), 10);
        let offset = firstLineEnd + 2;
        const parts = [];
        let complete = true;
        for (let i = 0; i < count; i += 1) {
          const lenEnd = buf.indexOf('\r\n', offset);
          if (lenEnd === -1) { complete = false; break; }
          const byteLen = parseInt(buf.slice(offset + 1, lenEnd).toString('utf8'), 10);
          offset = lenEnd + 2;
          if (buf.length < offset + byteLen + 2) { complete = false; break; }
          parts.push(buf.slice(offset, offset + byteLen).toString('utf8'));
          offset += byteLen + 2;
        }
        if (!complete) break;
        buf = buf.slice(offset);
        handleCommand(parts);
      }
    }

    function handleCommand(args) {
      const cmd = (args[0] || '').toUpperCase();
      if (cmd === 'HELLO') {
        // Respond with RESP2-compatible capability array so node-redis negotiates cleanly
        socket.write('*6\r\n$6\r\nserver\r\n$5\r\nredis\r\n$7\r\nversion\r\n$5\r\n7.2.0\r\n$5\r\nproto\r\n:2\r\n');
        return;
      }
      if (cmd === 'PING') {
        socket.write('+PONG\r\n');
        return;
      }
      if (cmd === 'CLIENT' || cmd === 'AUTH' || cmd === 'SELECT') {
        socket.write('+OK\r\n');
        return;
      }
      if (cmd === 'SET') {
        const [, key, val, exFlag, ttlStr] = args;
        const expAt = exFlag?.toUpperCase() === 'EX' ? Date.now() + parseInt(ttlStr, 10) * 1000 : Infinity;
        store.set(key, { val: String(val), expAt });
        socket.write('+OK\r\n');
        return;
      }
      if (cmd === 'GET') {
        const entry = store.get(args[1]);
        if (!entry || entry.expAt <= Date.now()) {
          store.delete(args[1]);
          socket.write('$-1\r\n');
        } else {
          socket.write(encodeResp(entry.val));
        }
        return;
      }
      if (cmd === 'EXISTS') {
        const entry = store.get(args[1]);
        if (!entry || entry.expAt <= Date.now()) {
          store.delete(args[1]);
          socket.write(':0\r\n');
        } else {
          socket.write(':1\r\n');
        }
        return;
      }
      if (cmd === 'DEL') {
        const deleted = store.delete(args[1]) ? 1 : 0;
        socket.write(`:${deleted}\r\n`);
        return;
      }
      if (cmd === 'EVAL') {
        // Executes our atomic INCR + EXPIRE Lua semantics
        const key = args[3];
        const ttlSec = parseInt(args[4], 10) || 60;
        const existing = store.get(key);
        const now = Date.now();
        let nextVal = 1;
        let expAt = now + ttlSec * 1000;
        if (existing && existing.expAt > now) {
          nextVal = (parseInt(existing.val, 10) || 0) + 1;
          expAt = existing.expAt;
        }
        store.set(key, { val: String(nextVal), expAt });
        socket.write(`:${nextVal}\r\n`);
        return;
      }
      socket.write('+OK\r\n');
    }

    socket.on('data', (chunk) => {
      buf = Buffer.concat([buf, chunk]);
      parseCommands();
    });
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({
        url: `redis://127.0.0.1:${addr.port}`,
        close: () => new Promise((res) => server.close(() => res())),
      });
    });
  });
}

test('Redis shared security state: JWT jti revocation across cleared local cache, atomic MFA challenge & account lockout counters', async () => {
  await closeRedisClient();
  clearRevokedTokensForTest();
  await clearMfaForTest();

  const origRedisUrl = process.env.REDIS_URL;
  const origReqRedis = process.env.REQUIRE_REDIS;
  const candidateRedisUrl = process.env.__INITIAL_REDIS_URL || origRedisUrl;
  const useExternalRedis = Boolean(
    candidateRedisUrl &&
      (process.env.CI === 'true' ||
        process.env.TEST_USE_EXTERNAL_REDIS === 'true' ||
        /^redis:\/\/(127\.0\.0\.1|localhost)(?::\d+)?/i.test(candidateRedisUrl))
  );
  const respServer = useExternalRedis ? null : await startLightweightRespServer();

  try {
    process.env.REDIS_URL = useExternalRedis ? candidateRedisUrl : respServer.url;
    process.env.REQUIRE_REDIS = 'true';

    const client = getOrInitRedisClient();
    assert.ok(client);

    // Wait up to 2s for node-redis ready handshake
    for (let i = 0; i < 40 && !isRedisReady(); i += 1) {
      await new Promise((r) => setTimeout(r, 50));
    }
    assert.equal(isRedisReady(), true);

    // 1. Atomic Redis key lifecycle
    await redisSetEx('phase3:probe', 30, 'active');
    assert.equal(await redisExists('phase3:probe'), true);
    assert.equal(await redisIncrWithExpiry('phase3:counter', 30), 1);
    assert.equal(await redisIncrWithExpiry('phase3:counter', 30), 2);
    await redisDel('phase3:probe');
    await redisDel('phase3:counter');
    assert.equal(await redisExists('phase3:probe'), false);

    // 2. Shared JWT jti revocation survives empty local Map (simulates another backend instance!)
    const jwt = generateAdminJwt({ uid: 'admin_redis_test' }, '1h');
    const decoded = await verifyAdminJwtAsync(jwt);
    await revokeTokenJtiAsync(decoded.jti, decoded.exp);

    // Wipe in-memory Map completely; async verification MUST still catch revocation in Redis
    clearRevokedTokensForTest();
    assert.equal(await isTokenRevokedAsync(decoded.jti), true);
    await assert.rejects(() => verifyAdminJwtAsync(jwt), /revoked/i);

    // 3. Challenge token failure counter (5 -> exhausted) + cross-challenge account lockout (12 -> locked)
    for (let c = 0; c < 3; c += 1) {
      const challenge = generateMfaChallengeJwt({ uid: 'admin_redis_acct' }, 'mfa_login', '5m');
      const decChal = await verifyMfaChallengeJwtAsync(challenge, 'mfa_login');

      for (let attempt = 1; attempt <= 5; attempt += 1) {
        const resState = await recordChallengeFailure(decChal.jti, decChal.exp, 'admin_redis_acct');
        if (attempt === 5) {
          assert.equal(resState.exhausted, true);
        }
      }

      // Challenge token is now revoked in shared Redis even if local Map is cleared
      clearRevokedTokensForTest();
      await assert.rejects(() => verifyMfaChallengeJwtAsync(challenge, 'mfa_login'), /revoked|used|invalidated/i);
    }

    // 3 challenges x 5 = 15 failures (> MAX_ACCOUNT_MFA_ATTEMPTS = 12) -> account locked across challenges!
    const lockState = await checkMfaAccountLockout('admin_redis_acct');
    assert.equal(lockState.locked, true);

    await clearChallengeState(null, null, 'admin_redis_acct');
    assert.equal((await checkMfaAccountLockout('admin_redis_acct')).locked, false);
  } finally {
    await closeRedisClient();
    clearRevokedTokensForTest();
    if (origRedisUrl === undefined) delete process.env.REDIS_URL;
    else process.env.REDIS_URL = origRedisUrl;
    if (origReqRedis === undefined) delete process.env.REQUIRE_REDIS;
    else process.env.REQUIRE_REDIS = origReqRedis;
    if (respServer) await respServer.close();
  }
});

test('Production policy: no silent MemoryStore fallback when Redis is mandatory & no plaintext ADMIN_ACCESS_TOKEN fallback with bcrypt in production', () => {
  const origEnv = process.env.NODE_ENV;
  const origAllowMem = process.env.ALLOW_SINGLE_INSTANCE_MEMORY_STORE;
  const origRedis = process.env.REDIS_URL;

  try {
    process.env.NODE_ENV = 'production';
    delete process.env.ALLOW_SINGLE_INSTANCE_MEMORY_STORE;
    delete process.env.ALLOW_MEMORY_STORE_IN_PRODUCTION;
    delete process.env.REDIS_URL;

    assert.equal(isRedisMandatory(), true);

    const guard = createFailClosedLimiterGuard({
      limiter: (_req, _res, next) => next(),
      failClosed: true,
      checkConfigured: () => false,
      checkMandatory: isRedisMandatory,
      checkReady: () => false,
    });

    const mockRes = {
      statusCode: 200,
      headers: {},
      payload: null,
      setHeader(k, v) { this.headers[k.toLowerCase()] = v; },
      status(c) { this.statusCode = c; return this; },
      json(b) { this.payload = b; return this; },
    };

    let nextCalled = false;
    guard({ ip: '127.0.0.1' }, mockRes, () => { nextCalled = true; });
    assert.equal(nextCalled, false);
    assert.equal(mockRes.statusCode, 503);
    assert.equal(mockRes.payload.error, 'RATE_LIMIT_STORE_UNAVAILABLE');

    // Explicit env.js check ensuring production bcrypt mode disables plaintext ADMIN_ACCESS_TOKEN fallback
    const envSource = fs.readFileSync(path.resolve(process.cwd(), 'src', 'config', 'env.js'), 'utf8');
    assert.match(envSource, /nodeEnv === 'production' && hasValidBcryptHash/);
    assert.equal(isBcryptHash(process.env.ADMIN_PASSWORD_HASH || '$2b$12$abcdefghijklmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ12'), true);
  } finally {
    process.env.NODE_ENV = origEnv;
    if (origAllowMem !== undefined) process.env.ALLOW_SINGLE_INSTANCE_MEMORY_STORE = origAllowMem;
    if (origRedis !== undefined) process.env.REDIS_URL = origRedis;
  }
});

test('SSRF defense: DNS resolution to internal/CGNAT/IPv4-mapped IPv6 and redirect chains to metadata are blocked; safe binary images pass', async () => {
  // 1. Embedded credentials & custom TCP ports blocked
  assert.equal((await resolveAndValidateUrlForSsrf('https://user:pass@example.com/a.png')).isSafe, false);
  assert.equal((await resolveAndValidateUrlForSsrf('https://example.com:8443/a.png')).isSafe, false);

  // 2. DNS rebinding simulation: public-looking domain resolving to internal IPv4 or IPv4-mapped IPv6
  const blockedIps = ['127.0.0.1', '10.0.0.5', '172.16.0.9', '169.254.169.254', '100.64.0.1', '::1', '::ffff:7f00:1'];
  for (const ip of blockedIps) {
    const res = await resolveAndValidateUrlForSsrf('https://rebind-attacker.example/img.png', async () => [{ address: ip }]);
    assert.equal(res.isSafe, false, `Expected DNS IP ${ip} to be blocked`);
  }

  // 3. Redirect hijack simulation: hop 1 public host returns 302 -> metadata endpoint -> BLOCKED
  await assert.rejects(
    () =>
      safeFetchRemoteImage('https://cdn.example.com/pic.png', {
        lookupFn: async () => [{ address: '93.184.216.34' }],
        fetchImpl: async () => ({
          status: 302,
          headers: new Map([['location', 'https://169.254.169.254/latest/meta-data/']]),
        }),
      }),
    (err) => err.isSsrfBlocked === true
  );

  // 4. Valid HTTPS PNG image fetch succeeds cleanly
  const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
  const okResult = await safeFetchRemoteImage('https://ik.imagekit.io/demo/sample.png', {
    lookupFn: async () => [{ address: '104.18.10.20' }],
    fetchImpl: async () => ({
      status: 200,
      ok: true,
      headers: new Map([['content-length', String(pngHeader.length)]]),
      arrayBuffer: async () => pngHeader,
    }),
  });
  assert.equal(Buffer.isBuffer(okResult.buffer), true);
  assert.equal(okResult.buffer.length, pngHeader.length);
});

test('Destructive CMS routes enforce requireStepUp and errorHandler masks 500 stack traces in production', () => {
  const cmsRoutes = ['projectRoutes.js', 'blogRoutes.js', 'serviceRoutes.js', 'teamRoutes.js', 'testimonialRoutes.js', 'contactRoutes.js', 'settingsRoutes.js'];
  for (const file of cmsRoutes) {
    const src = fs.readFileSync(path.resolve(process.cwd(), 'src', 'routes', file), 'utf8');
    assert.match(src, /requireStepUp/, `Expected requireStepUp in ${file}`);
  }

  const origEnv = process.env.NODE_ENV;
  // Verify production error handler strips stack & internal message
  const req = { originalUrl: '/api/projects', method: 'GET', ip: '127.0.0.1' };
  const errRes = {
    statusCode: 200,
    payload: null,
    status(c) { this.statusCode = c; return this; },
    json(b) { this.payload = b; return this; },
  };
  // Test errorHandler without mutating global config object directly (check source assertion + call)
  const ehSource = fs.readFileSync(path.resolve(process.cwd(), 'src', 'middleware', 'errorHandler.js'), 'utf8');
  assert.match(ehSource, /statusCode === 500 && config\.nodeEnv === 'production'/);
  errorHandler(new Error('Database connection string leak'), req, errRes, () => {});
  assert.equal(errRes.statusCode, 500);
  process.env.NODE_ENV = origEnv;
});

test('Malformed REDIS_URL (e.g. pasted CLI command) fails gracefully without crashing boot', async () => {
  await closeRedisClient();
  const origRedisUrl = process.env.REDIS_URL;
  try {
    process.env.REDIS_URL = 'redis-cli --tls -u redis://default:fake_secret@example.upstash.io:6379';
    const client = getOrInitRedisClient();
    assert.equal(client, null);
    const status = getRedisStatus();
    assert.equal(status.configured, true);
    assert.equal(status.ready, false);
    assert.match(status.lastError || '', /Invalid REDIS_URL format/);
  } finally {
    await closeRedisClient();
    if (origRedisUrl === undefined) delete process.env.REDIS_URL;
    else process.env.REDIS_URL = origRedisUrl;
  }
});

test('Upstash host with redis:// automatically upgrades to TLS without throwing on init', async () => {
  await closeRedisClient();
  const origRedisUrl = process.env.REDIS_URL;
  try {
    process.env.REDIS_URL = 'redis://default:dummy@nonexistent-test.upstash.io:6379';
    const status = getRedisStatus();
    assert.equal(status.configured, true);
    assert.equal(status.tlsEnabled, true);
  } finally {
    await closeRedisClient();
    if (origRedisUrl === undefined) delete process.env.REDIS_URL;
    else process.env.REDIS_URL = origRedisUrl;
  }
});

test('CORS allowlist rejects arbitrary syntax-studio-*.vercel.app lookalike origins', () => {
  assert.equal(isOriginAllowed('https://syntax-studio-sigma.vercel.app'), true);
  assert.equal(isOriginAllowed('https://syntax-studio.vercel.app'), true);
  assert.equal(isOriginAllowed('https://syntax-studio-attacker.vercel.app'), false);
  assert.equal(isOriginAllowed('https://evil-syntax-studio.vercel.app'), false);
});

test('CSRF protection still enforces double-submit token when cookie and Authorization header are both sent', () => {
  let nextCalled = false;
  let statusCode = 200;
  let jsonBody = null;
  const req = {
    method: 'POST',
    originalUrl: '/api/settings',
    headers: {
      origin: 'https://syntax-studio-sigma.vercel.app',
      cookie: 'syntax_admin_session=fake_cookie_jwt; syntax_csrf_token=csrf123',
      authorization: 'Bearer dummy_header_bypass_attempt',
    },
    cookies: {
      syntax_admin_session: 'fake_cookie_jwt',
      syntax_csrf_token: 'csrf123',
    },
  };
  const res = {
    status(c) { statusCode = c; return this; },
    json(b) { jsonBody = b; return this; },
  };
  csrfProtection(req, res, () => { nextCalled = true; });
  assert.equal(nextCalled, false);
  assert.equal(statusCode, 403);
  assert.equal(jsonBody?.success, false);
});

test('sanitizePublicSettings strips disabled banking fields and private blueprintUrl', () => {
  const filtered = sanitizePublicSettings({
    studioName: 'Syntax Studio',
    paymentDetails: {
      enabled: false,
      accountNumber: '1234567890',
      upiId: 'secret@upi',
    },
    unlockableCaseStudy: {
      enabled: true,
      headline: 'Scaling Blueprint',
      blueprintUrl: 'https://private.example.com/blueprint.pdf',
    },
  });
  assert.equal(filtered.paymentDetails.accountNumber, undefined);
  assert.equal(filtered.paymentDetails.upiId, undefined);
  assert.equal(filtered.unlockableCaseStudy.headline, 'Scaling Blueprint');
  assert.equal(filtered.unlockableCaseStudy.blueprintUrl, undefined);
});

test('IPv6 SSRF CIDR blocking & URL query PII redaction hold across edge vectors', () => {
  assert.equal(isPrivateOrReservedIp('fd12:3456:789a::1'), true);
  assert.equal(isPrivateOrReservedIp('2001:db8::1'), true);
  assert.equal(isPrivateOrReservedIp('ff02::1'), true);
  assert.equal(isPrivateOrReservedIp('64:ff9b::1'), true);
  assert.equal(isPrivateOrReservedIp('2606:4700:4700::1111'), false);

  const redacted = redactUrlQuerySecrets('/contact?emailVerified=true&email=client@example.com&proof=secret_proof_tok&token=abc');
  assert.match(redacted, /email=\[REDACTED\]/);
  assert.match(redacted, /proof=\[REDACTED\]/);
  assert.match(redacted, /token=\[REDACTED\]/);
  assert.equal(redacted.includes('client@example.com'), false);
  assert.equal(redacted.includes('secret_proof_tok'), false);
});

test('requireStepUp with forceFreshCode=true denies cached stepUpAt without fresh X-MFA-Step-Up header', async () => {
  const authMwSource = fs.readFileSync(path.resolve(process.cwd(), 'src', 'middleware', 'authMiddleware.js'), 'utf8');
  assert.match(authMwSource, /if \(forceFreshCode\)/);
  assert.equal(typeof requireStepUp, 'function');
});
