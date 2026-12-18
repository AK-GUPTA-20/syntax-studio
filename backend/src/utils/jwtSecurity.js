import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import {
  isRedisConfigured,
  isRedisMandatory,
  isRedisReady,
  redisExists,
  redisSetEx,
} from '../config/redisClient.js';

const JWT_ISSUER = 'syntax-studio-backend';
const JWT_AUDIENCE = 'syntax-studio-admin';
const JWT_MFA_CHALLENGE_AUDIENCE = 'syntax-studio-mfa-challenge';
const JWT_MFA_SETUP_AUDIENCE = 'syntax-studio-mfa-setup';
const DEFAULT_EXPIRATION = '2h';

// Local process revocation cache (backed by shared Redis when configured/mandatory)
const MAX_REVOKED_TOKENS = 5000;
const revokedJtis = new Map();

function pruneExpiredRevocations(now = Date.now()) {
  for (const [jti, expMs] of revokedJtis.entries()) {
    if (expMs <= now) {
      revokedJtis.delete(jti);
    }
  }
  while (revokedJtis.size >= MAX_REVOKED_TOKENS) {
    const oldest = revokedJtis.keys().next().value;
    if (oldest === undefined) break;
    revokedJtis.delete(oldest);
  }
}

export function revokeTokenJti(jti, expSeconds) {
  if (!jti || typeof jti !== 'string') return;
  const now = Date.now();
  pruneExpiredRevocations(now);
  const expMs = Number.isFinite(expSeconds) ? expSeconds * 1000 : now + 2 * 60 * 60 * 1000;
  if (expMs > now) {
    revokedJtis.set(jti, expMs);
    if (isRedisReady()) {
      const ttlSec = Math.max(1, Math.ceil((expMs - now) / 1000));
      redisSetEx(`rev:jti:${jti}`, ttlSec, '1').catch(() => {});
    }
  }
}

export async function revokeTokenJtiAsync(jti, expSeconds) {
  if (!jti || typeof jti !== 'string') return;
  const now = Date.now();
  pruneExpiredRevocations(now);
  const expMs = Number.isFinite(expSeconds) ? expSeconds * 1000 : now + 2 * 60 * 60 * 1000;
  if (expMs <= now) return;
  revokedJtis.set(jti, expMs);

  if (isRedisConfigured() || isRedisMandatory()) {
    const ttlSec = Math.max(1, Math.ceil((expMs - now) / 1000));
    await redisSetEx(`rev:jti:${jti}`, ttlSec, '1');
  }
}

export function isTokenRevoked(jti) {
  if (!jti || typeof jti !== 'string') return false;
  const expMs = revokedJtis.get(jti);
  if (!expMs) return false;
  if (expMs <= Date.now()) {
    revokedJtis.delete(jti);
    return false;
  }
  return true;
}

/**
 * Checks revocation against both local fast-path cache and shared Redis store.
 * Fails closed when Redis is configured or mandatory and unreachable.
 */
export async function isTokenRevokedAsync(jti) {
  if (!jti || typeof jti !== 'string') return false;
  if (isTokenRevoked(jti)) return true;

  if (isRedisConfigured() || isRedisMandatory()) {
    const existsInRedis = await redisExists(`rev:jti:${jti}`);
    if (existsInRedis) {
      revokedJtis.set(jti, Date.now() + 2 * 60 * 60 * 1000);
      return true;
    }
  }
  return false;
}

export function clearRevokedTokensForTest() {
  revokedJtis.clear();
}

function getSigningSecret() {
  const secret = config.jwtSecret || config.adminSecretKey;
  if (!secret) {
    throw new Error('JWT Secret is not configured.');
  }
  return secret;
}

/**
 * Signs a secure JSON Web Token for an MFA-verified authenticated admin session.
 * Includes unique `jti` for logout revocation and `stepUpAt` for step-up checks.
 * @param {object} payload - Admin identity data
 * @param {string} [expiresIn='2h'] - Expiration timeframe
 * @returns {string} - Signed JWT
 */
