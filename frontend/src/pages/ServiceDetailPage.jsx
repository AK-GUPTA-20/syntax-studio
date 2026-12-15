import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Cpu,
  Layers,
  ShieldCheck,
  Sparkles,
  Zap
} from 'lucide-react';
import { getServices, getProjects, getSettings } from '../api/client';
import ProjectCard from '../components/ProjectCard';
import FaqAccordion from '../components/FaqAccordion';
import SEO, { SITE_ORIGIN } from '../components/SEO';
import { toSlug, SERVICE_OG_IMAGES } from '../utils/seoHelpers';
import { ServiceDetailSkeleton } from '../components/SkeletonLoader';
import { Reveal, SpotlightCard, KineticText, MagneticButton } from '../components/MotionPrimitives';

export default function ServiceDetailPage() {
  const { slug } = useParams();
  const [services, setServices] = useState([]);
  const [projects, setProjects] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadServiceDetail() {
      setLoading(true);
      try {
        const [servData, projData, settData] = await Promise.all([
          getServices(),
          getProjects(),
          getSettings().catch(() => null),
        ]);
        setServices(servData || []);
        setProjects(projData || []);
        setSettings(settData || null);
      } catch (err) {
        console.error('Failed to load service detail:', err);
      } finally {
        setLoading(false);
      }
    }
    loadServiceDetail();
    window.scrollTo(0, 0);
  }, [slug]);

  const service = useMemo(() => {
    const enabled = services.filter((s) => s.enabled !== false);
    return enabled.find(
      (s) => toSlug(s.title) === slug || String(s.id) === slug || toSlug(s.code || '') === slug
    );
  }, [services, slug]);

  const otherServices = useMemo(() => {
    if (!service) return [];
    return services
      .filter((s) => s.enabled !== false && toSlug(s.title) !== toSlug(service.title))
      .slice(0, 3);
  }, [services, service]);

  const relatedProjects = useMemo(() => {
    if (!service || projects.length === 0) return [];
    const techSet = new Set((service.technologies || []).map((t) => String(t).toLowerCase()));
    const titleWords = String(service.title || '')
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 3);

    const scored = projects.map((proj) => {
      let score = 0;
      const projTechs = (proj.technologies || []).map((t) => String(t).toLowerCase());
      for (const pt of projTechs) {
        if (techSet.has(pt)) score += 2;
      }
      const haystack = `${proj.category || ''} ${proj.title || ''} ${proj.shortDescription || ''}`.toLowerCase();
      for (const word of titleWords) {
        if (haystack.includes(word)) score += 1;
      }
      return { proj, score };
    });

    const matches = scored.filter((item) => item.score > 0).sort((a, b) => b.score - a.score);
    if (matches.length > 0) return matches.slice(0, 2).map((m) => m.proj);
    return [...projects].sort((a, b) => (Number(a.priority) || 999) - (Number(b.priority) || 999)).slice(0, 2);
  }, [service, projects]);

  if (loading) {
    return <ServiceDetailSkeleton />;
  }

  if (!service) {
    return (
      <div className="pt-[116px] sm:pt-32 pb-28 max-w-xl mx-auto px-5 sm:px-8 text-center space-y-4">
        <SEO
          title="Service Not Found"
          description="The requested engineering service module could not be found."
          path={`/services/${slug}`}
          noindex
        />
        <p className="font-mono text-xs text-red">// 404</p>
        <h1 className="font-display text-2xl font-bold text-text">Service module not found</h1>
        <p className="text-sm text-muted">Explore our active custom web development and API services below.</p>
        <Link
          to="/services"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-surface border border-border text-xs font-mono text-amber hover:bg-surface2"
        >
          <ArrowLeft size={14} /> Back to All Services
        </Link>
      </div>
    );
  }

  const canonicalSlug = toSlug(service.title);
  const currencySymbol = settings?.paymentDetails?.currencySymbol || '₹';
  const displayPrice = service.priceLabel
    ? service.priceLabel
    : service.price > 0
    ? `${currencySymbol}${Number(service.price).toLocaleString('en-IN')}`
    : 'Custom Sprint Quote';
  const metaDescription = (
    service.shortDescription ||
    service.overview ||
    `${service.title} by Syntax Studio — custom website and full-stack application development built for speed, security, and measurable ROI.`
  ).slice(0, 158);

  const serviceSchema = [
    {
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: service.title,
      serviceType: service.title,
      description: service.overview || service.shortDescription || metaDescription,
      provider: {
        '@type': 'Organization',
        name: settings?.companyName || 'Syntax Studio',
        url: SITE_ORIGIN,
      },
      url: `${SITE_ORIGIN}/services/${canonicalSlug}`,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
        { '@type': 'ListItem', position: 2, name: 'Services', item: `${SITE_ORIGIN}/services` },
        { '@type': 'ListItem', position: 3, name: service.title, item: `${SITE_ORIGIN}/services/${canonicalSlug}` },
      ],
    },
  ];

  const processSteps = Array.isArray(settings?.processSteps) ? settings.processSteps.slice(0, 4) : [];

  return (
    <div className="relative pt-[116px] sm:pt-28 pb-24 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 overflow-x-clip">
      <div
        aria-hidden="true"
        className="aurora-glow absolute top-14 left-1/2 -translate-x-1/2 w-[320px] sm:w-[660px] h-[240px] rounded-full pointer-events-none -z-10"
      />
      <SEO
        title={service.title}
        description={metaDescription}
        path={`/services/${canonicalSlug}`}
        image={service.coverImage || SERVICE_OG_IMAGES[canonicalSlug] || '/images/og-services.png'}
        imageAlt={`${service.title} — Syntax Studio Engineering Service`}
        structuredData={serviceSchema}
      />

      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-mono text-muted mb-8">
        <Link to="/services" className="hover:text-text flex items-center gap-1 min-h-[24px]">
          <ArrowLeft size={13} />
          <span>~/services</span>
        </Link>
        <span className="text-border">/</span>
        <span className="text-amber truncate">{canonicalSlug}</span>
      </nav>

      {/* Hero Header */}
      <header className="space-y-5 mb-14 pb-10 border-b border-border">
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
          {service.code && (
            <span className="px-2.5 py-1 rounded bg-amber/10 border border-amber/30 text-amber font-semibold">
              // {service.code}
            </span>
          )}
          <span className="px-2.5 py-1 rounded bg-surface2 border border-border text-text font-semibold">
            {displayPrice}
          </span>
          {service.typicalTimeline && (
            <span className="flex items-center gap-1.5 text-muted">
              <Clock size={13} className="text-cyan" />
              <span>Timeline: {service.typicalTimeline}</span>
            </span>
          )}
        </div>

        <h1 className="font-display text-3xl sm:text-5xl font-bold text-text leading-tight">
          <KineticText text={service.title} />
        </h1>

        <p className="text-base sm:text-lg text-muted leading-relaxed max-w-3xl font-sans">
          {service.overview || service.description || service.shortDescription}
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <MagneticButton strength={0.18}>
            <Link
              viewTransition
              to={`/contact?service=${encodeURIComponent(service.title)}`}
              className="group inline-flex items-center gap-2 px-6 py-3 rounded-lg text-xs font-mono font-semibold bg-amber text-ink hover:bg-amber/90 transition-all shadow-sm btn-micro"
            >
              <span>Start {service.title} Project</span>
              <ArrowRight size={14} className="arrow-nudge-icon" />
            </Link>
          </MagneticButton>
          <Link
            viewTransition
            to="/services#estimator"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-lg text-xs font-mono border border-border bg-surface text-text hover:border-cyan/50 hover:text-cyan transition-all btn-micro"
          >
            <span>Calculate Custom Scope</span>
          </Link>
        </div>
      </header>

      {/* Problems Solved & Key Deliverables */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-16">
        <Reveal>
          <SpotlightCard accent="amber" className="p-6 sm:p-8 rounded-2xl bento-card space-y-4 h-full">
          <div className="flex items-center gap-2 text-xs font-mono text-amber uppercase tracking-wider">
            <Zap size={14} />
            <span>Business Challenges Addressed</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-text">
            Problems We Solve
          </h2>
          <ul className="space-y-3 text-sm text-muted font-sans">
            {(service.problemsSolved && service.problemsSolved.length > 0
              ? service.problemsSolved
              : [
                  'Slow initial page loads and poor mobile Core Web Vitals hurting conversion rates',
                  'Rigid, fragile legacy architectures that stall feature delivery',
                  'Security vulnerabilities, unvalidated forms, and missing search engine indexing'
                ]
            ).map((problem, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="text-amber font-bold mt-0.5">›</span>
                <span>{problem}</span>
              </li>
            ))}
          </ul>
          </SpotlightCard>
        </Reveal>

        <Reveal delayMs={80}>
          <SpotlightCard accent="cyan" className="p-6 sm:p-8 rounded-2xl bento-card space-y-4 h-full">
          <div className="flex items-center gap-2 text-xs font-mono text-green uppercase tracking-wider">
            <ShieldCheck size={14} />
            <span>Production Outcomes</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-text">
            Deliverables &amp; Engineering Scope
          </h2>
          <ul className="space-y-3 text-sm text-muted font-sans">
            {(service.deliverables && service.deliverables.length > 0
              ? service.deliverables
              : [{ text: 'Clean full-stack source code with 100% repository & IP ownership' }]
            ).map((item, idx) => {
              const label = typeof item === 'string' ? item : item?.text;
              if (!label) return null;
              return (
                <li key={idx} className="flex items-start gap-2.5">
                  <CheckCircle2 size={15} className="text-green shrink-0 mt-1" />
                  <span>{label}</span>
                </li>
              );
            })}
          </ul>
          </SpotlightCard>
        </Reveal>
      </section>

      {/* Core Tech Stack */}
      {service.technologies && service.technologies.length > 0 && (
        <section className="p-6 sm:p-8 rounded-2xl border border-border bg-surface2/40 mb-16 space-y-4">
          <div className="flex items-center gap-2 text-xs font-mono text-cyan uppercase tracking-wider">
            <Cpu size={14} />
            <span>Production Technology Stack</span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-text">
            Tools &amp; Frameworks Used for {service.title}
          </h2>
          <div className="flex flex-wrap gap-2 pt-1">
            {service.technologies.map((tech) => (
              <span
                key={tech}
                className="px-3 py-1.5 rounded-lg text-xs font-mono bg-surface border border-border text-text"
              >
                {tech}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Delivery Process Overview */}
      {processSteps.length > 0 && (
        <section className="mb-16 space-y-6">
          <div>
            <p className="font-mono text-xs text-amber uppercase tracking-wider mb-1">// Execution Workflow</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-text">
              How We Architect &amp; Ship
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {processSteps.map((step, idx) => (
              <div key={idx} className="p-5 rounded-xl border border-border bg-surface space-y-2">
                <span className="font-mono text-xs text-cyan font-bold">0{idx + 1}</span>
                <h3 className="font-display text-base font-bold text-text">{step.title}</h3>
                <p className="text-xs text-muted leading-relaxed">{step.description || step.desc}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Related Case Studies */}
      {relatedProjects.length > 0 && (
        <section className="mb-16 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs text-cyan uppercase tracking-wider mb-1">// Proof in Production</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-text">
                Related Case Studies &amp; Deployments
              </h2>
            </div>
            <Link to="/projects" className="font-mono text-xs text-amber hover:underline">
              Explore all projects →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {relatedProjects.map((proj) => (
              <ProjectCard key={proj.id} project={proj} />
            ))}
          </div>
        </section>
      )}

      {/* Service FAQs */}
      {Array.isArray(settings?.faqs) && settings.faqs.length > 0 && (
        <section className="mb-16 space-y-6">
          <div>
            <p className="font-mono text-xs text-amber uppercase tracking-wider mb-1">// Service Questions</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-text">
              Frequently Asked Questions
            </h2>
          </div>
          <FaqAccordion customFaqs={settings.faqs.slice(0, 4)} />
        </section>
      )}

      {/* Other Services Internal Links */}
      {otherServices.length > 0 && (
        <section className="mb-16 pt-10 border-t border-border space-y-5">
          <h2 className="font-display text-xl font-bold text-text flex items-center gap-2">
            <Layers size={18} className="text-cyan" />
            <span>Explore Other Engineering Services</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {otherServices.map((other) => (
              <Link
                key={other.id}
                to={`/services/${toSlug(other.title)}`}
                className="p-4 rounded-xl border border-border bg-surface hover:border-cyan/50 transition-all space-y-1.5"
              >
                <h3 className="font-display font-bold text-sm text-text">{other.title}</h3>
                <p className="text-xs text-muted line-clamp-2">{other.shortDescription || other.overview}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Final Conversion CTA */}
      <section className="p-6 sm:p-10 rounded-2xl border border-border bg-surface text-center space-y-4">
        <div className="inline-flex items-center gap-1.5 font-mono text-xs text-amber">
          <Sparkles size={14} />
          <span>Direct Founder Consultation</span>
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-text">
          Ready to Build Your {service.title}?
        </h2>
        <p className="text-sm text-muted max-w-xl mx-auto">
          Discuss architecture, fixed milestone pricing, and launch timelines directly with founders Akshat Gupta &amp; Vasu Singhal.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <MagneticButton strength={0.18}>
            <Link
              viewTransition
              to={`/contact?service=${encodeURIComponent(service.title)}`}
              className="group inline-flex items-center gap-2 px-6 py-3 rounded-lg text-xs font-mono font-semibold bg-amber text-ink hover:bg-amber/90 transition-all btn-micro"
            >
              <span>Request Project Quote</span>
              <ArrowRight size={14} className="arrow-nudge-icon" />
            </Link>
          </MagneticButton>
          <Link
            viewTransition
            to="/services"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-lg text-xs font-mono border border-border bg-surface2 text-text hover:border-cyan/50 btn-micro"
          >
            <span>All Engineering Services</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
