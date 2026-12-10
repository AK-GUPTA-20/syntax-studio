import { FirestoreService } from '../services/firestoreService.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { sanitizeInput } from '../utils/sanitize.js';
import { logAuditEvent, AuditEventType } from '../services/auditLogger.js';
import {
  getOrLoadCached,
  invalidateCacheNamespace,
  sendPublicCachedResponse
} from '../utils/responseCache.js';

const testimonialService = new FirestoreService('testimonials');

// Allowed fields (BOPLA prevention)
const ALLOWED_TESTIMONIAL_FIELDS = [
  'clientName',
  'company',
  'role',
  'content',
  'quote',
  'rating',
  'avatar',
  'projectRef',
  'verified',
  'isSample'
];

function pickTestimonialData(rawBody) {
  const picked = {};
  for (const field of ALLOWED_TESTIMONIAL_FIELDS) {
    if (!(field in rawBody)) continue;
    const val = rawBody[field];
    if (field === 'rating') {
      const parsed = parseInt(val, 10);
      picked[field] = Number.isFinite(parsed) ? Math.max(1, Math.min(5, parsed)) : 5;
    } else if (field === 'verified' || field === 'isSample') {
      picked[field] = Boolean(val);
    } else if (typeof val === 'string') {
      picked[field] = sanitizeInput(val, ['quote', 'content'].includes(field) ? 2000 : 200);
    } else if (val === null || val === undefined) {
      picked[field] = '';
    }
  }

  if (!picked.content && picked.quote) {
    picked.content = picked.quote;
  } else if (picked.content && !picked.quote) {
    picked.quote = picked.content;
  }

  return picked;
}

function normalizeTestimonialOutput(item) {
  if (!item) return item;
  const text = item.content || item.quote || '';
  return {
    ...item,
    content: text,
    quote: text,
    rating: Number.isFinite(Number(item.rating)) ? Number(item.rating) : 5,
    verified: item.verified !== false
  };
}

export const getAllTestimonials = async (req, res, next) => {
  try {
    const { data, etag, cacheStatus } = await getOrLoadCached('testimonials:list:all', async () => {
      return (await testimonialService.getAll()).map(normalizeTestimonialOutput);
    });
    return sendPublicCachedResponse(res, req, 'Testimonials retrieved successfully', data, { etag, cacheStatus });
  } catch (error) {
    next(error);
  }
};

export const createTestimonial = async (req, res, next) => {
  try {
    const cleanData = pickTestimonialData(req.body);
    const created = await testimonialService.create(cleanData);
    invalidateCacheNamespace('testimonials');

    await logAuditEvent({
      eventType: AuditEventType.PROJECT_CREATED,
      actor: req.adminUser?.email || 'admin',
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      status: 'SUCCESS',
      details: { action: 'testimonial_created', id: created.id }
    });

    return ApiResponse.success(res, 'Testimonial created successfully', normalizeTestimonialOutput(created), 201);
  } catch (error) {
    next(error);
  }
};

export const updateTestimonial = async (req, res, next) => {
  try {
    const { id } = req.params;
    const cleanData = pickTestimonialData(req.body);
    const updated = await testimonialService.update(id, cleanData);
    if (!updated) {
      return ApiResponse.error(res, `Testimonial '${id}' not found`, null, 404);
    }
    invalidateCacheNamespace('testimonials');
    return ApiResponse.success(res, 'Testimonial updated successfully', normalizeTestimonialOutput(updated));
  } catch (error) {
    next(error);
  }
};

export const deleteTestimonial = async (req, res, next) => {
  try {
    const { id } = req.params;
    const deleted = await testimonialService.delete(id);
    if (!deleted) {
      return ApiResponse.error(res, `Testimonial '${id}' not found`, null, 404);
    }
    invalidateCacheNamespace('testimonials');
    return ApiResponse.success(res, 'Testimonial deleted successfully', { id });
  } catch (error) {
    next(error);
  }
};
