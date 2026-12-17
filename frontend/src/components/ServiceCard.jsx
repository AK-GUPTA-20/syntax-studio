import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ArrowRight, Clock, Tag } from 'lucide-react';
import { SpotlightCard } from './MotionPrimitives';
import { Badge, Button } from './ui';

export default function ServiceCard({ service, currencySymbol = '₹' }) {
  const {
    code = '01',
    title,
    shortDescription,
    problemsSolved = [],
    deliverables = [],
    technologies = [],
    typicalTimeline,
    priceLabel,
    price,
    enabled,
  } = service;

  const displayPrice = priceLabel
    ? priceLabel
    : price > 0
    ? `Starting from ${currencySymbol}${Number(price).toLocaleString('en-IN')}`
    : null;

  return (
    <SpotlightCard
      accent="emerald"
      className="rounded-2xl bg-surface border border-border hover:border-emerald-300 dark:hover:border-[#5FC8C8]/45 shadow-card hover:shadow-card-hover p-6 sm:p-8 hover-lift flex flex-col justify-between transition-all duration-300 relative group overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-emerald-600 via-teal-500 to-emerald-400 dark:from-[#E8A33D] dark:via-[#5FC8C8] dark:to-[#6FCF97] opacity-85"
      />

      <div>
        {/* Header with service index and timeline */}
        <div className="flex items-center justify-between gap-2 mb-5">
          <div className="flex items-center gap-2">
            <Badge variant="emerald" size="md" mono>
              // {code}
            </Badge>
            {enabled === false && (
              <Badge variant="neutral" size="sm" mono className="uppercase tracking-wider">
                Unavailable
              </Badge>
            )}
          </div>
          {typicalTimeline && (
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-muted bg-canvas-subtle px-2.5 py-1 rounded-full border border-border">
              <Clock size={12} className="text-emerald-700 dark:text-[#5FC8C8]" aria-hidden="true" />
              <span>{typicalTimeline}</span>
            </span>
          )}
        </div>

        <h3 className="font-display text-2xl font-bold text-ink group-hover:text-emerald-700 dark:group-hover:text-[#E8A33D] transition-colors mb-2.5 tracking-tight">
          {title}
        </h3>

        {displayPrice && (
          <div className="mb-4">
            <Badge variant="amber" size="md" mono icon={<Tag size={12} />}>
              {displayPrice}
            </Badge>
          </div>
        )}

        <p className="text-sm text-ink-muted leading-relaxed mb-6 font-sans">
          {shortDescription}
        </p>

        {/* Deliverables checklist if available */}
        {deliverables.length > 0 && (
          <div className="mb-6 space-y-2.5 pt-4 border-t border-border">
            <p className="font-mono text-xs text-emerald-800 dark:text-[#5FC8C8] uppercase tracking-wider font-semibold">
              Included Deliverables:
            </p>
            <ul className="space-y-1.5 text-xs text-ink">
              {deliverables.map((item, idx) => {
                const text = typeof item === 'object' ? item.text : item;
                return (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 size={14} className="text-emerald-600 dark:text-[#6FCF97] mt-0.5 shrink-0" aria-hidden="true" />
                    <span>{text}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {/* Problems solved */}
        {problemsSolved.length > 0 && (
          <div className="mb-6 space-y-2 pt-3 border-t border-border/70">
            <p className="font-mono text-xs text-ink-subtle uppercase tracking-wider font-semibold">
              Pain Points Addressed:
            </p>
            <ul className="space-y-1 text-xs text-ink-muted">
              {problemsSolved.map((prob, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-emerald-700 dark:text-[#E8A33D] font-bold mt-0.5" aria-hidden="true">›</span>
                  <span>{prob}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="pt-4 border-t border-border">
        {/* Tech tags */}
        {technologies.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-5">
            {technologies.map((t) => (
              <span
                key={t}
                className="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-canvas-subtle border border-border text-ink-muted"
              >
                {t}
              </span>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between gap-2.5">
          <Button
            as={Link}
            to={`/contact?projectType=${encodeURIComponent(title)}`}
            variant="primary"
            size="md"
            className="flex-1 rounded-xl font-semibold"
            rightIcon={<ArrowRight size={13} strokeWidth={1.75} aria-hidden="true" className="arrow-nudge-icon" />}
          >
            Book Scope ({title.split(' ')[0]})
          </Button>
          <Button
            as={Link}
            to="/services#estimator"
            variant="secondary"
            size="md"
            className="rounded-xl font-mono text-xs"
            title="Calculate scope in estimator"
          >
            calc()
          </Button>
        </div>
      </div>
    </SpotlightCard>
  );
}
