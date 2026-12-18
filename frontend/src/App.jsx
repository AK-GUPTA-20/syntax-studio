import React, { Component, useEffect, lazy, Suspense } from 'react';
import { Routes, Route, useLocation, Link } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import QuickActionPill from './components/QuickActionPill';
import SEO from './components/SEO';
import { ReadingProgressBar } from './components/MotionPrimitives';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider, Button, Badge } from './components/ui';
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
const CommandPalette = lazy(() => import('./components/CommandPalette'));

function RouteLoader() {
  return (
    <div
      className="min-h-[60vh] max-w-5xl mx-auto px-5 sm:px-8 pt-32 pb-20 space-y-6"
      role="status"
      aria-label="Loading page content"
    >
      <div className="h-5 w-40 rounded-full bg-canvas-subtle border border-border skeleton-shimmer" />
      <div className="h-12 w-3/4 rounded-xl bg-canvas-subtle border border-border/60 skeleton-shimmer" />
      <div className="h-5 w-1/2 rounded-lg bg-canvas-subtle border border-border/60 skeleton-shimmer" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
        <div className="h-52 rounded-2xl bg-surface border border-border shadow-card skeleton-shimmer" />
        <div className="h-52 rounded-2xl bg-surface border border-border shadow-card skeleton-shimmer" />
      </div>
      <span className="sr-only">Loading page content</span>
    </div>
  );
}

// Scroll to top on route change or scroll to hash anchor (synced with Lenis + dynamic mount observer)
function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const lenis = getLenisInstance();

    if (hash) {
      const targetId = hash.replace('#', '');
      const scrollToTarget = (el) => {
        if (!el) return false;
        if (lenis && !prefersReducedMotion) {
          lenis.scrollTo(el, { offset: -88, duration: 0.9 });
        } else {
          el.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
        }
        return true;
      };

      let observer = null;
      let fallbackTimer = null;
      const timerId = setTimeout(() => {
        if (scrollToTarget(document.getElementById(targetId))) return;
        observer = new MutationObserver(() => {
          const el = document.getElementById(targetId);
          if (scrollToTarget(el)) {
            observer?.disconnect();
            if (fallbackTimer) clearTimeout(fallbackTimer);
          }
        });
        observer.observe(document.body, { childList: true, subtree: true });
        fallbackTimer = setTimeout(() => observer?.disconnect(), 2500);
      }, 60);

      return () => {
        clearTimeout(timerId);
        if (fallbackTimer) clearTimeout(fallbackTimer);
        observer?.disconnect();
      };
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

// Light Editorial 404 NotFound Page
function NotFoundPage() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-5 py-32 space-y-5">
      <SEO
        title="404 — Page Not Found"
        description="The requested page could not be found on Syntax Studio."
        path="/404"
        noindex
      />
      <Badge variant="emerald" size="md" mono dot>
        404 — PAGE NOT FOUND
      </Badge>
      <h1 className="font-display text-4xl sm:text-6xl font-bold text-ink tracking-tight">
        Resource Not Found
      </h1>
      <p className="text-sm sm:text-base text-ink-muted max-w-md leading-relaxed">
        The requested path does not exist on this agency server. Explore our work, services, or get in touch directly.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Button as={Link} viewTransition to="/" variant="primary" size="md">
          Return Home
        </Button>
        <Button as={Link} viewTransition to="/projects" variant="outline" size="md">
          Browse Projects
        </Button>
        <Button as={Link} viewTransition to="/services" variant="outline" size="md">
          View Services
        </Button>
        <Button as={Link} viewTransition to="/contact" variant="soft" size="md">
          Start a Project
        </Button>
      </div>
    </div>
  );
}

class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error, info) {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-5 py-24 space-y-4">
          <Badge variant="red" size="md" mono>
            RENDER_RECOVERY
          </Badge>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
            Something went wrong while rendering this view
          </h1>
          <p className="text-sm text-ink-muted max-w-md font-mono break-words">
            {this.state.message}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button
              variant="primary"
              size="md"
              onClick={() => this.setState({ hasError: false, message: '' })}
            >
              Try Again
            </Button>
            <Button
              variant="outline"
              size="md"
              onClick={() => window.location.reload()}
            >
              Reload Page
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  useLenisGsapSync({ disabled: isAdminRoute });

  return (
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        <ToastProvider>
          <div className="min-h-screen bg-canvas text-ink flex flex-col relative selection:bg-emerald-100 selection:text-emerald-900 dark:selection:bg-[#E8A33D]/30 dark:selection:text-[#E8EDF2] overflow-x-clip max-w-full">
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-emerald-700 focus:text-white dark:focus:bg-[#E8A33D] dark:focus:text-[#0B0F14] focus:font-mono focus:text-xs focus:font-semibold shadow-elevated"
            >
              Skip to main content
            </a>

            {/* Top Scroll Progress Indicator (CSS scroll-driven with rAF fallback) */}
            {!isAdminRoute && <ReadingProgressBar />}

            {/* Subtle Architectural Dot-Grid Overlay */}
            <div className="dot-grid fixed inset-0 pointer-events-none opacity-45 dark:opacity-25 z-0" aria-hidden="true" />

          <ScrollToTop />
          <AnalyticsTracker />
          {!isAdminRoute && <Navbar />}
          {!isAdminRoute && (
            <Suspense fallback={null}>
              <CommandPalette />
            </Suspense>
          )}

          <main id="main-content" className="flex-1 relative z-10 w-full min-w-0 max-w-full overflow-x-clip">
            <AppErrorBoundary>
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
                    <Route path="/404" element={<NotFoundPage />} />
                    <Route path="*" element={<NotFoundPage />} />
                  </Routes>
                </div>
              </Suspense>
            </AppErrorBoundary>
          </main>

          {!isAdminRoute && <QuickActionPill />}
          {!isAdminRoute && <Footer />}
        </div>
      </ToastProvider>
    </MotionConfig>
    </ThemeProvider>
  );
}
