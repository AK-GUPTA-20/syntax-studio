import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Calculator,
  Layers,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { getProjects, getTeam, getTestimonials, getSettings } from '../api/client';
import ProjectCard from '../components/ProjectCard';
import TeamCard from '../components/TeamCard';
import TestimonialCard from '../components/TestimonialCard';
import TerminalBox from '../components/TerminalBox';
import {
  ProjectSkeleton,
  TestimonialSkeleton,
  ComparisonSkeleton,
  RoadmapSkeleton,
  FaqSkeleton,
} from '../components/SkeletonLoader';
import SEO, { SITE_ORIGIN } from '../components/SEO';
import {
  Reveal,
  AnimatedMetric,
  SpotlightCard,
  MagneticButton,
  KineticText,
} from '../components/MotionPrimitives';
import { useGsapScrollChoreography } from '../motion/useSmoothScrollAndGsap';

const AgencyComparison = lazy(() => import('../components/AgencyComparison'));
const ProcessRoadmap = lazy(() => import('../components/ProcessRoadmap'));
const FaqAccordion = lazy(() => import('../components/FaqAccordion'));
const TechStackTicker = lazy(() => import('../components/TechStackTicker'));
const UnlockableCaseStudy = lazy(() => import('../components/cro/UnlockableCaseStudy'));
const HeroArchitectureCanvas = lazy(() => import('../components/HeroArchitectureCanvas'));

/**
 * Computes balanced asymmetric Bento Grid column spans on 6-col desktop grids
 * so dynamic capability arrays from Firestore always fill rows cleanly.
 */
function getBentoColSpan(idx, total) {
  if (total === 1) return 'lg:col-span-6';
  if (total === 2) return 'lg:col-span-3';
  if (total === 3) return idx === 0 ? 'lg:col-span-6' : 'lg:col-span-3';
  if (total === 4) {
    // 4-2 / 2-4 editorial asymmetry
    return idx === 0 || idx === 3 ? 'lg:col-span-4' : 'lg:col-span-2';
  }
  if (total === 5) {
    return idx < 2 ? 'lg:col-span-3' : 'lg:col-span-2';
  }
  // 6+ items: first 2 wide hero capabilities (3 cols each), next 3 standard (2 cols each), then 3/2 alternating
  if (idx < 2) return 'lg:col-span-3';
  const rem = total - 2;
  if (rem % 3 === 0) return 'lg:col-span-2';
  if (idx >= total - (rem % 3)) return rem % 3 === 1 ? 'lg:col-span-6' : 'lg:col-span-3';
  return 'lg:col-span-2';
}

