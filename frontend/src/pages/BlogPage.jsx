import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  BookOpen,
  Search,
  Sparkles,
  Clock,
  Calendar,
  ArrowRight,
  User,
  Tag,
  Code2,
  Terminal,
  Cpu
} from 'lucide-react';
import { getBlogPosts } from '../api/client';
import SEO, { SITE_ORIGIN } from '../components/SEO';
import { Reveal, SpotlightCard, KineticText } from '../components/MotionPrimitives';
import { SNAPPY_SPRING } from '../motion/variants';

export default function BlogPage() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState('all');

  useEffect(() => {
    async function fetchPosts() {
      try {
        const data = await getBlogPosts();
        setPosts(data || []);
      } catch (err) {
        console.error('Failed to load blog posts:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchPosts();
    window.scrollTo(0, 0);
  }, []);

  // Collect all unique tags
  const allTags = useMemo(() => {
    const tagsSet = new Set();
    posts.forEach(p => {
      if (Array.isArray(p.tags)) {
        p.tags.forEach(t => tagsSet.add(t));
      }
    });
    return Array.from(tagsSet);
  }, [posts]);

  // Filter posts
  const filteredPosts = useMemo(() => {
    return posts.filter(post => {
      const matchesSearch =
        searchQuery === '' ||
        post.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        post.excerpt?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesTag =
        selectedTag === 'all' ||
        (Array.isArray(post.tags) && post.tags.includes(selectedTag));

      return matchesSearch && matchesTag;
    });
  }, [posts, searchQuery, selectedTag]);

  const blogSchema = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'Syntax Studio Engineering Blog',
    description:
      'Deep-dive articles on React architecture, Node.js APIs, Firebase security rules, performance optimization, and full-stack product engineering.',
    url: `${SITE_ORIGIN}/blog`,
    publisher: { '@type': 'Organization', name: 'Syntax Studio', url: SITE_ORIGIN },
    blogPost: filteredPosts.slice(0, 10).map((p) => ({
      '@type': 'BlogPosting',
      headline: p.title,
      url: `${SITE_ORIGIN}/blog/${p.slug}`,
      datePublished: p.createdAt || undefined,
    })),
  };

  return (
    <div className="relative pt-[116px] sm:pt-28 pb-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 overflow-x-clip">
      <SEO
        title="Engineering Dispatches & Tech Blog"
        description="Deep-dive articles on React architecture, Node.js APIs, Firebase security rules, performance optimization, and full-stack product engineering by Syntax Studio."
        path="/blog"
        image="/images/og-blog.png"
        imageAlt="Syntax Studio Engineering Blog — Architectural Insights & Technical Dispatches"
        structuredData={blogSchema}
      />
      {/* Ambient aurora glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none -z-10">
        <div className="aurora-glow absolute top-14 left-1/2 -translate-x-1/2 w-[320px] sm:w-[680px] h-[250px] rounded-full pointer-events-none" />
      </div>

      {/* Page Header */}
      <div className="max-w-4xl mb-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-2 text-xs font-mono mb-4 text-cyan">
          <BookOpen size={13} strokeWidth={1.75} aria-hidden="true" className="text-cyan motion-safe:animate-pulse" />
          <span>// Engineering Dispatches &amp; Architecture Notes</span>
        </div>
        <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-text leading-[1.1]">
          <KineticText
            text="Architectural Insights & Technical Notes"
            highlightWords={['Technical', 'Notes']}
            highlightClassName="gradient-text-cyan"
          />
        </h1>
        <p className="mt-4 text-base sm:text-lg text-muted max-w-3xl leading-relaxed">
          Deep-dives into scalable database indexing, compound query planning, high-throughput Node.js REST APIs, and production security engineering authored directly by Syntax Studio founders{' '}
          <Link to="/team/akshat-gupta" className="text-cyan hover:underline">Akshat Gupta</Link> and{' '}
          <Link to="/team/vasu-singhal" className="text-amber hover:underline">Vasu Singhal</Link>.
        </p>
        <p className="mt-3 text-sm text-muted/90 max-w-3xl leading-relaxed">
          Each published dispatch documents architectural trade-offs and database patterns applied across our client engagements—spanning React and Next.js storefronts, Express microservices, Cloud Firestore optimization, and PostgreSQL schema design. Looking for live implementations? Explore our{' '}
          <Link to="/projects" className="text-cyan hover:underline">production case studies</Link> or review our{' '}
          <Link to="/services" className="text-cyan hover:underline">engineering services</Link>.
        </p>
      </div>

      {/* Editorial Focus Pillars */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
        <Reveal delayMs={0}>
          <SpotlightCard accent="cyan" className="p-4 rounded-xl studio-card h-full">
            <div className="flex items-center gap-2 text-xs font-mono text-cyan mb-1.5">
              <Code2 size={14} strokeWidth={1.75} aria-hidden="true" />
              <span>Database &amp; Indexing</span>
            </div>
            <p className="text-xs text-muted leading-relaxed">
              B-Tree traversal, compound index key order (Equality–Sort–Range), cursor pagination, and query plan verification.
            </p>
          </SpotlightCard>
        </Reveal>
        <Reveal delayMs={70}>
          <SpotlightCard accent="amber" className="p-4 rounded-xl studio-card h-full">
            <div className="flex items-center gap-2 text-xs font-mono text-amber mb-1.5">
              <Cpu size={14} strokeWidth={1.75} aria-hidden="true" />
              <span>API Scalability &amp; Caching</span>
            </div>
            <p className="text-xs text-muted leading-relaxed">
              Short-TTL read-through caching, conditional ETag responses, bounded queries, and route-aware rate limiting.
            </p>
          </SpotlightCard>
        </Reveal>
        <Reveal delayMs={140}>
          <SpotlightCard accent="cyan" className="p-4 rounded-xl studio-card h-full">
            <div className="flex items-center gap-2 text-xs font-mono text-green mb-1.5">
              <Sparkles size={14} strokeWidth={1.75} aria-hidden="true" />
              <span>Defense-in-Depth Security</span>
            </div>
            <p className="text-xs text-muted leading-relaxed">
              Strict CSP headers, HttpOnly SameSite session controls, CSRF verification, and Zod schema validation.
            </p>
          </SpotlightCard>
        </Reveal>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center mb-10 pb-6 border-b border-border/60">
        {/* Search */}
        <div className="relative w-full sm:w-80">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search architectural topics..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-surface2/80 border border-border text-sm text-text placeholder-muted focus:outline-none focus:border-cyan focus:ring-1 focus:ring-cyan transition-all"
          />
        </div>

        {/* Tag Pills */}
        <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setSelectedTag('all')}
            className={`relative px-3 py-1.5 rounded-lg text-xs font-mono transition-colors ${
              selectedTag === 'all'
                ? 'text-ink font-semibold'
                : 'bg-surface2 text-muted hover:text-text border border-border/70'
            }`}
          >
            {selectedTag === 'all' && (
              <motion.span
                layoutId="blog-tag-pill"
                transition={SNAPPY_SPRING}
                className="absolute inset-0 rounded-lg bg-cyan"
              />
            )}
            <span className="relative z-10">All Articles</span>
          </button>
          {allTags.map((tag) => {
            const isTagActive = selectedTag === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(tag)}
                className={`relative px-3 py-1.5 rounded-lg text-xs font-mono transition-colors ${
                  isTagActive
                    ? 'text-ink font-semibold'
                    : 'bg-surface2 text-muted hover:text-text border border-border/70'
                }`}
              >
                {isTagActive && (
                  <motion.span
                    layoutId="blog-tag-pill"
                    transition={SNAPPY_SPRING}
                    className="absolute inset-0 rounded-lg bg-cyan"
                  />
                )}
                <span className="relative z-10">#{tag}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Articles Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {[1, 2].map((i) => (
            <div key={i} className="rounded-2xl border border-border bg-surface p-6 space-y-4 skeleton-shimmer">
              <div className="h-6 w-3/4 bg-surface2 rounded" />
              <div className="h-4 w-full bg-surface2 rounded" />
              <div className="h-4 w-5/6 bg-surface2 rounded" />
              <div className="h-10 w-24 bg-surface2 rounded mt-4" />
            </div>
          ))}
        </div>
      ) : filteredPosts.length === 0 ? (
        <div className="text-center py-20 border border-border/60 rounded-2xl bg-surface/50">
          <Terminal size={36} strokeWidth={1.75} aria-hidden="true" className="mx-auto text-muted mb-3 opacity-60" />
          <h2 className="font-display text-lg font-semibold text-text">No articles found</h2>
          <p className="text-xs font-mono text-muted mt-1">
            Try adjusting your search query or clear the selected tag filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {filteredPosts.map((post, idx) => {
            const words = post.content ? String(post.content).trim().split(/\s+/).filter(Boolean).length : 0;
            return (
              <Reveal key={post.id || post.slug} delayMs={(idx % 2) * 80}>
                <article
                  className="group rounded-2xl studio-card hover:border-cyan/50 transition-colors duration-300 p-6 sm:p-8 flex flex-col justify-between relative shadow-lg hover-lift h-full"
                >
                <div className="space-y-4">
                  {/* Meta details */}
                  <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-muted">
                    {post.author && (
                      <span className="flex items-center gap-1.5 text-cyan">
                        <User size={13} strokeWidth={1.75} aria-hidden="true" />
                        <span>{post.author}</span>
                      </span>
                    )}
                    {post.readTime && (
                      <span className="flex items-center gap-1">
                        <Clock size={13} strokeWidth={1.75} aria-hidden="true" />
                        <span>{post.readTime}</span>
                      </span>
                    )}
                    {post.createdAt && (
                      <span className="flex items-center gap-1">
                        <Calendar size={13} strokeWidth={1.75} aria-hidden="true" />
                        <span>{new Date(post.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                      </span>
                    )}
                    {words > 0 && (
                      <span className="px-2 py-0.5 rounded bg-surface2 border border-border/60 text-[10px]">
                        {words} words
                      </span>
                    )}
                  </div>

                  {/* Title */}
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-text group-hover:text-cyan transition-colors leading-tight">
                    <Link
                      viewTransition
                      to={`/blog/${post.slug}`}
                      className="block w-full focus:outline-none focus:underline"
                    >
                      {post.title}
                    </Link>
                  </h2>

                  {/* Excerpt */}
                  <p className="text-sm text-muted leading-relaxed">
                    {post.excerpt || (post.content ? post.content.slice(0, 220) : '')}
                  </p>

                  {/* Tags */}
                  {Array.isArray(post.tags) && post.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-2">
                      {post.tags.map((tag) => (
                        <span
                          key={tag}
                          className="text-[11px] font-mono px-2 py-0.5 rounded bg-surface3 border border-border/70 text-muted"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Read Action CTA */}
                <div className="mt-6 pt-4 border-t border-border/60 flex items-center justify-between">
                  <Link
                    viewTransition
                    to={`/blog/${post.slug}`}
                    className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-cyan hover:text-cyan/80 transition-colors"
                  >
                    <span>Read full article</span>
                    <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" className="arrow-nudge-icon" />
                  </Link>
                </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      )}
    </div>
  );
}
