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

function truncateMeta(text = '', maxLen = 158) {
  const cleaned = String(text || '').replace(/\s+/g, ' ').trim();
  if (!cleaned || cleaned.length <= maxLen) return cleaned;
  const sliced = cleaned.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  const base = lastSpace > Math.floor(maxLen * 0.6) ? sliced.slice(0, lastSpace) : sliced;
  return `${base.replace(/[.,;:\s-]+$/, '')}…`;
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

const FALLBACK_PROJECTS = {
  'project-stitch-clothing': {
    slug: 'project-stitch-clothing',
    title: 'Stitch - Redefining The Classic an Clothing Web App',
    category: 'E-commerce',
    year: '2026',
    author: 'Akshat Gupta',
    authorSlug: 'akshat-gupta',
    shortDescription:
      'A modern clothing e-commerce web application that allows users to explore, customize, and purchase clothing products through an interactive shopping experience.',
    overview:
      'Stitch is a modern clothing e-commerce platform designed to provide users with an interactive and personalized online shopping experience with 3D clothing visualization, product customization, secure user authentication, and a streamlined checkout process.',
    technologies: ['React', 'Node.js', 'Tailwind CSS', 'MongoDB', 'OTP-based verification', 'REST APIs'],
    image: 'https://ik.imagekit.io/x6oxacagoj/syntax-studio/projects/Screenshot_2026-09-28_182251_zn5CjdbXu.png',
    imageAlt: 'Stitch - Redefining The Classic an Clothing Web App — E-commerce Case Study Preview',
    type: 'article',
  },
  'lakshya-corporate-hub': {
    slug: 'lakshya-corporate-hub',
    title: 'Lakshya Corporate Hub',
    category: 'Web Application',
    year: '2026',
    author: 'Akshat Gupta',
    authorSlug: 'akshat-gupta',
    shortDescription:
      'A centralized Career Management System enabling candidates to explore job openings and submit applications with an admin recruitment dashboard.',
    overview:
      'The Career Management System simplifies recruitment across Full Stack, Backend, Frontend, Freelancer, and custom domains with real-time opening counts, candidate applications, filtering, and recruitment status tracking.',
    keyFeatures: [
      'Dynamic job domains and opening counts.',
      'Online candidate application form.',
      'Centralized application management.',
      'Admin-controlled job availability.',
      'Responsive and user-friendly interface.',
      'Application status tracking.',
    ],
    technologies: ['React', 'Node.js', 'MongoDB', 'Tailwind CSS'],
    image: 'https://ik.imagekit.io/x6oxacagoj/syntax-studio/projects/Screenshot_2026-12-01_171513_1796202653438_i7kTCBR-B.png',
    imageAlt: 'Lakshya Corporate Hub — Web Application Case Study Preview',
    type: 'article',
  },
  greencart: {
    slug: 'greencart',
    title: 'GreenCart — Direct Vendor E-Commerce Platform',
    category: 'E-commerce',
    year: '2025',
    author: 'Akshat Gupta',
    authorSlug: 'akshat-gupta',
    shortDescription:
      'Full-stack e-commerce marketplace enabling local produce and dairy vendors to sell directly online with custom storefronts and vendor dashboards.',
    overview:
      'GreenCart is an end-to-end digital marketplace tailored for local agricultural and dairy suppliers, bridging rural vendors and urban consumers through optimized routing, isolated vendor inventory controls, and instant order settlements.',
    problem:
      'Small agricultural vendors struggled with high intermediary margins (up to 35%) and lacked technical tools to manage dynamic inventory, bulk order processing, and rapid expiration dates on fresh produce.',
    solution:
      'Built a high-performance MERN architecture with dedicated multi-tenant vendor panels, real-time catalog syncing, role-based access control (RBAC), and customer-facing responsive storefronts.',
    results: 'Empowered 20+ beta vendors with 99.8% order accuracy and sub-120ms average API response latency under load.',
    keyFeatures: [
      'Multi-tenant vendor dashboard for dynamic stock and price updates',
      'Consumer mobile-first shopping portal with fast cart checkout',
      'Secure JWT-based authentication with role-based permissions',
      'Automated transactional notification engine for status updates',
      'Optimized database indexing cutting query response times by over 40%',
    ],
    technologies: ['React', 'Node.js', 'Express.js', 'Firebase', 'JWT', 'RBAC', 'Tailwind CSS', 'MongoDB'],
    image: 'https://ik.imagekit.io/x6oxacagoj/syntax-studio/projects/Screenshot_2026-09-29_192503_bRIiK0JtN.png',
    imageAlt: 'GreenCart — Direct Vendor E-Commerce Platform — E-commerce Case Study Preview',
    type: 'article',
  },
  'agora-debate': {
    slug: 'agora-debate',
    title: 'Agora — Debate & Community Hub',
    category: 'Web Application',
    year: '2025',
    author: 'Vasu Singhal',
    authorSlug: 'vasu-singhal',
    shortDescription:
      'Full-stack community portal for collegiate debate societies featuring live parliamentary timers, automated adjudications, and event scheduling.',
    overview:
      "Built for ABES Engineering College's premier debating society, Agora modernizes debate management with real-time motion announcements, speaker timers, and round pairings.",
    problem:
      'Organizers relied on ad-hoc spreadsheets and messaging channels, leading to delays between tournament rounds and inaccurate speaker scoring.',
    solution:
      'Delivered an interactive platform with Socket.io real-time synchronizers, automated tab room computation, and motion releases.',
    results: 'Powered 3 campus tournaments with 200+ active participants without a single scoring delay.',
    keyFeatures: [
      'Synchronized real-time tournament timers across participant screens',
      'Automated team pairing and bracket progression engine',
      'Secure adjudicator scorecards with bcrypt session authorization',
      'Archived motions database and speaker rankings leaderboards',
    ],
    technologies: ['React', 'Socket.io', 'Express.js', 'Framer Motion', 'Tailwind CSS'],
    image: 'https://ik.imagekit.io/x6oxacagoj/syntax-studio/projects/agora_logo-GIbUuYRT_ldLT82M7y.png',
    imageAlt: 'Agora — Debate & Community Hub — Web Application Case Study Preview',
    type: 'article',
  },
  'groweasy-ai-csv-importer': {
    slug: 'groweasy-ai-csv-importer',
    title: 'Grow-Easy',
    category: 'Business Website',
    year: '2025',
    author: 'Vasu Singhal',
    authorSlug: 'vasu-singhal',
    shortDescription:
      'GrowEasy AI CSV Importer is a Next.js web application powered by the Gemini API that automates CSV parsing, semantic header mapping, and schema validation.',
    overview:
      'GrowEasy AI CSV Importer automates CSV parsing, semantic header mapping, and strict schema validation using Next.js and the Gemini API so teams avoid brittle manual column-mapping workflows.',
    technologies: ['Next.js', 'Node.js', 'Express.js', 'MongoDB', 'API', 'Socket.io', 'JWT'],
    image: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=1000&auto=format&fit=crop&q=80',
    imageAlt: 'Grow-Easy — Business Website Case Study Preview',
    type: 'article',
  },
  'banking-ledger': {
    slug: 'banking-ledger',
    title: 'Atomic Banking Ledger & Transaction Engine',
    category: 'Systems & APIs',
    year: '2025',
    author: 'Vasu Singhal',
    authorSlug: 'vasu-singhal',
    shortDescription:
      'High-concurrency financial ledger engine ensuring strict write integrity, double-entry bookkeeping, and sub-millisecond audit trails.',
    overview:
      'A core financial service built for fintech applications that demand zero write-discrepancies, rigorous role validation, and immutable transaction audit logs.',
    problem:
      'Concurrent balance deductions in distributed web systems frequently suffer from race conditions, resulting in duplicate transfers or negative balances.',
    solution:
      'Constructed an atomic ledger pipeline enforcing double-entry invariants, pessimistic row locking during balance transitions, and signed event ledgers.',
    results: 'Processed 50,000 simulated concurrent transactions with zero anomalies and 100% audit log consistency.',
    keyFeatures: [
      'Double-entry bookkeeping engine where debits strictly balance credits',
      'Pessimistic concurrency control preventing balance overdraws',
      'Comprehensive audit trail recording actor, IP, timestamp, and signature',
      'Granular role-level access control (Viewer, Auditor, Teller, Admin)',
    ],
    technologies: ['Node.js', 'Express.js', 'PostgreSQL', 'JWT', 'REST APIs', 'Docker'],
    image: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=1000&auto=format&fit=crop&q=80',
    imageAlt: 'Atomic Banking Ledger & Transaction Engine — Systems & APIs Case Study Preview',
    type: 'article',
  },
};

const FALLBACK_SERVICES = {
  'full-stack-web-saas-engineering': {
    slug: 'full-stack-web-saas-engineering',
    title: 'Full-Stack Web & SaaS Engineering',
    shortDescription:
      'Custom, high-concurrency web platforms, SaaS applications, and reactive user interfaces built with React, Node.js, and cloud datastores.',
    overview:
      'We architect and engineer production-grade web applications from scratch. Combining algorithmic rigor with responsive UI design, we deliver fast, secure web platforms with sub-100ms API latency and day-1 repository ownership.',
    deliverables: [
      '100% hand-crafted React & Node.js production codebase',
      'Full-stack state management, auth, and database indexing',
      'Full private GitHub repository and IP transfer on Day 1',
      '14-Day post-launch warranty and deployment SLA',
    ],
    technologies: ['React', 'Node.js', 'Express', 'PostgreSQL', 'Tailwind CSS', 'Firebase'],
    typicalTimeline: '2 – 4 Weeks',
    image: '/images/og-service-fullstack.png',
    imageAlt: 'Full-Stack Web & SaaS Engineering — Syntax Studio Engineering Service',
    type: 'website',
  },
  'ongoing-performance-maintenance': {
    slug: 'ongoing-performance-maintenance',
    title: 'Ongoing Performance & Maintenance',
    shortDescription:
      'Continuous uptime monitoring, security patching, dependency upgrades, and iterative feature enhancements.',
    overview:
      'We partner with companies on ongoing retainers to guarantee 99.9% uptime, security updates, dependency upgrades, performance auditing, and rapid turnaround on new feature requests.',
    deliverables: [
      '24/7 uptime and error monitoring with automated alerts',
      'Monthly security reviews and dependency updates',
      'Guaranteed priority SLAs for urgent hotfixes',
      'Continuous performance auditing and database backups',
    ],
    technologies: ['Cloud Monitoring', 'GitHub Actions', 'Firebase Backups', 'Sentry'],
    typicalTimeline: 'Monthly Retainer',
    image: '/images/og-service-maintenance.png',
    imageAlt: 'Ongoing Performance & Maintenance — Syntax Studio Engineering Service',
    type: 'website',
  },
};

const FALLBACK_TEAM = {
  'akshat-gupta': {
    slug: 'akshat-gupta',
    name: 'Akshat Gupta',
    role: 'Co-Founder & Lead Backend Architect',
    shortBio:
      'Specialist in RESTful architecture, database indexing, and backend security. Solved 400+ DSA problems with an 8.9 CGPA.',
    bio:
      'Fourth-year B.Tech CSE student specializing in Data Science at Galgotias University (8.9 CGPA). Architect of high-throughput backend services, secure REST APIs, and database-driven systems.',
    image: 'https://ik.imagekit.io/x6oxacagoj/syntax-studio/team/20250918_175456_A2Glzxf-Q6.jpg',
    imageAlt: 'Akshat Gupta — Co-Founder & Lead Backend Architect at Syntax Studio',
    type: 'profile',
  },
  'vasu-singhal': {
    slug: 'vasu-singhal',
    name: 'Vasu Singhal',
    role: 'Co-Founder & Lead Full-Stack / UI-UX Engineer',
    shortBio:
      'Crafts animated, ultra-responsive web experiences with Next.js, Framer Motion, and resilient backend pipelines.',
    bio:
      'Full-stack developer studying Information Technology at ABES Engineering College (8.1 CGPA). Bridges aesthetic frontend design with resilient backend engines.',
    image: 'https://ik.imagekit.io/x6oxacagoj/syntax-studio/team/Vasu_GD0_UxlwH.jpg',
    imageAlt: 'Vasu Singhal — Co-Founder & Lead Full-Stack / UI-UX Engineer at Syntax Studio',
    type: 'profile',
  },
};

const FALLBACK_BLOG = {
  'rest-api-indexing-strategies-for-scale': {
    slug: 'rest-api-indexing-strategies-for-scale',
    title: 'Database Indexing & Schema Design for High-Throughput REST APIs',
    author: 'Akshat Gupta',
    readTime: '8 min read',
    excerpt:
      'Deep dive into query planning, compound indexes, and latency profiling that shaved 40% off response times.',
    content:
      'When designing REST endpoints, database schema decisions dictate your upper performance bound. We explore B-Tree indexing, covered queries, and when caching with Redis becomes essential.',
    image: '/images/og-blog-indexing.png',
    imageAlt: 'Database Indexing & Schema Design for High-Throughput REST APIs — Syntax Studio Engineering Dispatch',
    type: 'article',
  },
};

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

function renderSsrShell({ heading, intro, sectionsHtml = '', links = [] }) {
  const extraLinks = links
    .map((l) => `<li><a href="${escapeHtml(l.href)}" style="color:#5FC8C8">${escapeHtml(l.label)}</a></li>`)
    .join('');

  return [
    `<!-- SSR_BODY_START --><div style="min-height:100vh;background:#0B0F14;color:#E8EDF2;font-family:Inter,system-ui,sans-serif;padding:24px;max-width:1120px;margin:0 auto">`,
    `<header style="border-bottom:1px solid #26303F;padding-bottom:16px;margin-bottom:32px;display:flex;flex-wrap:wrap;gap:16px;justify-content:space-between;align-items:center">`,
    `<a href="/" style="color:#E8A33D;font-weight:700;text-decoration:none">syntax.studio</a>`,
    `<nav aria-label="Main navigation" style="display:flex;flex-wrap:wrap;gap:16px">`,
    `<a href="/projects" style="color:#E8EDF2">Work</a>`,
    `<a href="/services" style="color:#E8EDF2">Services</a>`,
    `<a href="/about" style="color:#E8EDF2">About</a>`,
    `<a href="/team" style="color:#E8EDF2">Team</a>`,
    `<a href="/blog" style="color:#E8EDF2">Blog</a>`,
    `<a href="/contact" style="color:#E8A33D">Contact</a>`,
    `</nav></header>`,
    `<main>`,
    `<h1>${escapeHtml(heading)}</h1>`,
    intro ? `<p style="color:#8A97A8;line-height:1.6">${escapeHtml(intro)}</p>` : '',
    sectionsHtml,
    extraLinks ? `<section><h2>Explore Related Pages</h2><ul>${extraLinks}</ul></section>` : '',
    `</main>`,
    `<footer style="border-top:1px solid #26303F;margin-top:40px;padding-top:16px;display:flex;flex-wrap:wrap;gap:16px;font-size:14px">`,
    `<a href="/" style="color:#8A97A8">Home</a>`,
    `<a href="/projects" style="color:#8A97A8">Projects</a>`,
    `<a href="/services" style="color:#8A97A8">Services</a>`,
    `<a href="/blog" style="color:#8A97A8">Blog</a>`,
    `<a href="/about" style="color:#8A97A8">About</a>`,
    `<a href="/team" style="color:#8A97A8">Team</a>`,
    `<a href="/contact" style="color:#8A97A8">Contact</a>`,
    `<a href="/privacy" style="color:#8A97A8">Privacy Policy</a>`,
    `<a href="/terms" style="color:#8A97A8">Terms &amp; Conditions</a>`,
    `</footer></div><!-- SSR_BODY_END -->`,
  ].join('');
}

function buildStaticRouteData(pathname) {
  const base = STATIC_ROUTES[pathname];
  if (pathname === '/projects') {
    const list = Object.values(FALLBACK_PROJECTS);
    const itemsHtml = list
      .map(
        (p) =>
          `<li><a href="/projects/${escapeHtml(p.slug)}" style="color:#5FC8C8">${escapeHtml(p.title)}</a> — ${escapeHtml(p.shortDescription)}</li>`
      )
      .join('');
    return {
      ...base,
      structuredData: {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'Projects & Case Studies — Syntax Studio',
        url: `${SITE_ORIGIN}/projects`,
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: list.map((p, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            url: `${SITE_ORIGIN}/projects/${p.slug}`,
            name: p.title,
          })),
        },
      },
      bodyHtml: renderSsrShell({
        heading: 'Selected Projects & Case Studies',
        intro: base.description,
        sectionsHtml: `<section><h2>Production Portfolio</h2><ul>${itemsHtml}</ul></section>`,
        links: [
          { href: '/services', label: 'Explore Engineering Services' },
          { href: '/contact', label: 'Start a Project' },
        ],
      }),
    };
  }

  if (pathname === '/services') {
    const list = Object.values(FALLBACK_SERVICES);
    const itemsHtml = list
      .map(
        (s) =>
          `<li><a href="/services/${escapeHtml(s.slug)}" style="color:#5FC8C8">${escapeHtml(s.title)}</a> — ${escapeHtml(s.shortDescription)}</li>`
      )
      .join('');
    return {
      ...base,
      structuredData: {
        '@context': 'https://schema.org',
        '@type': 'Service',
        serviceType: 'Full-Stack Web Development & Systems Architecture',
        provider: { '@type': 'Organization', name: SITE_NAME, url: SITE_ORIGIN },
      },
      bodyHtml: renderSsrShell({
        heading: 'Web Development Services, MERN Stack & Custom APIs',
        intro: base.description,
        sectionsHtml: `<section><h2>Specialized Engineering Modules</h2><ul>${itemsHtml}</ul></section>`,
        links: [
          { href: '/projects', label: 'View Production Case Studies' },
          { href: '/contact', label: 'Request a Technical Proposal' },
        ],
      }),
    };
  }

  if (pathname === '/blog') {
    const list = Object.values(FALLBACK_BLOG);
    const itemsHtml = list
      .map(
        (b) =>
          `<li><a href="/blog/${escapeHtml(b.slug)}" style="color:#5FC8C8">${escapeHtml(b.title)}</a> — ${escapeHtml(b.excerpt)}</li>`
      )
      .join('');
    return {
      ...base,
      structuredData: {
        '@context': 'https://schema.org',
        '@type': 'Blog',
        name: 'Syntax Studio Engineering Blog',
        url: `${SITE_ORIGIN}/blog`,
      },
      bodyHtml: renderSsrShell({
        heading: 'Architectural Insights & Technical Notes',
        intro: base.description,
        sectionsHtml: `<section><h2>Published Engineering Dispatches</h2><ul>${itemsHtml}</ul></section>`,
        links: [
          { href: '/projects', label: 'Explore Case Studies' },
          { href: '/services', label: 'Engineering Services' },
        ],
      }),
    };
  }

  if (pathname === '/team') {
    const list = Object.values(FALLBACK_TEAM);
    const itemsHtml = list
      .map(
        (m) =>
          `<li><a href="/team/${escapeHtml(m.slug)}" style="color:#5FC8C8">${escapeHtml(m.name)} — ${escapeHtml(m.role)}</a>: ${escapeHtml(m.shortBio)}</li>`
      )
      .join('');
    return {
      ...base,
      structuredData: {
        '@context': 'https://schema.org',
        '@type': 'AboutPage',
        name: 'Founders & Engineering Team — Syntax Studio',
        url: `${SITE_ORIGIN}/team`,
      },
      bodyHtml: renderSsrShell({
        heading: 'Meet the Founders & Core Engineers',
        intro: base.description,
        sectionsHtml: `<section><h2>Studio Founders</h2><ul>${itemsHtml}</ul></section>`,
        links: [
          { href: '/about', label: 'About Syntax Studio' },
          { href: '/contact', label: 'Book Technical Discovery' },
        ],
      }),
    };
  }

  if (pathname === '/about') {
    return {
      ...base,
      structuredData: {
        '@context': 'https://schema.org',
        '@type': 'AboutPage',
        name: 'About Syntax Studio',
        url: `${SITE_ORIGIN}/about`,
      },
      bodyHtml: renderSsrShell({
        heading: 'About Syntax Studio — Engineering Philosophy & Story',
        intro: base.description,
        sectionsHtml:
          '<section><h2>How We Engineer</h2><p style="color:#8A97A8">Syntax Studio was founded by Akshat Gupta and Vasu Singhal to deliver clean, hand-coded React, Next.js, Node.js, Firebase, and PostgreSQL platforms with direct founder communication, milestone billing, and 100% repository ownership.</p></section>',
        links: [
          { href: '/team/akshat-gupta', label: 'Akshat Gupta — Portfolio' },
          { href: '/team/vasu-singhal', label: 'Vasu Singhal — Portfolio' },
          { href: '/projects', label: 'Case Studies' },
          { href: '/services', label: 'Services' },
        ],
      }),
    };
  }

  if (pathname === '/contact') {
    return {
      ...base,
      structuredData: {
        '@context': 'https://schema.org',
        '@type': 'ContactPage',
        name: 'Start a Project & Contact — Syntax Studio',
        url: `${SITE_ORIGIN}/contact`,
      },
      bodyHtml: renderSsrShell({
        heading: "Let's Build Something Exceptional",
        intro: base.description,
        sectionsHtml:
          '<section><h2>Direct Founder Project Intake</h2><p style="color:#8A97A8">Submit your project scope, budget, and timeline for direct technical review by Akshat Gupta and Vasu Singhal within 24 hours.</p></section>',
        links: [
          { href: '/services', label: 'Estimate Project Cost & Scope' },
          { href: '/projects', label: 'Browse Case Studies' },
          { href: '/terms', label: 'Engagement Terms & Conditions' },
        ],
      }),
    };
  }

  if (pathname === '/privacy') {
    return {
      ...base,
      bodyHtml: renderSsrShell({
        heading: 'Privacy Policy',
        intro: base.description,
        sectionsHtml:
          '<section><h2>Data Collection & Security</h2><p style="color:#8A97A8">Syntax Studio collects only details voluntarily submitted in project inquiries and scope estimates, protected with TLS encryption, verification checks, and strict access control.</p></section>',
        links: [
          { href: '/terms', label: 'Terms & Conditions' },
          { href: '/contact', label: 'Contact Syntax Studio' },
        ],
      }),
    };
  }

  if (pathname === '/terms') {
    return {
      ...base,
      bodyHtml: renderSsrShell({
        heading: 'Terms & Conditions',
        intro: base.description,
        sectionsHtml:
          '<section><h2>Engagement Scope, Milestones & IP Transfer</h2><p style="color:#8A97A8">All projects follow mutually approved milestone schedules, include a 14-day post-launch warranty, and transfer 100% source code and intellectual property ownership upon final settlement.</p></section>',
        links: [
          { href: '/privacy', label: 'Privacy Policy' },
          { href: '/services', label: 'Services & Milestone Pricing' },
        ],
      }),
    };
  }

  return base;
}

