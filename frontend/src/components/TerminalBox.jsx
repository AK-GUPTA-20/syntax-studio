import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Copy, Check } from 'lucide-react';
import { SpotlightCard } from './MotionPrimitives';
import { SNAPPY_SPRING, STUDIO_EASE } from '../motion/variants';

export default function TerminalBox({ settings }) {
  const [activeTab, setActiveTab] = useState('studio');
  const [copied, setCopied] = useState(false);

  const agencyName = settings?.companyName || 'Syntax Studio';
  const founders = settings?.founders || ['Akshat Gupta', 'Vasu Singhal'];
  const location = settings?.location || 'Remote / Uttar Pradesh, India';
  const status = settings?.heroAnnouncement || 'Accepting new client contracts';
  const dsaCount = settings?.stats?.[0]?.value ? `${settings.stats[0].value} problems` : '850+ problems';
  const stack =
    settings?.technologies && settings.technologies.length > 0
      ? settings.technologies.slice(0, 5).map((t) => t.name)
      : ['React', 'Node.js', 'Express', 'Firebase', 'PostgreSQL'];

  const teamList =
    settings?.terminalTeamOutput ||
    (settings?.founders && settings.founders.length > 0
      ? settings.founders
          .map(
            (f) =>
              `drwxr-xr-x  ${f.toLowerCase().replace(/\s+/g, '-')}  Co-Founder & Core Software Engineer (${
                settings?.academicCenters || 'CSE & IT'
              })`
          )
          .join('\n')
      : `drwxr-xr-x  akshat-gupta  Lead Backend Architect (Galgotias CSE, 8.9 CGPA, 400+ DSA)\ndrwxr-xr-x  vasu-singhal  Lead Full-Stack / UI-UX (ABES IT, 8.1 CGPA, 1650+ LeetCode)`);

  const outputs = {
    studio: `~ cat studio.json
{
  "agency": "${agencyName}",
  "founders": ${JSON.stringify(founders)},
  "focus": "${settings?.tagline || 'Full-Stack Development & Distributed Systems'}",
  "headquarters": "${location}",
  "status": "${status}",
  "dsa_solved_aggregate": "${dsaCount}",
  "architecture_stack": ${JSON.stringify(stack)}
}`,
    status: `~ git status
On branch production
Your branch is up to date with 'origin/main'.

Changes to be committed:
  modified:   services/high-concurrency-api.js
  modified:   frontend/src/pages/HomePage.jsx
  added:      deployments/cloud-firestore-rules

Recent commits:
  * 4a9f1b2 (HEAD -> main) feat: zero-latency caching via Redis pipeline
  * 8c2d9e0 feat: atomic double-entry ledger verification engine`,
    team: `~ ls -la founders/
${teamList}`,
    security: `~ syntax --audit-security
[SECURITY AUDIT COMPLIANCE: 25/25 PASSED]
  ✔ SQL & NoSQL Injection Defenses: ACTIVE
  ✔ Server-Side XSS & Content-Security-Policy: ACTIVE
  ✔ Anti-CSRF Token & Header Validation: ACTIVE
  ✔ Broken Object-Level Auth (BOLA/IDOR): BLOCKED
  ✔ Brute-Force Rate Limiting (5-attempt lockout): ACTIVE
  ✔ JWT Signing (HS256 with 2h expiration): ENFORCED
  ✔ Password Hashing (Bcrypt 12 Salt Rounds): ENFORCED
  ✔ ImageKit Magic-Byte Header Verification: ACTIVE
  ✔ SSRF Outbound IP Range Blocker: ACTIVE
  ✔ Row-Level Security (Cloud Firestore RLS): ENFORCED
  ✔ Realtime Security Audit Logging: ACTIVE`,
  };

  const copyText = () => {
    navigator.clipboard.writeText(outputs[activeTab]);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <SpotlightCard
      accent="amber"
      className="rounded-xl glass-2 shadow-2xl shadow-black/60 font-mono text-xs overflow-hidden"
    >
      {/* Top Bar with Terminal Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2.5 sm:py-3 border-b border-border/80 bg-surface2/75">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-[#FF5F56]/80 shrink-0" />
          <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-[#FFBD2E]/80 shrink-0" />
          <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-[#27C93F]/80 shrink-0" />
          <span className="text-muted ml-1 sm:ml-2 text-[11px] truncate">syntax@agency: ~/studio</span>
        </div>

        {/* Tab switchers */}
        <div className="flex flex-wrap items-center gap-1 min-w-0 max-w-full" role="tablist" aria-label="Terminal views">
          {['studio', 'status', 'team', 'security'].map((tab) => {
            const isSelected = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveTab(tab)}
                className={`relative px-2 py-1 rounded text-[10px] sm:text-[11px] transition-colors shrink-0 ${
                  isSelected ? 'text-amber font-semibold' : 'text-muted hover:text-text'
                }`}
              >
                {isSelected && (
                  <motion.span
                    layoutId="terminal-tab-bg"
                    transition={SNAPPY_SPRING}
                    className="absolute inset-0 rounded bg-amber/15 border border-amber/35"
                  />
                )}
                <span className="relative z-10">{tab}.sh</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={copyText}
            className="relative p-1.5 rounded text-muted hover:text-text ml-1 shrink-0 btn-micro"
            title={copied ? 'Copied!' : 'Copy command output'}
            aria-label={copied ? 'Copied command output' : 'Copy command output'}
          >
            {copied ? (
              <Check size={13} strokeWidth={2} aria-hidden="true" className="text-green" />
            ) : (
              <Copy size={13} strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Terminal Content Screen */}
      <div className="p-5 sm:p-6 bg-ink/90 min-h-[215px] overflow-x-auto text-[12px] sm:text-[13px] leading-relaxed">
        <AnimatePresence mode="wait">
          <motion.pre
            key={activeTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2, ease: STUDIO_EASE }}
            className="text-text/90 whitespace-pre-wrap font-mono"
          >
            {outputs[activeTab].split('\n').map((line, idx) => {
              if (line.startsWith('~')) {
                return (
                  <div key={idx} className="text-amber font-semibold pb-1">
                    <span className="text-cyan">➜ </span>
                    {line}
                  </div>
                );
              }
              if (line.includes('"agency"') || line.includes('"status"')) {
                return (
                  <div key={idx} className="text-green">
                    {line}
                  </div>
                );
              }
              if (line.includes('"founders"') || line.includes('"architecture_stack"')) {
                return (
                  <div key={idx} className="text-cyan">
                    {line}
                  </div>
                );
              }
              return (
                <div key={idx} className="text-text/80">
                  {line}
                </div>
              );
            })}
          </motion.pre>
        </AnimatePresence>
        <div className="mt-2 flex items-center gap-1.5 text-muted">
          <span className="text-amber">➜</span>
          <span>~</span>
          <span className="w-2 h-4 bg-amber cursor-blink" />
        </div>
      </div>
    </SpotlightCard>
  );
}
