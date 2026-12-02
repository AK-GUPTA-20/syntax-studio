import { body, param, validationResult } from 'express-validator';
import { ApiResponse } from '../utils/apiResponse.js';

export const validateTestimonialIdParam = [
  param('id')
    .trim()
    .notEmpty().withMessage('Testimonial ID is required')
    .matches(/^[a-zA-Z0-9_-]{1,128}$/).withMessage('Invalid testimonial ID format'),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return ApiResponse.error(res, 'Invalid parameter', errors.array().map(e => e.msg).join(', '), 400);
    }
    next();
  }
];

export const validateTestimonialInput = [
  body('clientName')
    .trim()
    .notEmpty().withMessage('Client name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Client name must be between 2 and 100 characters'),
  body('company')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 120 }).withMessage('Company cannot exceed 120 characters'),
  body('role')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 100 }).withMessage('Role cannot exceed 100 characters'),
  body('content')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ min: 5, max: 2000 }).withMessage('Review content must be between 5 and 2,000 characters'),
  body('quote')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ min: 5, max: 2000 }).withMessage('Quote must be between 5 and 2,000 characters'),
  body().custom((reqBody) => {
    const text = (reqBody.content || reqBody.quote || '').trim();
    if (!text || text.length < 5) {
      throw new Error('Review content is required (at least 5 characters)');
    }
    return true;
  }),
  body('rating')
    .optional({ values: 'null' })
    .isInt({ min: 1, max: 5 }).withMessage('Rating must be an integer between 1 and 5'),
  body('projectRef')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 150 }).withMessage('Project reference cannot exceed 150 characters'),
  body('verified')
    .optional()
    .isBoolean().withMessage('Verified must be a boolean'),
  body('isSample')
    .optional()
    .isBoolean().withMessage('isSample must be a boolean'),
  body('avatar')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 1000 }).withMessage('Avatar URL cannot exceed 1,000 characters'),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return ApiResponse.error(res, 'Validation failed', errors.array().map(e => e.msg).join(', '), 400);
    }
    next();
  }
];
