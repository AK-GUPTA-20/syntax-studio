import { Router } from 'express';
import {
  getAllProjects,
  getProjectBySlug,
  createProject,
  updateProject,
  deleteProject
} from '../controllers/projectController.js';
import { requireAdmin, requireRole, requireStepUp } from '../middleware/authMiddleware.js';
import {
  validateProjectInput,
  validateProjectIdParam,
  validateProjectSlugParam
} from '../validators/projectValidator.js';

const router = Router();

// Public routes
router.get('/', getAllProjects);
router.get('/:slug', validateProjectSlugParam, getProjectBySlug);

// Protected admin routes
router.post('/', requireAdmin, requireRole('admin'), validateProjectInput, createProject);
router.put('/:id', requireAdmin, requireRole('admin'), validateProjectIdParam, validateProjectInput, updateProject);
router.delete('/:id', requireAdmin, requireRole('admin'), requireStepUp({ maxAgeSeconds: 15 * 60 }), validateProjectIdParam, deleteProject);

export default router;
