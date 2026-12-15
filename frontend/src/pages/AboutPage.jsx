import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Code2,
  Terminal,
  Cpu,
  Layers,
  ShieldCheck,
  Zap,
  ArrowUpRight,
  BookOpen,
  Award,
  CheckCircle2,
  Sparkles,
  ExternalLink,
  Users,
  Lock,
  GitBranch,
  Timer
} from 'lucide-react';
import { getSettings, getTeam } from '../api/client';
import { SafeExternalLink } from '../utils/security';
import SEO, { SITE_ORIGIN } from '../components/SEO';
import { Reveal, AnimatedMetric, SpotlightCard, KineticText, MagneticButton } from '../components/MotionPrimitives';
import { useGsapScrollChoreography } from '../motion/useSmoothScrollAndGsap';

const VALUE_ICONS = [Zap, Cpu, Users, ShieldCheck, Layers, GitBranch];

export default function AboutPage() {
  const [settings, setSettings] = useState(null);
  const [team, setTeam] = useState([]);
  const [loading, setLoading] = useState(true);
  const pageRef = useRef(null);

  useGsapScrollChoreography(pageRef, [loading]);

  useEffect(() => {
    Promise.all([
      getSettings().catch(() => null),
      getTeam().catch(() => [])
    ])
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
  const foundersName = settings?.founders && settings.founders.length > 0
    ? settings.founders.join(' & ')
    : (team.length > 0 ? team.map(m => m.name).join(' & ') : "Akshat Gupta & Vasu Singhal");

  const problemSolvingStat = displayedStats.find(s => s.label?.toLowerCase().includes('dsa') || s.label?.toLowerCase().includes('problem'))?.value
    ? `${displayedStats.find(s => s.label?.toLowerCase().includes('dsa') || s.label?.toLowerCase().includes('problem')).value} Problems`
    : (displayedStats[0]?.value ? `${displayedStats[0].value} Solved` : "850+ Solutions");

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
      {/* Ambient background glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none -z-10">
        <div data-gsap-parallax="-24" className="aurora-glow absolute top-14 left-1/2 -translate-x-1/2 w-[320px] sm:w-[680px] h-[260px] rounded-full pointer-events-none" />
      </div>

      {/* Page Header */}
      <div className="max-w-4xl mb-16">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-2 text-xs font-mono mb-4 text-cyan">
          <Sparkles size={13} className="text-cyan motion-safe:animate-pulse" />
          <span>{settings?.aboutBadge || "// Our Story & Philosophy"}</span>
        </div>
        <h1 className="font-display text-4xl sm:text-6xl font-bold text-text mb-6 leading-tight tracking-tight">
          <KineticText
            text={settings?.tagline || "Engineering Digital Systems That Move Businesses Forward"}
            highlightWords={['Digital', 'Systems', 'Move', 'Forward']}
            highlightClassName="gradient-text-amber"
          />
        </h1>
        <p className="text-base sm:text-xl text-muted leading-relaxed max-w-3xl">
          {settings?.subtagline || "Syntax Studio was founded by software engineers who believe modern businesses deserve better than sluggish, generic web templates and overpriced agency bureaucracy."}
        </p>
      </div>

      {/* Engineering Foundations Quick Stats (Dynamic from settings.stats) */}
      {displayedStats.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-20">
          {displayedStats.slice(0, 4).map((st, i) => {
            const colors = ['text-amber', 'text-cyan', 'text-green', 'text-amber'];
            const color = colors[i % colors.length];
            return (
              <Reveal key={i} delayMs={i * 70}>
                <SpotlightCard accent={i % 2 === 0 ? 'amber' : 'cyan'} className="p-5 rounded-2xl studio-card hover-lift space-y-1 h-full">
                  <AnimatedMetric value={st.value} className={`font-mono text-2xl sm:text-3xl font-bold block ${color}`} />
                  <div className="font-display font-semibold text-text text-sm">{st.label}</div>
                  <p className="text-[11px] text-muted">Studio engineering benchmark &amp; performance standard</p>
                </SpotlightCard>
              </Reveal>
            );
          })}
        </div>
      )}

      {/* Narrative Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start mb-24">
        <div className="lg:col-span-7 space-y-6 text-sm sm:text-base text-muted leading-relaxed">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-text">
            {settings?.aboutStoryTitle || "The Studio Story"}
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

          {/* Key Engineering Tenets Checklist */}
          <div className="pt-4 space-y-3 font-mono text-xs text-text/90">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 size={16} className="text-green shrink-0" />
              <span>Full GitHub Repository & Intellectual Property Transfer on Day 1</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 size={16} className="text-green shrink-0" />
              <span>Direct WhatsApp & Slack communication directly with the founding engineers</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 size={16} className="text-green shrink-0" />
              <span>14-Day Free Post-Launch Warranty covering any edge-case bug fixes</span>
            </div>
          </div>
        </div>

        {/* Right Info Box */}
        <div className="lg:col-span-5 p-5 sm:p-8 rounded-2xl border border-border bg-surface/80 backdrop-blur-md space-y-6 shadow-xl">
          <div className="flex items-center gap-3 pb-4 border-b border-border">
            <div className="w-11 h-11 rounded-xl bg-surface2 border border-border flex items-center justify-center text-amber shadow-sm shrink-0">
              <Terminal size={22} />
            </div>
            <div className="min-w-0">
              <h3 className="font-display font-bold text-text text-base truncate">{settings?.companyName || "Syntax Studio"}</h3>
              <p className="text-xs font-mono text-muted truncate">Est. {settings?.establishedYear || "2024"} • {settings?.location || "Uttar Pradesh, India"}</p>
            </div>
          </div>

          <div className="space-y-3 font-mono text-xs text-muted">
            <div className="flex flex-col sm:flex-row sm:justify-between py-2 border-b border-border/50 gap-1">
              <span className="text-cyan shrink-0">Founders:</span>
              <span className="text-text font-semibold sm:text-right">{foundersName}</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between py-2 border-b border-border/50 gap-1">
              <span className="text-cyan shrink-0">Core Technologies:</span>
              <span className="text-text sm:text-right font-medium">React, Vite, Node, Express, Firebase</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between py-2 border-b border-border/50 gap-1">
              <span className="text-cyan shrink-0">Academic Centers:</span>
              <span className="text-text sm:text-right">{settings?.academicCenters || "Galgotias Univ & ABES Eng College"}</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between py-2 border-b border-border/50 gap-1">
              <span className="text-cyan shrink-0">Problem Solving:</span>
              <span className="text-amber font-bold sm:text-right">{problemSolvingStat}</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between py-2 border-b border-border/50 gap-1">
              <span className="text-cyan shrink-0">NDA Policy:</span>
              <span className="text-green font-semibold sm:text-right">100% Protected & Signed</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between py-2 gap-1">
              <span className="text-cyan shrink-0">Direct Email:</span>
              <span className="text-text break-all sm:text-right">{settings?.contactEmail || "guptaakshat7795@gmail.com"}</span>
            </div>
          </div>

          <Link
            to="/contact"
            className="w-full py-2.5 rounded-lg text-xs font-mono font-semibold bg-amber text-ink hover:bg-amber/90 transition-all flex items-center justify-center gap-1.5 shadow-sm"
          >
            <span>Inquire Directly</span>
            <ArrowUpRight size={14} />
          </Link>
        </div>
      </section>

      {/* Core Studio Values (Dynamic from settings.values) */}
      {displayedValues.length > 0 && (
        <section className="mb-24">
          <div className="max-w-2xl mb-12">
            <p className="font-mono text-xs text-amber uppercase tracking-wider mb-2">
              {settings?.principlesBadge || "// Principles"}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-text">
              {settings?.principlesTitle || "Our Engineering Standards"}
            </h2>
            <p className="text-sm text-muted mt-2 font-sans">
              Non-negotiable benchmarks that govern every repository, pull request, and deployment.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {displayedValues.map((v, i) => {
              const Icon = VALUE_ICONS[i % VALUE_ICONS.length];
              return (
                <div key={i} className="p-7 rounded-2xl border border-border bg-surface hover:border-border/80 transition-all hover-lift">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-9 h-9 rounded-xl bg-surface2 border border-border flex items-center justify-center text-cyan font-mono text-xs font-bold">
                      0{i + 1}
                    </div>
                    <Icon size={18} className="text-amber" />
                  </div>
                  <h3 className="font-display font-semibold text-text text-lg mb-2">
                    {v.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-muted leading-relaxed font-sans">
                    {v.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Meet Founders Profiles Section (Dynamic from team) */}
      <section className="p-5 sm:p-8 lg:p-12 rounded-2xl border border-border bg-gradient-to-br from-surface2/50 via-surface to-surface shadow-2xl space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border/80">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-cyan mb-2">
              <Users size={14} />
              <span>Direct Leadership</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-text">
              {settings?.meetFoundersTitle || `Meet the Partners: ${foundersName}`}
            </h2>
            <p className="text-sm text-muted max-w-xl mt-1">
              {settings?.meetFoundersSubtitle || "Inspect each founder's personal profile, explore individual engineering projects, and review verified credentials."}
            </p>
          </div>
          <Link
            to="/team"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-mono font-semibold bg-amber text-ink hover:bg-amber/90 transition-all shrink-0 self-start sm:self-center shadow-sm"
          >
            <span>View All Profiles</span>
            <ArrowUpRight size={14} />
          </Link>
        </div>

        {/* Dynamic Founder Peek Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {team.map((member, idx) => (
            <div key={member.id || idx} className="p-6 rounded-xl border border-border bg-surface space-y-4 hover-lift">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-lg font-bold text-text">{member.name}</h3>
                  <p className="font-mono text-xs text-amber">{member.role}</p>
                </div>
                {member.education?.institution && (
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-cyan/10 border border-cyan/30 text-cyan">
                    {member.education.institution.split(' ')[0]}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted leading-relaxed line-clamp-3">
                {member.shortBio || member.overview || member.specialty}
              </p>
              <div className="pt-2 flex items-center justify-between">
                <span className="text-xs font-mono text-muted">
                  {member.stats?.[0] ? `${member.stats[0].value} ${member.stats[0].label}` : 'Verified Partner'}
                </span>
                <Link
                  to={`/team/${member.slug}`}
                  className="text-xs font-mono text-amber hover:underline flex items-center gap-1"
                >
                  <span>View Full Portfolio</span>
                  <ArrowUpRight size={13} />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
