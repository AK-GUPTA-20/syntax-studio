import React from 'react';
import { Star, ShieldCheck, Quote } from 'lucide-react';
import { Badge } from './ui';

const TOP_BARS = [
  'from-emerald-600 to-teal-500 dark:from-[#E8A33D] dark:to-[#FFD182]',
  'from-teal-600 to-emerald-500 dark:from-[#5FC8C8] dark:to-[#6FCF97]',
  'from-amber-600 to-emerald-500 dark:from-[#9B8EC4] dark:to-[#5FC8C8]',
];

export default function TestimonialCard({ testimonial, index = 0 }) {
  const {
    clientName,
    role,
    company,
    content,
    rating = 5,
    projectRef,
    verified = true,
  } = testimonial;

  const topBar = TOP_BARS[index % TOP_BARS.length];

  return (
    <div className="rounded-2xl bg-surface border border-border shadow-card hover:shadow-card-hover hover:border-emerald-300 dark:hover:border-[#5FC8C8]/45 p-6 sm:p-7 flex flex-col justify-between hover-lift relative overflow-hidden group transition-all h-full">
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${topBar} opacity-85`}
      />

      {/* Decorative background watermark */}
      <div className="absolute -top-2 -right-2 text-emerald-100/80 dark:text-[#1A2230] group-hover:text-emerald-200/80 dark:group-hover:text-[#E8A33D]/15 transition-colors pointer-events-none">
        <Quote size={76} strokeWidth={1.5} aria-hidden="true" />
      </div>

      <div className="relative z-10">
        {/* Rating and Verification Status */}
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-1 text-amber-600 dark:text-[#E8A33D]" aria-label={`${rating} out of 5 stars`}>
            {[...Array(rating)].map((_, i) => (
              <Star
                key={i}
                size={13}
                strokeWidth={1.75}
                className="fill-amber-600 text-amber-600 dark:fill-[#E8A33D] dark:text-[#E8A33D]"
                aria-hidden="true"
              />
            ))}
          </div>
          {verified && (
            <Badge
              variant="emerald"
              size="sm"
              mono
              icon={<ShieldCheck size={11} />}
              className="uppercase tracking-wider"
            >
              Verified Client
            </Badge>
          )}
        </div>

        {/* Quote text */}
        <p className="text-sm text-ink leading-relaxed font-sans mb-6">
          &ldquo;{content}&rdquo;
        </p>
      </div>

      <div className="pt-4 border-t border-border relative z-10">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display font-semibold text-ink text-sm">{clientName}</h3>
            <p className="text-xs text-ink-muted font-sans">
              {role}
              {company ? `, ${company}` : ''}
            </p>
          </div>
          {projectRef && (
            <div className="text-right shrink-0">
              <span className="font-mono text-[11px] text-emerald-800 dark:text-[#5FC8C8] block bg-canvas-subtle px-2 py-0.5 rounded-md border border-border">
                // {projectRef}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
