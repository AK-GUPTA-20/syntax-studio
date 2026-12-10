import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SITE_NAME = 'Syntax Studio';
const SITE_ORIGIN = (process.env.SITE_URL || 'https://syntax-studio-sigma.vercel.app').replace(/\/+$/, '');
const API_ORIGIN = (process.env.BACKEND_API_URL || 'https://syntax-studio-backend-0up1.onrender.com/api').replace(/\/+$/, '');
const CACHE_TTL_MS = 5 * 60 * 1000;

let cachedTemplate = null;
const entityCache = new Map();

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function normalizePath(rawPath = '/') {
  const clean = String(rawPath || '/').split('?')[0].split('#')[0].trim();
  const withLeading = clean.startsWith('/') ? clean : `/${clean}`;
  if (withLeading === '/') return '/';
  return withLeading.replace(/\/+$/, '');
}

function toSlug(value = '') {
  return String(value)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function toOgImageUrl(image, fallbackPath = '/images/og-preview.png') {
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

  if (/^https?:\/\//i.test(target)) return target;
  return `${SITE_ORIGIN}${target.startsWith('/') ? target : `/${target}`}`;
}

function formatTitle(title) {
  if (!title) return `${SITE_NAME} — Custom Web Development, MERN Stack & Scalable APIs`;
  return title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;
}

const STATIC_ROUTES = {
  '/': {
    title: 'Syntax Studio — Custom Web Development, MERN Stack & Scalable APIs',
    description:
      'Custom website development, MERN stack web apps, e-commerce platforms & scalable Node.js APIs built by founders Akshat Gupta & Vasu Singhal. Get a free quote.',
    type: 'website',
    image: '/images/og-preview.png',
    imageAlt: 'Syntax Studio — Full-Stack Web Apps, APIs & Cloud Architecture',
  },
  '/projects': {
    title: 'Projects & Case Studies',
    description:
      'Explore Syntax Studio production web applications, SaaS platforms, e-commerce systems, and scalable REST API case studies.',
    type: 'website',
    image: '/images/og-projects.png',
    imageAlt: 'Syntax Studio — Production Web Apps & Case Studies Portfolio',
  },
  '/services': {
    title: 'Web Development Services, MERN Stack & Custom APIs',
    description:
      'Custom website development, MERN stack applications, e-commerce platforms, and scalable REST API services by Syntax Studio with transparent milestone pricing.',
    type: 'website',
    image: '/images/og-services.png',
    imageAlt: 'Syntax Studio — Web Development, SaaS & Custom API Engineering Services',
  },
  '/blog': {
    title: 'Engineering Dispatches & Tech Blog',
    description:
      'Deep-dive articles on React architecture, Node.js APIs, Firebase security rules, performance optimization, and full-stack product engineering by Syntax Studio.',
    type: 'website',
    image: '/images/og-blog.png',
    imageAlt: 'Syntax Studio Engineering Blog — Architectural Insights & Technical Dispatches',
  },
  '/about': {
    title: 'About Syntax Studio — Engineering Philosophy & Story',
    description:
      'Learn how Akshat Gupta and Vasu Singhal built Syntax Studio — a founder-led full-stack engineering agency focused on clean architecture, velocity, and reliability.',
    type: 'website',
    image: '/images/og-preview.png',
    imageAlt: 'About Syntax Studio — Founder-Led Full-Stack Engineering Studio',
  },
  '/team': {
    title: 'Founders & Engineering Team',
    description:
      'Meet Akshat Gupta and Vasu Singhal, co-founders of Syntax Studio. Work directly with the senior engineers architecting and shipping your product.',
    type: 'website',
    image: '/images/og-preview.png',
    imageAlt: 'Syntax Studio Founders — Akshat Gupta & Vasu Singhal',
  },
  '/contact': {
    title: 'Start a Project & Contact',
    description:
      'Start your web application, SaaS, or API project with Syntax Studio. Verified multi-step intake with 24-hour founder response.',
    type: 'website',
    image: '/images/og-preview.png',
    imageAlt: 'Start a Project with Syntax Studio — Direct Founder Contact',
  },
  '/privacy': {
    title: 'Privacy Policy',
    description:
      'Learn how Syntax Studio collects, verifies, protects, and retains project inquiry and analytics data.',
    type: 'website',
    image: '/images/og-preview.png',
    imageAlt: 'Syntax Studio Privacy Policy',
  },
  '/terms': {
    title: 'Terms & Conditions',
    description:
      'Service engagement terms, milestone payment schedule, and IP ownership policy for Syntax Studio clients.',
    type: 'website',
    image: '/images/og-preview.png',
    imageAlt: 'Syntax Studio Terms & Conditions',
  },
};

const NOINDEX_ROUTES = {
  '/admin': {
    title: 'Admin Portal',
    description: 'Protected administrative portal for Syntax Studio.',
    noindex: true,
  },
  '/not-available': {
    title: 'Deployment Unavailable',
    description: 'Live deployment preview unavailable due to client NDA or private hosting.',
    noindex: true,
  },
  '/404': {
    title: '404 — Page Not Found',
    description: 'The requested page could not be found on Syntax Studio.',
    noindex: true,
  },
};

const FALLBACK_PROJECTS = {
  'project-stitch-clothing': {
    title: 'Stitch - Redefining The Classic an Clothing Web App — E-commerce Case Study',
    description:
      'A modern clothing e-commerce web application that allows users to explore, customize, and purchase clothing products through an interactive and visually engaging shopping experience.',
    image: 'https://ik.imagekit.io/x6oxacagoj/syntax-studio/projects/Screenshot_2026-09-28_182251_zn5CjdbXu.png',
    imageAlt: 'Stitch - Redefining The Classic an Clothing Web App — E-commerce Case Study Preview',
    type: 'article',
  },
  'lakshya-corporate-hub': {
    title: 'Lakshya Corporate Hub — Web Application Case Study',
    description:
      'A centralized Career Management System that allows candidates to explore job opportunities, submit applications, and enables administrators to manage job openings and track applications through a dedicated dashboard.',
    image: 'https://ik.imagekit.io/x6oxacagoj/syntax-studio/projects/Screenshot_2026-12-01_171513_1796202653438_i7kTCBR-B.png',
    imageAlt: 'Lakshya Corporate Hub — Web Application Case Study Preview',
    type: 'article',
  },
  greencart: {
    title: 'GreenCart — Direct Vendor E-Commerce Platform — E-commerce Case Study',
    description:
      'Full-stack e-commerce marketplace enabling local produce and dairy vendors to sell directly online with custom storefronts and vendor dashboards.',
    image: 'https://ik.imagekit.io/x6oxacagoj/syntax-studio/projects/Screenshot_2026-09-29_192503_bRIiK0JtN.png',
    imageAlt: 'GreenCart — Direct Vendor E-Commerce Platform — E-commerce Case Study Preview',
    type: 'article',
  },
  'agora-debate': {
    title: 'Agora — Debate & Community Hub — Web Application Case Study',
    description:
      'Full-stack community portal for collegiate debate societies featuring live parliamentary timers, automated adjudications, and event scheduling.',
    image: 'https://ik.imagekit.io/x6oxacagoj/syntax-studio/projects/agora_logo-GIbUuYRT_ldLT82M7y.png',
    imageAlt: 'Agora — Debate & Community Hub — Web Application Case Study Preview',
    type: 'article',
  },
  'groweasy-ai-csv-importer': {
    title: 'Grow-Easy — Business Website Case Study',
    description:
      'GrowEasy AI CSV Importer is a Next.js web application powered by the Gemini API that automates CSV parsing, semantic header mapping, and strict schema validation with zero manual column-matching effort.',
    image: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=1000&auto=format&fit=crop&q=80',
    imageAlt: 'Grow-Easy — Business Website Case Study Preview',
    type: 'article',
  },
  'banking-ledger': {
    title: 'Atomic Banking Ledger & Transaction Engine — Systems & APIs Case Study',
    description:
      'High-concurrency financial ledger engine ensuring strict write integrity, double-entry bookkeeping, and sub-millisecond audit trails.',
    image: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=1000&auto=format&fit=crop&q=80',
    imageAlt: 'Atomic Banking Ledger & Transaction Engine — Systems & APIs Case Study Preview',
    type: 'article',
  },
};

const FALLBACK_SERVICES = {
  'full-stack-web-saas-engineering': {
    title: 'Full-Stack Web & SaaS Engineering — Custom Web Development Service',
    description:
      'Custom, high-concurrency web platforms, SaaS applications, and reactive user interfaces built with React, Node.js, and cloud datastores.',
    image: '/images/og-service-fullstack.png',
    imageAlt: 'Full-Stack Web & SaaS Engineering — Syntax Studio Engineering Service',
    type: 'website',
  },
  'ongoing-performance-maintenance': {
    title: 'Ongoing Performance & Maintenance — Custom Web Development Service',
    description:
      'Continuous uptime monitoring, security patching, dependency upgrades, and iterative feature enhancements.',
    image: '/images/og-service-maintenance.png',
    imageAlt: 'Ongoing Performance & Maintenance — Syntax Studio Engineering Service',
    type: 'website',
  },
};

const FALLBACK_TEAM = {
  'akshat-gupta': {
    title: 'Akshat Gupta — Co-Founder & Lead Backend Architect',
    description:
      'Specialist in RESTful architecture, database indexing, and backend security. Solved 400+ DSA problems with an 8.9 CGPA.',
    image: 'https://ik.imagekit.io/x6oxacagoj/syntax-studio/team/20250918_175456_A2Glzxf-Q6.jpg',
    imageAlt: 'Akshat Gupta — Co-Founder & Lead Backend Architect at Syntax Studio',
    type: 'profile',
  },
  'vasu-singhal': {
    title: 'Vasu Singhal — Co-Founder & Lead Full-Stack / UI-UX Engineer',
    description:
      'Crafts animated, ultra-responsive web experiences with Next.js, Framer Motion, and resilient backend pipelines.',
    image: 'https://ik.imagekit.io/x6oxacagoj/syntax-studio/team/Vasu_GD0_UxlwH.jpg',
    imageAlt: 'Vasu Singhal — Co-Founder & Lead Full-Stack / UI-UX Engineer at Syntax Studio',
    type: 'profile',
  },
};

const FALLBACK_BLOG = {
  'rest-api-indexing-strategies-for-scale': {
    title: 'Database Indexing & Schema Design for High-Throughput REST APIs',
    description:
      'Deep dive into query planning, compound indexes, and latency profiling that shaved 40% off response times.',
    image: '/images/og-blog-indexing.png',
    imageAlt: 'Database Indexing & Schema Design for High-Throughput REST APIs — Syntax Studio Engineering Dispatch',
    type: 'article',
  },
};

async function fetchJsonWithTimeout(url, timeoutMs = 1800) {
  const cached = entityCache.get(url);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.data;
  }

  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return { status: res.status, data: null };
    const json = await res.json();
    const payload = { status: res.status, data: json?.data ?? null };
    entityCache.set(url, { ts: Date.now(), data: payload });
    return payload;
  } catch {
    return null;
  }
}

