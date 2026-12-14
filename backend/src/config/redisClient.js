import { createClient } from 'redis';
import { RedisStore } from 'rate-limit-redis';
import { safeLogger } from '../utils/logSanitizer.js';

let redisClient = null;
let redisConnecting = false;
let redisReady = false;
let lastRedisError = '';

const KEY_PREFIX = 'syntax_studio:';

const ATOMIC_INCR_EXPIRE_LUA = `
local current = redis.call('INCR', KEYS[1])
if current == 1 then
  redis.call('EXPIRE', KEYS[1], tonumber(ARGV[1]))
end
return current
`;

export function isRedisConfigured() {
  return Boolean(process.env.REDIS_URL && process.env.REDIS_URL.trim().length > 0);
}

/**
 * In production, Redis is mandatory unless ALLOW_SINGLE_INSTANCE_MEMORY_STORE=true
 * (or legacy ALLOW_MEMORY_STORE_IN_PRODUCTION=true) is explicitly opted into.
 * Zero silent fallback to MemoryStore in production.
 */
export function isRedisMandatory() {
  if (process.env.REQUIRE_REDIS === 'true') {
    return true;
  }
  if (process.env.NODE_ENV === 'production') {
    const explicitSingleInstanceOptIn =
      process.env.ALLOW_SINGLE_INSTANCE_MEMORY_STORE === 'true' ||
      process.env.ALLOW_MEMORY_STORE_IN_PRODUCTION === 'true';
    return !explicitSingleInstanceOptIn;
  }
  return false;
}

export function isRedisReady() {
  if (!redisClient) return false;
  return Boolean(redisReady && redisClient.isOpen && redisClient.isReady);
}

