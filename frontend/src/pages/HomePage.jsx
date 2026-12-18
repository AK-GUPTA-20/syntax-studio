import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Calculator,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import { getProjects, getTeam, getTestimonials, getSettings } from '../api/client';
import ProjectCard from '../components/ProjectCard';
import TeamCard from '../components/TeamCard';
import TestimonialCard from '../components/TestimonialCard';
import HeroArchitectureCanvas from '../components/HeroArchitectureCanvas';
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
import { Badge, Button } from '../components/ui';

const AgencyComparison = lazy(() => import('../components/AgencyComparison'));
const ProcessRoadmap = lazy(() => import('../components/ProcessRoadmap'));
const FaqAccordion = lazy(() => import('../components/FaqAccordion'));
const TechStackTicker = lazy(() => import('../components/TechStackTicker'));
const UnlockableCaseStudy = lazy(() => import('../components/cro/UnlockableCaseStudy'));

const STAT_ACCENTS = [
  {
    spotlight: 'emerald',
    bar: 'from-emerald-600 to-teal-500 dark:from-[#E8A33D] dark:to-[#FFD182]',
    value: 'text-emerald-700 dark:text-[#E8A33D]',
  },
  {
    spotlight: 'teal',
    bar: 'from-teal-600 to-emerald-500 dark:from-[#5FC8C8] dark:to-[#6FCF97]',
    value: 'text-teal-700 dark:text-[#5FC8C8]',
  },
  {
    spotlight: 'amber',
    bar: 'from-amber-600 to-emerald-500 dark:from-[#6FCF97] dark:to-[#5FC8C8]',
    value: 'text-amber-700 dark:text-[#6FCF97]',
  },
  {
    spotlight: 'emerald',
    bar: 'from-violet-600 to-teal-500 dark:from-[#9B8EC4] dark:to-[#5FC8C8]',
    value: 'text-purple dark:text-[#9B8EC4]',
  },
];

