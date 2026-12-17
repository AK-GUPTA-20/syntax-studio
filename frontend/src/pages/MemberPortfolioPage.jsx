import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Github,
  Linkedin,
  Phone,
  FileText,
  BookOpen,
  Check,
  Copy,
  MapPin,
  Sparkles,
  Clock,
  User,
} from 'lucide-react';
import { getTeamMemberBySlug, getProjects } from '../api/client';
import { SafeExternalLink } from '../utils/security';
import SEO, { SITE_ORIGIN } from '../components/SEO';
import { optimizeImageUrl } from '../utils/seoHelpers';
import { Reveal, AnimatedMetric, KineticText, MagneticButton } from '../components/MotionPrimitives';
import { Badge, Breadcrumbs, Button, Card, EmptyState, SkeletonCard } from '../components/ui';

export default function MemberPortfolioPage() {
  const { slug } = useParams();
  const [member, setMember] = useState(null);
  const [memberProjects, setMemberProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [typewriterIndex, setTypewriterIndex] = useState(0);
  const [currentText, setCurrentText] = useState('');
  const [typingState, setTypingState] = useState('typing');
  const [copiedEmail, setCopiedEmail] = useState(false);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    async function loadMember() {
      setLoading(true);
      setError(null);
      try {
        const [memberData, allProjects] = await Promise.all([
          getTeamMemberBySlug(slug),
          getProjects(),
        ]);
        setMember(memberData);

        const authored = (allProjects || []).filter(
          (p) =>
            p.authorSlug === slug ||
            (memberData?.name && p.author?.includes(memberData.name.split(' ')[0]))
        );
        setMemberProjects(authored);
      } catch (err) {
        console.error('Failed to load member portfolio:', err);
        setError('Founder profile not found.');
      } finally {
        setLoading(false);
      }
    }
    loadMember();
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  }, [slug]);

  useEffect(() => {
    if (!member?.rolesTypewriter || member.rolesTypewriter.length === 0) return;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const fullText = member.rolesTypewriter[typewriterIndex % member.rolesTypewriter.length];

    if (prefersReducedMotion) {
      setCurrentText(fullText);
      return undefined;
    }

    let timer;
    if (typingState === 'typing') {
      if (currentText.length < fullText.length) {
        timer = setTimeout(() => {
          setCurrentText(fullText.slice(0, currentText.length + 1));
        }, 55);
      } else {
        timer = setTimeout(() => setTypingState('pausing'), 1500);
      }
    } else if (typingState === 'pausing') {
      timer = setTimeout(() => setTypingState('deleting'), 600);
    } else if (typingState === 'deleting') {
      if (currentText.length > 0) {
        timer = setTimeout(() => {
          setCurrentText(fullText.slice(0, currentText.length - 1));
        }, 30);
      } else {
        setTypewriterIndex((prev) => (prev + 1) % member.rolesTypewriter.length);
        setTypingState('typing');
      }
    }
    return () => clearTimeout(timer);
  }, [currentText, typingState, typewriterIndex, member]);

  const copyEmail = () => {
    if (!member?.contact?.email) return;
    navigator.clipboard?.writeText?.(member.contact.email);
    setCopiedEmail(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedEmail(false), 2000);
  };

  if (loading) {
    return (
      <div className="pt-[116px] sm:pt-32 pb-28 max-w-4xl mx-auto px-5 sm:px-8 space-y-6">
        <div className="flex items-center justify-center gap-2 font-mono text-sm text-ink-muted">
          <Clock className="w-4 h-4 text-emerald-700 motion-safe:animate-spin" aria-hidden="true" />
          <span>loading_portfolio({slug})...</span>
        </div>
        <SkeletonCard />
      </div>
    );
  }

  if (error || !member) {
    return (
      <div className="pt-[116px] sm:pt-32 pb-28 max-w-xl mx-auto px-5 sm:px-8">
        <SEO
          title="Founder Profile Not Found"
          description="The requested team profile could not be found on Syntax Studio."
          path={`/team/${slug}`}
          noindex
        />
        <EmptyState
          icon={User}
          title="Founder profile not found"
          description={error || 'The requested team member profile could not be loaded.'}
          action={{ label: 'Back to Team', to: '/team' }}
        />
      </div>
    );
  }

  const personSchema = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: member.name,
    jobTitle: member.role,
    description: member.shortBio || member.bio || '',
    image: member.profileImage || `${SITE_ORIGIN}/images/og-preview.png`,
    url: `${SITE_ORIGIN}/team/${member.slug || slug}`,
    worksFor: { '@type': 'Organization', name: 'Syntax Studio', url: SITE_ORIGIN },
  };

  return (
    <div className="relative pt-[116px] sm:pt-28 pb-24 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 overflow-x-clip">
      <div
        aria-hidden="true"
        className="aurora-glow absolute top-14 left-1/2 -translate-x-1/2 w-[320px] sm:w-[660px] h-[240px] rounded-full pointer-events-none -z-10"
      />
      <SEO
        title={`${member.name} — ${member.role}`}
        description={member.shortBio || `${member.name}, ${member.role} at Syntax Studio.`}
        path={`/team/${member.slug || slug}`}
        image={member.profileImage}
        imageAlt={`${member.name} — ${member.role} at Syntax Studio`}
        type="profile"
        structuredData={personSchema}
      />

      {/* Top Breadcrumb & Studio Tag */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-8 pb-4 border-b border-border">
        <Breadcrumbs
          items={[
            { label: 'Home', to: '/' },
            { label: 'Team', to: '/team' },
            { label: member.name },
          ]}
        />
        <Badge variant="emerald" mono size="sm">
          Syntax Studio Partner
        </Badge>
      </div>

      {/* Hero Section */}
      <section className="mb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-4 flex flex-col items-center sm:items-start">
            <div className="relative">
              <div className="w-32 h-32 sm:w-40 sm:h-40 rounded-2xl overflow-hidden border-2 border-emerald-200 bg-canvas-subtle profile-pulse shadow-elevated">
                <img
                  src={optimizeImageUrl(
                    member.profileImage ||
                      'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400&auto=format&fit=crop&q=80',
                    { width: 320, height: 320, quality: 80 }
                  )}
                  alt={member.name}
                  width={160}
                  height={160}
                  decoding="async"
                  {...{ fetchpriority: 'high' }}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src =
                      'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400&auto=format&fit=crop&q=80';
                  }}
                />
              </div>
              <Badge
                variant="solid"
                mono
                size="sm"
                className="absolute -bottom-2 -right-2 uppercase shadow-md"
              >
                Co-Founder
              </Badge>
            </div>

            <div className="mt-5 space-y-1.5 text-xs font-mono text-ink-muted text-center sm:text-left">
              <div className="flex items-center gap-1.5 justify-center sm:justify-start">
                <MapPin className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                <span>{member.contact?.location || 'Uttar Pradesh, India'}</span>
              </div>
              <div className="flex items-center gap-1.5 justify-center sm:justify-start text-emerald-700 font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                <span>Active on Studio Projects</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 space-y-4">
            <h1 className="font-display text-4xl sm:text-6xl font-bold text-ink tracking-tight">
              <KineticText text={member.name} />
            </h1>

            <div className="min-h-[2.25rem] font-mono text-lg sm:text-2xl text-emerald-700 dark:text-[#5FC8C8] font-semibold flex flex-wrap items-center break-words">
              <span>{currentText}</span>
              <span className="text-emerald-600 dark:text-[#E8A33D] cursor-blink ml-0.5" aria-hidden="true">_</span>
            </div>

            <p className="text-sm sm:text-base text-ink-muted leading-relaxed max-w-2xl font-sans">
              {member.bio}
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-3">
              {member.contact?.resumeUrl && member.contact.resumeUrl !== '#' && (
                <Button
                  as={SafeExternalLink}
                  href={member.contact.resumeUrl}
                  variant="primary"
                  size="sm"
                  leftIcon={<FileText className="w-3.5 h-3.5" />}
                >
                  resume.pdf
                </Button>
              )}
              {member.contact?.github && (
                <Button
                  as={SafeExternalLink}
                  href={member.contact.github}
                  variant="outline"
                  size="sm"
                  leftIcon={<Github className="w-3.5 h-3.5" />}
                >
                  GitHub Profile
                </Button>
              )}
              {member.contact?.linkedin && (
                <Button
                  as={SafeExternalLink}
                  href={member.contact.linkedin}
                  variant="outline"
                  size="sm"
                  leftIcon={<Linkedin className="w-3.5 h-3.5" />}
                >
                  LinkedIn
                </Button>
              )}
              <Button
                as={Link}
                to={`/contact?founder=${encodeURIComponent(member.name)}`}
                variant="soft"
                size="sm"
                rightIcon={<ArrowUpRight className="w-3.5 h-3.5" />}
              >
                Hire {member.name.split(' ')[0]}
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Counter Bar */}
      {member.stats?.length > 0 && (
        <Reveal>
          <Card
            as="section"
            padding="md"
            className="mb-16 grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 text-center"
          >
            {member.stats.map((stat, i) => (
              <div key={i} className="p-3">
                <div className="font-display text-2xl sm:text-3xl font-bold text-emerald-700 tabular-nums">
                  <AnimatedMetric value={`${stat.value}${stat.suffix || ''}`} />
                </div>
                <div className="text-xs font-mono text-ink-muted mt-1">{stat.label}</div>
              </div>
            ))}
          </Card>
        </Reveal>
      )}

      {/* Academic Background & Philosophy */}
      <section className="mb-16 grid grid-cols-1 md:grid-cols-2 gap-6">
        {member.education && (
          <Card padding="lg" className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-mono text-teal-700 font-semibold uppercase tracking-wider">
              <BookOpen className="w-4 h-4" aria-hidden="true" />
              <span>// Education &amp; Credentials</span>
            </div>
            <h3 className="font-display text-lg font-bold text-ink">{member.education.degree}</h3>
            <p className="text-sm text-ink font-medium">{member.education.institution}</p>
            <div className="flex items-center gap-3 text-xs font-mono text-ink-muted pt-1">
              <Badge variant="emerald" mono size="sm">
                {member.education.score}
              </Badge>
              <span>{member.education.duration}</span>
            </div>
          </Card>
        )}

        {member.quote && (
          <Card variant="mint" padding="lg" className="flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-mono text-emerald-800 font-semibold uppercase tracking-wider">
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>// Engineering Philosophy</span>
              </div>
              <p className="text-sm sm:text-base text-ink italic leading-relaxed pt-1">
                &ldquo;{member.quote}&rdquo;
              </p>
            </div>
            <p className="text-xs font-mono text-ink-muted pt-3">— {member.name}</p>
          </Card>
        )}
      </section>

      {/* Skills Matrix */}
      <section className="mb-16">
        <div className="mb-8">
          <p className="font-mono text-xs text-emerald-700 font-semibold uppercase tracking-wider mb-1">
            // Skill Set
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
            Technical Stack &amp; Tooling
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {member.skills?.map((categoryGroup, idx) => (
            <Card key={idx} variant="interactive" padding="md">
              <h3 className="font-mono text-xs font-bold text-emerald-800 uppercase tracking-wider mb-3">
                // {categoryGroup.category}
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {categoryGroup.items.map((skill) => (
                  <span
                    key={skill}
                    className="px-2.5 py-1 rounded-md text-xs font-mono bg-canvas-subtle border border-border text-ink"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Authored Projects */}
      <section className="mb-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="font-mono text-xs text-emerald-700 font-semibold uppercase tracking-wider mb-1">
              // Built by {member.name.split(' ')[0]}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
              Projects &amp; Engineering Deliveries
            </h2>
          </div>
          <Link
            to="/projects"
            className="text-xs font-mono text-emerald-700 font-semibold hover:underline flex items-center gap-1"
          >
            <span>view_all_agency_projects()</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>

        {memberProjects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {memberProjects.map((project) => (
              <Card
                key={project.id}
                variant="interactive"
                padding="lg"
                className="flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-center mb-3">
                    <Badge variant="emerald" mono size="sm">
                      {project.category}
                    </Badge>
                    <span className="text-xs font-mono text-ink-muted tabular-nums">{project.year}</span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-ink mb-2">
                    <Link
                      to={`/projects/${project.slug}`}
                      className="hover:text-emerald-700 transition-colors"
                    >
                      {project.title}
                    </Link>
                  </h3>
                  <p className="text-xs sm:text-sm text-ink-muted leading-relaxed line-clamp-3 mb-4">
                    {project.shortDescription}
                  </p>
                </div>

                <div>
                  <div className="flex flex-wrap gap-1 mb-4">
                    {(project.technologies || []).slice(0, 4).map((tech) => (
                      <span
                        key={tech}
                        className="px-2 py-0.5 rounded text-[11px] font-mono bg-canvas-subtle border border-border text-ink-muted"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-border text-xs font-mono">
                    {project.githubUrl && (
                      <SafeExternalLink
                        href={project.githubUrl}
                        className="text-ink-muted hover:text-ink flex items-center gap-1"
                      >
                        <Github className="w-3.5 h-3.5" aria-hidden="true" /> Source
                      </SafeExternalLink>
                    )}
                    <Link
                      to={`/projects/${project.slug}`}
                      className="text-emerald-700 hover:underline flex items-center gap-1 font-semibold ml-auto"
                    >
                      Case Study <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState
            compact
            title="No isolated projects found"
            description="Explore the full studio portfolio to see joint engineering deliveries."
            action={{ label: 'Browse All Projects', to: '/projects' }}
          />
        )}
      </section>

      {/* Engineering Journey Timeline */}
      {member.journey && member.journey.length > 0 && (
        <section className="mb-16">
          <div className="mb-8">
            <p className="font-mono text-xs text-teal-700 font-semibold uppercase tracking-wider mb-1">
              // Career &amp; Milestones
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
              Engineering Journey
            </h2>
          </div>

          <div className="space-y-3">
            {member.journey.map((item, idx) => (
              <Card
                key={idx}
                padding="md"
                className="flex flex-col sm:flex-row items-start sm:items-center gap-4"
              >
                <Badge variant="emerald" mono size="md" className="font-bold shrink-0">
                  {item.year}
                </Badge>
                <div>
                  <h3 className="font-display font-semibold text-ink text-base">{item.title}</h3>
                  <p className="text-xs sm:text-sm text-ink-muted mt-0.5 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Direct Contact Card */}
      <Card
        as="section"
        variant="elevated"
        className="p-6 sm:p-8 lg:p-10 text-center space-y-4 bg-gradient-to-br from-surface via-surface to-emerald-50/60 dark:to-[#1A2230]/80"
      >
        <h3 className="font-display text-2xl font-bold text-ink tracking-tight">
          Connect directly with {member.name}
        </h3>
        <p className="text-sm text-ink-muted max-w-lg mx-auto leading-relaxed">
          Need direct consulting, technical advisory, or want to discuss full-stack contract work? Reach out directly.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {member.contact?.email && (
            <Button
              type="button"
              onClick={copyEmail}
              variant="outline"
              size="md"
              leftIcon={
                copiedEmail ? (
                  <Check className="w-4 h-4 text-emerald-700" />
                ) : (
                  <Copy className="w-4 h-4" />
                )
              }
              className="font-mono max-w-full"
            >
              <span className="break-all">
                {copiedEmail ? 'Email copied!' : member.contact.email}
              </span>
            </Button>
          )}

          {member.contact?.phone && (
            <Button
              as="a"
              href={`tel:${member.contact.phone.replace(/\s+/g, '')}`}
              variant="outline"
              size="md"
              leftIcon={<Phone className="w-4 h-4" />}
              className="font-mono"
            >
              {member.contact.phone}
            </Button>
          )}

          <MagneticButton strength={0.14}>
            <Button
              as={Link}
              viewTransition
              to={`/contact?founder=${encodeURIComponent(member.name)}`}
              variant="primary"
              size="md"
              rightIcon={<ArrowUpRight className="w-4 h-4" />}
            >
              Book Discovery Call
            </Button>
          </MagneticButton>
        </div>
      </Card>
    </div>
  );
}
