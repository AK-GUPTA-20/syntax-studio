import { Router } from 'express';
import {
  getAllTestimonials,
  createTestimonial,
  updateTestimonial,
  deleteTestimonial
} from '../controllers/testimonialController.js';
import { requireAdmin, requireRole, requireStepUp } from '../middleware/authMiddleware.js';
import {
  validateTestimonialInput,
  validateTestimonialIdParam
} from '../validators/testimonialValidator.js';

const router = Router();

router.get('/', getAllTestimonials);
router.post('/', requireAdmin, requireRole('admin'), validateTestimonialInput, createTestimonial);
router.put('/:id', requireAdmin, requireRole('admin'), validateTestimonialIdParam, validateTestimonialInput, updateTestimonial);
router.delete('/:id', requireAdmin, requireRole('admin'), requireStepUp({ maxAgeSeconds: 15 * 60 }), validateTestimonialIdParam, deleteTestimonial);

export default router;
