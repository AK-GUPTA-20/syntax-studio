import React, { forwardRef } from 'react';

const CARD_VARIANTS = {
  default: 'bg-surface border border-border shadow-card',
  elevated: 'bg-surface border border-border shadow-elevated',
  subtle: 'bg-canvas-subtle border border-border',
  mint: 'bg-emerald-50/70 border border-emerald-200 dark:bg-[#1A2230] dark:border-[#E8A33D]/35',
  interactive:
    'bg-surface border border-border shadow-card hover:border-emerald-300 dark:hover:border-[#5FC8C8]/50 hover:shadow-card-hover transition-all duration-200',
};

/**
 * Crisp white editorial Card container and structural subcomponents.
 */
export const Card = forwardRef(function Card(
  { as: Component = 'div', variant = 'default', padding = 'none', className = '', children, ...rest },
  ref
) {
  const paddingClasses = {
    none: '',
    sm: 'p-4',
    md: 'p-5 sm:p-6',
    lg: 'p-6 sm:p-8',
  };

  return (
    <Component
      ref={ref}
      className={[
        'rounded-2xl',
        CARD_VARIANTS[variant] || CARD_VARIANTS.default,
        paddingClasses[padding] || '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {children}
    </Component>
  );
});

export function CardHeader({ className = '', children, ...rest }) {
  return (
    <div className={`px-5 py-4 sm:px-6 sm:py-5 border-b border-border ${className}`} {...rest}>
      {children}
    </div>
  );
}

export function CardTitle({ as: Component = 'h3', className = '', children, ...rest }) {
  return (
    <Component
      className={`font-display text-base sm:text-lg font-semibold text-ink tracking-tight ${className}`}
      {...rest}
    >
      {children}
    </Component>
  );
}

export function CardDescription({ className = '', children, ...rest }) {
  return (
    <p className={`text-sm text-ink-muted mt-1 leading-relaxed ${className}`} {...rest}>
      {children}
    </p>
  );
}

export function CardContent({ className = '', children, ...rest }) {
  return (
    <div className={`p-5 sm:p-6 ${className}`} {...rest}>
      {children}
    </div>
  );
}

export function CardFooter({ className = '', children, ...rest }) {
  return (
    <div
      className={`px-5 py-3.5 sm:px-6 border-t border-border bg-canvas-subtle/60 rounded-b-2xl flex items-center justify-between gap-3 ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}

export default Card;
