import { ApiResponse } from '../utils/apiResponse.js';
import { getAdminAuth } from '../firebase/firebaseAdmin.js';
import { verifyAdminJwtAsync } from '../utils/jwtSecurity.js';
import { getAdminTokenFromCookies } from '../utils/cookieSession.js';
import { logAuditEvent, AuditEventType } from '../services/auditLogger.js';
import {
  getMfaStatus,
  verifyMfaAssertion,
  checkMfaAccountLockout,
  recordChallengeFailure,
} from '../services/mfaService.js';

/**
 * Extracts raw admin credential token from HttpOnly session cookie (preferred)
 * or Authorization Bearer header (for programmatic callers / Firebase Admin tokens / tests).
 * Rejects ambiguous requests that send both a cookie and a different Bearer token.
 */
function extractAuthToken(req) {
  const cookieTokenRaw = getAdminTokenFromCookies(req);
  const cookieToken = typeof cookieTokenRaw === 'string' && cookieTokenRaw.trim() ? cookieTokenRaw.trim() : '';

  const authHeader = req.headers?.authorization;
  const bearerToken =
    authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice('Bearer '.length).trim() : '';

  if (cookieToken && bearerToken && cookieToken !== bearerToken) {
    return { token: null, source: 'conflict', conflict: true };
  }

  if (cookieToken) {
    return { token: cookieToken, source: 'cookie', conflict: false };
  }

  if (bearerToken) {
    return { token: bearerToken, source: 'bearer', conflict: false };
  }

  return { token: null, source: null, conflict: false };
}

/**
 * Resolves a verified admin user object from an HttpOnly session cookie JWT,
 * Bearer JWT, or Firebase Admin claim token.
 * Enforces `mfaVerified` when MFA is enabled and prevents alternate Firebase bypasses.
 */
export async function resolveAdminUser(req) {
  const { token, source } = extractAuthToken(req);
  if (!token) {
    return null;
  }

  // 1. First attempt: Verify as signed admin JWT token (includes shared Redis/local jti revocation check)
  try {
    const decoded = await verifyAdminJwtAsync(token);
    if (decoded && decoded.role === 'admin' && decoded.mfaVerified !== false) {
      const mfaStatus = await getMfaStatus();
      const tokenIssuedAtMs = Number(decoded.issuedAtMs || (decoded.iat ? decoded.iat * 1000 : 0));
      if (mfaStatus.sessionInvalidatedBefore && tokenIssuedAtMs < mfaStatus.sessionInvalidatedBefore) {
        return null;
      }
      if (mfaStatus.enrolled && decoded.mfaVerified !== true) {
        return null;
      }
      return { ...decoded, authSource: source };
    }
  } catch {
    // If not a valid local JWT, proceed to Firebase verification when sent via Bearer
  }

  // 2. Second attempt: Verify with Firebase Admin Auth AND strictly require admin custom claim
  // Prevent Firebase Bearer tokens from bypassing backend TOTP MFA when MFA is enrolled.
  try {
    const adminAuth = getAdminAuth();
    if (adminAuth) {
      const decodedFirebase = await adminAuth.verifyIdToken(token);
      if (decodedFirebase && decodedFirebase.admin === true) {
        const mfaStatus = await getMfaStatus();
        if (mfaStatus.enrolled && decodedFirebase.mfaVerified !== true) {
          return null;
        }
        return {
          uid: decodedFirebase.uid,
          email: decodedFirebase.email,
          role: 'admin',
          firebase: true,
          mfaVerified: Boolean(decodedFirebase.mfaVerified),
          stepUpAt: decodedFirebase.auth_time ? decodedFirebase.auth_time * 1000 : Date.now(),
          authSource: source,
        };
      }
    }
  } catch {
    // Token failed both verification methods
  }

  return null;
}

export const requireAdmin = async (req, res, next) => {
  const { token } = extractAuthToken(req);
  if (!token) {
    logAuditEvent({
      eventType: AuditEventType.ACCESS_DENIED,
      actor: req.ip,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      status: 'BLOCKED',
      details: { reason: 'Missing authentication cookie or Bearer token', path: req.originalUrl }
    });
    return ApiResponse.error(res, 'Unauthorized: Authentication required', null, 401);
  }

  const adminUser = await resolveAdminUser(req);
  if (adminUser && adminUser.role === 'admin') {
    req.adminUser = adminUser;
    return next();
  }

  // Log failed authentication / privilege escalation attempt
  logAuditEvent({
    eventType: AuditEventType.ACCESS_DENIED,
    actor: req.ip,
    ip: req.ip,
    userAgent: req.headers['user-agent'],
    status: 'BLOCKED',
    details: { reason: 'Invalid, expired, or non-admin credentials', path: req.originalUrl }
  });

  return ApiResponse.error(res, 'Forbidden: Invalid, expired, or non-admin credentials', null, 403);
};

