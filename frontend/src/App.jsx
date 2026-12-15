import React, { useEffect, lazy, Suspense } from 'react';
import { Routes, Route, useLocation, Link } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import QuickActionPill from './components/QuickActionPill';
import CommandPalette from './components/CommandPalette';
import SEO from './components/SEO';
import { ReadingProgressBar } from './components/MotionPrimitives';
import { useLenisGsapSync, getLenisInstance } from './motion/useSmoothScrollAndGsap';
import { initAnalytics, trackPageView } from './utils/analytics';

// Keep landing page eager for fast LCP; lazy-load secondary and admin routes
import HomePage from './pages/HomePage';
const ProjectsPage = lazy(() => import('./pages/ProjectsPage'));
const ProjectDetailPage = lazy(() => import('./pages/ProjectDetailPage'));
const ServicesPage = lazy(() => import('./pages/ServicesPage'));
const ServiceDetailPage = lazy(() => import('./pages/ServiceDetailPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const TeamPage = lazy(() => import('./pages/TeamPage'));
const MemberPortfolioPage = lazy(() => import('./pages/MemberPortfolioPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'));
const ProjectNotAvailablePage = lazy(() => import('./pages/ProjectNotAvailablePage'));
const TermsPage = lazy(() => import('./pages/TermsPage'));
const PrivacyPolicyPage = lazy(() => import('./pages/PrivacyPolicyPage'));
const BlogPage = lazy(() => import('./pages/BlogPage'));
const BlogPostDetailPage = lazy(() => import('./pages/BlogPostDetailPage'));

function RouteLoader() {
  return (
    <div className="min-h-[60vh] max-w-5xl mx-auto px-5 sm:px-8 pt-32 pb-20 space-y-6" role="status" aria-label="Loading page content">
      <div className="h-5 w-40 rounded-full bg-surface2 border border-border/60 skeleton-shimmer" />
      <div className="h-12 w-3/4 rounded-xl bg-surface2 skeleton-shimmer" />
      <div className="h-5 w-1/2 rounded-lg bg-surface2 skeleton-shimmer" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
        <div className="h-52 rounded-2xl bg-surface2 border border-border/50 skeleton-shimmer" />
        <div className="h-52 rounded-2xl bg-surface2 border border-border/50 skeleton-shimmer" />
      </div>
      <span className="sr-only">Loading page content</span>
    </div>
  );
}

// Scroll to top on route change or scroll to hash anchor (synced with Lenis)
function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const lenis = getLenisInstance();

    if (hash) {
      setTimeout(() => {
        const el = document.getElementById(hash.replace('#', ''));
        if (el) {
          if (lenis && !prefersReducedMotion) {
            lenis.scrollTo(el, { offset: -88, duration: 0.9 });
          } else {
            el.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
          }
        }
      }, 60);
      return;
    }

    if (lenis) {
      lenis.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash]);
  return null;
}

// Track SPA page views in Google Analytics 4
function AnalyticsTracker() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    initAnalytics();
  }, []);
  useEffect(() => {
    const id = setTimeout(() => {
      trackPageView(`${pathname}${search}`);
    }, 0);
    return () => clearTimeout(id);
  }, [pathname, search]);
  return null;
}

// 404 NotFound Page
function NotFoundPage() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-5 py-32 space-y-5">
      <SEO
        title="404 — Page Not Found"
        description="The requested page could not be found on Syntax Studio."
        path="/404"
        noindex
      />
      <span className="font-mono text-xs text-amber px-3 py-1 rounded-full bg-amber/10 border border-amber/30">
        // 404 — PAGE NOT FOUND
      </span>
      <h1 className="font-display text-4xl sm:text-6xl font-bold text-text">
        Resource Not Found
      </h1>
      <p className="text-sm text-muted max-w-md">
        The requested path does not exist on this agency server. Explore our work, services, or get in touch directly.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link
          viewTransition
          to="/"
          className="px-5 py-2.5 rounded-lg bg-amber text-ink font-mono text-xs font-semibold hover:bg-amber/90 transition-all btn-micro"
        >
          return_home()
        </Link>
        <Link
          viewTransition
          to="/projects"
          className="px-4 py-2.5 rounded-lg border border-border bg-surface text-text font-mono text-xs hover:border-cyan transition-all btn-micro"
        >
          browse_projects()
        </Link>
        <Link
          viewTransition
          to="/services"
          className="px-4 py-2.5 rounded-lg border border-border bg-surface text-text font-mono text-xs hover:border-cyan transition-all btn-micro"
        >
          view_services()
        </Link>
        <Link
          viewTransition
          to="/contact"
          className="px-4 py-2.5 rounded-lg border border-border bg-surface text-cyan font-mono text-xs hover:border-cyan transition-all btn-micro"
        >
          start_project()
        </Link>
      </div>
    </div>
  );
}

export default function App() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  useLenisGsapSync({ disabled: isAdminRoute });

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-ink text-text flex flex-col relative selection:bg-amber/30 selection:text-text overflow-x-clip max-w-full">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-amber focus:text-ink focus:font-mono focus:text-xs focus:font-bold"
        >
          Skip to main content
        </a>

        {/* Top Scroll Progress Indicator (CSS scroll-driven with rAF fallback) */}
        {!isAdminRoute && <ReadingProgressBar />}

        {/* Background Dot-Grid Overlay */}
        <div className="dot-grid fixed inset-0 pointer-events-none opacity-20 z-0" />

        <ScrollToTop />
        <AnalyticsTracker />
        <Navbar />

        <main id="main-content" className="flex-1 relative z-10 w-full min-w-0 max-w-full overflow-x-clip">
          <Suspense fallback={<RouteLoader />}>
            <div key={location.pathname} className="page-enter">
              <Routes location={location}>
                <Route path="/" element={<HomePage />} />
                <Route path="/projects" element={<ProjectsPage />} />
                <Route path="/projects/:slug" element={<ProjectDetailPage />} />
                <Route path="/services" element={<ServicesPage />} />
                <Route path="/services/:slug" element={<ServiceDetailPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/team" element={<TeamPage />} />
                <Route path="/team/:slug" element={<MemberPortfolioPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/blog" element={<BlogPage />} />
                <Route path="/blog/:slug" element={<BlogPostDetailPage />} />
                <Route path="/terms" element={<TermsPage />} />
                <Route path="/privacy" element={<PrivacyPolicyPage />} />
                <Route path="/admin" element={<AdminDashboardPage />} />
                <Route path="/not-available" element={<ProjectNotAvailablePage />} />
                <Route path="/404" element={<ProjectNotAvailablePage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </div>
          </Suspense>
        </main>

        <QuickActionPill />
        {!isAdminRoute && <CommandPalette />}
        <Footer />
      </div>
    </MotionConfig>
  );
}
