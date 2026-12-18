import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Zap,
  ShieldCheck,
  CheckCircle2,
  Globe,
  Cpu,
  X,
  ArrowDownUp,
  Check,
  ChevronsLeft,
  ChevronsRight,
  Star,
  Eye,
  Code2,
  Rocket,
  FolderSearch,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { getProjects, getSettings } from '../api/client';
import ProjectCard from '../components/ProjectCard';
import { ProjectSkeleton } from '../components/SkeletonLoader';
import SEO, { SITE_ORIGIN } from '../components/SEO';
import { KineticText, MagneticButton } from '../components/MotionPrimitives';
import { SNAPPY_SPRING } from '../motion/variants';
import { useGsapScrollChoreography } from '../motion/useSmoothScrollAndGsap';
import { Badge, Button, Card, EmptyState } from '../components/ui';

const SORT_OPTIONS = [
  { value: 'priority', label: 'Featured First' },
  { value: 'year_desc', label: 'Newest First' },
  { value: 'year_asc', label: 'Oldest First' },
  { value: 'title_asc', label: 'A → Z' },
];

const PER_PAGE_OPTIONS = [6, 9, 12, 18];

function Pagination({ currentPage, totalPages, onPageChange, totalItems, startIdx, endIdx }) {
  if (totalPages <= 1) return null;

  const buildPages = () => {
    if (totalPages <= 7) return [...Array(totalPages)].map((_, i) => i + 1);
    const pages = [];
    if (currentPage <= 4) {
      pages.push(1, 2, 3, 4, 5, '…', totalPages);
    } else if (currentPage >= totalPages - 3) {
      pages.push(1, '…', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
    } else {
      pages.push(1, '…', currentPage - 1, currentPage, currentPage + 1, '…', totalPages);
    }
    return pages;
  };

  const pages = buildPages();

  return (
    <nav aria-label="Projects pagination" className="mt-12 pt-8 border-t border-border">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
        <p className="text-xs font-mono text-ink-muted tabular-nums">
          Showing <span className="text-ink font-semibold">{startIdx + 1}–{endIdx}</span> of{' '}
          <span className="text-ink font-semibold">{totalItems}</span> projects
        </p>
        <p className="text-xs font-mono text-ink-muted tabular-nums">
          Page <span className="text-emerald-700 font-semibold">{currentPage}</span> of{' '}
          <span className="text-ink font-semibold">{totalPages}</span>
        </p>
      </div>

      <div className="flex items-center justify-center gap-1.5 flex-wrap">
        <button
          type="button"
          onClick={() => onPageChange(1)}
          disabled={currentPage === 1}
          aria-label="First page"
          className="w-8 h-8 rounded-lg border border-border bg-surface text-ink-muted hover:text-ink hover:border-emerald-300 disabled:opacity-35 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
        >
          <ChevronsLeft className="w-3.5 h-3.5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          aria-label="Previous page"
          className="h-8 px-3 rounded-lg border border-border bg-surface text-ink-muted hover:text-ink hover:border-emerald-300 disabled:opacity-35 disabled:cursor-not-allowed transition-colors flex items-center gap-1 text-xs font-mono"
        >
          <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" /> Prev
        </button>

        <div className="flex items-center gap-1">
          {pages.map((p, idx) =>
            p === '…' ? (
              <span
                key={`ellipsis-${idx}`}
                className="w-8 h-8 flex items-center justify-center text-ink-subtle text-xs font-mono select-none"
              >
                ···
              </span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => onPageChange(p)}
                aria-label={`Page ${p}`}
                aria-current={currentPage === p ? 'page' : undefined}
                className={`w-8 h-8 rounded-lg border text-xs font-mono font-semibold transition-colors flex items-center justify-center tabular-nums ${
                  currentPage === p
                    ? 'border-emerald-700 bg-emerald-700 text-white dark:border-[#E8A33D] dark:bg-[#E8A33D] dark:text-[#0B0F14] shadow-emerald-sm'
                    : 'border-border bg-surface text-ink-muted hover:text-ink hover:border-emerald-300 dark:hover:border-[#5FC8C8]/40 hover:bg-canvas-subtle'
                }`}
              >
                {p}
              </button>
            )
          )}
        </div>

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          aria-label="Next page"
          className="h-8 px-3 rounded-lg border border-border bg-surface text-ink-muted hover:text-ink hover:border-emerald-300 disabled:opacity-35 disabled:cursor-not-allowed transition-colors flex items-center gap-1 text-xs font-mono"
        >
          Next <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onPageChange(totalPages)}
          disabled={currentPage === totalPages}
          aria-label="Last page"
          className="w-8 h-8 rounded-lg border border-border bg-surface text-ink-muted hover:text-ink hover:border-emerald-300 disabled:opacity-35 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
        >
          <ChevronsRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-6 h-1.5 rounded-full bg-canvas-subtle border border-border overflow-hidden">
        <div
          className="h-full rounded-full bg-emerald-600 dark:bg-gradient-to-r dark:from-[#5FC8C8] dark:to-[#E8A33D] transition-all duration-500"
          style={{ width: `${(currentPage / totalPages) * 100}%` }}
        />
      </div>
    </nav>
  );
}

