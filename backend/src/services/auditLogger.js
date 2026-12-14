import crypto from 'crypto';
import { FirestoreService } from './firestoreService.js';
import { safeLogger } from '../utils/logSanitizer.js';

const auditDb = new FirestoreService('auditLogs');

// In-memory ring buffer (up to 200 recent events) for immediate failover / fast dashboard retrieval
const memoryAuditLog = [];
const MAX_MEMORY_LOGS = 200;

// Bounded rate-limit aggregation store (prevents 1 Firestore write per 429 response)
const RATE_LIMIT_WINDOW_MS = Math.max(10_000, parseInt(process.env.RATE_LIMIT_AUDIT_WINDOW_MS, 10) || 60_000);
const MAX_RATE_LIMIT_BUCKETS = 200;
const MAX_AGGREGATED_WRITES_PER_FLUSH = 10;
const MAX_AUDIT_PAGE_SIZE = Math.max(10, Math.min(200, parseInt(process.env.AUDIT_MAX_PAGE_SIZE, 10) || 100));

const rateLimitAggregateMap = new Map();
let flushingRateLimits = false;

export const AuditEventType = {
  AUTH_LOGIN_SUCCESS: 'AUTH_LOGIN_SUCCESS',
  AUTH_LOGIN_FAILURE: 'AUTH_LOGIN_FAILURE',
  AUTH_MFA_VERIFIED: 'AUTH_MFA_VERIFIED',
  AUTH_MFA_FAILURE: 'AUTH_MFA_FAILURE',
  AUTH_MFA_ENROLLED: 'AUTH_MFA_ENROLLED',
  AUTH_MFA_RESET: 'AUTH_MFA_RESET',
  AUTH_STEP_UP_VERIFIED: 'AUTH_STEP_UP_VERIFIED',
  AUTH_STEP_UP_FAILED: 'AUTH_STEP_UP_FAILED',
  AUTH_LOGOUT: 'AUTH_LOGOUT',
  ACCESS_DENIED: 'ACCESS_DENIED',
  RATE_LIMIT_HIT: 'RATE_LIMIT_HIT',
  CSRF_VIOLATION: 'CSRF_VIOLATION',
  PROJECT_CREATED: 'PROJECT_CREATED',
  PROJECT_UPDATED: 'PROJECT_UPDATED',
  PROJECT_DELETED: 'PROJECT_DELETED',
  TEAM_MODIFIED: 'TEAM_MODIFIED',
  SERVICE_MODIFIED: 'SERVICE_MODIFIED',
  SETTINGS_UPDATED: 'SETTINGS_UPDATED',
  FILE_UPLOADED: 'FILE_UPLOADED',
  INQUIRY_RECEIVED: 'INQUIRY_RECEIVED',
  INQUIRY_DELETED: 'INQUIRY_DELETED',
  VERIFICATION_ATTEMPT: 'VERIFICATION_ATTEMPT',
  SSRF_ATTEMPT_BLOCKED: 'SSRF_ATTEMPT_BLOCKED',
  SECURITY_VIOLATION: 'SECURITY_VIOLATION'
};

function anonymizeClientIp(ip) {
  if (!ip || typeof ip !== 'string') return 'unknown';
  return `ip_${crypto.createHash('sha256').update(ip.trim()).digest('hex').slice(0, 12)}`;
}

function sanitizeRoutePath(rawPath) {
  if (!rawPath || typeof rawPath !== 'string') return '/';
  return rawPath.split('?')[0].slice(0, 120);
}

/**
 * Records an audit log event to both memory buffer and Firestore collection.
 * Used for security-critical authentication, authorization, CSRF, and mutation events.
 */
