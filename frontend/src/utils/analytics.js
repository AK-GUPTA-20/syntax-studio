/**
 * Google Analytics 4 (gtag.js) helper for Syntax Studio SPA.
 * Reuses VITE_GA_MEASUREMENT_ID or VITE_FIREBASE_MEASUREMENT_ID (fallback: G-BTT0BT4VBZ).
 */

export const GA_MEASUREMENT_ID =
  import.meta.env.VITE_GA_MEASUREMENT_ID ||
  import.meta.env.VITE_FIREBASE_MEASUREMENT_ID ||
  'G-BTT0BT4VBZ';

const SENSITIVE_PATH_PREFIXES = ['/admin'];

function isTrackablePath(path) {
  if (!path || typeof path !== 'string') return false;
  return !SENSITIVE_PATH_PREFIXES.some((prefix) => path.startsWith(prefix));
}

export function initAnalytics() {
  if (typeof window === 'undefined' || !GA_MEASUREMENT_ID) return;

  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };
  }

  // Inject script only if not already loaded for this measurement ID (e.g. env override)
  const existingScript = document.querySelector(
    `script[src*="googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}"]`
  );
  if (!existingScript) {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_MEASUREMENT_ID)}`;
    document.head.appendChild(script);
    window.gtag('js', new Date());
    window.gtag('config', GA_MEASUREMENT_ID, { send_page_view: false });
  }
}

export function trackPageView(path, title) {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function' || !GA_MEASUREMENT_ID) {
    return;
  }
  if (!isTrackablePath(path)) return;

  window.gtag('event', 'page_view', {
    page_path: path,
    page_location: window.location.href,
    page_title: title || document.title,
    send_to: GA_MEASUREMENT_ID,
  });
}

export function trackEvent(eventName, params = {}) {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function' || !GA_MEASUREMENT_ID) {
    return;
  }
  if (!eventName || !isTrackablePath(window.location.pathname)) return;

  window.gtag('event', eventName, {
    ...params,
    send_to: GA_MEASUREMENT_ID,
  });
}
