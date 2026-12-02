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
import { contactLimiter } from '../middleware/rateLimiter.js';
import { requireAdmin } from '../middleware/authMiddleware.js';

const router = Router();

// Public submission with rate limiting and input validation
router.post('/', contactLimiter, validateContactInput, submitContactForm);
router.post('/blueprint-unlock', contactLimiter, validateBlueprintUnlockInput, captureBlueprintUnlock);

// Protected admin inquiry management
router.get('/', requireAdmin, getAllInquiries);
router.patch('/:id', requireAdmin, validateInquiryPatchInput, updateInquiryStatus);
router.post('/:id/send-invoice', requireAdmin, sendInquiryInvoice);
router.delete('/:id', requireAdmin, deleteInquiry);

export default router;
