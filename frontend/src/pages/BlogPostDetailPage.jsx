import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Clock,
  Calendar,
  User,
  Share2,
  Check,
  ArrowRight,
  Terminal,
} from 'lucide-react';
import { getBlogPostBySlug, getBlogPosts } from '../api/client';
import { toTrustedHtml } from '../utils/richTextSanitizer';
import { sanitizeUrl, SafeExternalLink } from '../utils/security';
import SEO, { SITE_ORIGIN } from '../components/SEO';
import { BLOG_OG_IMAGES, optimizeImageUrl } from '../utils/seoHelpers';
import { Reveal, KineticText } from '../components/MotionPrimitives';
import { Badge, Breadcrumbs, Button, Card, EmptyState, SkeletonText } from '../components/ui';

function renderInlineMarkdown(text = '') {
  const parts = String(text).split(/(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const safeHref = sanitizeUrl(linkMatch[2], '');
      if (!safeHref || safeHref === '#') {
        return <span key={idx}>{linkMatch[1]}</span>;
      }
      if (safeHref.startsWith('/')) {
        return (
          <Link key={idx} viewTransition to={safeHref} className="text-emerald-700 dark:text-[#5FC8C8] underline font-medium">
            {linkMatch[1]}
          </Link>
        );
      }
      return (
        <SafeExternalLink key={idx} href={safeHref} className="text-emerald-700 dark:text-[#5FC8C8] underline font-medium">
          {linkMatch[1]}
        </SafeExternalLink>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-ink">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={idx}>{part.slice(1, -1)}</em>;
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 dark:bg-[#1A2230] dark:border-[#26303F] font-mono text-[0.85em] text-emerald-900 dark:text-[#5FC8C8]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

function isHtmlArticleContent(content = '') {
  return /<\/?(p|h1|h2|h3|h4|ul|ol|li|pre|blockquote|strong|em|a|br)\b/i.test(String(content));
}

export default function BlogPostDetailPage() {
  const { slug } = useParams();
  const [post, setPost] = useState(null);
  const [relatedPosts, setRelatedPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedShare, setCopiedShare] = useState(false);
  const shareTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (shareTimerRef.current) clearTimeout(shareTimerRef.current);
    };
  }, []);

  useEffect(() => {
    async function loadPost() {
      setLoading(true);
      try {
        const [postData, allPosts] = await Promise.all([
          getBlogPostBySlug(slug),
          getBlogPosts(),
        ]);
        setPost(postData);
        setRelatedPosts((allPosts || []).filter((p) => p.slug !== slug).slice(0, 2));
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
    navigator.clipboard?.writeText?.(window.location.href);
    setCopiedShare(true);
    if (shareTimerRef.current) clearTimeout(shareTimerRef.current);
    shareTimerRef.current = setTimeout(() => setCopiedShare(false), 2500);
  };

  if (loading) {
    return (
      <div className="pt-[116px] sm:pt-28 pb-24 max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        <Card padding="lg">
          <SkeletonText lines={8} />
        </Card>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="pt-[116px] sm:pt-32 pb-28 max-w-xl mx-auto px-4">
        <SEO
          title="Article Not Found"
          description="The requested engineering article could not be located on Syntax Studio."
          path={`/blog/${slug}`}
          noindex
        />
        <EmptyState
          icon={Terminal}
          title="Article Not Found"
          description="The requested engineering dispatch could not be located on this server."
          action={{ label: 'Return to Blog', to: '/blog' }}
        />
      </div>
    );
  }

  const articleSlug = post.slug || slug;
  const wordCount = String(post.content || '').trim().split(/\s+/).filter(Boolean).length;
  const readingTime =
    post.readTime || (wordCount > 0 ? `${Math.max(1, Math.ceil(wordCount / 220))} min read` : null);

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
        url:
          post.author === 'Vasu Singhal'
            ? `${SITE_ORIGIN}/team/vasu-singhal`
            : `${SITE_ORIGIN}/team/akshat-gupta`,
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

  const hasHtml = isHtmlArticleContent(post.content);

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

      <Breadcrumbs
        className="mb-8"
        items={[
          { label: 'Home', to: '/' },
          { label: 'Blog', to: '/blog' },
          { label: post.title },
        ]}
      />

      {/* Article Header */}
      <header className="space-y-5 mb-12 pb-8 border-b border-border max-w-prose mx-auto">
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-ink-muted">
          {post.author && (
            <span className="flex items-center gap-1.5 text-emerald-800 font-semibold">
              <User className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{post.author}</span>
            </span>
          )}
          {readingTime && (
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{readingTime}</span>
            </span>
          )}
          {post.createdAt && (
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {new Date(post.createdAt).toLocaleDateString('en-US', {
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </span>
            </span>
          )}
        </div>

        <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-ink leading-[1.15]">
          <KineticText text={post.title} />
        </h1>

        {post.excerpt && (
          <p className="text-base sm:text-lg text-ink-muted leading-relaxed font-sans">
            {post.excerpt}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-3">
          <div className="flex flex-wrap gap-1.5">
            {Array.isArray(post.tags) &&
              post.tags.map((tag) => (
                <Badge key={tag} variant="emerald" mono size="sm">
                  #{tag}
                </Badge>
              ))}
          </div>

          <Button
            type="button"
            onClick={handleShare}
            variant="outline"
            size="xs"
            leftIcon={
              copiedShare ? (
                <Check className="w-3.5 h-3.5 text-emerald-700" />
              ) : (
                <Share2 className="w-3.5 h-3.5" />
              )
            }
            className="font-mono"
          >
            {copiedShare ? 'Link copied!' : 'Share article'}
          </Button>
        </div>
      </header>

      {post.coverImage && (
        <div className="max-w-prose mx-auto mb-10 rounded-2xl overflow-hidden border border-border bg-canvas-subtle shadow-card aspect-[16/9]">
          <img
            src={optimizeImageUrl(post.coverImage, { width: 1200, height: 675, quality: 82 })}
            alt={`${post.title} cover image`}
            width={1200}
            height={675}
            loading="eager"
            decoding="async"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = '/images/og-blog.png';
            }}
            className="w-full h-full object-cover"
          />
        </div>
      )}

      {/* Article Body Content (Editorial max-w-prose) */}
      {hasHtml ? (
        <article
          className="prose prose-slate dark:prose-invert max-w-prose mx-auto text-ink font-sans leading-relaxed space-y-5 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-ink [&_h2]:pt-6 [&_h3]:font-display [&_h3]:text-xl [&_h3]:font-bold [&_h3]:text-ink [&_h3]:pt-4 [&_a]:text-emerald-700 dark:[&_a]:text-[#5FC8C8] [&_a]:underline [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:bg-emerald-50 dark:[&_code]:bg-[#1A2230] [&_code]:text-emerald-900 dark:[&_code]:text-[#5FC8C8] [&_code]:font-mono [&_pre]:rounded-xl [&_pre]:bg-canvas-subtle dark:[&_pre]:bg-[#0B0F14] [&_pre]:border [&_pre]:border-border [&_pre]:p-4 [&_pre]:overflow-x-auto [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6"
          dangerouslySetInnerHTML={{ __html: toTrustedHtml(post.content) }}
        />
      ) : (
        <article className="max-w-prose mx-auto text-ink font-sans leading-relaxed space-y-6">
          {String(post.content || '')
            .split('\n\n')
            .map((block, idx) => {
              const trimmed = block.trim();
              if (!trimmed) return null;

              if (trimmed.startsWith('### ')) {
                return (
                  <h3
                    key={idx}
                    className="font-display text-xl font-bold text-ink pt-4 pb-1 border-b border-border"
                  >
                    {trimmed.replace('### ', '')}
                  </h3>
                );
              }
              if (trimmed.startsWith('## ')) {
                return (
                  <h2 key={idx} className="font-display text-2xl font-bold text-emerald-800 pt-6 pb-1">
                    {trimmed.replace('## ', '')}
                  </h2>
                );
              }
              if (trimmed.startsWith('# ')) {
                return (
                  <h2 key={idx} className="font-display text-3xl font-bold text-ink pt-6 pb-1">
                    {trimmed.replace('# ', '')}
                  </h2>
                );
              }
              if (trimmed.startsWith('```')) {
                const cleanCode = trimmed
                  .replace(/^```[a-z]*\n?/i, '')
                  .replace(/\n?```$/, '')
                  .trim();
                return (
                  <div
                    key={idx}
                    className="my-6 rounded-xl bg-canvas-subtle dark:bg-[#0B0F14] border border-border p-4 font-mono text-xs overflow-x-auto text-ink dark:text-[#6FCF97] shadow-card"
                  >
                    <pre className="leading-relaxed">{cleanCode}</pre>
                  </div>
                );
              }

              const lines = trimmed.split('\n');
              if (lines.every((line) => /^\s*>\s?/.test(line))) {
                return (
                  <blockquote
                    key={idx}
                    className="border-l-4 border-emerald-600 dark:border-[#E8A33D] bg-canvas-subtle px-4 py-3 rounded-r-xl text-sm sm:text-base text-ink-muted italic space-y-1"
                  >
                    {lines.map((line, qIdx) => (
                      <p key={qIdx}>{renderInlineMarkdown(line.replace(/^\s*>\s?/, ''))}</p>
                    ))}
                  </blockquote>
                );
              }
              if (lines.every((line) => /^\s*\d+\.\s+/.test(line))) {
                return (
                  <ol
                    key={idx}
                    className="list-decimal pl-6 space-y-2 text-sm sm:text-base text-ink-muted leading-relaxed"
                  >
                    {lines.map((line, liIdx) => (
                      <li key={liIdx}>{renderInlineMarkdown(line.replace(/^\s*\d+\.\s+/, ''))}</li>
                    ))}
                  </ol>
                );
              }
              if (lines.every((line) => /^\s*[-*]\s+/.test(line))) {
                return (
                  <ul
                    key={idx}
                    className="list-disc pl-6 space-y-2 text-sm sm:text-base text-ink-muted leading-relaxed"
                  >
                    {lines.map((line, liIdx) => (
                      <li key={liIdx}>{renderInlineMarkdown(line.replace(/^\s*[-*]\s+/, ''))}</li>
                    ))}
                  </ul>
                );
              }

              return (
                <p key={idx} className="text-base text-ink-muted leading-relaxed">
                  {renderInlineMarkdown(trimmed)}
                </p>
              );
            })}
        </article>
      )}

      {/* Author Card Footer */}
      <Card
        variant="mint"
        padding="lg"
        className="mt-16 max-w-prose mx-auto flex flex-col sm:flex-row items-center sm:items-start gap-6"
      >
        <div className="w-16 h-16 rounded-full bg-emerald-700 dark:bg-[#5FC8C8] text-white dark:text-[#0B0F14] flex items-center justify-center shrink-0 font-display font-bold text-xl">
          {post.author
            ? post.author
                .split(' ')
                .map((n) => n[0])
                .join('')
            : 'SS'}
        </div>
        <div className="space-y-2 text-center sm:text-left">
          <div className="font-display font-bold text-lg text-ink">
            Written by {post.author || 'Syntax Studio Engineer'}
          </div>
          <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
            Co-Founder &amp; Lead Systems Engineer at Syntax Studio. Crafts fault-tolerant digital architectures, high-concurrency APIs, and bespoke software systems for fast-growing companies.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center sm:justify-start gap-4">
            <Link
              to="/contact"
              className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-emerald-800 hover:underline"
            >
              <span>Consult on this architecture</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
            <Link
              to="/services"
              className="inline-flex items-center gap-1.5 text-xs font-mono text-teal-700 hover:underline font-medium"
            >
              <span>Explore Engineering Services</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
            <Link
              to="/projects"
              className="inline-flex items-center gap-1.5 text-xs font-mono text-ink-muted hover:text-ink"
            >
              <span>View Production Case Studies →</span>
            </Link>
          </div>
        </div>
      </Card>

      {/* Related Articles */}
      {relatedPosts.length > 0 && (
        <Reveal as="section" className="mt-16 pt-12 border-t border-border max-w-prose mx-auto">
          <h2 className="font-display text-xl font-bold text-ink mb-6">
            More Engineering Dispatches
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {relatedPosts.map((related) => (
              <Link
                key={related.id || related.slug}
                viewTransition
                to={`/blog/${related.slug}`}
                className="group p-5 rounded-2xl border border-border bg-surface shadow-card hover:border-emerald-300 hover:shadow-card-hover transition-all space-y-2 block"
              >
                <div className="text-xs font-mono text-emerald-700 font-semibold">
                  #{related.tags?.[0] || 'engineering'}
                </div>
                <h3 className="font-display font-semibold text-base text-ink group-hover:text-emerald-700 transition-colors">
                  {related.title}
                </h3>
                <p className="text-xs text-ink-muted line-clamp-2 leading-relaxed">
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
