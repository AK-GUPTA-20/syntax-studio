import { ApiResponse } from '../utils/apiResponse.js';

/**
 * HTTP Parameter Pollution (HPP) protection middleware.
 * Rejects duplicate query parameters parsed as arrays (e.g., ?limit=10&limit=999)
 * that could bypass Zod scalar checks or cause type confusion in controllers.
 */
export function hppProtection(allowedArrayParams = []) {
  const whitelist = new Set(allowedArrayParams);
  return (req, res, next) => {
    if (!req.query || typeof req.query !== 'object') {
      return next();
    }

    for (const [key, value] of Object.entries(req.query)) {
      if (Array.isArray(value) && !whitelist.has(key)) {
        return ApiResponse.error(
          res,
          `Duplicate query parameter "${key}" is not allowed.`,
          'HTTP_PARAMETER_POLLUTION',
          400
        );
      }
    }

    return next();
  };
}