const BENTO_ACCENTS = [
  {
    spotlight: 'emerald',
    strip: 'from-emerald-600 via-emerald-500 to-teal-500 dark:from-[#E8A33D] dark:to-[#FFD182]',
    badgeBg: 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-[#E8A33D]/15 dark:border-[#E8A33D]/35 dark:text-[#E8A33D]',
    glow: 'bg-emerald-100/60 dark:bg-[#E8A33D]/10',
  },
  {
    spotlight: 'teal',
    strip: 'from-teal-600 via-teal-500 to-emerald-500 dark:from-[#5FC8C8] dark:to-[#6FCF97]',
    badgeBg: 'bg-teal-50 border-teal-200 text-teal-800 dark:bg-[#5FC8C8]/15 dark:border-[#5FC8C8]/35 dark:text-[#5FC8C8]',
    glow: 'bg-teal-100/60 dark:bg-[#5FC8C8]/10',
  },
  {
    spotlight: 'amber',
    strip: 'from-amber-600 via-amber-500 to-emerald-500 dark:from-[#6FCF97] dark:to-[#5FC8C8]',
    badgeBg: 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-[#6FCF97]/15 dark:border-[#6FCF97]/35 dark:text-[#6FCF97]',
    glow: 'bg-amber-100/60 dark:bg-[#6FCF97]/10',
  },
  {
    spotlight: 'emerald',
    strip: 'from-violet-600 via-purple-500 to-teal-500 dark:from-[#9B8EC4] dark:to-[#5FC8C8]',
    badgeBg: 'bg-violet-50 border-violet-200 text-violet-800 dark:bg-[#9B8EC4]/15 dark:border-[#9B8EC4]/35 dark:text-[#9B8EC4]',
    glow: 'bg-violet-100/60 dark:bg-[#9B8EC4]/10',
  },
];

/**
 * Computes balanced asymmetric Bento Grid column spans on 6-col desktop grids
 * so dynamic capability arrays from Firestore always fill rows cleanly.
 */
function getBentoColSpan(idx, total) {
  if (total === 1) return 'lg:col-span-6';
  if (total === 2) return 'lg:col-span-3';
  if (total === 3) return idx === 0 ? 'lg:col-span-6' : 'lg:col-span-3';
  if (total === 4) {
    return idx === 0 || idx === 3 ? 'lg:col-span-4' : 'lg:col-span-2';
  }
  if (total === 5) {
    return idx < 2 ? 'lg:col-span-3' : 'lg:col-span-2';
  }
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
  const pageRef = useRef(null);

  useEffect(() => {
    async function loadHomeData() {
      try {
        const [projRes, teamRes, testRes, settRes] = await Promise.all([
          getProjects(),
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
    .filter((p) => p.featured !== false)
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
    <div ref={pageRef} className="relative bg-canvas text-ink">
      <SEO
        title="Syntax Studio — Custom Web Development, MERN Stack & Scalable APIs"
        description="Custom website development, MERN stack web apps, e-commerce platforms & scalable Node.js APIs built by founders Akshat Gupta & Vasu Singhal. Get a free quote."
        path="/"
        image="/images/og-preview.png"
        imageAlt="Syntax Studio — Full-Stack Web Apps, APIs & Cloud Architecture"
        structuredData={homeSchema}
      />

      {/* 1. HERO SECTION: DUAL-THEME EDITORIAL + INTERACTIVE SVG ARCHITECTURE */}
      <section className="relative pt-[118px] pb-16 sm:pt-32 md:pt-36 md:pb-24 overflow-hidden">
        <div
          aria-hidden="true"
          className="tech-grid absolute inset-x-0 top-0 h-[620px] opacity-65 pointer-events-none"
          style={{
            maskImage: 'radial-gradient(ellipse 85% 75% at 50% 20%, black, transparent)',
            WebkitMaskImage: 'radial-gradient(ellipse 85% 75% at 50% 20%, black, transparent)',
          }}
        />
        <div
          aria-hidden="true"
          data-gsap-parallax="-28"
          className="aurora-glow absolute -top-6 left-1/2 -translate-x-1/2 w-[340px] sm:w-[780px] h-[260px] sm:h-[380px] rounded-full pointer-events-none"
        />

        <div className="max-w-7xl mx-auto px-5 sm:px-8 relative z-10">
          {/* Top Announcement Pill */}
          <div className="mb-6">
            <Badge
              variant="emerald"
              size="md"
              dot
              mono
              className="max-w-full overflow-hidden shadow-sm bg-surface/90 dark:bg-[#121821]/90"
            >
              <span className="truncate">
                {settings?.heroAnnouncement || '2-person engineering studio • Galgotias & ABES co-founders'}
              </span>
            </Badge>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Headline & CTA */}
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-5">
                <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.9rem] font-bold tracking-tight text-ink leading-[1.06]">
                  <KineticText
                    text={heroTitleText}
                    highlightWords={['move', 'businesses', 'scalable', 'architecture', 'forward.']}
                    highlightClassName="gradient-text-emerald"
                    stagger={0.035}
                  />
                </h1>

                <p className="text-base sm:text-lg text-ink-muted leading-relaxed max-w-2xl font-sans">
                  {settings?.subtagline ||
                    'We engineer custom web applications, e-commerce platforms, and resilient backend systems. Built for speed, scale, and clean architecture.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <MagneticButton>
                  <Button
                    as={Link}
                    viewTransition
                    to="/contact"
                    variant="primary"
                    size="lg"
                    className="group font-semibold"
                    rightIcon={
                      <ArrowRight
                        size={16}
                        strokeWidth={1.9}
                        aria-hidden="true"
                        className="arrow-nudge-icon"
                      />
                    }
                  >
                    Start a Project
                  </Button>
                </MagneticButton>

                <MagneticButton strength={0.18}>
                  <Button
                    as={Link}
                    viewTransition
                    to="/projects"
                    variant="outline"
                    size="lg"
                    className="group font-semibold"
                    rightIcon={
                      <ArrowUpRight
                        size={16}
                        strokeWidth={1.8}
                        aria-hidden="true"
                        className="arrow-nudge-icon"
                      />
                    }
                  >
                    Explore Case Studies
                  </Button>
                </MagneticButton>

                <Button
                  as={Link}
                  viewTransition
                  to="/services#estimator"
                  variant="soft"
                  size="lg"
                  className="font-mono text-xs sm:text-sm font-semibold"
                  leftIcon={<Calculator size={15} strokeWidth={1.8} aria-hidden="true" />}
                >
                  Estimate Cost &amp; Scope
                </Button>
              </div>

              {/* Quick Trust Highlights with staggered Reveal + rotating color accents */}
              {loading ? (
                <div className="pt-8 grid grid-cols-2 sm:grid-cols-4 gap-3.5 border-t border-border">
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="p-3 h-[76px] rounded-2xl bg-canvas-subtle dark:bg-[#1A2230] border border-border skeleton-shimmer"
                    />
                  ))}
                </div>
              ) : (
                displayedStats.length > 0 && (
                  <div className="pt-8 grid grid-cols-2 sm:grid-cols-4 gap-3.5 border-t border-border">
                    {displayedStats.map((stat, i) => {
                      const accent = STAT_ACCENTS[i % STAT_ACCENTS.length];
                      return (
                        <Reveal key={i} variant="fade-up" delayMs={i * 75}>
                          <SpotlightCard
                            accent={accent.spotlight}
                            className="p-4 rounded-2xl bg-surface border border-border shadow-card hover-lift overflow-hidden h-full"
                          >
                            <div
                              aria-hidden="true"
                              className={`absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r ${accent.bar}`}
                            />
                            <AnimatedMetric
                              value={stat.value}
                              className={`font-display text-xl sm:text-2xl font-bold block ${accent.value}`}
                            />
                            <span className="text-[11px] font-mono text-ink-muted block mt-0.5">
                              {stat.label}
                            </span>
                          </SpotlightCard>
                        </Reveal>
                      );
                    })}
                  </div>
                )
              )}
            </div>

            {/* Right Interactive System Architecture SVG */}
            <div className="lg:col-span-5">
              <Reveal variant="fade-scale" delayMs={100}>
                <HeroArchitectureCanvas />
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* TECH STACK & ARCHITECTURE MARQUEE */}
      <Suspense fallback={<div className="h-14 border-y border-border bg-surface/80" />}>
        <TechStackTicker />
      </Suspense>

      {/* 2. BENTO GRID CAPABILITIES SECTION (Dynamic from settings.capabilities) */}
      {(loading || displayedCapabilities.length > 0) && (
        <section className="py-20 sm:py-24 border-b border-border bg-canvas-subtle/60 relative overflow-hidden">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
              <div>
                <p className="font-mono text-xs text-emerald-700 dark:text-[#E8A33D] font-semibold uppercase tracking-wider mb-2">
                  {settings?.capabilitiesBadge || '// Full-Cycle Capabilities'}
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink tracking-tight">
                  {settings?.capabilitiesTitle || 'Full-cycle web engineering capabilities.'}
                </h2>
              </div>
              <p className="text-sm text-ink-muted max-w-md font-sans leading-relaxed">
                {settings?.capabilitiesSubtitle ||
                  'We cover the entire product lifecycle — from custom website development and e-commerce builds to MERN stack web applications.'}{' '}
                <Link
                  viewTransition
                  to="/services"
                  className="text-emerald-700 hover:text-emerald-900 dark:text-[#5FC8C8] dark:hover:text-[#E8A33D] underline underline-offset-2 font-mono text-xs font-semibold whitespace-nowrap"
                >
                  View all engineering services →
                </Link>
              </p>
            </Reveal>

            {/* Asymmetric Bento Grid with staggered fade-up Reveal + multi-hue accents */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
              {displayedCapabilities.map((cap, i) => {
                const spanClass = getBentoColSpan(i, displayedCapabilities.length);
                const isWide =
                  spanClass.includes('col-span-3') ||
                  spanClass.includes('col-span-4') ||
                  spanClass.includes('col-span-6');
                const accent = BENTO_ACCENTS[i % BENTO_ACCENTS.length];
                return (
                  <Reveal
                    key={cap.id || i}
                    variant="fade-up"
                    delayMs={Math.min(i * 70, 350)}
                    className={spanClass}
                  >
                    <SpotlightCard
                      accent={accent.spotlight}
                      className={`group p-6 rounded-2xl bg-surface border border-border shadow-card hover-lift flex flex-col justify-between h-full overflow-hidden ${
                        isWide ? 'sm:p-7' : ''
                      }`}
                    >
                      <div
                        aria-hidden="true"
                        className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${accent.strip} opacity-85 group-hover:opacity-100 transition-opacity`}
                      />
                      {isWide && (
                        <div
                          aria-hidden="true"
                          className={`absolute -top-12 -right-12 w-36 h-36 rounded-full ${accent.glow} blur-2xl pointer-events-none`}
                        />
                      )}
                      <div className="relative z-10">
                        <div className="flex items-center justify-between mb-4">
                          <div
                            className={`w-9 h-9 rounded-xl border flex items-center justify-center font-mono text-xs font-bold ${accent.badgeBg}`}
                          >
                            0{i + 1}
                          </div>
                          <div className="flex items-center gap-2">
                            {isWide && (
                              <Badge
                                variant={i % 2 === 0 ? 'emerald' : 'teal'}
                                size="sm"
                                icon={<Layers size={10} />}
                                className="hidden sm:inline-flex"
                              >
                                Core Architecture
                              </Badge>
                            )}
                            {cap.priority && (
                              <span className="font-mono text-[10px] text-ink-muted px-2 py-0.5 rounded-full bg-canvas-subtle border border-border">
                                P{cap.priority}
                              </span>
                            )}
                          </div>
                        </div>
                        <h3 className={`font-display font-bold text-ink mb-2 ${isWide ? 'text-lg sm:text-xl' : 'text-base'}`}>
                          {cap.title}
                        </h3>
                        <p className="text-xs sm:text-[13px] text-ink-muted leading-relaxed font-sans">{cap.desc}</p>
                      </div>

                      {isWide && (
                        <div className="relative z-10 mt-5 pt-4 border-t border-border flex items-center justify-between text-[11px] font-mono text-ink-muted">
                          <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-[#6FCF97] font-medium">
                            <ShieldCheck size={13} /> Production Hardened
                          </span>
                          <Link
                            viewTransition
                            to="/services"
                            className="text-emerald-700 hover:text-emerald-900 dark:text-[#5FC8C8] dark:hover:text-[#E8A33D] font-semibold transition-colors inline-flex items-center gap-1"
                          >
                            <span>explore_scope()</span>
                            <ArrowRight size={11} />
                          </Link>
                        </div>
                      )}
                    </SpotlightCard>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* FEATURED PROJECTS SECTION (Top 4 Priority Projects) */}
      <section className="py-16 sm:py-24 bg-canvas">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10 sm:mb-14">
            <div>
              <p className="font-mono text-xs text-emerald-700 dark:text-[#5FC8C8] font-semibold uppercase tracking-wider mb-2">
                {settings?.featuredProjectsBadge || '// Featured Projects'}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink tracking-tight">
                {settings?.featuredProjectsTitle || 'Work engineered to deliver results.'}
              </h2>
            </div>
            <Link
              viewTransition
              to="/projects"
              className="group inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-emerald-700 hover:text-emerald-900 dark:text-[#E8A33D] dark:hover:text-[#5FC8C8] transition-colors"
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
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-16">
              {top4PriorityProjects.map((project, i) => (
                <Reveal key={project.id} variant="fade-up" delayMs={i * 90}>
                  <ProjectCard project={project} priority={i < 2} />
                </Reveal>
              ))}
            </div>
          )}

          {/* CRO: Unlockable Premium Case Study */}
          <Suspense fallback={<div className="h-64 rounded-2xl border border-border bg-surface skeleton-shimmer" />}>
            <UnlockableCaseStudy settings={settings} />
          </Suspense>
        </div>
      </section>

      {/* 5. WHY FOUNDERS CHOOSE US (Agency Comparison Matrix) */}
      <section className="py-20 sm:py-24 border-t border-border bg-canvas-subtle/60 below-fold-section">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <Suspense fallback={<ComparisonSkeleton />}>
            <AgencyComparison comparisons={settings?.comparisonData} loading={loading} />
          </Suspense>
        </div>
      </section>

      {/* 6. 6-STAGE PROCESS ROADMAP */}
      <section className="py-20 sm:py-24 border-t border-border bg-canvas below-fold-section">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <Suspense fallback={<RoadmapSkeleton />}>
            <ProcessRoadmap steps={settings?.processSteps} loading={loading} />
          </Suspense>
        </div>
      </section>

      {/* TEAM PREVIEW SECTION */}
      <section className="py-20 sm:py-24 border-t border-border bg-canvas-subtle/60 below-fold-section">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div>
              <p className="font-mono text-xs text-emerald-700 dark:text-[#E8A33D] font-semibold uppercase tracking-wider mb-2">
                {settings?.teamSectionBadge || '// The Studio Founders'}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink tracking-tight">
                {settings?.teamSectionTitle || 'Two dedicated engineers. One unified studio.'}
              </h2>
            </div>
            <p className="text-sm text-ink-muted max-w-md leading-relaxed">
              {settings?.teamSectionSubtitle ||
                "We don't outsource your project to junior contractors. You communicate directly with the two engineers writing your code."}
            </p>
          </Reveal>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {team.map((member, i) => (
              <Reveal key={member.id} variant="fade-up" delayMs={i * 100}>
                <TeamCard member={member} compact={true} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 10. TESTIMONIALS (Dynamic from Firestore) */}
      {(loading || testimonials.length > 0) && (
        <section className="py-20 sm:py-24 border-t border-border bg-canvas">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <Reveal className="text-center max-w-2xl mx-auto mb-12">
              <p className="font-mono text-xs text-emerald-700 dark:text-[#E8A33D] font-semibold uppercase tracking-wider mb-2">
                {settings?.testimonialsSectionBadge || '// Client Feedback'}
              </p>
              <h2 className="font-display text-3xl font-bold text-ink mb-3 tracking-tight">
                {settings?.testimonialsSectionTitle || 'What collaborators say about working with us.'}
              </h2>
              <p className="text-sm text-ink-muted">
                {settings?.testimonialsSectionSubtitle ||
                  'Feedback from beta trials, campus organizations, and project collaborations.'}
              </p>
            </Reveal>

            {loading ? (
              <TestimonialSkeleton />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {testimonials.map((test, i) => (
                  <Reveal key={test.id} variant="fade-up" delayMs={i * 90}>
                    <TestimonialCard testimonial={test} index={i} />
                  </Reveal>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 11. FAQ ACCORDION */}
      <section className="py-20 sm:py-24 border-t border-border bg-canvas-subtle/60 below-fold-section">
        <div className="max-w-4xl mx-auto px-5 sm:px-8">
          <Reveal className="text-center mb-12">
            <p className="font-mono text-xs text-emerald-700 dark:text-[#5FC8C8] font-semibold uppercase tracking-wider mb-2">
              // Client Questions Answered
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink mb-3 tracking-tight">
              Everything You Need To Know Before Kickoff
            </h2>
            <p className="text-sm text-ink-muted font-sans">
              Have a question that isn't answered here? Reach out directly to Akshat or Vasu.
            </p>
          </Reveal>

          <Suspense fallback={<FaqSkeleton />}>
            <FaqAccordion customFaqs={settings?.faqs} loading={loading} />
          </Suspense>
        </div>
      </section>

      {/* 12. STRONG FINAL CTA WITH GUARANTEE */}
      <section className="py-20 sm:py-24 border-t border-border bg-canvas">
        <Reveal variant="fade-scale" className="max-w-5xl mx-auto px-5 sm:px-8 text-center">
          <SpotlightCard
            accent="emerald"
            className="p-8 sm:p-14 rounded-3xl bg-surface border border-border shadow-elevated overflow-hidden"
          >
            <div
              aria-hidden="true"
              className="aurora-glow absolute inset-0 opacity-60 pointer-events-none"
            />
            <div className="relative z-10">
              <div className="mb-4">
                <Badge variant="emerald" size="md" dot mono>
                  Accepting New Client Sprints
                </Badge>
              </div>

              <h2 className="font-display text-3xl sm:text-5xl font-bold text-ink mb-5 leading-tight tracking-tight">
                {settings?.ctaTitle || (
                  <>
                    Have an ambitious project in mind?
                    <br />
                    <span className="gradient-text-emerald">Let's build something exceptional.</span>
                  </>
                )}
              </h2>
              <p className="text-sm sm:text-base text-ink-muted max-w-xl mx-auto mb-8 font-sans leading-relaxed">
                {settings?.ctaDescription ||
                  'Share your requirements, business goals, or technical challenges. Our founders review inquiries within 24 hours with architectural scope and milestone estimates.'}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3.5">
                <MagneticButton>
                  <Button
                    as={Link}
                    viewTransition
                    to="/contact"
                    variant="primary"
                    size="lg"
                    className="group px-7 py-3.5 font-semibold"
                    rightIcon={
                      <ArrowRight
                        size={16}
                        strokeWidth={1.9}
                        aria-hidden="true"
                        className="arrow-nudge-icon"
                      />
                    }
                  >
                    Start a Project with Us
                  </Button>
                </MagneticButton>
                <Button
                  as={Link}
                  viewTransition
                  to="/services"
                  variant="outline"
                  size="lg"
                  className="px-6 py-3.5 font-semibold"
                >
                  Explore Engineering Services
                </Button>
              </div>

              <div className="mt-8 pt-6 border-t border-border flex flex-wrap items-center justify-center gap-6 text-xs font-mono text-ink-muted">
                <span className="flex items-center gap-1.5 text-emerald-700 dark:text-[#6FCF97] font-medium">
                  <CheckCircle2 size={14} strokeWidth={1.75} aria-hidden="true" /> Direct Founder Communication
                </span>
                <span className="flex items-center gap-1.5 text-teal-700 dark:text-[#5FC8C8] font-medium">
                  <CheckCircle2 size={14} strokeWidth={1.75} aria-hidden="true" /> 100% IP &amp; Repo Ownership
                </span>
                <span className="flex items-center gap-1.5 text-emerald-800 dark:text-[#E8A33D] font-medium">
                  <CheckCircle2 size={14} strokeWidth={1.75} aria-hidden="true" /> 14-Day Free Bug Warranty
                </span>
              </div>
            </div>
          </SpotlightCard>
        </Reveal>
      </section>
    </div>
  );
}