export async function logAuditEvent({
  eventType,
  actor = 'anonymous',
  ip = 'unknown',
  userAgent = 'unknown',
  status = 'SUCCESS',
  details = {}
}) {
  const logEntry = {
    id: `audit_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    eventType,
    actor,
    ip,
    userAgent: typeof userAgent === 'string' ? userAgent.slice(0, 150) : 'unknown',
    status,
    details,
    timestamp: new Date().toISOString()
  };

  memoryAuditLog.unshift(logEntry);
  if (memoryAuditLog.length > MAX_MEMORY_LOGS) {
    memoryAuditLog.pop();
  }

  safeLogger.info(`[AUDIT] [${logEntry.status}] [${logEntry.eventType}] Actor: ${logEntry.actor} | IP: ${logEntry.ip}`);

  try {
    await auditDb.create(logEntry);
  } catch (err) {
    safeLogger.warn('[Audit Log Persistence Warning] Could not store audit entry in Firestore:', err.message);
  }

  return logEntry;
}

/**
 * Aggregates rejected HTTP 429 rate-limit hits in memory by route group, limiter,
 * time window, and hashed client identifier so blocked bursts never cause 1:1 Firestore writes.
 * Never throws so rate-limit enforcement cannot be disrupted by audit failures.
 */
export function recordRateLimitHit({
  routeGroup = 'api',
  limiter = 'rateLimiter',
  ip = 'unknown',
  path = '/'
} = {}) {
  try {
    const now = Date.now();
    const windowStartMs = Math.floor(now / RATE_LIMIT_WINDOW_MS) * RATE_LIMIT_WINDOW_MS;
    const clientId = anonymizeClientIp(ip);
    const cleanPath = sanitizeRoutePath(path);

    let key = `${windowStartMs}|${routeGroup}|${limiter}|${clientId}`;
    if (!rateLimitAggregateMap.has(key) && rateLimitAggregateMap.size >= MAX_RATE_LIMIT_BUCKETS) {
      key = `${windowStartMs}|${routeGroup}|${limiter}|overflow`;
    }

    const existing = rateLimitAggregateMap.get(key);
    if (existing) {
      existing.blockedCount += 1;
      existing.lastHitAt = new Date(now).toISOString();
    } else {
      rateLimitAggregateMap.set(key, {
        routeGroup,
        limiter,
        clientId: key.endsWith('|overflow') ? 'multiple_clients' : clientId,
        windowStart: new Date(windowStartMs).toISOString(),
        windowEnd: new Date(windowStartMs + RATE_LIMIT_WINDOW_MS).toISOString(),
        blockedCount: 1,
        samplePath: cleanPath,
        lastHitAt: new Date(now).toISOString(),
      });
    }
  } catch (err) {
    safeLogger.warn('[Rate Limit Aggregation Warning]:', err?.message || err);
  }
}

/**
 * Flushes aggregated rate-limit metrics to Firestore with a strict per-flush write cap.
 */
export async function flushRateLimitAuditMetrics() {
  if (flushingRateLimits || rateLimitAggregateMap.size === 0) return 0;
  flushingRateLimits = true;
  let written = 0;

  try {
    const entries = Array.from(rateLimitAggregateMap.values());
    rateLimitAggregateMap.clear();

    // Sort highest-volume buckets first and merge any excess into a single summary record
    entries.sort((a, b) => b.blockedCount - a.blockedCount);
    const toPersist = entries.slice(0, MAX_AGGREGATED_WRITES_PER_FLUSH);

    if (entries.length > MAX_AGGREGATED_WRITES_PER_FLUSH) {
      const overflowEntries = entries.slice(MAX_AGGREGATED_WRITES_PER_FLUSH);
      const overflowCount = overflowEntries.reduce((sum, e) => sum + e.blockedCount, 0);
      toPersist.push({
        routeGroup: 'mixed',
        limiter: 'aggregated_overflow',
        clientId: `${overflowEntries.length}_clients`,
        windowStart: overflowEntries[0].windowStart,
        windowEnd: overflowEntries[0].windowEnd,
        blockedCount: overflowCount,
        samplePath: overflowEntries[0].samplePath,
        lastHitAt: overflowEntries[0].lastHitAt,
      });
    }

    for (const agg of toPersist) {
      await logAuditEvent({
        eventType: AuditEventType.RATE_LIMIT_HIT,
        actor: 'rate_limiter_aggregator',
        ip: agg.clientId,
        userAgent: 'aggregated',
        status: 'BLOCKED',
        details: {
          routeGroup: agg.routeGroup,
          limiter: agg.limiter,
          windowStart: agg.windowStart,
          windowEnd: agg.windowEnd,
          blockedCount: agg.blockedCount,
          samplePath: agg.samplePath,
        },
      });
      written += 1;
    }
  } catch (err) {
    safeLogger.warn('[Rate Limit Flush Warning]:', err?.message || err);
  } finally {
    flushingRateLimits = false;
  }

  return written;
}

export function getRateLimitAggregationStats() {
  let pendingBlockedCount = 0;
  for (const item of rateLimitAggregateMap.values()) {
    pendingBlockedCount += item.blockedCount;
  }
  return {
    pendingBuckets: rateLimitAggregateMap.size,
    pendingBlockedCount,
    windowMs: RATE_LIMIT_WINDOW_MS,
    maxBuckets: MAX_RATE_LIMIT_BUCKETS,
  };
}

// Background periodic flush (unref'd so tests and short scripts exit cleanly)
const flushTimer = setInterval(() => {
  flushRateLimitAuditMetrics().catch(() => {});
}, RATE_LIMIT_WINDOW_MS);
if (typeof flushTimer.unref === 'function') {
  flushTimer.unref();
}

/**
 * Retrieves the most recent audit logs using bounded Firestore orderBy + limit + cursor pagination.
 * Supports either `getAuditLogs(limit)` or `getAuditLogs({ limit, cursor })`.
 *
 * @param {number|object} [optionsOrLimit=50]
 * @returns {Promise<Array>}
 */
export async function getAuditLogs(optionsOrLimit = 50) {
  const opts = typeof optionsOrLimit === 'object' && optionsOrLimit !== null
    ? optionsOrLimit
    : { limit: optionsOrLimit };

  const parsedLimit = parseInt(opts.limit, 10);
  const safeLimit = Math.max(1, Math.min(MAX_AUDIT_PAGE_SIZE, Number.isFinite(parsedLimit) ? parsedLimit : 50));
  const cursor = typeof opts.cursor === 'string' && opts.cursor.trim() ? opts.cursor.trim() : null;

  try {
    const logs = await auditDb.queryOrdered({
      orderByField: 'timestamp',
      direction: 'desc',
      limit: safeLimit,
      startAfterCursor: cursor,
      selectFields: ['id', 'eventType', 'actor', 'ip', 'userAgent', 'status', 'details', 'timestamp'],
    });

    if (logs && logs.length > 0) {
      return logs;
    }
    if (cursor) {
      return [];
    }
  } catch (err) {
    safeLogger.warn('Falling back to memory audit logs:', err.message);
  }

  const memFiltered = cursor
    ? memoryAuditLog.filter((item) => item.timestamp < cursor)
    : memoryAuditLog;
  return memFiltered.slice(0, safeLimit);
}

export { MAX_AUDIT_PAGE_SIZE };