async function resolveRouteMeta(pathname) {
  if (STATIC_ROUTES[pathname]) {
    return STATIC_ROUTES[pathname];
  }
  if (NOINDEX_ROUTES[pathname]) {
    return NOINDEX_ROUTES[pathname];
  }

  const projectMatch = pathname.match(/^\/projects\/([^/]+)$/);
  if (projectMatch) {
    const slug = decodeURIComponent(projectMatch[1]);
    const live = await fetchJsonWithTimeout(`${API_ORIGIN}/projects/${encodeURIComponent(slug)}`);
    if (live?.data) {
      const p = live.data;
      return {
        title: `${p.title} — ${p.category || 'Web Development'} Case Study`,
        description: p.shortDescription || `${p.title} engineering case study by Syntax Studio.`,
        image: p.coverImage || '/images/og-projects.png',
        imageAlt: `${p.title} — ${p.category || 'Engineering'} Case Study Preview`,
        type: 'article',
      };
    }
    if (FALLBACK_PROJECTS[slug] && live?.status !== 404) {
      return FALLBACK_PROJECTS[slug];
    }
    return {
      title: 'Case Study Not Found',
      description: 'The requested project case study could not be found on Syntax Studio.',
      noindex: true,
    };
  }

  const serviceMatch = pathname.match(/^\/services\/([^/]+)$/);
  if (serviceMatch) {
    const slug = decodeURIComponent(serviceMatch[1]);
    const live = await fetchJsonWithTimeout(`${API_ORIGIN}/services`);
    if (Array.isArray(live?.data)) {
      const match = live.data.find(
        (s) => s?.enabled !== false && (toSlug(s.title) === slug || String(s.id) === slug || toSlug(s.code || '') === slug)
      );
      if (match) {
        const canonicalSlug = toSlug(match.title);
        const fallbackImg = FALLBACK_SERVICES[canonicalSlug]?.image || '/images/og-services.png';
        return {
          title: `${match.title} — Custom Web Development Service`,
          description: (
            match.shortDescription ||
            match.overview ||
            `${match.title} by Syntax Studio — custom website and full-stack application development.`
          ).slice(0, 158),
          image: match.coverImage || fallbackImg,
          imageAlt: `${match.title} — Syntax Studio Engineering Service`,
          type: 'website',
        };
      }
      return {
        title: 'Service Not Found',
        description: 'The requested engineering service module could not be found.',
        noindex: true,
      };
    }
    if (FALLBACK_SERVICES[slug]) {
      return FALLBACK_SERVICES[slug];
    }
    return {
      title: 'Service Not Found',
      description: 'The requested engineering service module could not be found.',
      noindex: true,
    };
  }

  const teamMatch = pathname.match(/^\/team\/([^/]+)$/);
  if (teamMatch) {
    const slug = decodeURIComponent(teamMatch[1]);
    const live = await fetchJsonWithTimeout(`${API_ORIGIN}/team/${encodeURIComponent(slug)}`);
    if (live?.data) {
      const m = live.data;
      return {
        title: `${m.name} — ${m.role}`,
        description: m.shortBio || `${m.name}, ${m.role} at Syntax Studio.`,
        image: m.profileImage || '/images/og-preview.png',
        imageAlt: `${m.name} — ${m.role} at Syntax Studio`,
        type: 'profile',
      };
    }
    if (FALLBACK_TEAM[slug] && live?.status !== 404) {
      return FALLBACK_TEAM[slug];
    }
    return {
      title: 'Founder Profile Not Found',
      description: 'The requested team profile could not be found on Syntax Studio.',
      noindex: true,
    };
  }

  const blogMatch = pathname.match(/^\/blog\/([^/]+)$/);
  if (blogMatch) {
    const slug = decodeURIComponent(blogMatch[1]);
    const live = await fetchJsonWithTimeout(`${API_ORIGIN}/blog/${encodeURIComponent(slug)}`);
    if (live?.data) {
      const post = live.data;
      const postSlug = post.slug || slug;
      return {
        title: post.title,
        description: post.excerpt || `${post.title} — engineering article from Syntax Studio.`,
        image: post.coverImage || FALLBACK_BLOG[postSlug]?.image || '/images/og-blog.png',
        imageAlt: `${post.title} — Syntax Studio Engineering Dispatch`,
        type: 'article',
      };
    }
    if (FALLBACK_BLOG[slug] && live?.status !== 404) {
      return FALLBACK_BLOG[slug];
    }
    return {
      title: 'Article Not Found',
      description: 'The requested engineering article could not be located on Syntax Studio.',
      noindex: true,
    };
  }

  return {
    title: '404 — Page Not Found',
    description: 'The requested page could not be found on Syntax Studio.',
    noindex: true,
  };
}

