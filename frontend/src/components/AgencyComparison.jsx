import React from 'react';
import { Check, X, Shield, Award } from 'lucide-react';
import { ComparisonSkeleton } from './SkeletonLoader';
import { Badge } from './ui';

export default function AgencyComparison({ comparisons = [], loading = false }) {
  if (loading) {
    return <ComparisonSkeleton />;
  }

  if (!comparisons || comparisons.length === 0) {
    return null;
  }

  return (
    <div className="rounded-3xl border border-border bg-surface p-6 sm:p-10 shadow-card relative overflow-hidden">
      <div className="max-w-3xl mx-auto text-center mb-10">
        <div className="mb-3">
          <Badge variant="emerald" size="md" mono icon={<Award size={13} />}>
            The Studio Advantage
          </Badge>
        </div>
        <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink mb-3 tracking-tight">
          Why Ambitious Founders Choose{' '}
          <span className="text-emerald-700 dark:text-[#E8A33D]">Syntax Studio</span>
        </h2>
        <p className="text-sm text-ink-muted max-w-xl mx-auto font-sans leading-relaxed">
          We stripped out the agency bureaucracy, junior outsourcing, and template bloat to give you pure engineering excellence.
        </p>
      </div>

      {/* Desktop Comparison Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border">
              <th className="py-4 px-4 font-mono text-xs text-ink-muted uppercase tracking-wider w-1/4">
                Comparison Factor
              </th>
              <th className="py-4 px-5 font-mono text-xs uppercase tracking-wider text-emerald-900 bg-emerald-50/80 border-x border-t border-emerald-200 dark:text-[#E8A33D] dark:bg-[#E8A33D]/10 dark:border-[#E8A33D]/35 rounded-t-2xl w-1/3">
                <div className="flex items-center gap-2 font-bold text-sm">
                  <span className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-[#E8A33D] motion-safe:animate-pulse" aria-hidden="true" />
                  <span>Syntax Studio</span>
                </div>
              </th>
              <th className="py-4 px-4 font-mono text-xs text-ink-muted uppercase tracking-wider w-1/4">
                Traditional Big Agencies
              </th>
              <th className="py-4 px-4 font-mono text-xs text-ink-muted uppercase tracking-wider w-1/6">
                Freelance Platforms
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-xs font-mono">
            {comparisons.map((row, i) => (
              <tr key={i} className="hover:bg-canvas-subtle/60 transition-colors">
                <td className="py-4 px-4 font-semibold text-ink">{row.feature}</td>
                <td className="py-4 px-5 font-semibold text-ink bg-emerald-50/60 border-x border-emerald-200 dark:bg-[#E8A33D]/10 dark:border-[#E8A33D]/35">
                  <div className="flex items-start gap-2">
                    <Check size={15} className="text-emerald-700 dark:text-[#6FCF97] shrink-0 mt-0.5" aria-hidden="true" />
                    <span className="text-ink">{row.syntax}</span>
                  </div>
                </td>
                <td className="py-4 px-4 text-ink-muted">
                  <div className="flex items-start gap-2">
                    <X size={14} className="text-red-600 dark:text-[#EF6E6E] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{row.bigAgency}</span>
                  </div>
                </td>
                <td className="py-4 px-4 text-ink-muted">
                  <div className="flex items-start gap-2">
                    <X size={14} className="text-red-600 dark:text-[#EF6E6E] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{row.freelancers}</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Card Fallback (zero horizontal overflow) */}
      <div className="md:hidden space-y-3">
        {comparisons.map((row, i) => (
          <div
            key={i}
            className="rounded-2xl border border-border bg-canvas-subtle/50 p-4 space-y-3"
          >
            <h3 className="font-display text-sm font-bold text-ink">{row.feature}</h3>

            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 dark:bg-[#E8A33D]/10 dark:border-[#E8A33D]/35">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider font-bold text-emerald-800 dark:text-[#E8A33D] mb-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-[#E8A33D]" aria-hidden="true" />
                <span>Syntax Studio</span>
              </div>
              <div className="flex items-start gap-2 text-xs font-mono font-semibold text-ink">
                <Check size={14} className="text-emerald-700 dark:text-[#6FCF97] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{row.syntax}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 text-xs font-mono">
              <div className="p-2.5 rounded-xl bg-surface border border-border">
                <span className="block text-[10px] uppercase tracking-wider text-ink-subtle mb-0.5">
                  Traditional Big Agencies
                </span>
                <div className="flex items-start gap-1.5 text-ink-muted">
                  <X size={13} className="text-red-600 dark:text-[#EF6E6E] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{row.bigAgency}</span>
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-surface border border-border">
                <span className="block text-[10px] uppercase tracking-wider text-ink-subtle mb-0.5">
                  Freelance Platforms
                </span>
                <div className="flex items-start gap-1.5 text-ink-muted">
                  <X size={13} className="text-red-600 dark:text-[#EF6E6E] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{row.freelancers}</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Footnote Trust Callout */}
      <div className="mt-8 pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-ink-muted">
        <div className="flex items-center gap-2">
          <Shield size={14} className="text-emerald-700 dark:text-[#5FC8C8] shrink-0" aria-hidden="true" />
          <span>Every build is protected by our standard 14-day post-launch warranty.</span>
        </div>
        <div className="flex items-center gap-1.5 text-ink font-semibold">
          <span className="text-emerald-700 dark:text-[#E8A33D]">100%</span> Client Satisfaction &amp; Direct Communication SLA
        </div>
      </div>
    </div>
  );
}
