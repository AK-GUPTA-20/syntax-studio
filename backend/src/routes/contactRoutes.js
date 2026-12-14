import { Router } from 'express';
import {
  submitContactForm,
  getAllInquiries,
  updateInquiryStatus,
  sendInquiryInvoice,
  captureBlueprintUnlock,
  deleteInquiry
} from '../controllers/contactController.js';
import {
  validateContactInput,
  validateBlueprintUnlockInput,
  validateInquiryPatchInput
} from '../validators/contactValidator.js';
import {
  validateZod,
  zodIdParamSchema,
  zodInvoiceSendSchema
} from '../validators/zodMiddleware.js';
import { contactLimiter, adminLimiter } from '../middleware/rateLimiter.js';
import { requireAdmin, requireRole, requireStepUp } from '../middleware/authMiddleware.js';

const router = Router();

// Public submission with rate limiting and input validation
router.post('/', contactLimiter, validateContactInput, submitContactForm);
router.post('/blueprint-unlock', contactLimiter, validateBlueprintUnlockInput, captureBlueprintUnlock);

// Protected admin inquiry management with RBAC, step-up MFA on sensitive actions, & Zod validation
router.get('/', adminLimiter, requireAdmin, requireRole('admin'), getAllInquiries);
router.patch(
  '/:id',
  adminLimiter,
  requireAdmin,
  requireRole('admin'),
  validateZod({ params: zodIdParamSchema }),
  validateInquiryPatchInput,
  updateInquiryStatus
);
router.post(
  '/:id/send-invoice',
  adminLimiter,
  requireAdmin,
  requireRole('admin'),
  requireStepUp({ maxAgeSeconds: 15 * 60 }),
  validateZod({ params: zodIdParamSchema, body: zodInvoiceSendSchema }),
  sendInquiryInvoice
);
router.delete(
  '/:id',
  adminLimiter,
  requireAdmin,
  requireRole('admin'),
  requireStepUp({ maxAgeSeconds: 15 * 60 }),
  validateZod({ params: zodIdParamSchema }),
  deleteInquiry
);

export default router;
