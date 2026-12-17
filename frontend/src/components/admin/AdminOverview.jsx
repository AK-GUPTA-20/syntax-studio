import React, { useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { AnimatedMetric } from '../MotionPrimitives';
import { STUDIO_EASE } from '../../motion/variants';
import {
  Layers,
  Mail,
  Star,
  BookOpen,
  ShieldCheck,
  TrendingUp,
  Activity,
  Plus,
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  Server,
  Sparkles,
  Clock,
  ShieldAlert,
  Lock,
  Briefcase,
  Users,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, Badge, Button, EmptyState } from '../ui';
import { parseBudgetAmount } from '../../utils/paymentHelpers';

export default function AdminOverview({
  projects = [],
  services = [],
  inquiries = [],
  blogPosts = [],
  testimonials = [],
  team = [],
  auditLogs = [],
  healthData = null,
  currencySymbol = '₹',
  onNavigateTab,
  onNewProject,
  onNewBlogPost,
  onRefreshData,
}) {
  const shouldReduceMotion = useReducedMotion();

  const inquiryStats = useMemo(() => {
    const unread = inquiries.filter((i) => !i.status || i.status === 'unread').length;
    const inReview = inquiries.filter((i) => i.status === 'in_review').length;
    const contacted = inquiries.filter((i) => i.status === 'contacted').length;
    const closed = inquiries.filter((i) => ['closed', 'archived'].includes(i.status)).length;
    const total = inquiries.length;

    let estimatedPipeline = 0;
    let collectedRevenue = 0;
    inquiries.forEach((inq) => {
      const amount = parseBudgetAmount(inq);
      estimatedPipeline += amount;
      if (inq.paymentStatus === 'paid') {
        collectedRevenue += amount;
      } else if (inq.paymentStatus === 'advance_paid') {
        collectedRevenue += Math.round(amount * 0.4);
      }
    });

    const verifiedCount = inquiries.filter(
      (i) => i.isEmailVerified || i.isPhoneVerified || i.verificationMethod
    ).length;
    const verifiedPercent = total > 0 ? Math.round((verifiedCount / total) * 100) : 0;

    return {
      unread,
      inReview,
      contacted,
      closed,
      total,
      estimatedPipeline,
      collectedRevenue,
      verifiedCount,
      verifiedPercent,
    };
  }, [inquiries]);

  const avgRating = useMemo(() => {
    if (!testimonials.length) return '0.0';
    const sum = testimonials.reduce((acc, t) => acc + (Number(t.rating) || 5), 0);
    return (sum / testimonials.length).toFixed(1);
  }, [testimonials]);

  const contentStats = useMemo(() => {
    const publishedArticles = blogPosts.filter((p) => p.published !== false).length;
    const draftArticles = blogPosts.length - publishedArticles;
    const featuredProjects = projects.filter((p) => p.featured !== false).length;
    const activeServices = services.filter((s) => s.enabled !== false).length;

    const categoryMap = new Map();
    projects.forEach((p) => {
      const cat = p.category || 'Uncategorized';
      categoryMap.set(cat, (categoryMap.get(cat) || 0) + 1);
    });
    const projectCategories = Array.from(categoryMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return {
      publishedArticles,
      draftArticles,
      featuredProjects,
      activeServices,
      projectCategories,
    };
  }, [blogPosts, projects, services]);

  const securityStats = useMemo(() => {
    const blocked = auditLogs.filter((l) => l.status === 'BLOCKED').length;
    const failures = auditLogs.filter((l) => l.status === 'FAILURE').length;
    const success = auditLogs.filter((l) => l.status === 'SUCCESS').length;
    const total = auditLogs.length;
    return { blocked, failures, success, total };
  }, [auditLogs]);

  // SVG Donut ring segments for Inquiry Pipeline Status
  const donutSegments = useMemo(() => {
    const stages = [
      { key: 'unread', label: 'Unread', count: inquiryStats.unread, color: '#D97706' },
      { key: 'in_review', label: 'In Review', count: inquiryStats.inReview, color: '#0D9488' },
      { key: 'contacted', label: 'Contacted', count: inquiryStats.contacted, color: '#059669' },
      { key: 'closed', label: 'Closed', count: inquiryStats.closed, color: '#64748B' },
    ];
    const total = inquiryStats.total;
    const radius = 38;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;

    return stages.map((stage) => {
      const ratio = total > 0 ? stage.count / total : 0;
      const dash = ratio * circumference;
      const segment = {
        ...stage,
        pct: Math.round(ratio * 100),
        dashArray: `${dash} ${circumference - dash}`,
        dashOffset: -offset,
      };
      offset += dash;
      return segment;
    });
  }, [inquiryStats]);

  const isHealthy = !healthData || healthData.status === 'ok' || healthData.status === 'healthy';

  return (
    <div className="space-y-6">
      {/* Executive Welcome Header */}
      <Card padding="md" className="bg-gradient-to-br from-surface via-surface to-emerald-50/40 dark:to-[#1A2230]/80">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="emerald" size="sm" dot mono>
                LIVE OPERATIONS
              </Badge>
              <Badge variant={isHealthy ? 'teal' : 'amber'} size="sm" mono>
                <Server className="w-3 h-3" aria-hidden="true" />
                {healthData?.status === 'ok' ? 'API Online' : 'Operational'}
              </Badge>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
              Executive Studio Dashboard
            </h2>
            <p className="text-sm text-ink-muted">
              Real-time client pipeline, published portfolio assets, and security audit telemetry.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
              onClick={onRefreshData}
            >
              Sync Data
            </Button>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              onClick={onNewBlogPost}
            >
              New Article
            </Button>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              onClick={onNewProject}
            >
              New Case Study
            </Button>
          </div>
        </div>
      </Card>

      {/* KPI Cards Grid (6 real-data metrics) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {/* KPI 1: Client Inquiries */}
        <button
          type="button"
          onClick={() => onNavigateTab?.('inquiries')}
          className="p-5 rounded-2xl bg-surface border border-border shadow-card hover:border-emerald-300 dark:hover:border-[#E8A33D]/50 hover:shadow-card-hover transition-all text-left group w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-[#E8A33D]"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700 dark:bg-[#E8A33D]/15 dark:border-[#E8A33D]/30 dark:text-[#E8A33D]">
              <Mail size={19} aria-hidden="true" />
            </div>
            {inquiryStats.unread > 0 ? (
              <Badge variant="amber" size="sm" mono>
                {inquiryStats.unread} new
              </Badge>
            ) : (
              <Badge variant="neutral" size="sm" mono>
                CRM
              </Badge>
            )}
          </div>
          <div className="text-2xl font-display font-bold text-ink group-hover:text-emerald-700 dark:group-hover:text-[#E8A33D] transition-colors">
            <AnimatedMetric value={inquiryStats.total} />
          </div>
          <div className="text-xs font-semibold text-ink-muted mt-1">Client Inquiries</div>
          <div className="text-[11px] font-mono text-emerald-700 dark:text-[#6FCF97] mt-2 flex items-center gap-1">
            <CheckCircle2 size={12} aria-hidden="true" />
            {inquiryStats.total > 0 ? `${inquiryStats.verifiedPercent}% verified` : 'No leads yet'}
          </div>
        </button>

        {/* KPI 2: Estimated Pipeline */}
        <Card variant="default" padding="none" className="p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 dark:bg-[#6FCF97]/15 dark:border-[#6FCF97]/30 dark:text-[#6FCF97]">
              <TrendingUp size={19} aria-hidden="true" />
            </div>
            <Badge variant="emerald" size="sm" mono>
              Pipeline
            </Badge>
          </div>
          <div className="text-2xl font-display font-bold text-ink tabular-nums">
            {currencySymbol}{inquiryStats.estimatedPipeline.toLocaleString('en-IN')}
          </div>
          <div className="text-xs font-semibold text-ink-muted mt-1">Est. Project Pipeline</div>
          <div className="text-[11px] font-mono text-ink-subtle mt-2">
            {inquiryStats.collectedRevenue > 0
              ? `${currencySymbol}${inquiryStats.collectedRevenue.toLocaleString('en-IN')} collected`
              : `Across ${inquiryStats.total} ${inquiryStats.total === 1 ? 'lead' : 'leads'}`}
          </div>
        </Card>

        {/* KPI 3: Portfolio Projects */}
        <button
          type="button"
          onClick={() => onNavigateTab?.('projects')}
          className="p-5 rounded-2xl bg-surface border border-border shadow-card hover:border-emerald-300 dark:hover:border-[#5FC8C8]/50 hover:shadow-card-hover transition-all text-left group w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-[#E8A33D]"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700 dark:bg-[#5FC8C8]/15 dark:border-[#5FC8C8]/30 dark:text-[#5FC8C8]">
              <Layers size={19} aria-hidden="true" />
            </div>
            <Badge variant="teal" size="sm" mono>
              Portfolio
            </Badge>
          </div>
          <div className="text-2xl font-display font-bold text-ink group-hover:text-emerald-700 dark:group-hover:text-[#5FC8C8] transition-colors">
            <AnimatedMetric value={projects.length} />
          </div>
          <div className="text-xs font-semibold text-ink-muted mt-1">Case Studies</div>
          <div className="text-[11px] font-mono text-ink-subtle mt-2">
            {contentStats.featuredProjects} featured on home
          </div>
        </button>

        {/* KPI 4: Articles / Blog */}
        <button
          type="button"
          onClick={() => onNavigateTab?.('blog')}
          className="p-5 rounded-2xl bg-surface border border-border shadow-card hover:border-emerald-300 dark:hover:border-[#E8A33D]/50 hover:shadow-card-hover transition-all text-left group w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-[#E8A33D]"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 dark:bg-[#6FCF97]/15 dark:border-[#6FCF97]/30 dark:text-[#6FCF97]">
              <BookOpen size={19} aria-hidden="true" />
            </div>
            <Badge variant="emerald" size="sm" mono>
              Blog
            </Badge>
          </div>
          <div className="text-2xl font-display font-bold text-ink group-hover:text-emerald-700 dark:group-hover:text-[#E8A33D] transition-colors">
            <AnimatedMetric value={blogPosts.length} />
          </div>
          <div className="text-xs font-semibold text-ink-muted mt-1">Articles &amp; Logs</div>
          <div className="text-[11px] font-mono text-ink-subtle mt-2">
            {contentStats.publishedArticles} published • {contentStats.draftArticles} drafts
          </div>
        </button>

        {/* KPI 5: Client Satisfaction */}
        <button
          type="button"
          onClick={() => onNavigateTab?.('testimonials')}
          className="p-5 rounded-2xl bg-surface border border-border shadow-card hover:border-emerald-300 dark:hover:border-[#E8A33D]/50 hover:shadow-card-hover transition-all text-left group w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-[#E8A33D]"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700 dark:bg-[#E8A33D]/15 dark:border-[#E8A33D]/30 dark:text-[#E8A33D]">
              <Star size={19} aria-hidden="true" />
            </div>
            <Badge variant="amber" size="sm" mono>
              Reviews
            </Badge>
          </div>
          <div className="text-2xl font-display font-bold text-ink group-hover:text-emerald-700 dark:group-hover:text-[#E8A33D] transition-colors flex items-center gap-1.5">
            <AnimatedMetric value={avgRating} />
            <Star size={16} className="text-amber-500 fill-amber-500 dark:text-[#E8A33D] dark:fill-[#E8A33D]" aria-hidden="true" />
          </div>
          <div className="text-xs font-semibold text-ink-muted mt-1">Client Satisfaction</div>
          <div className="text-[11px] font-mono text-ink-subtle mt-2">
            {testimonials.length} verified {testimonials.length === 1 ? 'review' : 'reviews'}
          </div>
        </button>

        {/* KPI 6: Security Audit Events */}
        <button
          type="button"
          onClick={() => onNavigateTab?.('audit')}
          className="p-5 rounded-2xl bg-surface border border-border shadow-card hover:border-emerald-300 dark:hover:border-[#5FC8C8]/50 hover:shadow-card-hover transition-all text-left group w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-[#E8A33D]"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 dark:bg-[#6FCF97]/15 dark:border-[#6FCF97]/30 dark:text-[#6FCF97]">
              <ShieldCheck size={19} aria-hidden="true" />
            </div>
            <Badge variant={securityStats.blocked > 0 ? 'red' : 'emerald'} size="sm" mono>
              Security
            </Badge>
          </div>
          <div className="text-2xl font-display font-bold text-ink group-hover:text-emerald-700 dark:group-hover:text-[#5FC8C8] transition-colors">
            <AnimatedMetric value={securityStats.total} />
          </div>
          <div className="text-xs font-semibold text-ink-muted mt-1">Audit Events</div>
          <div className="text-[11px] font-mono text-emerald-700 dark:text-[#6FCF97] mt-2 flex items-center gap-1">
            <ShieldAlert size={12} aria-hidden="true" />
            {securityStats.blocked} blocked
          </div>
        </button>
      </div>

      {/* Quick Actions Strip */}
      <Card>
        <CardHeader className="py-3.5 sm:py-4">
          <div className="flex items-center justify-between gap-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="w-4 h-4 text-emerald-600" aria-hidden="true" />
              Quick Operations
            </CardTitle>
            <span className="text-xs font-mono text-ink-subtle">
              {contentStats.activeServices} active services • {team.length} team profiles
            </span>
          </div>
        </CardHeader>
        <CardContent className="p-4 sm:p-5">
          <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={onNewProject}
              className="p-3.5 rounded-xl bg-canvas-subtle border border-border hover:border-emerald-300 hover:bg-emerald-50/40 dark:hover:border-[#5FC8C8]/50 dark:hover:bg-[#1A2230] transition-all text-left group"
            >
              <div className="flex items-center justify-between text-emerald-700 dark:text-[#5FC8C8] mb-1.5">
                <span className="w-7 h-7 rounded-lg bg-emerald-100/80 dark:bg-[#5FC8C8]/15 flex items-center justify-center">
                  <Plus size={15} aria-hidden="true" />
                </span>
                <Layers size={14} className="text-ink-subtle group-hover:text-emerald-700 dark:group-hover:text-[#5FC8C8] transition-colors" aria-hidden="true" />
              </div>
              <div className="text-sm font-semibold text-ink">Publish Case Study</div>
              <div className="text-xs text-ink-muted mt-0.5">Add new portfolio work</div>
            </button>

            <button
              type="button"
              onClick={onNewBlogPost}
              className="p-3.5 rounded-xl bg-canvas-subtle border border-border hover:border-emerald-300 hover:bg-emerald-50/40 dark:hover:border-[#E8A33D]/50 dark:hover:bg-[#1A2230] transition-all text-left group"
            >
              <div className="flex items-center justify-between text-teal-700 dark:text-[#E8A33D] mb-1.5">
                <span className="w-7 h-7 rounded-lg bg-teal-100/80 dark:bg-[#E8A33D]/15 flex items-center justify-center">
                  <Plus size={15} aria-hidden="true" />
                </span>
                <BookOpen size={14} className="text-ink-subtle group-hover:text-teal-700 dark:group-hover:text-[#E8A33D] transition-colors" aria-hidden="true" />
              </div>
              <div className="text-sm font-semibold text-ink">Author Tech Dispatch</div>
              <div className="text-xs text-ink-muted mt-0.5">Write &amp; preview blog post</div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab?.('inquiries')}
              className="p-3.5 rounded-xl bg-canvas-subtle border border-border hover:border-emerald-300 hover:bg-emerald-50/40 dark:hover:border-[#6FCF97]/50 dark:hover:bg-[#1A2230] transition-all text-left group"
            >
              <div className="flex items-center justify-between text-amber-700 dark:text-[#6FCF97] mb-1.5">
                <span className="w-7 h-7 rounded-lg bg-amber-100/80 dark:bg-[#6FCF97]/15 flex items-center justify-center">
                  <Mail size={15} aria-hidden="true" />
                </span>
                <ArrowRight size={14} className="text-ink-subtle group-hover:text-emerald-700 dark:group-hover:text-[#6FCF97] transition-colors" aria-hidden="true" />
              </div>
              <div className="text-sm font-semibold text-ink">Review Leads CRM</div>
              <div className="text-xs text-ink-muted mt-0.5">
                {inquiryStats.unread} unread {inquiryStats.unread === 1 ? 'inquiry' : 'inquiries'}
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab?.('services')}
              className="p-3.5 rounded-xl bg-canvas-subtle border border-border hover:border-emerald-300 hover:bg-emerald-50/40 dark:hover:border-[#5FC8C8]/50 dark:hover:bg-[#1A2230] transition-all text-left group"
            >
              <div className="flex items-center justify-between text-emerald-700 dark:text-[#5FC8C8] mb-1.5">
                <span className="w-7 h-7 rounded-lg bg-emerald-100/80 dark:bg-[#5FC8C8]/15 flex items-center justify-center">
                  <Briefcase size={15} aria-hidden="true" />
                </span>
                <Users size={14} className="text-ink-subtle group-hover:text-emerald-700 dark:group-hover:text-[#5FC8C8] transition-colors" aria-hidden="true" />
              </div>
              <div className="text-sm font-semibold text-ink">Services &amp; Pricing</div>
              <div className="text-xs text-ink-muted mt-0.5">
                {contentStats.activeServices} active modules
              </div>
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Pipeline Breakdown + Portfolio & Security Telemetry Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Inquiry Conversion Pipeline + SVG Donut */}
        <Card className="flex flex-col justify-between">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                Inquiry Pipeline Breakdown
              </CardTitle>
              <Badge variant="neutral" mono>
                {inquiryStats.total} leads
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-5 flex-1">
            <div className="flex flex-col sm:flex-row items-center gap-6">
              {/* Lightweight SVG Donut Ring */}
              <div className="relative w-28 h-28 shrink-0">
                <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90" role="img" aria-label="Inquiry pipeline distribution chart">
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    fill="none"
                    stroke="currentColor"
                    className="text-border"
                    strokeWidth="12"
                  />
                  {inquiryStats.total > 0 &&
                    donutSegments.map((seg) =>
                      seg.count > 0 ? (
                        <circle
                          key={seg.key}
                          cx="50"
                          cy="50"
                          r="38"
                          fill="none"
                          stroke={seg.color}
                          strokeWidth="12"
                          strokeDasharray={seg.dashArray}
                          strokeDashoffset={seg.dashOffset}
                          strokeLinecap="butt"
                        />
                      ) : null
                    )}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="font-display text-lg font-bold text-ink leading-none">
                    {inquiryStats.total}
                  </span>
                  <span className="text-[10px] font-mono text-ink-muted mt-0.5">TOTAL</span>
                </div>
              </div>

              {/* Funnel Stage Bars */}
              <div className="flex-1 w-full space-y-3">
                {[
                  {
                    label: '1. Unread / New',
                    count: inquiryStats.unread,
                    barClass: 'bg-amber-600 dark:bg-[#E8A33D]',
                    textClass: 'text-amber-700 dark:text-[#E8A33D]',
                    delay: 0,
                  },
                  {
                    label: '2. In Review',
                    count: inquiryStats.inReview,
                    barClass: 'bg-teal-600 dark:bg-[#5FC8C8]',
                    textClass: 'text-teal-700 dark:text-[#5FC8C8]',
                    delay: 0.06,
                  },
                  {
                    label: '3. Contacted',
                    count: inquiryStats.contacted,
                    barClass: 'bg-emerald-600 dark:bg-[#6FCF97]',
                    textClass: 'text-emerald-700 dark:text-[#6FCF97]',
                    delay: 0.12,
                  },
                  {
                    label: '4. Closed / Archived',
                    count: inquiryStats.closed,
                    barClass: 'bg-ink-subtle',
                    textClass: 'text-ink-muted',
                    delay: 0.18,
                  },
                ].map((stage) => {
                  const pct = inquiryStats.total > 0 ? Math.round((stage.count / inquiryStats.total) * 100) : 0;
                  return (
                    <div key={stage.label}>
                      <div className="flex justify-between text-xs font-mono mb-1">
                        <span className={`font-semibold ${stage.textClass}`}>{stage.label}</span>
                        <span className="text-ink font-semibold">
                          {stage.count} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-canvas-subtle overflow-hidden border border-border">
                        <motion.div
                          className={`h-full w-full origin-left rounded-full ${stage.barClass}`}
                          initial={shouldReduceMotion ? false : { scaleX: 0 }}
                          animate={{ scaleX: inquiryStats.total > 0 ? stage.count / inquiryStats.total : 0 }}
                          transition={{ duration: shouldReduceMotion ? 0 : 0.55, delay: shouldReduceMotion ? 0 : stage.delay, ease: STUDIO_EASE }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-border flex items-center justify-between text-xs">
              <span className="text-ink-muted font-mono">
                {inquiryStats.verifiedCount} of {inquiryStats.total} leads OTP verified
              </span>
              <button
                type="button"
                onClick={() => onNavigateTab?.('inquiries')}
                className="text-emerald-700 hover:text-emerald-800 font-semibold inline-flex items-center gap-1"
              >
                Open CRM <ArrowRight size={13} aria-hidden="true" />
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Chart 2: Portfolio Categories & Audit Health Breakdown */}
        <Card className="flex flex-col justify-between">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                Portfolio &amp; Security Distribution
              </CardTitle>
              <Badge variant="emerald" mono>
                {projects.length} projects
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-5 flex-1">
            {/* Portfolio Category Bars */}
            <div className="space-y-2.5">
              <div className="text-xs font-mono uppercase tracking-wider text-ink-muted font-semibold">
                Case Studies by Category
              </div>
              {contentStats.projectCategories.length > 0 ? (
                <div className="space-y-2.5">
                  {contentStats.projectCategories.map((cat) => {
                    const pct = projects.length > 0 ? Math.round((cat.count / projects.length) * 100) : 0;
                    return (
                      <div key={cat.name} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-ink truncate">{cat.name}</span>
                          <span className="font-mono text-ink-muted">
                            {cat.count} ({pct}%)
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-canvas-subtle border border-border overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-600 dark:bg-[#5FC8C8] transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs font-mono text-ink-muted py-3">
                  No case studies published yet.
                </p>
              )}
            </div>

            {/* Security Event Ratio Strip */}
            <div className="p-3.5 rounded-xl bg-canvas-subtle border border-border space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-ink">Audit Event Telemetry</span>
                <span className="font-mono text-ink-muted">{securityStats.total} recorded</span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-surface border border-border overflow-hidden flex">
                {securityStats.total > 0 ? (
                  <>
                    <div
                      className="h-full bg-emerald-600 dark:bg-[#6FCF97]"
                      style={{ width: `${(securityStats.success / securityStats.total) * 100}%` }}
                      title={`Success: ${securityStats.success}`}
                    />
                    <div
                      className="h-full bg-amber-500 dark:bg-[#E8A33D]"
                      style={{ width: `${(securityStats.failures / securityStats.total) * 100}%` }}
                      title={`Failure: ${securityStats.failures}`}
                    />
                    <div
                      className="h-full bg-red-600 dark:bg-[#EF6E6E]"
                      style={{ width: `${(securityStats.blocked / securityStats.total) * 100}%` }}
                      title={`Blocked: ${securityStats.blocked}`}
                    />
                  </>
                ) : (
                  <div className="h-full w-full bg-border" />
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-ink-muted">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-[#6FCF97]" aria-hidden="true" />
                  Success: {securityStats.success}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-amber-500 dark:bg-[#E8A33D]" aria-hidden="true" />
                  Failure: {securityStats.failures}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-red-600 dark:bg-[#EF6E6E]" aria-hidden="true" />
                  Blocked: {securityStats.blocked}
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-border flex items-center justify-between text-xs">
              <span className="text-ink-muted font-mono">
                {contentStats.publishedArticles} live blog articles
              </span>
              <button
                type="button"
                onClick={() => onNavigateTab?.('audit')}
                className="text-emerald-700 hover:text-emerald-800 font-semibold inline-flex items-center gap-1"
              >
                Inspect Audit Logs <ArrowRight size={13} aria-hidden="true" />
              </button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row: Recent Inquiries & Security Activity Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Inquiries */}
        <Card className="flex flex-col justify-between">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                Recent Inquiries
              </CardTitle>
              <button
                type="button"
                onClick={() => onNavigateTab?.('inquiries')}
                className="text-xs font-mono text-emerald-700 hover:underline font-medium"
              >
                View all ({inquiries.length})
              </button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 flex-1">
            {inquiries.slice(0, 4).length > 0 ? (
              inquiries.slice(0, 4).map((inq) => {
                const isUnread = !inq.status || inq.status === 'unread';
                return (
                  <div
                    key={inq.id}
                    className="p-3.5 rounded-xl bg-canvas-subtle/80 border border-border flex items-center justify-between gap-3 hover:border-emerald-200 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display font-semibold text-ink text-sm truncate">
                          {inq.name}
                        </span>
                        {inq.company && (
                          <span className="text-xs font-mono text-ink-muted truncate">
                            @{inq.company}
                          </span>
                        )}
                        <Badge
                          variant={
                            isUnread
                              ? 'amber'
                              : inq.status === 'contacted'
                              ? 'emerald'
                              : inq.status === 'in_review'
                              ? 'teal'
                              : 'neutral'
                          }
                          size="sm"
                          mono
                        >
                          {inq.status || 'unread'}
                        </Badge>
                      </div>
                      <p className="text-xs text-ink-muted truncate mt-1">
                        {inq.projectType || 'Custom Inquiry'} • {inq.budget || 'Flexible budget'}
                      </p>
                    </div>

                    {inq.email && (
                      <a
                        href={`mailto:${inq.email}?subject=Regarding%20your%20inquiry%20with%20Syntax%20Studio`}
                        className="px-2.5 py-1.5 rounded-lg bg-surface border border-border text-xs font-mono text-emerald-700 hover:border-emerald-300 hover:bg-emerald-50 dark:text-[#5FC8C8] dark:hover:border-[#5FC8C8]/50 dark:hover:bg-[#1A2230] transition-colors shrink-0"
                      >
                        Reply
                      </a>
                    )}
                  </div>
                );
              })
            ) : (
              <EmptyState
                compact
                icon={Mail}
                title="No inquiries yet"
                description="Verified client inquiries submitted from /contact will appear here."
              />
            )}
          </CardContent>
        </Card>

        {/* Recent Activity & Security Timeline */}
        <Card className="flex flex-col justify-between">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                Recent Security Activity
              </CardTitle>
              <button
                type="button"
                onClick={() => onNavigateTab?.('audit')}
                className="text-xs font-mono text-emerald-700 hover:underline font-medium"
              >
                Full trail ({auditLogs.length})
              </button>
            </div>
          </CardHeader>
          <CardContent className="flex-1">
            {auditLogs.slice(0, 5).length > 0 ? (
              <ol className="space-y-3">
                {auditLogs.slice(0, 5).map((log, idx) => {
                  const isAlert = log.status === 'BLOCKED' || log.status === 'FAILURE';
                  return (
                    <li
                      key={log.id || idx}
                      className="p-3 rounded-xl bg-canvas-subtle/80 border border-border flex items-start justify-between gap-3"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span
                          className={`mt-0.5 w-2 h-2 rounded-full shrink-0 ${
                            isAlert ? 'bg-red-600 dark:bg-[#EF6E6E]' : 'bg-emerald-600 dark:bg-[#6FCF97]'
                          }`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-ink truncate">
                              {log.eventType || 'AUDIT_EVENT'}
                            </span>
                            <Badge variant={isAlert ? 'red' : 'emerald'} size="sm" mono>
                              {log.status || 'SUCCESS'}
                            </Badge>
                          </div>
                          <p className="text-xs text-ink-muted truncate mt-0.5">
                            {log.actor || 'system'} {log.ip ? `• ${log.ip}` : ''}
                          </p>
                        </div>
                      </div>
                      <span className="text-[11px] font-mono text-ink-subtle whitespace-nowrap inline-flex items-center gap-1 shrink-0">
                        <Clock className="w-3 h-3" aria-hidden="true" />
                        {log.timestamp ? new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recent'}
                      </span>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <EmptyState
                compact
                icon={ShieldCheck}
                title="No recent audit events"
                description="Authentication, CSRF, and mutation events will appear here."
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
