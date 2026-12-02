import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Terminal, Menu, X, ArrowUpRight, ShieldCheck, User } from 'lucide-react';
import { getSettings } from '../api/client';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [settings, setSettings] = useState(null);
  const location = useLocation();

  useEffect(() => {
    getSettings().then(setSettings).catch(() => null);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close mobile menu on page change
  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  const navLinks = [
    { name: 'Work', path: '/projects' },
    { name: 'Services', path: '/services' },
    { name: 'Estimator', path: '/services#estimator' },
    { name: 'About', path: '/about' },
    { name: 'Team', path: '/team' },
    { name: 'Blog', path: '/blog' },
    { name: 'Contact', path: '/contact' },
  ];

  return (
    <div className="fixed top-0 left-0 right-0 z-50">
      {/* Promotional Top Banner */}
      <div
        className={`bg-gradient-to-r from-amber to-amber/90 text-ink text-center text-[11px] sm:text-xs font-mono font-bold flex flex-wrap items-center justify-center gap-x-2 sm:gap-x-4 gap-y-0.5 leading-tight overflow-hidden transition-all duration-300 ${
          scrolled ? 'max-h-0 py-0 px-3 opacity-0 pointer-events-none' : 'max-h-20 py-1.5 px-3 sm:px-4 opacity-100'
        }`}
      >
        <span className="flex items-center gap-1.5 shrink-0"><ShieldCheck size={13} /> Free Technical Audit</span>
        <span className="hidden sm:inline-block">Is your current stack losing you money?</span>
        <Link to="/contact" className="underline underline-offset-2 hover:text-black transition-colors whitespace-nowrap">
          Get a free performance & architecture review →
        </Link>
      </div>

      <header
        className={`transition-all duration-300 ${
          scrolled
            ? 'bg-ink/95 backdrop-blur-md border-b border-border shadow-2xl shadow-black/50 py-2.5'
            : 'bg-ink/80 backdrop-blur-md border-b border-border/60 py-3'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          {/* Brand / Logo */}
          <Link
            to="/"
            className="flex items-center gap-2.5 font-mono text-base tracking-tight hover:opacity-90 transition-opacity shrink-0"
          >
            <div className="w-8 h-8 rounded-lg bg-surface2 border border-border flex items-center justify-center text-amber shadow-sm">
              <Terminal size={17} />
            </div>
            <span className="font-display font-bold text-lg text-text whitespace-nowrap">
              {settings?.companyName ? (
                settings.companyName
              ) : (
                <>syntax<span className="text-amber">.studio</span></>
              )}
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-3.5 xl:gap-6 min-w-0">
            {navLinks.map((link) => {
              const isActive = location.pathname === link.path;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`link-underline text-[13px] xl:text-sm font-mono tracking-wide whitespace-nowrap transition-colors ${
                    isActive ? 'text-amber font-semibold' : 'text-muted hover:text-text'
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}

            {/* Quick links to personal portfolios */}
            <div className="flex items-center gap-1.5 pl-2.5 border-l border-border text-xs font-mono shrink-0">
              <Link
                to="/team/akshat-gupta"
                className="text-muted hover:text-cyan transition-colors px-1.5 py-1 rounded hover:bg-surface2 whitespace-nowrap"
                title="Akshat Gupta's Personal Portfolio"
              >
                ~akshat
              </Link>
              <span className="text-border">/</span>
              <Link
                to="/team/vasu-singhal"
                className="text-muted hover:text-cyan transition-colors px-1.5 py-1 rounded hover:bg-surface2 whitespace-nowrap"
                title="Vasu Singhal's Personal Portfolio"
              >
                ~vasu
              </Link>
            </div>
          </nav>

          {/* CTA & Admin Links */}
          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            <Link
              to="/admin"
              className="p-2 rounded-lg border border-border bg-surface hover:border-amber/40 hover:text-amber text-muted transition-colors"
              title="Admin Portal"
              aria-label="Admin Portal"
            >
              <ShieldCheck size={16} />
            </Link>
            <Link
              to="/contact"
              className="flex items-center gap-1.5 px-3.5 xl:px-4 py-2 rounded-lg text-xs font-mono font-semibold bg-amber text-ink hover:bg-amber/90 hover:shadow-glow-amber transition-all shadow-sm active:scale-95 whitespace-nowrap"
            >
              Start a Project
              <ArrowUpRight size={14} />
            </Link>
          </div>

          {/* Mobile & Tablet Menu Button */}
          <div className="flex items-center gap-2 lg:hidden shrink-0">
            <Link
              to="/admin"
              className="p-2 rounded-lg border border-border bg-surface text-muted"
              aria-label="Admin Portal"
            >
              <ShieldCheck size={16} />
            </Link>
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="p-2 rounded-lg border border-border bg-surface text-text hover:bg-surface2"
              aria-label="Toggle navigation menu"
              aria-expanded={isOpen}
            >
              {isOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile & Tablet Drawer */}
        {isOpen && (
          <div className="lg:hidden border-t border-border bg-ink/95 backdrop-blur-xl px-5 sm:px-6 py-4 space-y-4 animate-fadeIn max-h-[calc(100dvh-5rem)] overflow-y-auto">
            <div className="space-y-1">
              {navLinks.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  className="flex items-center justify-between py-2.5 font-mono text-sm border-b border-border/40 text-muted hover:text-amber"
                >
                  <span>{link.name}</span>
                  <span className="text-xs text-border">→</span>
                </Link>
              ))}
            </div>

            <div className="pt-2">
              <p className="text-xs font-mono text-cyan mb-2">// Co-Founders Portfolios</p>
              <div className="grid grid-cols-1 xs:grid-cols-2 gap-2 text-xs font-mono">
                <Link
                  to="/team/akshat-gupta"
                  className="p-2.5 rounded-lg border border-border bg-surface flex items-center justify-between text-muted hover:text-text"
                >
                  <span>Akshat Gupta</span>
                  <span className="text-amber">↗</span>
                </Link>
                <Link
                  to="/team/vasu-singhal"
                  className="p-2.5 rounded-lg border border-border bg-surface flex items-center justify-between text-muted hover:text-text"
                >
                  <span>Vasu Singhal</span>
                  <span className="text-amber">↗</span>
                </Link>
              </div>
            </div>

            <div className="pt-2">
              <Link
                to="/contact"
                className="w-full flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-mono font-semibold bg-amber text-ink"
              >
                Start a Project
                <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>
        )}
      </header>
    </div>
  );
}
