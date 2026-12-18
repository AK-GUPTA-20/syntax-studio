import { sanitizeHeaderToken, getCookie } from '../utils/security.js';

const API_BASE =
  (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_URL) || '/api';

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
let inMemoryCsrfToken = '';

function resolveCsrfToken() {
  return getCookie('syntax_csrf_token') || inMemoryCsrfToken || '';
}

const parsedClientTtl =
  typeof import.meta !== 'undefined' && import.meta.env
    ? parseInt(import.meta.env.VITE_API_CACHE_TTL_MS, 10)
    : NaN;
export const DEFAULT_GET_CACHE_TTL_MS =
  Number.isFinite(parsedClientTtl) && parsedClientTtl >= 1000 ? parsedClientTtl : 60_000;
const MAX_CLIENT_CACHE_ENTRIES = 200;

export const authHeader = (token) => {
  const sanitized = sanitizeHeaderToken(token);
  return sanitized ? { Authorization: `Bearer ${sanitized}` } : {};
};

async function request(endpoint, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const csrfToken = STATE_CHANGING_METHODS.has(method) ? resolveCsrfToken() : '';

  const headers = {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    ...(csrfToken ? { 'X-CSRF-Token': sanitizeHeaderToken(csrfToken) } : {}),
    ...(options.headers || {}),
  };

  const config = {
    credentials: 'include',
    ...options,
    method,
    headers,
  };

  const response = await fetch(`${API_BASE}${endpoint}`, config);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const isAuthLifecycleEndpoint =
      endpoint.startsWith('/auth/login') ||
      endpoint.startsWith('/auth/logout') ||
      endpoint.startsWith('/auth/verify') ||
      endpoint.startsWith('/auth/mfa/verify') ||
      endpoint.startsWith('/auth/mfa/enroll/') ||
      endpoint.startsWith('/auth/mfa/step-up') ||
      endpoint.startsWith('/auth/mfa/recovery-codes/regenerate') ||
      endpoint.startsWith('/auth/mfa/reset');
    const isStepUpPrompt =
      data?.code === 'MFA_STEP_UP_REQUIRED' ||
      data?.code === 'MFA_ENROLLMENT_REQUIRED';

    if (
      !isAuthLifecycleEndpoint &&
      !isStepUpPrompt &&
      (response.status === 401 || response.status === 403) &&
      typeof window !== 'undefined'
    ) {
      window.dispatchEvent(new CustomEvent('syntax-auth-expired', { detail: { status: response.status } }));
    }
    const rawError =
      data.message && data.error && typeof data.error === 'string' && data.message !== data.error
        ? `${data.message}: ${data.error}`
        : data.message || data.error || `HTTP error ${response.status}`;
    // Strip HTML tags and limit length to prevent payload reflection
    const safeErrorMsg = typeof rawError === 'string'
      ? rawError.replace(/<[^>]*>?/gm, '').slice(0, 300)
      : `HTTP error ${response.status}`;
    const error = new Error(safeErrorMsg);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

// Clean up any legacy sessionStorage cache entries so API responses stay strictly in memory
try {
  if (typeof sessionStorage !== 'undefined') {
    const legacyKeys = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith('syntax_projects_')) legacyKeys.push(k);
    }
    legacyKeys.forEach((k) => sessionStorage.removeItem(k));
  }
} catch {
  // Ignore storage access errors in restricted contexts
}

// Client-side in-memory TTL cache + in-flight request deduplication (never persists to sessionStorage/localStorage)
const memoryCache = new Map();
const inFlightRequests = new Map();
const clientMetrics = {
  cacheHits: 0,
  deduped: 0,
  networkCalls: 0,
};

function evictOldestClientCache() {
  if (memoryCache.size < MAX_CLIENT_CACHE_ENTRIES) return;
  const oldestKey = memoryCache.keys().next().value;
  if (oldestKey !== undefined) {
    memoryCache.delete(oldestKey);
  }
}

