import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Terminal,
  Layers,
  BookOpen,
  Users,
  Calculator,
  Mail,
  ArrowRight,
  Compass,
  Cpu,
  X,
} from 'lucide-react';
import { getProjects, getServices, getBlogPosts, getTeam } from '../api/client';
import { toSlug } from '../utils/seoHelpers';
import { modalBackdropVariants, modalPanelVariants } from '../motion/variants';

const STATIC_COMMANDS = [
  { id: 'page-home', group: 'Pages', label: 'Home — Studio Overview', hint: '/', to: '/', icon: Terminal },
  { id: 'page-projects', group: 'Pages', label: 'Work & Case Studies', hint: '/projects', to: '/projects', icon: Layers },
  { id: 'page-services', group: 'Pages', label: 'Engineering Services & Pricing', hint: '/services', to: '/services', icon: Cpu },
  { id: 'page-estimator', group: 'Actions', label: 'Scope & Cost Estimator', hint: '/services#estimator', to: '/services#estimator', icon: Calculator },
  { id: 'page-about', group: 'Pages', label: 'About Syntax Studio', hint: '/about', to: '/about', icon: Compass },
  { id: 'page-team', group: 'Pages', label: 'Founders & Engineering Team', hint: '/team', to: '/team', icon: Users },
  { id: 'page-blog', group: 'Pages', label: 'Tech Dispatches & Blog', hint: '/blog', to: '/blog', icon: BookOpen },
  { id: 'page-contact', group: 'Actions', label: 'Start a Project Inquiry', hint: '/contact', to: '/contact', icon: Mail },
];

