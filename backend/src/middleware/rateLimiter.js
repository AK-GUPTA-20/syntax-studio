import rateLimit from 'express-rate-limit';
import { ApiResponse } from '../utils/apiResponse.js';
import { recordRateLimitHit } from '../services/auditLogger.js';
import {
  createRedisRateLimitStore,
  isRedisConfigured,
  isRedisMandatory,
  isRedisReady,
} from '../config/redisClient.js';

/**
 * Route-specific rate-limiting architecture with optional Redis distributed store.
 *
 * DEPLOYMENT NOTE:
 * - Single persistent instance (e.g., Render Starter/Free single container): when `REDIS_URL`
 *   is unset, express-rate-limit uses in-memory `MemoryStore` with zero external cost.
 * - Multi-instance horizontal scaling: set `REDIS_URL` (supporting `rediss://` TLS + auth)
 *   to share atomic counters across instances via `rate-limit-redis`.
 * - Fail-closed behavior: when `REDIS_URL` is configured but Redis becomes unavailable,
 *   sensitive auth/OTP/upload limiters fail closed (HTTP 503), while public read/health
 *   limiters fail open (`passOnStoreError: true`) to preserve site availability.
 */

function computeRetryAfterSeconds(req, windowMs) {
  const resetTime = req?.rateLimit?.resetTime;
  if (resetTime instanceof Date) {
    const remainingMs = resetTime.getTime() - Date.now();
    if (remainingMs > 0) {
      return Math.max(1, Math.ceil(remainingMs / 1000));
    }
  }
  return Math.max(1, Math.ceil(windowMs / 1000));
}

/**
 * Wraps an express-rate-limit instance with fail-closed store availability checks
 * for sensitive routes when distributed Redis (`REDIS_URL`) is configured.
 */
export function createFailClosedLimiterGuard({
  limiter,
  failClosed = false,
  checkConfigured = isRedisConfigured,
  checkMandatory = isRedisMandatory,
  checkReady = isRedisReady,
}) {
  return (req, res, next) => {
    if (failClosed && (checkConfigured() || checkMandatory()) && !checkReady()) {
      res.setHeader('Retry-After', '30');
      return ApiResponse.error(
        res,
        'Rate-limiting security store temporarily unavailable. Please try again shortly.',
        'RATE_LIMIT_STORE_UNAVAILABLE',
        503
      );
    }
    return limiter(req, res, next);
  };
}

function createLimiter({
  windowMs,
  max,
  routeGroup,
  limiterName,
  message,
  skip,
  keyGenerator,
  failClosed = false,
}) {
  const store = createRedisRateLimitStore(limiterName);

  const innerLimiter = rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: !failClosed,
    ...(store ? { store } : {}),
    ...(keyGenerator ? { keyGenerator } : {}),
    skip,
    handler: (req, res) => {
      const retryAfterSec = computeRetryAfterSeconds(req, windowMs);
      res.setHeader('Retry-After', String(retryAfterSec));

      // Aggregated, bounded metrics (never writes 1 Firestore doc per 429)
      recordRateLimitHit({
        routeGroup,
        limiter: limiterName,
        ip: req.ip,
        path: req.originalUrl,
      });

      return ApiResponse.error(res, message, null, 429);
    },
  });

  return createFailClosedLimiterGuard({
    limiter: innerLimiter,
    failClosed,
  });
}

// Lightweight health-check limiter isolated from API business traffic (fail-open if Redis blips)
export const healthLimiter = createLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: parseInt(process.env.RATE_LIMIT_HEALTH_MAX, 10) || 180,
  routeGroup: 'health',
  limiterName: 'healthLimiter',
  failClosed: false,
  message: 'Too many health check requests. Please slow down monitoring polls.',
});

// Public read-only API routes (GET/HEAD) (fail-open to preserve public reads)
export const publicReadLimiter = createLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_PUBLIC_MAX, 10) || 600,
  routeGroup: 'public_read',
  limiterName: 'publicReadLimiter',
  failClosed: false,
  skip: (req) => req.method !== 'GET' && req.method !== 'HEAD',
  message: 'Too many requests from this IP, please try again after 15 minutes.',
});

// Protected administrative routes and CMS mutations (per-IP + fail-closed when Redis enabled)
export const adminLimiter = createLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_ADMIN_MAX, 10) || 120,
  routeGroup: 'admin',
  limiterName: 'adminLimiter',
  failClosed: true,
  keyGenerator: (req) => req.adminUser?.uid || req.ip,
  message: 'Too many administrative requests, please try again shortly.',
});

// Middleware applying publicReadLimiter to GET/HEAD and adminLimiter to mutations on mixed routers
export const publicOrAdminMutationLimiter = (req, res, next) => {
  if (req.method === 'GET' || req.method === 'HEAD') {
    return publicReadLimiter(req, res, next);
  }
  return adminLimiter(req, res, next);
};

// Backwards-compatible export for any legacy callers
export const globalLimiter = publicReadLimiter;

// Strict rate limit on authentication & MFA endpoints (fail-closed if configured Redis is down)
export const authLimiter = createLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'development' ? 50 : 5, // 5 attempts per IP per 15 min in non-dev
  routeGroup: 'auth',
  limiterName: 'authLimiter',
  failClosed: true,
  message: 'Too many failed authentication attempts. Access is temporarily locked. Try again in 15 minutes.',
});

// Rate limit for contact inquiries (per-IP + composite email anti-abuse)
export const contactLimiter = createLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: process.env.NODE_ENV === 'development' ? 100 : 15,
  routeGroup: 'contact',
  limiterName: 'contactLimiter',
  failClosed: true,
  message: 'Contact form rate limit exceeded. Please try again later or reach out directly by email.',
});

const verificationIpLimiter = createLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'development' ? 100 : 10,
  routeGroup: 'verification',
  limiterName: 'verificationIpLimiter',
  failClosed: true,
  message: 'Too many verification attempts from this IP. Please try again after 15 minutes.',
});

const verificationAccountLimiter = createLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'development' ? 50 : 5,
  routeGroup: 'verification',
  limiterName: 'verificationAccountLimiter',
  failClosed: true,
  skip: (req) => !req.body?.email || typeof req.body.email !== 'string',
  keyGenerator: (req) => `acct:${String(req.body.email).trim().toLowerCase().slice(0, 120)}`,
  message: 'Too many verification attempts for this email address. Please wait 15 minutes.',
});

// Enforces BOTH per-IP and per-account OTP abuse protection
export const verificationLimiter = (req, res, next) => {
  verificationIpLimiter(req, res, (err) => {
    if (err || res.headersSent) return next(err);
    return verificationAccountLimiter(req, res, next);
  });
};

// Rate limit for media and file uploads (per-admin identity or IP)
export const uploadLimiter = createLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'development' ? 100 : 20,
  routeGroup: 'upload',
  limiterName: 'uploadLimiter',
  failClosed: true,
  keyGenerator: (req) => req.adminUser?.uid || req.ip,
  message: 'Upload rate limit exceeded. Please wait a few minutes before uploading additional assets.',
});