function buildProjectMetaAndHtml(p, slug) {
  const canonicalSlug = p.slug || slug;
  const title = `${p.title} Case Study`;
  const description = truncateMeta(p.shortDescription || `${p.title} engineering case study by Syntax Studio.`, 158);
  const techList = Array.isArray(p.technologies) ? p.technologies : [];
  const featList = Array.isArray(p.keyFeatures) ? p.keyFeatures.filter((f) => !/^feature \d+$/i.test(String(f).trim())) : [];

  const sections = [
    p.overview ? `<section><h2>Project Overview</h2><p style="color:#8A97A8">${escapeHtml(p.overview)}</p></section>` : '',
    p.problem ? `<section><h2>The Problem</h2><p style="color:#8A97A8">${escapeHtml(p.problem)}</p></section>` : '',
    p.solution ? `<section><h2>The Solution</h2><p style="color:#8A97A8">${escapeHtml(p.solution)}</p></section>` : '',
    p.results ? `<section><h2>Measurable Impact</h2><p style="color:#8A97A8">${escapeHtml(p.results)}</p></section>` : '',
    featList.length > 0 ? `<section><h2>Key Technical Features</h2><ul>${featList.map((f) => `<li>${escapeHtml(f)}</li>`).join('')}</ul></section>` : '',
    techList.length > 0 ? `<section><h2>Technologies</h2><p style="color:#8A97A8">${escapeHtml(techList.join(', '))}</p></section>` : '',
  ].join('');

  const links = [
    { href: '/projects', label: 'All Projects & Case Studies' },
    { href: '/services', label: 'Engineering Services' },
    { href: '/contact', label: 'Build a Similar Project' },
  ];
  if (p.authorSlug) {
    links.push({ href: `/team/${p.authorSlug}`, label: `Lead Engineer: ${p.author || p.authorSlug}` });
  }

  return {
    title,
    description,
    image: p.coverImage || p.image || '/images/og-projects.png',
    imageAlt: p.imageAlt || `${p.title} — ${p.category || 'Engineering'} Case Study Preview`,
    type: 'article',
    structuredData: [
      {
        '@context': 'https://schema.org',
        '@type': 'CreativeWork',
        name: p.title,
        description: p.shortDescription || p.overview || description,
        author: { '@type': 'Organization', name: SITE_NAME, url: SITE_ORIGIN },
        image: toOgImageUrl(p.coverImage || p.image || '/images/og-projects.png'),
        url: `${SITE_ORIGIN}/projects/${canonicalSlug}`,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
          { '@type': 'ListItem', position: 2, name: 'Projects', item: `${SITE_ORIGIN}/projects` },
          { '@type': 'ListItem', position: 3, name: p.title, item: `${SITE_ORIGIN}/projects/${canonicalSlug}` },
        ],
      },
    ],
    bodyHtml: renderSsrShell({
      heading: p.title,
      intro: p.shortDescription || description,
      sectionsHtml: sections,
      links,
    }),
  };
}

