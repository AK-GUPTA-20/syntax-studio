import crypto from 'crypto';
import { config } from '../config/env.js';
import { ApiResponse } from '../utils/apiResponse.js';
import {
  generateAdminJwt,
  generateMfaChallengeJwt,
  verifyMfaChallengeJwtAsync,
  verifyAdminJwtAsync,
  revokeTokenJtiAsync,
} from '../utils/jwtSecurity.js';
import { comparePassword, isBcryptHash } from '../utils/passwordSecurity.js';
import {
  setAdminSessionCookies,
  clearAdminSessionCookies,
  issueCsrfCookie,
  getAdminTokenFromCookies,
} from '../utils/cookieSession.js';
import { logAuditEvent, getAuditLogs, AuditEventType, MAX_AUDIT_PAGE_SIZE } from '../services/auditLogger.js';
import {
  getMfaStatus,
  startMfaEnrollment,
  confirmMfaEnrollment,
  verifyMfaAssertion,
  regenerateRecoveryCodes,
  resetMfaConfig,
  recordChallengeFailure,
  checkMfaAccountLockout,
  clearChallengeState,
  checkPasswordLockout,
  recordPasswordFailure,
  clearPasswordFailures,
} from '../services/mfaService.js';
import { resolveAdminUser } from '../middleware/authMiddleware.js';

