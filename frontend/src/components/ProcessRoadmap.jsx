import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Compass,
  FileCode2,
  Palette,
  Terminal,
  ShieldCheck,
  Rocket,
  CheckCircle2,
  Clock,
  Zap,
  Code,
  Layers,
  Cpu,
} from 'lucide-react';
import { RoadmapSkeleton } from './SkeletonLoader';
import { SNAPPY_SPRING, tabPanelVariants } from '../motion/variants';
import { Badge } from './ui';

const ICON_MAP = {
  Compass,
  FileCode2,
  Palette,
  Terminal,
  ShieldCheck,
  Rocket,
  CheckCircle2,
  Clock,
  Zap,
  Code,
  Layers,
  Cpu,
};

export default function ProcessRoadmap({ steps = [], loading = false }) {
  const [activeStep, setActiveStep] = useState(0);

  if (loading) {
    return <RoadmapSkeleton />;
  }

  if (!steps || steps.length === 0) {
    return null;
  }

  const safeIndex = Math.min(activeStep, steps.length - 1);
  const current = steps[safeIndex] || steps[0];
  const progressPercent = steps.length > 1 ? (safeIndex / (steps.length - 1)) * 100 : 100;

  return (
    <div className="rounded-3xl border border-border bg-surface p-6 sm:p-10 shadow-card relative overflow-hidden">
      {/* Subtle top glow accent */}
      <div
        aria-hidden="true"
        className="absolute -top-24 -right-24 w-72 h-72 bg-emerald-100/60 dark:bg-[#E8A33D]/10 rounded-full blur-3xl pointer-events-none"
      />

      <div className="max-w-2xl mb-10 relative z-10">
        <div className="mb-3">
          <Badge variant="amber" size="md" mono icon={<Clock size={13} />}>
            The Engineering Blueprint
          </Badge>
        </div>
        <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink mb-3 tracking-tight">
          How We Take Your Project From{' '}
          <span className="text-emerald-700 dark:text-[#E8A33D]">Idea to Production</span>
        </h2>
        <p className="text-sm text-ink-muted font-sans leading-relaxed">
          A disciplined, battle-tested {steps.length}-stage roadmap designed for transparency, speed, and zero wasted hours.
        </p>
      </div>

      {/* Animated SVG Workflow Connection Line (Desktop, theme-responsive via currentColor) */}
      <div className="hidden lg:block relative mb-3 px-8" aria-hidden="true">
        <svg viewBox="0 0 1000 18" className="w-full h-4 overflow-visible" preserveAspectRatio="none">
          <line
            x1="0"
            y1="9"
            x2="1000"
            y2="9"
            stroke="currentColor"
            className="text-border-strong"
            strokeWidth="2"
            strokeDasharray="6 6"
            data-gsap-draw="true"
          />
          <motion.line
            x1="0"
            y1="9"
            x2="1000"
            y2="9"
            stroke="currentColor"
            className="text-emerald-600 dark:text-[#E8A33D]"
            strokeWidth="2.5"
            strokeLinecap="round"
            initial={false}
            animate={{ pathLength: Math.max(0.06, progressPercent / 100) }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          />
        </svg>
      </div>

      {/* Step Navigation Bar */}
      <div
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 mb-8 relative z-10"
        role="tablist"
        aria-label="Engineering process stages"
      >
        {steps.map((st, idx) => {
          const Icon = (typeof st.icon === 'string' ? ICON_MAP[st.icon] : st.icon) || Terminal;
          const isActive = safeIndex === idx;
          const isCompleted = idx < safeIndex;
          const displayNum = st.num || `0${idx + 1}`;
          const displayTitle = st.title ? st.title.split(' ')[0] : `Stage ${idx + 1}`;

          return (
            <button
              key={st.num || idx}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveStep(idx)}
              className={`relative p-3.5 rounded-2xl border text-left transition-colors btn-micro ${
                isActive
                  ? 'border-emerald-300 dark:border-[#E8A33D]/60 text-ink shadow-card'
                  : isCompleted
                  ? 'bg-emerald-50/50 border-emerald-200 dark:bg-canvas-subtle dark:border-[#5FC8C8]/35 text-ink hover:border-emerald-300 dark:hover:border-[#5FC8C8]/60'
                  : 'bg-canvas-subtle/70 border-border text-ink-muted hover:border-border-strong hover:text-ink'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="roadmap-active-pill"
                  transition={SNAPPY_SPRING}
                  className="absolute inset-0 rounded-2xl bg-emerald-50 border border-emerald-300 dark:bg-[#E8A33D]/15 dark:border-[#E8A33D]/60 -z-0"
                />
              )}
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-2">
                  <span
                    className={`font-mono text-xs font-bold ${
                      isActive
                        ? 'text-emerald-800 dark:text-[#E8A33D]'
                        : isCompleted
                        ? 'text-teal-700 dark:text-[#5FC8C8]'
                        : 'text-ink-muted'
                    }`}
                  >
                    {displayNum}
                  </span>
                  <Icon
                    size={14}
                    className={
                      isActive
                        ? 'text-emerald-700 dark:text-[#E8A33D]'
                        : 'text-teal-700 dark:text-[#5FC8C8]'
                    }
                    aria-hidden="true"
                  />
                </div>
                <p className="font-display text-xs font-semibold truncate text-ink">{displayTitle}</p>
                {st.timeframe && (
                  <span className="text-[10px] font-mono text-ink-muted block truncate mt-0.5">
                    {st.timeframe}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Step Showcase */}
      <div className="rounded-2xl border border-border bg-canvas-subtle/70 p-6 sm:p-8 relative z-10 min-h-[220px]">
        <AnimatePresence mode="wait">
          <motion.div
            key={safeIndex}
            variants={tabPanelVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
          >
            {/* Left Summary */}
            <div className="lg:col-span-6 space-y-4">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-emerald-700 text-white dark:bg-[#E8A33D] dark:text-[#0B0F14] flex items-center justify-center font-display font-bold text-base shrink-0 shadow-emerald-sm dark:shadow-none">
                  {current.num || `0${safeIndex + 1}`}
                </span>
                <div>
                  {current.timeframe && (
                    <span className="font-mono text-xs text-emerald-700 dark:text-[#E8A33D] font-semibold block">
                      {current.timeframe}
                    </span>
                  )}
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-ink tracking-tight">
                    {current.title}
                  </h3>
                </div>
              </div>

              {current.tagline && (
                <p className="text-sm text-ink-muted font-sans leading-relaxed">{current.tagline}</p>
              )}

              {current.clientAction && (
                <div className="p-4 rounded-xl bg-surface border border-border text-xs font-mono">
                  <span className="text-emerald-800 dark:text-[#5FC8C8] block mb-1 font-semibold">
                    // Client Touchpoint:
                  </span>
                  <p className="text-ink-muted font-sans leading-relaxed">{current.clientAction}</p>
                </div>
              )}
            </div>

            {/* Right Deliverables Checklist */}
            {current.deliverables && current.deliverables.length > 0 && (
              <div className="lg:col-span-6 space-y-3">
                <p className="font-mono text-xs text-emerald-800 dark:text-[#6FCF97] uppercase tracking-wider font-semibold">
                  Stage Deliverables &amp; Outputs:
                </p>
                <div className="space-y-2.5">
                  {current.deliverables.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2.5 p-3 rounded-xl bg-surface border border-border text-xs font-mono text-ink shadow-sm"
                    >
                      <CheckCircle2
                        size={15}
                        className="text-emerald-600 dark:text-[#6FCF97] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
