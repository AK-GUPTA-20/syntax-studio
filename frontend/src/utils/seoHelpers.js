/**
 * Shared SEO, slug normalization, and ImageKit/Unsplash CDN optimization helpers.
 */

export function toSlug(value = '') {
  return String(value)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Normalizes public URL paths for consistent canonical tags (no trailing slash except root).
 */
export function normalizeCanonicalPath(path = '/') {
  const raw = String(path || '/').split('?')[0].split('#')[0].trim();
  const withLeadingSlash = raw.startsWith('/') ? raw : `/${raw}`;
  if (withLeadingSlash === '/') return '/';
  return withLeadingSlash.replace(/\/+$/, '');
}

/**
 * Applies ImageKit CDN automatic WebP/AVIF conversion (`f-auto`) and responsive resize (`w-<px>`),
 * or Unsplash `w=` + `auto=format` clamping so cards never download full-resolution screenshots.
 */
export function optimizeImageUrl(url, { width = 800, height = null, quality = 80 } = {}) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';

  // ImageKit transformations
  if (/^https:\/\/ik\.imagekit\.io\//i.test(trimmed)) {
    const transforms = [`w-${width}`];
    if (height) transforms.push(`h-${height}`);
    transforms.push('f-auto', `q-${quality}`, 'c-at_max');
    const sep = trimmed.includes('?') ? '&' : '?';
    if (!/[?&]tr=/.test(trimmed)) {
      return `${trimmed}${sep}tr=${transforms.join(',')}`;
    }
    return trimmed;
  }

  // Unsplash image width & WebP/auto format parameters
  if (/^https:\/\/images\.unsplash\.com\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      parsed.searchParams.set('w', String(width));
      parsed.searchParams.set('auto', 'format');
      parsed.searchParams.set('fit', 'crop');
      parsed.searchParams.set('q', String(quality));
      return parsed.toString();
    } catch {
      return trimmed;
    }
  }

  return trimmed;
}
