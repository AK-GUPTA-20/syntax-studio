import rateLimit from 'express-rate-limit';
import { ApiResponse } from '../utils/apiResponse.js';
import { recordRateLimitHit } from '../services/auditLogger.js';

/**
 * Route-specific rate-limiting architecture.
 *
 * STORE LIMITATION:
 * By default, express-rate-limit uses an in-memory MemoryStore scoped to a single
 * Node.js process. If the backend is scaled horizontally across multiple Render
 * instances, counters are per-instance rather than globally shared. To enforce
 * strict cross-instance rate limits, configure a shared store such as Redis
 * (e.g. `rate-limit-redis`).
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

function createLimiter({
  windowMs,
  max,
  routeGroup,
  limiterName,
  message,
  skip,
}) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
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
}

// Lightweight health-check limiter isolated from API business traffic
export const healthLimiter = createLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: parseInt(process.env.RATE_LIMIT_HEALTH_MAX, 10) || 180,
  routeGroup: 'health',
  limiterName: 'healthLimiter',
  message: 'Too many health check requests. Please slow down monitoring polls.',
});

// Public read-only API routes (GET/HEAD)
export const publicReadLimiter = createLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_PUBLIC_MAX, 10) || 600,
  routeGroup: 'public_read',
  limiterName: 'publicReadLimiter',
  skip: (req) => req.method !== 'GET' && req.method !== 'HEAD',
  message: 'Too many requests from this IP, please try again after 15 minutes.',
});

// Protected administrative routes and CMS mutations
export const adminLimiter = createLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_ADMIN_MAX, 10) || 120,
  routeGroup: 'admin',
  limiterName: 'adminLimiter',
  message: 'Too many administrative requests from this IP, please try again shortly.',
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

// Strict rate limit on authentication endpoints to prevent brute-force & credential stuffing
export const authLimiter = createLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'development' ? 50 : 5, // 5 attempts per IP per 15 min in non-dev
  routeGroup: 'auth',
  limiterName: 'authLimiter',
  message: 'Too many failed login attempts. Account access is temporarily locked. Try again in 15 minutes.',
});

// Rate limit for contact inquiries
export const contactLimiter = createLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: process.env.NODE_ENV === 'development' ? 100 : 15,
  routeGroup: 'contact',
  limiterName: 'contactLimiter',
  message: 'Contact form rate limit exceeded. Please try again later or reach out directly by email.',
});

// Rate limit for verification OTP requests
export const verificationLimiter = createLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'development' ? 100 : 10,
  routeGroup: 'verification',
  limiterName: 'verificationLimiter',
  message: 'Too many verification attempts from this IP. Please try again after 15 minutes.',
});

// Rate limit for media and file uploads
export const uploadLimiter = createLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'development' ? 100 : 20,
  routeGroup: 'upload',
  limiterName: 'uploadLimiter',
  message: 'Upload rate limit exceeded. Please wait a few minutes before uploading additional assets.',
});
