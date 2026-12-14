import { body, param, validationResult } from 'express-validator';
import { ApiResponse } from '../utils/apiResponse.js';

export const validateProjectIdParam = [
  param('id')
    .trim()
    .notEmpty().withMessage('Project ID is required')
    .matches(/^[a-zA-Z0-9_-]{1,128}$/).withMessage('Invalid project ID format'),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return ApiResponse.error(res, 'Invalid parameter', errors.array().map(e => e.msg).join(', '), 400);
    }
    next();
  }
];

export const validateProjectSlugParam = [
  param('slug')
    .trim()
    .notEmpty().withMessage('Project slug is required')
    .matches(/^[a-zA-Z0-9_-]{1,128}$/).withMessage('Invalid project slug format'),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return ApiResponse.error(res, 'Invalid parameter', errors.array().map(e => e.msg).join(', '), 400);
    }
    next();
  }
];

export const validateProjectInput = [
  body('title')
    .trim()
    .notEmpty().withMessage('Project title is required')
    .isLength({ min: 2, max: 150 }).withMessage('Title must be between 2 and 150 characters'),
  body('slug')
    .trim()
    .notEmpty().withMessage('Slug is required')
    .matches(/^[a-z0-9_-]{2,100}$/).withMessage('Slug must be 2-100 characters and contain only lowercase letters, numbers, hyphens, and underscores'),
  body('category')
    .trim()
    .notEmpty().withMessage('Category is required')
    .isLength({ min: 2, max: 100 }).withMessage('Category must be between 2 and 100 characters'),
  body('priority')
    .optional({ values: 'falsy' })
    .isInt({ min: 0, max: 10000 }).withMessage('Priority must be an integer between 0 and 10,000'),
  body('shortDescription')
    .trim()
    .notEmpty().withMessage('Short description is required')
    .isLength({ min: 5, max: 1000 }).withMessage('Short description must be between 5 and 1,000 characters'),
  body('overview')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 10000 }).withMessage('Overview cannot exceed 10,000 characters'),
  body('keyFeatures')
    .optional()
    .isArray({ max: 30 }).withMessage('Key features must be an array of at most 30 items'),
  body('keyFeatures.*')
    .optional()
    .isString().trim().isLength({ max: 300 }).withMessage('Each key feature cannot exceed 300 characters')
    .custom((val) => {
      if (/^(feature\s*\d+|placeholder.*|tbd|todo)$/i.test(String(val).trim())) {
        throw new Error(`Placeholder feature "${val}" is not allowed`);
      }
      return true;
    }),
  body('author')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 100 }).withMessage('Author cannot exceed 100 characters'),
  body('authorSlug')
    .optional({ values: 'falsy' })
    .trim()
    .matches(/^[a-z0-9_-]{1,100}$/).withMessage('Invalid author slug format'),
  body('year')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 20 }).withMessage('Year cannot exceed 20 characters'),
  body('accentColor')
    .optional({ values: 'falsy' })
    .trim()
    .matches(/^#[0-9a-fA-F]{3,8}$/).withMessage('Accent color must be a valid hex color (e.g. #5FC8C8)'),
  body('coverImage')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 1000 }).withMessage('Cover image URL cannot exceed 1,000 characters'),
  body('technologies')
    .optional()
    .isArray({ max: 50 }).withMessage('Technologies must be an array of at most 50 items'),
  body('technologies.*')
    .optional()
    .isString().trim().isLength({ max: 50 }).withMessage('Technology tag cannot exceed 50 characters'),
  body('liveUrl')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 500 }).withMessage('Live URL cannot exceed 500 characters'),
  body('githubUrl')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 500 }).withMessage('GitHub URL cannot exceed 500 characters'),
  body('featured')
    .optional()
    .isBoolean().withMessage('Featured must be a boolean'),
  body('customerName')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 150 }).withMessage('Customer name cannot exceed 150 characters'),
  body('customerRating')
    .optional({ values: 'falsy' })
    .isFloat({ min: 1, max: 5 }).withMessage('Customer rating must be between 1 and 5'),
  body('customerFeedback')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 3000 }).withMessage('Customer feedback cannot exceed 3,000 characters'),
  body('customerDesignation')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 150 }).withMessage('Customer designation cannot exceed 150 characters'),
  body('customerCompany')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 150 }).withMessage('Customer company cannot exceed 150 characters'),
  body('problem')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 5000 }).withMessage('Problem description cannot exceed 5,000 characters'),
  body('solution')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 5000 }).withMessage('Solution description cannot exceed 5,000 characters'),
  body('approach')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 5000 }).withMessage('Approach description cannot exceed 5,000 characters'),
  body('challenges')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 5000 }).withMessage('Challenges description cannot exceed 5,000 characters'),
  body('results')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 5000 }).withMessage('Results description cannot exceed 5,000 characters'),
  body('client')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 150 }).withMessage('Client name cannot exceed 150 characters'),
  body('link')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 500 }).withMessage('Link URL cannot exceed 500 characters'),
  body('github')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 500 }).withMessage('GitHub URL cannot exceed 500 characters'),
  body('thumbnail')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 1000 }).withMessage('Thumbnail URL cannot exceed 1,000 characters'),
  body('images')
    .optional()
    .isArray({ max: 20 }).withMessage('Images must be an array with at most 20 URLs'),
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
