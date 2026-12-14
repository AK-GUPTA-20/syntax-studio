import { Router } from 'express';
import {
  getAllBlogPosts,
  getBlogPostBySlug,
  createBlogPost,
  updateBlogPost,
  deleteBlogPost
} from '../controllers/blogController.js';
import { requireAdmin, requireRole, requireStepUp } from '../middleware/authMiddleware.js';
import {
  validateBlogPostInput,
  validateBlogIdParam,
  validateBlogSlugParam
} from '../validators/blogValidator.js';

const router = Router();

router.get('/', getAllBlogPosts);
router.get('/:slug', validateBlogSlugParam, getBlogPostBySlug);

router.post('/', requireAdmin, requireRole('admin'), validateBlogPostInput, createBlogPost);
router.put('/:id', requireAdmin, requireRole('admin'), validateBlogIdParam, validateBlogPostInput, updateBlogPost);
router.delete('/:id', requireAdmin, requireRole('admin'), requireStepUp({ maxAgeSeconds: 15 * 60 }), validateBlogIdParam, deleteBlogPost);

export default router;