function buildServiceMetaAndHtml(s, canonicalSlug) {
  const fallback = FALLBACK_SERVICES[canonicalSlug];
  const title = s.title;
  const description = truncateMeta(
    s.shortDescription || s.overview || `${s.title} by Syntax Studio — custom website and full-stack application development.`,
    158
  );
  const deliverables = Array.isArray(s.deliverables)
    ? s.deliverables.map((d) => (typeof d === 'string' ? d : d?.text)).filter(Boolean)
    : [];
  const techList = Array.isArray(s.technologies) ? s.technologies : [];

  const sections = [
    s.overview ? `<section><h2>Service Overview</h2><p style="color:#8A97A8">${escapeHtml(s.overview)}</p></section>` : '',
    deliverables.length > 0 ? `<section><h2>Deliverables</h2><ul>${deliverables.map((d) => `<li>${escapeHtml(d)}</li>`).join('')}</ul></section>` : '',
    techList.length > 0 ? `<section><h2>Production Technology Stack</h2><p style="color:#8A97A8">${escapeHtml(techList.join(', '))}</p></section>` : '',
  ].join('');

  return {
    title,
    description,
    image: s.coverImage || fallback?.image || '/images/og-services.png',
    imageAlt: `${s.title} — Syntax Studio Engineering Service`,
    type: 'website',
    structuredData: [
      {
        '@context': 'https://schema.org',
        '@type': 'Service',
        name: s.title,
        serviceType: s.title,
        description: s.overview || description,
        provider: { '@type': 'Organization', name: SITE_NAME, url: SITE_ORIGIN },
        url: `${SITE_ORIGIN}/services/${canonicalSlug}`,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
          { '@type': 'ListItem', position: 2, name: 'Services', item: `${SITE_ORIGIN}/services` },
          { '@type': 'ListItem', position: 3, name: s.title, item: `${SITE_ORIGIN}/services/${canonicalSlug}` },
        ],
      },
    ],
    bodyHtml: renderSsrShell({
      heading: s.title,
      intro: description,
      sectionsHtml: sections,
      links: [
        { href: '/services', label: 'All Engineering Services' },
        { href: '/projects', label: 'Related Case Studies' },
        { href: '/contact', label: `Request Quote for ${s.title}` },
      ],
    }),
  };
}

