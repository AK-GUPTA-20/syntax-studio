import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Terminal,
  Menu,
  X,
  ArrowRight,
  ArrowUpRight,
  ShieldCheck,
  Search,
} from 'lucide-react';
import { getSettings } from '../api/client';
import { SNAPPY_SPRING } from '../motion/variants';
import { MagneticButton } from './MotionPrimitives';
import { Button, ThemeToggle } from './ui';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [settings, setSettings] = useState(null);
  const drawerRef = useRef(null);
  const menuTriggerRef = useRef(null);
  const location = useLocation();

  useEffect(() => {
    getSettings().then(setSettings).catch(() => null);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close mobile menu on page change
  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname, location.hash]);

  // Synchronize top-layer <dialog> modal drawer for native Escape, inert backdrop, focus trap & scroll containment
  useEffect(() => {
    const dialog = drawerRef.current;
    if (!dialog) return;
    if (isOpen) {
      if (!dialog.open && typeof dialog.showModal === 'function') {
        dialog.showModal();
      }
    } else if (dialog.open && typeof dialog.close === 'function') {
      dialog.close();
      menuTriggerRef.current?.focus?.({ preventScroll: true });
    }
  }, [isOpen]);

  const navLinks = [
    { name: 'Work', path: '/projects' },
    { name: 'Services', path: '/services' },
    { name: 'Estimator', path: '/services#estimator' },
    { name: 'About', path: '/about' },
    { name: 'Team', path: '/team' },
    { name: 'Blog', path: '/blog' },
    { name: 'Contact', path: '/contact' },
  ];

  const isLinkActive = (linkPath) => {
    const isHashLink = linkPath.includes('#');
    if (isHashLink) {
      return `${location.pathname}${location.hash}` === linkPath;
    }
    if (linkPath === '/services') {
      return (
        (location.pathname === '/services' && location.hash !== '#estimator') ||
        location.pathname.startsWith('/services/')
      );
    }
    return location.pathname === linkPath || location.pathname.startsWith(`${linkPath}/`);
  };

  return (
    <div className="fixed top-0 left-0 right-0 z-50">
      {/* Editorial Promo Strip (Light mint / Dark amber) */}
      <div
        className={`bg-emerald-50 border-b border-emerald-200/80 text-emerald-950 dark:bg-gradient-to-r dark:from-[#E8A33D] dark:via-[#f1b558] dark:to-[#E8A33D]/95 dark:text-[#0B0F14] dark:border-[#E8A33D]/40 text-center text-[11px] sm:text-xs font-sans flex flex-wrap items-center justify-center gap-x-2.5 sm:gap-x-3.5 gap-y-0.5 leading-tight overflow-hidden transition-all duration-300 ${
          scrolled ? 'max-h-0 py-0 px-3 opacity-0 border-b-0 pointer-events-none' : 'max-h-20 py-1.5 px-3 sm:px-4 opacity-100'
        }`}
      >
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-700 text-white dark:bg-[#0B0F14] dark:text-[#E8A33D] font-mono text-[10px] font-semibold tracking-wide shrink-0">
          <ShieldCheck size={11} strokeWidth={2} aria-hidden="true" />
          <span>Free Audit</span>
        </span>
        <span className="hidden sm:inline-block text-emerald-900/85 dark:text-[#0B0F14]/90 font-medium">
          Is your current stack slowing down conversions?
        </span>
        <Link
          viewTransition
          to="/contact"
          className="font-semibold text-emerald-800 hover:text-emerald-950 dark:text-[#0B0F14] dark:hover:text-black underline underline-offset-2 decoration-emerald-400 dark:decoration-[#0B0F14]/50 hover:decoration-emerald-700 transition-colors whitespace-nowrap group inline-flex items-center gap-1"
        >
          <span>Request a free architecture &amp; speed review</span>
          <ArrowRight size={12} strokeWidth={2} aria-hidden="true" className="arrow-nudge-icon" />
        </Link>
      </div>

      <header
        className={`transition-all duration-300 ${
          scrolled
            ? 'bg-white/90 dark:bg-[#0B0F14]/95 backdrop-blur-xl border-b border-border shadow-card py-2.5'
            : 'bg-canvas/85 dark:bg-[#0B0F14]/85 backdrop-blur-md border-b border-border/80 py-3'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          {/* Brand / Logo */}
          <Link
            viewTransition
            to="/"
            className="flex items-center gap-2.5 text-base tracking-tight hover:opacity-90 transition-opacity shrink-0 group"
          >
            <div className="w-8 h-8 rounded-xl bg-[#1A2230] border border-[#26303F] group-hover:border-[#E8A33D]/60 text-[#E8A33D] flex items-center justify-center shadow-sm transition-colors">
              <Terminal size={16} strokeWidth={1.9} aria-hidden="true" />
            </div>
            <span className="font-display font-bold text-lg text-ink whitespace-nowrap tracking-tight">
              {settings?.companyName ? (
                settings.companyName
              ) : (
                <>
                  syntax<span className="text-emerald-700 dark:text-[#E8A33D]">.studio</span>
                </>
              )}
            </span>
          </Link>

          {/* Desktop Nav with Framer Motion layoutId active indicator */}
          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-2 min-w-0">
            <div className="flex items-center gap-0.5 p-1 rounded-full bg-canvas-subtle border border-border">
              {navLinks.map((link) => {
                const isActive = isLinkActive(link.path);
                return (
                  <Link
                    key={link.path}
                    viewTransition
                    to={link.path}
                    aria-current={isActive ? 'page' : undefined}
                    className={`relative px-3 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap transition-colors ${
                      isActive
                        ? 'text-ink dark:text-[#E8A33D] font-semibold'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="navbar-active-pill"
                        transition={SNAPPY_SPRING}
                        className="absolute inset-0 rounded-full bg-surface border border-border shadow-card dark:bg-[#E8A33D]/15 dark:border-[#E8A33D]/40 dark:shadow-none -z-0"
                      />
                    )}
                    <span className="relative z-10">{link.name}</span>
                  </Link>
                );
              })}
            </div>

            {/* Quick links to personal founder portfolios */}
            <div className="flex items-center gap-1 pl-2.5 ml-1 border-l border-border text-xs font-mono shrink-0">
              <Link
                viewTransition
                to="/team/akshat-gupta"
                className="text-ink-muted hover:text-emerald-700 dark:hover:text-[#5FC8C8] transition-colors px-2 py-1 rounded-lg hover:bg-emerald-50 dark:hover:bg-[#1A2230] whitespace-nowrap"
                title="Akshat Gupta's Personal Portfolio"
              >
                ~akshat
              </Link>
              <span className="text-border-strong">/</span>
              <Link
                viewTransition
                to="/team/vasu-singhal"
                className="text-ink-muted hover:text-emerald-700 dark:hover:text-[#5FC8C8] transition-colors px-2 py-1 rounded-lg hover:bg-emerald-50 dark:hover:bg-[#1A2230] whitespace-nowrap"
                title="Vasu Singhal's Personal Portfolio"
              >
                ~vasu
              </Link>
            </div>
          </nav>

          {/* CTA, Command Palette, ThemeToggle & Admin Links */}
          <div className="hidden lg:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent('syntax-open-command-palette'))}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border bg-surface hover:border-emerald-300 hover:text-emerald-700 dark:hover:border-[#5FC8C8]/50 dark:hover:text-[#5FC8C8] text-ink-muted text-xs font-mono transition-colors btn-micro shadow-sm"
              title="Search or jump to page (Ctrl/Cmd+K)"
              aria-label="Open quick command palette"
            >
              <Search size={14} strokeWidth={1.75} aria-hidden="true" />
              <kbd className="text-[11px] font-mono opacity-80">⌘K</kbd>
            </button>
            <ThemeToggle size="sm" />
            <Link
              viewTransition
              to="/admin"
              className="p-2 rounded-lg border border-border bg-surface hover:border-emerald-300 hover:text-emerald-700 dark:hover:border-[#E8A33D]/50 dark:hover:text-[#E8A33D] text-ink-muted transition-colors btn-micro shadow-sm"
              title="Admin Portal"
              aria-label="Admin Portal"
            >
              <ShieldCheck size={16} strokeWidth={1.75} aria-hidden="true" />
            </Link>
            <MagneticButton>
              <Button
                as={Link}
                viewTransition
                to="/contact"
                variant="primary"
                size="sm"
                className="group rounded-lg font-semibold whitespace-nowrap"
                rightIcon={
                  <ArrowUpRight
                    size={14}
                    strokeWidth={1.9}
                    aria-hidden="true"
                    className="arrow-nudge-icon"
                  />
                }
              >
                Start a Project
              </Button>
            </MagneticButton>
          </div>

          {/* Mobile & Tablet Menu Button */}
          <div className="flex items-center gap-1.5 lg:hidden shrink-0">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent('syntax-open-command-palette'))}
              className="p-2 rounded-lg border border-border bg-surface text-ink-muted hover:text-emerald-700 dark:hover:text-[#5FC8C8] btn-micro"
              aria-label="Open quick command search"
            >
              <Search size={16} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <ThemeToggle size="sm" />
            <Link
              viewTransition
              to="/admin"
              className="p-2 rounded-lg border border-border bg-surface text-ink-muted hover:text-emerald-700 dark:hover:text-[#E8A33D] btn-micro"
              aria-label="Admin Portal"
            >
              <ShieldCheck size={16} strokeWidth={1.75} aria-hidden="true" />
            </Link>
            <button
              ref={menuTriggerRef}
              type="button"
              onClick={() => setIsOpen((prev) => !prev)}
              className="p-2 rounded-lg border border-border bg-surface text-ink hover:bg-canvas-subtle btn-micro"
              aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={isOpen}
              aria-controls="mobile-nav-drawer"
            >
              {isOpen ? (
                <X size={20} strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Menu size={20} strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Accessible Theme-Responsive Modal Navigation Drawer */}
        <dialog
          ref={drawerRef}
          id="mobile-nav-drawer"
          aria-label="Mobile navigation drawer"
          onClose={() => setIsOpen(false)}
          onClick={(e) => {
            if (e.target === drawerRef.current) setIsOpen(false);
          }}
          className="mobile-nav-dialog lg:hidden"
        >
          <div className="mobile-drawer-panel ml-auto w-full max-w-sm min-h-[100dvh] border-l border-border bg-surface dark:bg-[#0B0F14] px-5 sm:px-6 py-5 space-y-5 overflow-y-auto shadow-elevated">
            <div className="flex items-center justify-between pb-3.5 border-b border-border">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-[#E8A33D]" aria-hidden="true" />
                <span className="font-mono text-xs text-emerald-800 dark:text-[#E8A33D] font-semibold uppercase tracking-wider">
                  Navigation
                </span>
              </div>
              <div className="flex items-center gap-2">
                <ThemeToggle size="sm" showLabel />
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close navigation menu"
                  autoFocus
                  className="p-2 rounded-lg border border-border bg-canvas-subtle text-ink hover:bg-surface3 hover:border-emerald-300 dark:hover:border-[#E8A33D]/50 btn-micro"
                >
                  <X size={18} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
            </div>

            <nav aria-label="Mobile navigation links" className="space-y-1">
              {navLinks.map((link) => {
                const isActive = isLinkActive(link.path);
                return (
                  <Link
                    key={link.path}
                    viewTransition
                    to={link.path}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => setIsOpen(false)}
                    className={`flex items-center justify-between py-2.5 px-3 rounded-xl font-medium text-sm transition-colors ${
                      isActive
                        ? 'text-emerald-900 bg-emerald-50 border border-emerald-200 dark:text-[#E8A33D] dark:bg-[#E8A33D]/15 dark:border-[#E8A33D]/35 font-semibold'
                        : 'text-ink-muted hover:text-ink hover:bg-canvas-subtle border border-transparent'
                    }`}
                  >
                    <span>{link.name}</span>
                    <ArrowRight
                      size={14}
                      strokeWidth={1.75}
                      aria-hidden="true"
                      className={isActive ? 'text-emerald-700 dark:text-[#E8A33D]' : 'text-border-strong'}
                    />
                  </Link>
                );
              })}
            </nav>

            <div className="pt-3 border-t border-border">
              <p className="text-[11px] font-mono text-emerald-800 dark:text-[#5FC8C8] uppercase tracking-wider font-semibold mb-2.5">
                Co-Founders Portfolios
              </p>
              <div className="grid grid-cols-1 xs:grid-cols-2 gap-2 text-xs font-mono">
                <Link
                  viewTransition
                  to="/team/akshat-gupta"
                  onClick={() => setIsOpen(false)}
                  className="p-2.5 rounded-xl border border-border bg-canvas-subtle flex items-center justify-between text-ink-muted hover:text-ink hover:border-emerald-300 dark:hover:border-[#5FC8C8]/50 btn-micro"
                >
                  <span>Akshat Gupta</span>
                  <ArrowUpRight size={13} strokeWidth={1.75} aria-hidden="true" className="text-emerald-700 dark:text-[#5FC8C8]" />
                </Link>
                <Link
                  viewTransition
                  to="/team/vasu-singhal"
                  onClick={() => setIsOpen(false)}
                  className="p-2.5 rounded-xl border border-border bg-canvas-subtle flex items-center justify-between text-ink-muted hover:text-ink hover:border-emerald-300 dark:hover:border-[#E8A33D]/50 btn-micro"
                >
                  <span>Vasu Singhal</span>
                  <ArrowUpRight size={13} strokeWidth={1.75} aria-hidden="true" className="text-emerald-700 dark:text-[#E8A33D]" />
                </Link>
              </div>
            </div>

            <div className="pt-2">
              <Button
                as={Link}
                viewTransition
                to="/contact"
                onClick={() => setIsOpen(false)}
                variant="primary"
                size="lg"
                fullWidth
                rightIcon={<ArrowUpRight size={16} strokeWidth={1.75} aria-hidden="true" />}
              >
                Start a Project
              </Button>
            </div>
          </div>
        </dialog>
      </header>
    </div>
  );
}
