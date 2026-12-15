import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Terminal, Github, Linkedin, Mail, Phone, ArrowUpRight, Heart, Code2, Zap } from 'lucide-react';
import { getSettings, getTeam } from '../api/client';
import { SafeExternalLink } from '../utils/security';

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const [settings, setSettings] = useState(null);
  const [team, setTeam] = useState([]);

  useEffect(() => {
    Promise.all([
      getSettings().catch(() => null),
      getTeam().catch(() => [])
    ]).then(([settData, teamData]) => {
      setSettings(settData);
      setTeam(teamData || []);
    });
  }, []);

  const foundersName = settings?.founders && settings.founders.length > 0
    ? settings.founders.join(' & ')
    : team.length > 0
    ? team.map((m) => m.name).join(' & ')
    : 'Akshat Gupta & Vasu Singhal';

  return (
    <footer className="border-t border-border bg-ink relative z-10 pt-16 pb-12 overflow-x-clip">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-border/80">
          {/* Brand info */}
          <div className="lg:col-span-2 space-y-4">
            <Link viewTransition to="/" className="flex items-center gap-2.5 font-mono text-base">
              <div className="w-8 h-8 rounded-lg bg-surface2 border border-border flex items-center justify-center text-amber">
                <Terminal size={17} strokeWidth={1.75} aria-hidden="true" />
              </div>
              <span className="font-display font-bold text-xl text-text">
                {settings?.companyName || (
                  <>syntax<span className="text-amber">.studio</span></>
                )}
              </span>
            </Link>
            <p className="text-sm text-muted leading-relaxed max-w-sm">
              {settings?.subtagline || 'A 2-person digital studio engineering modern, fast, full-stack websites, scalable REST APIs, and high-conversion digital experiences.'}
            </p>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-green/30 bg-green/10 text-green font-mono text-xs">
              <span className="w-2 h-2 rounded-full bg-green motion-safe:animate-pulse" aria-hidden="true"></span>
              {settings?.heroAnnouncement || 'Available for new projects & retainers'}
            </div>
          </div>

          {/* Navigation Links */}
          <div className="space-y-3 font-mono text-xs">
            <p className="text-amber font-semibold uppercase tracking-wider">// Agency</p>
            <ul className="space-y-1 text-muted">
              <li><Link viewTransition to="/projects" className="inline-flex items-center min-h-[26px] py-0.5 hover:text-text transition-colors">Work &amp; Case Studies</Link></li>
              <li><Link viewTransition to="/services" className="inline-flex items-center min-h-[26px] py-0.5 hover:text-text transition-colors">Services Offered</Link></li>
              <li><Link viewTransition to="/services#estimator" className="inline-flex items-center gap-1.5 min-h-[26px] py-0.5 hover:text-amber transition-colors font-semibold text-text"><span>Scope Estimator</span> <Zap size={12} strokeWidth={1.75} aria-hidden="true" className="text-amber" /></Link></li>
              <li><Link viewTransition to="/blog" className="inline-flex items-center min-h-[26px] py-0.5 hover:text-text transition-colors">Tech Dispatches &amp; Blog</Link></li>
              <li><Link viewTransition to="/about" className="inline-flex items-center min-h-[26px] py-0.5 hover:text-text transition-colors">About Our Studio</Link></li>
              <li><Link viewTransition to="/team" className="inline-flex items-center min-h-[26px] py-0.5 hover:text-text transition-colors">The Founders</Link></li>
              <li><Link viewTransition to="/contact" className="inline-flex items-center min-h-[26px] py-0.5 hover:text-text transition-colors">Start a Project</Link></li>
              <li><Link viewTransition to="/terms" className="inline-flex items-center min-h-[26px] py-0.5 hover:text-text transition-colors">Terms &amp; Conditions</Link></li>
              <li><Link viewTransition to="/privacy" className="inline-flex items-center min-h-[26px] py-0.5 hover:text-text transition-colors">Privacy Policy</Link></li>
              <li><Link viewTransition to="/admin" className="inline-flex items-center min-h-[26px] py-0.5 hover:text-text transition-colors">Admin Console</Link></li>
            </ul>
          </div>

          {/* Dynamic Founder Columns from Team collection */}
          {team.slice(0, 2).map((founder, idx) => {
            const isFirst = idx === 0;
            const accentColor = isFirst ? 'text-cyan' : 'text-amber';
            return (
              <div key={founder.id || idx} className="space-y-3 font-mono text-xs">
                <p className={`${accentColor} font-semibold uppercase tracking-wider`}>
                  // {founder.name}
                </p>
                <p className="text-muted text-[11px] leading-relaxed line-clamp-2">
                  {founder.role}. {founder.education?.institution ? `${founder.education.institution} (${founder.education.score || ''})` : founder.specialty}.
                </p>
                <div className="space-y-1 pt-1">
                  <Link
                    viewTransition
                    to={`/team/${founder.slug}`}
                    className={`flex items-center gap-1 min-h-[26px] py-0.5 ${accentColor} hover:underline`}
                  >
                    <span>View Portfolio</span>
                    <ArrowUpRight size={13} strokeWidth={1.75} aria-hidden="true" />
                  </Link>
                  {founder.contact?.github && (
                    <SafeExternalLink
                      href={founder.contact.github}
                      className="flex items-center gap-1.5 min-h-[26px] py-0.5 text-muted hover:text-text transition-colors"
                    >
                      <Github size={13} strokeWidth={1.75} aria-hidden="true" />
                      <span className="truncate max-w-[170px]">{founder.contact.github.replace('https://', '')}</span>
                    </SafeExternalLink>
                  )}
                  {founder.contact?.linkedin && (
                    <SafeExternalLink
                      href={founder.contact.linkedin}
                      className="flex items-center gap-1.5 min-h-[26px] py-0.5 text-muted hover:text-text transition-colors"
                    >
                      <Linkedin size={13} strokeWidth={1.75} aria-hidden="true" />
                      <span>LinkedIn Profile</span>
                    </SafeExternalLink>
                  )}
                  {founder.contact?.email && (
                    <a
                      href={`mailto:${founder.contact.email}`}
                      className="flex items-center gap-1.5 min-h-[26px] py-0.5 text-muted hover:text-text transition-colors"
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
        <div className="pt-8 flex flex-col sm:flex-row items-center sm:justify-between gap-4 font-mono text-xs text-muted text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
            <span>© {currentYear} {settings?.companyName || 'Syntax Studio'}. Founded by {foundersName}.</span>
            <span className="hidden sm:inline text-border">•</span>
            <span className="inline-flex items-center gap-1.5 text-green">
              <span className="w-1.5 h-1.5 rounded-full bg-green motion-safe:animate-pulse" aria-hidden="true" />
              <span>Systems Online</span>
            </span>
            <span className="hidden sm:inline text-border">•</span>
            <span className="text-cyan">OWASP Hardened</span>
          </div>
          <div className="flex items-center gap-3">
            <span>{settings?.footerTechStack || 'Built with React + Tailwind + Express + Firebase • Zero generic templates'}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
