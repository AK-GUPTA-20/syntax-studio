import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { FirestoreService } from '../src/services/firestoreService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CANONICAL_ORIGIN = (process.env.SITE_URL || 'https://syntax-studio-sigma.vercel.app').replace(/\/+$/, '');
const OUTPUT_PATH = path.resolve(__dirname, '../../frontend/public/sitemap.xml');

const STATIC_ROUTES = [
  { path: '/', changefreq: 'weekly', priority: '1.00' },
  { path: '/projects', changefreq: 'weekly', priority: '0.90' },
  { path: '/services', changefreq: 'weekly', priority: '0.90' },
  { path: '/blog', changefreq: 'weekly', priority: '0.85' },
  { path: '/team', changefreq: 'monthly', priority: '0.85' },
  { path: '/about', changefreq: 'monthly', priority: '0.80' },
  { path: '/contact', changefreq: 'monthly', priority: '0.85' },
  { path: '/privacy', changefreq: 'yearly', priority: '0.40' },
  { path: '/terms', changefreq: 'yearly', priority: '0.40' },
];

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toIsoDate(value) {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().split('T')[0];
}

async function generateSitemap() {
  const urls = new Map();
  const today = new Date().toISOString().split('T')[0];

  for (const route of STATIC_ROUTES) {
    urls.set(route.path, { ...route, lastmod: today });
  }

  try {
    const projectService = new FirestoreService('projects');
    const teamService = new FirestoreService('team');
    const blogService = new FirestoreService('blogPosts');

    const [projects, team, blogPosts] = await Promise.all([
      projectService.getAll().catch(() => []),
      teamService.getAll().catch(() => []),
      blogService.getAll().catch(() => []),
    ]);

    for (const p of projects || []) {
      if (p?.slug) {
        const routePath = `/projects/${encodeURIComponent(p.slug)}`;
        urls.set(routePath, {
          path: routePath,
          changefreq: 'monthly',
          priority: p.featured ? '0.85' : '0.75',
          lastmod: toIsoDate(p.updatedAt || p.createdAt) || today,
        });
      }
    }

    for (const m of team || []) {
      if (m?.slug) {
        const routePath = `/team/${encodeURIComponent(m.slug)}`;
        urls.set(routePath, {
          path: routePath,
          changefreq: 'monthly',
          priority: '0.80',
          lastmod: toIsoDate(m.updatedAt || m.createdAt) || today,
        });
      }
    }

    for (const b of blogPosts || []) {
      if (b?.slug && b.published !== false) {
        const routePath = `/blog/${encodeURIComponent(b.slug)}`;
        urls.set(routePath, {
          path: routePath,
          changefreq: 'monthly',
          priority: '0.75',
          lastmod: toIsoDate(b.updatedAt || b.createdAt) || today,
        });
      }
    }
  } catch (err) {
    console.warn('⚠️  Falling back to static routes only:', err.message);
  }

  const xmlEntries = Array.from(urls.values())
    .map(
      (entry) => `  <url>\n    <loc>${escapeXml(`${CANONICAL_ORIGIN}${entry.path}`)}</loc>\n    <lastmod>${entry.lastmod}</lastmod>\n    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${entry.priority}</priority>\n  </url>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/sitemap/0.9">\n${xmlEntries}\n</urlset>\n`;

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, xml, 'utf8');
  console.log(`✅ Generated sitemap with ${urls.size} URLs at ${OUTPUT_PATH}`);
}

generateSitemap()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('❌ Failed to generate sitemap:', err);
    process.exit(1);
  });
