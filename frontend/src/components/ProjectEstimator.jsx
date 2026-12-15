import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { MagneticButton, SpotlightCard } from './MotionPrimitives';
import { SNAPPY_SPRING, STUDIO_SPRING } from '../motion/variants';
import {
  Calculator,
  CheckCircle2,
  Clock,
  Layers,
  ArrowRight,
  Cpu,
  Database,
  Code2,
  Percent,
  RefreshCw,
  Globe,
  Smartphone,
  Wallet,
  Printer,
  ExternalLink
} from 'lucide-react';
import { buildUpiUri, openPrintableEstimate } from '../utils/paymentHelpers';
import { trackEvent } from '../utils/analytics';

const ICON_MAP = {
  Layers,
  Cpu,
  Code2,
  Database,
  Globe,
  Smartphone
};

const DEFAULT_PROJECT_TYPES = [
  {
    id: 'ecommerce',
    title: 'E-Commerce Storefront',
    description: 'High-converting online store with cart, payment gateway, inventory & order dashboard.',
    basePrice: 12000,
    baseWeeks: 3,
    iconName: 'Layers',
    recommendedStack: ['Next.js', 'Node.js', 'Razorpay', 'Firestore', 'Tailwind']
  },
  {
    id: 'saas',
    title: 'Full-Stack SaaS Platform',
    description: 'Multi-tenant cloud application with role-based auth, subscription billing, and real-time dashboard.',
    basePrice: 18000,
    baseWeeks: 4,
    iconName: 'Cpu',
    recommendedStack: ['React', 'Express', 'JWT Auth', 'PostgreSQL/Firestore', 'Stripe']
  },
  {
    id: 'website',
    title: 'Modern Digital Presence',
    description: 'Ultra-fast marketing website with rich animations, CMS content management & 100/100 Lighthouse SEO.',
    basePrice: 8000,
    baseWeeks: 2,
    iconName: 'Code2',
    recommendedStack: ['Vite', 'React', 'Framer Motion', 'Tailwind CSS', 'Vercel']
  },
  {
    id: 'backend',
    title: 'Scalable APIs & Systems',
    description: 'High-throughput microservices, database schema design, caching layers & secure webhooks.',
    basePrice: 14000,
    baseWeeks: 3,
    iconName: 'Database',
    recommendedStack: ['Node.js', 'Express', 'Redis', 'Firebase Admin', 'Docker']
  }
];

const DEFAULT_FEATURE_ADDONS = [
  { id: 'auth', label: 'Auth & Role Permissions', price: 2000, days: 3 },
  { id: 'payment', label: 'Payment Gateway (UPI/Cards)', price: 3000, days: 4 },
  { id: 'ai', label: 'Gemini / AI Intelligence', price: 4500, days: 5 },
  { id: 'realtime', label: 'Live WebSockets / Notifications', price: 2500, days: 3 },
  { id: 'admin', label: 'Executive Admin Dashboard', price: 3500, days: 4 },
  { id: 'media', label: 'ImageKit / Cloud CDN Delivery', price: 1500, days: 2 },
  { id: 'seo', label: 'Enterprise SEO & Schema Markup', price: 1800, days: 2 },
  { id: 'audit', label: 'Bank-Grade Security Hardening', price: 2200, days: 3 }
];

const DEFAULT_TIMELINE_SPEEDS = [
  { id: 'standard', label: 'Standard Delivery', multiplier: 1.0, badge: 'Standard Sprint', description: 'Balanced sprints with comprehensive unit testing.' },
  { id: 'express', label: 'Accelerated Pace', multiplier: 1.25, badge: '25% Faster', description: 'Dedicated daily pair-programming velocity.' },
  { id: 'urgent', label: 'Rapid Prototype / MVP', multiplier: 1.5, badge: 'Priority Sprint', description: 'Fastest track with prioritized architecture delivery.' }
];

