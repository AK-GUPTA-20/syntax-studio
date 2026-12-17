import React from 'react';

/**
 * Light-theme Skeleton loading primitives with compositor-only shimmer.
 */
export function Skeleton({ className = '', rounded = 'rounded-lg', ...rest }) {
  return (
    <div
      aria-hidden="true"
      className={`bg-canvas-subtle border border-border/60 skeleton-shimmer ${rounded} ${className}`}
      {...rest}
    />
  );
}

export function SkeletonText({ lines = 3, className = '' }) {
  return (
    <div aria-hidden="true" className={`space-y-2.5 ${className}`}>
      {Array.from({ length: lines }).map((_, idx) => (
        <Skeleton
          key={idx}
          className={`h-3.5 ${idx === lines - 1 ? 'w-2/3' : 'w-full'}`}
        />
      ))}
    </div>
  );
}

export function SkeletonCard({ className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-2xl border border-border bg-surface p-5 sm:p-6 space-y-4 ${className}`}
    >
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-5 w-24 rounded-full" />
        <Skeleton className="h-4 w-12" />
      </div>
      <Skeleton className="h-40 w-full rounded-xl" />
      <Skeleton className="h-5 w-3/4" />
      <SkeletonText lines={2} />
    </div>
  );
}

export function SkeletonTable({ rows = 5, className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-2xl border border-border bg-surface p-5 space-y-3 ${className}`}
    >
      <Skeleton className="h-10 w-full rounded-xl" />
      {Array.from({ length: rows }).map((_, idx) => (
        <Skeleton key={idx} className="h-12 w-full rounded-xl" />
      ))}
    </div>
  );
}

export default Skeleton;
