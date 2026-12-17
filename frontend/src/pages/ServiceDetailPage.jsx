import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Cpu,
  Layers,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { getServices, getProjects, getSettings } from '../api/client';
import ProjectCard from '../components/ProjectCard';
import FaqAccordion from '../components/FaqAccordion';
import SEO, { SITE_ORIGIN } from '../components/SEO';
import { toSlug, SERVICE_OG_IMAGES } from '../utils/seoHelpers';
import { ServiceDetailSkeleton } from '../components/SkeletonLoader';
import { Reveal, KineticText, MagneticButton } from '../components/MotionPrimitives';
import { Badge, Breadcrumbs, Button, Card, EmptyState } from '../components/ui';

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
      <div className="pt-[116px] sm:pt-32 pb-28 max-w-xl mx-auto px-5 sm:px-8">
        <SEO
          title="Service Not Found"
          description="The requested engineering service module could not be found."
          path={`/services/${slug}`}
          noindex
        />
        <EmptyState
          icon={Layers}
          title="Service module not found"
          description="Explore our active custom web development and API services."
          action={{ label: 'Back to All Services', to: '/services' }}
        />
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

      <Breadcrumbs
        className="mb-8"
        items={[
          { label: 'Home', to: '/' },
          { label: 'Services', to: '/services' },
          { label: service.title },
        ]}
      />

      {/* Hero Header */}
      <header className="space-y-5 mb-14 pb-10 border-b border-border">
        <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono">
          {service.code && (
            <Badge variant="emerald" mono size="md">
              // {service.code}
            </Badge>
          )}
          <Badge variant="mint" mono size="md">
            {displayPrice}
          </Badge>
          {service.typicalTimeline && (
            <span className="flex items-center gap-1.5 text-ink-muted">
              <Clock className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
              <span>Timeline: {service.typicalTimeline}</span>
            </span>
          )}
        </div>

        <h1 className="font-display text-3xl sm:text-5xl font-bold text-ink leading-tight tracking-tight">
          <KineticText text={service.title} />
        </h1>

        <p className="text-base sm:text-lg text-ink-muted leading-relaxed max-w-3xl font-sans">
          {service.overview || service.description || service.shortDescription}
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <MagneticButton strength={0.14}>
            <Button
              as={Link}
              viewTransition
              to={`/contact?service=${encodeURIComponent(service.title)}`}
              variant="primary"
              size="lg"
              rightIcon={<ArrowRight className="w-4 h-4 arrow-nudge-icon" />}
              className="group"
            >
              Start {service.title} Project
            </Button>
          </MagneticButton>
          <Button
            as={Link}
            viewTransition
            to="/services#estimator"
            variant="outline"
            size="lg"
          >
            Calculate Custom Scope
          </Button>
        </div>
      </header>

      {/* Problems Solved & Key Deliverables */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-16">
        <Reveal>
          <Card padding="lg" className="space-y-4 h-full">
            <div className="flex items-center gap-2 text-xs font-mono text-amber-700 font-semibold uppercase tracking-wider">
              <Zap className="w-4 h-4" aria-hidden="true" />
              <span>Business Challenges Addressed</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-ink">Problems We Solve</h2>
            <ul className="space-y-3 text-sm text-ink-muted font-sans">
              {(service.problemsSolved && service.problemsSolved.length > 0
                ? service.problemsSolved
                : [
                    'Slow initial page loads and poor mobile Core Web Vitals hurting conversion rates',
                    'Rigid, fragile legacy architectures that stall feature delivery',
                    'Security vulnerabilities, unvalidated forms, and missing search engine indexing',
                  ]
              ).map((problem, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="text-amber-700 font-bold mt-0.5" aria-hidden="true">›</span>
                  <span>{problem}</span>
                </li>
              ))}
            </ul>
          </Card>
        </Reveal>

        <Reveal delayMs={80}>
          <Card variant="mint" padding="lg" className="space-y-4 h-full">
            <div className="flex items-center gap-2 text-xs font-mono text-emerald-800 font-semibold uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Production Outcomes</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-ink">
              Deliverables &amp; Engineering Scope
            </h2>
            <ul className="space-y-3 text-sm text-ink-muted font-sans">
              {(service.deliverables && service.deliverables.length > 0
                ? service.deliverables
                : [{ text: 'Clean full-stack source code with 100% repository & IP ownership' }]
              ).map((item, idx) => {
                const label = typeof item === 'string' ? item : item?.text;
                if (!label) return null;
                return (
                  <li key={idx} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-1" aria-hidden="true" />
                    <span>{label}</span>
                  </li>
                );
              })}
            </ul>
          </Card>
        </Reveal>
      </section>

      {/* Core Tech Stack */}
      {service.technologies && service.technologies.length > 0 && (
        <Card variant="subtle" padding="lg" className="mb-16 space-y-4">
          <div className="flex items-center gap-2 text-xs font-mono text-teal-700 font-semibold uppercase tracking-wider">
            <Cpu className="w-4 h-4" aria-hidden="true" />
            <span>Production Technology Stack</span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-ink">
            Tools &amp; Frameworks Used for {service.title}
          </h2>
          <div className="flex flex-wrap gap-2 pt-1">
            {service.technologies.map((tech) => (
              <Badge key={tech} variant="outline" mono size="md">
                {tech}
              </Badge>
            ))}
          </div>
        </Card>
      )}

      {/* Delivery Process Overview */}
      {processSteps.length > 0 && (
        <section className="mb-16 space-y-6">
          <div>
            <p className="font-mono text-xs text-emerald-700 font-semibold uppercase tracking-wider mb-1">
              // Execution Workflow
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
              How We Architect &amp; Ship
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {processSteps.map((step, idx) => (
              <Card key={idx} padding="md" className="space-y-2">
                <span className="font-mono text-xs text-emerald-700 font-bold">0{idx + 1}</span>
                <h3 className="font-display text-base font-bold text-ink">{step.title}</h3>
                <p className="text-xs text-ink-muted leading-relaxed">{step.description || step.desc}</p>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Related Case Studies */}
      {relatedProjects.length > 0 && (
        <section className="mb-16 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs text-teal-700 font-semibold uppercase tracking-wider mb-1">
                // Proof in Production
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
                Related Case Studies &amp; Deployments
              </h2>
            </div>
            <Link to="/projects" className="font-mono text-xs text-emerald-700 font-semibold hover:underline">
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
            <p className="font-mono text-xs text-emerald-700 font-semibold uppercase tracking-wider mb-1">
              // Service Questions
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
              Frequently Asked Questions
            </h2>
          </div>
          <FaqAccordion customFaqs={settings.faqs.slice(0, 4)} />
        </section>
      )}

      {/* Other Services Internal Links */}
      {otherServices.length > 0 && (
        <section className="mb-16 pt-10 border-t border-border space-y-5">
          <h2 className="font-display text-xl font-bold text-ink flex items-center gap-2">
            <Layers className="w-5 h-5 text-emerald-700" aria-hidden="true" />
            <span>Explore Other Engineering Services</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {otherServices.map((other) => (
              <Link
                key={other.id}
                to={`/services/${toSlug(other.title)}`}
                className="p-5 rounded-2xl border border-border bg-surface shadow-card hover:border-emerald-300 hover:shadow-card-hover transition-all space-y-1.5"
              >
                <h3 className="font-display font-bold text-sm text-ink">{other.title}</h3>
                <p className="text-xs text-ink-muted line-clamp-2 leading-relaxed">
                  {other.shortDescription || other.overview}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Final Conversion CTA */}
      <Card
        variant="elevated"
        className="p-6 sm:p-10 text-center space-y-4 bg-gradient-to-br from-surface via-surface to-emerald-50/70 dark:to-[#1A2230]/80"
      >
        <Badge variant="emerald" mono size="sm" icon={<Sparkles className="w-3 h-3" />}>
          Direct Founder Consultation
        </Badge>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
          Ready to Build Your {service.title}?
        </h2>
        <p className="text-sm text-ink-muted max-w-xl mx-auto leading-relaxed">
          Discuss architecture, fixed milestone pricing, and launch timelines directly with founders Akshat Gupta &amp; Vasu Singhal.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <MagneticButton strength={0.14}>
            <Button
              as={Link}
              viewTransition
              to={`/contact?service=${encodeURIComponent(service.title)}`}
              variant="primary"
              size="lg"
              rightIcon={<ArrowRight className="w-4 h-4 arrow-nudge-icon" />}
              className="group"
            >
              Request Project Quote
            </Button>
          </MagneticButton>
          <Button as={Link} viewTransition to="/services" variant="outline" size="lg">
            All Engineering Services
          </Button>
        </div>
      </Card>
    </div>
  );
}
