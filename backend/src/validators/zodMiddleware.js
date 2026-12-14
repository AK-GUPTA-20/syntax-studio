import { z } from 'zod';
import { ApiResponse } from '../utils/apiResponse.js';

const OBJECT_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;
const SLUG_REGEX = /^[a-z0-9_-]{2,100}$/;

/**
 * Generic Express middleware wrapper around Zod schemas for body, query, and params.
 * Assigns parsed/coerced data back onto req cleanly while rejecting extra dangerous fields safely.
 */
export function validateZod({ body, query, params } = {}) {
  return (req, res, next) => {
    const errors = [];

    if (params) {
      const parsedParams = params.safeParse(req.params);
      if (!parsedParams.success) {
        errors.push(...parsedParams.error.issues.map((i) => i.message));
      } else {
        req.params = parsedParams.data;
      }
    }

    if (query) {
      const parsedQuery = query.safeParse(req.query);
      if (!parsedQuery.success) {
        errors.push(...parsedQuery.error.issues.map((i) => i.message));
      } else {
        req.query = parsedQuery.data;
      }
    }

    if (body) {
      const parsedBody = body.safeParse(req.body);
      if (!parsedBody.success) {
        errors.push(...parsedBody.error.issues.map((i) => i.message));
      } else {
        req.body = parsedBody.data;
      }
    }

    if (errors.length > 0) {
      return ApiResponse.error(res, 'Validation failed', errors.join(', '), 400);
    }

    return next();
  };
}

export const zodIdParamSchema = z.object({
  id: z.string().trim().regex(OBJECT_ID_REGEX, 'Invalid resource ID format'),
});

export const zodSlugParamSchema = z.object({
  slug: z.string().trim().regex(SLUG_REGEX, 'Invalid slug format'),
});

export const zodVerificationSendSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address').max(100),
});

export const zodVerificationOtpSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address').max(100),
  otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be a 6-digit numeric code'),
});

export const zodVerificationLinkQuerySchema = z.object({
  email: z.string().trim().email('Invalid verification email').max(100).optional(),
  token: z.string().trim().min(6).max(200).optional(),
});

export const zodVerificationStatusQuerySchema = z.object({
  email: z.string().trim().email('Please provide a valid email address').max(100),
  proof: z.string().trim().max(500).optional(),
});

export const zodInvoiceSendSchema = z.object({
  quotedAmount: z.preprocess(
    (val) => (val === undefined || val === null || val === '' ? undefined : Number(val)),
    z.number().positive('Quoted amount must be positive').max(100_000_000).optional()
  ),
  invoiceNotes: z.string().trim().max(2000, 'Invoice notes cannot exceed 2,000 characters').optional(),
});

export const zodAuditLogQuerySchema = z.object({
  limit: z.preprocess(
    (val) => (val === undefined || val === '' ? undefined : Number(val)),
    z.number().int().min(1).max(200).optional()
  ),
  cursor: z.string().trim().max(120).optional(),
});

export const zodMfaTokenOnlySchema = z.object({
  setupToken: z.string().trim().min(20, 'Valid MFA setup token is required').max(1500),
});

export const zodMfaEnrollConfirmSchema = z.object({
  setupToken: z.string().trim().min(20, 'Valid MFA setup token is required').max(1500).optional(),
  code: z.string().trim().regex(/^\d{6}$/, 'Authenticator verification code must be 6 digits'),
});

export const zodMfaVerifySchema = z.object({
  challengeToken: z.string().trim().min(20, 'Valid MFA challenge token is required').max(1500),
  code: z.string().trim().regex(/^\d{6}$/, 'Authenticator code must be 6 digits').optional(),
  recoveryCode: z.string().trim().min(8, 'Recovery code is too short').max(32).optional(),
}).refine((data) => Boolean(data.code || data.recoveryCode), {
  message: 'Provide either a 6-digit authenticator code or a recovery code',
});

export const zodStepUpSchema = z.object({
  code: z.string().trim().regex(/^\d{6}$/, 'Authenticator code must be 6 digits').optional(),
  recoveryCode: z.string().trim().min(8).max(32).optional(),
}).refine((data) => Boolean(data.code || data.recoveryCode), {
  message: 'Provide a 6-digit authenticator code or recovery code for step-up verification',
});
