import { FirestoreService } from '../services/firestoreService.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { sanitizeInput, sanitizeSlug } from '../utils/sanitize.js';
import { logAuditEvent, AuditEventType } from '../services/auditLogger.js';
import { resolveAdminUser } from '../middleware/authMiddleware.js';
import {
  getOrLoadCached,
  invalidateCacheNamespace,
  sendPublicCachedResponse,
  safeSetHeader
} from '../utils/responseCache.js';

const blogService = new FirestoreService('blogPosts');

// Permitted fields (BOPLA prevention)
const ALLOWED_BLOG_FIELDS = [
  'title',
  'slug',
  'excerpt',
  'content',
  'author',
  'coverImage',
  'tags',
  'published',
  'readTime'
];

function pickBlogData(rawBody) {
  const picked = {};
  for (const field of ALLOWED_BLOG_FIELDS) {
    if (field in rawBody) {
      const val = rawBody[field];
      if (field === 'slug' && typeof val === 'string') {
        picked[field] = sanitizeSlug(val);
      } else if (typeof val === 'string') {
        picked[field] = sanitizeInput(val, field === 'content' ? 50000 : 1000);
      } else if (field === 'tags' && Array.isArray(val)) {
        picked[field] = val.map(t => sanitizeInput(String(t), 50)).filter(Boolean);
      } else if (field === 'published') {
        picked[field] = Boolean(val);
      } else {
        picked[field] = val;
      }
    }
  }
  return picked;
}

export const getAllBlogPosts = async (req, res, next) => {
  try {
    const { includeDrafts } = req.query;
    const isAdmin = includeDrafts === 'true' ? Boolean(await resolveAdminUser(req)) : false;

    // Authenticated draft views must NEVER be stored in or served from public cache
    if (isAdmin) {
      const posts = await blogService.getAll();
      posts.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
      safeSetHeader(res, 'Cache-Control', 'private, no-store');
      return ApiResponse.success(res, 'Blog posts retrieved successfully', posts);
    }

    const { data, etag, cacheStatus } = await getOrLoadCached('blog:list:public', async () => {
      let posts = await blogService.getAll();
      posts = posts.filter((p) => p.published !== false);
      posts.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
      return posts;
    });

    return sendPublicCachedResponse(res, req, 'Blog posts retrieved successfully', data, { etag, cacheStatus });
  } catch (error) {
    next(error);
  }
};

export const getBlogPostBySlug = async (req, res, next) => {
  try {
    const slug = sanitizeSlug(req.params.slug);
    const { data: cachedPublic, etag, cacheStatus } = await getOrLoadCached(
      `blog:slug:${slug}`,
      async () => {
        const post = await blogService.getByField('slug', slug);
        return post && post.published !== false ? post : null;
      },
      { shouldCache: (val) => val !== null }
    );

    if (cachedPublic) {
      return sendPublicCachedResponse(res, req, 'Blog post retrieved successfully', cachedPublic, {
        etag,
        cacheStatus,
      });
    }

    // Fallback check for authenticated admin accessing an unpublished draft
    const isAdmin = Boolean(await resolveAdminUser(req));
    if (isAdmin) {
      const draftPost = await blogService.getByField('slug', slug);
      if (draftPost) {
        safeSetHeader(res, 'Cache-Control', 'private, no-store');
        return ApiResponse.success(res, 'Blog post retrieved successfully', draftPost);
      }
    }

    return ApiResponse.error(res, `Blog post '${slug}' not found`, null, 404);
  } catch (error) {
    next(error);
  }
};

export const createBlogPost = async (req, res, next) => {
  try {
    const cleanData = pickBlogData(req.body);
    const existing = await blogService.getByField('slug', cleanData.slug);
    if (existing) {
      return ApiResponse.error(res, `Post with slug '${cleanData.slug}' already exists`, null, 409);
    }

    const created = await blogService.create(cleanData);
    invalidateCacheNamespace('blog');

    await logAuditEvent({
      eventType: AuditEventType.PROJECT_CREATED, // generic content creation event
      actor: req.adminUser?.email || 'admin',
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      status: 'SUCCESS',
      details: { action: 'blog_post_created', id: created.id, title: created.title, slug: created.slug }
    });

    return ApiResponse.success(res, 'Blog post created successfully', created, 201);
  } catch (error) {
    next(error);
  }
};

export const updateBlogPost = async (req, res, next) => {
  try {
    const { id } = req.params;
    const cleanData = pickBlogData(req.body);
    if (cleanData.slug) {
      const existingBySlug = await blogService.getByField('slug', cleanData.slug);
      if (existingBySlug && existingBySlug.id !== id) {
        return ApiResponse.error(res, `Post with slug '${cleanData.slug}' already exists`, null, 409);
      }
    }
    const updated = await blogService.update(id, cleanData);
    if (!updated) {
      return ApiResponse.error(res, `Blog post with id '${id}' not found`, null, 404);
    }
    invalidateCacheNamespace('blog');

    await logAuditEvent({
      eventType: AuditEventType.PROJECT_UPDATED,
      actor: req.adminUser?.email || 'admin',
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      status: 'SUCCESS',
      details: { action: 'blog_post_updated', id, title: updated.title }
    });

    return ApiResponse.success(res, 'Blog post updated successfully', updated);
  } catch (error) {
    next(error);
  }
};

export const deleteBlogPost = async (req, res, next) => {
  try {
    const { id } = req.params;
    const deleted = await blogService.delete(id);
    if (!deleted) {
      return ApiResponse.error(res, `Blog post with id '${id}' not found`, null, 404);
    }
    invalidateCacheNamespace('blog');

    await logAuditEvent({
      eventType: AuditEventType.PROJECT_DELETED,
      actor: req.adminUser?.email || 'admin',
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      status: 'SUCCESS',
      details: { action: 'blog_post_deleted', id }
    });

    return ApiResponse.success(res, 'Blog post deleted successfully', { id });
  } catch (error) {
    next(error);
  }
};
