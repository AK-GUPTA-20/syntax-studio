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

  const loadScript = () => {
    const existingScript = document.querySelector(
      `script[src*="googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}"]`
    );
    if (existingScript || window.__syntaxGaLoaded) return;
    window.__syntaxGaLoaded = true;

    window.gtag('js', new Date());
    window.gtag('config', GA_MEASUREMENT_ID, {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });

    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_MEASUREMENT_ID)}`;
    document.head.appendChild(script);
  };

  if (window.__syntaxGaScheduled) return;
  window.__syntaxGaScheduled = true;

  // Defer GA4 third-party script execution until first interaction or idle after load
  const interactionEvents = ['pointerdown', 'keydown', 'scroll'];
  const triggerLoad = () => {
    interactionEvents.forEach((evt) => window.removeEventListener(evt, triggerLoad));
    loadScript();
  };
  interactionEvents.forEach((evt) =>
    window.addEventListener(evt, triggerLoad, { once: true, passive: true })
  );

  const scheduleAfterLoad = () => {
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(() => setTimeout(triggerLoad, 4500), { timeout: 6000 });
    } else {
      setTimeout(triggerLoad, 5000);
    }
  };

  if (document.readyState === 'complete') {
    scheduleAfterLoad();
  } else {
    window.addEventListener('load', scheduleAfterLoad, { once: true });
  }
}

function sanitizeAnalyticsUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl, window.location.origin);
    ['email', 'proof', 'emailVerificationProof', 'token', 'otp', 'code', 'firebaseToken'].forEach((k) =>
      parsed.searchParams.delete(k)
    );
    return parsed.toString();
  } catch {
    return window.location.origin + window.location.pathname;
  }
}

export function trackPageView(path, title) {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function' || !GA_MEASUREMENT_ID) {
    return;
  }
  const safePath = (() => {
    try {
      const parsed = new URL(path, 'https://syntax-studio.local');
      ['email', 'proof', 'emailVerificationProof', 'token', 'otp', 'code', 'firebaseToken'].forEach((k) =>
        parsed.searchParams.delete(k)
      );
      return `${parsed.pathname}${parsed.search}`;
    } catch {
      return String(path || '/').split('?')[0];
    }
  })();

  if (!isTrackablePath(safePath)) return;

  window.gtag('event', 'page_view', {
    page_path: safePath,
    page_location: sanitizeAnalyticsUrl(window.location.href),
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
