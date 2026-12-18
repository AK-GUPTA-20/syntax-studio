import crypto from 'crypto';
import { isOriginAllowed } from '../config/corsOrigins.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { logAuditEvent, AuditEventType } from '../services/auditLogger.js';
import { getAdminTokenFromCookies, getCsrfTokenFromCookies } from '../utils/cookieSession.js';

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function safeCompareTokens(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a || !b) return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * CSRF Protection Middleware
 * 
 * Protects state-changing API endpoints by:
 * 1. Validating request Origin and Referer against the trusted origins whitelist.
 * 2. Requiring an anti-CSRF custom request header (X-CSRF-Token, X-Requested-With, Authorization, or JSON Content-Type).
 * 3. Enforcing double-submit CSRF token equality (X-CSRF-Token header === syntax_csrf_token cookie)
 *    for all cookie-authenticated admin mutations.
 */
export function csrfProtection(req, res, next) {
  // Safe idempotent methods do not need CSRF verification
  if (!STATE_CHANGING_METHODS.has(req.method)) {
    return next();
  }

  // Exempt webhooks with their own cryptographic signature verification
  if (req.originalUrl.startsWith('/api/webhooks')) {
    return next();
  }

  const origin = req.headers.origin || '';
  const referer = req.headers.referer || '';

  // 1. Origin verification when origin is supplied
  if (origin && !isOriginAllowed(origin)) {
    logAuditEvent({
      eventType: AuditEventType.CSRF_VIOLATION,
      actor: req.ip,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      status: 'BLOCKED',
      details: { reason: 'Untrusted Origin header', origin, path: req.originalUrl }
    });
    return ApiResponse.error(res, 'CSRF verification failed: Untrusted Origin.', null, 403);
  }

  // 2. Referer verification fallback if no origin header is provided
  if (!origin && referer) {
    try {
      const refererOrigin = new URL(referer).origin;
      if (!isOriginAllowed(refererOrigin)) {
        return ApiResponse.error(res, 'CSRF verification failed: Untrusted Referer.', null, 403);
      }
    } catch {
      return ApiResponse.error(res, 'CSRF verification failed: Malformed Referer.', null, 403);
    }
  }

  // 3. Double-submit CSRF token enforcement for cookie-authenticated sessions
  // Never bypass CSRF checks when a cookie is sent alongside an Authorization header
  const hasSessionCookie = Boolean(getAdminTokenFromCookies(req));
  if (hasSessionCookie) {
    const csrfCookie = getCsrfTokenFromCookies(req);
    const csrfHeader = req.headers['x-csrf-token'];
    if (!safeCompareTokens(csrfCookie, typeof csrfHeader === 'string' ? csrfHeader.trim() : '')) {
      logAuditEvent({
        eventType: AuditEventType.CSRF_VIOLATION,
        actor: req.ip,
        ip: req.ip,
        userAgent: req.headers['user-agent'],
        status: 'BLOCKED',
        details: { reason: 'Invalid or missing double-submit X-CSRF-Token', path: req.originalUrl }
      });
      return ApiResponse.error(res, 'CSRF verification failed: Invalid or missing CSRF token.', null, 403);
    }
  }

  // 4. Custom header requirement for unauthenticated API calls
  // Browsers forbid standard cross-site form submissions from setting custom headers
  const hasCustomHeader = Boolean(
    req.headers['x-requested-with'] ||
    req.headers['x-csrf-token'] ||
    req.headers['authorization'] ||
    req.headers['content-type']?.includes('application/json')
  );

  if (!hasCustomHeader) {
    logAuditEvent({
      eventType: AuditEventType.CSRF_VIOLATION,
      actor: req.ip,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      status: 'BLOCKED',
      details: { reason: 'Missing Anti-CSRF header', path: req.originalUrl }
    });
    return ApiResponse.error(
      res,
      'CSRF verification failed: Missing required anti-forgery request header.',
      null,
      403
    );
  }

  next();
}