/**
 * Executes a public GET request with:
 * 1. Short-lived in-memory TTL cache (skips network on warm hits).
 * 2. In-flight Promise deduplication (concurrent identical callers share 1 HTTP request).
 */
async function cachedGet(cacheKey, endpoint, options = {}) {
  const ttlMs = Number.isFinite(options.ttlMs) && options.ttlMs >= 0 ? options.ttlMs : DEFAULT_GET_CACHE_TTL_MS;
  const forceRefresh = Boolean(options.forceRefresh);
  const now = Date.now();

  if (!forceRefresh) {
    const cached = memoryCache.get(cacheKey);
    if (cached && now < cached.expiresAt) {
      clientMetrics.cacheHits += 1;
      return cached.data;
    }
  } else {
    memoryCache.delete(cacheKey);
  }

  if (!forceRefresh && inFlightRequests.has(cacheKey)) {
    clientMetrics.deduped += 1;
    return inFlightRequests.get(cacheKey);
  }

  clientMetrics.networkCalls += 1;
  const pendingPromise = request(endpoint, options.headers ? { headers: options.headers } : {})
    .then((res) => {
      const data = res.data;
      evictOldestClientCache();
      memoryCache.set(cacheKey, {
        data,
        expiresAt: Date.now() + ttlMs,
      });
      return data;
    })
    .finally(() => {
      if (inFlightRequests.get(cacheKey) === pendingPromise) {
        inFlightRequests.delete(cacheKey);
      }
    });

  inFlightRequests.set(cacheKey, pendingPromise);
  return pendingPromise;
}

export function invalidateApiCache(prefix = '') {
  if (!prefix) {
    memoryCache.clear();
    inFlightRequests.clear();
    return;
  }
  for (const key of memoryCache.keys()) {
    if (key.startsWith(prefix)) {
      memoryCache.delete(key);
    }
  }
  for (const key of inFlightRequests.keys()) {
    if (key.startsWith(prefix)) {
      inFlightRequests.delete(key);
    }
  }
}

export const invalidateProjectsCache = () => {
  invalidateApiCache('projects:');
};

export function getClientCacheStats() {
  return {
    ...clientMetrics,
    entries: memoryCache.size,
    inFlight: inFlightRequests.size,
  };
}

export function resetClientCacheForTest() {
  memoryCache.clear();
  inFlightRequests.clear();
  clientMetrics.cacheHits = 0;
  clientMetrics.deduped = 0;
  clientMetrics.networkCalls = 0;
}

// Public API endpoints (cached + deduplicated in-memory)
export const getProjects = async (params = {}, options = {}) => {
  const query = new URLSearchParams(params).toString();
  const cacheKey = `projects:list:${query || 'all'}`;
  const endpoint = `/projects${query ? `?${query}` : ''}`;
  return cachedGet(cacheKey, endpoint, options);
};

export const getProjectBySlug = async (slug, options = {}) => {
  const safeSlug = encodeURIComponent(String(slug ?? '').trim());
  return cachedGet(`projects:slug:${safeSlug}`, `/projects/${safeSlug}`, options);
};

export const getTeam = async (options = {}) => {
  return cachedGet('team:list', '/team', options);
};

export const getTeamMemberBySlug = async (slug, options = {}) => {
  const safeSlug = encodeURIComponent(String(slug ?? '').trim());
  return cachedGet(`team:slug:${safeSlug}`, `/team/${safeSlug}`, options);
};

export const getServices = async (options = {}) => {
  return cachedGet('services:list', '/services', options);
};

export const getTestimonials = async (options = {}) => {
  return cachedGet('testimonials:list', '/testimonials', options);
};

export const getBlogPosts = async (options = {}) => {
  // Admin draft queries must NEVER be cached in public cache
  if (options.includeDrafts) {
    const reqOpts = options.token ? { headers: { ...authHeader(options.token) } } : {};
    const res = await request('/blog?includeDrafts=true', reqOpts);
    return res.data;
  }
  return cachedGet('blog:list:public', '/blog', options);
};

