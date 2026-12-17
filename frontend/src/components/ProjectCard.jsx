import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight, ExternalLink, Globe, AlertTriangle, Star } from 'lucide-react';
import { SafeExternalLink, safeWindowOpen } from '../utils/security';
import { optimizeImageUrl } from '../utils/seoHelpers';

export default function ProjectCard({ project }) {
  const navigate = useNavigate();
  const {
    slug,
    title,
    shortDescription,
    category,
    year,
    technologies = [],
    liveUrl,
    coverImage,
    accentColor = '#059669',
  } = project;

  const hasLiveDeploy = Boolean(
    liveUrl && liveUrl.trim() !== '' && liveUrl !== '#' && !liveUrl.includes('github.com')
  );
  const unavailableUrl = `/not-available?project=${encodeURIComponent(slug)}&title=${encodeURIComponent(title)}`;

  const handleImageClick = (e) => {
    e.stopPropagation();
    if (hasLiveDeploy) {
      safeWindowOpen(liveUrl);
    } else {
      navigate(unavailableUrl, { viewTransition: true });
    }
  };

  const displayImage = optimizeImageUrl(
    coverImage || 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&auto=format&fit=crop&q=80',
    { width: 800, height: 420, quality: 80 }
  );

  // Assign view-transition-name cleanly only to the clicked card so names stay unique across the DOM
  const handleCaseStudyTransition = (e) => {
    const card = e.currentTarget.closest('article');
    const img = card?.querySelector('[data-vt-img]');
    if (img) img.style.viewTransitionName = 'project-hero-image';
  };

  return (
    <article className="group relative rounded-2xl bg-surface border border-border shadow-card hover:shadow-card-hover hover:border-emerald-300 dark:hover:border-[#5FC8C8]/45 overflow-hidden hover-lift flex flex-col justify-between transition-all duration-300 h-full">
      {/* Subtle project accent strip */}
      <div
        aria-hidden="true"
        className="h-[3px] w-full shrink-0"
        style={{ background: `linear-gradient(90deg, ${accentColor || '#059669'}, transparent 85%)` }}
      />

      {/* Top Header Bar */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-border bg-canvas-subtle/80 text-xs font-mono">
        <div className="flex items-center gap-2">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-white dark:ring-[#121821]"
            style={{ backgroundColor: accentColor || '#059669' }}
            aria-hidden="true"
          />
          <span className="text-ink font-medium">{category}</span>
          <span className="text-border-strong">/</span>
          <span className="text-ink-muted">{year}</span>
        </div>

        {/* Deploy Status Indicator (No GitHub URL) */}
        <div className="flex items-center gap-2">
          {hasLiveDeploy ? (
            <SafeExternalLink
              href={liveUrl}
              className="text-emerald-700 hover:text-emerald-900 dark:text-[#E8A33D] dark:hover:text-[#FFD182] transition-colors flex items-center gap-1 font-semibold text-xs"
              title="Open Live Website"
              onClick={(e) => e.stopPropagation()}
            >
              <Globe size={13} className="text-emerald-600 dark:text-[#E8A33D]" />
              <span>live ↗</span>
            </SafeExternalLink>
          ) : (
            <Link
              viewTransition
              to={unavailableUrl}
              className="text-ink-muted hover:text-amber-700 dark:hover:text-[#E8A33D] transition-colors flex items-center gap-1 text-[11px]"
              title="Deployment not publicly available (404)"
              onClick={(e) => e.stopPropagation()}
            >
              <AlertTriangle size={12} className="text-amber-600 dark:text-[#E8A33D]" />
              <span>deploy: 404</span>
            </Link>
          )}
        </div>
      </div>

      {/* Clickable Image Banner (Semantic button for keyboard & screen reader accessibility) */}
      <button
        type="button"
        onClick={handleImageClick}
        aria-label={hasLiveDeploy ? `Launch ${title} live website` : `View ${title} deployment details`}
        className="relative h-48 w-full overflow-hidden bg-canvas-subtle cursor-pointer group/img border-b border-border text-left block"
        title={hasLiveDeploy ? `Click to launch ${title} live website` : `${title} — Deployment Unavailable (Click for details)`}
      >
        <img
          data-vt-img
          src={displayImage}
          alt={title}
          width={800}
          height={420}
          loading="lazy"
          decoding="async"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&auto=format&fit=crop&q=80';
          }}
          className="w-full h-full object-cover transition-transform duration-500 motion-safe:group-hover/img:scale-105"
        />

        {/* Hover Reveal Overlay */}
        <div className="absolute inset-0 bg-slate-950/35 dark:bg-[#0B0F14]/55 opacity-0 group-hover/img:opacity-100 group-focus-visible/img:opacity-100 transition-opacity flex items-center justify-center p-4">
          <div className="px-4 py-2 rounded-xl bg-surface/95 dark:bg-[#121821]/95 border border-border dark:border-[#E8A33D]/60 text-ink dark:text-[#E8A33D] font-mono text-xs font-semibold flex items-center gap-2 shadow-elevated backdrop-blur-sm">
            {hasLiveDeploy ? (
              <>
                <ExternalLink size={14} strokeWidth={1.75} aria-hidden="true" className="text-emerald-700 dark:text-[#E8A33D]" />
                <span>Launch Live Website ↗</span>
              </>
            ) : (
              <>
                <AlertTriangle size={14} strokeWidth={1.75} aria-hidden="true" className="text-red-600 dark:text-[#EF6E6E]" />
                <span className="text-red-700 dark:text-[#EF6E6E]">Deployment Not Available (404) ↗</span>
              </>
            )}
          </div>
        </div>

        {/* Direct Status Badge */}
        <div className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-full bg-surface/90 dark:bg-[#0B0F14]/85 border border-border text-[10px] font-mono text-ink flex items-center gap-1.5 backdrop-blur-sm shadow-sm">
          {hasLiveDeploy ? (
            <>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-[#6FCF97] motion-safe:animate-pulse" />
              <span className="text-emerald-800 dark:text-[#5FC8C8] font-medium">click to open site</span>
            </>
          ) : (
            <>
              <span className="w-1.5 h-1.5 rounded-full bg-amber-600 dark:bg-[#E8A33D]" />
              <span className="text-ink-muted">private staging</span>
            </>
          )}
        </div>
      </button>

      {/* Main Body */}
      <div className="p-6 flex-1 flex flex-col justify-between">
        <div>
          <h3 className="font-display text-xl font-bold text-ink group-hover:text-emerald-700 dark:group-hover:text-[#E8A33D] transition-colors mb-2.5 tracking-tight">
            <Link viewTransition to={`/projects/${slug}`} onClick={handleCaseStudyTransition}>
              {title}
            </Link>
          </h3>
          <p className="text-sm text-ink-muted leading-relaxed line-clamp-3 mb-4">{shortDescription}</p>

          {project.customerRating && (
            <div className="mb-4 px-3 py-2 rounded-xl bg-amber-50/70 border border-amber-200/80 dark:bg-[#E8A33D]/10 dark:border-[#E8A33D]/30 flex items-center justify-between text-xs font-mono">
              <div className="flex items-center gap-1 text-amber-600 dark:text-[#E8A33D]">
                {[...Array(Math.min(5, Math.max(1, Math.floor(project.customerRating))))].map((_, i) => (
                  <Star key={i} size={11} className="fill-amber-600 text-amber-600 dark:fill-[#E8A33D] dark:text-[#E8A33D]" aria-hidden="true" />
                ))}
                <span className="text-[11px] text-ink font-semibold ml-1 truncate max-w-[130px]">
                  {project.customerName || 'Verified Client'}
                </span>
              </div>
              <span className="text-[11px] text-emerald-800 dark:text-[#6FCF97] font-semibold inline-flex items-center gap-1">
                <span>{project.customerRating}</span>
                <Star size={10} strokeWidth={1.75} className="text-amber-600 fill-amber-600 dark:text-[#E8A33D] dark:fill-[#E8A33D]" aria-hidden="true" />
              </span>
            </div>
          )}
        </div>

        <div>
          {/* Tech Stack Pills */}
          <div className="flex flex-wrap gap-1.5 mb-5">
            {technologies.slice(0, 5).map((tech) => (
              <span
                key={tech}
                className="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-canvas-subtle border border-border text-ink-muted"
              >
                {tech}
              </span>
            ))}
            {technologies.length > 5 && (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-canvas-subtle border border-border text-ink-subtle">
                +{technologies.length - 5}
              </span>
            )}
          </div>

          {/* Card Footer: Case Study Link */}
          <div className="pt-4 border-t border-border flex items-center justify-between text-xs font-mono">
            <span className="text-[11px] text-ink-muted">
              {hasLiveDeploy ? 'Production Verified' : 'VPC / Internal Staging'}
            </span>
            <Link
              viewTransition
              to={`/projects/${slug}`}
              onClick={handleCaseStudyTransition}
              className="flex items-center gap-1 text-emerald-700 hover:text-emerald-900 dark:text-[#5FC8C8] dark:hover:text-[#E8A33D] transition-colors font-semibold ml-auto"
            >
              <span>case_study()</span>
              <ArrowUpRight size={13} strokeWidth={1.75} aria-hidden="true" className="arrow-nudge-icon" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