async function getIndexHtmlTemplate(req) {
  if (cachedTemplate) return cachedTemplate;

  const candidates = [
    path.resolve(process.cwd(), 'dist', 'index.html'),
    path.resolve(__dirname, '..', 'dist', 'index.html'),
    path.resolve(process.cwd(), 'index.html'),
    path.resolve(__dirname, '..', 'index.html'),
  ];

  for (const filePath of candidates) {
    try {
      if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath, 'utf8');
        if (content.includes('<!-- SEO_META_START -->')) {
          cachedTemplate = content;
          return cachedTemplate;
        }
      }
    } catch {
      // Try next candidate
    }
  }

  const host = req.headers['x-forwarded-host'] || req.headers.host || 'syntax-studio-sigma.vercel.app';
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const res = await fetch(`${proto}://${host}/index.html`, { signal: AbortSignal.timeout(3000) });
  if (!res.ok) {
    throw new Error(`Unable to load HTML template (${res.status})`);
  }
  const html = await res.text();
  cachedTemplate = html;
  return html;
}

function buildMetaBlock(pathname, meta) {
  const fullTitle = formatTitle(meta.title);
  const description = meta.description || STATIC_ROUTES['/'].description;
  const canonicalUrl = `${SITE_ORIGIN}${pathname}`;
  const robots = meta.noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large';
  const ogType = meta.type || 'website';
  const ogImage = toOgImageUrl(meta.image, '/images/og-preview.png');
  const ogImageAlt = meta.imageAlt || `${fullTitle} preview`;

  return [
    `    <!-- SEO_META_START -->`,
    `    <title>${escapeHtml(fullTitle)}</title>`,
    `    <meta name="description" content="${escapeHtml(description)}" />`,
    `    <meta name="robots" content="${escapeHtml(robots)}" />`,
    `    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
    ``,
    `    <!-- Open Graph / Meta -->`,
    `    <meta property="og:type" content="${escapeHtml(ogType)}" />`,
    `    <meta property="og:site_name" content="${escapeHtml(SITE_NAME)}" />`,
    `    <meta property="og:locale" content="en_US" />`,
    `    <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`,
    `    <meta property="og:title" content="${escapeHtml(fullTitle)}" />`,
    `    <meta property="og:description" content="${escapeHtml(description)}" />`,
    `    <meta property="og:image" content="${escapeHtml(ogImage)}" />`,
    `    <meta property="og:image:alt" content="${escapeHtml(ogImageAlt)}" />`,
    `    <meta property="og:image:width" content="1200" />`,
    `    <meta property="og:image:height" content="630" />`,
    ``,
    `    <!-- Twitter Card -->`,
    `    <meta name="twitter:card" content="summary_large_image" />`,
    `    <meta name="twitter:title" content="${escapeHtml(fullTitle)}" />`,
    `    <meta name="twitter:description" content="${escapeHtml(description)}" />`,
    `    <meta name="twitter:image" content="${escapeHtml(ogImage)}" />`,
    `    <meta name="twitter:image:alt" content="${escapeHtml(ogImageAlt)}" />`,
    `    <!-- SEO_META_END -->`,
  ].join('\n');
}

export default async function handler(req, res) {
  try {
    const rawParam = Array.isArray(req.query?.path) ? req.query.path[0] : req.query?.path;
    const rawUrl = rawParam || req.url || '/';
    const pathname = normalizePath(rawUrl);

    const [template, meta] = await Promise.all([
      getIndexHtmlTemplate(req),
      resolveRouteMeta(pathname),
    ]);

    const metaBlock = buildMetaBlock(pathname, meta);
    const renderedHtml = template.replace(
      /<!--\s*SEO_META_START\s*-->[\s\S]*?<!--\s*SEO_META_END\s*-->/,
      () => metaBlock
    );

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    if (pathname.startsWith('/admin')) {
      res.setHeader('Cache-Control', 'no-store');
    } else {
      res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=86400');
    }
    res.status(200).send(renderedHtml);
  } catch (err) {
    console.error('SEO HTML handler fallback:', err?.message || err);
    try {
      const fallbackHtml = await getIndexHtmlTemplate(req);
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.status(200).send(fallbackHtml);
    } catch {
      res.status(500).send('Internal Server Error');
    }
  }
}