export const getBlogPostBySlug = async (slug, options = {}) => {
  const safeSlug = encodeURIComponent(String(slug ?? '').trim());
  if (options.token || options.skipCache) {
    const reqOpts = options.token ? { headers: { ...authHeader(options.token) } } : {};
    const res = await request(`/blog/${safeSlug}`, reqOpts);
    return res.data;
  }
  return cachedGet(`blog:slug:${safeSlug}`, `/blog/${safeSlug}`, options);
};

export const submitContact = async (formData) => {
  const res = await request('/contact', {
    method: 'POST',
    body: JSON.stringify(formData),
  });
  return res;
};

// Admin authentication & management endpoints (NEVER cached; HttpOnly cookie backed)
export const loginAdmin = async (password) => {
  const res = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ password }),
  });
  if (res.data?.csrfToken) {
    inMemoryCsrfToken = res.data.csrfToken;
  }
  return res.data;
};

export const verifyAdminToken = async (token) => {
  const res = await request('/auth/verify', {
    headers: { ...authHeader(token) },
  });
  if (res.data?.csrfToken) {
    inMemoryCsrfToken = res.data.csrfToken;
  }
  return res.data;
};

export const getMfaStatusApi = async (token) => {
  const res = await request('/auth/mfa/status', {
    headers: { ...authHeader(token) },
  });
  return res.data;
};

export const startMfaEnrollmentApi = async (setupToken = '', token = '') => {
  const res = await request('/auth/mfa/enroll/start', {
    method: 'POST',
    headers: { ...authHeader(token) },
    body: JSON.stringify(setupToken ? { setupToken } : {}),
  });
  return res.data;
};

export const confirmMfaEnrollmentApi = async ({ setupToken = '', code }, token = '') => {
  const res = await request('/auth/mfa/enroll/confirm', {
    method: 'POST',
    headers: { ...authHeader(token) },
    body: JSON.stringify({ ...(setupToken ? { setupToken } : {}), code }),
  });
  if (res.data?.csrfToken) {
    inMemoryCsrfToken = res.data.csrfToken;
  }
  return res.data;
};

export const verifyMfaChallengeApi = async ({ challengeToken, code, recoveryCode }) => {
  const res = await request('/auth/mfa/verify', {
    method: 'POST',
    body: JSON.stringify({ challengeToken, ...(code ? { code } : {}), ...(recoveryCode ? { recoveryCode } : {}) }),
  });
  if (res.data?.csrfToken) {
    inMemoryCsrfToken = res.data.csrfToken;
  }
  return res.data;
};

export const verifyStepUpApi = async ({ code, recoveryCode }, token = '') => {
  const res = await request('/auth/mfa/step-up', {
    method: 'POST',
    headers: { ...authHeader(token) },
    body: JSON.stringify({ ...(code ? { code } : {}), ...(recoveryCode ? { recoveryCode } : {}) }),
  });
  if (res.data?.csrfToken) {
    inMemoryCsrfToken = res.data.csrfToken;
  }
  return res.data;
};

export const regenerateRecoveryCodesApi = async (stepUpCode = '', token = '') => {
  const res = await request('/auth/mfa/recovery-codes/regenerate', {
    method: 'POST',
    headers: {
      ...authHeader(token),
      ...(stepUpCode ? { 'X-MFA-Step-Up': stepUpCode } : {}),
    },
    body: JSON.stringify({}),
  });
  return res.data;
};

export const resetAdminMfaApi = async (stepUpCode = '', token = '') => {
  const res = await request('/auth/mfa/reset', {
    method: 'POST',
    headers: {
      ...authHeader(token),
      ...(stepUpCode ? { 'X-MFA-Step-Up': stepUpCode } : {}),
    },
    body: JSON.stringify({}),
  });
  inMemoryCsrfToken = '';
  invalidateApiCache();
  return res.data;
};

