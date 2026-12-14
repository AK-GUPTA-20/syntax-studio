import { Router } from 'express';
import {
  getAllTeamMembers,
  getTeamMemberBySlug,
  createTeamMember,
  updateTeamMember,
  deleteTeamMember
} from '../controllers/teamController.js';
import { requireAdmin, requireRole, requireStepUp } from '../middleware/authMiddleware.js';
import {
  validateTeamInput,
  validateTeamIdParam
} from '../validators/teamValidator.js';
import { validateZod, zodSlugParamSchema } from '../validators/zodMiddleware.js';

const router = Router();

router.get('/', getAllTeamMembers);
router.get('/:slug', validateZod({ params: zodSlugParamSchema }), getTeamMemberBySlug);

router.post('/', requireAdmin, requireRole('admin'), validateTeamInput, createTeamMember);
router.put('/:id', requireAdmin, requireRole('admin'), validateTeamIdParam, validateTeamInput, updateTeamMember);
router.delete('/:id', requireAdmin, requireRole('admin'), requireStepUp({ maxAgeSeconds: 15 * 60 }), validateTeamIdParam, deleteTeamMember);

export default router;
