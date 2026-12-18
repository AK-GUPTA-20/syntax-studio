import crypto from 'crypto';
import * as OTPAuth from 'otpauth';
import QRCode from 'qrcode';
import { FirestoreService } from './firestoreService.js';
import { config } from '../config/env.js';
import { revokeTokenJti, revokeTokenJtiAsync } from '../utils/jwtSecurity.js';
import {
  isRedisConfigured,
  isRedisMandatory,
  redisIncrWithExpiry,
  redisGetInt,
  redisDel,
} from '../config/redisClient.js';

const mfaDb = new FirestoreService('adminMfaConfig');
const PRIMARY_MFA_DOC_ID = 'primary';
const TOTP_ISSUER = 'Syntax Studio';
const TOTP_ACCOUNT = 'admin@syntaxstudio.dev';
const TOTP_PERIOD_SECONDS = 30;
const TOTP_DIGITS = 6;
const MAX_CHALLENGE_ATTEMPTS = 5;
const MAX_ACCOUNT_MFA_ATTEMPTS = 12;
const ACCOUNT_MFA_LOCK_WINDOW_SEC = 15 * 60;
const MAX_PASSWORD_ATTEMPTS = 10;
const PASSWORD_LOCK_WINDOW_SEC = 15 * 60;
const RECOVERY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

// Track failed MFA verification attempts & password attempts (local dev/test fallback)
const challengeFailures = new Map();
const accountMfaFailures = new Map();
const passwordFailures = new Map();
const MAX_TRACKED_CHALLENGES = 1000;

