import { FirestoreService } from '../services/firestoreService.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { sanitizeInput, sanitizeSlug } from '../utils/sanitize.js';
import { logAuditEvent, AuditEventType } from '../services/auditLogger.js';
import {
  getOrLoadCached,
  invalidateCacheNamespace,
  sendPublicCachedResponse
} from '../utils/responseCache.js';

const projectService = new FirestoreService('projects');

// Permitted fields whitelist (Mass Assignment / BOPLA prevention)
const ALLOWED_PROJECT_FIELDS = [
  'title',
  'slug',
  'category',
  'priority',
  'shortDescription',
  'overview',
  'keyFeatures',
  'author',
  'authorSlug',
  'year',
  'accentColor',
  'coverImage',
  'technologies',
  'liveUrl',
  'githubUrl',
  'featured',
  'customerName',
  'customerRating',
  'customerFeedback',
  'customerDesignation',
  'customerCompany',
  'problem',
  'solution',
  'approach',
  'challenges',
  'results',
  // Legacy / alias fields for backwards compatibility
  'client',
  'link',
  'github',
  'images',
  'thumbnail',
  'order'
];

const LONG_TEXT_LIMITS = {
  overview: 10000,
  customerFeedback: 3000,
  problem: 5000,
  solution: 5000,
  approach: 5000,
  challenges: 5000,
  results: 5000
};

const URL_FIELDS = new Set([
  'coverImage',
  'thumbnail',
  'liveUrl',
  'link',
  'githubUrl',
  'github'
]);

function sanitizeProjectUrl(val) {
  const cleaned = sanitizeInput(String(val ?? ''), 1000)
    .replace(/[\u0000-\u001F\u007F]/g, '');
  // Strip dangerous schemes including javascript:/vbscript:/data:/file:/blob:
  return cleaned.replace(/^\s*(javascript|vbscript|data|file|blob)\s*:/gi, '');
}

function pickProjectData(rawBody) {
  const picked = {};
  for (const field of ALLOWED_PROJECT_FIELDS) {
    if (!(field in rawBody)) continue;

    const val = rawBody[field];

    if (field === 'slug' || field === 'authorSlug') {
      picked[field] = sanitizeSlug(String(val ?? ''));
    } else if (field === 'technologies' && Array.isArray(val)) {
      picked[field] = val.map(t => sanitizeInput(String(t), 50)).filter(Boolean);
    } else if (field === 'keyFeatures' && Array.isArray(val)) {
      picked[field] = val.map(f => sanitizeInput(String(f), 300)).filter(Boolean);
    } else if (field === 'images' && Array.isArray(val)) {
      picked[field] = val.map(img => sanitizeProjectUrl(img)).filter(Boolean);
    } else if (field === 'featured') {
      picked[field] = Boolean(val);
    } else if (field === 'priority' || field === 'order') {
      const fallback = field === 'priority' ? 99 : 0;
      if (val === '' || val === null || val === undefined) {
        picked[field] = fallback;
      } else {
        const parsed = parseInt(val, 10);
        picked[field] = Number.isFinite(parsed) ? parsed : fallback;
      }
    } else if (field === 'customerRating') {
      if (val === '' || val === null || val === undefined) {
        picked[field] = null;
      } else {
        const num = Number(val);
        picked[field] = Number.isFinite(num)
          ? Math.round(Math.max(1, Math.min(5, num)) * 10) / 10
          : null;
      }
    } else if (field === 'accentColor') {
      const cleanedColor = sanitizeInput(String(val ?? ''), 20);
      picked[field] = /^#[0-9a-fA-F]{3,8}$/.test(cleanedColor) ? cleanedColor : '#5FC8C8';
    } else if (URL_FIELDS.has(field)) {
      picked[field] = val == null ? '' : sanitizeProjectUrl(val);
    } else if (typeof val === 'string' || typeof val === 'number') {
      const maxLen = LONG_TEXT_LIMITS[field] || 1000;
      picked[field] = sanitizeInput(String(val), maxLen);
    } else if (val === null || val === undefined) {
      picked[field] = '';
    }
  }
  return picked;
}

/**
 * Ensures canonical project fields are populated even for legacy documents
 * that used older field names (thumbnail -> coverImage, link -> liveUrl, etc.).
 */
