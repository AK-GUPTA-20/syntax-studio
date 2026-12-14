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

export const SERVICE_OG_IMAGES = {
  'full-stack-web-saas-engineering': '/images/og-service-fullstack.png',
  'ongoing-performance-maintenance': '/images/og-service-maintenance.png',
};

export const BLOG_OG_IMAGES = {
  'rest-api-indexing-strategies-for-scale': '/images/og-blog-indexing.png',
};

/**
 * Resolves an image URL to a 1200x630 social-crawler-safe absolute HTTPS URL (PNG/JPEG).
 */
export function toOgImageUrl(
  image,
  fallbackPath = '/images/og-preview.png',
  siteOrigin = 'https://syntax-studio-sigma.vercel.app'
) {
  const origin = String(siteOrigin || 'https://syntax-studio-sigma.vercel.app').replace(/\/+$/, '');
  const raw = typeof image === 'string' ? image.trim() : '';
  const target = raw || fallbackPath;

  if (/^https:\/\/ik\.imagekit\.io\//i.test(target)) {
    if (/[?&]tr=/.test(target)) return target;
    const isPng = /\.png(\?|$)/i.test(target);
    const sep = target.includes('?') ? '&' : '?';
    return `${target}${sep}tr=w-1200,h-630,cm-pad_resize,bg-0B0F14,f-${isPng ? 'png' : 'jpg'}`;
  }

  if (/^https:\/\/images\.unsplash\.com\//i.test(target)) {
    try {
      const parsed = new URL(target);
      parsed.searchParams.set('w', '1200');
      parsed.searchParams.set('h', '630');
      parsed.searchParams.set('fit', 'crop');
      parsed.searchParams.set('fm', 'jpg');
      parsed.searchParams.set('q', '85');
      return parsed.toString();
    } catch {
      return target;
    }
  }

  if (/^https?:\/\//i.test(target)) {
    return target;
  }

  return `${origin}${target.startsWith('/') ? target : `/${target}`}`;
}

/**
 * Cleanly truncates meta descriptions on word boundaries without cutting mid-word.
 */
export function truncateMeta(text = '', maxLen = 158) {
  const cleaned = String(text || '').replace(/\s+/g, ' ').trim();
  if (!cleaned || cleaned.length <= maxLen) return cleaned;
  const sliced = cleaned.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  const base = lastSpace > Math.floor(maxLen * 0.6) ? sliced.slice(0, lastSpace) : sliced;
  return `${base.replace(/[.,;:\s-]+$/, '')}…`;
}
