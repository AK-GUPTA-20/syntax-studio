import { body, param, validationResult } from 'express-validator';
import { ApiResponse } from '../utils/apiResponse.js';

export const validateTeamIdParam = [
  param('id')
    .trim()
    .notEmpty().withMessage('Team member ID is required')
    .matches(/^[a-zA-Z0-9_-]{1,128}$/).withMessage('Invalid team member ID format'),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return ApiResponse.error(res, 'Invalid parameter', errors.array().map(e => e.msg).join(', '), 400);
    }
    next();
  }
];

export const validateTeamInput = [
  body('name')
    .trim()
    .notEmpty().withMessage('Member name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters'),
  body('slug')
    .trim()
    .notEmpty().withMessage('Slug is required')
    .matches(/^[a-z0-9_-]{2,100}$/).withMessage('Slug must be 2-100 characters and contain only lowercase letters, numbers, hyphens, and underscores'),
  body('role')
    .trim()
    .notEmpty().withMessage('Role is required')
    .isLength({ min: 2, max: 100 }).withMessage('Role must be between 2 and 100 characters'),
  body('bio')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 3000 }).withMessage('Bio cannot exceed 3,000 characters'),
  body('shortBio')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 1000 }).withMessage('Short bio cannot exceed 1,000 characters'),
  body('specialty')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 200 }).withMessage('Specialty cannot exceed 200 characters'),
  body('quote')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 1000 }).withMessage('Quote cannot exceed 1,000 characters'),
  body('avatar')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 1000 }).withMessage('Avatar URL cannot exceed 1,000 characters'),
  body('profileImage')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 1000 }).withMessage('Profile image URL cannot exceed 1,000 characters'),
  body('skills')
    .optional()
    .isArray({ max: 50 }).withMessage('Skills must be an array of at most 50 items'),
  body('rolesTypewriter')
    .optional()
    .isArray({ max: 20 }).withMessage('Roles typewriter must be an array of at most 20 items'),
  body('stats')
    .optional()
    .isArray({ max: 15 }).withMessage('Stats must be an array of at most 15 items'),
  body('journey')
    .optional()
    .isArray({ max: 30 }).withMessage('Journey must be an array of at most 30 items'),
  body('education')
    .optional()
    .isObject().withMessage('Education must be an object'),
  body('contact')
    .optional()
    .isObject().withMessage('Contact must be an object'),
  body('order')
    .optional({ values: 'falsy' })
    .isInt({ min: 0, max: 10000 }).withMessage('Order must be an integer between 0 and 10,000'),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return ApiResponse.error(res, 'Validation failed', errors.array().map(e => e.msg).join(', '), 400);
    }
    next();
  }
];
