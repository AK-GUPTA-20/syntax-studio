import crypto from 'crypto';

export const ADMIN_SESSION_COOKIE = 'syntax_admin_session';
export const ADMIN_HOST_SESSION_COOKIE = '__Host-syntax_admin_session';
export const CSRF_COOKIE_NAME = 'syntax_csrf_token';

const SESSION_MAX_AGE_MS = 2 * 60 * 60 * 1000; // 2 hours (matches JWT expiration)

/**
 * Determines whether the incoming request arrived over HTTPS (including reverse proxies like Render/Vercel).
 */
export function isHttpsRequest(req) {
  if (!req) return false;
  if (req.secure) return true;
  const forwardedProto = String(req.headers?.['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  return forwardedProto === 'https';
}

function extractHostname(urlOrHost) {
  if (!urlOrHost || typeof urlOrHost !== 'string') return '';
  const trimmed = urlOrHost.trim();
  if (!trimmed) return '';
  try {
    const parsed = trimmed.includes('://') ? new URL(trimmed) : new URL(`https://${trimmed}`);
    return parsed.hostname.toLowerCase();
  } catch {
    return '';
  }
}

export function isCrossSiteRequest(req) {
  const reqHost = extractHostname(req?.headers?.['x-forwarded-host'] || req?.headers?.host || '');
  const originHost = extractHostname(req?.headers?.origin || req?.headers?.referer || '');
  if (!reqHost || !originHost) return false;
  return reqHost !== originHost;
}

export function resolveSameSitePolicy(req, secure) {
  if (secure && isCrossSiteRequest(req)) {
    return 'none';
  }
  return 'strict';
}

/**
 * Zero-dependency HTTP Cookie header parser with bounded length checks.
 */
export function parseCookies(req) {
  const rawHeader = req?.headers?.cookie;
  if (!rawHeader || typeof rawHeader !== 'string' || rawHeader.length > 8192) {
    return {};
  }

  const parsed = {};
  const pairs = rawHeader.split(';');
  for (const pair of pairs) {
    const eqIndex = pair.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = pair.slice(0, eqIndex).trim();
    const val = pair.slice(eqIndex + 1).trim();
    if (!key) continue;
    try {
      parsed[key] = decodeURIComponent(val);
    } catch {
      parsed[key] = val;
    }
  }
  return parsed;
}

export function getAdminTokenFromCookies(req) {
  const cookies = parseCookies(req);
  return cookies[ADMIN_HOST_SESSION_COOKIE] || cookies[ADMIN_SESSION_COOKIE] || null;
}

export function getCsrfTokenFromCookies(req) {
  const cookies = parseCookies(req);
  return cookies[CSRF_COOKIE_NAME] || null;
}

function appendCookieHeader(res, cookieName, value, options) {
  if (typeof res.cookie === 'function') {
    res.cookie(cookieName, value, options);
    return;
  }

  const parts = [`${cookieName}=${encodeURIComponent(value)}`, `Path=${options.path || '/'}`];
  if (options.maxAge !== undefined) {
    parts.push(`Max-Age=${Math.floor(options.maxAge / 1000)}`);
  }
  if (options.expires instanceof Date) {
    parts.push(`Expires=${options.expires.toUTCString()}`);
  }
  if (options.httpOnly) parts.push('HttpOnly');
  if (options.secure) parts.push('Secure');
  if (options.sameSite) {
    const ss = String(options.sameSite);
    parts.push(`SameSite=${ss.charAt(0).toUpperCase()}${ss.slice(1).toLowerCase()}`);
  }

  const line = parts.join('; ');
  if (typeof res.append === 'function') {
    res.append('Set-Cookie', line);
  } else if (typeof res.setHeader === 'function') {
    const existing = res.getHeader?.('Set-Cookie');
    const next = Array.isArray(existing) ? [...existing, line] : existing ? [existing, line] : [line];
    res.setHeader('Set-Cookie', next);
  }
}

export function generateCsrfToken() {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Issues a readable SameSite=Strict CSRF cookie for double-submit header verification.
 */
export function issueCsrfCookie(req, res) {
  const secure = isHttpsRequest(req);
  const sameSite = resolveSameSitePolicy(req, secure);
  const existing = getCsrfTokenFromCookies(req);
  const csrfToken = existing && /^[a-f0-9]{64}$/i.test(existing) ? existing : generateCsrfToken();

  appendCookieHeader(res, CSRF_COOKIE_NAME, csrfToken, {
    httpOnly: false,
    secure,
    sameSite,
    path: '/',
    maxAge: SESSION_MAX_AGE_MS,
  });

  return csrfToken;
}

/**
 * Stores the signed Admin JWT in an HttpOnly (+ Secure on HTTPS) cookie,
 * using SameSite=None when invoked across distinct HTTPS origins and SameSite=Strict otherwise,
 * along with a companion double-submit CSRF cookie.
 */
export function setAdminSessionCookies(req, res, jwtToken) {
  const secure = isHttpsRequest(req);
  const sameSite = resolveSameSitePolicy(req, secure);
  const cookieName = secure ? ADMIN_HOST_SESSION_COOKIE : ADMIN_SESSION_COOKIE;

  appendCookieHeader(res, cookieName, jwtToken, {
    httpOnly: true,
    secure,
    sameSite,
    path: '/',
    maxAge: SESSION_MAX_AGE_MS,
  });

  return issueCsrfCookie(req, res);
}

/**
 * Clears all admin session and CSRF cookies and instructs supporting browsers
 * to purge client session data on logout.
 */
export function clearAdminSessionCookies(req, res) {
  const secure = isHttpsRequest(req);
  const sameSite = resolveSameSitePolicy(req, secure);
  const expiredOpts = {
    httpOnly: true,
    secure,
    sameSite,
    path: '/',
    maxAge: 0,
    expires: new Date(0),
  };

  appendCookieHeader(res, ADMIN_HOST_SESSION_COOKIE, '', { ...expiredOpts, secure: true });
  appendCookieHeader(res, ADMIN_SESSION_COOKIE, '', expiredOpts);
  appendCookieHeader(res, CSRF_COOKIE_NAME, '', {
    ...expiredOpts,
    httpOnly: false,
  });

  if (typeof res.setHeader === 'function') {
    res.setHeader('Clear-Site-Data', '"cookies", "storage"');
  }
}
