import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  Cpu,
  Layers,
  Zap,
  ShieldCheck,
  Sparkles,
  Gauge,
  Star,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { getProjectBySlug, getProjects, getSettings } from '../api/client';
import { SafeExternalLink, safeWindowOpen } from '../utils/security';
import SEO, { SITE_ORIGIN } from '../components/SEO';
import { optimizeImageUrl } from '../utils/seoHelpers';
import { CaseStudyDetailSkeleton } from '../components/SkeletonLoader';
import { Reveal, KineticText, MagneticButton } from '../components/MotionPrimitives';
import { modalBackdropVariants, modalPanelVariants } from '../motion/variants';
import { Badge, Breadcrumbs, Button, Card, EmptyState } from '../components/ui';
import { getLenisInstance } from '../motion/useSmoothScrollAndGsap';

export default function ProjectDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();
  const [project, setProject] = useState(null);
  const [allProjects, setAllProjects] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [isLightboxZoomed, setIsLightboxZoomed] = useState(false);
  const [touchStartX, setTouchStartX] = useState(null);
  const lastTriggerRef = useRef(null);
  const lightboxRef = useRef(null);

  const galleryImages = Array.isArray(project?.images) ? project.images : [];
  const lightboxImage = lightboxIndex !== null ? galleryImages[lightboxIndex] : null;

  const closeLightbox = () => {
    setLightboxIndex(null);
    setIsLightboxZoomed(false);
    // Restore focus back to the gallery trigger that opened the lightbox
    requestAnimationFrame(() => {
      lastTriggerRef.current?.focus?.();
    });
  };

  useEffect(() => {
    if (lightboxIndex === null || galleryImages.length === 0) return undefined;
    const lenis = getLenisInstance();
    const prevOverflow = document.body.style.overflow;
    lenis?.stop?.();
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setLightboxIndex(null);
        setIsLightboxZoomed(false);
        requestAnimationFrame(() => lastTriggerRef.current?.focus?.());
      } else if (e.key === 'ArrowRight') {
        setIsLightboxZoomed(false);
        setLightboxIndex((i) => (i + 1) % galleryImages.length);
      } else if (e.key === 'ArrowLeft') {
        setIsLightboxZoomed(false);
        setLightboxIndex((i) => (i - 1 + galleryImages.length) % galleryImages.length);
      } else if (e.key === 'z' || e.key === 'Z') {
        setIsLightboxZoomed((z) => !z);
      } else if (e.key === 'Tab' && lightboxRef.current) {
        const focusables = Array.from(
          lightboxRef.current.querySelectorAll('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      lenis?.start?.();
    };
  }, [lightboxIndex, galleryImages.length]);

  const handlePrevImage = (e) => {
    e?.stopPropagation?.();
    if (!galleryImages.length) return;
    setIsLightboxZoomed(false);
    setLightboxIndex((i) => (i - 1 + galleryImages.length) % galleryImages.length);
  };

  const handleNextImage = (e) => {
    e?.stopPropagation?.();
    if (!galleryImages.length) return;
    setIsLightboxZoomed(false);
    setLightboxIndex((i) => (i + 1) % galleryImages.length);
  };

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      setError(null);
      try {
        const [projData, projectsList, settData] = await Promise.all([
          getProjectBySlug(slug),
          getProjects(),
          getSettings().catch(() => null),
        ]);
        setProject(projData);
        setAllProjects(projectsList || []);
        setSettings(settData || null);
      } catch (err) {
        console.error('Failed to load project details:', err);
        setError('Project not found or unable to load details.');
      } finally {
        setLoading(false);
      }
    }
    loadData();
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  }, [slug]);

  if (loading) {
    return <CaseStudyDetailSkeleton />;
  }

  if (error || !project) {
    return (
      <div className="pt-[116px] sm:pt-32 pb-28 max-w-xl mx-auto px-5 sm:px-8">
        <SEO
          title="Case Study Not Found"
          description="The requested project case study could not be found on Syntax Studio."
          path={`/projects/${slug}`}
          noindex
        />
        <EmptyState
          icon={AlertTriangle}
          title="Case study not found"
          description={error || 'The requested project case study could not be found.'}
          action={{ label: 'Back to Projects', to: '/projects' }}
        />
      </div>
    );
  }

  const currentIndex = allProjects.findIndex((p) => p.slug === slug);
  const nextProject =
    currentIndex >= 0 && currentIndex < allProjects.length - 1
      ? allProjects[currentIndex + 1]
      : allProjects[0];

  const canonicalSlug = project.slug || slug;
  const projectSchema = [
    {
      '@context': 'https://schema.org',
      '@type': 'CreativeWork',
      name: project.title,
      description: project.shortDescription || project.overview || '',
      author: { '@type': 'Organization', name: 'Syntax Studio', url: SITE_ORIGIN },
      image: project.coverImage || `${SITE_ORIGIN}/images/og-preview.png`,
      url: `${SITE_ORIGIN}/projects/${canonicalSlug}`,
      keywords: Array.isArray(project.technologies) ? project.technologies.join(', ') : undefined,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
        { '@type': 'ListItem', position: 2, name: 'Projects', item: `${SITE_ORIGIN}/projects` },
        { '@type': 'ListItem', position: 3, name: project.title, item: `${SITE_ORIGIN}/projects/${canonicalSlug}` },
      ],
    },
  ];

  const hasLiveDeploy = Boolean(
    project.liveUrl &&
      project.liveUrl.trim() !== '' &&
      project.liveUrl !== '#' &&
      !project.liveUrl.includes('github.com')
  );
  const unavailableUrl = `/not-available?project=${encodeURIComponent(project.slug)}&title=${encodeURIComponent(project.title)}`;

  return (
    <div className="relative pt-[116px] sm:pt-28 pb-24 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 overflow-x-clip">
      <SEO
        title={`${project.title} Case Study`}
        description={project.shortDescription || `${project.title} engineering case study by Syntax Studio.`}
        path={`/projects/${canonicalSlug}`}
        image={project.coverImage}
        imageAlt={`${project.title} — ${project.category || 'Engineering'} Case Study Preview`}
        type="article"
        structuredData={projectSchema}
      />

      {/* Breadcrumbs */}
      <Breadcrumbs
        className="mb-8"
        items={[
          { label: 'Home', to: '/' },
          { label: 'Projects', to: '/projects' },
          { label: project.title },
        ]}
      />

      {/* Hero Header */}
      <header className="space-y-4 mb-10 pb-8 border-b border-border">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="emerald" mono size="md">
            {project.category}
          </Badge>
          <Badge variant="neutral" mono size="md">
            Year: {project.year}
          </Badge>
          <Badge variant="teal" mono size="md">
            {settings?.companyName || 'Syntax Studio'} Engineering
          </Badge>
        </div>

        <h1 className="font-display text-3xl sm:text-5xl font-bold text-ink leading-tight tracking-tight">
          <KineticText text={project.title} />
        </h1>

        <p className="text-base sm:text-lg text-ink-muted leading-relaxed font-sans max-w-3xl">
          {project.shortDescription}
        </p>

        <div className="space-y-6 pt-3">
          <div className="flex flex-wrap items-center gap-3">
            {hasLiveDeploy ? (
              <Button
                as={SafeExternalLink}
                href={project.liveUrl}
                variant="primary"
                size="md"
                leftIcon={<ExternalLink className="w-4 h-4" />}
              >
                Launch Live Deployment ↗
              </Button>
            ) : (
              <Button
                as={Link}
                to={unavailableUrl}
                variant="outline"
                size="md"
                leftIcon={<AlertTriangle className="w-4 h-4 text-amber-600" />}
              >
                Deployment Unavailable (404 ↗)
              </Button>
            )}
          </div>

          {/* Clickable Project Cover Banner */}
          <button
            type="button"
            onClick={() => {
              if (hasLiveDeploy) {
                safeWindowOpen(project.liveUrl);
              } else {
                navigate(unavailableUrl);
              }
            }}
            aria-label={hasLiveDeploy ? `Launch ${project.title} live demo` : `${project.title} deployment details`}
            className="relative h-64 sm:h-96 w-full rounded-2xl overflow-hidden border border-border bg-canvas-subtle cursor-pointer group shadow-elevated block text-left"
            title={
              hasLiveDeploy
                ? `Click to launch ${project.title} live demo`
                : `${project.title} — Deployment Unavailable (Click for 404 details)`
            }
          >
            <img
              style={{ viewTransitionName: 'project-hero-image' }}
              src={optimizeImageUrl(
                project.coverImage || '/images/og-projects.png',
                { width: 1200, height: 630, quality: 82 }
              )}
              alt={project.title}
              width={1200}
              height={630}
              decoding="async"
              {...{ fetchpriority: 'high' }}
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = '/images/og-projects.png';
              }}
              className="w-full h-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-slate-950/15 group-hover:bg-slate-950/25 transition-all flex items-center justify-center">
              <div className="px-5 py-2.5 rounded-xl bg-surface/95 border border-emerald-200 text-ink font-mono text-xs font-semibold flex items-center gap-2 shadow-elevated backdrop-blur-md opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity">
                {hasLiveDeploy ? (
                  <>
                    <ExternalLink className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                    <span>Click to Launch Live Demo Website ↗</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-4 h-4 text-amber-600" aria-hidden="true" />
                    <span>Deployment Not Available (404) ↗</span>
                  </>
                )}
              </div>
            </div>
            <div className="absolute bottom-4 right-4 px-3 py-1.5 rounded-lg bg-surface/95 border border-border text-xs font-mono text-ink flex items-center gap-2 backdrop-blur-md shadow-card">
              {hasLiveDeploy ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                  <span className="text-emerald-800 font-semibold">Live Application Active</span>
                </>
              ) : (
                <>
                  <span className="w-2 h-2 rounded-full bg-amber-600" />
                  <span className="text-ink-muted">Private / VPC Staging</span>
                </>
              )}
            </div>
          </button>
        </div>
      </header>

      {/* Main Content Sections */}
      <div className="space-y-12">
        {/* Project Overview */}
        {project.overview && (
          <section className="space-y-3">
            <h2 className="font-display text-2xl font-bold text-ink flex items-center gap-2">
              <span className="font-mono text-emerald-700 text-base font-normal">// 01</span>
              Project Overview
            </h2>
            <p className="text-sm sm:text-base text-ink-muted leading-relaxed max-w-prose">
              {project.overview}
            </p>
          </section>
        )}

        {/* Customer Review & Testimonial */}
        {(project.customerName || project.customerFeedback) && (
          <Card variant="mint" padding="lg" className="relative overflow-hidden">
            <Badge variant="emerald" mono size="sm" icon={<Star className="w-3 h-3" />} className="mb-4">
              CLIENT TESTIMONIAL
            </Badge>

            {project.customerRating && (
              <div className="flex items-center gap-1 mb-4">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`w-4 h-4 ${
                      i < project.customerRating
                        ? 'text-amber-600 fill-amber-500'
                        : 'text-border-strong'
                    }`}
                  />
                ))}
                <span className="ml-2 text-xs font-mono text-ink-muted tabular-nums">
                  {project.customerRating}/5
                </span>
              </div>
            )}

            {project.customerFeedback && (
              <blockquote className="text-base sm:text-lg text-ink leading-relaxed italic mb-6 pl-4 border-l-2 border-emerald-600">
                &ldquo;{project.customerFeedback}&rdquo;
              </blockquote>
            )}

            <div className="flex items-center gap-3 pt-4 border-t border-emerald-200">
              <div className="w-10 h-10 rounded-full bg-emerald-700 dark:bg-[#E8A33D] text-white dark:text-[#0B0F14] flex items-center justify-center font-mono font-bold text-sm shrink-0">
                {(project.customerName || 'C').charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="font-display font-semibold text-ink text-sm">
                  {project.customerName || 'Verified Client'}
                </p>
                {(project.customerDesignation || project.customerCompany) && (
                  <p className="text-xs text-ink-muted">
                    {project.customerDesignation}
                    {project.customerDesignation && project.customerCompany ? ', ' : ''}
                    {project.customerCompany}
                  </p>
                )}
              </div>
            </div>
          </Card>
        )}

        {/* Problem & Solution */}
        {(project.problem || project.solution) && (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {project.problem && (
              <Reveal>
                <Card padding="lg" className="h-full border-red-200 bg-red-50/30 dark:border-[#EF6E6E]/35 dark:bg-[#EF6E6E]/10">
                  <div className="flex items-center gap-2 text-xs font-mono text-red-700 font-semibold mb-3">
                    <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                    <span>THE CHALLENGE</span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-ink mb-2">The Problem</h3>
                  <p className="text-sm text-ink-muted leading-relaxed">{project.problem}</p>
                </Card>
              </Reveal>
            )}

            {project.solution && (
              <Reveal delayMs={80}>
                <Card padding="lg" className="h-full border-emerald-200 bg-emerald-50/40 dark:border-[#6FCF97]/35 dark:bg-[#6FCF97]/10">
                  <div className="flex items-center gap-2 text-xs font-mono text-emerald-800 font-semibold mb-3">
                    <Lightbulb className="w-4 h-4" aria-hidden="true" />
                    <span>OUR ARCHITECTURE</span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-ink mb-2">The Solution</h3>
                  <p className="text-sm text-ink-muted leading-relaxed">{project.solution}</p>
                </Card>
              </Reveal>
            )}
          </section>
        )}

        {/* Engineering Approach */}
        {project.approach && (
          <Card as="section" padding="lg" className="space-y-3">
            <h2 className="font-display text-xl font-bold text-ink flex items-center gap-2">
              <Cpu className="w-5 h-5 text-emerald-700" aria-hidden="true" />
              Technical &amp; Architectural Approach
            </h2>
            <p className="text-sm sm:text-base text-ink-muted leading-relaxed max-w-prose">
              {project.approach}
            </p>
          </Card>
        )}

        {/* Key Features */}
        {project.keyFeatures && project.keyFeatures.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-bold text-ink flex items-center gap-2">
              <span className="font-mono text-emerald-700 text-base font-normal">// 02</span>
              Key Technical Features
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {project.keyFeatures.map((feat, idx) => (
                <Reveal key={idx} delayMs={(idx % 4) * 55}>
                  <div className="p-4 rounded-xl border border-border bg-surface shadow-card flex items-start gap-3 h-full">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                    <span className="text-xs sm:text-sm text-ink leading-snug">{feat}</span>
                  </div>
                </Reveal>
              ))}
            </div>
          </section>
        )}

        {/* Technologies Employed */}
        {project.technologies && project.technologies.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-display text-xl font-bold text-ink flex items-center gap-2">
              <Layers className="w-5 h-5 text-emerald-700" aria-hidden="true" />
              Technologies &amp; Frameworks
            </h2>
            <div className="flex flex-wrap gap-2">
              {project.technologies.map((t) => (
                <Badge key={t} variant="neutral" mono dot size="md">
                  {t}
                </Badge>
              ))}
            </div>
          </section>
        )}

        {/* Project Screenshots Gallery */}
        {Array.isArray(project.images) && project.images.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-bold text-ink flex items-center gap-2">
              <span className="font-mono text-emerald-700 text-base font-normal">// 03</span>
              Product Screenshots &amp; UI Gallery
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {project.images.map((imgUrl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={(e) => {
                    lastTriggerRef.current = e.currentTarget;
                    setLightboxIndex(idx);
                  }}
                  aria-label={`Open ${project.title} screenshot ${idx + 1} in lightbox`}
                  className="group relative h-48 rounded-xl overflow-hidden border border-border bg-canvas-subtle text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 shadow-card hover:border-emerald-300 transition-all"
                >
                  <img
                    src={optimizeImageUrl(imgUrl, { width: 800, height: 480, quality: 80 })}
                    alt={`${project.title} screenshot ${idx + 1}`}
                    width={800}
                    height={480}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-105"
                  />
                  <span className="absolute bottom-2 right-2 px-2.5 py-1 rounded-md bg-surface/95 border border-border text-[11px] font-mono text-emerald-800 font-semibold opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity shadow-sm">
                    expand()
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Results & Metrics */}
        {(project.challenges || project.results) && (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            {project.challenges && (
              <Card padding="lg">
                <h3 className="font-display text-base font-bold text-ink mb-2">
                  Obstacles Overcome
                </h3>
                <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                  {project.challenges}
                </p>
              </Card>
            )}

            {project.results && (
              <Card variant="mint" padding="lg">
                <h3 className="font-display text-base font-bold text-emerald-900 mb-2">
                  Measurable Impact &amp; Metrics
                </h3>
                <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                  {project.results}
                </p>
              </Card>
            )}
          </section>
        )}

        {/* Studio Production Standards Scorecard */}
        <Card variant="subtle" padding="lg" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-ink flex items-center gap-2">
              <Gauge className="w-5 h-5 text-emerald-700" aria-hidden="true" />
              Architecture &amp; Production Standards
            </h2>
            <Badge variant="emerald" mono size="sm">
              // Studio Benchmark
            </Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
            {[
              { icon: Zap, title: '95+ Performance', sub: 'Lighthouse Web Vitals' },
              { icon: Cpu, title: '<100ms Backend', sub: 'Database Query SLA' },
              { icon: ShieldCheck, title: 'Strict Security', sub: 'Sanitization & CSP' },
              { icon: CheckCircle2, title: '100% Hand-Coded', sub: 'Clean Component Tree' },
            ].map(({ icon: Icon, title, sub }) => (
              <div
                key={title}
                className="p-4 rounded-xl border border-border bg-surface shadow-card flex items-start gap-3"
              >
                <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <div className="font-mono text-xs font-bold text-ink">{title}</div>
                  <div className="text-[11px] text-ink-muted">{sub}</div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Conversion CTA */}
        <Card
          variant="elevated"
          className="p-6 sm:p-8 lg:p-10 bg-gradient-to-br from-surface via-surface to-emerald-50/60 dark:to-[#1A2230]/80 flex flex-col md:flex-row items-start md:items-center justify-between gap-8"
        >
          <div className="space-y-2 max-w-xl">
            <Badge variant="emerald" mono size="sm" icon={<Sparkles className="w-3 h-3" />}>
              Tailored Digital Engineering
            </Badge>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
              Want a similar system built for your company?
            </h2>
            <p className="text-sm text-ink-muted leading-relaxed">
              Skip agency bureaucracy. Speak directly with{' '}
              {settings?.founders?.length
                ? settings.founders.join(' & ')
                : settings?.companyName || 'our engineering founders'}{' '}
              to architect, design, and deploy a custom solution tailored to your product roadmap.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0 w-full md:w-auto">
            <MagneticButton strength={0.14}>
              <Button
                as={Link}
                viewTransition
                to={`/contact?service=${encodeURIComponent(project.category || 'Custom Engineering')}&project=${encodeURIComponent(project.slug)}`}
                variant="primary"
                size="lg"
              >
                Build a Similar Project →
              </Button>
            </MagneticButton>
            <Button as={Link} viewTransition to="/services" variant="outline" size="lg">
              Explore Services
            </Button>
          </div>
        </Card>
      </div>

      {/* Next Project Footer Bar */}
      {nextProject && (
        <div className="mt-16 pt-10 border-t border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="font-mono text-xs text-ink-muted">Next Case Study</p>
            <h2 className="font-display text-lg font-bold text-ink hover:text-emerald-700 transition-colors">
              <Link viewTransition to={`/projects/${nextProject.slug}`}>
                {nextProject.title} →
              </Link>
            </h2>
          </div>
          <Button as={Link} viewTransition to="/projects" variant="outline" size="sm">
            View All Projects
          </Button>
        </div>
      )}

      {/* Interactive Responsive Lightbox Modal (portaled directly to document.body) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {lightboxImage && (
              <motion.div
                ref={lightboxRef}
                key="project-lightbox"
                variants={shouldReduceMotion ? undefined : modalBackdropVariants}
                initial={shouldReduceMotion ? { opacity: 1 } : 'initial'}
                animate={{ opacity: 1 }}
                exit={shouldReduceMotion ? { opacity: 0 } : 'exit'}
                role="dialog"
                aria-modal="true"
                aria-label="Project screenshot lightbox"
                onClick={closeLightbox}
                onTouchStart={(e) => setTouchStartX(e.touches?.[0]?.clientX ?? null)}
                onTouchEnd={(e) => {
                  if (touchStartX === null || galleryImages.length <= 1) return;
                  const endX = e.changedTouches?.[0]?.clientX ?? touchStartX;
                  const delta = endX - touchStartX;
                  if (Math.abs(delta) > 45) {
                    if (delta < 0) handleNextImage();
                    else handlePrevImage();
                  }
                  setTouchStartX(null);
                }}
                style={{ overscrollBehavior: 'contain' }}
                className="fixed inset-0 z-[120] bg-slate-950/90 dark:bg-[#0B0F14]/95 backdrop-blur-md flex flex-col justify-between p-3 sm:p-6 overflow-hidden"
              >
                {/* Top Header Bar */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="shrink-0 w-full max-w-6xl mx-auto flex items-center justify-between gap-3 py-1"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="px-2.5 py-1 rounded-lg bg-surface border border-border text-xs font-mono text-emerald-800 font-semibold shrink-0 tabular-nums">
                      {lightboxIndex + 1} / {galleryImages.length}
                    </span>
                    <span className="font-mono text-xs text-white/90 truncate hidden xs:inline">
                      {project.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setIsLightboxZoomed((z) => !z)}
                      aria-pressed={isLightboxZoomed}
                      aria-label={isLightboxZoomed ? 'Reset zoom' : 'Zoom in screenshot'}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface border border-border text-xs font-mono text-ink hover:border-emerald-400 transition-colors btn-micro shrink-0"
                    >
                      {isLightboxZoomed ? (
                        <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span className="hidden xs:inline">{isLightboxZoomed ? '1x' : 'zoom'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={closeLightbox}
                      autoFocus
                      aria-label="Close screenshot preview"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface border border-border text-xs font-mono text-ink hover:border-emerald-400 transition-colors btn-micro shrink-0"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>close [esc]</span>
                    </button>
                  </div>
                </div>

                {/* Center Image Stage */}
                <div className="flex-1 min-h-0 w-full max-w-6xl mx-auto flex items-center justify-center gap-3 sm:gap-5 py-2 sm:py-4">
                  {galleryImages.length > 1 && (
                    <button
                      type="button"
                      onClick={handlePrevImage}
                      aria-label="Previous screenshot"
                      className="hidden sm:flex shrink-0 p-3 rounded-full bg-surface border border-border text-ink hover:border-emerald-400 hover:text-emerald-700 transition-colors btn-micro shadow-elevated"
                    >
                      <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                    </button>
                  )}

                  <div
                    onClick={(e) => e.stopPropagation()}
                    className={`relative flex-1 h-full min-w-0 min-h-0 flex items-center justify-center ${
                      isLightboxZoomed ? 'overflow-auto' : ''
                    }`}
                  >
                    <motion.img
                      key={lightboxImage}
                      variants={shouldReduceMotion ? undefined : modalPanelVariants}
                      initial={shouldReduceMotion ? { opacity: 1 } : 'initial'}
                      animate={{ opacity: 1, scale: isLightboxZoomed ? 1.65 : 1, y: 0 }}
                      exit={shouldReduceMotion ? { opacity: 0 } : 'exit'}
                      onClick={() => setIsLightboxZoomed((z) => !z)}
                      src={optimizeImageUrl(lightboxImage, { width: 1400, quality: 88 })}
                      alt={`${project.title} screenshot ${lightboxIndex + 1}`}
                      decoding="async"
                      className={`max-w-full max-h-full w-auto h-auto rounded-xl border border-white/20 shadow-2xl object-contain select-none transition-transform duration-200 ${
                        isLightboxZoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'
                      }`}
                    />
                  </div>

                  {galleryImages.length > 1 && (
                    <button
                      type="button"
                      onClick={handleNextImage}
                      aria-label="Next screenshot"
                      className="hidden sm:flex shrink-0 p-3 rounded-full bg-surface border border-border text-ink hover:border-emerald-400 hover:text-emerald-700 transition-colors btn-micro shadow-elevated"
                    >
                      <ChevronRight className="w-5 h-5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                {/* Bottom Mobile Controls & Thumbnail Strip */}
                {galleryImages.length > 1 && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="shrink-0 w-full max-w-4xl mx-auto flex flex-col items-center gap-2.5 pt-1"
                  >
                    <div className="flex sm:hidden items-center justify-between w-full gap-3">
                      <button
                        type="button"
                        onClick={handlePrevImage}
                        aria-label="Previous screenshot"
                        className="flex-1 py-2.5 px-4 rounded-xl bg-surface border border-border text-xs font-mono text-ink flex items-center justify-center gap-1.5 active:scale-95"
                      >
                        <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                        <span>Prev</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleNextImage}
                        aria-label="Next screenshot"
                        className="flex-1 py-2.5 px-4 rounded-xl bg-surface border border-border text-xs font-mono text-ink flex items-center justify-center gap-1.5 active:scale-95"
                      >
                        <span>Next</span>
                        <ChevronRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="hidden sm:flex items-center gap-2 overflow-x-auto max-w-full py-1 px-1">
                      {galleryImages.map((thumbUrl, tIdx) => (
                        <button
                          key={tIdx}
                          type="button"
                          onClick={() => setLightboxIndex(tIdx)}
                          aria-label={`View screenshot ${tIdx + 1}`}
                          className={`w-14 h-10 rounded-lg overflow-hidden border transition-all shrink-0 ${
                            tIdx === lightboxIndex
                              ? 'border-emerald-400 ring-2 ring-emerald-400/60 scale-105'
                              : 'border-white/30 opacity-65 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={optimizeImageUrl(thumbUrl, { width: 160, height: 100, quality: 70 })}
                            alt=""
                            width={160}
                            height={100}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
