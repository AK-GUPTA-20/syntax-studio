import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  BookOpen,
  Search,
  Sparkles,
  Clock,
  Calendar,
  ArrowRight,
  User,
  Code2,
  Terminal,
  Cpu,
  X,
} from 'lucide-react';
import { getBlogPosts } from '../api/client';
import SEO, { SITE_ORIGIN } from '../components/SEO';
import { Reveal, KineticText } from '../components/MotionPrimitives';
import { SNAPPY_SPRING } from '../motion/variants';
import { Badge, Card, EmptyState, SkeletonCard } from '../components/ui';

export default function BlogPage() {
  const shouldReduceMotion = useReducedMotion();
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

  const allTags = useMemo(() => {
    const tagsSet = new Set();
    posts.forEach((p) => {
      if (Array.isArray(p.tags)) {
        p.tags.forEach((t) => tagsSet.add(t));
      }
    });
    return Array.from(tagsSet);
  }, [posts]);

  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        q === '' ||
        post.title?.toLowerCase().includes(q) ||
        post.excerpt?.toLowerCase().includes(q) ||
        (Array.isArray(post.tags) && post.tags.some((t) => t.toLowerCase().includes(q)));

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

      <div className="absolute inset-0 overflow-hidden pointer-events-none -z-10">
        <div className="aurora-glow absolute top-14 left-1/2 -translate-x-1/2 w-[320px] sm:w-[680px] h-[250px] rounded-full pointer-events-none" />
      </div>

      {/* Page Header */}
      <div className="max-w-4xl mb-10">
        <Badge
          variant="emerald"
          mono
          size="md"
          icon={<BookOpen className="w-3.5 h-3.5" />}
          className="mb-4"
        >
          // Engineering Dispatches &amp; Architecture Notes
        </Badge>
        <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-ink leading-[1.1]">
          <KineticText
            text="Architectural Insights & Technical Notes"
            highlightWords={['Technical', 'Notes']}
            highlightClassName="gradient-text-emerald"
          />
        </h1>
        <p className="mt-4 text-base sm:text-lg text-ink-muted max-w-3xl leading-relaxed">
          Deep-dives into scalable database indexing, compound query planning, high-throughput Node.js REST APIs, and production security engineering authored directly by Syntax Studio founders{' '}
          <Link to="/team/akshat-gupta" className="text-emerald-700 font-semibold hover:underline">
            Akshat Gupta
          </Link>{' '}
          and{' '}
          <Link to="/team/vasu-singhal" className="text-teal-700 font-semibold hover:underline">
            Vasu Singhal
          </Link>
          .
        </p>
        <p className="mt-3 text-sm text-ink-muted max-w-3xl leading-relaxed">
          Each published dispatch documents architectural trade-offs and database patterns applied across our client engagements—spanning React and Next.js storefronts, Express microservices, Cloud Firestore optimization, and PostgreSQL schema design. Looking for live implementations? Explore our{' '}
          <Link to="/projects" className="text-emerald-700 font-medium hover:underline">
            production case studies
          </Link>{' '}
          or review our{' '}
          <Link to="/services" className="text-emerald-700 font-medium hover:underline">
            engineering services
          </Link>
          .
        </p>
      </div>

      {/* Editorial Focus Pillars */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
        <Reveal delayMs={0}>
          <Card variant="interactive" padding="md" className="h-full">
            <div className="flex items-center gap-2 text-xs font-mono text-emerald-800 font-semibold mb-1.5">
              <Code2 className="w-4 h-4" aria-hidden="true" />
              <span>Database &amp; Indexing</span>
            </div>
            <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
              B-Tree traversal, compound index key order (Equality–Sort–Range), cursor pagination, and query plan verification.
            </p>
          </Card>
        </Reveal>
        <Reveal delayMs={70}>
          <Card variant="interactive" padding="md" className="h-full">
            <div className="flex items-center gap-2 text-xs font-mono text-teal-700 font-semibold mb-1.5">
              <Cpu className="w-4 h-4" aria-hidden="true" />
              <span>API Scalability &amp; Caching</span>
            </div>
            <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
              Short-TTL read-through caching, conditional ETag responses, bounded queries, and route-aware rate limiting.
            </p>
          </Card>
        </Reveal>
        <Reveal delayMs={140}>
          <Card variant="interactive" padding="md" className="h-full">
            <div className="flex items-center gap-2 text-xs font-mono text-emerald-800 font-semibold mb-1.5">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Defense-in-Depth Security</span>
            </div>
            <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
              Strict CSP headers, HttpOnly SameSite session controls, CSRF verification, and Zod schema validation.
            </p>
          </Card>
        </Reveal>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center mb-10 pb-6 border-b border-border">
        <div className="relative w-full sm:w-80">
          <Search
            className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-subtle pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search architectural topics"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search architectural topics..."
            className="w-full pl-10 pr-8 py-2.5 rounded-xl bg-surface border border-border text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:border-emerald-600 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="Clear search query"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Tag Pills */}
        <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto" role="group" aria-label="Filter articles by topic">
          <button
            type="button"
            aria-pressed={selectedTag === 'all'}
            onClick={() => setSelectedTag('all')}
            className={`relative px-3 py-1.5 rounded-lg text-xs font-mono transition-colors border ${
              selectedTag === 'all'
                ? 'border-emerald-700 text-white dark:border-[#5FC8C8] dark:text-[#0B0F14] font-semibold'
                : 'bg-surface text-ink-muted hover:text-ink border-border'
            }`}
          >
            {selectedTag === 'all' && (
              <motion.span
                layoutId="blog-tag-pill"
                transition={shouldReduceMotion ? { duration: 0 } : SNAPPY_SPRING}
                className="absolute inset-0 rounded-lg bg-emerald-700 dark:bg-[#5FC8C8]"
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
                aria-pressed={isTagActive}
                onClick={() => setSelectedTag(tag)}
                className={`relative px-3 py-1.5 rounded-lg text-xs font-mono transition-colors border ${
                  isTagActive
                    ? 'border-emerald-700 text-white dark:border-[#5FC8C8] dark:text-[#0B0F14] font-semibold'
                    : 'bg-surface text-ink-muted hover:text-ink border-border'
                }`}
              >
                {isTagActive && (
                  <motion.span
                    layoutId="blog-tag-pill"
                    transition={shouldReduceMotion ? { duration: 0 } : SNAPPY_SPRING}
                    className="absolute inset-0 rounded-lg bg-emerald-700 dark:bg-[#5FC8C8]"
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
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : filteredPosts.length === 0 ? (
        <EmptyState
          icon={Terminal}
          title="No articles found"
          description="Try adjusting your search query or clear the selected tag filter."
          action={
            searchQuery || selectedTag !== 'all'
              ? {
                  label: 'Reset Filters',
                  onClick: () => {
                    setSearchQuery('');
                    setSelectedTag('all');
                  },
                }
              : null
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {filteredPosts.map((post, idx) => {
            const words = post.content
              ? String(post.content).trim().split(/\s+/).filter(Boolean).length
              : 0;
            const computedReadTime =
              post.readTime || (words > 0 ? `${Math.max(1, Math.ceil(words / 220))} min read` : null);
            return (
              <Reveal key={post.id || post.slug} delayMs={(idx % 2) * 80}>
                <Card
                  as="article"
                  variant="interactive"
                  className="group p-6 sm:p-8 flex flex-col justify-between h-full"
                >
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-ink-muted">
                      {post.author && (
                        <span className="flex items-center gap-1.5 text-emerald-800 font-semibold">
                          <User className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{post.author}</span>
                        </span>
                      )}
                      {computedReadTime && (
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{computedReadTime}</span>
                        </span>
                      )}
                      {post.createdAt && (
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {new Date(post.createdAt).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </span>
                        </span>
                      )}
                      {words > 0 && (
                        <Badge variant="neutral" mono size="sm">
                          {words} words
                        </Badge>
                      )}
                    </div>

                    <h2 className="font-display text-xl sm:text-2xl font-bold text-ink group-hover:text-emerald-700 transition-colors leading-tight">
                      <Link
                        viewTransition
                        to={`/blog/${post.slug}`}
                        className="block w-full focus-visible:underline"
                      >
                        {post.title}
                      </Link>
                    </h2>

                    <p className="text-sm text-ink-muted leading-relaxed">
                      {post.excerpt || (post.content ? post.content.slice(0, 220) : '')}
                    </p>

                    {Array.isArray(post.tags) && post.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-2">
                        {post.tags.map((tag) => (
                          <span
                            key={tag}
                            className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-canvas-subtle border border-border text-ink-muted"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-6 pt-4 border-t border-border flex items-center justify-between">
                    <Link
                      viewTransition
                      to={`/blog/${post.slug}`}
                      className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-emerald-700 hover:text-emerald-800 transition-colors"
                    >
                      <span>Read full article</span>
                      <ArrowRight
                        className="w-3.5 h-3.5 arrow-nudge-icon"
                        aria-hidden="true"
                      />
                    </Link>
                  </div>
                </Card>
              </Reveal>
            );
          })}
        </div>
      )}
    </div>
  );
}
