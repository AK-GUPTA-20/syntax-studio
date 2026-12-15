import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  Calendar,
  User,
  Share2,
  Check,
  BookOpen,
  ArrowRight,
  Terminal,
  Sparkles,
  ShieldCheck
} from 'lucide-react';
import { getBlogPostBySlug, getBlogPosts } from '../api/client';
import SEO, { SITE_ORIGIN } from '../components/SEO';
import { BLOG_OG_IMAGES } from '../utils/seoHelpers';
import { Reveal, KineticText } from '../components/MotionPrimitives';

function renderInlineMarkdown(text = '') {
  const parts = String(text).split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-text">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-surface2 border border-border/70 font-mono text-[0.85em] text-cyan"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

export default function BlogPostDetailPage() {
  const { slug } = useParams();
  const [post, setPost] = useState(null);
  const [relatedPosts, setRelatedPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedShare, setCopiedShare] = useState(false);

  useEffect(() => {
    async function loadPost() {
      setLoading(true);
      try {
        const [postData, allPosts] = await Promise.all([
          getBlogPostBySlug(slug),
          getBlogPosts()
        ]);
        setPost(postData);
        setRelatedPosts((allPosts || []).filter(p => p.slug !== slug).slice(0, 2));
      } catch (err) {
        console.error('Failed to load article:', err);
      } finally {
        setLoading(false);
      }
    }
    loadPost();
    window.scrollTo(0, 0);
  }, [slug]);

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2500);
  };

  if (loading) {
    return (
      <div className="pt-[116px] sm:pt-28 pb-24 max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="h-4 w-32 bg-surface2 rounded skeleton-shimmer" />
        <div className="h-12 w-3/4 bg-surface2 rounded skeleton-shimmer" />
        <div className="h-4 w-1/2 bg-surface2 rounded skeleton-shimmer" />
        <div className="h-64 bg-surface2 rounded-xl mt-8 skeleton-shimmer" />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="pt-[116px] sm:pt-32 pb-28 max-w-xl mx-auto px-4 text-center space-y-4">
        <SEO
          title="Article Not Found"
          description="The requested engineering article could not be located on Syntax Studio."
          path={`/blog/${slug}`}
          noindex
        />
        <Terminal size={40} className="mx-auto text-amber opacity-70" />
        <h1 className="font-display text-2xl font-bold text-text">Article Not Found</h1>
        <p className="text-sm text-muted">The requested engineering dispatch could not be located on this server.</p>
        <Link
          to="/blog"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-surface2 border border-border text-xs font-mono text-cyan hover:border-cyan transition-all"
        >
          <ArrowLeft size={14} />
          <span>return_to_blog()</span>
        </Link>
      </div>
    );
  }

  const articleSlug = post.slug || slug;
  const wordCount = String(post.content || '').trim().split(/\s+/).filter(Boolean).length;
  const articleSchema = [
    {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: post.title,
      description: post.excerpt || '',
      articleSection: 'Systems & Backend Engineering',
      keywords: Array.isArray(post.tags) && post.tags.length > 0 ? post.tags.join(', ') : undefined,
      wordCount: wordCount || undefined,
      inLanguage: 'en-US',
      author: {
        '@type': 'Person',
        name: post.author || 'Syntax Studio',
        url: post.author === 'Vasu Singhal' ? `${SITE_ORIGIN}/team/vasu-singhal` : `${SITE_ORIGIN}/team/akshat-gupta`,
      },
      publisher: {
        '@type': 'Organization',
        name: 'Syntax Studio',
        url: SITE_ORIGIN,
        logo: { '@type': 'ImageObject', url: `${SITE_ORIGIN}/favicon-96x96.png` },
      },
      datePublished: post.createdAt || undefined,
      dateModified: post.updatedAt || post.createdAt || undefined,
      image: post.coverImage || `${SITE_ORIGIN}${BLOG_OG_IMAGES[articleSlug] || '/images/og-blog.png'}`,
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': `${SITE_ORIGIN}/blog/${articleSlug}`,
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE_ORIGIN}/blog` },
        { '@type': 'ListItem', position: 3, name: post.title, item: `${SITE_ORIGIN}/blog/${articleSlug}` },
      ],
    },
  ];

  return (
    <div className="relative pt-[116px] sm:pt-28 pb-24 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 overflow-x-clip">
      <div
        aria-hidden="true"
        className="aurora-glow absolute top-14 left-1/2 -translate-x-1/2 w-[320px] sm:w-[640px] h-[220px] rounded-full pointer-events-none -z-10"
      />
      <SEO
        title={post.title}
        description={post.excerpt || `${post.title} — engineering article from Syntax Studio.`}
        path={`/blog/${post.slug || slug}`}
        image={post.coverImage || BLOG_OG_IMAGES[post.slug || slug] || '/images/og-blog.png'}
        imageAlt={`${post.title} — Syntax Studio Engineering Dispatch`}
        type="article"
        structuredData={articleSchema}
      />
      {/* Back button */}
      <div className="mb-8">
        <Link
          to="/blog"
          className="inline-flex items-center gap-2 text-xs font-mono text-muted hover:text-cyan transition-colors"
        >
          <ArrowLeft size={14} />
          <span>cd ../blog</span>
        </Link>
      </div>

      {/* Article Header */}
      <header className="space-y-6 mb-12 pb-8 border-b border-border/70">
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-muted">
          {post.author && (
            <span className="flex items-center gap-1.5 text-cyan font-semibold">
              <User size={14} />
              <span>{post.author}</span>
            </span>
          )}
          {post.readTime && (
            <span className="flex items-center gap-1">
              <Clock size={14} />
              <span>{post.readTime}</span>
            </span>
          )}
          {post.createdAt && (
            <span className="flex items-center gap-1">
              <Calendar size={14} />
              <span>{new Date(post.createdAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</span>
            </span>
          )}
        </div>

        <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-text leading-[1.15]">
          <KineticText text={post.title} />
        </h1>

        {post.excerpt && (
          <p className="text-base sm:text-lg text-muted leading-relaxed font-sans">
            {post.excerpt}
          </p>
        )}

        {/* Share Button & Tags */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-4">
          <div className="flex flex-wrap gap-1.5">
            {Array.isArray(post.tags) && post.tags.map((tag) => (
              <span
                key={tag}
                className="text-xs font-mono px-2.5 py-1 rounded-md bg-surface2 border border-border text-cyan"
              >
                #{tag}
              </span>
            ))}
          </div>

          <button
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-surface2 text-xs font-mono text-muted hover:text-text hover:border-cyan transition-all"
          >
            {copiedShare ? (
              <>
                <Check size={13} className="text-green" />
                <span className="text-green">link_copied!</span>
              </>
            ) : (
              <>
                <Share2 size={13} />
                <span>share_dispatch()</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Article Body Content */}
      <article className="prose prose-invert max-w-none text-text/90 font-sans leading-relaxed space-y-6">
        {post.content.split('\n\n').map((block, idx) => {
          const trimmed = block.trim();
          if (!trimmed) return null;

          if (trimmed.startsWith('### ')) {
            return (
              <h3 key={idx} className="font-display text-xl font-bold text-text pt-4 pb-1 border-b border-border/50">
                {trimmed.replace('### ', '')}
              </h3>
            );
          }
          if (trimmed.startsWith('## ')) {
            return (
              <h2 key={idx} className="font-display text-2xl font-bold text-cyan pt-6 pb-2">
                {trimmed.replace('## ', '')}
              </h2>
            );
          }
          if (trimmed.startsWith('# ')) {
            return (
              <h2 key={idx} className="font-display text-3xl font-bold text-amber pt-6 pb-2">
                {trimmed.replace('# ', '')}
              </h2>
            );
          }
          if (trimmed.startsWith('```')) {
            const cleanCode = trimmed.replace(/^```[a-z]*\n?/i, '').replace(/\n?```$/, '').trim();
            return (
              <div key={idx} className="my-6 rounded-xl bg-ink border border-border/80 p-4 font-mono text-xs overflow-x-auto text-green">
                <pre>{cleanCode}</pre>
              </div>
            );
          }

          const lines = trimmed.split('\n');
          if (lines.every((line) => /^\s*[-*]\s+/.test(line))) {
            return (
              <ul key={idx} className="list-disc pl-6 space-y-2 text-sm sm:text-base text-muted/95 leading-relaxed">
                {lines.map((line, liIdx) => (
                  <li key={liIdx}>{renderInlineMarkdown(line.replace(/^\s*[-*]\s+/, ''))}</li>
                ))}
              </ul>
            );
          }

          return (
            <p key={idx} className="text-sm sm:text-base text-muted/90 leading-relaxed">
              {renderInlineMarkdown(trimmed)}
            </p>
          );
        })}
      </article>

      {/* Author Card Footer */}
      <div className="mt-16 p-6 sm:p-8 rounded-2xl border border-border/80 bg-surface2/60 backdrop-blur-md flex flex-col sm:flex-row items-center sm:items-start gap-6">
        <div className="w-16 h-16 rounded-full bg-cyan/20 border border-cyan/40 flex items-center justify-center text-cyan shrink-0 font-display font-bold text-xl">
          {post.author ? post.author.split(' ').map(n => n[0]).join('') : 'SS'}
        </div>
        <div className="space-y-2 text-center sm:text-left">
          <div className="font-display font-bold text-lg text-text">
            Written by {post.author || 'Syntax Studio Engineer'}
          </div>
          <p className="text-xs text-muted leading-relaxed max-w-xl">
            Co-Founder & Lead Systems Engineer at Syntax Studio. Crafts fault-tolerant digital architectures, high-concurrency APIs, and bespoke software systems for fast-growing companies.
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-4">
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-amber hover:text-amber/80 transition-colors"
            >
              <span>Consult on this architecture</span>
              <ArrowRight size={13} />
            </Link>
            <Link
              to="/services"
              className="inline-flex items-center gap-1.5 text-xs font-mono text-cyan hover:underline"
            >
              <span>Explore Engineering Services</span>
              <ArrowRight size={13} />
            </Link>
            <Link
              to="/projects"
              className="inline-flex items-center gap-1.5 text-xs font-mono text-muted hover:text-text"
            >
              <span>View Production Case Studies →</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Related Articles */}
      {relatedPosts.length > 0 && (
        <Reveal as="section" className="mt-16 pt-12 border-t border-border/70">
          <h2 className="font-display text-xl font-bold text-text mb-6">
            More Engineering Dispatches
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {relatedPosts.map((related) => (
              <Link
                key={related.id || related.slug}
                viewTransition
                to={`/blog/${related.slug}`}
                className="group p-5 rounded-xl studio-card hover:border-cyan/50 transition-all space-y-2 block hover-lift"
              >
                <div className="text-xs font-mono text-cyan">#{related.tags?.[0] || 'engineering'}</div>
                <h3 className="font-display font-semibold text-base text-text group-hover:text-cyan transition-colors">
                  {related.title}
                </h3>
                <p className="text-xs text-muted line-clamp-2">
                  {related.excerpt}
                </p>
              </Link>
            ))}
          </div>
        </Reveal>
      )}
    </div>
  );
}
