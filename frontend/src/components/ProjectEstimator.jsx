import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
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
  ExternalLink,
} from 'lucide-react';
import { MagneticButton } from './MotionPrimitives';
import { SNAPPY_SPRING } from '../motion/variants';
import { buildUpiUri, openPrintableEstimate } from '../utils/paymentHelpers';
import { trackEvent } from '../utils/analytics';
import { Button, Badge, Card, Switch } from './ui';

const ICON_MAP = {
  Layers,
  Cpu,
  Code2,
  Database,
  Globe,
  Smartphone,
};

const DEFAULT_PROJECT_TYPES = [
  {
    id: 'ecommerce',
    title: 'E-Commerce Storefront',
    description: 'High-converting online store with cart, payment gateway, inventory & order dashboard.',
    basePrice: 12000,
    baseWeeks: 3,
    iconName: 'Layers',
    recommendedStack: ['Next.js', 'Node.js', 'Razorpay', 'Firestore', 'Tailwind'],
  },
  {
    id: 'saas',
    title: 'Full-Stack SaaS Platform',
    description: 'Multi-tenant cloud application with role-based auth, subscription billing, and real-time dashboard.',
    basePrice: 18000,
    baseWeeks: 4,
    iconName: 'Cpu',
    recommendedStack: ['React', 'Express', 'JWT Auth', 'PostgreSQL/Firestore', 'Stripe'],
  },
  {
    id: 'website',
    title: 'Modern Digital Presence',
    description: 'Ultra-fast marketing website with rich animations, CMS content management & 100/100 Lighthouse SEO.',
    basePrice: 8000,
    baseWeeks: 2,
    iconName: 'Code2',
    recommendedStack: ['Vite', 'React', 'Framer Motion', 'Tailwind CSS', 'Vercel'],
  },
  {
    id: 'backend',
    title: 'Scalable APIs & Systems',
    description: 'High-throughput microservices, database schema design, caching layers & secure webhooks.',
    basePrice: 14000,
    baseWeeks: 3,
    iconName: 'Database',
    recommendedStack: ['Node.js', 'Express', 'Redis', 'Firebase Admin', 'Docker'],
  },
];

const DEFAULT_FEATURE_ADDONS = [
  { id: 'auth', label: 'Auth & Role Permissions', price: 2000, days: 3 },
  { id: 'payment', label: 'Payment Gateway (UPI/Cards)', price: 3000, days: 4 },
  { id: 'ai', label: 'Gemini / AI Intelligence', price: 4500, days: 5 },
  { id: 'realtime', label: 'Live WebSockets / Notifications', price: 2500, days: 3 },
  { id: 'admin', label: 'Executive Admin Dashboard', price: 3500, days: 4 },
  { id: 'media', label: 'ImageKit / Cloud CDN Delivery', price: 1500, days: 2 },
  { id: 'seo', label: 'Enterprise SEO & Schema Markup', price: 1800, days: 2 },
  { id: 'audit', label: 'Bank-Grade Security Hardening', price: 2200, days: 3 },
];

const DEFAULT_TIMELINE_SPEEDS = [
  {
    id: 'standard',
    label: 'Standard Delivery',
    multiplier: 1.0,
    badge: 'Standard Sprint',
    description: 'Balanced sprints with comprehensive unit testing.',
  },
  {
    id: 'express',
    label: 'Accelerated Pace',
    multiplier: 1.25,
    badge: '25% Faster',
    description: 'Dedicated daily pair-programming velocity.',
  },
  {
    id: 'urgent',
    label: 'Rapid Prototype / MVP',
    multiplier: 1.5,
    badge: 'Priority Sprint',
    description: 'Fastest track with prioritized architecture delivery.',
  },
];

