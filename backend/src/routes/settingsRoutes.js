import { Router } from 'express';
import { getSettings, updateSettings } from '../controllers/settingsController.js';
import { requireAdmin, requireRole, requireStepUp } from '../middleware/authMiddleware.js';
import { validateSettingsInput } from '../validators/settingsValidator.js';

const router = Router();

router.get('/', getSettings);
router.put('/', requireAdmin, requireRole('admin'), requireStepUp({ maxAgeSeconds: 15 * 60 }), validateSettingsInput, updateSettings);

export default router;