export function getRedisStatus() {
  const raw = isRedisConfigured() ? process.env.REDIS_URL.trim().replace(/^['"]|['"]$/g, '') : '';
  const tlsEnabled =
    raw.startsWith('rediss://') ||
    /\.upstash\.io(?::\d+)?(?:\/|$)/i.test(raw);
  return {
    configured: isRedisConfigured(),
    mandatory: isRedisMandatory(),
    ready: isRedisReady(),
    tlsEnabled,
    lastError: lastRedisError || null,
  };
}

/**
 * Lazily initializes an optional Redis client from REDIS_URL (supports TLS `rediss://` and password auth).
 * Returns null cleanly when REDIS_URL is not configured (explicit local development mode).
 */
export function getOrInitRedisClient() {
  if (!isRedisConfigured()) {
    if (isRedisMandatory()) {
      safeLogger.error(
        '[SECURITY CRITICAL] Distributed Redis is mandatory in production (REDIS_URL missing). Sensitive auth/MFA/rate-limit endpoints will fail closed (HTTP 503).'
      );
    }
    return null;
  }
  if (redisClient) return redisClient;

  const rawUrl = process.env.REDIS_URL.trim().replace(/^['"]|['"]$/g, '');

  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'redis:' && parsed.protocol !== 'rediss:') {
      throw new Error('Unsupported protocol');
    }

    const isUpstashHost = parsed.hostname.toLowerCase().endsWith('.upstash.io');
    const isTls = parsed.protocol === 'rediss:' || isUpstashHost;
    const effectiveUrl =
      isUpstashHost && parsed.protocol === 'redis:'
        ? rawUrl.replace(/^redis:\/\//i, 'rediss://')
        : rawUrl;

    if (isUpstashHost && parsed.protocol === 'redis:') {
      safeLogger.warn('[Redis] Upstash host detected with redis:// scheme; enforcing rediss:// TLS.');
    }

    redisClient = createClient({
      url: effectiveUrl,
      pingInterval: 240_000,
      socket: {
        ...(isTls
          ? {
              tls: true,
              rejectUnauthorized: process.env.REDIS_TLS_REJECT_UNAUTHORIZED !== 'false',
            }
          : {}),
        connectTimeout: 5000,
        reconnectStrategy: (retries) => Math.min(Math.max(retries, 1) * 500, 15_000),
      },
    });
  } catch {
    redisClient = null;
    redisReady = false;
    lastRedisError = 'Invalid REDIS_URL format (expected rediss://... or redis://...)';
    safeLogger.error('[Redis]', lastRedisError);
    return null;
  }

  redisClient.on('ready', () => {
    redisReady = true;
    lastRedisError = '';
    safeLogger.info('[Redis] Connected for distributed security state and rate limiting.');
  });

  redisClient.on('end', () => {
    redisReady = false;
  });

  redisClient.on('error', (err) => {
    redisReady = false;
    lastRedisError = err?.message || 'Redis connection error';
    safeLogger.warn('[Redis] Distributed store error:', lastRedisError);
  });

  if (!redisConnecting) {
    redisConnecting = true;
    redisClient.connect().catch((err) => {
      redisReady = false;
      redisConnecting = false;
      lastRedisError = err?.message || 'Initial Redis connection failed';
      safeLogger.warn('[Redis] Initial connect failed:', lastRedisError);
    });
  }

  return redisClient;
}

/**
 * Atomically sets a key with TTL (seconds) in shared Redis.
 */
export async function redisSetEx(key, ttlSeconds, value = '1') {
  const client = getOrInitRedisClient();
  if (!client || !isRedisReady()) {
    if (isRedisMandatory() || isRedisConfigured()) {
      throw new Error('Redis store unavailable for write operation');
    }
    return false;
  }
  const safeTtl = Math.max(1, Math.ceil(Number(ttlSeconds) || 60));
  await client.set(`${KEY_PREFIX}${key}`, String(value), { EX: safeTtl });
  return true;
}

/**
 * Checks whether a key exists in shared Redis.
 */
export async function redisExists(key) {
  const client = getOrInitRedisClient();
  if (!client || !isRedisReady()) {
    if (isRedisMandatory() || isRedisConfigured()) {
      throw new Error('Redis store unavailable for read check');
    }
    return false;
  }
  const count = await client.exists(`${KEY_PREFIX}${key}`);
  return Number(count) > 0;
}

/**
 * Atomically increments a counter and applies an expiration window on first creation via Lua script.
 */
export async function redisIncrWithExpiry(key, ttlSeconds) {
  const client = getOrInitRedisClient();
  if (!client || !isRedisReady()) {
    if (isRedisMandatory() || isRedisConfigured()) {
      throw new Error('Redis store unavailable for atomic counter increment');
    }
    return null;
  }
  const safeTtl = Math.max(1, Math.ceil(Number(ttlSeconds) || 60));
  const fullKey = `${KEY_PREFIX}${key}`;
  const result = await client.eval(ATOMIC_INCR_EXPIRE_LUA, {
    keys: [fullKey],
    arguments: [String(safeTtl)],
  });
  return Number(result);
}

/**
 * Reads an integer counter from Redis (returns 0 if absent).
 */
export async function redisGetInt(key) {
  const client = getOrInitRedisClient();
  if (!client || !isRedisReady()) {
    if (isRedisMandatory() || isRedisConfigured()) {
      throw new Error('Redis store unavailable for counter read');
    }
    return null;
  }
  const val = await client.get(`${KEY_PREFIX}${key}`);
  return val ? parseInt(val, 10) || 0 : 0;
}

/**
 * Deletes a key from shared Redis.
 */
export async function redisDel(key) {
  const client = getOrInitRedisClient();
  if (!client || !isRedisReady()) {
    if (isRedisMandatory() || isRedisConfigured()) {
      throw new Error('Redis store unavailable for delete');
    }
    return false;
  }
  await client.del(`${KEY_PREFIX}${key}`);
  return true;
}

/**
 * Creates a `rate-limit-redis` atomic store for express-rate-limit v7+.
 * Returns undefined ONLY when Redis is not configured in explicit dev/single-instance mode.
 */
export function createRedisRateLimitStore(prefix = 'rl:') {
  const client = getOrInitRedisClient();
  if (!client) return undefined;

  return new RedisStore({
    prefix: `${KEY_PREFIX}${prefix}:`,
    sendCommand: (...args) => {
      const activeClient = getOrInitRedisClient();
      if (!activeClient || !activeClient.isOpen) {
        return Promise.reject(new Error('Redis rate-limit store not open'));
      }
      return activeClient.sendCommand(args);
    },
  });
}

export async function closeRedisClient() {
  const client = redisClient;
  redisReady = false;
  redisConnecting = false;
  redisClient = null;

  if (client && client.isOpen) {
    try {
      if (client.isReady) {
        await Promise.race([
          client.quit(),
          new Promise((_, reject) => setTimeout(() => reject(new Error('Redis quit timeout')), 1000)),
        ]);
      } else {
        await client.disconnect();
      }
    } catch {
      await client.disconnect().catch(() => {});
    }
  }
}
