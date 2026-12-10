import crypto from 'crypto';
import { ApiResponse } from './apiResponse.js';

/**
 * Per-instance in-memory TTL response cache with singleflight request coalescing
 * and ETag generation for public read-only API endpoints.
 *
 * IMPORTANT LIMITATION:
 * This cache lives inside the Node.js process memory of each server instance.
 * It is NOT a distributed cache. When running multiple backend instances
 * concurrently, each instance maintains its own cache and invalidations only
 * apply to the instance handling the write request (other instances expire
 * within the configured TTL). For multi-instance deployments, replace or back
 * this store with Redis.
 */

const parsedTtlSec = parseInt(process.env.PUBLIC_CACHE_TTL_SECONDS, 10);
export const DEFAULT_PUBLIC_CACHE_TTL_MS =
  (Number.isFinite(parsedTtlSec) && parsedTtlSec >= 5 && parsedTtlSec <= 300 ? parsedTtlSec : 45) * 1000;

export const DEFAULT_PUBLIC_CACHE_CONTROL = 'public, max-age=30, stale-while-revalidate=120';
const MAX_CACHE_ENTRIES = 500;

const cacheStore = new Map();
const inFlightLoads = new Map();

const cacheMetrics = {
  hits: 0,
  misses: 0,
  coalesced: 0,
  invalidations: 0,
  errors: 0,
};

function computeEtag(payload) {
  const hash = crypto.createHash('sha1').update(JSON.stringify(payload ?? null)).digest('hex').slice(0, 16);
  return `W/"${hash}"`;
}

function evictOldestIfNeeded() {
  if (cacheStore.size < MAX_CACHE_ENTRIES) return;
  const oldestKey = cacheStore.keys().next().value;
  if (oldestKey !== undefined) {
    cacheStore.delete(oldestKey);
  }
}

/**
 * Retrieves a value from the per-instance TTL cache or loads it once across concurrent callers.
 *
 * @param {string} key - Namespaced cache key (e.g., "projects:list:all")
 * @param {Function} loader - Async function returning fresh data from Firestore
 * @param {object} [options]
 * @param {number} [options.ttlMs=DEFAULT_PUBLIC_CACHE_TTL_MS]
 * @returns {Promise<{ data: any, etag: string, cacheStatus: 'HIT'|'MISS'|'COALESCED' }>}
 */
export async function getOrLoadCached(
  key,
  loader,
  { ttlMs = DEFAULT_PUBLIC_CACHE_TTL_MS, shouldCache = (val) => val !== undefined } = {}
) {
  const now = Date.now();
  const cached = cacheStore.get(key);

  if (cached && cached.expiresAt > now) {
    cacheMetrics.hits += 1;
    // Refresh insertion order for simple LRU behavior
    cacheStore.delete(key);
    cacheStore.set(key, cached);
    return { data: cached.data, etag: cached.etag, cacheStatus: 'HIT' };
  }

  if (cached) {
    cacheStore.delete(key);
  }

  if (inFlightLoads.has(key)) {
    cacheMetrics.coalesced += 1;
    const entry = await inFlightLoads.get(key);
    return { data: entry.data, etag: entry.etag, cacheStatus: 'COALESCED' };
  }

  cacheMetrics.misses += 1;
  const loadPromise = (async () => {
    try {
      const data = await loader();
      const etag = computeEtag(data);
      const entry = {
        data,
        etag,
        expiresAt: Date.now() + ttlMs,
      };
      if (shouldCache(data)) {
        evictOldestIfNeeded();
        cacheStore.set(key, entry);
      }
      return entry;
    } catch (err) {
      cacheMetrics.errors += 1;
      throw err;
    } finally {
      inFlightLoads.delete(key);
    }
  })();

  inFlightLoads.set(key, loadPromise);
  const entry = await loadPromise;
  return { data: entry.data, etag: entry.etag, cacheStatus: 'MISS' };
}

/**
 * Invalidates all cache entries within a namespace prefix (e.g. "projects" invalidates "projects:*").
 */
export function invalidateCacheNamespace(namespace) {
  const prefix = namespace.endsWith(':') ? namespace : `${namespace}:`;
  let removed = 0;
  for (const key of cacheStore.keys()) {
    if (key.startsWith(prefix)) {
      cacheStore.delete(key);
      removed += 1;
    }
  }
  if (removed > 0) {
    cacheMetrics.invalidations += removed;
  }
  return removed;
}

export function clearAllResponseCache() {
  cacheStore.clear();
  inFlightLoads.clear();
}

export function getResponseCacheStats() {
  return {
    ...cacheMetrics,
    entries: cacheStore.size,
    inFlight: inFlightLoads.size,
    ttlMs: DEFAULT_PUBLIC_CACHE_TTL_MS,
  };
}

export function resetResponseCacheStats() {
  cacheMetrics.hits = 0;
  cacheMetrics.misses = 0;
  cacheMetrics.coalesced = 0;
  cacheMetrics.invalidations = 0;
  cacheMetrics.errors = 0;
}

export function safeSetHeader(res, name, value) {
  if (typeof res?.setHeader === 'function') {
    res.setHeader(name, value);
  }
}

/**
 * Sends a public cacheable JSON response with Cache-Control, ETag, and 304 Not Modified support.
 * Do NOT use for authenticated, private, or draft responses.
 */
export function sendPublicCachedResponse(
  res,
  req,
  message,
  data,
  {
    etag = null,
    cacheStatus = null,
    cacheControl = DEFAULT_PUBLIC_CACHE_CONTROL,
  } = {}
) {
  const resolvedEtag = etag || computeEtag(data);
  safeSetHeader(res, 'Cache-Control', cacheControl);
  safeSetHeader(res, 'ETag', resolvedEtag);
  if (cacheStatus) {
    safeSetHeader(res, 'X-Cache', cacheStatus);
  }

  const ifNoneMatch = req?.headers?.['if-none-match'];
  if (typeof ifNoneMatch === 'string' && ifNoneMatch.trim()) {
    const clientTags = ifNoneMatch.split(',').map((t) => t.trim());
    if (clientTags.includes('*') || clientTags.includes(resolvedEtag)) {
      if (typeof res.end === 'function') {
        return res.status(304).end();
      }
      return res.status(304).json(null);
    }
  }

  return ApiResponse.success(res, message, data);
}
