import React from 'react';

const BADGE_VARIANTS = {
  neutral: 'bg-canvas-subtle text-ink-muted border-border',
  emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-[#6FCF97]/15 dark:text-[#6FCF97] dark:border-[#6FCF97]/30',
  mint: 'bg-emerald-100/80 text-emerald-900 border-emerald-300 dark:bg-[#5FC8C8]/15 dark:text-[#5FC8C8] dark:border-[#5FC8C8]/30',
  solid: 'bg-emerald-700 text-white border-emerald-700 dark:bg-[#E8A33D] dark:text-[#0B0F14] dark:border-[#E8A33D]',
  teal: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-[#5FC8C8]/15 dark:text-[#5FC8C8] dark:border-[#5FC8C8]/30',
  amber: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-[#E8A33D]/15 dark:text-[#E8A33D] dark:border-[#E8A33D]/35',
  red: 'bg-red-50 text-red-700 border-red-200 dark:bg-[#EF6E6E]/15 dark:text-[#EF6E6E] dark:border-[#EF6E6E]/35',
  outline: 'bg-surface text-ink border-border',
};

const DOT_COLORS = {
  neutral: 'bg-ink-subtle',
  emerald: 'bg-emerald-600 dark:bg-[#6FCF97]',
  mint: 'bg-emerald-600 dark:bg-[#5FC8C8]',
  solid: 'bg-white dark:bg-[#0B0F14]',
  teal: 'bg-teal-600 dark:bg-[#5FC8C8]',
  amber: 'bg-amber-600 dark:bg-[#E8A33D]',
  red: 'bg-red-600 dark:bg-[#EF6E6E]',
  outline: 'bg-emerald-600 dark:bg-[#E8A33D]',
};

const BADGE_SIZES = {
  sm: 'px-2 py-0.5 text-[11px] gap-1',
  md: 'px-2.5 py-1 text-xs gap-1.5',
};

/**
 * Editorial status and metadata Badge primitive (WCAG AA compliant contrast).
 */
export function Badge({
  variant = 'neutral',
  size = 'sm',
  dot = false,
  mono = false,
  icon = null,
  className = '',
  children,
  ...rest
}) {
  return (
    <span
      className={[
        'inline-flex items-center font-medium rounded-full border leading-none whitespace-nowrap',
        mono ? 'font-mono' : '',
        BADGE_VARIANTS[variant] || BADGE_VARIANTS.neutral,
        BADGE_SIZES[size] || BADGE_SIZES.sm,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {dot && (
        <span
          className={`w-1.5 h-1.5 rounded-full shrink-0 ${DOT_COLORS[variant] || DOT_COLORS.neutral}`}
          aria-hidden="true"
        />
      )}
      {icon && <span className="inline-flex shrink-0" aria-hidden="true">{icon}</span>}
      {children}
    </span>
  );
}

export default Badge;
