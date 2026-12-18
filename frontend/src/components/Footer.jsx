import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Terminal, Github, Linkedin, Mail, ArrowUpRight, Zap } from 'lucide-react';
import { getSettings, getTeam } from '../api/client';
import { SafeExternalLink } from '../utils/security';

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const [settings, setSettings] = useState(null);
  const [team, setTeam] = useState([]);

  useEffect(() => {
    Promise.all([
      getSettings().catch(() => null),
      getTeam().catch(() => []),
    ]).then(([settData, teamData]) => {
      setSettings(settData);
      setTeam(teamData || []);
    });
  }, []);

  const foundersName =
    settings?.founders && settings.founders.length > 0
      ? settings.founders.join(' & ')
      : team.length > 0
      ? team.map((m) => m.name).join(' & ')
      : 'Akshat Gupta & Vasu Singhal';

  return (
    <footer className="border-t border-border bg-surface dark:bg-[#0B0F14] relative z-10 pt-16 pb-12 overflow-x-clip">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-border">
          {/* Brand info */}
          <div className="lg:col-span-2 space-y-4">
            <Link viewTransition to="/" className="inline-flex items-center gap-2.5 text-base">
              <div className="w-8 h-8 rounded-xl bg-emerald-700 border border-emerald-800 text-white dark:bg-[#1A2230] dark:border-[#26303F] dark:text-[#E8A33D] flex items-center justify-center shadow-emerald-sm dark:shadow-none">
                <Terminal size={16} strokeWidth={1.9} aria-hidden="true" />
              </div>
              <span className="font-display font-bold text-xl text-ink tracking-tight">
                {settings?.companyName || (
                  <>
                    syntax<span className="text-emerald-700 dark:text-[#E8A33D]">.studio</span>
                  </>
                )}
              </span>
            </Link>
            <p className="text-sm text-ink-muted leading-relaxed max-w-sm">
              {settings?.subtagline ||
                'A 2-person digital studio engineering modern, fast, full-stack websites, scalable REST APIs, and high-conversion digital experiences.'}
            </p>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-[#6FCF97]/30 dark:bg-[#6FCF97]/10 dark:text-[#6FCF97] font-mono text-xs font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-[#6FCF97] motion-safe:animate-pulse" aria-hidden="true" />
              <span>{settings?.heroAnnouncement || 'Available for new projects & retainers'}</span>
            </div>
          </div>

          {/* Navigation Links */}
          <div className="space-y-3 text-xs">
            <p className="font-mono text-emerald-800 dark:text-[#E8A33D] font-semibold uppercase tracking-wider">
              Studio
            </p>
            <ul className="space-y-1 text-ink-muted font-medium">
              <li>
                <Link viewTransition to="/projects" className="inline-flex items-center min-h-[28px] py-0.5 hover:text-emerald-700 dark:hover:text-[#5FC8C8] transition-colors">
                  Work &amp; Case Studies
                </Link>
              </li>
              <li>
                <Link viewTransition to="/services" className="inline-flex items-center min-h-[28px] py-0.5 hover:text-emerald-700 dark:hover:text-[#5FC8C8] transition-colors">
                  Services Offered
                </Link>
              </li>
              <li>
                <Link
                  viewTransition
                  to="/services#estimator"
                  className="inline-flex items-center gap-1.5 min-h-[28px] py-0.5 hover:text-emerald-700 dark:hover:text-[#E8A33D] transition-colors font-semibold text-ink"
                >
                  <span>Scope Estimator</span>
                  <Zap size={12} strokeWidth={1.75} aria-hidden="true" className="text-emerald-600 dark:text-[#E8A33D]" />
                </Link>
              </li>
              <li>
                <Link viewTransition to="/blog" className="inline-flex items-center min-h-[28px] py-0.5 hover:text-emerald-700 dark:hover:text-[#5FC8C8] transition-colors">
                  Tech Dispatches &amp; Blog
                </Link>
              </li>
              <li>
                <Link viewTransition to="/about" className="inline-flex items-center min-h-[28px] py-0.5 hover:text-emerald-700 dark:hover:text-[#5FC8C8] transition-colors">
                  About Our Studio
                </Link>
              </li>
              <li>
                <Link viewTransition to="/team" className="inline-flex items-center min-h-[28px] py-0.5 hover:text-emerald-700 dark:hover:text-[#5FC8C8] transition-colors">
                  The Founders
                </Link>
              </li>
              <li>
                <Link viewTransition to="/contact" className="inline-flex items-center min-h-[28px] py-0.5 hover:text-emerald-700 dark:hover:text-[#5FC8C8] transition-colors">
                  Start a Project
                </Link>
              </li>
              <li>
                <Link viewTransition to="/terms" className="inline-flex items-center min-h-[28px] py-0.5 hover:text-emerald-700 dark:hover:text-[#5FC8C8] transition-colors">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link viewTransition to="/privacy" className="inline-flex items-center min-h-[28px] py-0.5 hover:text-emerald-700 dark:hover:text-[#5FC8C8] transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link viewTransition to="/admin" className="inline-flex items-center min-h-[28px] py-0.5 hover:text-emerald-700 dark:hover:text-[#5FC8C8] transition-colors">
                  Admin Console
                </Link>
              </li>
            </ul>
          </div>

          {/* Dynamic Founder Columns from Team collection */}
          {team.slice(0, 2).map((founder, idx) => {
            const isFirst = idx === 0;
            const accentColor = isFirst
              ? 'text-emerald-700 dark:text-[#5FC8C8]'
              : 'text-teal-700 dark:text-[#E8A33D]';
            return (
              <div key={founder.id || idx} className="space-y-3 text-xs">
                <p className={`font-mono ${accentColor} font-semibold uppercase tracking-wider`}>
                  {founder.name}
                </p>
                <p className="text-ink-muted text-[12px] leading-relaxed line-clamp-2">
                  {founder.role}.{' '}
                  {founder.education?.institution
                    ? `${founder.education.institution}${founder.education.score ? ` (${founder.education.score})` : ''}`
                    : founder.specialty}
                  .
                </p>
                <div className="space-y-1 pt-1 font-mono text-[11px]">
                  <Link
                    viewTransition
                    to={`/team/${founder.slug}`}
                    className={`inline-flex items-center gap-1 min-h-[28px] py-0.5 font-semibold ${accentColor} hover:underline`}
                  >
                    <span>View Portfolio</span>
                    <ArrowUpRight size={13} strokeWidth={1.75} aria-hidden="true" />
                  </Link>
                  {founder.contact?.github && (
                    <SafeExternalLink
                      href={founder.contact.github}
                      className="flex items-center gap-1.5 min-h-[28px] py-0.5 text-ink-muted hover:text-ink transition-colors"
                    >
                      <Github size={13} strokeWidth={1.75} aria-hidden="true" />
                      <span className="truncate max-w-[170px]">
                        {founder.contact.github.replace('https://', '')}
                      </span>
                    </SafeExternalLink>
                  )}
                  {founder.contact?.linkedin && (
                    <SafeExternalLink
                      href={founder.contact.linkedin}
                      className="flex items-center gap-1.5 min-h-[28px] py-0.5 text-ink-muted hover:text-ink transition-colors"
                    >
                      <Linkedin size={13} strokeWidth={1.75} aria-hidden="true" />
                      <span>LinkedIn Profile</span>
                    </SafeExternalLink>
                  )}
                  {founder.contact?.email && (
                    <a
                      href={`mailto:${founder.contact.email}`}
                      className="flex items-center gap-1.5 min-h-[28px] py-0.5 text-ink-muted hover:text-ink transition-colors"
                    >
                      <Mail size={13} strokeWidth={1.75} aria-hidden="true" />
                      <span className="truncate max-w-[170px]">{founder.contact.email}</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 pb-12 sm:pb-2 flex flex-col sm:flex-row items-center sm:justify-between gap-4 font-mono text-xs text-ink-muted text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
            <span>
              © {currentYear} {settings?.companyName || 'Syntax Studio'}. Founded by {foundersName}.
            </span>
            <span className="hidden sm:inline text-border-strong">•</span>
            <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-[#6FCF97] font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-[#6FCF97] motion-safe:animate-pulse" aria-hidden="true" />
              <span>Systems Online</span>
            </span>
            <span className="hidden sm:inline text-border-strong">•</span>
            <span className="text-teal-700 dark:text-[#5FC8C8] font-medium">OWASP Hardened</span>
          </div>
          <div className="flex items-center gap-3 text-ink-subtle">
            <span>
              {settings?.footerTechStack ||
                'Built with React + Tailwind + Express + Firebase • Zero generic templates'}
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
