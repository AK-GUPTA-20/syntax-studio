import React, { useState } from 'react';
import { Globe, Server, Database, ShieldCheck, Zap, Layers, Lock, Activity } from 'lucide-react';

const ARCH_NODES = [
  {
    id: 'edge',
    label: 'Edge Client',
    sub: 'React 19 + CDN',
    role: 'SSR-ready bundle, optimized assets, zero-CLS view transitions',
    protocol: 'HTTPS / TLS 1.3',
    icon: Globe,
    x: 82,
    y: 52,
  },
  {
    id: 'guard',
    label: 'OWASP Guard',
    sub: 'CSP + CSRF + Rate Limit',
    role: 'HttpOnly cookies, strict CORS, Zod schema input validation',
    protocol: 'Zero-Trust Middleware',
    icon: ShieldCheck,
    x: 258,
    y: 52,
  },
  {
    id: 'api',
    label: 'API Core',
    sub: 'Node.js + Express',
    role: 'Stateless REST handlers, structured audit logs, atomic writes',
    protocol: 'REST / JSON',
    icon: Server,
    x: 170,
    y: 132,
  },
  {
    id: 'cache',
    label: 'Cache Layer',
    sub: 'Redis / TTL',
    role: 'In-flight request deduplication & sub-millisecond reads',
    protocol: 'RESP / Memory',
    icon: Zap,
    x: 82,
    y: 212,
  },
  {
    id: 'data',
    label: 'Primary Store',
    sub: 'Firestore / SQL',
    role: 'Row-level security rules, indexed queries, audit trail',
    protocol: 'ACID / NoSQL',
    icon: Database,
    x: 258,
    y: 212,
  },
];

const CONNECTIONS = [
  { from: 'edge', to: 'guard', path: 'M 118 52 L 222 52' },
  { from: 'edge', to: 'api', path: 'M 98 76 Q 124 106 148 118' },
  { from: 'guard', to: 'api', path: 'M 242 76 Q 216 106 192 118' },
  { from: 'api', to: 'cache', path: 'M 148 148 Q 124 174 98 188' },
  { from: 'api', to: 'data', path: 'M 192 148 Q 216 174 242 188' },
  { from: 'cache', to: 'data', path: 'M 118 212 L 222 212' },
];

/**
 * Lightweight, interactive SVG + CSS system architecture topology diagram.
 * Supports both Light & Green and Dark (#0B0F14 / #121821 / #E8A33D / #5FC8C8) themes.
 */
