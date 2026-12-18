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
    title: 'Stitch Clothing — Multi-Seller Fashion E-Commerce Platform',
    category: 'E-commerce',
    year: '2026',
    author: 'Akshat Gupta',
    authorSlug: 'akshat-gupta',
    shortDescription:
      'Full-stack multi-seller clothing e-commerce platform built with Next.js, TypeScript, Express, and MongoDB featuring custom garment decal previews, OTP verification, seller portals, and admin workflows.',
    overview:
      'Stitch Clothing is a full-stack multi-seller fashion commerce platform built with Next.js, TypeScript, Tailwind CSS, Express.js, and MongoDB/Mongoose—spanning a consumer storefront, interactive apparel decal customization, dedicated seller dashboards, and a platform admin console.',
    problem:
      'Growing clothing labels and independent apparel sellers struggle to manage custom storefront experiences, multi-seller catalog ownership, promotional rules, shipping policies, and verified customer checkouts across fragmented tools.',
    solution:
      'Architected a unified multi-role e-commerce system pairing a Next.js storefront with a modular Express + MongoDB REST backend—delivering live garment customization, seller KYC/payout workflows, Firebase phone & Resend email OTP verification, and ImageKit media optimization.',
    results:
      'Delivered as a modular production web architecture covering buyer, seller, and admin workflows with automated Supertest and MongoDB Memory Server test coverage.',
    keyFeatures: [
      'Interactive garment customization studio (/customize) with live decal upload, scaling, and chest positioning controls',
      'Multi-seller marketplace portal featuring seller KYC onboarding, storefront profiles, wallet balances, and payout tracking',
      'Dual verification flow powered by Firebase phone OTP authentication and Resend transactional email tokens',
      'Consumer shopping experience with lookbook browsing, wishlists, slide-out cart drawer, loyalty points, and order timelines',
      'Executive admin console managing sellers, orders, promotions, shipping policies, tax/payment configs, and audit logs',
    ],
    technologies: ['Next.js', 'React', 'TypeScript', 'Node.js', 'Express.js', 'MongoDB', 'Tailwind CSS', 'Firebase', 'ImageKit', 'JWT'],
    image: 'https://ik.imagekit.io/x6oxacagoj/syntax-studio/projects/Screenshot_2026-09-28_182251_zn5CjdbXu.png',
    imageAlt: 'Stitch Clothing — Multi-Seller Fashion E-Commerce Platform Case Study Preview',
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
      'A centralized Career Management System enabling candidates to explore live openings across technical domains and submit applications, paired with an admin recruitment dashboard.',
    overview:
      'Lakshya Corporate Hub is a centralized recruitment and career management platform built to streamline job discovery and applicant tracking across Full Stack, Backend, Frontend, Freelancer, and custom corporate domains.',
    problem:
      'Managing recruitment across multiple technical roles with static pages and unstructured email submissions makes keeping vacancy counts accurate and tracking candidate stages error-prone.',
    solution:
      'Developed a React and Node.js Career Management System backed by MongoDB that pairs a candidate-facing jobs portal with an administrator console for dynamic domain creation, opening-count controls, applicant filtering, and status updates.',
    results:
      'Deployed to production at lakshyacorporatehub.in, unifying job availability publishing, domain configuration, and candidate application management in a single portal.',
    keyFeatures: [
      'Dynamic job domains (Full Stack, Backend, Frontend, Freelancer, and custom categories) with real-time opening counts',
      'Streamlined online candidate application portal linked directly to active hiring domains',
      'Admin-controlled job availability toggles and custom domain management',
      'Centralized application dashboard with filtering and recruitment status tracking',
      'Responsive UI built with React and Tailwind CSS for mobile and desktop applicants',
    ],
    technologies: ['React', 'Node.js', 'Express.js', 'MongoDB', 'Tailwind CSS', 'REST APIs'],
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
    title: 'GrowEasy — AI CSV Importer & CRM Schema Mapper',
    category: 'Web Application',
    year: '2025',
    author: 'Vasu Singhal',
    authorSlug: 'vasu-singhal',
    shortDescription:
      'Next.js web application powered by the Gemini API that automates CSV parsing, semantic header mapping, and schema validation for inconsistent lead spreadsheets up to 5MB.',
    overview:
      'GrowEasy AI CSV Importer automates CSV ingestion in Next.js using the Gemini API—inferring semantic mappings for lead spreadsheets from Facebook Ads, Google Ads, real estate CRMs, and manual sheets without brittle manual column templates.',
    problem:
      'Sales and operations teams routinely import lead CSV exports with inconsistent column names, irregular row layouts, and unnormalized fields, causing manual mapping bottlenecks and failed imports.',
    solution:
      'Built a Next.js full-stack application integrating Gemini AI semantic column mapping with validation checks so teams can upload CSV files up to 5MB, review inferred header mappings, and export clean CRM records.',
    results:
      'Replaces manual spreadsheet header-matching workflows with an automated AI-assisted import and validation pipeline for lead exports up to 5MB.',
    keyFeatures: [
      'Drag-and-drop CSV upload supporting exports up to 5MB from Facebook, Google Ads, real estate CRMs, and manual sheets',
      'AI-powered semantic column mapping via the Gemini API requiring zero hardcoded column templates',
      'Automatic normalization of irregular layouts and multi-variant lead columns (e.g., secondary phone numbers and CRM notes)',
      'Structured mapping preview and validation workflow producing clean CRM-ready records',
    ],
    technologies: ['Next.js', 'React', 'TypeScript', 'Gemini API', 'Node.js', 'Tailwind CSS', 'REST APIs'],
    image: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=1000&auto=format&fit=crop&q=80',
    imageAlt: 'GrowEasy — AI CSV Importer & CRM Schema Mapper Case Study Preview',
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
    readTime: '9 min read',
    tags: ['Databases', 'REST API', 'Performance', 'Redis'],
    excerpt:
      'A practical engineering guide to REST API database indexing, B-Tree compound indexes, Equality-Sort-Range ordering, keyset pagination, and write-amplification trade-offs.',
    content: [
      '## Introduction',
      'Every scalable backend API is bounded by how efficiently its storage engine retrieves, filters, and orders records. Regardless of how fast an Express.js or Node.js HTTP server parses JSON payloads, a single unindexed query scanning hundreds of thousands of rows or documents will saturate database CPU, exhaust connection pools, and create cascading tail-latency spikes across dependent endpoints.\n\nIn this technical dispatch, we examine practical database indexing strategies for high-throughput REST APIs—covering B-Tree index mechanics, compound index column ordering, query plan verification, cursor-based pagination, write-amplification trade-offs, and how to pair indexes cleanly with short-lived response caching.',
      '## What REST API Indexing Means',
      'In REST API design, indexing is the deliberate alignment between your HTTP query contract (filters, sort parameters, route lookups, and pagination cursors) and the physical data structures maintained by your database engine.\n\nWhen clients request filtered collections such as GET /api/orders?sellerId=sel_42&status=shipped&sort=-createdAt&limit=20 or GET /api/audit-logs?limit=50&cursor=..., each parameter implies an access path. Without an index matching those predicates and sort directions, the database falls back to an O(N) sequential scan instead of an O(log N) B-Tree lookup.',
      '## Database Indexing Fundamentals',
      '- Keys are stored in sorted order across balanced B-Tree or B+Tree branch and leaf pages, keeping lookup depth logarithmic across large datasets.\n- Range queries and ordered scans read neighboring keys sequentially along linked leaf pages.\n- In PostgreSQL, MVCC visibility still requires consulting the table heap unless all requested columns are covered directly inside the index (an Index-Only Scan).\n- In Cloud Firestore, every query requires an index; single-field indexes are automatic while multi-field filters with sorting or inequalities require composite definitions in firestore.indexes.json.',
      '## Single-Field and Compound Indexes',
      '### Single-Field Indexes',
      'Single-field indexes accelerate unique or equality route lookups such as slug resolution (`CREATE UNIQUE INDEX idx_blog_posts_slug ON blog_posts (slug);`).',
      '### Compound (Composite) Indexes and the ESR Rule',
      'Order columns in multi-predicate REST indexes using Equality – Sort – Range (ESR): equality columns first, sort keys matching requested direction next, and range inequalities last.\n\n```sql\nCREATE INDEX idx_orders_seller_status_created\nON orders (seller_id, status, created_at DESC);\n```\n\nBecause B-Tree prefixes evaluate left-to-right, this composite index supports `(seller_id)`, `(seller_id, status)`, and `(seller_id, status, created_at DESC)` without extra redundant single-column indexes.',
      '## Query Optimization',
      'Verify query shapes against execution plans using `EXPLAIN (ANALYZE, BUFFERS)` rather than assuming an index is chosen. Healthy plans show Index Scan or Index Only Scan, bounded shared buffer reads proportional to `LIMIT`, and no disk-based `Sort Method: external merge`. Avoid function calls around indexed columns (`LOWER(email)`), leading-wildcard `LIKE` patterns, and loading full collections into Node.js memory to sort.',
      '## Pagination Strategies',
      'Deep `LIMIT / OFFSET` pagination still reads and discards earlier rows on every call and drifts when records change mid-scroll. Replace deep offsets with keyset (cursor) pagination anchored on indexed boundary fields such as `WHERE (timestamp, id) < ($1, $2) ORDER BY timestamp DESC, id DESC LIMIT 50;` or Firestore `.orderBy().startAfter().limit()`.',
      '## Indexing Trade-Offs',
      'Every index introduces write amplification on `INSERT`, `UPDATE`, and `DELETE`, consumes disk space and RAM buffer cache, and adds planner/vacuum work. Maintain only indexes backed by verified production query shapes.',
      '## Practical Examples',
      'Use PostgreSQL covering indexes (`INCLUDE (slug, title, excerpt, author, read_time)`) on read-heavy feeds to satisfy summary cards directly from the index, and pair `orderBy` + `limit` + cursor boundaries on administrative Firestore endpoints (`auditLogs`, inquiries) to prevent unbounded collection scans.',
      '## Performance Considerations',
      'Combine database indexing with selective field projections, bounded maximum page limits validated at request boundaries, connection pooling, short-TTL server response caching (`Cache-Control: public, max-age=30, stale-while-revalidate=120`), and conditional `ETag` / `304 Not Modified` handling.',
      '## Conclusion',
      'Scalable REST APIs start with intentional data access design. Aligning API query contracts to ESR compound indexes, inspecting real query plans, adopting cursor pagination, and balancing read latency against write overhead keeps API performance predictable as data grows.',
    ].join('\n\n'),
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
    statusCode: 404,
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
    .map((l) => `<li><a href="${escapeHtml(l.href)}" style="color:#047857">${escapeHtml(l.label)}</a></li>`)
    .join('');

  return [
    `<!-- SSR_BODY_START --><div style="min-height:100vh;background:#F8FAF9;color:#0F172A;font-family:'Plus Jakarta Sans',system-ui,sans-serif;padding:24px;max-width:1120px;margin:0 auto">`,
    `<header style="border-bottom:1px solid #E2E8E5;padding-bottom:16px;margin-bottom:32px;display:flex;flex-wrap:wrap;gap:16px;justify-content:space-between;align-items:center">`,
    `<a href="/" style="color:#047857;font-weight:700;text-decoration:none">syntax.studio</a>`,
    `<nav aria-label="Main navigation" style="display:flex;flex-wrap:wrap;gap:16px">`,
    `<a href="/projects" style="color:#0F172A">Work</a>`,
    `<a href="/services" style="color:#0F172A">Services</a>`,
    `<a href="/about" style="color:#0F172A">About</a>`,
    `<a href="/team" style="color:#0F172A">Team</a>`,
    `<a href="/blog" style="color:#0F172A">Blog</a>`,
    `<a href="/contact" style="color:#047857;font-weight:600">Contact</a>`,
    `</nav></header>`,
    `<main>`,
    `<h1>${escapeHtml(heading)}</h1>`,
    intro ? `<p style="color:#475569;line-height:1.6">${escapeHtml(intro)}</p>` : '',
    sectionsHtml,
    extraLinks ? `<section><h2>Explore Related Pages</h2><ul>${extraLinks}</ul></section>` : '',
    `</main>`,
    `<footer style="border-top:1px solid #E2E8E5;margin-top:40px;padding-top:16px;display:flex;flex-wrap:wrap;gap:16px;font-size:14px">`,
    `<a href="/" style="color:#475569">Home</a>`,
    `<a href="/projects" style="color:#475569">Projects</a>`,
    `<a href="/services" style="color:#475569">Services</a>`,
    `<a href="/blog" style="color:#475569">Blog</a>`,
    `<a href="/about" style="color:#475569">About</a>`,
    `<a href="/team" style="color:#475569">Team</a>`,
    `<a href="/contact" style="color:#475569">Contact</a>`,
    `<a href="/privacy" style="color:#475569">Privacy Policy</a>`,
    `<a href="/terms" style="color:#475569">Terms &amp; Conditions</a>`,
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
          `<li><a href="/blog/${escapeHtml(b.slug)}" style="color:#5FC8C8">${escapeHtml(b.title)}</a> — ${escapeHtml(b.excerpt)} (${escapeHtml(b.author || 'Syntax Studio')}, ${escapeHtml(b.readTime || 'Technical Dispatch')})</li>`
      )
      .join('');
    return {
      ...base,
      structuredData: {
        '@context': 'https://schema.org',
        '@type': 'Blog',
        name: 'Syntax Studio Engineering Blog',
        description: base.description,
        url: `${SITE_ORIGIN}/blog`,
        publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_ORIGIN },
        blogPost: list.map((b) => ({
          '@type': 'BlogPosting',
          headline: b.title,
          url: `${SITE_ORIGIN}/blog/${b.slug}`,
        })),
      },
      bodyHtml: renderSsrShell({
        heading: 'Architectural Insights & Technical Notes',
        intro: `${base.description} Authored by Syntax Studio co-founders Akshat Gupta and Vasu Singhal, these technical dispatches cover database indexing, Equality-Sort-Range compound query design, REST API caching, concurrency safety, and defense-in-depth web security across React, Next.js, Node.js, PostgreSQL, and Cloud Firestore.`,
        sectionsHtml: `<section><h2>Engineering Topics Covered</h2><ul><li>Database Indexing &amp; Query Planning: B-Tree traversal, compound indexes, cursor pagination, and write-amplification trade-offs.</li><li>API Scalability &amp; Caching: Short-TTL read-through caching, conditional ETag responses, and route-aware rate limiting.</li><li>Security Engineering: Strict Content Security Policy, HttpOnly SameSite cookies, CSRF verification, and Zod schema validation.</li></ul></section><section><h2>Published Engineering Dispatches</h2><ul>${itemsHtml}</ul></section>`,
        links: [
          { href: '/projects', label: 'Explore Case Studies' },
          { href: '/services', label: 'Engineering Services' },
          { href: '/team', label: 'Meet the Founders' },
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

function renderMarkdownToSsrHtml(markdown = '') {
  return String(markdown || '')
    .split('\n\n')
    .map((block) => {
      const trimmed = block.trim();
      if (!trimmed) return '';
      if (trimmed.startsWith('### ')) {
        return `<h3>${escapeHtml(trimmed.slice(4))}</h3>`;
      }
      if (trimmed.startsWith('## ')) {
        return `<h2>${escapeHtml(trimmed.slice(3))}</h2>`;
      }
      if (trimmed.startsWith('# ')) {
        return `<h2>${escapeHtml(trimmed.slice(2))}</h2>`;
      }
      if (trimmed.startsWith('```')) {
        const cleanCode = trimmed.replace(/^```[a-z]*\n?/i, '').replace(/\n?```$/, '').trim();
        return `<pre style="background:#121821;padding:12px;border-radius:8px;overflow:auto"><code>${escapeHtml(cleanCode)}</code></pre>`;
      }
      const lines = trimmed.split('\n');
      if (lines.every((l) => /^\s*[-*]\s+/.test(l))) {
        return `<ul>${lines.map((l) => `<li>${escapeHtml(l.replace(/^\s*[-*]\s+/, ''))}</li>`).join('')}</ul>`;
      }
      return `<p style="color:#8A97A8;line-height:1.6">${escapeHtml(trimmed)}</p>`;
    })
    .filter(Boolean)
    .join('');
}

function buildBlogMetaAndHtml(post, slug) {
  const postSlug = post.slug || slug;
  const fallback = FALLBACK_BLOG[postSlug];
  const title = post.title;
  const description = truncateMeta(post.excerpt || `${post.title} — engineering article from Syntax Studio.`, 158);
  const bodyText = post.content || post.excerpt || '';
  const wordCount = String(bodyText).trim().split(/\s+/).filter(Boolean).length;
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
        articleSection: 'Systems & Backend Engineering',
        keywords: Array.isArray(post.tags) && post.tags.length > 0 ? post.tags.join(', ') : undefined,
        wordCount: wordCount || undefined,
        inLanguage: 'en-US',
        author: {
          '@type': 'Person',
          name: post.author || SITE_NAME,
          url: post.author === 'Vasu Singhal' ? `${SITE_ORIGIN}/team/vasu-singhal` : `${SITE_ORIGIN}/team/akshat-gupta`,
        },
        publisher: {
          '@type': 'Organization',
          name: SITE_NAME,
          url: SITE_ORIGIN,
          logo: { '@type': 'ImageObject', url: `${SITE_ORIGIN}/favicon-96x96.png` },
        },
        datePublished: post.createdAt || undefined,
        dateModified: post.updatedAt || post.createdAt || undefined,
        image: toOgImageUrl(ogImg),
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': `${SITE_ORIGIN}/blog/${postSlug}`,
        },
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
      sectionsHtml: bodyText ? `<article>${renderMarkdownToSsrHtml(bodyText)}</article>` : '',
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
      statusCode: 404,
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
        statusCode: 404,
      };
    }
    if (FALLBACK_SERVICES[slug]) {
      return buildServiceMetaAndHtml(FALLBACK_SERVICES[slug], slug);
    }
    return {
      title: 'Service Not Found',
      description: 'The requested engineering service module could not be found.',
      noindex: true,
      statusCode: 404,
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
      statusCode: 404,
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
      statusCode: 404,
    };
  }

  return {
    title: '404 — Page Not Found',
    description: 'The requested page could not be found on Syntax Studio.',
    noindex: true,
    statusCode: 404,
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

  const ALLOWED_TEMPLATE_HOSTS = new Set([
    'syntax-studio-sigma.vercel.app',
    'syntax-studio.vercel.app',
  ]);
  const candidateHost = String(req.headers['x-forwarded-host'] || req.headers.host || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const safeHost = ALLOWED_TEMPLATE_HOSTS.has(candidateHost)
    ? candidateHost
    : 'syntax-studio-sigma.vercel.app';
  const res = await fetch(`https://${safeHost}/index.html`, { signal: AbortSignal.timeout(3000) });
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
      ? `<!-- SSR_BODY_START --><div style="min-height:100vh;background:#F8FAF9;color:#0F172A;font-family:'Plus Jakarta Sans',system-ui,sans-serif;padding:24px;max-width:720px;margin:0 auto"><h1>${escapeHtml(meta.title || 'Page Not Available')}</h1><p style="color:#475569">${escapeHtml(meta.description || '')}</p><a href="/" style="color:#047857;font-weight:600">Return Home</a></div><!-- SSR_BODY_END -->`
      : meta.bodyHtml;

    if (bodyHtml && renderedHtml.includes('<!-- SSR_BODY_START -->')) {
      renderedHtml = renderedHtml.replace(
        /<!--\s*SSR_BODY_START\s*-->[\s\S]*?<!--\s*SSR_BODY_END\s*-->/,
        () => bodyHtml
      );
    }

    const statusCode = meta.statusCode || 200;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    if (statusCode === 404 || pathname.startsWith('/admin')) {
      res.setHeader('Cache-Control', 'no-store');
    } else {
      res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=86400');
    }
    res.status(statusCode).send(renderedHtml);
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
