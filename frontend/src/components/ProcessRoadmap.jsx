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
    <div className="rounded-2xl border border-border bg-surface p-6 sm:p-10 shadow-2xl relative overflow-hidden">
      {/* Subtle top aurora accent */}
      <div
        aria-hidden="true"
        className="absolute -top-24 -right-24 w-72 h-72 bg-amber/8 rounded-full blur-3xl pointer-events-none"
      />

      <div className="max-w-2xl mb-10 relative z-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-amber/30 bg-amber/10 text-amber font-mono text-xs mb-3">
          <Clock size={13} />
          <span>The Engineering Blueprint</span>
        </div>
        <h2 className="font-display text-3xl sm:text-4xl font-bold text-text mb-3">
          How We Take Your Project From <span className="text-amber">Idea to Production</span>
        </h2>
        <p className="text-sm text-muted font-sans">
          A disciplined, battle-tested {steps.length}-stage roadmap designed for transparency, speed, and zero wasted hours.
        </p>
      </div>

      {/* Animated SVG Workflow Connection Line (Desktop) */}
      <div className="hidden lg:block relative mb-3 px-8" aria-hidden="true">
        <svg viewBox="0 0 1000 18" className="w-full h-4 overflow-visible" preserveAspectRatio="none">
          <line
            x1="0"
            y1="9"
            x2="1000"
            y2="9"
            stroke="#26303F"
            strokeWidth="2"
            strokeDasharray="6 6"
            data-gsap-draw="true"
          />
          <motion.line
            x1="0"
            y1="9"
            x2="1000"
            y2="9"
            stroke="#E8A33D"
            strokeWidth="2.5"
            strokeLinecap="round"
            initial={false}
            animate={{ pathLength: Math.max(0.06, progressPercent / 100) }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          />
        </svg>
      </div>

      {/* Step Navigation Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 mb-8 relative z-10" role="tablist" aria-label="Engineering process stages">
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
              className={`relative p-3.5 rounded-xl border text-left transition-colors btn-micro ${
                isActive
                  ? 'border-amber/70 text-text'
                  : isCompleted
                  ? 'bg-surface2/60 border-cyan/30 text-text hover:border-cyan/60'
                  : 'bg-surface2/40 border-border text-muted hover:border-border/80 hover:text-text'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="roadmap-active-pill"
                  transition={SNAPPY_SPRING}
                  className="absolute inset-0 rounded-xl bg-amber/12 border border-amber/60 shadow-glow-amber/15 -z-0"
                />
              )}
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-2">
                  <span
                    className={`font-mono text-xs font-bold ${
                      isActive ? 'text-amber' : isCompleted ? 'text-cyan' : 'text-muted'
                    }`}
                  >
                    {displayNum}
                  </span>
                  <Icon size={14} className={isActive ? 'text-amber' : 'text-cyan'} />
                </div>
                <p className="font-display text-xs font-semibold truncate text-text">{displayTitle}</p>
                {st.timeframe && (
                  <span className="text-[10px] font-mono text-muted block truncate mt-0.5">{st.timeframe}</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Step Showcase */}
      <div className="rounded-xl border border-border/80 bg-surface2/60 p-6 sm:p-8 relative z-10 min-h-[220px]">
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
                <span className="w-10 h-10 rounded-xl bg-amber/10 border border-amber/30 text-amber flex items-center justify-center font-display font-bold text-base shrink-0">
                  {current.num || `0${safeIndex + 1}`}
                </span>
                <div>
                  {current.timeframe && (
                    <span className="font-mono text-xs text-amber font-semibold block">{current.timeframe}</span>
                  )}
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-text">{current.title}</h3>
                </div>
              </div>

              {current.tagline && (
                <p className="text-sm text-text/90 font-sans leading-relaxed">{current.tagline}</p>
              )}

              {current.clientAction && (
                <div className="p-4 rounded-lg bg-surface border border-border/80 text-xs font-mono">
                  <span className="text-cyan block mb-1 font-semibold">// Client Touchpoint:</span>
                  <p className="text-muted font-sans">{current.clientAction}</p>
                </div>
              )}
            </div>

            {/* Right Deliverables Checklist */}
            {current.deliverables && current.deliverables.length > 0 && (
              <div className="lg:col-span-6 space-y-3">
                <p className="font-mono text-xs text-green uppercase tracking-wider font-semibold">
                  Stage Deliverables &amp; Outputs:
                </p>
                <div className="space-y-2.5">
                  {current.deliverables.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2.5 p-3 rounded-lg bg-surface border border-border/60 text-xs font-mono text-text"
                    >
                      <CheckCircle2 size={15} className="text-green shrink-0 mt-0.5" />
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