export default function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [dynamicItems, setDynamicItems] = useState([]);
  const [loadedDynamic, setLoadedDynamic] = useState(false);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  // Global keyboard shortcut (Cmd+K / Ctrl+K) + custom button trigger event
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    const onCustomOpen = () => setIsOpen(true);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('syntax-open-command-palette', onCustomOpen);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('syntax-open-command-palette', onCustomOpen);
    };
  }, []);

  // Load cached public index on first open (reuses client.js in-memory TTL cache)
  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setActiveIndex(0);
      return;
    }

    const focusTimer = setTimeout(() => inputRef.current?.focus?.(), 30);

    if (!loadedDynamic) {
      Promise.all([
        getProjects().catch(() => []),
        getServices().catch(() => []),
        getBlogPosts().catch(() => []),
        getTeam().catch(() => []),
      ]).then(([projects, services, posts, team]) => {
        const items = [];

        (projects || []).forEach((p) => {
          items.push({
            id: `proj-${p.id || p.slug}`,
            group: 'Case Studies',
            label: p.title,
            hint: p.category || 'Project',
            to: `/projects/${p.slug}`,
            icon: Layers,
            keywords: (p.technologies || []).join(' '),
          });
        });

        (services || [])
          .filter((s) => s.enabled !== false)
          .forEach((s) => {
            items.push({
              id: `svc-${s.id || s.title}`,
              group: 'Services',
              label: s.title,
              hint: s.typicalTimeline || 'Engineering Service',
              to: `/services/${toSlug(s.title)}`,
              icon: Cpu,
              keywords: (s.technologies || []).join(' '),
            });
          });

        (posts || []).forEach((post) => {
          items.push({
            id: `blog-${post.id || post.slug}`,
            group: 'Blog',
            label: post.title,
            hint: post.readTime || 'Dispatch',
            to: `/blog/${post.slug}`,
            icon: BookOpen,
            keywords: (post.tags || []).join(' '),
          });
        });

        (team || []).forEach((member) => {
          items.push({
            id: `team-${member.id || member.slug}`,
            group: 'Founders',
            label: member.name,
            hint: member.role || 'Co-Founder',
            to: `/team/${member.slug}`,
            icon: Users,
          });
        });

        setDynamicItems(items);
        setLoadedDynamic(true);
      });
    }

    return () => clearTimeout(focusTimer);
  }, [isOpen, loadedDynamic]);

  const allItems = useMemo(() => [...STATIC_COMMANDS, ...dynamicItems], [dynamicItems]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 12);
    return allItems
      .filter((item) => {
        const haystack = `${item.label} ${item.hint} ${item.group} ${item.keywords || ''}`.toLowerCase();
        return haystack.includes(q);
      })
      .slice(0, 12);
  }, [allItems, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const handleSelect = (item) => {
    if (!item) return;
    setIsOpen(false);
    navigate(item.to, { viewTransition: true });
  };

  const handleInputKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (filteredItems.length ? (prev + 1) % filteredItems.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        filteredItems.length ? (prev - 1 + filteredItems.length) % filteredItems.length : 0
      );
    } else if (e.key === 'Enter' && filteredItems[activeIndex]) {
      e.preventDefault();
      handleSelect(filteredItems[activeIndex]);
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="command-palette-backdrop"
          variants={modalBackdropVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          onClick={() => setIsOpen(false)}
          style={{ overscrollBehavior: 'contain' }}
          className="fixed inset-0 z-[130] bg-slate-950/45 dark:bg-[#0B0F14]/80 backdrop-blur-sm flex items-start justify-center pt-[12vh] px-3 sm:px-4"
        >
          <motion.div
            variants={modalPanelVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            role="dialog"
            aria-modal="true"
            aria-label="Studio command palette"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-2xl bg-surface shadow-elevated overflow-hidden border border-border"
          >
            {/* Search Input Header */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-border bg-canvas-subtle/80">
              <Search size={16} className="text-emerald-700 dark:text-[#E8A33D] shrink-0" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleInputKeyDown}
                placeholder="Jump to project, service, blog, or action..."
                aria-label="Search studio routes and case studies"
                className="flex-1 bg-transparent text-sm font-mono text-ink placeholder:text-ink-subtle focus:outline-none min-w-0"
              />
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close command palette"
                className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-surface border border-transparent hover:border-border transition-colors"
              >
                <X size={15} />
              </button>
            </div>

            {/* Results List */}
            <div className="max-h-[55vh] overflow-y-auto p-2 space-y-1">
              {filteredItems.length === 0 ? (
                <div className="py-10 text-center font-mono text-xs text-ink-muted">
                  No matching pages, case studies, or commands found.
                </div>
              ) : (
                filteredItems.map((item, idx) => {
                  const Icon = item.icon || Terminal;
                  const isHighlighted = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => handleSelect(item)}
                      className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition-colors ${
                        isHighlighted
                          ? 'bg-emerald-50 border border-emerald-200 dark:bg-[#E8A33D]/15 dark:border-[#E8A33D]/40 text-ink'
                          : 'border border-transparent text-ink-muted hover:text-ink hover:bg-canvas-subtle'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                            isHighlighted
                              ? 'bg-emerald-700 text-white border-emerald-700 dark:bg-[#E8A33D] dark:text-[#0B0F14] dark:border-[#E8A33D]'
                              : 'bg-canvas-subtle border-border text-emerald-700 dark:text-[#5FC8C8]'
                          }`}
                        >
                          <Icon size={15} />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-display font-semibold text-ink truncate">
                            {item.label}
                          </div>
                          <div className="text-[11px] font-mono text-ink-muted truncate">
                            {item.group} • {item.hint}
                          </div>
                        </div>
                      </div>
                      <ArrowRight
                        size={14}
                        className={`shrink-0 ${
                          isHighlighted
                            ? 'text-emerald-700 dark:text-[#E8A33D]'
                            : 'text-border-strong'
                        }`}
                      />
                    </button>
                  );
                })
              )}
            </div>

            {/* Keyboard Hint Footer */}
            <div className="px-4 py-2.5 border-t border-border bg-canvas-subtle/60 flex items-center justify-between text-[11px] font-mono text-ink-muted">
              <div className="flex items-center gap-3">
                <span>↑↓ navigate</span>
                <span>↵ open</span>
                <span>esc close</span>
              </div>
              <span className="text-emerald-700 dark:text-[#5FC8C8] font-semibold">
                syntax.studio // cmd
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
