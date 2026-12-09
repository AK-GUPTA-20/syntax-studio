import { useEffect } from 'react';
import { normalizeCanonicalPath } from '../utils/seoHelpers';

const SITE_NAME = 'Syntax Studio';
const DEFAULT_SITE_URL = (import.meta.env.VITE_SITE_URL || 'https://syntax-studio-sigma.vercel.app').replace(/\/+$/, '');
const DEFAULT_DESCRIPTION =
  'Syntax Studio is a custom web development agency founded by Akshat Gupta & Vasu Singhal. We build MERN stack apps, e-commerce websites, REST APIs, and scalable cloud platforms.';
const DEFAULT_OG_IMAGE = `${DEFAULT_SITE_URL}/images/og-preview.png`;

function upsertMeta(attrName, attrValue, content) {
  if (!content) return;
  let tag = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attrName, attrValue);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

function upsertCanonical(href) {
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

/**
 * Reusable zero-dependency SEO & Schema.org JSON-LD head manager for React SPA routes.
 */
export default function SEO({
  title,
  description = DEFAULT_DESCRIPTION,
  path = '/',
  type = 'website',
  image = DEFAULT_OG_IMAGE,
  noindex = false,
  structuredData = null,
}) {
  const normalizedPath = normalizeCanonicalPath(path);
  const fullTitle = title
    ? title.includes(SITE_NAME)
      ? title
      : `${title} | ${SITE_NAME}`
    : `${SITE_NAME} — Custom Web Development & Full-Stack Engineering`;
  const canonicalUrl = `${DEFAULT_SITE_URL}${normalizedPath}`;
  const resolvedImage = image && /^https?:\/\//i.test(image)
    ? image
    : `${DEFAULT_SITE_URL}${image?.startsWith('/') ? image : `/${image || 'images/og-preview.png'}`}`;
  const robotsContent = noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large';
  const jsonLdString = structuredData ? JSON.stringify(structuredData) : '';

  useEffect(() => {
    document.title = fullTitle;

    upsertMeta('name', 'description', description);
    upsertMeta('name', 'robots', robotsContent);
    upsertCanonical(canonicalUrl);

    // Open Graph
    upsertMeta('property', 'og:type', type);
    upsertMeta('property', 'og:site_name', SITE_NAME);
    upsertMeta('property', 'og:title', fullTitle);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', resolvedImage);

    // Twitter Card
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', fullTitle);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'twitter:image', resolvedImage);

    // Schema.org JSON-LD
    let scriptEl = document.head.querySelector('script[data-seo-jsonld="true"]');
    if (jsonLdString) {
      if (!scriptEl) {
        scriptEl = document.createElement('script');
        scriptEl.type = 'application/ld+json';
        scriptEl.setAttribute('data-seo-jsonld', 'true');
        document.head.appendChild(scriptEl);
      }
      scriptEl.textContent = jsonLdString;
    } else if (scriptEl) {
      scriptEl.remove();
    }

    return () => {
      const existingScript = document.head.querySelector('script[data-seo-jsonld="true"]');
      if (existingScript) {
        existingScript.remove();
      }
    };
  }, [fullTitle, description, robotsContent, canonicalUrl, type, resolvedImage, jsonLdString]);

  return null;
}

export const SITE_ORIGIN = DEFAULT_SITE_URL;