export const logoutAdmin = async () => {
  try {
    await request('/auth/logout', {
      method: 'POST',
    });
  } finally {
    inMemoryCsrfToken = '';
    invalidateApiCache();
  }
};

export const getInquiries = async (token) => {
  const res = await request('/contact', {
    headers: { ...authHeader(token) },
  });
  return res.data;
};

export const updateInquiry = async (id, payload, token) => {
  const res = await request(`/contact/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { ...authHeader(token) },
    body: JSON.stringify(payload),
  });
  return res.data;
};

export const deleteInquiry = async (id, token, stepUpCode = '') => {
  const res = await request(`/contact/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: {
      ...authHeader(token),
      ...(stepUpCode ? { 'X-MFA-Step-Up': stepUpCode } : {}),
    },
  });
  return res.data;
};

export const sendInquiryInvoiceApi = async (id, payload, token, stepUpCode = '') => {
  const res = await request(`/contact/${encodeURIComponent(id)}/send-invoice`, {
    method: 'POST',
    headers: {
      ...authHeader(token),
      ...(stepUpCode ? { 'X-MFA-Step-Up': stepUpCode } : {}),
    },
    body: JSON.stringify(payload || {}),
  });
  return res;
};

export const unlockBlueprintApi = async (email) => {
  const res = await request('/contact/blueprint-unlock', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
  return res.data;
};

export const createProjectApi = async (payload, token) => {
  const res = await request('/projects', {
    method: 'POST',
    headers: { ...authHeader(token) },
    body: JSON.stringify(payload),
  });
  invalidateProjectsCache();
  return res.data;
};

export const updateProjectApi = async (id, payload, token) => {
  const res = await request(`/projects/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { ...authHeader(token) },
    body: JSON.stringify(payload),
  });
  invalidateProjectsCache();
  return res.data;
};

export const deleteProjectApi = async (id, token, stepUpCode = '') => {
  const res = await request(`/projects/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: {
      ...authHeader(token),
      ...(stepUpCode ? { 'X-MFA-Step-Up': stepUpCode } : {}),
    },
  });
  invalidateProjectsCache();
  return res.data;
};

export const updateTeamMemberApi = async (id, payload, token) => {
  const res = await request(`/team/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { ...authHeader(token) },
    body: JSON.stringify(payload),
  });
  invalidateApiCache('team:');
  return res.data;
};

export const createServiceApi = async (payload, token) => {
  const res = await request('/services', {
    method: 'POST',
    headers: { ...authHeader(token) },
    body: JSON.stringify(payload),
  });
  invalidateApiCache('services:');
  return res.data;
};

export const updateServiceApi = async (id, payload, token) => {
  const res = await request(`/services/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { ...authHeader(token) },
    body: JSON.stringify(payload),
  });
  invalidateApiCache('services:');
  return res.data;
};

export const deleteServiceApi = async (id, token, stepUpCode = '') => {
  const res = await request(`/services/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: {
      ...authHeader(token),
      ...(stepUpCode ? { 'X-MFA-Step-Up': stepUpCode } : {}),
    },
  });
  invalidateApiCache('services:');
  return res.data;
};

// ImageKit upload API
export const uploadImageApi = async (fileData, fileName, folder = '/syntax-studio', token) => {
  const res = await request('/upload', {
    method: 'POST',
    headers: { ...authHeader(token) },
    body: JSON.stringify({ file: fileData, fileName, folder }),
  });
  return res.data;
};

// Studio settings API (cached + deduplicated in-memory)
export const getSettings = async (options = {}) => {
  return cachedGet('settings:general', '/settings', options);
};

export const getAdminSettings = async (token = '') => {
  const res = await request('/settings/admin', {
    headers: { ...authHeader(token) },
  });
  return res.data;
};

export const updateSettingsApi = async (payload, token, stepUpCode = '') => {
  const res = await request('/settings', {
    method: 'PUT',
    headers: {
      ...authHeader(token),
      ...(stepUpCode ? { 'X-MFA-Step-Up': stepUpCode } : {}),
    },
    body: JSON.stringify(payload),
  });
  invalidateApiCache('settings:');
  return res.data;
};

// Team member CRUD
export const createTeamMemberApi = async (payload, token) => {
  const res = await request('/team', {
    method: 'POST',
    headers: { ...authHeader(token) },
    body: JSON.stringify(payload),
  });
  invalidateApiCache('team:');
  return res.data;
};

export const deleteTeamMemberApi = async (id, token, stepUpCode = '') => {
  const res = await request(`/team/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: {
      ...authHeader(token),
      ...(stepUpCode ? { 'X-MFA-Step-Up': stepUpCode } : {}),
    },
  });
  invalidateApiCache('team:');
  return res.data;
};

