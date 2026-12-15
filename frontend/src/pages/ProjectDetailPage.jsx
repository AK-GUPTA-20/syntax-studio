import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Github,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  Cpu,
  Layers,
  Clock,
  UserCheck,
  Zap,
  ShieldCheck,
  Sparkles,
  Gauge,
  Star,
  X
} from 'lucide-react';
import { getProjectBySlug, getProjects, getSettings } from '../api/client';
import { SafeExternalLink, safeWindowOpen } from '../utils/security';
import SEO, { SITE_ORIGIN } from '../components/SEO';
import { optimizeImageUrl } from '../utils/seoHelpers';
import { CaseStudyDetailSkeleton } from '../components/SkeletonLoader';
import { Reveal, SpotlightCard, KineticText, MagneticButton } from '../components/MotionPrimitives';
import { modalBackdropVariants, modalPanelVariants } from '../motion/variants';

export default function ProjectDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [allProjects, setAllProjects] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [touchStartX, setTouchStartX] = useState(null);

  const galleryImages = Array.isArray(project?.images) ? project.images : [];
  const lightboxImage = lightboxIndex !== null ? galleryImages[lightboxIndex] : null;

  useEffect(() => {
    if (lightboxIndex === null || galleryImages.length === 0) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      else if (e.key === 'ArrowRight') setLightboxIndex((i) => (i + 1) % galleryImages.length);
      else if (e.key === 'ArrowLeft') setLightboxIndex((i) => (i - 1 + galleryImages.length) % galleryImages.length);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, galleryImages.length]);

  const handlePrevImage = (e) => {
    e?.stopPropagation?.();
    if (!galleryImages.length) return;
    setLightboxIndex((i) => (i - 1 + galleryImages.length) % galleryImages.length);
  };

  const handleNextImage = (e) => {
    e?.stopPropagation?.();
    if (!galleryImages.length) return;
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
          getSettings().catch(() => null)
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
      <div className="pt-[116px] sm:pt-32 pb-28 max-w-xl mx-auto px-5 sm:px-8 text-center space-y-4">
        <SEO
          title="Case Study Not Found"
          description="The requested project case study could not be found on Syntax Studio."
          path={`/projects/${slug}`}
          noindex
        />
        <p className="font-mono text-xs text-red">// Error 404</p>
        <h1 className="font-display text-2xl font-bold text-text">Case study not found</h1>
        <p className="text-sm text-muted">{error}</p>
        <Link
          to="/projects"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-surface border border-border text-xs font-mono text-amber hover:bg-surface2"
        >
          <ArrowLeft size={14} /> Back to Projects
        </Link>
      </div>
    );
  }

  // Next project navigation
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
      {/* Back Button & Breadcrumbs */}
      <div className="flex items-center gap-2 text-xs font-mono text-muted mb-8">
        <Link to="/projects" className="hover:text-text flex items-center gap-1">
          <ArrowLeft size={13} />
          <span>~/projects</span>
        </Link>
        <span className="text-border">/</span>
        <span className="text-amber truncate max-w-[200px] sm:max-w-none">{project.slug}</span>
      </div>

      {/* Hero Header */}
      <div className="space-y-4 mb-10 pb-8 border-b border-border">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-0.5 rounded text-xs font-mono bg-cyan/10 border border-cyan/30 text-cyan">
            {project.category}
          </span>
          <span className="px-2.5 py-0.5 rounded text-xs font-mono bg-surface border border-border text-muted">
            Year: {project.year}
          </span>
          <span className="px-2.5 py-0.5 rounded text-xs font-mono bg-surface2 border border-border text-amber">
            {settings?.companyName || 'Syntax Studio'} Engineering
          </span>
        </div>

        <h1 className="font-display text-3xl sm:text-5xl font-bold text-text leading-tight">
          <KineticText text={project.title} />
        </h1>

        <p className="text-base sm:text-lg text-muted leading-relaxed font-sans max-w-3xl">
          {project.shortDescription}
        </p>

        {/* Action Buttons (Author & GitHub URLs removed) */}
        {(() => {
          const hasLiveDeploy = Boolean(
            project.liveUrl &&
            project.liveUrl.trim() !== '' &&
            project.liveUrl !== '#' &&
            !project.liveUrl.includes('github.com')
          );
          const unavailableUrl = `/not-available?project=${encodeURIComponent(project.slug)}&title=${encodeURIComponent(project.title)}`;

          return (
            <div className="space-y-6 pt-3">
              <div className="flex flex-wrap items-center gap-3">
                {hasLiveDeploy ? (
                  <SafeExternalLink
                    href={project.liveUrl}
                    className="flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-xs font-mono font-semibold bg-amber text-ink hover:bg-amber/90 transition-all shadow-sm"
                  >
                    <ExternalLink size={14} />
                    <span>Launch Live Deployment ↗</span>
                  </SafeExternalLink>
                ) : (
                  <Link
                    to={unavailableUrl}
                    className="flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-xs font-mono font-semibold bg-surface border border-amber/30 text-amber hover:bg-amber/10 transition-all shadow-sm"
                  >
                    <AlertTriangle size={14} />
                    <span>Deployment Unavailable (404 ↗)</span>
                  </Link>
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
                className="relative h-64 sm:h-96 w-full rounded-2xl overflow-hidden border border-border bg-surface2 cursor-pointer group shadow-2xl block text-left"
                title={hasLiveDeploy ? `Click to launch ${project.title} live demo` : `${project.title} — Deployment Unavailable (Click for 404 details)`}
              >
                <img
                  style={{ viewTransitionName: 'project-hero-image' }}
                  src={optimizeImageUrl(project.coverImage || 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&auto=format&fit=crop&q=80', { width: 1200, height: 630, quality: 82 })}
                  alt={project.title}
                  width={1200}
                  height={630}
                  decoding="async"
                  {...{ fetchpriority: 'high' }}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&auto=format&fit=crop&q=80';
                  }}
                  className="w-full h-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-ink/40 group-hover:bg-ink/20 transition-all flex items-center justify-center">
                  <div className="px-5 py-2.5 rounded-xl bg-ink/90 border border-amber/70 text-amber font-mono text-xs font-semibold flex items-center gap-2 shadow-2xl backdrop-blur-md opacity-0 group-hover:opacity-100 transition-opacity">
                    {hasLiveDeploy ? (
                      <>
                        <ExternalLink size={15} />
                        <span>Click to Launch Live Demo Website ↗</span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle size={15} className="text-red" />
                        <span className="text-red">Deployment Not Available (404) ↗</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="absolute bottom-4 right-4 px-3 py-1.5 rounded-lg bg-ink/90 border border-border text-xs font-mono text-cyan flex items-center gap-2 backdrop-blur-md">
                  {hasLiveDeploy ? (
                    <>
                      <span className="w-2 h-2 rounded-full bg-green animate-pulse"></span>
                      <span>Live Application Active</span>
                    </>
                  ) : (
                    <>
                      <span className="w-2 h-2 rounded-full bg-amber/80"></span>
                      <span className="text-muted">Private / VPC Staging</span>
                    </>
                  )}
                </div>
              </button>
            </div>
          );
        })()}
      </div>

      {/* Main Content Sections */}
      <div className="space-y-12">
        {/* Project Overview */}
        {project.overview && (
          <section className="space-y-3">
            <h2 className="font-display text-2xl font-bold text-text flex items-center gap-2">
              <span className="font-mono text-cyan text-base font-normal">// 01</span>
              Project Overview
            </h2>
            <p className="text-sm sm:text-base text-muted leading-relaxed">
              {project.overview}
            </p>
          </section>
        )}

        {/* Customer Review & Testimonial */}
        {(project.customerName || project.customerFeedback) && (
          <section className="p-6 sm:p-8 rounded-2xl border border-amber/30 bg-surface relative overflow-hidden">
            <div className="absolute top-0 right-0 w-40 h-40 bg-amber/5 rounded-full blur-3xl pointer-events-none" />
            <div className="flex items-center gap-2 text-xs font-mono text-amber mb-4">
              <Star size={15} />
              <span>CLIENT TESTIMONIAL</span>
            </div>
            
            {/* Star Rating */}
            {project.customerRating && (
              <div className="flex items-center gap-1 mb-4">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    size={18}
                    className={i < project.customerRating ? 'text-amber fill-amber' : 'text-border'}
                  />
                ))}
                <span className="ml-2 text-xs font-mono text-muted">{project.customerRating}/5</span>
              </div>
            )}
            
            {/* Feedback Quote */}
            {project.customerFeedback && (
              <blockquote className="text-base sm:text-lg text-text/90 leading-relaxed italic mb-6 pl-4 border-l-2 border-amber/40">
                "{project.customerFeedback}"
              </blockquote>
            )}
            
            {/* Customer Info */}
            <div className="flex items-center gap-3 pt-4 border-t border-border/60">
              <div className="w-10 h-10 rounded-full bg-amber/20 border border-amber/40 flex items-center justify-center text-amber font-mono font-bold text-sm">
                {(project.customerName || 'C').charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="font-display font-semibold text-text text-sm">{project.customerName || 'Verified Client'}</p>
                {(project.customerDesignation || project.customerCompany) && (
                  <p className="text-xs text-muted">
                    {project.customerDesignation}{project.customerDesignation && project.customerCompany ? ', ' : ''}{project.customerCompany}
                  </p>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Problem & Solution */}
        {(project.problem || project.solution) && (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Problem */}
            {project.problem && (
              <Reveal>
                <SpotlightCard accent="amber" className="p-6 sm:p-7 rounded-xl studio-card border-red/30 h-full">
                  <div className="flex items-center gap-2 text-xs font-mono text-red mb-3">
                    <AlertTriangle size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>THE CHALLENGE</span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-text mb-2">The Problem</h3>
                  <p className="text-sm text-muted leading-relaxed">
                    {project.problem}
                  </p>
                </SpotlightCard>
              </Reveal>
            )}

            {/* Solution */}
            {project.solution && (
              <Reveal delayMs={80}>
                <SpotlightCard accent="cyan" className="p-6 sm:p-7 rounded-xl studio-card border-green/30 h-full">
                  <div className="flex items-center gap-2 text-xs font-mono text-green mb-3">
                    <Lightbulb size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>OUR ARCHITECTURE</span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-text mb-2">The Solution</h3>
                  <p className="text-sm text-muted leading-relaxed">
                    {project.solution}
                  </p>
                </SpotlightCard>
              </Reveal>
            )}
          </section>
        )}

        {/* Engineering Approach */}
        {project.approach && (
          <section className="p-6 sm:p-8 rounded-xl border border-border bg-surface space-y-3">
            <h2 className="font-display text-xl font-bold text-text flex items-center gap-2">
              <Cpu size={18} className="text-amber" />
              Technical & Architectural Approach
            </h2>
            <p className="text-sm text-muted leading-relaxed">
              {project.approach}
            </p>
          </section>
        )}

        {/* Key Features */}
        {project.keyFeatures && project.keyFeatures.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-bold text-text flex items-center gap-2">
              <span className="font-mono text-cyan text-base font-normal">// 02</span>
              Key Technical Features
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {project.keyFeatures.map((feat, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-lg border border-border bg-surface flex items-start gap-3"
                >
                  <CheckCircle2 size={16} className="text-cyan shrink-0 mt-0.5" />
                  <span className="text-xs sm:text-sm text-text/90 leading-snug">
                    {feat}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Technologies Employed */}
        {project.technologies && project.technologies.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-display text-xl font-bold text-text flex items-center gap-2">
              <Layers size={18} className="text-cyan" />
              Technologies &amp; Frameworks
            </h2>
            <div className="flex flex-wrap gap-2">
              {project.technologies.map((t) => (
                <span
                  key={t}
                  className="px-3 py-1.5 rounded-lg border border-border bg-surface text-xs font-mono text-text flex items-center gap-2"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-amber"></span>
                  {t}
                </span>
              ))}
            </div>
          </section>
        )}

        {/* Project Screenshots Gallery */}
        {Array.isArray(project.images) && project.images.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-bold text-text flex items-center gap-2">
              <span className="font-mono text-cyan text-base font-normal">// 03</span>
              Product Screenshots &amp; UI Gallery
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {project.images.map((imgUrl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  className="group relative h-48 rounded-xl overflow-hidden border border-border bg-surface2 text-left focus:outline-none focus:border-amber"
                >
                  <img
                    src={optimizeImageUrl(imgUrl, { width: 800, height: 480, quality: 80 })}
                    alt={`${project.title} screenshot ${idx + 1}`}
                    width={800}
                    height={480}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-ink/85 border border-border text-[10px] font-mono text-cyan opacity-0 group-hover:opacity-100 transition-opacity">
                    expand()
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Results & Metrics */}
        {(project.challenges || project.results) && (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
            {project.challenges && (
              <div className="p-6 rounded-xl border border-border bg-surface">
                <h3 className="font-display text-base font-bold text-text mb-2">
                  Obstacles Overcome
                </h3>
                <p className="text-xs sm:text-sm text-muted leading-relaxed">
                  {project.challenges}
                </p>
              </div>
            )}

            {project.results && (
              <div className="p-6 rounded-xl border border-border bg-surface">
                <h3 className="font-display text-base font-bold text-text mb-2 text-green">
                  Measurable Impact & Metrics
                </h3>
                <p className="text-xs sm:text-sm text-muted leading-relaxed">
                  {project.results}
                </p>
              </div>
            )}
          </section>
        )}

        {/* Studio Production Standards Scorecard */}
        <section className="p-6 sm:p-8 rounded-2xl border border-border bg-surface2/40 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-text flex items-center gap-2">
              <Gauge size={18} className="text-amber" />
              Architecture & Production Standards
            </h2>
            <span className="text-[11px] font-mono text-cyan bg-cyan/10 border border-cyan/30 px-2.5 py-0.5 rounded-full self-start sm:self-auto">
              // Studio Benchmark
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
            <div className="p-4 rounded-xl border border-border bg-surface flex items-start gap-3">
              <Zap size={18} className="text-amber shrink-0 mt-0.5" />
              <div>
                <div className="font-mono text-xs font-bold text-text">95+ Performance</div>
                <div className="text-[11px] text-muted">Lighthouse Web Vitals</div>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-border bg-surface flex items-start gap-3">
              <Cpu size={18} className="text-cyan shrink-0 mt-0.5" />
              <div>
                <div className="font-mono text-xs font-bold text-text">&lt;100ms Backend</div>
                <div className="text-[11px] text-muted">Database Query SLA</div>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-border bg-surface flex items-start gap-3">
              <ShieldCheck size={18} className="text-green shrink-0 mt-0.5" />
              <div>
                <div className="font-mono text-xs font-bold text-text">Strict Security</div>
                <div className="text-[11px] text-muted">Sanitization & CSP</div>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-border bg-surface flex items-start gap-3">
              <CheckCircle2 size={18} className="text-amber shrink-0 mt-0.5" />
              <div>
                <div className="font-mono text-xs font-bold text-text">100% Hand-Coded</div>
                <div className="text-[11px] text-muted">Clean Component Tree</div>
              </div>
            </div>
          </div>
        </section>

        {/* High-Conversion "Want a System Like This?" Card */}
        <section className="p-5 sm:p-8 lg:p-10 rounded-2xl border border-border bg-gradient-to-br from-surface via-surface to-surface2 relative overflow-hidden shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-amber">
              <Sparkles size={13} />
              <span>Tailored Digital Engineering</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-text">
              Want a similar system built for your company?
            </h2>
            <p className="text-xs sm:text-sm text-muted leading-relaxed">
              Skip agency bureaucracy. Speak directly with {settings?.founders?.length ? settings.founders.join(' & ') : (settings?.companyName || 'our engineering founders')} to architect, design, and deploy a custom solution tailored to your product roadmap.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0 w-full md:w-auto">
            <MagneticButton strength={0.18}>
              <Link
                viewTransition
                to={`/contact?service=${encodeURIComponent(project.category || 'Custom Engineering')}&project=${encodeURIComponent(project.slug)}`}
                className="block px-6 py-3 rounded-lg text-xs font-mono font-semibold bg-amber text-ink hover:bg-amber/90 transition-all text-center shadow-glow-amber/20 shadow-md btn-micro"
              >
                Build a Similar Project →
              </Link>
            </MagneticButton>
            <Link
              viewTransition
              to="/services"
              className="px-5 py-3 rounded-lg text-xs font-mono text-muted hover:text-text border border-border bg-surface2 text-center transition-colors btn-micro"
            >
              Explore Services
            </Link>
          </div>
        </section>
      </div>

      {/* Next Project Footer Bar */}
      {nextProject && (
        <div className="mt-16 pt-10 border-t border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="font-mono text-xs text-muted">Next Case Study</p>
            <h2 className="font-display text-lg font-bold text-text hover:text-amber">
              <Link viewTransition to={`/projects/${nextProject.slug}`}>
                {nextProject.title} →
              </Link>
            </h2>
          </div>
          <Link
            viewTransition
            to="/projects"
            className="px-4 py-2 rounded-lg bg-surface border border-border text-xs font-mono text-muted hover:text-text btn-micro"
          >
            view_all_projects()
          </Link>
        </div>
      )}
      {/* Interactive Responsive Lightbox Modal for Gallery (portaled to body for true viewport centering) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {lightboxImage && (
              <motion.div
                key="project-lightbox"
                variants={modalBackdropVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                role="dialog"
                aria-modal="true"
                aria-label="Project screenshot lightbox"
                onClick={() => setLightboxIndex(null)}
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
                className="fixed inset-0 z-[120] bg-ink/95 backdrop-blur-md flex flex-col justify-between p-3 sm:p-6 overflow-hidden"
              >
                {/* Top Header Bar */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="shrink-0 w-full max-w-6xl mx-auto flex items-center justify-between gap-3 py-1"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="px-2.5 py-1 rounded-lg bg-surface2/90 border border-border text-xs font-mono text-cyan shrink-0">
                      {lightboxIndex + 1} / {galleryImages.length}
                    </span>
                    <span className="font-mono text-xs text-muted truncate hidden xs:inline">
                      {project.title}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(null)}
                    autoFocus
                    aria-label="Close screenshot preview"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface2 border border-border text-xs font-mono text-text hover:border-amber transition-colors btn-micro shrink-0"
                  >
                    <X size={14} />
                    <span>close [esc]</span>
                  </button>
                </div>

                {/* Center Image Stage */}
                <div className="flex-1 min-h-0 w-full max-w-6xl mx-auto flex items-center justify-center gap-3 sm:gap-5 py-2 sm:py-4">
                  {galleryImages.length > 1 && (
                    <button
                      type="button"
                      onClick={handlePrevImage}
                      aria-label="Previous screenshot"
                      className="hidden sm:flex shrink-0 p-3 rounded-full bg-surface2/90 border border-border text-text hover:border-amber hover:text-amber transition-colors btn-micro"
                    >
                      <ChevronLeft size={20} />
                    </button>
                  )}

                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="relative flex-1 h-full min-w-0 min-h-0 flex items-center justify-center"
                  >
                    <motion.img
                      key={lightboxImage}
                      variants={modalPanelVariants}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      src={optimizeImageUrl(lightboxImage, { width: 1400, quality: 88 })}
                      alt={`${project.title} screenshot ${lightboxIndex + 1}`}
                      decoding="async"
                      className="max-w-full max-h-full w-auto h-auto rounded-xl border border-border shadow-2xl object-contain select-none"
                    />
                  </div>

                  {galleryImages.length > 1 && (
                    <button
                      type="button"
                      onClick={handleNextImage}
                      aria-label="Next screenshot"
                      className="hidden sm:flex shrink-0 p-3 rounded-full bg-surface2/90 border border-border text-text hover:border-amber hover:text-amber transition-colors btn-micro"
                    >
                      <ChevronRight size={20} />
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
                        className="flex-1 py-2.5 px-4 rounded-xl bg-surface2 border border-border text-xs font-mono text-text flex items-center justify-center gap-1.5 active:scale-95"
                      >
                        <ChevronLeft size={15} />
                        <span>Prev</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleNextImage}
                        aria-label="Next screenshot"
                        className="flex-1 py-2.5 px-4 rounded-xl bg-surface2 border border-border text-xs font-mono text-text flex items-center justify-center gap-1.5 active:scale-95"
                      >
                        <span>Next</span>
                        <ChevronRight size={15} />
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
                              ? 'border-amber ring-2 ring-amber/40 scale-105'
                              : 'border-border/70 opacity-60 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={optimizeImageUrl(thumbUrl, { width: 160, height: 100, quality: 70 })}
                            alt=""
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