function buildTeamMetaAndHtml(m, slug) {
  const title = `${m.name} — ${m.role}`;
  const description = truncateMeta(m.shortBio || `${m.name}, ${m.role} at Syntax Studio.`, 158);
  const sections = m.bio
    ? `<section><h2>Engineering Biography</h2><p style="color:#8A97A8">${escapeHtml(m.bio)}</p></section>`
    : '';

  return {
    title,
    description,
    image: m.profileImage || m.image || '/images/og-preview.png',
    imageAlt: `${m.name} — ${m.role} at Syntax Studio`,
    type: 'profile',
    structuredData: {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: m.name,
      jobTitle: m.role,
      description: m.shortBio || m.bio || '',
      url: `${SITE_ORIGIN}/team/${m.slug || slug}`,
      worksFor: { '@type': 'Organization', name: SITE_NAME, url: SITE_ORIGIN },
    },
    bodyHtml: renderSsrShell({
      heading: `${m.name} — ${m.role}`,
      intro: m.shortBio || description,
      sectionsHtml: sections,
      links: [
        { href: '/team', label: 'Founders & Engineering Team' },
        { href: '/projects', label: 'Published Case Studies' },
        { href: '/contact', label: 'Start a Project' },
      ],
    }),
  };
}

function buildBlogMetaAndHtml(post, slug) {
  const postSlug = post.slug || slug;
  const fallback = FALLBACK_BLOG[postSlug];
  const title = post.title;
  const description = truncateMeta(post.excerpt || `${post.title} — engineering article from Syntax Studio.`, 158);
  const bodyText = post.content || post.excerpt || '';
  const ogImg = post.coverImage || fallback?.image || '/images/og-blog.png';

  return {
    title,
    description,
    image: ogImg,
    imageAlt: `${post.title} — Syntax Studio Engineering Dispatch`,
    type: 'article',
    structuredData: [
      {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: post.title,
        description: post.excerpt || description,
        author: { '@type': 'Person', name: post.author || SITE_NAME },
        publisher: {
          '@type': 'Organization',
          name: SITE_NAME,
          url: SITE_ORIGIN,
          logo: { '@type': 'ImageObject', url: `${SITE_ORIGIN}/favicon-96x96.png` },
        },
        datePublished: post.createdAt || undefined,
        dateModified: post.updatedAt || post.createdAt || undefined,
        image: toOgImageUrl(ogImg),
        mainEntityOfPage: `${SITE_ORIGIN}/blog/${postSlug}`,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
          { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE_ORIGIN}/blog` },
          { '@type': 'ListItem', position: 3, name: post.title, item: `${SITE_ORIGIN}/blog/${postSlug}` },
        ],
      },
    ],
    bodyHtml: renderSsrShell({
      heading: post.title,
      intro: post.excerpt || description,
      sectionsHtml: bodyText
        ? `<article><h2>Technical Dispatch</h2><p style="color:#8A97A8">${escapeHtml(bodyText)}</p></article>`
        : '',
      links: [
        { href: '/blog', label: 'All Engineering Dispatches' },
        { href: '/services', label: 'Explore Engineering Services' },
        { href: '/projects', label: 'View Production Case Studies' },
        { href: '/contact', label: 'Consult on this Architecture' },
      ],
    }),
  };
}

async function resolveRouteMeta(pathname) {
  if (STATIC_ROUTES[pathname]) {
    return buildStaticRouteData(pathname);
  }
  if (NOINDEX_ROUTES[pathname]) {
    return NOINDEX_ROUTES[pathname];
  }

  const projectMatch = pathname.match(/^\/projects\/([^/]+)$/);
  if (projectMatch) {
    const slug = decodeURIComponent(projectMatch[1]);
    const live = await fetchJsonWithTimeout(`${API_ORIGIN}/projects/${encodeURIComponent(slug)}`);
    if (live?.data) {
      return buildProjectMetaAndHtml(live.data, slug);
    }
    if (FALLBACK_PROJECTS[slug] && live?.status !== 404) {
      return buildProjectMetaAndHtml(FALLBACK_PROJECTS[slug], slug);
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
        return buildServiceMetaAndHtml(match, toSlug(match.title));
      }
      return {
        title: 'Service Not Found',
        description: 'The requested engineering service module could not be found.',
        noindex: true,
      };
    }
    if (FALLBACK_SERVICES[slug]) {
      return buildServiceMetaAndHtml(FALLBACK_SERVICES[slug], slug);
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
      return buildTeamMetaAndHtml(live.data, slug);
    }
    if (FALLBACK_TEAM[slug] && live?.status !== 404) {
      return buildTeamMetaAndHtml(FALLBACK_TEAM[slug], slug);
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
      return buildBlogMetaAndHtml(live.data, slug);
    }
    if (FALLBACK_BLOG[slug] && live?.status !== 404) {
      return buildBlogMetaAndHtml(FALLBACK_BLOG[slug], slug);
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
  const description = truncateMeta(meta.description || STATIC_ROUTES['/'].description, 158);
  const canonicalUrl = `${SITE_ORIGIN}${pathname}`;
  const robots = meta.noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large';
  const ogType = meta.type || 'website';
  const ogImage = toOgImageUrl(meta.image, '/images/og-preview.png');
  const ogImageAlt = meta.imageAlt || `${fullTitle} preview`;
  const jsonLdScript =
    meta.structuredData && !meta.noindex
      ? `    <script type="application/ld+json" data-seo-jsonld="true">${JSON.stringify(meta.structuredData).replace(/</g, '\\u003c')}</script>`
      : '';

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
    jsonLdScript,
    `    <!-- SEO_META_END -->`,
  ]
    .filter(Boolean)
    .join('\n');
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
    let renderedHtml = template.replace(
      /<!--\s*SEO_META_START\s*-->[\s\S]*?<!--\s*SEO_META_END\s*-->/,
      () => metaBlock
    );

    const bodyHtml = meta.noindex
      ? `<!-- SSR_BODY_START --><div style="min-height:100vh;background:#0B0F14;color:#E8EDF2;padding:24px"><h1>${escapeHtml(meta.title || 'Page Not Available')}</h1><p>${escapeHtml(meta.description || '')}</p><a href="/" style="color:#E8A33D">Return Home</a></div><!-- SSR_BODY_END -->`
      : meta.bodyHtml;

    if (bodyHtml && renderedHtml.includes('<!-- SSR_BODY_START -->')) {
      renderedHtml = renderedHtml.replace(
        /<!--\s*SSR_BODY_START\s*-->[\s\S]*?<!--\s*SSR_BODY_END\s*-->/,
        () => bodyHtml
      );
    }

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