export default function HeroArchitectureCanvas({ className = '' }) {
  const [activeId, setActiveId] = useState('api');
  const activeNode = ARCH_NODES.find((n) => n.id === activeId) || ARCH_NODES[2];
  const ActiveIcon = activeNode.icon;

  return (
    <div
      className={`rounded-3xl bg-surface border border-border shadow-elevated overflow-hidden ${className}`}
      role="region"
      aria-label="Interactive system architecture diagram"
    >
      <style>{`
        @keyframes ssDashFlow {
          to { stroke-dashoffset: -20; }
        }
        @media (prefers-reduced-motion: no-preference) {
          .ss-dash-flow { animation: ssDashFlow 1.6s linear infinite; }
        }
      `}</style>

      {/* Header */}
      <div className="flex items-center justify-between px-4 sm:px-5 py-3 border-b border-border bg-canvas-subtle/85">
        <div className="flex items-center gap-2">
          <span
            className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-[#6FCF97] motion-safe:animate-pulse"
            aria-hidden="true"
          />
          <span className="font-mono text-xs font-semibold text-ink tracking-tight">
            architecture.topology
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 dark:bg-[#5FC8C8]/15 dark:border-[#5FC8C8]/35 dark:text-[#5FC8C8] font-mono text-[10px] font-semibold">
          <Layers size={11} aria-hidden="true" />
          <span>Full-Stack Flow</span>
        </span>
      </div>

      {/* Interactive Diagram Canvas */}
      <div className="relative px-4 sm:px-5 pt-5 pb-4 dot-grid bg-canvas/70">
        <div className="relative w-full max-w-[380px] mx-auto aspect-[340/264]">
          {/* SVG Signal Connections */}
          <svg
            viewBox="0 0 340 264"
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            {CONNECTIONS.map((conn) => {
              const isLinked = conn.from === activeId || conn.to === activeId;
              return (
                <g key={`${conn.from}-${conn.to}`}>
                  <path
                    d={conn.path}
                    fill="none"
                    stroke="currentColor"
                    className={
                      isLinked
                        ? 'text-emerald-200 dark:text-[#5FC8C8]/30'
                        : 'text-border'
                    }
                    strokeWidth={isLinked ? '3.5' : '1.5'}
                    strokeLinecap="round"
                  />
                  <path
                    d={conn.path}
                    fill="none"
                    stroke="currentColor"
                    className={`${
                      isLinked
                        ? 'text-emerald-600 dark:text-[#E8A33D] ss-dash-flow'
                        : 'text-border-strong'
                    }`}
                    strokeWidth={isLinked ? '2' : '1'}
                    strokeDasharray={isLinked ? '5 5' : '3 5'}
                    strokeLinecap="round"
                  />
                </g>
              );
            })}
          </svg>

          {/* Interactive Layer Nodes */}
          {ARCH_NODES.map((node) => {
            const Icon = node.icon;
            const isSelected = node.id === activeId;
            return (
              <button
                key={node.id}
                type="button"
                onClick={() => setActiveId(node.id)}
                onMouseEnter={() => setActiveId(node.id)}
                aria-pressed={isSelected}
                style={{
                  left: `${(node.x / 340) * 100}%`,
                  top: `${(node.y / 264) * 100}%`,
                }}
                className={`-translate-x-1/2 -translate-y-1/2 absolute group flex items-center gap-2 px-3 py-2 rounded-xl border text-left transition-all duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-[#E8A33D] ${
                  isSelected
                    ? 'bg-emerald-700 text-white border-emerald-800 shadow-emerald-md dark:bg-[#E8A33D] dark:text-[#0B0F14] dark:border-[#E8A33D] dark:shadow-glow-amber scale-[1.04] z-20'
                    : 'bg-surface/95 text-ink border-border hover:border-emerald-300 dark:hover:border-[#5FC8C8]/60 shadow-card z-10'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                    isSelected
                      ? 'bg-white/15 text-white dark:bg-[#0B0F14]/15 dark:text-[#0B0F14]'
                      : 'bg-emerald-50 border border-emerald-200 text-emerald-700 dark:bg-[#1A2230] dark:border-[#26303F] dark:text-[#5FC8C8]'
                  }`}
                >
                  <Icon size={13} strokeWidth={1.9} aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block font-display text-[11px] font-semibold leading-tight whitespace-nowrap">
                    {node.label}
                  </span>
                  <span
                    className={`block font-mono text-[9px] leading-tight whitespace-nowrap ${
                      isSelected
                        ? 'text-emerald-100 dark:text-[#0B0F14]/80'
                        : 'text-ink-subtle'
                    }`}
                  >
                    {node.sub}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Layer Inspector Footer */}
      <div className="px-4 sm:px-5 py-4 border-t border-border bg-surface space-y-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 dark:bg-[#E8A33D]/15 dark:border-[#E8A33D]/35 dark:text-[#E8A33D] flex items-center justify-center shrink-0 mt-0.5">
            <ActiveIcon size={15} aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="font-display text-sm font-bold text-ink">{activeNode.label}</span>
              <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-canvas-subtle border border-border text-emerald-800 dark:text-[#5FC8C8] font-medium">
                {activeNode.protocol}
              </span>
            </div>
            <p className="text-xs text-ink-muted leading-relaxed mt-1">{activeNode.role}</p>
          </div>
        </div>

        <div className="pt-2.5 border-t border-border/70 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-ink-muted">
          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-[#6FCF97] font-medium">
            <Lock size={11} aria-hidden="true" /> Zero-Trust Boundaries
          </span>
          <span className="inline-flex items-center gap-1 text-teal-700 dark:text-[#5FC8C8] font-medium">
            <Activity size={11} aria-hidden="true" /> Click nodes to inspect
          </span>
        </div>
      </div>
    </div>
  );
}
