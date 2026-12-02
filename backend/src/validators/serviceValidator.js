import { body, param, validationResult } from 'express-validator';
import { ApiResponse } from '../utils/apiResponse.js';

export const validateServiceIdParam = [
  param('id')
    .trim()
    .notEmpty().withMessage('Service ID is required')
    .matches(/^[a-zA-Z0-9_-]{1,128}$/).withMessage('Invalid service ID format'),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return ApiResponse.error(res, 'Invalid parameter', errors.array().map(e => e.msg).join(', '), 400);
    }
    next();
  }
];

export const validateServiceInput = [
  body('title')
    .trim()
    .notEmpty().withMessage('Service title is required')
    .isLength({ min: 2, max: 150 }).withMessage('Title must be between 2 and 150 characters'),
  body('code')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 20 }).withMessage('Service code cannot exceed 20 characters'),
  body('shortDescription')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ min: 2, max: 3000 }).withMessage('Short description must be between 2 and 3,000 characters'),
  body('description')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ min: 2, max: 3000 }).withMessage('Description must be between 2 and 3,000 characters'),
  body().custom((reqBody) => {
    const desc = (reqBody.shortDescription || reqBody.description || '').trim();
    if (!desc || desc.length < 2) {
      throw new Error('Service description is required (at least 2 characters)');
    }
    return true;
  }),
  body('overview')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 5000 }).withMessage('Overview cannot exceed 5,000 characters'),
  body('typicalTimeline')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 100 }).withMessage('Typical timeline cannot exceed 100 characters'),
  body('price')
    .optional({ values: 'null' })
    .isFloat({ min: 0, max: 100000000 }).withMessage('Price must be a non-negative number'),
  body('priceLabel')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 150 }).withMessage('Price label cannot exceed 150 characters'),
  body('icon')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 200 }).withMessage('Icon identifier cannot exceed 200 characters'),
  body('deliverables')
    .optional()
    .isArray({ max: 50 }).withMessage('Deliverables must be an array of at most 50 items'),
  body('problemsSolved')
    .optional()
    .isArray({ max: 30 }).withMessage('Problems solved must be an array of at most 30 items'),
  body('problemsSolved.*')
    .optional()
    .isString().trim().isLength({ max: 300 }).withMessage('Each item cannot exceed 300 characters'),
  body('technologies')
    .optional()
    .isArray({ max: 50 }).withMessage('Technologies must be an array of at most 50 items'),
  body('technologies.*')
    .optional()
    .isString().trim().isLength({ max: 50 }).withMessage('Technology tag cannot exceed 50 characters'),
  body('features')
    .optional()
    .isArray({ max: 50 }).withMessage('Features must be an array of at most 50 items'),
  body('features.*')
    .optional()
    .isString().trim().isLength({ max: 200 }).withMessage('Feature text cannot exceed 200 characters'),
  body('order')
    .optional({ values: 'falsy' })
    .isInt({ min: 0, max: 10000 }).withMessage('Order must be an integer between 0 and 10,000'),
  body('enabled')
    .optional()
    .isBoolean().withMessage('Enabled must be a boolean'),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return ApiResponse.error(res, 'Validation failed', errors.array().map(e => e.msg).join(', '), 400);
    }
    next();
  }
];
