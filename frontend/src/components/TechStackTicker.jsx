import React, { useState } from 'react';
import {
  Code2,
  Cpu,
  Database,
  Layers,
  Zap,
  ShieldCheck,
  Server,
  Terminal,
  Activity,
  Globe,
  Sparkles,
  Pause,
  Play,
} from 'lucide-react';

const TECH_ITEMS = [
  { name: 'React 19', tag: 'UI Library', color: 'text-emerald-700 dark:text-[#5FC8C8]', icon: Code2 },
  { name: 'TypeScript', tag: 'Type-Safe', color: 'text-teal-700 dark:text-[#5FC8C8]', icon: Terminal },
  { name: 'Next.js', tag: 'SSR & Edge', color: 'text-ink', icon: Globe },
  { name: 'Node.js & Express', tag: 'High-perf APIs', color: 'text-emerald-700 dark:text-[#6FCF97]', icon: Server },
  { name: 'PostgreSQL', tag: 'Relational DB', color: 'text-teal-700 dark:text-[#5FC8C8]', icon: Database },
  { name: 'Firebase Cloud', tag: 'Auth & NoSQL', color: 'text-amber-700 dark:text-[#E8A33D]', icon: Zap },
  { name: 'Tailwind CSS', tag: 'Design System', color: 'text-emerald-700 dark:text-[#5FC8C8]', icon: Layers },
  { name: 'Redis', tag: 'Low-Latency Cache', color: 'text-red-700 dark:text-[#EF6E6E]', icon: Cpu },
  { name: 'Docker', tag: 'Containerization', color: 'text-teal-700 dark:text-[#5FC8C8]', icon: Server },
  { name: 'OWASP Top 10', tag: '25/25 Hardened', color: 'text-emerald-700 dark:text-[#6FCF97]', icon: ShieldCheck },
  { name: 'ImageKit CDN', tag: 'Asset Optimization', color: 'text-amber-700 dark:text-[#E8A33D]', icon: Sparkles },
  { name: 'WebSockets', tag: 'Realtime Sync', color: 'text-teal-700 dark:text-[#5FC8C8]', icon: Activity },
];

export default function TechStackTicker() {
  const [paused, setPaused] = useState(false);

  return (
    <section
      aria-label="Core engineering technology stack"
      className="w-full border-y border-border bg-surface/95 py-4 overflow-hidden relative"
    >
      {/* WCAG 2.2.2 Pause / Play control for continuous auto-scrolling marquee */}
      <button
        type="button"
        onClick={() => setPaused((prev) => !prev)}
        aria-label={paused ? 'Play technology stack marquee' : 'Pause technology stack marquee'}
        className="hidden motion-safe:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface border border-border text-[10px] font-mono text-ink-muted hover:text-ink hover:border-emerald-300 dark:hover:border-[#5FC8C8]/60 transition-colors absolute right-3 top-1/2 -translate-y-1/2 z-20 shadow-sm btn-micro"
      >
        {paused ? (
          <Play size={11} strokeWidth={1.75} aria-hidden="true" />
        ) : (
          <Pause size={11} strokeWidth={1.75} aria-hidden="true" />
        )}
        <span>{paused ? 'Play' : 'Pause'}</span>
      </button>

      {/* Edge Gradients for smooth theme-aware fade */}
      <div className="hidden motion-safe:block absolute left-0 top-0 bottom-0 w-16 sm:w-28 bg-gradient-to-r from-surface to-transparent z-10 pointer-events-none" />
      <div className="hidden motion-safe:block absolute right-0 top-0 bottom-0 w-20 sm:w-32 bg-gradient-to-l from-surface to-transparent z-10 pointer-events-none" />

      {/* Marquee Track (wraps statically when prefers-reduced-motion: reduce) */}
      <div
        data-paused={paused ? 'true' : 'false'}
        className="animate-marquee flex items-center gap-3.5 px-4 sm:px-0 justify-center motion-safe:justify-start"
      >
        {TECH_ITEMS.map((item) => {
          const IconComponent = item.icon;
          return (
            <div
              key={item.name}
              className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl bg-canvas-subtle border border-border hover:border-emerald-300 dark:hover:border-[#5FC8C8]/45 transition-colors text-xs font-mono shrink-0"
            >
              <IconComponent size={14} strokeWidth={1.75} aria-hidden="true" className={item.color} />
              <span className="font-semibold text-ink">{item.name}</span>
              <span className="text-[10px] text-ink-muted bg-surface px-2 py-0.5 rounded-full border border-border">
                {item.tag}
              </span>
            </div>
          );
        })}

        {/* Visual loop clone hidden from assistive technology and reduced-motion views */}
        {TECH_ITEMS.map((item, index) => {
          const IconComponent = item.icon;
          return (
            <div
              key={`clone-${item.name}-${index}`}
              aria-hidden="true"
              className="hidden motion-safe:inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl bg-canvas-subtle border border-border hover:border-emerald-300 dark:hover:border-[#5FC8C8]/45 transition-colors text-xs font-mono shrink-0"
            >
              <IconComponent size={14} strokeWidth={1.75} aria-hidden="true" className={item.color} />
              <span className="font-semibold text-ink">{item.name}</span>
              <span className="text-[10px] text-ink-muted bg-surface px-2 py-0.5 rounded-full border border-border">
                {item.tag}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
