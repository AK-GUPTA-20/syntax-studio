import { Router } from 'express';
import {
  adminLogin,
  adminLogout,
  verifyAdmin,
  fetchAuditLogs,
  issueCsrfToken,
  enrollAdminMfaStart,
  enrollAdminMfaConfirm,
  verifyAdminMfaChallenge,
  verifyAdminStepUp,
  getAdminMfaStatus,
  regenerateAdminRecoveryCodes,
  resetAdminMfa,
} from '../controllers/authController.js';
import { requireAdmin, requireRole, requireStepUp } from '../middleware/authMiddleware.js';
import { authLimiter, adminLimiter, publicReadLimiter } from '../middleware/rateLimiter.js';
import { validateAdminLogin } from '../validators/authValidator.js';
import {
  validateZod,
  zodAuditLogQuerySchema,
  zodMfaTokenOnlySchema,
  zodMfaEnrollConfirmSchema,
  zodMfaVerifySchema,
  zodStepUpSchema,
} from '../validators/zodMiddleware.js';

const router = Router();

// Issue SameSite=Strict double-submit CSRF cookie
router.get('/csrf', publicReadLimiter, issueCsrfToken);

// Rate-limited & validated admin password verification (issues MFA challenge or enrollment token)
router.post('/login', authLimiter, validateAdminLogin, adminLogin);

// Admin MFA Challenge, Enrollment & Step-Up Authentication
router.post('/mfa/enroll/start', authLimiter, validateZod({ body: zodMfaTokenOnlySchema.partial() }), enrollAdminMfaStart);
router.post('/mfa/enroll/confirm', authLimiter, validateZod({ body: zodMfaEnrollConfirmSchema }), enrollAdminMfaConfirm);
router.post('/mfa/verify', authLimiter, validateZod({ body: zodMfaVerifySchema }), verifyAdminMfaChallenge);
router.get('/mfa/status', adminLimiter, requireAdmin, requireRole('admin'), getAdminMfaStatus);
router.post('/mfa/step-up', authLimiter, requireAdmin, requireRole('admin'), validateZod({ body: zodStepUpSchema }), verifyAdminStepUp);
router.post(
  '/mfa/recovery-codes/regenerate',
  adminLimiter,
  requireAdmin,
  requireRole('admin'),
  requireStepUp({ forceFreshCode: true }),
  regenerateAdminRecoveryCodes
);
router.post(
  '/mfa/reset',
  adminLimiter,
  requireAdmin,
  requireRole('admin'),
  requireStepUp({ forceFreshCode: true }),
  resetAdminMfa
);

// Secure session logout (revokes JWT jti, clears cookies & triggers Clear-Site-Data)
router.post('/logout', adminLimiter, adminLogout);

// Token/cookie session verification with explicit RBAC
router.get('/verify', adminLimiter, requireAdmin, requireRole('admin'), verifyAdmin);

// Centralized audit logs for admin inspection
router.get(
  '/audit-logs',
  adminLimiter,
  requireAdmin,
  requireRole('admin'),
  validateZod({ query: zodAuditLogQuerySchema }),
  fetchAuditLogs
);

export default router;
