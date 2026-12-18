/**
 * Syntax Studio — Rich Text HTML Sanitizer (DOMPurify + Trusted Types)
 * Isolated in its own module so DOMPurify is only loaded on rich-article routes.
 */

import DOMPurify from 'dompurify';
import { sanitizeInput, sanitizeUrl } from './security.js';

const RICH_TEXT_ALLOWED_TAGS = [
  'b',
  'i',
  'em',
  'strong',
  'a',
  'p',
  'br',
  'ul',
  'ol',
  'li',
  'code',
  'pre',
  'blockquote',
  'h2',
  'h3',
  'h4',
];
const RICH_TEXT_ALLOWED_ATTR = ['href', 'target', 'rel'];

let domPurifyHookAttached = false;
function ensureDomPurifyConfigured() {
  if (typeof window === 'undefined' || !DOMPurify || typeof DOMPurify.sanitize !== 'function') {
    return null;
  }
  if (!domPurifyHookAttached && typeof DOMPurify.addHook === 'function') {
    DOMPurify.addHook('afterSanitizeAttributes', (node) => {
      if (node.tagName === 'A') {
        const href = node.getAttribute('href');
        node.setAttribute('href', sanitizeUrl(href));
        node.setAttribute('rel', 'noopener noreferrer');
        node.setAttribute('target', '_blank');
      }
    });
    domPurifyHookAttached = true;
  }
  return DOMPurify;
}

/**
 * Sanitizes rich HTML strictly via DOMPurify (or escapes HTML tags in Node/SSR fallbacks).
 */
export function sanitizeRichText(dirtyHtml) {
  if (!dirtyHtml || typeof dirtyHtml !== 'string') return '';
  const purifier = ensureDomPurifyConfigured();
  if (!purifier) {
    return sanitizeInput(dirtyHtml, 50000);
  }
  return purifier.sanitize(dirtyHtml, {
    ALLOWED_TAGS: RICH_TEXT_ALLOWED_TAGS,
    ALLOWED_ATTR: RICH_TEXT_ALLOWED_ATTR,
    ALLOW_DATA_ATTR: false,
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'svg', 'math', 'form'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'style'],
  });
}

let cachedTrustedPolicy = null;
export function toTrustedHtml(dirtyHtml) {
  const clean = sanitizeRichText(dirtyHtml);
  if (typeof window !== 'undefined' && window.trustedTypes?.createPolicy) {
    if (!cachedTrustedPolicy) {
      try {
        cachedTrustedPolicy = window.trustedTypes.createPolicy('syntax-studio-dompurify', {
          createHTML: (input) => sanitizeRichText(input),
        });
      } catch {
        cachedTrustedPolicy = null;
      }
    }
    if (cachedTrustedPolicy) {
      return cachedTrustedPolicy.createHTML(clean);
    }
  }
  return clean;
}
