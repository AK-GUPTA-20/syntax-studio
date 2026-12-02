import { FirestoreService } from '../services/firestoreService.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { sanitizeInput } from '../utils/sanitize.js';
import { logAuditEvent, AuditEventType } from '../services/auditLogger.js';

const servicesService = new FirestoreService('services');

// Allowed fields for services (Mass Assignment prevention)
const ALLOWED_SERVICE_FIELDS = [
  'code',
  'title',
  'shortDescription',
  'description',
  'overview',
  'typicalTimeline',
  'price',
  'priceLabel',
  'deliverables',
  'problemsSolved',
  'technologies',
  'icon',
  'features',
  'order',
  'enabled'
];

function pickServiceData(rawBody) {
  const picked = {};
  for (const field of ALLOWED_SERVICE_FIELDS) {
    if (!(field in rawBody)) continue;
    const val = rawBody[field];

    if (field === 'deliverables' && Array.isArray(val)) {
      picked[field] = val
        .map((item, idx) => {
          if (typeof item === 'string') {
            const text = sanitizeInput(item, 300);
            return text ? { id: idx + 1, text, order: idx + 1 } : null;
          }
          if (item && typeof item === 'object') {
            const text = sanitizeInput(String(item.text || ''), 300);
            if (!text) return null;
            return {
              id: item.id ?? idx + 1,
              text,
              order: Number.isFinite(parseInt(item.order, 10)) ? parseInt(item.order, 10) : idx + 1
            };
          }
          return null;
        })
        .filter(Boolean);
    } else if ((field === 'problemsSolved' || field === 'features') && Array.isArray(val)) {
      picked[field] = val.map(f => sanitizeInput(String(f), 300)).filter(Boolean);
    } else if (field === 'technologies' && Array.isArray(val)) {
      picked[field] = val.map(t => sanitizeInput(String(t), 50)).filter(Boolean);
    } else if (field === 'enabled') {
      picked[field] = Boolean(val);
    } else if (field === 'price') {
      if (val === '' || val === null || val === undefined) {
        picked[field] = 0;
      } else {
        const num = Number(val);
        picked[field] = Number.isFinite(num) && num >= 0 ? Math.round(num * 100) / 100 : 0;
      }
    } else if (field === 'order') {
      const parsed = parseInt(val, 10);
      picked[field] = Number.isFinite(parsed) ? parsed : 0;
    } else if (typeof val === 'string' || typeof val === 'number') {
      const maxLen = ['shortDescription', 'description', 'overview'].includes(field) ? 5000 : 200;
      picked[field] = sanitizeInput(String(val), maxLen);
    } else if (val === null || val === undefined) {
      picked[field] = '';
    }
  }

  // Keep shortDescription and description synchronized
  if (!picked.shortDescription && picked.description) {
    picked.shortDescription = picked.description;
  } else if (picked.shortDescription && !picked.description) {
    picked.description = picked.shortDescription;
  }

  return picked;
}

function normalizeServiceOutput(service) {
  if (!service) return service;
  const desc = service.shortDescription || service.description || '';
  return {
    ...service,
    shortDescription: desc,
    description: desc,
    price: Number.isFinite(Number(service.price)) ? Number(service.price) : 0,
    priceLabel: service.priceLabel || '',
    deliverables: Array.isArray(service.deliverables) ? service.deliverables : [],
    problemsSolved: Array.isArray(service.problemsSolved) ? service.problemsSolved : [],
    technologies: Array.isArray(service.technologies) ? service.technologies : [],
    enabled: service.enabled !== false
  };
}

export const getAllServices = async (req, res, next) => {
  try {
    const services = (await servicesService.getAll()).map(normalizeServiceOutput);
    services.sort((a, b) => {
      const orderDiff = (Number(a.order) || 0) - (Number(b.order) || 0);
      if (orderDiff !== 0) return orderDiff;
      return String(a.code || '').localeCompare(String(b.code || ''));
    });
    return ApiResponse.success(res, 'Services retrieved successfully', services);
  } catch (error) {
    next(error);
  }
};

export const getServiceById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const service = await servicesService.getById(id);
    if (!service) {
      return ApiResponse.error(res, `Service '${id}' not found`, null, 404);
    }
    return ApiResponse.success(res, 'Service retrieved successfully', normalizeServiceOutput(service));
  } catch (error) {
    next(error);
  }
};

export const createService = async (req, res, next) => {
  try {
    const cleanData = pickServiceData(req.body);
    const created = await servicesService.create(cleanData);

    await logAuditEvent({
      eventType: AuditEventType.SERVICE_MODIFIED,
      actor: req.adminUser?.email || 'admin',
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      status: 'SUCCESS',
      details: { action: 'create', id: created.id, title: created.title }
    });

    return ApiResponse.success(res, 'Service created successfully', normalizeServiceOutput(created), 201);
  } catch (error) {
    next(error);
  }
};

export const updateService = async (req, res, next) => {
  try {
    const { id } = req.params;
    const cleanData = pickServiceData(req.body);
    const updated = await servicesService.update(id, cleanData);
    if (!updated) {
      return ApiResponse.error(res, `Service '${id}' not found`, null, 404);
    }

    await logAuditEvent({
      eventType: AuditEventType.SERVICE_MODIFIED,
      actor: req.adminUser?.email || 'admin',
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      status: 'SUCCESS',
      details: { action: 'update', id, title: updated.title }
    });

    return ApiResponse.success(res, 'Service updated successfully', normalizeServiceOutput(updated));
  } catch (error) {
    next(error);
  }
};

export const deleteService = async (req, res, next) => {
  try {
    const { id } = req.params;
    const deleted = await servicesService.delete(id);
    if (!deleted) {
      return ApiResponse.error(res, `Service '${id}' not found`, null, 404);
    }

    await logAuditEvent({
      eventType: AuditEventType.SERVICE_MODIFIED,
      actor: req.adminUser?.email || 'admin',
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      status: 'SUCCESS',
      details: { action: 'delete', id }
    });

    return ApiResponse.success(res, 'Service deleted successfully', { id });
  } catch (error) {
    next(error);
  }
};