export default function ProjectEstimator({ settings = null, promoDiscount: propDiscount }) {
  const navigate = useNavigate();

  const estimatorConfig = settings?.estimatorConfig;
  if (estimatorConfig?.enabled === false) {
    return null;
  }

  const projectTypes = useMemo(
    () => (estimatorConfig?.projectTypes?.length ? estimatorConfig.projectTypes : DEFAULT_PROJECT_TYPES),
    [estimatorConfig]
  );
  const featureAddons = useMemo(
    () => (estimatorConfig?.featureAddons?.length ? estimatorConfig.featureAddons : DEFAULT_FEATURE_ADDONS),
    [estimatorConfig]
  );
  const timelineSpeeds = useMemo(
    () => (estimatorConfig?.timelineSpeeds?.length ? estimatorConfig.timelineSpeeds : DEFAULT_TIMELINE_SPEEDS),
    [estimatorConfig]
  );

  const currency = estimatorConfig?.currencySymbol || settings?.paymentDetails?.currencySymbol || '₹';
  const promoActive = settings?.promoActive !== false;
  const activePromoCode = (settings?.promoCode || 'syntaxStudio').trim();
  const promoDiscount =
    settings?.discountPercentage !== undefined
      ? Number(settings.discountPercentage) || 0
      : propDiscount !== undefined
      ? Number(propDiscount) || 0
      : 10;

  const paymentDetails = settings?.paymentDetails || {};
  const gstEnabled = Boolean(paymentDetails.gstEnabled);
  const gstPercentage = Number(paymentDetails.gstPercentage) || 0;
  const advancePercentage =
    paymentDetails.advancePercentage !== undefined ? Number(paymentDetails.advancePercentage) : 40;

  const [selectedType, setSelectedType] = useState(projectTypes[0]?.id || 'ecommerce');
  const [selectedFeatures, setSelectedFeatures] = useState(['auth', 'payment', 'admin']);
  const [selectedSpeed, setSelectedSpeed] = useState(timelineSpeeds[0]?.id || 'standard');
  const [applyPromo, setApplyPromo] = useState(true);

  useEffect(() => {
    if (projectTypes.length > 0 && !projectTypes.some((p) => p.id === selectedType)) {
      setSelectedType(projectTypes[0].id);
    }
  }, [projectTypes, selectedType]);

  useEffect(() => {
    if (timelineSpeeds.length > 0 && !timelineSpeeds.some((s) => s.id === selectedSpeed)) {
      setSelectedSpeed(timelineSpeeds[0].id);
    }
  }, [timelineSpeeds, selectedSpeed]);

  useEffect(() => {
    const validIds = new Set(featureAddons.map((f) => f.id));
    setSelectedFeatures((prev) => prev.filter((id) => validIds.has(id)));
  }, [featureAddons]);

  const toggleFeature = (id) => {
    setSelectedFeatures((prev) =>
      prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]
    );
  };

  const calculation = useMemo(() => {
    const project = projectTypes.find((p) => p.id === selectedType) || projectTypes[0];
    const basePrice = Number(project?.basePrice) || 0;
    const baseWeeks = Number(project?.baseWeeks) || 2;

    const featuresCost = selectedFeatures.reduce((acc, featId) => {
      const feat = featureAddons.find((f) => f.id === featId);
      return acc + (feat ? Number(feat.price) || 0 : 0);
    }, 0);

    const featureDays = selectedFeatures.reduce((acc, featId) => {
      const feat = featureAddons.find((f) => f.id === featId);
      return acc + (feat ? Number(feat.days) || 0 : 0);
    }, 0);

    const speed = timelineSpeeds.find((s) => s.id === selectedSpeed) || timelineSpeeds[0];
    const multiplier = Number(speed?.multiplier) || 1.0;

    const subtotal = (basePrice + featuresCost) * multiplier;
    const effectiveDiscount = promoActive && applyPromo ? (subtotal * promoDiscount) / 100 : 0;
    const afterDiscount = Math.max(0, subtotal - effectiveDiscount);
    const gstAmount = gstEnabled ? (afterDiscount * gstPercentage) / 100 : 0;
    const finalEstimate = Math.round(afterDiscount + gstAmount);
    const advanceAmount = Math.round((finalEstimate * advancePercentage) / 100);

    const speedFactor = multiplier >= 1.5 ? 1.6 : multiplier >= 1.25 ? 1.3 : 1;
    const totalDays = Math.max(3, Math.round((baseWeeks * 7 + featureDays) / speedFactor));
    const totalWeeks = Math.max(1, Math.round(totalDays / 7));

    return {
      project,
      basePrice,
      featuresCost,
      subtotal: Math.round(subtotal),
      discountAmount: Math.round(effectiveDiscount),
      gstAmount: Math.round(gstAmount),
      finalEstimate,
      advanceAmount,
      estimatedWeeks: totalWeeks,
      estimatedDays: totalDays,
      speed
    };
  }, [
    projectTypes,
    featureAddons,
    timelineSpeeds,
    selectedType,
    selectedFeatures,
    selectedSpeed,
    applyPromo,
    promoActive,
    promoDiscount,
    gstEnabled,
    gstPercentage,
    advancePercentage
  ]);

  const handleProceedToContact = () => {
    const typeObj = calculation.project;
    const formattedTotal = `${currency}${calculation.finalEstimate.toLocaleString('en-IN')}`;
    const budgetRange = `${formattedTotal} (Estimated)`;
    const timelineLabel = `${calculation.estimatedWeeks} — ${calculation.estimatedWeeks + 1} Weeks (${calculation.speed?.label || 'Standard'})`;
    const featureLabels = selectedFeatures
      .map((id) => featureAddons.find((f) => f.id === id)?.label)
      .filter(Boolean)
      .join(', ');

    const estimateDetails = {
      projectTypeId: typeObj?.id,
      projectTypeTitle: typeObj?.title,
      basePrice: calculation.basePrice,
      addons: selectedFeatures
        .map((id) => featureAddons.find((f) => f.id === id))
        .filter(Boolean)
        .map((f) => ({ id: f.id, label: f.label, price: f.price, days: f.days })),
      speedId: calculation.speed?.id,
      speedLabel: calculation.speed?.label,
      multiplier: calculation.speed?.multiplier,
      subtotal: calculation.subtotal,
      discountAmount: calculation.discountAmount,
      gstAmount: calculation.gstAmount,
      finalEstimate: calculation.finalEstimate,
      advanceAmount: calculation.advanceAmount,
      estimatedWeeks: calculation.estimatedWeeks,
      currency
    };

    const params = new URLSearchParams({
      projectType: typeObj?.title || 'Custom Engineering',
      budget: budgetRange,
      timeline: timelineLabel,
      code: promoActive && applyPromo ? activePromoCode : '',
      scopeSummary: `Custom Scope: ${typeObj?.title}${featureLabels ? ` with [${featureLabels}]` : ''}. Estimated ${formattedTotal}${gstEnabled ? ` (incl. ${gstPercentage}% GST)` : ''} within ${timelineLabel}.`
    });

    trackEvent('estimator_proceed', {
      project_type: typeObj?.title || 'Custom Engineering',
      estimated_weeks: calculation.estimatedWeeks || '',
      feature_count: selectedFeatures.length,
    });

    navigate(`/contact?${params.toString()}`, { state: { estimateDetails }, viewTransition: true });
  };

  const kickoffUpiUri =
    paymentDetails.enabled !== false &&
    paymentDetails.showUpiDetails !== false &&
    paymentDetails.upiId &&
    calculation.advanceAmount > 0
      ? buildUpiUri({
          upiId: paymentDetails.upiId,
          payeeName: paymentDetails.upiMerchantName || settings?.companyName || 'Syntax Studio',
          amount: calculation.advanceAmount,
          currencyCode: paymentDetails.currencyCode || 'INR',
          note: `${calculation.project?.title || 'Project'} Kickoff Advance`
        })
      : '';

  return (
    <div className="relative rounded-2xl border border-border/80 bg-surface/90 backdrop-blur-xl p-6 sm:p-8 md:p-10 shadow-2xl overflow-hidden">
      {/* Ambient background glow inside card */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-cyan/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-amber/5 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pb-6 border-b border-border/60">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan/10 border border-cyan/30 text-xs font-mono text-cyan mb-2">
            <Calculator size={13} className="text-cyan motion-safe:animate-pulse" />
            <span>Interactive Scope & Investment Estimator</span>
          </div>
          <h3 className="font-display text-2xl sm:text-3xl font-bold text-text">
            Configure Your Project Architecture
          </h3>
          <p className="text-sm text-muted mt-1 max-w-xl">
            Select your target specifications, modules, and sprint velocity. Receive an instant transparent ballpark estimate backed by our fixed-milestone guarantee.
          </p>
        </div>

        <button
          onClick={() => {
            setSelectedType(projectTypes[0]?.id || 'ecommerce');
            setSelectedFeatures(featureAddons.slice(0, 3).map((f) => f.id));
            setSelectedSpeed(timelineSpeeds[0]?.id || 'standard');
            setApplyPromo(true);
          }}
          className="self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border/70 text-xs font-mono text-muted hover:text-text hover:border-border transition-all"
          title="Reset to default scope"
        >
          <RefreshCw size={12} />
          <span>reset()</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Config Controls */}
        <div className="lg:col-span-7 space-y-6">
          {/* Step 1: Project Type Selection */}
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-muted mb-3 flex items-center justify-between">
              <span>01 // Select Platform Architecture</span>
              <span className="text-cyan font-semibold">1 of 3</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {projectTypes.map((type) => {
                const Icon = type.icon || ICON_MAP[type.iconName] || Layers;
                const isSelected = selectedType === type.id;
                return (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => setSelectedType(type.id)}
                    aria-pressed={isSelected}
                    className={`text-left p-4 rounded-xl border transition-colors relative btn-micro ${
                      isSelected
                        ? 'border-cyan/80 text-text shadow-glow-cyan/20'
                        : 'border-border/70 bg-surface2/60 hover:border-border hover:bg-surface2'
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="estimator-type-ring"
                        transition={SNAPPY_SPRING}
                        className="absolute inset-0 rounded-xl bg-cyan/10 ring-1 ring-cyan/50 pointer-events-none"
                      />
                    )}
                    <div className="relative z-10">
                      <div className="flex items-center justify-between mb-2">
                        <div className={`p-2 rounded-lg transition-colors ${isSelected ? 'bg-cyan text-ink' : 'bg-surface3 text-cyan'}`}>
                          <Icon size={16} />
                        </div>
                        <span className="font-mono text-xs text-muted">
                          from {currency}{Number(type.basePrice || 0).toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div className="font-display font-semibold text-sm text-text">
                        {type.title}
                      </div>
                      <p className="text-xs text-muted mt-1 line-clamp-2">
                        {type.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Essential Modules & Add-ons */}
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-muted mb-3 flex items-center justify-between">
              <span>02 // Choose Modular Add-Ons</span>
              <span className="text-amber font-semibold">{selectedFeatures.length} Selected</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {featureAddons.map((feat) => {
                const isChecked = selectedFeatures.includes(feat.id);
                return (
                  <button
                    key={feat.id}
                    type="button"
                    onClick={() => toggleFeature(feat.id)}
                    className={`p-3 rounded-lg border text-left transition-all ${
                      isChecked
                        ? 'border-amber bg-amber/10 shadow-glow-amber/20 ring-1 ring-amber/30 text-text'
                        : 'border-border/60 bg-surface2/40 hover:border-border text-muted hover:text-text'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <div className="w-3.5 h-3.5 rounded border flex items-center justify-center transition-colors">
                        {isChecked && <CheckCircle2 size={13} className="text-amber" />}
                      </div>
                      <span className="text-[10px] font-mono text-muted">
                        +{currency}{Number(feat.price || 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="text-xs font-medium leading-tight">
                      {feat.label}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 3: Sprint Velocity */}
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-muted mb-3 flex items-center justify-between">
              <span>03 // Sprint Timeline & Velocity</span>
              <span className="text-green font-semibold">Speed Profile</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {timelineSpeeds.map((speed) => {
                const isSpeedSelected = selectedSpeed === speed.id;
                return (
                  <button
                    key={speed.id}
                    type="button"
                    onClick={() => setSelectedSpeed(speed.id)}
                    aria-pressed={isSpeedSelected}
                    className={`relative p-3.5 rounded-xl border text-left transition-colors btn-micro ${
                      isSpeedSelected
                        ? 'border-green/80 text-text shadow-sm'
                        : 'border-border/60 bg-surface2/40 hover:border-border text-muted hover:text-text'
                    }`}
                  >
                    {isSpeedSelected && (
                      <motion.span
                        layoutId="estimator-speed-ring"
                        transition={SNAPPY_SPRING}
                        className="absolute inset-0 rounded-xl bg-green/10 ring-1 ring-green/45 pointer-events-none"
                      />
                    )}
                    <div className="relative z-10">
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="font-semibold text-xs text-text">{speed.label}</span>
                        {speed.badge && (
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-surface3 text-green">
                            {speed.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-muted">
                        {speed.description ||
                          (speed.id === 'standard'
                            ? 'Balanced sprints with comprehensive unit testing.'
                            : speed.id === 'express'
                            ? 'Dedicated daily pair-programming velocity.'
                            : 'Fastest track with prioritized architecture delivery.')}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Live Estimate Breakdown Card */}
        <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-border/80 bg-surface2/70 p-6 sm:p-7 relative overflow-hidden shadow-inner">
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-border/60 pb-4">
              <span className="font-mono text-xs uppercase tracking-wider text-muted">// Live Scope Breakdown</span>
              <div className="flex items-center gap-1.5 text-xs text-green font-mono">
                <span className="w-2 h-2 rounded-full bg-green animate-pulse" />
                <span>Zero Hidden Fees</span>
              </div>
            </div>

            {/* Architecture Stack Tag Chips */}
            {(calculation.project?.recommendedStack || []).length > 0 && (
              <div>
                <div className="text-xs font-mono text-muted mb-2">Recommended Engine:</div>
                <div className="flex flex-wrap gap-1.5">
                  {calculation.project.recommendedStack.map((tech) => (
                    <span
                      key={tech}
                      className="px-2.5 py-1 rounded-md bg-surface3 border border-border/80 text-[11px] font-mono text-cyan"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Price Calculations */}
            <div className="space-y-2.5 font-mono text-xs">
              <div className="flex justify-between text-muted">
                <span>Base Platform:</span>
                <span className="text-text font-semibold">
                  {currency}{calculation.basePrice.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between text-muted">
                <span>Selected Add-Ons ({selectedFeatures.length}):</span>
                <span className="text-text font-semibold">
                  +{currency}{calculation.featuresCost.toLocaleString('en-IN')}
                </span>
              </div>
              {Number(calculation.speed?.multiplier || 1) > 1.0 && (
                <div className="flex justify-between text-muted">
                  <span>Sprint Acceleration:</span>
                  <span className="text-amber">+{Math.round((Number(calculation.speed.multiplier) - 1) * 100)}%</span>
                </div>
              )}
              {promoActive && applyPromo && calculation.discountAmount > 0 && (
                <div className="flex justify-between text-green">
                  <span className="flex items-center gap-1">
                    <Percent size={11} />
                    <span>Promo Discount ({promoDiscount}%):</span>
                  </span>
                  <span>-{currency}{calculation.discountAmount.toLocaleString('en-IN')}</span>
                </div>
              )}
              {gstEnabled && calculation.gstAmount > 0 && (
                <div className="flex justify-between text-muted">
                  <span>GST ({gstPercentage}%):</span>
                  <span className="text-text">+{currency}{calculation.gstAmount.toLocaleString('en-IN')}</span>
                </div>
              )}
            </div>

            {/* Promo Code Toggle */}
            {promoActive && promoDiscount > 0 && (
              <div className="pt-2">
                <label className="flex items-center gap-2 text-xs font-mono cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={applyPromo}
                    onChange={(e) => setApplyPromo(e.target.checked)}
                    className="rounded border-border text-amber focus:ring-amber bg-surface3"
                  />
                  <span className="text-muted">
                    Apply active studio discount code (<span className="text-amber font-semibold">{activePromoCode}</span>)
                  </span>
                </label>
              </div>
            )}

            {/* Big Total & Timeline */}
            <div className="p-4 rounded-xl bg-ink/70 border border-border/80 space-y-3">
              <div>
                <div className="text-[11px] font-mono text-muted uppercase tracking-wider">Ballpark Investment</div>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <AnimatePresence mode="wait">
                    <motion.span
                      key={calculation.finalEstimate}
                      initial={{ opacity: 0.4, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0.4, y: -4 }}
                      transition={{ duration: 0.18 }}
                      className="font-display text-3xl sm:text-4xl font-bold text-amber inline-block"
                    >
                      {currency}{calculation.finalEstimate.toLocaleString('en-IN')}
                    </motion.span>
                  </AnimatePresence>
                  <span className="text-xs font-mono text-muted">/ milestone-fixed</span>
                </div>
              </div>

              {advancePercentage > 0 && (
                <div className="flex items-center justify-between pt-2 border-t border-border/50 text-[11px] font-mono text-muted">
                  <span className="flex items-center gap-1.5">
                    <Wallet size={12} className="text-amber" />
                    <span>Kickoff Advance ({advancePercentage}%):</span>
                  </span>
                  <span className="text-text font-semibold">
                    {currency}{calculation.advanceAmount.toLocaleString('en-IN')}
                  </span>
                </div>
              )}

              <div className="flex items-center gap-2 pt-2 border-t border-border/50 text-xs font-mono text-cyan">
                <Clock size={14} className="text-cyan shrink-0" />
                <span>Estimated Timeline: ~{calculation.estimatedWeeks} Weeks ({calculation.estimatedDays} Days)</span>
              </div>
            </div>
          </div>

          {/* Action CTA */}
          <div className="mt-6 pt-4 border-t border-border/60 space-y-2.5">
            <MagneticButton className="w-full" strength={0.14}>
              <button
                type="button"
                onClick={handleProceedToContact}
                className="w-full group py-3 px-5 rounded-xl bg-amber hover:bg-amber/90 text-ink font-semibold text-sm transition-all flex items-center justify-center gap-2 shadow-glow-amber/25 hover:shadow-glow-amber-lg btn-micro"
              >
                <span>Lock In This Scope &amp; Book Sprint</span>
                <ArrowRight size={16} className="arrow-nudge-icon" />
              </button>
            </MagneticButton>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  openPrintableEstimate({
                    studioName: settings?.companyName || 'Syntax Studio',
                    settings,
                    calculation,
                    selectedFeatures,
                    featureAddons,
                    currency,
                    promoActive,
                    applyPromo,
                    activePromoCode,
                    promoDiscount,
                    gstEnabled,
                    gstPercentage,
                    advancePercentage
                  })
                }
                className="flex-1 py-2 px-3 rounded-lg bg-surface border border-border text-xs font-mono text-muted hover:text-text hover:border-cyan/50 transition-colors flex items-center justify-center gap-1.5"
              >
                <Printer size={13} />
                <span>Download Scope PDF</span>
              </button>
              {kickoffUpiUri && (
                <a
                  href={kickoffUpiUri}
                  className="flex-1 py-2 px-3 rounded-lg bg-cyan/10 border border-cyan/30 text-xs font-mono text-cyan hover:bg-cyan/20 transition-colors flex items-center justify-center gap-1.5"
                >
                  <ExternalLink size={13} />
                  <span>UPI Advance ({currency}{calculation.advanceAmount.toLocaleString('en-IN')})</span>
                </a>
              )}
            </div>
            <p className="text-[11px] text-center text-muted mt-1 font-mono">
              Pre-fills your inquiry details • 14-day warranty included • Zero obligation
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
