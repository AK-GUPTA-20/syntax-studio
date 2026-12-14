import { Router } from 'express';
import {
  getAllServices,
  getServiceById,
  createService,
  updateService,
  deleteService
} from '../controllers/serviceController.js';
import { requireAdmin, requireRole, requireStepUp } from '../middleware/authMiddleware.js';
import {
  validateServiceInput,
  validateServiceIdParam
} from '../validators/serviceValidator.js';

const router = Router();

router.get('/', getAllServices);
router.get('/:id', validateServiceIdParam, getServiceById);

router.post('/', requireAdmin, requireRole('admin'), validateServiceInput, createService);
router.put('/:id', requireAdmin, requireRole('admin'), validateServiceIdParam, validateServiceInput, updateService);
router.delete('/:id', requireAdmin, requireRole('admin'), requireStepUp({ maxAgeSeconds: 15 * 60 }), validateServiceIdParam, deleteService);

export default router;
