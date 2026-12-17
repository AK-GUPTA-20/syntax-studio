import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Shield,
  Cpu,
  Sparkles,
  Zap,
  GitBranch,
  Layers,
  MessageSquare,
} from 'lucide-react';
import { getTeam, getSettings } from '../api/client';
import TeamCard from '../components/TeamCard';
import SEO, { SITE_ORIGIN } from '../components/SEO';
import { Reveal, KineticText } from '../components/MotionPrimitives';
import { useGsapScrollChoreography } from '../motion/useSmoothScrollAndGsap';
import { Badge, Button, Card } from '../components/ui';

const ADVANTAGE_ICONS = [MessageSquare, Cpu, GitBranch, Shield, Zap, Layers];

export default function TeamPage() {
  const [team, setTeam] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const pageRef = useRef(null);

  useGsapScrollChoreography(pageRef, [loading]);

  useEffect(() => {
    async function loadData() {
      try {
        const [teamData, settingsData] = await Promise.all([getTeam(), getSettings()]);
        setTeam(teamData || []);
        setSettings(settingsData || null);
      } catch (err) {
        console.error('Failed to load team data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const advantages = settings?.advantages || [];

  const teamSchema = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: 'Founders & Engineering Team — Syntax Studio',
    url: `${SITE_ORIGIN}/team`,
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: team.map((m, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        url: `${SITE_ORIGIN}/team/${m.slug}`,
        name: m.name,
      })),
    },
  };

  return (
    <div ref={pageRef} className="relative pt-[116px] sm:pt-28 pb-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 overflow-x-clip">
      <SEO
        title="Founders & Engineering Team"
        description="Meet Akshat Gupta and Vasu Singhal, co-founders of Syntax Studio. Work directly with the senior engineers architecting and shipping your product."
        path="/team"
        imageAlt="Syntax Studio Founders — Akshat Gupta & Vasu Singhal"
        structuredData={teamSchema}
      />

      <div className="absolute inset-0 overflow-hidden pointer-events-none -z-10">
        <div
          data-gsap-parallax="-24"
          className="aurora-glow absolute top-14 left-1/2 -translate-x-1/2 w-[320px] sm:w-[680px] h-[260px] rounded-full pointer-events-none"
        />
      </div>

      {/* Page Header */}
      <div className="max-w-4xl mb-14">
        <Badge
          variant="emerald"
          mono
          size="md"
          icon={<Sparkles className="w-3.5 h-3.5" />}
          className="mb-4"
        >
          {settings?.teamPageBadge || '// The Engineers Behind Syntax Studio'}
        </Badge>
        <h1 className="font-display text-4xl sm:text-6xl font-bold text-ink mb-5 leading-tight tracking-tight">
          <KineticText
            text={settings?.teamPageTitle || 'Meet the Founders & Core Engineers'}
            highlightWords={['Founders', 'Core', 'Engineers']}
            highlightClassName="gradient-text-emerald"
          />
        </h1>
        <p className="text-base sm:text-lg text-ink-muted leading-relaxed max-w-2xl font-sans">
          {settings?.teamPageSubtitle ||
            'We are a tight-knit 2-person studio. When you work with us, you speak directly with the engineers architecting your database and designing your UI. No account managers, no junior subcontractors, no miscommunication.'}
        </p>
      </div>

      {/* Founders Cards */}
      <h2 className="sr-only">Co-Founders &amp; Core Engineers</h2>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-20">
        {team.map((member, idx) => (
          <Reveal key={member.id} delayMs={idx * 90}>
            <TeamCard member={member} />
          </Reveal>
        ))}
      </div>

      {/* Why a 2-Person Studio Works Better */}
      {advantages.length > 0 && (
        <Card
          variant="elevated"
          className="p-6 sm:p-8 lg:p-12 bg-gradient-to-br from-surface via-surface to-emerald-50/40 dark:to-[#1A2230]/80 mb-20"
        >
          <div className="max-w-2xl mb-10">
            <Badge
              variant="emerald"
              mono
              size="sm"
              icon={<Zap className="w-3.5 h-3.5" />}
              className="mb-3 uppercase tracking-wider"
            >
              {settings?.advantageBadge || '// The 2-Person Advantage'}
            </Badge>
            <h2 className="font-display text-2xl sm:text-4xl font-bold text-ink mb-3 tracking-tight">
              {settings?.advantageTitle || 'Why Working Directly With Founders Wins'}
            </h2>
            <p className="text-sm text-ink-muted font-sans leading-relaxed">
              {settings?.advantageSubtitle ||
                'Large agencies bill for layers of middle management. We deliver code.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {advantages.map((adv, idx) => {
              const IconComponent = ADVANTAGE_ICONS[idx % ADVANTAGE_ICONS.length];
              return (
                <Card key={idx} variant="interactive" padding="md">
                  <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 mb-3.5">
                    <IconComponent className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <h3 className="font-display font-semibold text-ink text-base mb-1.5">
                    {adv.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-ink-muted leading-relaxed font-sans">
                    {adv.desc}
                  </p>
                </Card>
              );
            })}
          </div>
        </Card>
      )}

      {/* CTA Section */}
      <Card
        variant="elevated"
        className="p-8 sm:p-12 text-center max-w-3xl mx-auto space-y-4 bg-gradient-to-br from-surface via-surface to-emerald-50/70 dark:to-[#1A2230]/80"
      >
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
          {settings?.teamCtaTitle ||
            `Want to discuss a project with ${
              team.map((m) => m.name.split(' ')[0]).join(' or ') || 'the founders'
            }?`}
        </h2>
        <p className="text-sm text-ink-muted max-w-xl mx-auto leading-relaxed font-sans">
          {settings?.teamCtaSubtitle ||
            'Schedule an introductory technical discovery session to review your scope and get a guaranteed 24-hour turnaround plan.'}
        </p>
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button as={Link} to="/contact" variant="primary" size="lg">
            Book Technical Discovery →
          </Button>
          <Button as={Link} to="/projects" variant="outline" size="lg">
            Inspect All Projects
          </Button>
        </div>
      </Card>
    </div>
  );
}