// Process-level mutex serializes MFA read-modify-write operations in-memory / MockFirestore
let mfaMutexTail = Promise.resolve();
async function withMfaMutex(fn) {
  const run = mfaMutexTail.then(() => fn(), () => fn());
  mfaMutexTail = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

function deriveMfaKey() {
  const masterKey = config.adminSecretKey || config.jwtSecret;
  if (!masterKey) {
    throw new Error('MFA encryption key cannot be derived: ADMIN_SECRET_KEY missing');
  }
  return Buffer.from(
    crypto.hkdfSync(
      'sha256',
      Buffer.from(masterKey, 'utf8'),
      Buffer.from('syntax-studio-mfa-v1-salt', 'utf8'),
      Buffer.from('totp-secret-encryption-key', 'utf8'),
      32
    )
  );
}

function encryptSecret(plainBase32) {
  const key = deriveMfaKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(plainBase32, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `v1:${iv.toString('hex')}:${authTag.toString('hex')}:${ciphertext.toString('hex')}`;
}

function decryptSecret(encoded) {
  if (typeof encoded !== 'string' || !encoded.startsWith('v1:')) {
    throw new Error('Invalid encrypted MFA secret format');
  }
  const [, ivHex, tagHex, dataHex] = encoded.split(':');
  if (!ivHex || !tagHex || !dataHex) {
    throw new Error('Malformed encrypted MFA secret');
  }
  const key = deriveMfaKey();
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  const plain = Buffer.concat([decipher.update(Buffer.from(dataHex, 'hex')), decipher.final()]);
  return plain.toString('utf8');
}

function hashRecoveryCode(code) {
  const normalized = normalizeRecoveryCode(code);
  const key = deriveMfaKey();
  return crypto.createHmac('sha256', key).update(normalized).digest('hex');
}

function normalizeRecoveryCode(rawCode) {
  if (typeof rawCode !== 'string') return '';
  return rawCode.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function generateRecoveryCodes(count = 8) {
  const codes = [];
  for (let i = 0; i < count; i += 1) {
    const bytes = crypto.randomBytes(10);
    let chars = '';
    for (let j = 0; j < 10; j += 1) {
      chars += RECOVERY_ALPHABET[bytes[j] % RECOVERY_ALPHABET.length];
    }
    codes.push(`${chars.slice(0, 5)}-${chars.slice(5, 10)}`);
  }
  return codes;
}

function createTotpInstance(secretBase32, account = TOTP_ACCOUNT) {
  return new OTPAuth.TOTP({
    issuer: TOTP_ISSUER,
    label: account,
    algorithm: 'SHA1',
    digits: TOTP_DIGITS,
    period: TOTP_PERIOD_SECONDS,
    secret: OTPAuth.Secret.fromBase32(secretBase32),
  });
}

function validateTotpToken(secretBase32, rawCode, lastAcceptedStep = null) {
  const cleanCode = typeof rawCode === 'string' ? rawCode.replace(/\s+/g, '') : '';
  if (!/^\d{6}$/.test(cleanCode)) {
    return { valid: false, reason: 'MFA verification code must be 6 digits.' };
  }

  const totp = createTotpInstance(secretBase32);
  const delta = totp.validate({ token: cleanCode, window: 1 });
  if (delta === null) {
    return { valid: false, reason: 'Invalid or expired authenticator code.' };
  }

  const currentStep = Math.floor(Date.now() / 1000 / TOTP_PERIOD_SECONDS);
  const matchedStep = currentStep + delta;

  if (Number.isFinite(lastAcceptedStep) && matchedStep <= lastAcceptedStep) {
    return {
      valid: false,
      replayed: true,
      reason: 'This authenticator code was already used. Wait for the next 30-second code.',
    };
  }

  return { valid: true, matchedStep };
}

function pruneChallengeFailures(now = Date.now()) {
  for (const [key, entry] of challengeFailures.entries()) {
    if (entry.expiresAt <= now) {
      challengeFailures.delete(key);
    }
  }
  while (challengeFailures.size >= MAX_TRACKED_CHALLENGES) {
    const oldest = challengeFailures.keys().next().value;
    if (oldest === undefined) break;
    challengeFailures.delete(oldest);
  }
}

export async function checkMfaAccountLockout(accountId = 'admin_primary') {
  if (isRedisConfigured() || isRedisMandatory()) {
    const count = await redisGetInt(`mfa:acct:${accountId}`);
    if (count >= MAX_ACCOUNT_MFA_ATTEMPTS) {
      return { locked: true, attempts: count };
    }
    return { locked: false, attempts: count };
  }

  const now = Date.now();
  const entry = accountMfaFailures.get(accountId);
  if (!entry || entry.expiresAt <= now) {
    if (entry) accountMfaFailures.delete(accountId);
    return { locked: false, attempts: 0 };
  }
  return { locked: entry.attempts >= MAX_ACCOUNT_MFA_ATTEMPTS, attempts: entry.attempts };
}

export async function recordChallengeFailure(jti, expSeconds, accountId = 'admin_primary') {
  const now = Date.now();
  const ttlSec = Number.isFinite(expSeconds) ? Math.max(10, Math.ceil(expSeconds - now / 1000)) : 300;

  if (isRedisConfigured() || isRedisMandatory()) {
    const attempts = jti ? await redisIncrWithExpiry(`mfa:chal:${jti}`, ttlSec) : 1;
    const accountAttempts = await redisIncrWithExpiry(`mfa:acct:${accountId}`, ACCOUNT_MFA_LOCK_WINDOW_SEC);
    const exhausted = attempts >= MAX_CHALLENGE_ATTEMPTS;
    if (exhausted && jti) {
      await revokeTokenJtiAsync(jti, expSeconds);
    }
    return {
      attempts,
      accountAttempts,
      exhausted,
      accountLocked: accountAttempts >= MAX_ACCOUNT_MFA_ATTEMPTS,
      remaining: Math.max(0, MAX_CHALLENGE_ATTEMPTS - attempts),
    };
  }

  pruneChallengeFailures(now);
  const acctEntry = accountMfaFailures.get(accountId);
  const acctAttempts = acctEntry && acctEntry.expiresAt > now ? acctEntry.attempts + 1 : 1;
  accountMfaFailures.set(accountId, {
    attempts: acctAttempts,
    expiresAt: now + ACCOUNT_MFA_LOCK_WINDOW_SEC * 1000,
  });

  if (!jti) {
    return {
      attempts: 1,
      accountAttempts: acctAttempts,
      exhausted: false,
      accountLocked: acctAttempts >= MAX_ACCOUNT_MFA_ATTEMPTS,
    };
  }

  const existing = challengeFailures.get(jti);
  const attempts = (existing?.attempts || 0) + 1;
  const expiresAt = Number.isFinite(expSeconds) ? expSeconds * 1000 : now + 5 * 60 * 1000;
  challengeFailures.set(jti, { attempts, expiresAt });

  if (attempts >= MAX_CHALLENGE_ATTEMPTS) {
    revokeTokenJti(jti, expSeconds);
    challengeFailures.delete(jti);
    return {
      attempts,
      accountAttempts: acctAttempts,
      exhausted: true,
      accountLocked: acctAttempts >= MAX_ACCOUNT_MFA_ATTEMPTS,
      remaining: 0,
    };
  }

  return {
    attempts,
    accountAttempts: acctAttempts,
    exhausted: false,
    accountLocked: acctAttempts >= MAX_ACCOUNT_MFA_ATTEMPTS,
    remaining: MAX_CHALLENGE_ATTEMPTS - attempts,
  };
}

export async function clearChallengeState(jti, expSeconds, accountId = 'admin_primary') {
  if (jti) {
    challengeFailures.delete(jti);
    await revokeTokenJtiAsync(jti, expSeconds);
  }
  accountMfaFailures.delete(accountId);
  if (isRedisConfigured() || isRedisMandatory()) {
    await redisDel(`mfa:acct:${accountId}`);
  }
}

export async function checkPasswordLockout(accountId = 'admin_primary') {
  if (isRedisConfigured() || isRedisMandatory()) {
    const count = await redisGetInt(`auth:pwd:${accountId}`);
    return { locked: count >= MAX_PASSWORD_ATTEMPTS, attempts: count };
  }

  const now = Date.now();
  const entry = passwordFailures.get(accountId);
  if (!entry || entry.expiresAt <= now) {
    if (entry) passwordFailures.delete(accountId);
    return { locked: false, attempts: 0 };
  }
  return { locked: entry.attempts >= MAX_PASSWORD_ATTEMPTS, attempts: entry.attempts };
}

export async function recordPasswordFailure(accountId = 'admin_primary') {
  if (isRedisConfigured() || isRedisMandatory()) {
    const attempts = await redisIncrWithExpiry(`auth:pwd:${accountId}`, PASSWORD_LOCK_WINDOW_SEC);
    return { attempts, locked: attempts >= MAX_PASSWORD_ATTEMPTS };
  }

  const now = Date.now();
  const entry = passwordFailures.get(accountId);
  const attempts = entry && entry.expiresAt > now ? entry.attempts + 1 : 1;
  passwordFailures.set(accountId, {
    attempts,
    expiresAt: now + PASSWORD_LOCK_WINDOW_SEC * 1000,
  });
  return { attempts, locked: attempts >= MAX_PASSWORD_ATTEMPTS };
}

export async function clearPasswordFailures(accountId = 'admin_primary') {
  passwordFailures.delete(accountId);
  if (isRedisConfigured() || isRedisMandatory()) {
    await redisDel(`auth:pwd:${accountId}`);
  }
}

async function readPrimaryRecord() {
  try {
    return await mfaDb.getById(PRIMARY_MFA_DOC_ID);
  } catch {
    return null;
  }
}

async function savePrimaryRecord(data) {
  const existing = await readPrimaryRecord();
  if (existing) {
    return mfaDb.update(PRIMARY_MFA_DOC_ID, data);
  }
  return mfaDb.create({ ...data, id: PRIMARY_MFA_DOC_ID });
}

/**
 * Atomically reads and updates the primary MFA record. Uses Firestore transactions when available
 * and serializes access via an in-process mutex to eliminate TOCTOU replay/recovery-code races.
 */
async function updatePrimaryRecordAtomic(mutator) {
  return withMfaMutex(async () => {
    const db = mfaDb.db;
    if (db && typeof db.runTransaction === 'function') {
      return db.runTransaction(async (tx) => {
        const docRef = db.collection('adminMfaConfig').doc(PRIMARY_MFA_DOC_ID);
        const snap = await tx.get(docRef);
        const current = snap.exists ? { id: snap.id, ...snap.data() } : null;
        const nextUpdate = await mutator(current);
        if (nextUpdate && typeof nextUpdate === 'object') {
          if (snap.exists) {
            tx.update(docRef, nextUpdate);
          } else {
            tx.set(docRef, nextUpdate);
          }
        }
        return nextUpdate;
      });
    }

    const current = await readPrimaryRecord();
    const nextUpdate = await mutator(current);
    if (nextUpdate && typeof nextUpdate === 'object') {
      await savePrimaryRecord(nextUpdate);
    }
    return nextUpdate;
  });
}

/**
 * Returns sanitized MFA status metadata (NEVER includes secrets or hashes).
 */
export async function getMfaStatus() {
  const record = await readPrimaryRecord();
  const enrolled = Boolean(record?.enabled && record?.encryptedSecret);
  const recoveryHashes = Array.isArray(record?.recoveryCodeHashes) ? record.recoveryCodeHashes : [];

  return {
    enrolled,
    method: enrolled ? 'totp' : null,
    issuer: TOTP_ISSUER,
    account: TOTP_ACCOUNT,
    enrolledAt: record?.enrolledAt || null,
    remainingRecoveryCodes: enrolled ? recoveryHashes.length : 0,
    pendingSetup: Boolean(!enrolled && record?.pendingEncryptedSecret),
    webAuthnSupported: false,
    sessionInvalidatedBefore: Number(record?.sessionInvalidatedBefore || 0),
  };
}

/**
 * Begins TOTP enrollment by generating a secret + QR code and persisting only the encrypted pending secret.
 */
export async function startMfaEnrollment() {
  const record = await readPrimaryRecord();
  if (record?.enabled && record?.encryptedSecret) {
    const err = new Error('Admin MFA is already enrolled. Use MFA reset with step-up verification first.');
    err.status = 409;
    throw err;
  }

  const secret = new OTPAuth.Secret({ size: 20 });
  const totp = new OTPAuth.TOTP({
    issuer: TOTP_ISSUER,
    label: TOTP_ACCOUNT,
    algorithm: 'SHA1',
    digits: TOTP_DIGITS,
    period: TOTP_PERIOD_SECONDS,
    secret,
  });

  const otpauthUrl = totp.toString();
  const qrDataUrl = await QRCode.toDataURL(otpauthUrl, {
    width: 240,
    margin: 2,
    errorCorrectionLevel: 'M',
  });

  await savePrimaryRecord({
    enabled: false,
    pendingEncryptedSecret: encryptSecret(secret.base32),
    pendingCreatedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  return {
    qrDataUrl,
    manualEntryKey: secret.base32,
    issuer: TOTP_ISSUER,
    account: TOTP_ACCOUNT,
    periodSeconds: TOTP_PERIOD_SECONDS,
    digits: TOTP_DIGITS,
  };
}

/**
 * Confirms pending TOTP enrollment with a live authenticator code, activates MFA, and returns one-time recovery codes.
 */
export async function confirmMfaEnrollment(code) {
  let result = null;
  await updatePrimaryRecordAtomic(async (record) => {
    if (!record?.pendingEncryptedSecret) {
      const err = new Error('No pending MFA setup found. Start MFA enrollment first.');
      err.status = 400;
      throw err;
    }

    const secretBase32 = decryptSecret(record.pendingEncryptedSecret);
    const check = validateTotpToken(secretBase32, code, null);
    if (!check.valid) {
      const err = new Error(check.reason);
      err.status = 401;
      throw err;
    }

    const recoveryCodes = generateRecoveryCodes(8);
    const recoveryCodeHashes = recoveryCodes.map((c) => hashRecoveryCode(c));

    result = {
      enabled: true,
      recoveryCodes,
      remainingRecoveryCodes: recoveryCodes.length,
    };

    return {
      enabled: true,
      encryptedSecret: record.pendingEncryptedSecret,
      pendingEncryptedSecret: '',
      pendingCreatedAt: '',
      recoveryCodeHashes,
      lastAcceptedStep: check.matchedStep,
      enrolledAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  });

  return result;
}

/**
 * Verifies either a 6-digit TOTP code (with replay protection) OR a one-time recovery code.
 */
export async function verifyMfaAssertion({ code, recoveryCode }) {
  let outcome = null;
  await updatePrimaryRecordAtomic(async (record) => {
    if (!record?.enabled || !record?.encryptedSecret) {
      const err = new Error('Admin MFA is not enrolled.');
      err.status = 400;
      throw err;
    }

    if (recoveryCode && typeof recoveryCode === 'string' && recoveryCode.trim()) {
      const normalized = normalizeRecoveryCode(recoveryCode);
      if (normalized.length < 8) {
        outcome = { valid: false, reason: 'Invalid recovery code format.' };
        return null;
      }
      const candidateHash = hashRecoveryCode(normalized);
      const existingHashes = Array.isArray(record.recoveryCodeHashes) ? record.recoveryCodeHashes : [];
      const matchIndex = existingHashes.findIndex((storedHash) => {
        if (typeof storedHash !== 'string' || storedHash.length !== candidateHash.length) return false;
        return crypto.timingSafeEqual(Buffer.from(storedHash), Buffer.from(candidateHash));
      });

      if (matchIndex === -1) {
        outcome = { valid: false, reason: 'Invalid or already-used recovery code.' };
        return null;
      }

      const updatedHashes = existingHashes.filter((_, idx) => idx !== matchIndex);
      outcome = {
        valid: true,
        method: 'recovery_code',
        remainingRecoveryCodes: updatedHashes.length,
      };
      return {
        recoveryCodeHashes: updatedHashes,
        lastRecoveryUsedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    }

    const secretBase32 = decryptSecret(record.encryptedSecret);
    const totpResult = validateTotpToken(secretBase32, code, record.lastAcceptedStep);
    if (!totpResult.valid) {
      outcome = totpResult;
      return null;
    }

    const existingHashes = Array.isArray(record.recoveryCodeHashes) ? record.recoveryCodeHashes : [];
    outcome = {
      valid: true,
      method: 'totp',
      remainingRecoveryCodes: existingHashes.length,
    };
    return {
      lastAcceptedStep: totpResult.matchedStep,
      lastVerifiedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  });

  return outcome;
}

/**
 * Rotates all one-time recovery codes (requires step-up authentication at controller/middleware layer).
 */
export async function regenerateRecoveryCodes() {
  let result = null;
  await updatePrimaryRecordAtomic(async (record) => {
    if (!record?.enabled || !record?.encryptedSecret) {
      const err = new Error('Admin MFA must be enrolled before regenerating recovery codes.');
      err.status = 400;
      throw err;
    }

    const recoveryCodes = generateRecoveryCodes(8);
    const recoveryCodeHashes = recoveryCodes.map((c) => hashRecoveryCode(c));

    result = {
      recoveryCodes,
      remainingRecoveryCodes: recoveryCodes.length,
    };

    return {
      recoveryCodeHashes,
      updatedAt: new Date().toISOString(),
    };
  });

  return result;
}

/**
 * Resets MFA configuration so the admin must immediately re-enroll on next login.
 * Also sets sessionInvalidatedBefore so every previously issued session is invalidated globally.
 */
export async function resetMfaConfig() {
  const nowMs = Date.now();
  await updatePrimaryRecordAtomic(async () => ({
    enabled: false,
    encryptedSecret: '',
    pendingEncryptedSecret: '',
    pendingCreatedAt: '',
    recoveryCodeHashes: [],
    lastAcceptedStep: null,
    sessionInvalidatedBefore: nowMs,
    resetAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }));

  return { enabled: false, sessionInvalidatedBefore: nowMs };
}

/**
 * Helper strictly for isolated unit tests using the local MockFirestore.
 */
export async function clearMfaForTest() {
  challengeFailures.clear();
  accountMfaFailures.clear();
  passwordFailures.clear();
  try {
    await mfaDb.delete(PRIMARY_MFA_DOC_ID);
  } catch {
    // Ignore if absent
  }
}
