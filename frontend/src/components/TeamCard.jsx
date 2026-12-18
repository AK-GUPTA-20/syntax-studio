import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Github, Linkedin, Mail, BookOpen } from 'lucide-react';
import { SafeExternalLink } from '../utils/security';
import { optimizeImageUrl } from '../utils/seoHelpers';
import { AnimatedMetric, SpotlightCard } from './MotionPrimitives';

export default function TeamCard({ member, compact = false }) {
  const {
    slug,
    name,
    role,
    specialty,
    profileImage,
    shortBio,
    stats = [],
    education,
    skills = [],
    contact = {},
  } = member;

  const isAkshat = slug?.includes('akshat');

  if (compact) {
    return (
      <Link
        to={`/team/${slug}`}
        className="group relative block rounded-2xl border border-border bg-surface hover:border-emerald-300 dark:hover:border-[#E8A33D]/60 transition-all duration-300 p-5 sm:p-7 shadow-card hover:shadow-card-hover hover-lift cursor-pointer overflow-hidden"
        title={`Click to view ${name}'s full portfolio`}
      >
        <div
          aria-hidden="true"
          className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${
            isAkshat
              ? 'from-teal-600 to-emerald-500 dark:from-[#5FC8C8] dark:to-[#6FCF97]'
              : 'from-emerald-600 to-teal-500 dark:from-[#E8A33D] dark:to-[#FFD182]'
          }`}
        />

        <div className="flex items-start gap-4">
          <div className="relative shrink-0">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 border-border group-hover:border-emerald-300 dark:group-hover:border-[#E8A33D]/60 bg-canvas-subtle profile-pulse transition-colors">
              <img
                src={optimizeImageUrl(
                  profileImage || '/favicon.png',
                  { width: 320, height: 320, quality: 80 }
                )}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = '/favicon.png';
                }}
                alt={name}
                width={160}
                height={160}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover motion-safe:group-hover:scale-105 transition-transform duration-300"
              />
            </div>
            <span
              className={`absolute -bottom-1.5 -right-1.5 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider shadow-sm ${
                isAkshat
                  ? 'bg-teal-700 text-white dark:bg-[#5FC8C8] dark:text-[#0B0F14]'
                  : 'bg-emerald-700 text-white dark:bg-[#E8A33D] dark:text-[#0B0F14]'
              }`}
            >
              Co-Founder
            </span>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-xl sm:text-2xl font-bold text-ink group-hover:text-emerald-700 dark:group-hover:text-[#E8A33D] transition-colors truncate tracking-tight">
                {name}
              </h3>
              <div className="w-8 h-8 rounded-lg bg-canvas-subtle border border-border group-hover:border-emerald-700 group-hover:bg-emerald-700 group-hover:text-white dark:group-hover:border-[#E8A33D] dark:group-hover:bg-[#E8A33D] dark:group-hover:text-[#0B0F14] flex items-center justify-center text-ink-muted shrink-0 transition-colors">
                <ArrowUpRight size={15} strokeWidth={1.75} aria-hidden="true" />
              </div>
            </div>
            <p className="text-xs font-mono text-emerald-700 dark:text-[#E8A33D] font-semibold mt-0.5">
              {role}
            </p>
            <p className="text-xs text-ink-muted mt-1 leading-snug">{specialty}</p>
            <div className="mt-3 inline-flex items-center gap-1 text-[11px] font-mono text-emerald-700 dark:text-[#5FC8C8] font-semibold group-hover:underline">
              <span>view_portfolio()</span>
              <ArrowUpRight size={12} strokeWidth={1.75} aria-hidden="true" />
            </div>
          </div>
        </div>
      </Link>
    );
  }

  return (
    <SpotlightCard
      accent="emerald"
      className="rounded-2xl bg-surface border border-border shadow-card hover:shadow-card-hover hover:border-emerald-300 dark:hover:border-[#E8A33D]/50 hover-lift flex flex-col justify-between transition-all duration-300 overflow-hidden"
    >
      <div
        aria-hidden="true"
        className={`h-[3px] w-full bg-gradient-to-r ${
          isAkshat
            ? 'from-teal-600 to-emerald-500 dark:from-[#5FC8C8] dark:to-[#6FCF97]'
            : 'from-emerald-600 to-teal-500 dark:from-[#E8A33D] dark:to-[#FFD182]'
        }`}
      />

      {/* Top Banner with Role */}
      <div className="p-5 sm:p-7 border-b border-border bg-canvas-subtle/60">
        <div className="flex items-start gap-4">
          <div className="relative shrink-0">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 border-border bg-surface profile-pulse">
              <img
                src={optimizeImageUrl(
                  profileImage || '/favicon.png',
                  { width: 320, height: 320, quality: 80 }
                )}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = '/favicon.png';
                }}
                alt={name}
                width={160}
                height={160}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
              />
            </div>
            <span
              className={`absolute -bottom-1.5 -right-1.5 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider shadow-sm ${
                isAkshat
                  ? 'bg-teal-700 text-white dark:bg-[#5FC8C8] dark:text-[#0B0F14]'
                  : 'bg-emerald-700 text-white dark:bg-[#E8A33D] dark:text-[#0B0F14]'
              }`}
            >
              Co-Founder
            </span>
          </div>

          <div className="flex-1 min-w-0">
            <h3 className="font-display text-xl sm:text-2xl font-bold text-ink truncate tracking-tight">
              {name}
            </h3>
            <p className="text-xs font-mono text-emerald-700 dark:text-[#E8A33D] font-semibold mt-0.5">
              {role}
            </p>
            <p className="text-xs text-ink-muted mt-1 leading-snug">{specialty}</p>
          </div>
        </div>
      </div>

      {/* Middle: Bio & Credentials */}
      <div className="p-5 sm:p-7 flex-1 flex flex-col justify-between space-y-6">
        <div>
          <p className="text-sm text-ink-muted leading-relaxed mb-5">{shortBio}</p>

          {/* Education pill */}
          {education && (
            <div className="p-3.5 rounded-xl border border-border bg-canvas-subtle mb-5 flex items-start gap-2.5 text-xs font-mono">
              <BookOpen size={15} className="text-emerald-700 dark:text-[#5FC8C8] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <span className="text-ink font-semibold">{education.institution}</span>
                <p className="text-ink-muted text-[11px] mt-0.5">
                  {education.score} • {education.duration}
                </p>
              </div>
            </div>
          )}

          {/* Key Stats Counter Grid */}
          <div className="grid grid-cols-2 gap-2.5 mb-6">
            {stats.slice(0, 4).map((st, i) => (
              <div
                key={i}
                className="p-3 rounded-xl border border-border bg-canvas-subtle/80 text-center"
              >
                <div className="font-display text-lg sm:text-xl font-bold text-emerald-700 dark:text-[#E8A33D]">
                  <AnimatedMetric value={`${st.value}${st.suffix || ''}`} />
                </div>
                <div className="text-[11px] font-mono text-ink-muted truncate mt-0.5">{st.label}</div>
              </div>
            ))}
          </div>

          {/* Skills Badges */}
          <div>
            <p className="text-xs font-mono text-emerald-800 dark:text-[#5FC8C8] font-semibold mb-2.5">
              // Core Stack
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(skills[0]?.items || []).concat(skills[1]?.items || []).slice(0, 8).map((sk) => (
                <span
                  key={sk}
                  className="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-canvas-subtle border border-border text-ink-muted"
                >
                  {sk}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Footer & Portfolio Button */}
        <div className="pt-5 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {contact.github && (
              <SafeExternalLink
                href={contact.github}
                className="text-ink-muted hover:text-ink transition-colors p-2 rounded-lg hover:bg-canvas-subtle"
                aria-label={`${name} on GitHub`}
              >
                <Github size={16} strokeWidth={1.75} aria-hidden="true" />
              </SafeExternalLink>
            )}
            {contact.linkedin && (
              <SafeExternalLink
                href={contact.linkedin}
                className="text-ink-muted hover:text-ink transition-colors p-2 rounded-lg hover:bg-canvas-subtle"
                aria-label={`${name} on LinkedIn`}
              >
                <Linkedin size={16} strokeWidth={1.75} aria-hidden="true" />
              </SafeExternalLink>
            )}
            {contact.email && (
              <a
                href={`mailto:${contact.email}`}
                className="text-ink-muted hover:text-ink transition-colors p-2 rounded-lg hover:bg-canvas-subtle"
                aria-label={`Email ${name}`}
              >
                <Mail size={16} strokeWidth={1.75} aria-hidden="true" />
              </a>
            )}
          </div>

          <Link
            to={`/team/${slug}`}
            className="group w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-mono font-semibold bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-700 hover:text-white hover:border-emerald-700 dark:bg-canvas-subtle dark:border-border dark:text-ink dark:hover:border-[#E8A33D]/60 dark:hover:bg-[#E8A33D] dark:hover:text-[#0B0F14] transition-all btn-micro"
          >
            <span>view_personal_portfolio()</span>
            <ArrowUpRight size={13} strokeWidth={1.75} aria-hidden="true" className="arrow-nudge-icon" />
          </Link>
        </div>
      </div>
    </SpotlightCard>
  );
}