export default function ProjectEstimator({ settings = null, promoDiscount: propDiscount }) {
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();
  const estimatorConfig = settings?.estimatorConfig;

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
      speed,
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
    advancePercentage,
  ]);

  // Early return MUST sit below all React hooks so conditional async settings never violate Rules of Hooks.
  if (estimatorConfig?.enabled === false) {
    return null;
  }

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
      currency,
    };

    const params = new URLSearchParams({
      projectType: typeObj?.title || 'Custom Engineering',
      budget: budgetRange,
      timeline: timelineLabel,
      code: promoActive && applyPromo ? activePromoCode : '',
      scopeSummary: `Custom Scope: ${typeObj?.title}${featureLabels ? ` with [${featureLabels}]` : ''}. Estimated ${formattedTotal}${gstEnabled ? ` (incl. ${gstPercentage}% GST)` : ''} within ${timelineLabel}.`,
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
          note: `${calculation.project?.title || 'Project'} Kickoff Advance`,
        })
      : '';

  return (
    <Card variant="elevated" className="relative p-6 sm:p-8 md:p-10 overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-emerald-100/60 dark:bg-[#5FC8C8]/10 blur-3xl pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-teal-50/80 dark:bg-[#E8A33D]/10 blur-3xl pointer-events-none"
      />

      {/* Header */}
      <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pb-6 border-b border-border">
        <div>
          <Badge variant="emerald" mono size="md" icon={<Calculator className="w-3.5 h-3.5" />} className="mb-3">
            Interactive Scope &amp; Investment Estimator
          </Badge>
          <h3 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
            Configure Your Project Architecture
          </h3>
          <p className="text-sm text-ink-muted mt-1.5 max-w-xl leading-relaxed">
            Select your target specifications, modules, and sprint velocity. Receive an instant transparent ballpark estimate backed by our fixed-milestone guarantee.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          onClick={() => {
            setSelectedType(projectTypes[0]?.id || 'ecommerce');
            setSelectedFeatures(featureAddons.slice(0, 3).map((f) => f.id));
            setSelectedSpeed(timelineSpeeds[0]?.id || 'standard');
            setApplyPromo(true);
          }}
          title="Reset to default scope"
          className="self-start sm:self-center font-mono"
        >
          Reset Scope
        </Button>
      </div>

      <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Config Controls */}
        <div className="lg:col-span-7 space-y-7">
          {/* Step 1: Project Type Selection */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-mono uppercase tracking-wider text-ink-muted font-semibold">
                01 // Select Platform Architecture
              </span>
              <Badge variant="emerald" mono size="sm">Step 1 of 3</Badge>
            </div>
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
                    className={`text-left p-4 rounded-xl border transition-all relative btn-micro ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-50/70 dark:border-[#5FC8C8]/80 dark:bg-[#5FC8C8]/10 text-ink shadow-card'
                        : 'border-border bg-canvas-subtle/60 hover:border-border-strong hover:bg-surface'
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="estimator-type-ring"
                        transition={shouldReduceMotion ? { duration: 0 } : SNAPPY_SPRING}
                        className="absolute inset-0 rounded-xl ring-1 ring-emerald-500/60 dark:ring-[#5FC8C8]/50 pointer-events-none"
                      />
                    )}
                    <div className="relative z-10">
                      <div className="flex items-center justify-between mb-2.5">
                        <div
                          className={`p-2 rounded-lg transition-colors ${
                            isSelected
                              ? 'bg-emerald-700 text-white dark:bg-[#5FC8C8] dark:text-[#0B0F14] shadow-emerald-sm'
                              : 'bg-surface border border-border text-emerald-700 dark:text-[#5FC8C8]'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <span className="font-mono text-xs font-semibold text-ink-muted tabular-nums">
                          from {currency}{Number(type.basePrice || 0).toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div className="font-display font-semibold text-sm text-ink">
                        {type.title}
                      </div>
                      <p className="text-xs text-ink-muted mt-1 line-clamp-2 leading-relaxed">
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
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-mono uppercase tracking-wider text-ink-muted font-semibold">
                02 // Choose Modular Add-Ons
              </span>
              <Badge variant="neutral" mono size="sm">{selectedFeatures.length} Selected</Badge>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {featureAddons.map((feat) => {
                const isChecked = selectedFeatures.includes(feat.id);
                return (
                  <button
                    key={feat.id}
                    type="button"
                    aria-pressed={isChecked}
                    onClick={() => toggleFeature(feat.id)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      isChecked
                        ? 'border-emerald-400 bg-emerald-50/80 dark:border-[#E8A33D] dark:bg-[#E8A33D]/10 text-ink shadow-sm ring-1 ring-emerald-300/60 dark:ring-[#E8A33D]/30'
                        : 'border-border bg-canvas-subtle/50 hover:border-border-strong hover:bg-surface text-ink-muted hover:text-ink'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-1.5">
                      <div
                        className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                          isChecked
                            ? 'bg-emerald-700 border-emerald-700 text-white dark:bg-[#E8A33D] dark:border-[#E8A33D] dark:text-[#0B0F14]'
                            : 'bg-surface border-border-strong'
                        }`}
                      >
                        {isChecked && <CheckCircle2 className="w-3 h-3" aria-hidden="true" />}
                      </div>
                      <span className="text-[11px] font-mono text-ink-muted tabular-nums">
                        +{currency}{Number(feat.price || 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="text-xs font-medium leading-snug text-ink">{feat.label}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 3: Sprint Velocity */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-mono uppercase tracking-wider text-ink-muted font-semibold">
                03 // Sprint Timeline &amp; Velocity
              </span>
              <Badge variant="teal" mono size="sm">Speed Profile</Badge>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {timelineSpeeds.map((speed) => {
                const isSpeedSelected = selectedSpeed === speed.id;
                return (
                  <button
                    key={speed.id}
                    type="button"
                    onClick={() => setSelectedSpeed(speed.id)}
                    aria-pressed={isSpeedSelected}
                    className={`relative p-3.5 rounded-xl border text-left transition-all btn-micro ${
                      isSpeedSelected
                        ? 'border-emerald-500 bg-emerald-50/70 dark:border-[#6FCF97]/80 dark:bg-[#6FCF97]/10 text-ink shadow-sm'
                        : 'border-border bg-canvas-subtle/50 hover:border-border-strong hover:bg-surface text-ink-muted hover:text-ink'
                    }`}
                  >
                    {isSpeedSelected && (
                      <motion.span
                        layoutId="estimator-speed-ring"
                        transition={shouldReduceMotion ? { duration: 0 } : SNAPPY_SPRING}
                        className="absolute inset-0 rounded-xl ring-1 ring-emerald-500/50 dark:ring-[#6FCF97]/45 pointer-events-none"
                      />
                    )}
                    <div className="relative z-10">
                      <div className="flex items-center justify-between gap-1.5 mb-1">
                        <span className="font-semibold text-xs text-ink">{speed.label}</span>
                        {speed.badge && (
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200 dark:bg-[#6FCF97]/15 dark:text-[#6FCF97] dark:border-[#6FCF97]/30">
                            {speed.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-ink-muted leading-relaxed">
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
        <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-border bg-canvas-subtle p-6 sm:p-7 relative overflow-hidden">
          <div className="space-y-5">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <span className="font-mono text-xs uppercase tracking-wider text-ink-muted font-semibold">
                // Live Scope Breakdown
              </span>
              <Badge variant="emerald" dot mono size="sm">
                Zero Hidden Fees
              </Badge>
            </div>

            {/* Architecture Stack Tag Chips */}
            {(() => {
              const stackChips = (calculation.project?.recommendedStack || [])
                .map((tech) => {
                  const clean = String(tech || '').trim();
                  if (!clean) return null;
                  if (/^domain$/i.test(clean)) return 'Custom Domain + TLS';
                  if (/^database$/i.test(clean)) return 'Firestore / SQL DB';
                  return clean;
                })
                .filter(Boolean);
              if (stackChips.length === 0) return null;
              return (
                <div>
                  <div className="text-xs font-mono text-ink-muted mb-2">Recommended Engine:</div>
                  <div className="flex flex-wrap gap-1.5">
                    {stackChips.map((tech) => (
                      <span
                        key={tech}
                        className="px-2.5 py-1 rounded-md bg-surface border border-border text-[11px] font-mono text-ink font-medium"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* Price Calculations */}
            <div className="space-y-2.5 font-mono text-xs tabular-nums">
              <div className="flex justify-between text-ink-muted">
                <span>Base Platform:</span>
                <span className="text-ink font-semibold">
                  {currency}{calculation.basePrice.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between text-ink-muted">
                <span>Selected Add-Ons ({selectedFeatures.length}):</span>
                <span className="text-ink font-semibold">
                  +{currency}{calculation.featuresCost.toLocaleString('en-IN')}
                </span>
              </div>
              {Number(calculation.speed?.multiplier || 1) > 1.0 && (
                <div className="flex justify-between text-ink-muted">
                  <span>Sprint Acceleration:</span>
                  <span className="text-amber-700 font-semibold">
                    +{Math.round((Number(calculation.speed.multiplier) - 1) * 100)}%
                  </span>
                </div>
              )}
              {promoActive && applyPromo && calculation.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span className="flex items-center gap-1">
                    <Percent className="w-3 h-3" />
                    <span>Promo Discount ({promoDiscount}%):</span>
                  </span>
                  <span>-{currency}{calculation.discountAmount.toLocaleString('en-IN')}</span>
                </div>
              )}
              {gstEnabled && calculation.gstAmount > 0 && (
                <div className="flex justify-between text-ink-muted">
                  <span>GST ({gstPercentage}%):</span>
                  <span className="text-ink">+{currency}{calculation.gstAmount.toLocaleString('en-IN')}</span>
                </div>
              )}
            </div>

            {/* Promo Code Toggle */}
            {promoActive && promoDiscount > 0 && (
              <div className="pt-1 p-3 rounded-xl bg-surface border border-border">
                <Switch
                  checked={applyPromo}
                  onCheckedChange={setApplyPromo}
                  label={
                    <span className="text-xs font-medium text-ink">
                      Apply studio discount code{' '}
                      <span className="font-mono font-semibold text-emerald-700">{activePromoCode}</span>
                    </span>
                  }
                />
              </div>
            )}

            {/* Big Total & Timeline */}
            <div className="p-5 rounded-xl bg-surface border border-emerald-200 dark:border-[#E8A33D]/30 shadow-card space-y-3">
              <div>
                <div className="text-[11px] font-mono text-ink-muted uppercase tracking-wider">
                  Ballpark Investment
                </div>
                <div className="flex items-baseline gap-2 mt-1">
                  <AnimatePresence mode="wait">
                    <motion.span
                      key={calculation.finalEstimate}
                      initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0.4, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={shouldReduceMotion ? { opacity: 1 } : { opacity: 0.4, y: -4 }}
                      transition={{ duration: 0.16 }}
                      className="font-display text-3xl sm:text-4xl font-bold text-emerald-700 dark:text-[#E8A33D] inline-block tabular-nums"
                    >
                      {currency}{calculation.finalEstimate.toLocaleString('en-IN')}
                    </motion.span>
                  </AnimatePresence>
                  <span className="text-xs font-mono text-ink-muted">/ milestone-fixed</span>
                </div>
              </div>

              {advancePercentage > 0 && (
                <div className="flex items-center justify-between pt-2.5 border-t border-border text-[11px] font-mono text-ink-muted">
                  <span className="flex items-center gap-1.5">
                    <Wallet className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Kickoff Advance ({advancePercentage}%):</span>
                  </span>
                  <span className="text-ink font-semibold tabular-nums">
                    {currency}{calculation.advanceAmount.toLocaleString('en-IN')}
                  </span>
                </div>
              )}

              <div className="flex items-center gap-2 pt-2.5 border-t border-border text-xs font-mono text-teal-700 font-medium">
                <Clock className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                <span>
                  Estimated Timeline: ~{calculation.estimatedWeeks} Weeks ({calculation.estimatedDays} Days)
                </span>
              </div>
            </div>
          </div>

          {/* Action CTA */}
          <div className="mt-6 pt-5 border-t border-border space-y-2.5">
            <MagneticButton className="w-full" strength={0.12}>
              <Button
                type="button"
                variant="primary"
                size="lg"
                fullWidth
                rightIcon={<ArrowRight className="w-4 h-4 arrow-nudge-icon" />}
                onClick={handleProceedToContact}
                className="group"
              >
                Lock In This Scope &amp; Book Sprint
              </Button>
            </MagneticButton>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                leftIcon={<Printer className="w-3.5 h-3.5" />}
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
                    advancePercentage,
                  })
                }
                className="flex-1 font-mono"
              >
                Download Scope PDF
              </Button>
              {kickoffUpiUri && (
                <Button
                  as="a"
                  href={kickoffUpiUri}
                  variant="soft"
                  size="sm"
                  leftIcon={<ExternalLink className="w-3.5 h-3.5" />}
                  className="flex-1 font-mono"
                >
                  UPI Advance ({currency}{calculation.advanceAmount.toLocaleString('en-IN')})
                </Button>
              )}
            </div>
            <p className="text-[11px] text-center text-ink-muted pt-1 font-mono">
              Pre-fills your inquiry details • 14-day warranty included • Zero obligation
            </p>
          </div>
        </div>
      </div>
    </Card>
  );
}