export default function HomePage() {
  const [projects, setProjects] = useState([]);
  const [team, setTeam] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mount3D, setMount3D] = useState(false);
  const pageRef = useRef(null);

  // Defer 3D chunk fetch until browser is idle on desktop so LCP is uncontested
  useEffect(() => {
    if (typeof window === 'undefined' || window.innerWidth < 768) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return undefined;

    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(() => setMount3D(true), { timeout: 1200 });
      return () => window.cancelIdleCallback?.(id);
    }
    const timer = setTimeout(() => setMount3D(true), 450);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    async function loadHomeData() {
      try {
        const [projRes, teamRes, testRes, settRes] = await Promise.all([
          getProjects({ featured: 'true' }),
          getTeam(),
          getTestimonials(),
          getSettings().catch(() => null),
        ]);
        setProjects(projRes || []);
        setTeam(teamRes || []);
        setTestimonials(testRes || []);
        setSettings(settRes || null);
      } catch (err) {
        console.error('Failed to load home page data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadHomeData();
  }, []);

  useGsapScrollChoreography(pageRef, [loading, projects.length]);

  const displayedCapabilities =
    settings?.capabilities && settings.capabilities.length > 0
      ? [...settings.capabilities]
          .map((c) =>
            typeof c === 'string'
              ? { title: c, desc: 'Specialized engineering capability provided by our studio.' }
              : c
          )
          .sort((a, b) => (Number(a.priority) || 999) - (Number(b.priority) || 999))
      : [];

  const top4PriorityProjects = [...projects]
    .sort((a, b) => (Number(a.priority) || 999) - (Number(b.priority) || 999))
    .slice(0, 4);

  const displayedStats = settings?.stats || [];

  const homeSchema = [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: settings?.companyName || 'Syntax Studio',
      url: SITE_ORIGIN,
      logo: `${SITE_ORIGIN}/images/og-preview.png`,
      description:
        '2-person digital engineering agency founded by Akshat Gupta & Vasu Singhal specializing in React, Node.js, REST APIs, and Cloud Firestore architecture.',
      founders: [
        { '@type': 'Person', name: 'Akshat Gupta', url: `${SITE_ORIGIN}/team/akshat-gupta` },
        { '@type': 'Person', name: 'Vasu Singhal', url: `${SITE_ORIGIN}/team/vasu-singhal` },
      ],
      contactPoint: {
        '@type': 'ContactPoint',
        contactType: 'sales',
        email: settings?.contactEmail || 'contact@syntaxstudio.dev',
        availableLanguage: ['English', 'Hindi'],
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: settings?.companyName || 'Syntax Studio',
      url: SITE_ORIGIN,
    },
    ...(Array.isArray(settings?.faqs) && settings.faqs.length > 0
      ? [
          {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: settings.faqs
              .map((f) => ({
                q: (f?.question || f?.q || '').trim(),
                a: (f?.answer || f?.a || '').trim(),
              }))
              .filter((f) => f.q && f.a)
              .map((f) => ({
                '@type': 'Question',
                name: f.q,
                acceptedAnswer: { '@type': 'Answer', text: f.a },
              })),
          },
        ]
      : []),
  ];

  const heroTitleText =
    settings?.tagline || 'We build websites & APIs that move businesses forward.';

  return (
    <div ref={pageRef} className="relative">
      <SEO
        title="Syntax Studio — Custom Web Development, MERN Stack & Scalable APIs"
        description="Custom website development, MERN stack web apps, e-commerce platforms & scalable Node.js APIs built by founders Akshat Gupta & Vasu Singhal. Get a free quote."
        path="/"
        image="/images/og-preview.png"
        imageAlt="Syntax Studio — Full-Stack Web Apps, APIs & Cloud Architecture"
        structuredData={homeSchema}
      />

      {/* 1. HERO SECTION WITH ARCHITECTURAL GRID, AURORA GLOW & 3D DEPTH */}
      <section className="relative pt-[116px] pb-16 sm:pt-28 md:pt-32 md:pb-24 overflow-hidden">
        <div
          aria-hidden="true"
          className="tech-grid absolute inset-x-0 top-0 h-[580px] opacity-35 pointer-events-none"
          style={{
            maskImage: 'radial-gradient(ellipse 80% 70% at 50% 20%, black, transparent)',
            WebkitMaskImage: 'radial-gradient(ellipse 80% 70% at 50% 20%, black, transparent)',
          }}
        />
        <div
          aria-hidden="true"
          data-gsap-parallax="-32"
          className="aurora-glow absolute -top-6 left-1/2 -translate-x-1/2 w-[340px] sm:w-[760px] h-[260px] sm:h-[380px] rounded-full pointer-events-none"
        />

        <div className="max-w-7xl mx-auto px-5 sm:px-8 relative z-10">
          {/* Top Announcement Pill */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-2 text-xs font-mono mb-6 text-cyan shadow-sm min-h-[30px] max-w-full overflow-hidden">
            <span className="w-2 h-2 rounded-full bg-cyan motion-safe:animate-pulse shrink-0" aria-hidden="true" />
            <span className="truncate">
              // {settings?.heroAnnouncement || '2-person engineering studio • Galgotias & ABES co-founders'}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left Headline & CTA */}
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-6 min-h-[245px] sm:min-h-[290px] lg:min-h-[310px]">
                <h1 className="font-display text-4xl sm:text-6xl lg:text-[4.25rem] font-bold tracking-tight text-text leading-[1.06]">
                  <KineticText
                    text={heroTitleText}
                    highlightWords={['move', 'businesses', 'scalable', 'architecture']}
                    highlightClassName="gradient-text-amber"
                    stagger={0.035}
                  />
                </h1>

                <p className="text-base sm:text-lg text-muted leading-relaxed max-w-2xl font-sans">
                  {settings?.subtagline ||
                    'We engineer custom web applications, e-commerce platforms, and resilient backend systems. Built for speed, scale, and clean architecture.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <MagneticButton>
                  <Link
                    viewTransition
                    to="/contact"
                    className="group flex items-center gap-2 px-6 py-3.5 rounded-lg text-sm font-mono font-semibold bg-amber text-ink hover:bg-amber/90 hover:shadow-glow-amber transition-all shadow-md btn-micro"
                  >
                    <span>Start a Project</span>
                    <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" className="arrow-nudge-icon" />
                  </Link>
                </MagneticButton>

                <MagneticButton strength={0.18}>
                  <Link
                    viewTransition
                    to="/projects"
                    className="group flex items-center gap-2 px-6 py-3.5 rounded-lg text-sm font-mono font-semibold bg-surface border border-border text-text hover:border-cyan/50 hover:text-cyan transition-all btn-micro"
                  >
                    <span>Explore Case Studies</span>
                    <ArrowUpRight size={16} strokeWidth={1.75} aria-hidden="true" className="arrow-nudge-icon" />
                  </Link>
                </MagneticButton>

                <Link
                  viewTransition
                  to="/services#estimator"
                  className="flex items-center gap-2 px-5 py-3.5 rounded-lg text-sm font-mono font-semibold bg-surface2/90 border border-amber/40 text-amber hover:border-amber hover:bg-amber/10 transition-all btn-micro shadow-sm"
                >
                  <Calculator size={15} strokeWidth={1.75} aria-hidden="true" />
                  <span>Estimate Cost &amp; Scope</span>
                </Link>
              </div>

              {/* Quick Trust Highlights (Reserve height while loading to prevent CLS) */}
              {loading ? (
                <div className="pt-8 grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-border/60">
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="p-2.5 h-[72px] rounded-lg bg-surface/50 border border-border/40 skeleton-shimmer"
                    />
                  ))}
                </div>
              ) : (
                displayedStats.length > 0 && (
                  <div className="pt-8 grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-border/60 font-mono text-xs text-muted">
                    {displayedStats.map((stat, i) => (
                      <SpotlightCard key={i} accent="amber" className="p-3.5 rounded-xl bento-card hover-lift">
                        <AnimatedMetric
                          value={stat.value}
                          className="font-display text-xl sm:text-2xl font-bold text-amber block"
                        />
                        <span className="text-[11px] text-muted">{stat.label}</span>
                      </SpotlightCard>
                    ))}
                  </div>
                )
              )}
            </div>

            {/* Right Terminal Interactive Showcase + Lazy 3D Architectural Canvas Backdrop */}
            <div className="lg:col-span-5 relative">
              {mount3D && (
                <div
                  aria-hidden="true"
                  className="hidden md:block absolute -inset-x-6 -top-10 h-64 pointer-events-none opacity-80 -z-10"
                >
                  <Suspense fallback={null}>
                    <HeroArchitectureCanvas />
                  </Suspense>
                </div>
              )}
              <div className="relative z-10">
                <TerminalBox settings={settings} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TECH STACK & ARCHITECTURE MARQUEE */}
      <TechStackTicker />

      {/* 2. BENTO GRID CAPABILITIES SECTION (Dynamic from settings.capabilities) */}
      {(loading || displayedCapabilities.length > 0) && (
        <section className="py-20 border-y border-border/80 bg-surface/30 relative overflow-hidden">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
              <div>
                <p className="font-mono text-xs text-amber uppercase tracking-wider mb-2">
                  {settings?.capabilitiesBadge || '// Full-Cycle Capabilities'}
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-text">
                  {settings?.capabilitiesTitle || 'Full-cycle web engineering capabilities.'}
                </h2>
              </div>
              <p className="text-sm text-muted max-w-md font-sans">
                {settings?.capabilitiesSubtitle ||
                  'We cover the entire product lifecycle — from custom website development and e-commerce builds to MERN stack web applications.'}{' '}
                <Link
                  viewTransition
                  to="/services"
                  className="text-cyan hover:text-amber underline underline-offset-2 font-mono text-xs whitespace-nowrap"
                >
                  View all engineering services →
                </Link>
              </p>
            </div>

            {/* Asymmetric Bento Grid */}
            <div
              data-gsap-stagger="true"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4"
            >
              {displayedCapabilities.map((cap, i) => {
                const spanClass = getBentoColSpan(i, displayedCapabilities.length);
                const isWide = spanClass.includes('col-span-3') || spanClass.includes('col-span-4') || spanClass.includes('col-span-6');
                return (
                  <div key={cap.id || i} data-gsap-item="true" className={spanClass}>
                    <SpotlightCard
                      accent={i % 2 === 0 ? 'cyan' : 'amber'}
                      className={`p-6 rounded-2xl bento-card hover-lift flex flex-col justify-between h-full overflow-hidden ${
                        isWide ? 'sm:p-7' : ''
                      }`}
                    >
                      {isWide && (
                        <div
                          aria-hidden="true"
                          className={`absolute -top-16 -right-16 w-44 h-44 rounded-full blur-3xl pointer-events-none ${
                            i % 2 === 0 ? 'bg-cyan/8' : 'bg-amber/8'
                          }`}
                        />
                      )}
                      <div className="relative z-10">
                        <div className="flex items-center justify-between mb-4">
                          <div className="w-9 h-9 rounded-xl bg-surface2 border border-border flex items-center justify-center text-cyan font-mono text-xs font-bold shadow-sm">
                            0{i + 1}
                          </div>
                          <div className="flex items-center gap-2">
                            {isWide && (
                              <span className="hidden sm:inline-flex items-center gap-1 font-mono text-[10px] text-cyan px-2 py-0.5 rounded-full bg-cyan/10 border border-cyan/25">
                                <Layers size={10} /> Core Architecture
                              </span>
                            )}
                            {cap.priority && (
                              <span className="font-mono text-[10px] text-muted px-1.5 py-0.5 rounded bg-surface2 border border-border/70">
                                P{cap.priority}
                              </span>
                            )}
                          </div>
                        </div>
                        <h3 className={`font-display font-bold text-text mb-2 ${isWide ? 'text-lg sm:text-xl' : 'text-base'}`}>
                          {cap.title}
                        </h3>
                        <p className="text-xs sm:text-[13px] text-muted leading-relaxed font-sans">{cap.desc}</p>
                      </div>

                      {isWide && (
                        <div className="relative z-10 mt-5 pt-4 border-t border-border/50 flex items-center justify-between text-[11px] font-mono text-muted">
                          <span className="inline-flex items-center gap-1.5 text-green">
                            <ShieldCheck size={12} /> Production Hardened
                          </span>
                          <Link
                            viewTransition
                            to="/services"
                            className="text-cyan hover:text-amber transition-colors inline-flex items-center gap-1"
                          >
                            <span>explore_scope()</span>
                            <ArrowRight size={11} />
                          </Link>
                        </div>
                      )}
                    </SpotlightCard>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* FEATURED PROJECTS SECTION (Top 4 Priority Projects) */}
      <section className="py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10 sm:mb-14">
            <div>
              <p className="font-mono text-xs text-cyan uppercase tracking-wider mb-2">
                {settings?.featuredProjectsBadge || '// Featured Projects'}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-text">
                {settings?.featuredProjectsTitle || 'Work engineered to deliver results.'}
              </h2>
            </div>
            <Link
              viewTransition
              to="/projects"
              className="group inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-amber hover:text-cyan transition-colors"
            >
              <span>view_all_projects({projects.length})</span>
              <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" className="arrow-nudge-icon" />
            </Link>
          </Reveal>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[1, 2, 3, 4].map((n) => (
                <ProjectSkeleton key={n} />
              ))}
            </div>
          ) : (
            <div data-gsap-stagger="true" className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-16">
              {top4PriorityProjects.map((project) => (
                <div key={project.id} data-gsap-item="true">
                  <ProjectCard project={project} />
                </div>
              ))}
            </div>
          )}

          {/* CRO: Unlockable Premium Case Study */}
          <Suspense fallback={<div className="h-64 rounded-2xl border border-border bg-surface/60 skeleton-shimmer" />}>
            <UnlockableCaseStudy settings={settings} />
          </Suspense>
        </div>
      </section>

      {/* 5. WHY FOUNDERS CHOOSE US (Agency Comparison Matrix) */}
      <section className="py-24 border-t border-border bg-surface/20 below-fold-section">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <Suspense fallback={<ComparisonSkeleton />}>
            <AgencyComparison comparisons={settings?.comparisonData} loading={loading} />
          </Suspense>
        </div>
      </section>

      {/* 6. 6-STAGE PROCESS ROADMAP */}
      <section className="py-24 border-t border-border below-fold-section">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <Suspense fallback={<RoadmapSkeleton />}>
            <ProcessRoadmap steps={settings?.processSteps} loading={loading} />
          </Suspense>
        </div>
      </section>

      {/* TEAM PREVIEW SECTION */}
      <section className="py-24 border-t border-border bg-surface/30 below-fold-section">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-14">
            <div>
              <p className="font-mono text-xs text-amber uppercase tracking-wider mb-2">
                {settings?.teamSectionBadge || '// The Studio Founders'}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-text">
                {settings?.teamSectionTitle || 'Two dedicated engineers. One unified studio.'}
              </h2>
            </div>
            <p className="text-sm text-muted max-w-md">
              {settings?.teamSectionSubtitle ||
                "We don't outsource your project to junior contractors. You communicate directly with the two engineers writing your code."}
            </p>
          </div>

          <div data-gsap-stagger="true" className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {team.map((member) => (
              <div key={member.id} data-gsap-item="true">
                <TeamCard member={member} compact={true} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 10. TESTIMONIALS (Dynamic from Firestore) */}
      {(loading || testimonials.length > 0) && (
        <section className="py-24 border-t border-border bg-surface/20">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="text-center max-w-2xl mx-auto mb-14">
              <p className="font-mono text-xs text-amber uppercase tracking-wider mb-2">
                {settings?.testimonialsSectionBadge || '// Client Feedback'}
              </p>
              <h2 className="font-display text-3xl font-bold text-text mb-3">
                {settings?.testimonialsSectionTitle || 'What collaborators say about working with us.'}
              </h2>
              <p className="text-xs text-muted">
                {settings?.testimonialsSectionSubtitle ||
                  'Feedback from beta trials, campus organizations, and project collaborations.'}
              </p>
            </div>

            {loading ? (
              <TestimonialSkeleton />
            ) : (
              <div data-gsap-stagger="true" className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {testimonials.map((test) => (
                  <div key={test.id} data-gsap-item="true">
                    <TestimonialCard testimonial={test} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 11. FAQ ACCORDION */}
      <section className="py-24 border-t border-border below-fold-section">
        <div className="max-w-4xl mx-auto px-5 sm:px-8">
          <div className="text-center mb-14">
            <p className="font-mono text-xs text-cyan uppercase tracking-wider mb-2">
              // Client Questions Answered
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-text mb-3">
              Everything You Need To Know Before Kickoff
            </h2>
            <p className="text-sm text-muted font-sans">
              Have a question that isn't answered here? Reach out directly to Akshat or Vasu.
            </p>
          </div>

          <Suspense fallback={<FaqSkeleton />}>
            <FaqAccordion customFaqs={settings?.faqs} loading={loading} />
          </Suspense>
        </div>
      </section>

      {/* 12. STRONG FINAL CTA WITH GUARANTEE */}
      <section className="py-24 border-t border-border">
        <Reveal variant="fade-scale" className="max-w-5xl mx-auto px-5 sm:px-8 text-center">
          <SpotlightCard accent="amber" className="p-8 sm:p-14 rounded-2xl bento-card shadow-2xl overflow-hidden">
            <div
              aria-hidden="true"
              className="aurora-glow absolute inset-0 opacity-40 pointer-events-none"
            />
            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-green/30 bg-green/10 text-green font-mono text-xs mb-4">
                <span className="w-1.5 h-1.5 rounded-full bg-green motion-safe:animate-pulse" aria-hidden="true" />
                <span>Accepting New Client Sprints for Q4</span>
              </div>

              <h2 className="font-display text-3xl sm:text-5xl font-bold text-text mb-5 leading-tight">
                {settings?.ctaTitle || (
                  <>
                    Have an ambitious project in mind?
                    <br />
                    <span className="gradient-text-amber">Let's build something exceptional.</span>
                  </>
                )}
              </h2>
              <p className="text-sm sm:text-base text-muted max-w-xl mx-auto mb-8 font-sans">
                {settings?.ctaDescription ||
                  'Share your requirements, business goals, or technical challenges. Our founders review inquiries within 24 hours with architectural scope and milestone estimates.'}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-4">
                <MagneticButton>
                  <Link
                    viewTransition
                    to="/contact"
                    className="group px-8 py-4 rounded-lg text-sm font-mono font-semibold bg-amber text-ink hover:bg-amber/90 hover:shadow-glow-amber transition-all shadow-md btn-micro flex items-center gap-2"
                  >
                    <span>Start a Project with Us</span>
                    <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" className="arrow-nudge-icon" />
                  </Link>
                </MagneticButton>
                <Link
                  viewTransition
                  to="/services"
                  className="px-6 py-4 rounded-lg text-sm font-mono font-semibold bg-surface2 border border-border text-text hover:border-cyan/50 hover:text-cyan transition-all btn-micro"
                >
                  Explore Engineering Services
                </Link>
              </div>

              <div className="mt-8 pt-6 border-t border-border/60 flex flex-wrap items-center justify-center gap-6 text-xs font-mono text-muted">
                <span className="flex items-center gap-1.5 text-green">
                  <CheckCircle2 size={13} strokeWidth={1.75} aria-hidden="true" /> Direct Founder Communication
                </span>
                <span className="flex items-center gap-1.5 text-cyan">
                  <CheckCircle2 size={13} strokeWidth={1.75} aria-hidden="true" /> 100% IP &amp; Repo Ownership
                </span>
                <span className="flex items-center gap-1.5 text-amber">
                  <CheckCircle2 size={13} strokeWidth={1.75} aria-hidden="true" /> 14-Day Free Bug Warranty
                </span>
              </div>
            </div>
          </SpotlightCard>
        </Reveal>
      </section>
    </div>
  );
}
