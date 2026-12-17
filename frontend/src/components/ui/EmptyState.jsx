import React from 'react';
import { Link } from 'react-router-dom';
import { Inbox } from 'lucide-react';
import { Button } from './Button';

/**
 * Light & Green editorial EmptyState primitive for lists, tables, and search results.
 */
export function EmptyState({
  icon: Icon = Inbox,
  title = 'No items found',
  description = 'There is nothing to display here yet.',
  action = null,
  secondaryAction = null,
  compact = false,
  className = '',
  children,
}) {
  const renderAction = (act, variant) => {
    if (!act) return null;
    if (React.isValidElement(act)) return act;
    if (act.to) {
      return (
        <Button as={Link} to={act.to} variant={variant} size="sm">
          {act.label}
        </Button>
      );
    }
    return (
      <Button variant={variant} size="sm" onClick={act.onClick}>
        {act.label}
      </Button>
    );
  };

  return (
    <div
      className={[
        'rounded-2xl border border-border bg-surface text-center flex flex-col items-center justify-center',
        compact ? 'px-5 py-8' : 'px-6 py-12 sm:py-14',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div
        className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 dark:bg-[#5FC8C8]/15 dark:border-[#5FC8C8]/30 dark:text-[#5FC8C8] flex items-center justify-center mb-4"
        aria-hidden="true"
      >
        <Icon className="w-5 h-5" />
      </div>
      <h3 className="font-display text-base sm:text-lg font-semibold text-ink">{title}</h3>
      {description && (
        <p className="text-sm text-ink-muted max-w-md mt-1.5 leading-relaxed">{description}</p>
      )}
      {children}
      {(action || secondaryAction) && (
        <div className="flex flex-wrap items-center justify-center gap-2.5 mt-5">
          {renderAction(action, 'primary')}
          {renderAction(secondaryAction, 'outline')}
        </div>
      )}
    </div>
  );
}

export default EmptyState;