/**
 * Explicit RBAC middleware enforcing allowed roles on protected endpoints.
 */
export function requireRole(...allowedRoles) {
  const allowed = new Set(allowedRoles);
  return (req, res, next) => {
    const role = req.adminUser?.role;
    if (!role || !allowed.has(role)) {
      logAuditEvent({
        eventType: AuditEventType.ACCESS_DENIED,
        actor: req.adminUser?.email || req.ip,
        ip: req.ip,
        userAgent: req.headers['user-agent'],
        status: 'BLOCKED',
        details: { reason: 'RBAC role mismatch', required: allowedRoles, path: req.originalUrl }
      });
      return ApiResponse.error(res, 'Forbidden: Insufficient role permissions', null, 403);
    }
    return next();
  };
}

/**
 * Step-Up Authentication middleware for high-risk admin operations (MFA reset,
 * recovery code rotation, settings update, invoice send, inquiry deletion).
 * Passes when either:
 *  1) MFA is not yet enrolled (cannot step up without enrollment), OR
 *  2) A fresh X-MFA-Step-Up TOTP code header is provided and passes replay-checked validation, OR
 *  3) Unless `forceFreshCode` is set, the session's `stepUpAt` timestamp is within `maxAgeSeconds`.
 */
export function requireStepUp({ maxAgeSeconds = 15 * 60, forceFreshCode = false } = {}) {
  return async (req, res, next) => {
    try {
      const mfaStatus = await getMfaStatus();
      if (!mfaStatus.enrolled) {
        return next();
      }

      const lockout = await checkMfaAccountLockout('admin_primary');
      if (lockout.locked) {
        return ApiResponse.error(
          res,
          'Too many failed MFA verification attempts. Please wait 15 minutes before retrying.',
          'MFA_LOCKED',
          429
        );
      }

      const inlineStepUpCode =
        typeof req.headers?.['x-mfa-step-up'] === 'string'
          ? req.headers['x-mfa-step-up'].trim()
          : '';

      if (inlineStepUpCode) {
        const result = await verifyMfaAssertion({ code: inlineStepUpCode });
        if (result.valid) {
          req.adminUser = { ...req.adminUser, stepUpAt: Date.now() };
          await logAuditEvent({
            eventType: AuditEventType.AUTH_STEP_UP_VERIFIED,
            actor: req.adminUser?.email || 'admin',
            ip: req.ip,
            userAgent: req.headers['user-agent'],
            status: 'SUCCESS',
            details: { path: req.originalUrl, via: 'header' },
          });
          return next();
        }

        const failureInfo = await recordChallengeFailure(null, null, 'admin_primary');
        await logAuditEvent({
          eventType: AuditEventType.AUTH_STEP_UP_FAILED,
          actor: req.adminUser?.email || 'admin',
          ip: req.ip,
          userAgent: req.headers['user-agent'],
          status: 'BLOCKED',
          details: { path: req.originalUrl, reason: result.reason, accountLocked: failureInfo.accountLocked },
        });
        if (failureInfo.accountLocked) {
          return ApiResponse.error(
            res,
            'Too many failed MFA verification attempts. Please wait 15 minutes before retrying.',
            'MFA_LOCKED',
            429
          );
        }
        return ApiResponse.error(res, result.reason || 'Invalid step-up MFA code.', 'STEP_UP_INVALID', 403);
      }

      if (forceFreshCode) {
        return ApiResponse.error(
          res,
          'A fresh authenticator code in X-MFA-Step-Up is required for this security operation.',
          'STEP_UP_REQUIRED',
          428
        );
      }

      const stepUpAt = Number(req.adminUser?.stepUpAt || 0);
      const ageMs = Date.now() - stepUpAt;
      const effectiveMaxMs = maxAgeSeconds * 1000;

      if (stepUpAt > 0 && ageMs >= 0 && ageMs <= effectiveMaxMs) {
        return next();
      }

      return res.status(428).json({
        success: false,
        code: 'STEP_UP_REQUIRED',
        message: 'Step-up MFA verification is required before performing this sensitive action.',
        error: 'STEP_UP_REQUIRED',
      });
    } catch (error) {
      return next(error);
    }
  };
}