export function generateAdminJwt(payload, expiresIn = DEFAULT_EXPIRATION) {
  const secret = getSigningSecret();
  const nowMs = Date.now();

  return jwt.sign(
    {
      uid: payload.uid || 'admin',
      role: 'admin',
      email: payload.email || 'admin@syntaxstudio.dev',
      name: payload.name || 'Agency Administrator',
      jti: payload.jti || crypto.randomBytes(16).toString('hex'),
      issuedAtMs: payload.issuedAtMs || nowMs,
      mfaVerified: payload.mfaVerified !== undefined ? Boolean(payload.mfaVerified) : true,
      stepUpAt: payload.stepUpAt || nowMs,
    },
    secret,
    {
      algorithm: 'HS256',
      expiresIn,
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    }
  );
}

/**
 * Synchronous verification of admin session JWT against signature, claims, and local revocation cache.
 */
export function verifyAdminJwt(token) {
  if (!token || typeof token !== 'string') {
    throw new Error('Token is missing or invalid format');
  }

  const secret = getSigningSecret();
  const decoded = jwt.verify(token, secret, {
    algorithms: ['HS256'],
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  });

  if (decoded.jti && isTokenRevoked(decoded.jti)) {
    throw new Error('Session token has been revoked');
  }

  return decoded;
}

/**
 * Async verification enforcing shared Redis `jti` revocation check (fail-closed when Redis mandatory).
 */
export async function verifyAdminJwtAsync(token) {
  const decoded = verifyAdminJwt(token);
  if (decoded.jti && (await isTokenRevokedAsync(decoded.jti))) {
    throw new Error('Session token has been revoked');
  }
  return decoded;
}

/**
 * Issues a short-lived, purpose-restricted pre-session token for MFA verification
 * or initial MFA enrollment. Distinct `audience` ensures it can NEVER pass `verifyAdminJwt`.
 */
export function generateMfaChallengeJwt(payload, purpose = 'mfa_login', expiresIn = '5m') {
  const secret = getSigningSecret();
  const audience = purpose === 'mfa_setup' ? JWT_MFA_SETUP_AUDIENCE : JWT_MFA_CHALLENGE_AUDIENCE;

  return jwt.sign(
    {
      uid: payload.uid || 'admin_primary',
      email: payload.email || 'admin@syntaxstudio.dev',
      name: payload.name || 'Agency Administrator',
      purpose,
      jti: crypto.randomBytes(16).toString('hex'),
    },
    secret,
    {
      algorithm: 'HS256',
      expiresIn,
      issuer: JWT_ISSUER,
      audience,
    }
  );
}

/**
 * Verifies a short-lived MFA challenge or enrollment token and enforces local revocation.
 */
export function verifyMfaChallengeJwt(token, expectedPurpose = 'mfa_login') {
  if (!token || typeof token !== 'string') {
    throw new Error('MFA token is missing or invalid format');
  }

  const secret = getSigningSecret();
  const audience = expectedPurpose === 'mfa_setup' ? JWT_MFA_SETUP_AUDIENCE : JWT_MFA_CHALLENGE_AUDIENCE;

  const decoded = jwt.verify(token, secret, {
    algorithms: ['HS256'],
    issuer: JWT_ISSUER,
    audience,
  });

  if (decoded.purpose !== expectedPurpose) {
    throw new Error('MFA token purpose mismatch');
  }

  if (decoded.jti && isTokenRevoked(decoded.jti)) {
    throw new Error('MFA challenge token has already been used or invalidated');
  }

  return decoded;
}

/**
 * Async challenge verification enforcing shared Redis single-use challenge check.
 */
export async function verifyMfaChallengeJwtAsync(token, expectedPurpose = 'mfa_login') {
  const decoded = verifyMfaChallengeJwt(token, expectedPurpose);
  if (decoded.jti && (await isTokenRevokedAsync(decoded.jti))) {
    throw new Error('MFA challenge token has already been used or invalidated');
  }
  return decoded;
}
