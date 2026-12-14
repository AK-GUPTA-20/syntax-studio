import { Router } from 'express';
import { uploadImage } from '../controllers/uploadController.js';
import { requireAdmin, requireRole } from '../middleware/authMiddleware.js';
import { uploadLimiter } from '../middleware/rateLimiter.js';
import { validateUploadInput } from '../validators/uploadValidator.js';

const router = Router();

// Protected admin upload route with rate limiting, RBAC, and input validation
router.post('/', requireAdmin, requireRole('admin'), uploadLimiter, validateUploadInput, uploadImage);

export default router;