const GUARANTEE_BADGES = [
  { icon: Zap, title: '95+ Lighthouse', sub: 'Core Web Vitals' },
  { icon: Cpu, title: '<100ms Latency', sub: 'Optimized APIs' },
  { icon: ShieldCheck, title: '100% Clean Code', sub: 'Zero Theme Bloat' },
  { icon: Globe, title: '100% IP Hand-Off', sub: 'Day-1 Repo Ownership' },
];

export default function ProjectsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const shouldReduceMotion = useReducedMotion();
  const [projects, setProjects] = useState([]);
  const [settings, setSettings] = useState(null);
  const [activeCategory, setActiveCategory] = useState(() => searchParams.get('category') || 'All');
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('q') || '');
  const [onlyLiveDemos, setOnlyLiveDemos] = useState(() => searchParams.get('live') === '1');
  const [sortBy, setSortBy] = useState(() => {
    const s = searchParams.get('sort');
    return SORT_OPTIONS.some((o) => o.value === s) ? s : 'priority';
  });
  const [itemsPerPage, setItemsPerPage] = useState(() => {
    const n = Number(searchParams.get('perPage'));
    return PER_PAGE_OPTIONS.includes(n) ? n : 6;
  });
  const [currentPage, setCurrentPage] = useState(() => {
    const p = parseInt(searchParams.get('page') || '1', 10);
    return Number.isFinite(p) && p > 0 ? p : 1;
  });
  const [loading, setLoading] = useState(true);
  const [showSortMenu, setShowSortMenu] = useState(false);
  const sortMenuRef = useRef(null);
  const gridRef = useRef(null);
  const pageRef = useRef(null);

  useGsapScrollChoreography(pageRef, [loading]);

  // Sync filter/sort/pagination state to URL query parameters
  useEffect(() => {
    const next = new URLSearchParams();
    if (activeCategory && activeCategory !== 'All') next.set('category', activeCategory);
    if (searchQuery.trim()) next.set('q', searchQuery.trim());
    if (onlyLiveDemos) next.set('live', '1');
    if (sortBy !== 'priority') next.set('sort', sortBy);
    if (itemsPerPage !== 6) next.set('perPage', String(itemsPerPage));
    if (currentPage > 1) next.set('page', String(currentPage));
    if (next.toString() !== searchParams.toString()) {
      setSearchParams(next, { replace: true });
    }
  }, [activeCategory, searchQuery, onlyLiveDemos, sortBy, itemsPerPage, currentPage, searchParams, setSearchParams]);

  useEffect(() => {
    const handler = (e) => {
      if (sortMenuRef.current && !sortMenuRef.current.contains(e.target)) setShowSortMenu(false);
    };
    const keyHandler = (e) => {
      if (e.key === 'Escape') setShowSortMenu(false);
    };
    document.addEventListener('mousedown', handler);
    document.addEventListener('keydown', keyHandler);
    return () => {
      document.removeEventListener('mousedown', handler);
      document.removeEventListener('keydown', keyHandler);
    };
  }, []);

  useEffect(() => {
    async function loadData() {
      try {
        const [projData, settData] = await Promise.all([
          getProjects(),
          getSettings().catch(() => null),
        ]);
        setProjects(projData || []);
        setSettings(settData || null);
      } catch {
        // Fallback to empty project list
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const rawCategories = Array.from(new Set(projects.map((p) => p.category).filter(Boolean)));
  const categories = ['All', ...rawCategories];

  const resetPage = () => setCurrentPage(1);

  const handleCategoryChange = (cat) => {
    setActiveCategory(cat);
    resetPage();
  };
  const handleSearchChange = (val) => {
    setSearchQuery(val);
    resetPage();
  };
  const handleToggleLive = () => {
    setOnlyLiveDemos((p) => !p);
    resetPage();
  };
  const handleSortChange = (val) => {
    setSortBy(val);
    setShowSortMenu(false);
    resetPage();
  };
  const handlePerPageChange = (val) => {
    setItemsPerPage(val);
    resetPage();
  };

  const resetAllFilters = () => {
    setActiveCategory('All');
    setSearchQuery('');
    setOnlyLiveDemos(false);
    setSortBy('priority');
    resetPage();
  };

  const filteredProjects = useMemo(
    () =>
      projects.filter((proj) => {
        const matchesCategory =
          activeCategory === 'All' || proj.category?.toLowerCase() === activeCategory.toLowerCase();
        const matchesSearch =
          searchQuery.trim() === '' ||
          proj.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          proj.shortDescription?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (proj.technologies || []).some((t) =>
            t.toLowerCase().includes(searchQuery.toLowerCase())
          );
        const matchesLive =
          !onlyLiveDemos ||
          (Boolean(proj.liveUrl) &&
            proj.liveUrl.trim() !== '' &&
            proj.liveUrl !== '#' &&
            !proj.liveUrl.includes('github.com'));
        return matchesCategory && matchesSearch && matchesLive;
      }),
    [projects, activeCategory, searchQuery, onlyLiveDemos]
  );

  const sortedProjects = useMemo(() => {
    const arr = [...filteredProjects];
    switch (sortBy) {
      case 'year_desc':
        return arr.sort((a, b) => (Number(b.year) || 0) - (Number(a.year) || 0));
      case 'year_asc':
        return arr.sort((a, b) => (Number(a.year) || 0) - (Number(b.year) || 0));
      case 'title_asc':
        return arr.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
      default:
        return arr.sort((a, b) => (Number(a.priority) || 999) - (Number(b.priority) || 999));
    }
  }, [filteredProjects, sortBy]);

  const totalPages = Math.max(1, Math.ceil(sortedProjects.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, sortedProjects.length);
  const pageProjects = sortedProjects.slice(startIndex, endIndex);

  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > totalPages) return;
    setCurrentPage(newPage);
    gridRef.current?.scrollIntoView({ behavior: shouldReduceMotion ? 'auto' : 'smooth', block: 'start' });
  };

  const isFiltered = activeCategory !== 'All' || searchQuery.trim() !== '' || onlyLiveDemos;
  const activeSortLabel = SORT_OPTIONS.find((o) => o.value === sortBy)?.label || 'Sort';
  const projectsSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Projects & Case Studies — Syntax Studio',
    url: `${SITE_ORIGIN}/projects`,
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: sortedProjects.slice(0, 12).map((proj, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        url: `${SITE_ORIGIN}/projects/${proj.slug}`,
        name: proj.title,
      })),
    },
  };

  return (
    <div ref={pageRef} className="relative min-h-screen pt-[116px] sm:pt-28 pb-24 overflow-x-clip">
      <SEO
        title="Projects & Case Studies"
        description="Explore Syntax Studio production web applications, SaaS platforms, e-commerce systems, and scalable REST API case studies."
        path="/projects"
        image="/images/og-projects.png"
        imageAlt="Syntax Studio — Production Web Apps & Case Studies Portfolio"
        structuredData={projectsSchema}
      />

      {/* Ambient aurora glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none -z-10">
        <div
          data-gsap-parallax="-26"
          className="aurora-glow absolute top-12 left-1/2 -translate-x-1/2 w-[320px] sm:w-[700px] h-[280px] rounded-full"
        />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="max-w-4xl mb-12">
          <Badge
            variant="emerald"
            mono
            size="md"
            icon={<Sparkles className="w-3.5 h-3.5" />}
            className="mb-5"
          >
            {settings?.projectsPageBadge || '// Case Studies & Production Portfolio'}
          </Badge>
          <h1 className="font-display text-4xl sm:text-6xl font-bold text-ink mb-4 tracking-tight leading-tight">
            <KineticText
              text={`${settings?.projectsPageTitle || 'Selected Projects &'} Case Studies`}
              highlightWords={['Case', 'Studies']}
              highlightClassName="gradient-text-emerald"
            />
          </h1>
          <p className="text-base sm:text-lg text-ink-muted leading-relaxed max-w-2xl mb-10">
            {settings?.projectsPageSubtitle ||
              'Explore real-world software, web applications, high-concurrency systems, and e-commerce platforms engineered by our full-stack studio.'}
          </p>

          {/* Guarantee badges */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
            {GUARANTEE_BADGES.map(({ icon: Icon, title, sub }) => (
              <div
                key={title}
                className="p-3.5 rounded-xl border border-border bg-surface shadow-card flex items-center gap-3 hover:border-emerald-300 transition-colors"
              >
                <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-ink truncate">{title}</div>
                  <div className="text-[11px] text-ink-muted truncate">{sub}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Filter / Search / Sort Bar */}
        <Card variant="default" className="mb-10 overflow-visible">
          <div className="px-5 pt-5 pb-4 space-y-4">
            <div className="flex flex-col lg:flex-row items-stretch lg:items-start justify-between gap-4">
              {/* Category pills */}
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by category">
                {categories.map((cat) => {
                  const count =
                    cat === 'All'
                      ? projects.length
                      : projects.filter((p) => p.category?.toLowerCase() === cat.toLowerCase()).length;
                  const isActive = activeCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => handleCategoryChange(cat)}
                      className={`relative px-3.5 py-1.5 rounded-lg text-xs font-mono font-medium transition-colors flex items-center gap-1.5 border ${
                        isActive
                          ? 'border-emerald-700 text-white dark:border-[#E8A33D] dark:text-[#0B0F14] font-semibold'
                          : 'bg-canvas-subtle border-border text-ink-muted hover:text-ink hover:border-border-strong'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="projects-cat-pill"
                          transition={shouldReduceMotion ? { duration: 0 } : SNAPPY_SPRING}
                          className="absolute inset-0 rounded-lg bg-emerald-700 dark:bg-[#E8A33D] shadow-emerald-sm dark:shadow-glow-amber"
                        />
                      )}
                      <span className="relative z-10">{cat}</span>
                      <span
                        className={`relative z-10 text-[10px] px-1.5 py-0.5 rounded-full font-bold tabular-nums ${
                          isActive ? 'bg-white/20 text-white dark:bg-[#0B0F14]/20 dark:text-[#0B0F14]' : 'bg-surface border border-border text-ink-muted'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Right controls */}
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {/* Live-only toggle */}
                <button
                  type="button"
                  aria-pressed={onlyLiveDemos}
                  onClick={handleToggleLive}
                  className={`h-8 px-3 rounded-lg text-xs font-mono transition-colors flex items-center gap-2 border ${
                    onlyLiveDemos
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800 font-semibold'
                      : 'border-border bg-canvas-subtle text-ink-muted hover:text-ink hover:border-border-strong'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      onlyLiveDemos ? 'bg-emerald-600 animate-pulse' : 'bg-ink-subtle'
                    }`}
                  />
                  Live Only
                </button>

                {/* Sort dropdown */}
                <div className="relative" ref={sortMenuRef}>
                  <button
                    type="button"
                    aria-label="Sort projects"
                    aria-expanded={showSortMenu}
                    aria-haspopup="listbox"
                    onClick={() => setShowSortMenu((p) => !p)}
                    className="h-8 px-3 rounded-lg text-xs font-mono border border-border bg-canvas-subtle text-ink-muted hover:text-ink hover:border-border-strong transition-colors flex items-center gap-1.5"
                  >
                    <ArrowDownUp className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{activeSortLabel}</span>
                    <ChevronRight
                      className={`w-3 h-3 transition-transform ${showSortMenu ? 'rotate-90' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                  <AnimatePresence>
                    {showSortMenu && (
                      <motion.div
                        role="listbox"
                        aria-label="Sort options"
                        initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -6, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.97 }}
                        transition={{ duration: 0.14 }}
                        className="absolute right-0 top-10 z-50 w-48 rounded-xl border border-border bg-surface shadow-elevated overflow-hidden py-1"
                      >
                        {SORT_OPTIONS.map((opt) => {
                          const isSelected = sortBy === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => handleSortChange(opt.value)}
                              className={`w-full px-3.5 py-2 text-xs font-mono text-left flex items-center gap-2 transition-colors ${
                                isSelected
                                  ? 'bg-emerald-50 text-emerald-800 font-semibold'
                                  : 'text-ink-muted hover:text-ink hover:bg-canvas-subtle'
                              }`}
                            >
                              {isSelected ? (
                                <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
                              ) : (
                                <span className="w-3.5 shrink-0" aria-hidden="true" />
                              )}
                              <span>{opt.label}</span>
                            </button>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Per-page selector */}
                <div className="flex items-center gap-1 min-h-[44px] sm:min-h-[36px] px-2 rounded-lg border border-border bg-canvas-subtle">
                  <span className="text-[11px] font-mono text-ink-muted mr-1 hidden sm:inline">Per page:</span>
                  {PER_PAGE_OPTIONS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      aria-label={`Show ${n} projects per page`}
                      aria-pressed={itemsPerPage === n}
                      onClick={() => handlePerPageChange(n)}
                      className={`min-w-[44px] min-h-[44px] sm:min-w-[30px] sm:min-h-[26px] rounded text-[11px] font-mono font-semibold transition-colors flex items-center justify-center ${
                        itemsPerPage === n
                          ? 'bg-emerald-700 text-white dark:bg-[#E8A33D] dark:text-[#0B0F14]'
                          : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>

                {/* Search */}
                <div className="relative">
                  <Search
                    className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-ink-subtle pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    aria-label="Search projects by stack or title"
                    value={searchQuery}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    placeholder="Search stack, title…"
                    className="min-h-[44px] sm:min-h-[36px] pl-8 pr-8 rounded-lg bg-surface border border-border text-xs font-mono text-ink placeholder:text-ink-subtle focus:border-emerald-600 dark:focus:border-[#5FC8C8] outline-none transition-colors w-full sm:w-56"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      aria-label="Clear search query"
                      onClick={() => handleSearchChange('')}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[32px] min-h-[32px] flex items-center justify-center text-ink-muted hover:text-ink"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                {/* Reset */}
                {isFiltered && (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="min-h-[44px] sm:min-h-[36px] px-3 rounded-lg text-xs font-mono text-emerald-700 hover:bg-emerald-50 dark:text-[#5FC8C8] dark:hover:bg-[#5FC8C8]/15 font-semibold flex items-center gap-1 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" /> Reset
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Bottom row: results summary */}
          <div className="px-5 py-3 border-t border-border bg-canvas-subtle/60 rounded-b-2xl flex flex-wrap items-center justify-between gap-3 text-[11px] font-mono text-ink-muted">
            <div className="flex items-center gap-4">
              <span className="tabular-nums">
                <span className="text-ink font-semibold">{filteredProjects.length}</span> of{' '}
                <span className="text-ink font-semibold">{projects.length}</span> projects
                {isFiltered && <span className="text-emerald-700 font-semibold ml-1.5">(filtered)</span>}
              </span>
              {onlyLiveDemos && (
                <span className="text-emerald-700 flex items-center gap-1 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> Live filter on
                </span>
              )}
            </div>
            {totalPages > 1 && (
              <span className="text-ink-muted tabular-nums">
                Page <span className="text-emerald-700 font-semibold">{safePage}</span> /{' '}
                <span className="text-ink font-semibold">{totalPages}</span> —{' '}
                <span className="text-ink font-semibold">
                  {startIndex + 1}–{endIndex}
                </span>{' '}
                shown
              </span>
            )}
          </div>
        </Card>

        {/* Projects Grid */}
        <div ref={gridRef}>
          <h2 className="sr-only">Published Engineering Case Studies</h2>
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: itemsPerPage }).map((_, n) => (
                <ProjectSkeleton key={n} />
              ))}
            </div>
          ) : pageProjects.length > 0 ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {pageProjects.map((project) => (
                  <div key={project.id || project.slug} className="h-full">
                    <ProjectCard project={project} />
                  </div>
                ))}
              </div>

              <Pagination
                currentPage={safePage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
                totalItems={sortedProjects.length}
                startIdx={startIndex}
                endIdx={endIndex}
              />
            </>
          ) : (
            <EmptyState
              icon={FolderSearch}
              title="No matching projects"
              description="No projects match your current search or filter. Try adjusting the category, search term, or live demo filter."
              action={{ label: 'Reset All Filters', onClick: resetAllFilters }}
            />
          )}
        </div>

        {/* Quick Nav: Jump to page */}
        {!loading && totalPages > 3 && (
          <div className="mt-8 flex items-center justify-center gap-3 flex-wrap">
            <span className="text-xs font-mono text-ink-muted">Jump to page:</span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => handlePageChange(p)}
                  className={`min-w-[44px] min-h-[44px] sm:min-w-[32px] sm:min-h-[32px] rounded-lg text-[11px] font-mono font-semibold transition-colors ${
                    safePage === p
                      ? 'bg-emerald-700 text-white dark:bg-[#E8A33D] dark:text-[#0B0F14]'
                      : 'bg-surface border border-border text-ink-muted hover:text-ink hover:border-emerald-300 dark:hover:border-[#5FC8C8]/40'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* CTA Banner */}
        <Card
          variant="elevated"
          className="mt-20 relative overflow-hidden bg-gradient-to-br from-surface via-surface to-emerald-50/60 dark:to-[#1A2230]/80"
        >
          <div className="relative p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
            <div className="max-w-xl space-y-3">
              <Badge variant="emerald" mono size="sm" icon={<Sparkles className="w-3 h-3" />}>
                Ready for your own production deployment?
              </Badge>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
                Need a high-performance system engineered for your company?
              </h2>
              <p className="text-sm text-ink-muted leading-relaxed">
                Get an architectural blueprint, transparent scope breakdown, and upfront timeline directly from Akshat &amp; Vasu within 24 hours.
              </p>

              <div className="flex flex-wrap gap-2 pt-1">
                {[
                  { icon: Rocket, label: `${projects.length || 0}+ shipped` },
                  {
                    icon: Star,
                    label: (() => {
                      const rated = projects.filter((p) => Number(p.customerRating) > 0);
                      if (!rated.length) return '5.0 client rating';
                      const avg =
                        rated.reduce((s, p) => s + Number(p.customerRating), 0) / rated.length;
                      return `${avg.toFixed(1)} avg rating`;
                    })(),
                  },
                  { icon: Eye, label: '<24h response' },
                  { icon: Code2, label: 'Day-1 repo transfer' },
                ].map(({ icon: Icon, label }) => (
                  <Badge
                    key={label}
                    variant="outline"
                    mono
                    size="sm"
                    icon={<Icon className="w-3 h-3 text-emerald-700" />}
                  >
                    {label}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0 w-full md:w-auto">
              <MagneticButton>
                <Button as={Link} viewTransition to="/contact" variant="primary" size="lg">
                  Discuss Your Architecture →
                </Button>
              </MagneticButton>
              <Button as={Link} viewTransition to="/services" variant="outline" size="lg">
                Explore Services
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