// Testimonials CRUD
export const createTestimonialApi = async (payload, token) => {
  const res = await request('/testimonials', {
    method: 'POST',
    headers: { ...authHeader(token) },
    body: JSON.stringify(payload),
  });
  invalidateApiCache('testimonials:');
  return res.data;
};

export const updateTestimonialApi = async (id, payload, token) => {
  const res = await request(`/testimonials/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { ...authHeader(token) },
    body: JSON.stringify(payload),
  });
  invalidateApiCache('testimonials:');
  return res.data;
};

export const deleteTestimonialApi = async (id, token, stepUpCode = '') => {
  const res = await request(`/testimonials/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: {
      ...authHeader(token),
      ...(stepUpCode ? { 'X-MFA-Step-Up': stepUpCode } : {}),
    },
  });
  invalidateApiCache('testimonials:');
  return res.data;
};

// Pricing plans (reuses cached & deduplicated getServices)
export const getPricingPlans = async (options = {}) => {
  const services = await getServices(options);
  return (services || []).filter(s => s.enabled !== false);
};

// Email Verification APIs (Resend)
export const sendVerificationEmailApi = async (email) => {
  const res = await request('/verification/send-code', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
  return res;
};

export const resendVerificationEmailApi = async (email) => {
  const res = await request('/verification/resend', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
  return res;
};

export const verifyEmailOtpApi = async (email, otp) => {
  const res = await request('/verification/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ email, otp }),
  });
  return res;
};

export const checkEmailVerificationStatusApi = async (email, proof = '') => {
  const params = new URLSearchParams({ email });
  if (proof) params.append('proof', proof);
  const res = await request(`/verification/status?${params.toString()}`);
  return res.data;
};

// Blog Posts Admin CRUD
export const createBlogPostApi = async (payload, token) => {
  const res = await request('/blog', {
    method: 'POST',
    headers: { ...authHeader(token) },
    body: JSON.stringify(payload),
  });
  invalidateApiCache('blog:');
  return res.data;
};

export const updateBlogPostApi = async (id, payload, token) => {
  const res = await request(`/blog/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { ...authHeader(token) },
    body: JSON.stringify(payload),
  });
  invalidateApiCache('blog:');
  return res.data;
};

export const deleteBlogPostApi = async (id, token, stepUpCode = '') => {
  const res = await request(`/blog/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: {
      ...authHeader(token),
      ...(stepUpCode ? { 'X-MFA-Step-Up': stepUpCode } : {}),
    },
  });
  invalidateApiCache('blog:');
  return res.data;
};

// Security Audit Logs API (NEVER cached)
export const getAuditLogsApi = async (token, limit = 50, cursor = null) => {
  const params = new URLSearchParams({ limit: String(limit) });
  if (cursor) params.append('cursor', cursor);
  const res = await request(`/auth/audit-logs?${params.toString()}`, {
    headers: { ...authHeader(token) },
  });
  return res.data;
};

// System Health API (NEVER cached)
export const getSystemHealthApi = async () => {
  const res = await request('/health');
  return res;
};
