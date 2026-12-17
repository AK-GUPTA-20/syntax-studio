import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

/**
 * Semantic Breadcrumbs navigation with aria-current="page" on the final crumb.
 */
export function Breadcrumbs({ items = [], className = '' }) {
  if (!items || items.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb" className={`text-xs sm:text-sm ${className}`}>
      <ol className="flex flex-wrap items-center gap-1.5 text-ink-muted">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5 min-w-0">
              {idx > 0 && (
                <ChevronRight className="w-3.5 h-3.5 text-ink-subtle shrink-0" aria-hidden="true" />
              )}
              {isLast ? (
                <span
                  aria-current="page"
                  className="font-medium text-ink truncate max-w-[240px] sm:max-w-xs"
                >
                  {item.label}
                </span>
              ) : item.to ? (
                <Link
                  viewTransition
                  to={item.to}
                  className="hover:text-emerald-700 dark:hover:text-[#E8A33D] transition-colors truncate max-w-[180px]"
                >
                  {item.label}
                </Link>
              ) : item.href ? (
                <a
                  href={item.href}
                  className="hover:text-emerald-700 dark:hover:text-[#E8A33D] transition-colors truncate max-w-[180px]"
                >
                  {item.label}
                </a>
              ) : (
                <span className="truncate max-w-[180px]">{item.label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export default Breadcrumbs;
