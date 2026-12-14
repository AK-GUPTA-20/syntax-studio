import { useEffect } from 'react';
import { normalizeCanonicalPath, toOgImageUrl, truncateMeta } from '../utils/seoHelpers';

const SITE_NAME = 'Syntax Studio';
const DEFAULT_SITE_URL = (import.meta.env.VITE_SITE_URL || 'https://syntax-studio-sigma.vercel.app').replace(/\/+$/, '');
const DEFAULT_DESCRIPTION =
  'Syntax Studio is a custom web development agency founded by Akshat Gupta & Vasu Singhal. We build MERN stack apps, e-commerce websites, REST APIs, and scalable cloud platforms.';
const DEFAULT_OG_IMAGE = `${DEFAULT_SITE_URL}/images/og-preview.png`;
const DEFAULT_OG_IMAGE_ALT = 'Syntax Studio — Full-Stack Web Apps, APIs & Cloud Architecture';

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
  imageAlt = DEFAULT_OG_IMAGE_ALT,
  imageWidth = '1200',
  imageHeight = '630',
  locale = 'en_US',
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
  const cleanDescription = truncateMeta(description || DEFAULT_DESCRIPTION, 158);
  const resolvedImage = toOgImageUrl(image, '/images/og-preview.png', DEFAULT_SITE_URL);
  const resolvedImageAlt = imageAlt || `${fullTitle} preview`;
  const robotsContent = noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large';
  const jsonLdString = structuredData ? JSON.stringify(structuredData) : '';

  useEffect(() => {
    document.title = fullTitle;

    upsertMeta('name', 'description', cleanDescription);
    upsertMeta('name', 'robots', robotsContent);
    upsertCanonical(canonicalUrl);

    // Open Graph
    upsertMeta('property', 'og:type', type);
    upsertMeta('property', 'og:site_name', SITE_NAME);
    upsertMeta('property', 'og:locale', locale);
    upsertMeta('property', 'og:title', fullTitle);
    upsertMeta('property', 'og:description', cleanDescription);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', resolvedImage);
    upsertMeta('property', 'og:image:alt', resolvedImageAlt);
    upsertMeta('property', 'og:image:width', String(imageWidth));
    upsertMeta('property', 'og:image:height', String(imageHeight));

    // Twitter Card
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', fullTitle);
    upsertMeta('name', 'twitter:description', cleanDescription);
    upsertMeta('name', 'twitter:image', resolvedImage);
    upsertMeta('name', 'twitter:image:alt', resolvedImageAlt);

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
  }, [
    fullTitle,
    cleanDescription,
    robotsContent,
    canonicalUrl,
    type,
    locale,
    resolvedImage,
    resolvedImageAlt,
    imageWidth,
    imageHeight,
    jsonLdString,
  ]);

  return null;
}

export const SITE_ORIGIN = DEFAULT_SITE_URL;