function normalizeProjectOutput(project) {
  if (!project) return project;
  return {
    ...project,
    coverImage: project.coverImage || project.thumbnail || '',
    liveUrl: project.liveUrl || project.link || '',
    githubUrl: project.githubUrl || project.github || '',
    priority: project.priority ?? project.order ?? 99,
    customerName: project.customerName || project.client || '',
    technologies: Array.isArray(project.technologies) ? project.technologies : [],
    keyFeatures: Array.isArray(project.keyFeatures) ? project.keyFeatures : []
  };
}

export const getAllProjects = async (req, res, next) => {
  try {
    const { category, featured } = req.query;
    const cleanCategory = category && category !== 'all'
      ? sanitizeInput(category, 50).toLowerCase()
      : 'all';
    const featuredOnly = featured === 'true' ? 'true' : 'all';
    const cacheKey = `projects:list:cat=${cleanCategory}:feat=${featuredOnly}`;

    const { data, etag, cacheStatus } = await getOrLoadCached(cacheKey, async () => {
      const base = await getOrLoadCached('projects:list:all', async () => {
        const all = (await projectService.getAll()).map(normalizeProjectOutput);
        all.sort((a, b) => (Number(a.priority) || 999) - (Number(b.priority) || 999));
        return all;
      });
      let filtered = base.data;
      if (cleanCategory !== 'all') {
        filtered = filtered.filter((p) => p.category?.toLowerCase() === cleanCategory);
      }
      if (featuredOnly === 'true') {
        filtered = filtered.filter((p) => p.featured === true);
      }
      return filtered;
    });

    return sendPublicCachedResponse(res, req, 'Projects retrieved successfully', data, { etag, cacheStatus });
  } catch (error) {
    next(error);
  }
};

export const getProjectBySlug = async (req, res, next) => {
  try {
    const slug = sanitizeSlug(req.params.slug);
    const { data, etag, cacheStatus } = await getOrLoadCached(
      `projects:slug:${slug}`,
      async () => {
        const project = await projectService.getByField('slug', slug);
        return project ? normalizeProjectOutput(project) : null;
      },
      { shouldCache: (val) => val !== null }
    );
    if (!data) {
      return ApiResponse.error(res, `Project '${slug}' not found`, null, 404);
    }
    return sendPublicCachedResponse(res, req, 'Project retrieved successfully', data, { etag, cacheStatus });
  } catch (error) {
    next(error);
  }
};

export const createProject = async (req, res, next) => {
  try {
    const cleanData = pickProjectData(req.body);
    const existing = await projectService.getByField('slug', cleanData.slug);
    if (existing) {
      return ApiResponse.error(res, `Project with slug '${cleanData.slug}' already exists`, null, 409);
    }

    const created = await projectService.create(cleanData);
    invalidateCacheNamespace('projects');

    await logAuditEvent({
      eventType: AuditEventType.PROJECT_CREATED,
      actor: req.adminUser?.email || 'admin',
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      status: 'SUCCESS',
      details: { id: created.id, title: created.title, slug: created.slug }
    });

    return ApiResponse.success(res, 'Project created successfully', normalizeProjectOutput(created), 201);
  } catch (error) {
    next(error);
  }
};

export const updateProject = async (req, res, next) => {
  try {
    const { id } = req.params;
    const cleanData = pickProjectData(req.body);

    if (cleanData.slug) {
      const existingWithSlug = await projectService.getByField('slug', cleanData.slug);
      if (existingWithSlug && existingWithSlug.id !== id) {
        return ApiResponse.error(res, `Project with slug '${cleanData.slug}' already exists`, null, 409);
      }
    }

    const updated = await projectService.update(id, cleanData);
    if (!updated) {
      return ApiResponse.error(res, `Project with id '${id}' not found`, null, 404);
    }
    invalidateCacheNamespace('projects');

    await logAuditEvent({
      eventType: AuditEventType.PROJECT_UPDATED,
      actor: req.adminUser?.email || 'admin',
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      status: 'SUCCESS',
      details: { id, title: updated.title }
    });

    return ApiResponse.success(res, 'Project updated successfully', normalizeProjectOutput(updated));
  } catch (error) {
    next(error);
  }
};

export const deleteProject = async (req, res, next) => {
  try {
    const { id } = req.params;
    const deleted = await projectService.delete(id);
    if (!deleted) {
      return ApiResponse.error(res, `Project with id '${id}' not found`, null, 404);
    }
    invalidateCacheNamespace('projects');

    await logAuditEvent({
      eventType: AuditEventType.PROJECT_DELETED,
      actor: req.adminUser?.email || 'admin',
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      status: 'SUCCESS',
      details: { id }
    });

    return ApiResponse.success(res, 'Project deleted successfully', { id });
  } catch (error) {
    next(error);
  }
};