// Constant-time string equality helper
function safeCompare(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

const PRIMARY_ADMIN_USER = {
  uid: 'admin_primary',
  email: 'admin@syntaxstudio.dev',
  name: 'Agency Administrator',
};

export const adminLogin = async (req, res, next) => {
  try {
    const lockout = await checkPasswordLockout(PRIMARY_ADMIN_USER.uid);
    if (lockout.locked) {
      await logAuditEvent({
        eventType: AuditEventType.AUTH_LOGIN_FAILURE,
        actor: req.ip,
        ip: req.ip,
        userAgent: req.headers['user-agent'],
        status: 'BLOCKED',
        details: { reason: 'Account password lockout active' },
      });
      return ApiResponse.error(
        res,
        'Too many failed login attempts. Please wait 15 minutes before retrying.',
        'ACCOUNT_LOCKED',
        429
      );
    }

    const { password } = req.body;
    if (!password || typeof password !== 'string') {
      return ApiResponse.error(res, 'Password is required', null, 400);
    }

    let isPasswordValid = false;

    // 1. Check against bcrypt hash if configured
    if (config.adminPasswordHash && isBcryptHash(config.adminPasswordHash)) {
      isPasswordValid = await comparePassword(password, config.adminPasswordHash);
    }

    // 2. Fallback check strictly allowed ONLY outside production bcrypt mode
    if (!isPasswordValid && config.adminPassword && !(config.nodeEnv === 'production' && isBcryptHash(config.adminPasswordHash))) {
      isPasswordValid = safeCompare(password, config.adminPassword);
    }

    if (!isPasswordValid) {
      const failureInfo = await recordPasswordFailure(PRIMARY_ADMIN_USER.uid);
      await logAuditEvent({
        eventType: AuditEventType.AUTH_LOGIN_FAILURE,
        actor: req.ip,
        ip: req.ip,
        userAgent: req.headers['user-agent'],
        status: failureInfo.locked ? 'BLOCKED' : 'FAILURE',
        details: { reason: 'Incorrect credentials', attempts: failureInfo.attempts },
      });
      if (failureInfo.locked) {
        return ApiResponse.error(
          res,
          'Too many failed login attempts. Please wait 15 minutes before retrying.',
          'ACCOUNT_LOCKED',
          429
        );
      }
      return ApiResponse.error(res, 'Invalid credentials. Access denied.', null, 401);
    }

    await clearPasswordFailures(PRIMARY_ADMIN_USER.uid);

    const mfaStatus = await getMfaStatus();

    if (typeof res.setHeader === 'function') {
      res.setHeader('Cache-Control', 'private, no-store');
    }

    // Never issue an authenticated session cookie before MFA challenge or enrollment succeeds.
    if (mfaStatus.enrolled) {
      const challengeToken = generateMfaChallengeJwt(PRIMARY_ADMIN_USER, 'mfa_login', '5m');
      return ApiResponse.success(res, 'MFA verification required', {
        authenticated: false,
        mfaRequired: true,
        mfaSetupRequired: false,
        challengeToken,
        challengeExpiresIn: 300,
      });
    }

    const setupToken = generateMfaChallengeJwt(PRIMARY_ADMIN_USER, 'mfa_setup', '10m');
    return ApiResponse.success(res, 'MFA enrollment required before issuing admin session', {
      authenticated: false,
      mfaRequired: true,
      mfaSetupRequired: true,
      setupToken,
      challengeExpiresIn: 600,
    });
  } catch (error) {
    next(error);
  }
};

export const enrollAdminMfaStart = async (req, res, next) => {
  try {
    const setupToken = req.body?.setupToken;
    const adminUser = await resolveAdminUser(req);

    if (!adminUser) {
      if (!setupToken) {
        return ApiResponse.error(res, 'MFA enrollment token or authenticated session required', null, 401);
      }
      try {
        await verifyMfaChallengeJwtAsync(setupToken, 'mfa_setup');
      } catch (err) {
        return ApiResponse.error(res, err.message || 'Invalid or expired MFA setup token', null, 401);
      }
    }

    const enrollmentData = await startMfaEnrollment();
    if (typeof res.setHeader === 'function') {
      res.setHeader('Cache-Control', 'private, no-store');
    }
    return ApiResponse.success(res, 'MFA enrollment initialized. Scan the QR code and verify with a 6-digit code.', enrollmentData);
  } catch (error) {
    if (error.status) {
      return ApiResponse.error(res, error.message, null, error.status);
    }
    return next(error);
  }
};

export const enrollAdminMfaConfirm = async (req, res, next) => {
  try {
    const { setupToken, code } = req.body;
    const adminUser = await resolveAdminUser(req);
    let decodedSetup = null;

    if (!adminUser) {
      if (!setupToken) {
        return ApiResponse.error(res, 'MFA enrollment token is required', null, 401);
      }
      try {
        decodedSetup = await verifyMfaChallengeJwtAsync(setupToken, 'mfa_setup');
      } catch (err) {
        return ApiResponse.error(res, err.message || 'Invalid or expired MFA setup token', null, 401);
      }
    }

    let result;
    try {
      result = await confirmMfaEnrollment(code);
    } catch (err) {
      if (decodedSetup?.jti) {
        await recordChallengeFailure(decodedSetup.jti, decodedSetup.exp);
      }
      return ApiResponse.error(res, err.message || 'Invalid authenticator confirmation code', null, err.status || 401);
    }

    if (decodedSetup?.jti) {
      await clearChallengeState(decodedSetup.jti, decodedSetup.exp);
    }

    const activeUser = adminUser || PRIMARY_ADMIN_USER;
    const sessionToken = generateAdminJwt(
      { ...activeUser, mfaVerified: true, stepUpAt: Date.now() },
      '2h'
    );
    const csrfToken = setAdminSessionCookies(req, res, sessionToken);

    await logAuditEvent({
      eventType: AuditEventType.AUTH_MFA_ENROLLED,
      actor: activeUser.email,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      status: 'SUCCESS',
      details: { role: 'admin', method: 'totp' },
    });

    if (typeof res.setHeader === 'function') {
      res.setHeader('Cache-Control', 'private, no-store');
    }

    return ApiResponse.success(res, 'MFA enrolled and admin session started', {
      authenticated: true,
      expiresIn: '2h',
      role: 'admin',
      user: activeUser,
      csrfToken,
      recoveryCodes: result.recoveryCodes,
      remainingRecoveryCodes: result.remainingRecoveryCodes,
    });
  } catch (error) {
    return next(error);
  }
};

export const verifyAdminMfaChallenge = async (req, res, next) => {
  try {
    const { challengeToken, code, recoveryCode } = req.body;
    let decodedChallenge;
    try {
      decodedChallenge = await verifyMfaChallengeJwtAsync(challengeToken, 'mfa_login');
    } catch (err) {
      return ApiResponse.error(res, err.message || 'MFA challenge token expired or invalid', null, 401);
    }

    const accountLock = await checkMfaAccountLockout(decodedChallenge.uid || PRIMARY_ADMIN_USER.uid);
    if (accountLock.locked) {
      return ApiResponse.error(res, 'Too many failed MFA attempts across challenges. Try again in 15 minutes.', 'MFA_LOCKED', 429);
    }

    const assertion = await verifyMfaAssertion({ code, recoveryCode });
    if (!assertion.valid) {
      const failureState = await recordChallengeFailure(
        decodedChallenge.jti,
        decodedChallenge.exp,
        decodedChallenge.uid || PRIMARY_ADMIN_USER.uid
      );
      await logAuditEvent({
        eventType: AuditEventType.AUTH_MFA_FAILURE,
        actor: decodedChallenge.email || req.ip,
        ip: req.ip,
        userAgent: req.headers['user-agent'],
        status: 'FAILURE',
        details: {
          reason: assertion.reason,
          attempts: failureState.attempts,
          accountAttempts: failureState.accountAttempts,
          exhausted: failureState.exhausted,
        },
      });
      const msg = failureState.accountLocked
        ? 'Too many failed MFA attempts. Account MFA temporarily locked for 15 minutes.'
        : failureState.exhausted
        ? 'Maximum MFA verification attempts reached. Please log in again.'
        : assertion.reason;
      return ApiResponse.error(res, msg, null, failureState.accountLocked ? 429 : 401);
    }

    // Consume single-use MFA challenge token & clear account failure count
    await clearChallengeState(
      decodedChallenge.jti,
      decodedChallenge.exp,
      decodedChallenge.uid || PRIMARY_ADMIN_USER.uid
    );

    const activeUser = {
      uid: decodedChallenge.uid || PRIMARY_ADMIN_USER.uid,
      email: decodedChallenge.email || PRIMARY_ADMIN_USER.email,
      name: decodedChallenge.name || PRIMARY_ADMIN_USER.name,
    };

    const sessionToken = generateAdminJwt(
      { ...activeUser, mfaVerified: true, stepUpAt: Date.now() },
      '2h'
    );
    const csrfToken = setAdminSessionCookies(req, res, sessionToken);

    await logAuditEvent({
      eventType: AuditEventType.AUTH_MFA_VERIFIED,
      actor: activeUser.email,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      status: 'SUCCESS',
      details: {
        role: 'admin',
        method: assertion.method,
        remainingRecoveryCodes: assertion.remainingRecoveryCodes,
      },
    });

    if (typeof res.setHeader === 'function') {
      res.setHeader('Cache-Control', 'private, no-store');
    }

    return ApiResponse.success(res, 'Authentication successful', {
      authenticated: true,
      expiresIn: '2h',
      role: 'admin',
      user: activeUser,
      csrfToken,
      mfaMethod: assertion.method,
      remainingRecoveryCodes: assertion.remainingRecoveryCodes,
    });
  } catch (error) {
    return next(error);
  }
};

export const verifyAdminStepUp = async (req, res, next) => {
  try {
    const lockout = await checkMfaAccountLockout(PRIMARY_ADMIN_USER.uid);
    if (lockout.locked) {
      return ApiResponse.error(
        res,
        'Too many failed MFA attempts. Please wait 15 minutes before retrying.',
        'MFA_LOCKED',
        429
      );
    }

    const { code, recoveryCode } = req.body;
    const assertion = await verifyMfaAssertion({ code, recoveryCode });

    if (!assertion.valid) {
      const failureInfo = await recordChallengeFailure(null, null, PRIMARY_ADMIN_USER.uid);
      await logAuditEvent({
        eventType: AuditEventType.AUTH_STEP_UP_FAILED,
        actor: req.adminUser?.email || 'admin',
        ip: req.ip,
        userAgent: req.headers['user-agent'],
        status: 'BLOCKED',
        details: { reason: assertion.reason, accountLocked: failureInfo.accountLocked },
      });
      if (failureInfo.accountLocked) {
        return ApiResponse.error(
          res,
          'Too many failed MFA attempts. Please wait 15 minutes before retrying.',
          'MFA_LOCKED',
          429
        );
      }
      return ApiResponse.error(res, assertion.reason || 'Step-up verification failed', null, 403);
    }

    const nowMs = Date.now();
    // Revoke previous JWT and refresh cookie session with updated stepUpAt
    if (req.adminUser?.jti) {
      await revokeTokenJtiAsync(req.adminUser.jti, req.adminUser.exp);
    }

    const refreshedToken = generateAdminJwt(
      {
        uid: req.adminUser.uid,
        email: req.adminUser.email,
        name: req.adminUser.name,
        mfaVerified: true,
        stepUpAt: nowMs,
      },
      '2h'
    );
    const csrfToken = setAdminSessionCookies(req, res, refreshedToken);

    await logAuditEvent({
      eventType: AuditEventType.AUTH_STEP_UP_VERIFIED,
      actor: req.adminUser?.email || 'admin',
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      status: 'SUCCESS',
      details: { method: assertion.method },
    });

    if (typeof res.setHeader === 'function') {
      res.setHeader('Cache-Control', 'private, no-store');
    }

    return ApiResponse.success(res, 'Step-up verification succeeded', {
      steppedUp: true,
      stepUpAt: nowMs,
      csrfToken,
      remainingRecoveryCodes: assertion.remainingRecoveryCodes,
    });
  } catch (error) {
    return next(error);
  }
};

export const getAdminMfaStatus = async (req, res, next) => {
  try {
    const status = await getMfaStatus();
    if (typeof res.setHeader === 'function') {
      res.setHeader('Cache-Control', 'private, no-store');
    }
    return ApiResponse.success(res, 'MFA status retrieved', status);
  } catch (error) {
    return next(error);
  }
};

export const regenerateAdminRecoveryCodes = async (req, res, next) => {
  try {
    const result = await regenerateRecoveryCodes();
    await logAuditEvent({
      eventType: AuditEventType.AUTH_MFA_ENROLLED,
      actor: req.adminUser?.email || 'admin',
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      status: 'SUCCESS',
      details: { action: 'recovery_codes_regenerated' },
    });
    if (typeof res.setHeader === 'function') {
      res.setHeader('Cache-Control', 'private, no-store');
    }
    return ApiResponse.success(res, 'Recovery codes rotated successfully', result);
  } catch (error) {
    return next(error);
  }
};

export const resetAdminMfa = async (req, res, next) => {
  try {
    await resetMfaConfig();

    // Immediately invalidate the current admin session so fresh MFA enrollment is enforced
    if (req.adminUser?.jti) {
      await revokeTokenJtiAsync(req.adminUser.jti, req.adminUser.exp);
    }
    clearAdminSessionCookies(req, res);

    await logAuditEvent({
      eventType: AuditEventType.AUTH_MFA_RESET,
      actor: req.adminUser?.email || 'admin',
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      status: 'SUCCESS',
      details: { sessionInvalidated: true },
    });

    if (typeof res.setHeader === 'function') {
      res.setHeader('Cache-Control', 'private, no-store');
    }

    return ApiResponse.success(res, 'MFA reset complete. Log in again to enroll a new authenticator.', {
      enabled: false,
      authenticated: false,
    });
  } catch (error) {
    return next(error);
  }
};

export const verifyAdmin = async (req, res) => {
  const csrfToken = issueCsrfCookie(req, res);
  const mfaStatus = await getMfaStatus();
  if (typeof res.setHeader === 'function') {
    res.setHeader('Cache-Control', 'private, no-store');
  }
  return ApiResponse.success(res, 'Session is valid', {
    user: req.adminUser,
    authenticated: true,
    csrfToken,
    mfaEnrolled: mfaStatus.enrolled,
  });
};

export const adminLogout = async (req, res) => {
  // Revoke BOTH cookie and Bearer JWT jtis server-side so no session token remains reusable
  try {
    const cookieToken = getAdminTokenFromCookies(req);
    const bearer = req.headers?.authorization?.startsWith('Bearer ')
      ? req.headers.authorization.slice('Bearer '.length).trim()
      : '';
    const tokens = Array.from(new Set([cookieToken, bearer].filter((t) => typeof t === 'string' && t.trim())));

    for (const token of tokens) {
      try {
        const decoded = await verifyAdminJwtAsync(token);
        if (decoded?.jti) {
          await revokeTokenJtiAsync(decoded.jti, decoded.exp);
          await logAuditEvent({
            eventType: AuditEventType.AUTH_LOGOUT,
            actor: decoded.email || 'admin',
            ip: req.ip,
            userAgent: req.headers['user-agent'],
            status: 'SUCCESS',
            details: { revokedJti: true },
          });
        }
      } catch {
        // Ignore already expired/invalid individual token on logout
      }
    }
  } catch {
    // Ignore already expired/invalid token on logout
  }

  clearAdminSessionCookies(req, res);
  if (typeof res.setHeader === 'function') {
    res.setHeader('Cache-Control', 'private, no-store');
  }
  return ApiResponse.success(res, 'Logged out securely', {
    authenticated: false,
  });
};

export const issueCsrfToken = async (req, res) => {
  const csrfToken = issueCsrfCookie(req, res);
  if (typeof res.setHeader === 'function') {
    res.setHeader('Cache-Control', 'private, no-store');
  }
  return ApiResponse.success(res, 'CSRF token issued', { csrfToken });
};

export const fetchAuditLogs = async (req, res, next) => {
  try {
    const parsedLimit = parseInt(req.query.limit, 10);
    const limit = Math.max(1, Math.min(MAX_AUDIT_PAGE_SIZE, Number.isFinite(parsedLimit) ? parsedLimit : 50));
    const cursor = typeof req.query.cursor === 'string' && req.query.cursor.trim()
      ? req.query.cursor.trim()
      : null;

    const logs = await getAuditLogs({ limit, cursor });
    const nextCursor = logs.length === limit && logs[logs.length - 1]?.timestamp
      ? logs[logs.length - 1].timestamp
      : '';

    if (nextCursor && typeof res.setHeader === 'function') {
      res.setHeader('X-Next-Cursor', nextCursor);
    }
    if (typeof res.setHeader === 'function') {
      res.setHeader('Cache-Control', 'private, no-store');
    }

    return ApiResponse.success(res, 'Audit logs retrieved', logs);
  } catch (error) {
    next(error);
  }
};
