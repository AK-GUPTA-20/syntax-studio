import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { AnimatedMetric } from '../MotionPrimitives';
import { STUDIO_EASE } from '../../motion/variants';
import {
  Layers,
  Mail,
  Star,
  BookOpen,
  DollarSign,
  ShieldCheck,
  TrendingUp,
  Activity,
  Plus,
  ArrowRight,
  CheckCircle,
  AlertTriangle,
  Clock,
  Sparkles,
  ExternalLink,
  Users,
  Server
} from 'lucide-react';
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
  onNavigateTab,
  onNewProject,
  onNewBlogPost,
  onRefreshData
}) {
  // Compute Pipeline Value & Inquiries stats
  const inquiryStats = useMemo(() => {
    const unread = inquiries.filter((i) => !i.status || i.status === 'unread').length;
    const inReview = inquiries.filter((i) => i.status === 'in_review').length;
    const contacted = inquiries.filter((i) => i.status === 'contacted').length;
    const closed = inquiries.filter((i) => ['closed', 'archived'].includes(i.status)).length;
    const total = inquiries.length;

    // Parse actual numeric budgets & quoted amounts to compute pipeline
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
    const verifiedPercent = total > 0 ? Math.round((verifiedCount / total) * 100) : 100;

    return {
      unread,
      inReview,
      contacted,
      closed,
      total,
      estimatedPipeline,
      collectedRevenue,
      verifiedPercent
    };
  }, [inquiries]);

  // Average Rating
  const avgRating = useMemo(() => {
    if (!testimonials.length) return 5.0;
    const sum = testimonials.reduce((acc, t) => acc + (t.rating || 5), 0);
    return (sum / testimonials.length).toFixed(1);
  }, [testimonials]);

  // Blog stats
  const publishedArticles = useMemo(() => {
    return blogPosts.filter((p) => p.published !== false).length;
  }, [blogPosts]);

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Top Welcome & System Status Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-green animate-ping"></span>
            <span className="text-xs font-mono text-green uppercase tracking-wider font-semibold">
              Live Operations Online
            </span>
          </div>
          <h2 className="font-display text-2xl font-bold text-text">
            Executive Studio Dashboard
          </h2>
          <p className="text-xs font-mono text-muted mt-1">
            Real-time pipeline metrics, conversion funnel, and security telemetry
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface border border-border text-xs font-mono text-muted">
            <Server size={13} className="text-cyan" />
            <span>Node API: </span>
            <span className="text-green font-semibold">
              {healthData?.status === 'ok' ? 'Online 99.9%' : 'Operational'}
            </span>
          </div>
          <button
            onClick={onRefreshData}
            className="px-3 py-1.5 rounded-lg bg-surface2 border border-border text-xs font-mono text-text hover:border-amber transition-colors active:scale-95"
          >
            refresh_all()
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {/* Card 1: Pipeline Leads */}
        <button
          type="button"
          onClick={() => onNavigateTab('inquiries')}
          className="p-5 rounded-2xl studio-card hover:border-amber/50 cursor-pointer transition-all hover-lift text-left group w-full"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-amber/10 border border-amber/20 flex items-center justify-center text-amber">
              <Mail size={20} />
            </div>
            {inquiryStats.unread > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-amber text-ink font-bold motion-safe:animate-pulse">
                {inquiryStats.unread} new
              </span>
            )}
          </div>
          <div className="text-2xl font-display font-bold text-text group-hover:text-amber transition-colors">
            <AnimatedMetric value={inquiryStats.total} />
          </div>
          <div className="text-xs font-mono text-muted mt-1">Client Inquiries</div>
          <div className="text-[10px] font-mono text-green mt-2 flex items-center gap-1">
            <CheckCircle size={10} /> {inquiryStats.verifiedPercent}% verified leads
          </div>
        </button>

        {/* Card 2: Estimated Pipeline */}
        <div className="p-5 rounded-2xl studio-card hover:border-green/50 transition-all hover-lift">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-green/10 border border-green/20 flex items-center justify-center text-green">
              <TrendingUp size={20} />
            </div>
            <span className="text-[10px] font-mono text-green bg-green/10 px-2 py-0.5 rounded border border-green/20">
              Pipeline
            </span>
          </div>
          <div className="text-2xl font-display font-bold text-text">
            ₹{inquiryStats.estimatedPipeline.toLocaleString()}
          </div>
          <div className="text-xs font-mono text-muted mt-1">Est. Project Pipeline</div>
          <div className="text-[10px] font-mono text-muted mt-2">
            {inquiryStats.collectedRevenue > 0
              ? `₹${inquiryStats.collectedRevenue.toLocaleString('en-IN')} collected`
              : `Across ${inquiryStats.total} active leads`}
          </div>
        </div>

        {/* Card 3: Portfolio Projects */}
        <button
          type="button"
          onClick={() => onNavigateTab('projects')}
          className="p-5 rounded-2xl studio-card hover:border-cyan/50 cursor-pointer transition-all hover-lift text-left group w-full"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-cyan/10 border border-cyan/20 flex items-center justify-center text-cyan">
              <Layers size={20} />
            </div>
            <span className="text-[10px] font-mono text-cyan bg-cyan/10 px-2 py-0.5 rounded border border-cyan/20">
              Portfolio
            </span>
          </div>
          <div className="text-2xl font-display font-bold text-text group-hover:text-cyan transition-colors">
            <AnimatedMetric value={projects.length} />
          </div>
          <div className="text-xs font-mono text-muted mt-1">Case Studies</div>
          <div className="text-[10px] font-mono text-muted mt-2">
            Live web solutions
          </div>
        </button>

        {/* Card 4: Articles / Blog */}
        <button
          type="button"
          onClick={() => onNavigateTab('blog')}
          className="p-5 rounded-2xl studio-card hover:border-amber/50 cursor-pointer transition-all hover-lift text-left group w-full"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-amber/10 border border-amber/20 flex items-center justify-center text-amber">
              <BookOpen size={20} />
            </div>
            <span className="text-[10px] font-mono text-amber bg-amber/10 px-2 py-0.5 rounded border border-amber/20">
              Tech Blog
            </span>
          </div>
          <div className="text-2xl font-display font-bold text-text group-hover:text-amber transition-colors">
            <AnimatedMetric value={blogPosts.length} />
          </div>
          <div className="text-xs font-mono text-muted mt-1">Articles &amp; Logs</div>
          <div className="text-[10px] font-mono text-muted mt-2">
            {publishedArticles} published
          </div>
        </button>

        {/* Card 5: Testimonials & Rating */}
        <button
          type="button"
          onClick={() => onNavigateTab('testimonials')}
          className="p-5 rounded-2xl studio-card hover:border-amber/50 cursor-pointer transition-all hover-lift text-left group w-full"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-amber/10 border border-amber/20 flex items-center justify-center text-amber">
              <Star size={20} strokeWidth={1.75} aria-hidden="true" />
            </div>
            <span className="text-[10px] font-mono text-amber bg-amber/10 px-2 py-0.5 rounded border border-amber/20">
              Rating
            </span>
          </div>
          <div className="text-2xl font-display font-bold text-text group-hover:text-amber transition-colors flex items-center gap-1.5">
            <AnimatedMetric value={avgRating} />
            <Star size={16} strokeWidth={1.75} className="text-amber fill-amber" aria-hidden="true" />
          </div>
          <div className="text-xs font-mono text-muted mt-1">Client Satisfaction</div>
          <div className="text-[10px] font-mono text-muted mt-2">
            {testimonials.length} verified reviews
          </div>
        </button>

        {/* Card 6: Security Audit Status */}
        <button
          type="button"
          onClick={() => onNavigateTab('audit')}
          className="p-5 rounded-2xl studio-card hover:border-green/50 cursor-pointer transition-all hover-lift text-left group w-full"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-green/10 border border-green/20 flex items-center justify-center text-green">
              <ShieldCheck size={20} />
            </div>
            <span className="text-[10px] font-mono text-green bg-green/10 px-2 py-0.5 rounded border border-green/20">
              Security
            </span>
          </div>
          <div className="text-2xl font-display font-bold text-text group-hover:text-green transition-colors">
            <AnimatedMetric value={auditLogs.length} />
          </div>
          <div className="text-xs font-mono text-muted mt-1">Audit Events</div>
          <div className="text-[10px] font-mono text-green mt-2 flex items-center gap-1">
            <CheckCircle size={10} /> {auditLogs.filter(l => l.status === 'BLOCKED').length} threats blocked
          </div>
        </button>
      </div>

      {/* Quick Action Commands */}
      <div className="p-6 rounded-2xl border border-border bg-surface">
        <h3 className="font-display font-bold text-base text-text mb-3 flex items-center gap-2">
          <Sparkles size={16} className="text-amber" />
          Quick Actions & Operations
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            onClick={onNewProject}
            className="p-3.5 rounded-xl bg-surface2 border border-border hover:border-cyan hover:bg-cyan/5 transition-all text-left group active:scale-95"
          >
            <div className="flex items-center justify-between text-cyan mb-2">
              <Plus size={16} />
              <Layers size={14} className="opacity-40 group-hover:opacity-100 transition-opacity" />
            </div>
            <div className="text-xs font-mono font-bold text-text">New Case Study</div>
            <div className="text-[10px] font-mono text-muted mt-0.5">Publish new work</div>
          </button>

          <button
            onClick={onNewBlogPost}
            className="p-3.5 rounded-xl bg-surface2 border border-border hover:border-amber hover:bg-amber/5 transition-all text-left group active:scale-95"
          >
            <div className="flex items-center justify-between text-amber mb-2">
              <Plus size={16} />
              <BookOpen size={14} className="opacity-40 group-hover:opacity-100 transition-opacity" />
            </div>
            <div className="text-xs font-mono font-bold text-text">New Tech Article</div>
            <div className="text-[10px] font-mono text-muted mt-0.5">Write new dispatch</div>
          </button>

          <button
            onClick={() => onNavigateTab('inquiries')}
            className="p-3.5 rounded-xl bg-surface2 border border-border hover:border-green hover:bg-green/5 transition-all text-left group active:scale-95"
          >
            <div className="flex items-center justify-between text-green mb-2">
              <Mail size={16} />
              <ArrowRight size={14} className="opacity-40 group-hover:opacity-100 transition-opacity" />
            </div>
            <div className="text-xs font-mono font-bold text-text">Review Leads CRM</div>
            <div className="text-[10px] font-mono text-muted mt-0.5">
              {inquiryStats.unread} awaiting response
            </div>
          </button>

          <button
            onClick={() => onNavigateTab('audit')}
            className="p-3.5 rounded-xl bg-surface2 border border-border hover:border-cyan hover:bg-cyan/5 transition-all text-left group active:scale-95"
          >
            <div className="flex items-center justify-between text-cyan mb-2">
              <ShieldCheck size={16} />
              <Activity size={14} className="opacity-40 group-hover:opacity-100 transition-opacity" />
            </div>
            <div className="text-xs font-mono font-bold text-text">Security Logs</div>
            <div className="text-[10px] font-mono text-muted mt-0.5">Live audit trail</div>
          </button>
        </div>
      </div>

      {/* Two Column Layout: Conversion Funnel & Recent Leads */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pipeline & Inquiry Funnel */}
        <div className="p-6 rounded-2xl border border-border bg-surface flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-bold text-base text-text flex items-center gap-2">
                <TrendingUp size={16} className="text-cyan" />
                Inquiry Conversion Funnel
              </h3>
              <span className="text-xs font-mono text-muted">{inquiryStats.total} total leads</span>
            </div>

            <div className="space-y-4">
              {/* Stage 1: Unread */}
              <div>
                <div className="flex justify-between text-xs font-mono mb-1.5">
                  <span className="text-amber font-semibold">1. Unread / New Intake</span>
                  <span className="text-text font-bold">
                    {inquiryStats.unread} (
                    {inquiryStats.total > 0
                      ? Math.round((inquiryStats.unread / inquiryStats.total) * 100)
                      : 0}
                    %)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface2 overflow-hidden border border-border">
                  <motion.div
                    className="h-full w-full origin-left bg-amber rounded-full"
                    initial={{ scaleX: 0 }}
                    animate={{
                      scaleX:
                        inquiryStats.total > 0
                          ? inquiryStats.unread / inquiryStats.total
                          : 0
                    }}
                    transition={{ duration: 0.6, ease: STUDIO_EASE }}
                  />
                </div>
              </div>

              {/* Stage 2: In Review */}
              <div>
                <div className="flex justify-between text-xs font-mono mb-1.5">
                  <span className="text-cyan font-semibold">2. In Review / Scope Defined</span>
                  <span className="text-text font-bold">
                    {inquiryStats.inReview} (
                    {inquiryStats.total > 0
                      ? Math.round((inquiryStats.inReview / inquiryStats.total) * 100)
                      : 0}
                    %)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface2 overflow-hidden border border-border">
                  <motion.div
                    className="h-full w-full origin-left bg-cyan rounded-full"
                    initial={{ scaleX: 0 }}
                    animate={{
                      scaleX:
                        inquiryStats.total > 0
                          ? inquiryStats.inReview / inquiryStats.total
                          : 0
                    }}
                    transition={{ duration: 0.6, delay: 0.08, ease: STUDIO_EASE }}
                  />
                </div>
              </div>

              {/* Stage 3: Contacted */}
              <div>
                <div className="flex justify-between text-xs font-mono mb-1.5">
                  <span className="text-green font-semibold">3. Contacted / Pitch Sent</span>
                  <span className="text-text font-bold">
                    {inquiryStats.contacted} (
                    {inquiryStats.total > 0
                      ? Math.round((inquiryStats.contacted / inquiryStats.total) * 100)
                      : 0}
                    %)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface2 overflow-hidden border border-border">
                  <motion.div
                    className="h-full w-full origin-left bg-green rounded-full"
                    initial={{ scaleX: 0 }}
                    animate={{
                      scaleX:
                        inquiryStats.total > 0
                          ? inquiryStats.contacted / inquiryStats.total
                          : 0
                    }}
                    transition={{ duration: 0.6, delay: 0.16, ease: STUDIO_EASE }}
                  />
                </div>
              </div>

              {/* Stage 4: Closed */}
              <div>
                <div className="flex justify-between text-xs font-mono mb-1.5">
                  <span className="text-muted font-semibold">4. Closed / Contracted</span>
                  <span className="text-text font-bold">
                    {inquiryStats.closed} (
                    {inquiryStats.total > 0
                      ? Math.round((inquiryStats.closed / inquiryStats.total) * 100)
                      : 0}
                    %)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface2 overflow-hidden border border-border">
                  <motion.div
                    className="h-full w-full origin-left bg-muted/50 rounded-full"
                    initial={{ scaleX: 0 }}
                    animate={{
                      scaleX:
                        inquiryStats.total > 0
                          ? inquiryStats.closed / inquiryStats.total
                          : 0
                    }}
                    transition={{ duration: 0.6, delay: 0.24, ease: STUDIO_EASE }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-border flex items-center justify-between text-xs font-mono text-muted">
            <span>High conversion rate enabled by instant phone verification</span>
            <button
              onClick={() => onNavigateTab('inquiries')}
              className="text-amber hover:underline flex items-center gap-1 font-bold"
            >
              manage_leads() <ArrowRight size={12} />
            </button>
          </div>
        </div>

        {/* Recent Inquiries List */}
        <div className="p-6 rounded-2xl border border-border bg-surface flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-bold text-base text-text flex items-center gap-2">
                <Mail size={16} className="text-amber" />
                Latest Inquiries
              </h3>
              <button
                onClick={() => onNavigateTab('inquiries')}
                className="text-xs font-mono text-cyan hover:underline"
              >
                view_all({inquiries.length})
              </button>
            </div>

            {inquiries.slice(0, 4).length > 0 ? (
              <div className="space-y-3">
                {inquiries.slice(0, 4).map((inq) => (
                  <div
                    key={inq.id}
                    className="p-3 rounded-xl bg-surface2/60 border border-border flex items-center justify-between gap-3 hover:border-border/80 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-display font-bold text-text text-sm truncate">
                          {inq.name}
                        </span>
                        {inq.company && (
                          <span className="text-[10px] font-mono text-muted truncate">
                            @{inq.company}
                          </span>
                        )}
                        <span
                          className={`px-1.5 py-0.2 rounded text-[9px] font-mono uppercase ${
                            !inq.status || inq.status === 'unread'
                              ? 'bg-amber text-ink font-bold'
                              : 'bg-surface border border-border text-muted'
                          }`}
                        >
                          {inq.status || 'new'}
                        </span>
                      </div>
                      <p className="text-xs text-muted truncate mt-0.5">
                        {inq.projectType} • {inq.budget || 'Flexible budget'}
                      </p>
                    </div>

                    <a
                      href={`mailto:${inq.email}?subject=Regarding%20your%20inquiry%20with%20Syntax%20Studio`}
                      className="px-2.5 py-1 rounded bg-surface border border-border text-xs font-mono text-cyan hover:border-cyan transition-colors shrink-0"
                    >
                      reply
                    </a>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center text-xs font-mono text-muted">
                No inquiries submitted yet.
              </div>
            )}
          </div>

          <div className="mt-4 pt-4 border-t border-border flex items-center justify-between text-xs font-mono text-muted">
            <span>Submissions automatically notified via Resend</span>
            <button
              onClick={() => onNavigateTab('inquiries')}
              className="text-amber hover:underline flex items-center gap-1 font-bold"
            >
              open_crm() <ArrowRight size={12} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
