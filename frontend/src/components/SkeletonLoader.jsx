import React from 'react';

export function ProjectSkeleton() {
  return (
    <div className="rounded-2xl border border-border bg-surface p-6 space-y-4 shadow-card skeleton-shimmer">
      <div className="flex justify-between items-center">
        <div className="h-4 bg-canvas-subtle rounded-full w-1/4" />
        <div className="h-4 bg-canvas-subtle rounded-full w-12" />
      </div>
      <div className="h-44 bg-canvas-subtle rounded-xl" />
      <div className="h-6 bg-canvas-subtle rounded-lg w-3/4" />
      <div className="h-4 bg-canvas-subtle rounded w-full" />
      <div className="h-4 bg-canvas-subtle rounded w-5/6" />
      <div className="flex gap-2 pt-3">
        <div className="h-5 bg-canvas-subtle rounded-full w-14" />
        <div className="h-5 bg-canvas-subtle rounded-full w-16" />
        <div className="h-5 bg-canvas-subtle rounded-full w-12" />
      </div>
    </div>
  );
}

export function ServiceSkeleton() {
  return (
    <div className="rounded-2xl border border-border bg-surface p-6 space-y-4 shadow-card skeleton-shimmer">
      <div className="h-5 bg-canvas-subtle rounded-full w-12" />
      <div className="h-6 bg-canvas-subtle rounded-lg w-2/3" />
      <div className="h-4 bg-canvas-subtle rounded w-full" />
      <div className="h-4 bg-canvas-subtle rounded w-4/5" />
      <div className="space-y-2 pt-2">
        <div className="h-3 bg-canvas-subtle rounded w-3/4" />
        <div className="h-3 bg-canvas-subtle rounded w-2/3" />
      </div>
    </div>
  );
}

export function FaqSkeleton() {
  return (
    <div className="space-y-3">
      {[1, 2, 3, 4].map((i) => (
        <div
          key={i}
          className="rounded-2xl border border-border bg-surface p-5 sm:p-6 flex items-center justify-between shadow-card skeleton-shimmer"
        >
          <div className="flex items-center gap-3 w-3/4">
            <div className="w-5 h-5 rounded-full bg-canvas-subtle shrink-0" />
            <div className="h-5 bg-canvas-subtle rounded-lg w-5/6" />
          </div>
          <div className="w-4 h-4 rounded bg-canvas-subtle shrink-0" />
        </div>
      ))}
    </div>
  );
}

export function TierSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="rounded-2xl border border-border bg-surface p-7 sm:p-8 space-y-5 shadow-card skeleton-shimmer"
        >
          <div className="flex justify-between items-center">
            <div className="h-4 bg-canvas-subtle rounded-full w-20" />
            <div className="h-4 bg-canvas-subtle rounded-full w-24" />
          </div>
          <div className="h-6 bg-canvas-subtle rounded-lg w-3/4" />
          <div className="h-4 bg-canvas-subtle rounded w-full" />
          <div className="h-8 bg-canvas-subtle rounded-lg w-1/2" />
          <div className="space-y-2.5 pt-2">
            {[1, 2, 3, 4].map((j) => (
              <div key={j} className="h-4 bg-canvas-subtle rounded w-5/6" />
            ))}
          </div>
          <div className="h-10 bg-canvas-subtle rounded-xl w-full mt-4" />
        </div>
      ))}
    </div>
  );
}

export function TestimonialSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="rounded-2xl border border-border bg-surface p-6 sm:p-7 space-y-4 shadow-card skeleton-shimmer"
        >
          <div className="flex justify-between items-center">
            <div className="h-4 bg-canvas-subtle rounded-full w-20" />
          </div>
          <div className="h-4 bg-canvas-subtle rounded w-full" />
          <div className="h-4 bg-canvas-subtle rounded w-5/6" />
          <div className="h-4 bg-canvas-subtle rounded w-2/3" />
          <div className="pt-4 border-t border-border flex justify-between">
            <div className="h-4 bg-canvas-subtle rounded w-28" />
            <div className="h-3 bg-canvas-subtle rounded w-16" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function RoadmapSkeleton() {
  return (
    <div className="rounded-2xl border border-border bg-surface p-6 sm:p-10 space-y-6 shadow-card skeleton-shimmer">
      <div className="h-6 bg-canvas-subtle rounded-full w-48 mb-2" />
      <div className="h-8 bg-canvas-subtle rounded-lg w-2/3 mb-4" />
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 mb-6">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-16 bg-canvas-subtle rounded-xl" />
        ))}
      </div>
      <div className="h-44 bg-canvas-subtle rounded-xl" />
    </div>
  );
}

export function ComparisonSkeleton() {
  return (
    <div className="rounded-2xl border border-border bg-surface p-6 sm:p-10 space-y-6 shadow-card skeleton-shimmer">
      <div className="h-6 bg-canvas-subtle rounded-full w-36 mx-auto mb-2" />
      <div className="h-8 bg-canvas-subtle rounded-lg w-1/2 mx-auto mb-6" />
      <div className="space-y-3">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-12 bg-canvas-subtle rounded-xl" />
        ))}
      </div>
    </div>
  );
}

export function CaseStudyDetailSkeleton() {
  return (
    <div className="pt-[116px] sm:pt-28 pb-24 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
      <div className="h-4 w-44 rounded bg-canvas-subtle skeleton-shimmer" />
      <div className="space-y-4 pb-8 border-b border-border">
        <div className="flex gap-2">
          <div className="h-6 w-24 rounded-full bg-canvas-subtle skeleton-shimmer" />
          <div className="h-6 w-20 rounded-full bg-canvas-subtle skeleton-shimmer" />
        </div>
        <div className="h-12 w-3/4 rounded-xl bg-canvas-subtle skeleton-shimmer" />
        <div className="h-5 w-2/3 rounded-lg bg-canvas-subtle skeleton-shimmer" />
        <div className="h-64 sm:h-96 w-full rounded-2xl bg-canvas-subtle mt-4 skeleton-shimmer" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="h-44 rounded-2xl bg-canvas-subtle skeleton-shimmer" />
        <div className="h-44 rounded-2xl bg-canvas-subtle skeleton-shimmer" />
      </div>
    </div>
  );
}

export function ServiceDetailSkeleton() {
  return (
    <div className="pt-[116px] sm:pt-28 pb-24 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
      <div className="h-4 w-40 rounded bg-canvas-subtle skeleton-shimmer" />
      <div className="rounded-2xl border border-border bg-surface p-6 sm:p-10 space-y-4 shadow-card skeleton-shimmer">
        <div className="h-6 w-28 rounded-full bg-canvas-subtle" />
        <div className="h-10 w-2/3 rounded-xl bg-canvas-subtle" />
        <div className="h-4 w-full rounded bg-canvas-subtle" />
        <div className="h-4 w-5/6 rounded bg-canvas-subtle" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="h-56 rounded-2xl bg-canvas-subtle skeleton-shimmer" />
        <div className="h-56 rounded-2xl bg-canvas-subtle skeleton-shimmer" />
      </div>
    </div>
  );
}
