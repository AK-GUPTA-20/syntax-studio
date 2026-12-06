import { ApiResponse } from '../utils/apiResponse.js';
import { getAdminAuth } from '../firebase/firebaseAdmin.js';
import { verifyAdminJwt } from '../utils/jwtSecurity.js';
import { logAuditEvent, AuditEventType } from '../services/auditLogger.js';

/**
 * Resolves a verified admin user object from a Bearer JWT or Firebase Admin claim token.
 * Returns null if missing, invalid, or lacking admin privileges.
 */
export async function resolveAdminUser(req) {
  const authHeader = req.headers?.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.split('Bearer ')[1].trim();
  if (!token) {
    return null;
  }

  // 1. First attempt: Verify as signed admin JWT token
  try {
    const decoded = verifyAdminJwt(token);
    if (decoded && decoded.role === 'admin') {
      return decoded;
    }
  } catch {
    // If not a valid local JWT, proceed to Firebase verification
  }

  // 2. Second attempt: Verify with Firebase Admin Auth AND strictly require admin custom claim
  try {
    const adminAuth = getAdminAuth();
    if (adminAuth) {
      const decodedFirebase = await adminAuth.verifyIdToken(token);
      if (decodedFirebase && decodedFirebase.admin === true) {
        return {
          uid: decodedFirebase.uid,
          email: decodedFirebase.email,
          role: 'admin',
          firebase: true,
        };
      }
    }
  } catch {
    // Token failed both verification methods
  }

  return null;
}

export const requireAdmin = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    logAuditEvent({
      eventType: AuditEventType.ACCESS_DENIED,
      actor: req.ip,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      status: 'BLOCKED',
      details: { reason: 'Missing Authorization Bearer header', path: req.originalUrl }
    });
    return ApiResponse.error(res, 'Unauthorized: No authentication token provided', null, 401);
  }

  const token = authHeader.split('Bearer ')[1].trim();
  if (!token) {
    return ApiResponse.error(res, 'Unauthorized: Empty token', null, 401);
  }

  const adminUser = await resolveAdminUser(req);
  if (adminUser) {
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
