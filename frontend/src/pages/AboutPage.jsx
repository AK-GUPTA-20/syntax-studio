import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Terminal,
  Cpu,
  Layers,
  ShieldCheck,
  Zap,
  ArrowUpRight,
  CheckCircle2,
  Sparkles,
  Users,
  GitBranch,
} from 'lucide-react';
import { getSettings, getTeam } from '../api/client';
import SEO, { SITE_ORIGIN } from '../components/SEO';
import { Reveal, AnimatedMetric, KineticText } from '../components/MotionPrimitives';
import { useGsapScrollChoreography } from '../motion/useSmoothScrollAndGsap';
import { Badge, Button, Card } from '../components/ui';

const VALUE_ICONS = [Zap, Cpu, Users, ShieldCheck, Layers, GitBranch];

export default function AboutPage() {
  const [settings, setSettings] = useState(null);
  const [team, setTeam] = useState([]);
  const [loading, setLoading] = useState(true);
  const pageRef = useRef(null);

  useGsapScrollChoreography(pageRef, [loading]);

  useEffect(() => {
    Promise.all([getSettings().catch(() => null), getTeam().catch(() => [])])
      .then(([sett, teamData]) => {
        setSettings(sett);
        setTeam(teamData || []);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const displayedValues = settings?.values || [];
  const displayedStats = settings?.stats || [];
  const foundersName =
    settings?.founders && settings.founders.length > 0
      ? settings.founders.join(' & ')
      : team.length > 0
      ? team.map((m) => m.name).join(' & ')
      : 'Akshat Gupta & Vasu Singhal';

  const problemSolvingStat = displayedStats.find(
    (s) => s.label?.toLowerCase().includes('dsa') || s.label?.toLowerCase().includes('problem')
  )?.value
    ? `${
        displayedStats.find(
          (s) => s.label?.toLowerCase().includes('dsa') || s.label?.toLowerCase().includes('problem')
        ).value
      } Problems`
    : displayedStats[0]?.value
    ? `${displayedStats[0].value} Solved`
    : '850+ Solutions';

  const aboutSchema = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: 'About Syntax Studio',
    url: `${SITE_ORIGIN}/about`,
    mainEntity: {
      '@type': 'Organization',
      name: settings?.companyName || 'Syntax Studio',
      url: SITE_ORIGIN,
      founders: [
        { '@type': 'Person', name: 'Akshat Gupta', url: `${SITE_ORIGIN}/team/akshat-gupta` },
        { '@type': 'Person', name: 'Vasu Singhal', url: `${SITE_ORIGIN}/team/vasu-singhal` },
      ],
    },
  };

  return (
    <div ref={pageRef} className="relative pt-[116px] sm:pt-28 pb-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 overflow-x-clip">
      <SEO
        title="About Syntax Studio — Engineering Philosophy & Story"
        description="Learn how Akshat Gupta and Vasu Singhal built Syntax Studio — a founder-led full-stack engineering agency focused on clean architecture, velocity, and reliability."
        path="/about"
        imageAlt="About Syntax Studio — Founder-Led Full-Stack Engineering Studio"
        structuredData={aboutSchema}
      />

      <div className="absolute inset-0 overflow-hidden pointer-events-none -z-10">
        <div
          data-gsap-parallax="-24"
          className="aurora-glow absolute top-14 left-1/2 -translate-x-1/2 w-[320px] sm:w-[680px] h-[260px] rounded-full pointer-events-none"
        />
      </div>

      {/* Page Header */}
      <div className="max-w-4xl mb-16">
        <Badge
          variant="emerald"
          mono
          size="md"
          icon={<Sparkles className="w-3.5 h-3.5" />}
          className="mb-4"
        >
          {settings?.aboutBadge || '// Our Story & Philosophy'}
        </Badge>
        <h1 className="font-display text-4xl sm:text-6xl font-bold text-ink mb-6 leading-tight tracking-tight">
          <KineticText
            text={settings?.tagline || 'Engineering Digital Systems That Move Businesses Forward'}
            highlightWords={['Digital', 'Systems', 'Move', 'Forward']}
            highlightClassName="gradient-text-emerald"
          />
        </h1>
        <p className="text-base sm:text-xl text-ink-muted leading-relaxed max-w-3xl">
          {settings?.subtagline ||
            'Syntax Studio was founded by software engineers who believe modern businesses deserve better than sluggish, generic web templates and overpriced agency bureaucracy.'}
        </p>
      </div>

      {/* Engineering Foundations Quick Stats */}
      {displayedStats.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-20">
          {displayedStats.slice(0, 4).map((st, i) => (
            <Reveal key={i} delayMs={i * 70}>
              <Card variant="interactive" padding="md" className="space-y-1 h-full">
                <AnimatedMetric
                  value={st.value}
                  className="font-mono text-2xl sm:text-3xl font-bold block text-emerald-700 tabular-nums"
                />
                <div className="font-display font-semibold text-ink text-sm">{st.label}</div>
                <p className="text-xs text-ink-muted">
                  Studio engineering benchmark &amp; performance standard
                </p>
              </Card>
            </Reveal>
          ))}
        </div>
      )}

      {/* Narrative Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start mb-24">
        <div className="lg:col-span-7 space-y-6 text-sm sm:text-base text-ink-muted leading-relaxed max-w-prose">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
            {settings?.aboutStoryTitle || 'The Studio Story'}
          </h2>
          {settings?.aboutStory ? (
            <p className="whitespace-pre-line leading-relaxed font-sans">{settings.aboutStory}</p>
          ) : (
            <>
              <p>
                We have engineered complex production platforms spanning multi-vendor e-commerce marketplaces, secure fintech ledgers, and real-time operational dashboards. Our approach relies on rigorous system design and clean code standards.
              </p>
              <p>
                We saw a gap in the standard agency model: businesses are often forced to choose between expensive corporate firms that delegate work to junior devs, or low-cost freelancers offering fragile, unscalable templates.
              </p>
              <p>
                Syntax Studio is our lean, specialized alternative. As a 2-person engineering team, we ensure you work directly with the developers writing your code. No bloated project management layers, just transparent communication and shipped software.
              </p>
            </>
          )}

          <div className="pt-4 space-y-3 font-mono text-xs text-ink">
            {[
              'Full GitHub Repository & Intellectual Property Transfer on Day 1',
              'Direct WhatsApp & Slack communication directly with the founding engineers',
              '14-Day Free Post-Launch Warranty covering any edge-case bug fixes',
            ].map((tenet) => (
              <div key={tenet} className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{tenet}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Info Box */}
        <Card variant="elevated" padding="lg" className="lg:col-span-5 space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-border">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
              <Terminal className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display font-bold text-ink text-base truncate">
                {settings?.companyName || 'Syntax Studio'}
              </h3>
              <p className="text-xs font-mono text-ink-muted truncate">
                Est. {settings?.establishedYear || '2024'} • {settings?.location || 'Uttar Pradesh, India'}
              </p>
            </div>
          </div>

          <div className="space-y-3 font-mono text-xs text-ink-muted">
            <div className="flex flex-col sm:flex-row sm:justify-between py-2 border-b border-border gap-1">
              <span className="text-teal-700 font-semibold shrink-0">Founders:</span>
              <span className="text-ink font-semibold sm:text-right">{foundersName}</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between py-2 border-b border-border gap-1">
              <span className="text-teal-700 font-semibold shrink-0">Core Technologies:</span>
              <span className="text-ink sm:text-right font-medium">
                React, Vite, Node, Express, Firebase
              </span>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between py-2 border-b border-border gap-1">
              <span className="text-teal-700 font-semibold shrink-0">Academic Centers:</span>
              <span className="text-ink sm:text-right">
                {settings?.academicCenters || 'Galgotias Univ & ABES Eng College'}
              </span>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between py-2 border-b border-border gap-1">
              <span className="text-teal-700 font-semibold shrink-0">Problem Solving:</span>
              <span className="text-emerald-700 font-bold sm:text-right">{problemSolvingStat}</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between py-2 border-b border-border gap-1">
              <span className="text-teal-700 font-semibold shrink-0">NDA Policy:</span>
              <span className="text-emerald-700 font-semibold sm:text-right">100% Protected &amp; Signed</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between py-2 gap-1">
              <span className="text-teal-700 font-semibold shrink-0">Direct Email:</span>
              <span className="text-ink break-all sm:text-right">
                {settings?.contactEmail || 'guptaakshat7795@gmail.com'}
              </span>
            </div>
          </div>

          <Button
            as={Link}
            to="/contact"
            variant="primary"
            size="md"
            fullWidth
            rightIcon={<ArrowUpRight className="w-4 h-4" />}
          >
            Inquire Directly
          </Button>
        </Card>
      </section>

      {/* Core Studio Values */}
      {displayedValues.length > 0 && (
        <section className="mb-24">
          <div className="max-w-2xl mb-12">
            <p className="font-mono text-xs text-emerald-700 font-semibold uppercase tracking-wider mb-2">
              {settings?.principlesBadge || '// Principles'}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink tracking-tight">
              {settings?.principlesTitle || 'Our Engineering Standards'}
            </h2>
            <p className="text-sm text-ink-muted mt-2 font-sans leading-relaxed">
              Non-negotiable benchmarks that govern every repository, pull request, and deployment.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {displayedValues.map((v, i) => {
              const Icon = VALUE_ICONS[i % VALUE_ICONS.length];
              return (
                <Card key={i} variant="interactive" padding="lg">
                  <div className="flex items-center justify-between mb-4">
                    <Badge variant="emerald" mono size="md">
                      0{i + 1}
                    </Badge>
                    <Icon className="w-5 h-5 text-emerald-700" aria-hidden="true" />
                  </div>
                  <h3 className="font-display font-semibold text-ink text-lg mb-2">{v.title}</h3>
                  <p className="text-sm text-ink-muted leading-relaxed font-sans">{v.desc}</p>
                </Card>
              );
            })}
          </div>
        </section>
      )}

      {/* Meet Founders Profiles Section */}
      <Card
        as="section"
        variant="elevated"
        className="p-6 sm:p-8 lg:p-12 bg-gradient-to-br from-surface via-surface to-emerald-50/50 dark:to-[#1A2230]/80 space-y-8"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border">
          <div>
            <Badge variant="teal" mono size="sm" icon={<Users className="w-3.5 h-3.5" />} className="mb-2.5">
              Direct Leadership
            </Badge>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
              {settings?.meetFoundersTitle || `Meet the Partners: ${foundersName}`}
            </h2>
            <p className="text-sm text-ink-muted max-w-xl mt-1.5 leading-relaxed">
              {settings?.meetFoundersSubtitle ||
                "Inspect each founder's personal profile, explore individual engineering projects, and review verified credentials."}
            </p>
          </div>
          <Button
            as={Link}
            to="/team"
            variant="primary"
            size="md"
            rightIcon={<ArrowUpRight className="w-4 h-4" />}
            className="shrink-0 self-start sm:self-center"
          >
            View All Profiles
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {team.map((member, idx) => (
            <Card key={member.id || idx} variant="interactive" padding="lg" className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-bold text-ink">{member.name}</h3>
                  <p className="font-mono text-xs text-emerald-700 font-semibold">{member.role}</p>
                </div>
                {member.education?.institution && (
                  <Badge variant="neutral" mono size="sm">
                    {member.education.institution.split(' ')[0]}
                  </Badge>
                )}
              </div>
              <p className="text-xs sm:text-sm text-ink-muted leading-relaxed line-clamp-3">
                {member.shortBio || member.overview || member.specialty}
              </p>
              <div className="pt-2 border-t border-border flex items-center justify-between">
                <span className="text-xs font-mono text-ink-muted">
                  {member.stats?.[0] ? `${member.stats[0].value} ${member.stats[0].label}` : 'Verified Partner'}
                </span>
                <Link
                  to={`/team/${member.slug}`}
                  className="text-xs font-mono text-emerald-700 font-semibold hover:underline flex items-center gap-1"
                >
                  <span>View Full Portfolio</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </Card>
    </div>
  );
}
