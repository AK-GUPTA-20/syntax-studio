import { body, validationResult } from 'express-validator';
import { ApiResponse } from '../utils/apiResponse.js';

export const validateSettingsInput = [
  body('studioName')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Studio name must be between 2 and 100 characters'),
  body('companyName')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Company name must be between 2 and 100 characters'),
  body('contactEmail')
    .optional({ values: 'falsy' })
    .trim()
    .isEmail().withMessage('Contact email must be a valid email format')
    .isLength({ max: 100 }).withMessage('Email cannot exceed 100 characters'),
  body('workingHours')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 150 }).withMessage('Working hours cannot exceed 150 characters'),
  body('promoCode')
    .optional({ values: 'falsy' })
    .trim()
    .matches(/^[a-zA-Z0-9_-]{0,50}$/).withMessage('Promo code can only contain alphanumeric characters, hyphens, and underscores (max 50 chars)'),
  body('discountPercentage')
    .optional({ values: 'null' })
    .isInt({ min: 0, max: 100 }).withMessage('Discount percentage must be an integer between 0 and 100'),
  body('discountLabel')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 150 }).withMessage('Discount label cannot exceed 150 characters'),
  body('promoDescription')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 1000 }).withMessage('Promo description cannot exceed 1,000 characters'),
  body('promoActive')
    .optional()
    .isBoolean().withMessage('Promo active must be a boolean'),
  body('engagementTiers')
    .optional()
    .isArray({ max: 20 }).withMessage('Engagement tiers must be an array of at most 20 items'),
  body('heroAnnouncement')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ min: 4, max: 200 }).withMessage('Hero announcement must be between 4 and 200 characters')
    .custom((val) => {
      if (/\b(test suite|lorem ipsum|placeholder)\b/i.test(val)) {
        throw new Error('Hero announcement cannot contain placeholder or test-suite text');
      }
      return true;
    }),
  body('stats')
    .optional()
    .isArray({ max: 10 }).withMessage('Stats must be an array of at most 10 items')
    .custom((arr) => {
      for (const item of arr) {
        if (!item || typeof item !== 'object' || !String(item.value ?? '').trim() || !String(item.label ?? '').trim()) {
          throw new Error('Each studio statistic must include both a non-empty value and label');
        }
      }
      return true;
    }),
  body('budgetRanges')
    .optional()
    .isArray({ max: 30 }).withMessage('Budget ranges must be an array of at most 30 items'),
  body('timelineRanges')
    .optional()
    .isArray({ max: 30 }).withMessage('Timeline ranges must be an array of at most 30 items')
    .custom((arr) => {
      if (arr.some((item) => typeof item !== 'string' || !item.trim())) {
        throw new Error('Timeline ranges cannot contain empty entries');
      }
      return true;
    }),
  body('projectTypes')
    .optional()
    .isArray({ max: 30 }).withMessage('Project types must be an array of at most 30 items'),
  body('estimatorConfig')
    .optional()
    .isObject().withMessage('Estimator configuration must be an object'),
  body('estimatorConfig.projectTypes')
    .optional()
    .isArray({ max: 25 }).withMessage('Estimator project types must be an array of at most 25 items'),
  body('estimatorConfig.featureAddons')
    .optional()
    .isArray({ max: 50 }).withMessage('Estimator feature add-ons must be an array of at most 50 items'),
  body('estimatorConfig.timelineSpeeds')
    .optional()
    .isArray({ max: 15 }).withMessage('Estimator timeline speeds must be an array of at most 15 items'),
  body('paymentDetails')
    .optional()
    .isObject().withMessage('Payment details must be an object'),
  body('paymentDetails.billingEmail')
    .optional({ values: 'falsy' })
    .trim()
    .isEmail().withMessage('Billing email must be a valid email address'),
  body('paymentDetails.gstPercentage')
    .optional({ values: 'null' })
    .isFloat({ min: 0, max: 100 }).withMessage('GST percentage must be between 0 and 100'),
  body('paymentDetails.advancePercentage')
    .optional({ values: 'null' })
    .isFloat({ min: 0, max: 100 }).withMessage('Advance percentage must be between 0 and 100'),
  body('paymentDetails.milestoneBreakdown')
    .optional()
    .isArray({ max: 15 }).withMessage('Milestone breakdown must be an array of at most 15 items'),
  body('unlockableCaseStudy')
    .optional()
    .isObject().withMessage('Unlockable case study must be an object'),
  body('contactStats')
    .optional()
    .isArray({ max: 10 }).withMessage('Contact stats must be an array of at most 10 items'),
  body('contactProcessSteps')
    .optional()
    .isArray({ max: 10 }).withMessage('Contact process steps must be an array of at most 10 items'),
  body('projectsGuarantees')
    .optional()
    .isArray({ max: 10 }).withMessage('Projects guarantees must be an array of at most 10 items'),
  body('projectScorecard')
    .optional()
    .isArray({ max: 10 }).withMessage('Project scorecard must be an array of at most 10 items'),
  body('termsAndConditions')
    .optional({ values: 'falsy' })
    .isString().withMessage('Terms and conditions must be text')
    .isLength({ max: 50000 }).withMessage('Terms and conditions cannot exceed 50,000 characters'),
  body('termsVersion')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 20 }).withMessage('Terms version cannot exceed 20 characters'),
  body('termsLastUpdated')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 50 }).withMessage('Terms last updated cannot exceed 50 characters'),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return ApiResponse.error(res, 'Validation failed', errors.array().map(e => e.msg).join(', '), 400);
    }
    next();
  }
];
