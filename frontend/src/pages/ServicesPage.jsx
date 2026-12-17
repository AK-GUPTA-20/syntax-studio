import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Sparkles,
  Check,
  CreditCard,
  Copy,
  ExternalLink,
  Landmark,
  QrCode,
  Wallet,
  Calculator,
  Map,
  Layers,
} from 'lucide-react';
import { getServices, getSettings } from '../api/client';
import { ServiceSkeleton, TierSkeleton, FaqSkeleton } from '../components/SkeletonLoader';
import { SafeExternalLink } from '../utils/security';
import { buildUpiUri } from '../utils/paymentHelpers';
import SEO, { SITE_ORIGIN } from '../components/SEO';
import { toSlug } from '../utils/seoHelpers';
import { Reveal, KineticText, MagneticButton } from '../components/MotionPrimitives';
import { useGsapScrollChoreography } from '../motion/useSmoothScrollAndGsap';
import { Badge, Button, Card, EmptyState, Tabs, TabList, Tab, TabPanel } from '../components/ui';

const FaqAccordion = lazy(() => import('../components/FaqAccordion'));
const ProjectEstimator = lazy(() => import('../components/ProjectEstimator'));
const RoadmapBuilder = lazy(() => import('../components/cro/RoadmapBuilder'));

export default function ServicesPage() {
  const [services, setServices] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copiedKey, setCopiedKey] = useState(null);
  const [upiAmountInput, setUpiAmountInput] = useState('');
  const [plannerTab, setPlannerTab] = useState('estimator');
  const copyTimerRef = useRef(null);
  const pageRef = useRef(null);

  useGsapScrollChoreography(pageRef, [loading, services.length]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopy = (val, key) => {
    if (!val) return;
    navigator.clipboard?.writeText?.(val);
    setCopiedKey(key);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedKey(null), 2000);
  };

  useEffect(() => {
    async function loadData() {
      try {
        const [servicesData, settingsData] = await Promise.all([
          getServices(),
          getSettings().catch(() => null),
        ]);
        setServices(servicesData || []);
        setSettings(settingsData || null);
      } catch (err) {
        console.error('Failed to load services data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const engagementTiers = settings?.engagementTiers || [];
  const enabledServices = services.filter((s) => s.enabled !== false);
  const servicesSchema = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    serviceType: 'Full-Stack Web Development & Systems Architecture',
    provider: { '@type': 'Organization', name: settings?.companyName || 'Syntax Studio', url: SITE_ORIGIN },
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Engineering Services',
      itemListElement: enabledServices.map((s) => ({
        '@type': 'Offer',
        itemOffered: { '@type': 'Service', name: s.title, description: s.shortDescription || s.description || '' },
      })),
    },
  };

  return (
    <div ref={pageRef} className="relative pt-[116px] sm:pt-28 pb-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 overflow-x-clip">
      <div
        aria-hidden="true"
        data-gsap-parallax="-24"
        className="aurora-glow absolute top-10 left-1/2 -translate-x-1/2 w-[320px] sm:w-[680px] h-[240px] rounded-full pointer-events-none -z-10"
      />
      <SEO
        title="Web Development Services, MERN Stack & Custom APIs"
        description="Custom website development, MERN stack applications, e-commerce platforms, and scalable REST API services by Syntax Studio with transparent milestone pricing."
        path="/services"
        image="/images/og-services.png"
        imageAlt="Syntax Studio — Web Development, SaaS & Custom API Engineering Services"
        structuredData={servicesSchema}
      />

      {/* Page Header */}
      <div className="max-w-3xl mb-16">
        <Badge variant="emerald" mono size="md" className="mb-4">
          {settings?.servicesPageBadge || '// Full-Cycle Engineering Services'}
        </Badge>
        <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-ink mb-5 leading-tight tracking-tight">
          <KineticText
            text={settings?.servicesPageTitle || 'Engineered for Velocity, Scale & Security'}
            highlightWords={['Velocity,', 'Scale', 'Security']}
            highlightClassName="gradient-text-emerald"
          />
        </h1>
        <p className="text-base sm:text-lg text-ink-muted leading-relaxed font-sans">
          {settings?.servicesPageSubtitle ||
            'From responsive, hand-crafted frontend interfaces to resilient high-throughput backend APIs, we engineer custom software that solves real business bottlenecks.'}
        </p>
      </div>

      {/* Engagement Models & Tiers */}
      {(loading || engagementTiers.length > 0) && (
        <section className="mb-24">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="font-mono text-xs text-emerald-700 font-semibold uppercase tracking-wider mb-2">
              // Engagement Models
            </p>
            <h2 className="font-display text-3xl font-bold text-ink tracking-tight">
              Transparent, Milestone-Based Sprints
            </h2>
            <p className="text-sm text-ink-muted mt-1.5 font-sans">
              Every engagement is fixed-price. Zero hourly surprises, zero retainers until work is delivered.
            </p>
          </div>

          {loading ? (
            <TierSkeleton />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {engagementTiers.map((tier, idx) => (
                <Reveal key={idx} delayMs={idx * 80}>
                  <Card
                    variant={tier.popular ? 'elevated' : 'interactive'}
                    className={`p-6 sm:p-8 flex flex-col justify-between relative h-full ${
                      tier.popular
                        ? 'border-emerald-500 ring-1 ring-emerald-500/30 dark:border-[#E8A33D] dark:ring-[#E8A33D]/40 bg-surface'
                        : ''
                    }`}
                  >
                    {tier.popular && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                        <Badge variant="solid" mono size="md" icon={<Sparkles className="w-3 h-3" />}>
                          Most Popular
                        </Badge>
                      </div>
                    )}

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        {tier.badge && (
                          <Badge variant="emerald" mono size="sm">
                            {tier.badge}
                          </Badge>
                        )}
                        {tier.timeline && (
                          <span className="text-xs font-mono text-ink-muted flex items-center gap-1 ml-auto">
                            <Clock className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                            {tier.timeline}
                          </span>
                        )}
                      </div>

                      <h3 className="font-display text-xl font-bold text-ink mb-2">{tier.name}</h3>
                      {tier.target && (
                        <p className="text-xs text-ink-muted leading-relaxed font-sans mb-5">
                          {tier.target}
                        </p>
                      )}

                      {tier.price && (
                        <div className="pb-5 mb-5 border-b border-border">
                          <span className="font-mono text-xs text-ink-muted block">Fixed-Price Range</span>
                          <span className="font-display text-2xl font-bold text-emerald-700 tabular-nums">
                            {tier.price}
                          </span>
                        </div>
                      )}

                      {tier.features && tier.features.length > 0 && (
                        <div className="space-y-2.5 mb-8">
                          <p className="text-[11px] font-mono text-ink font-semibold uppercase tracking-wider">
                            // Included Deliverables
                          </p>
                          {tier.features.map((feat, fIdx) => (
                            <div key={fIdx} className="flex items-start gap-2 text-xs font-sans text-ink-muted">
                              <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                              <span>{feat}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <Button
                      as={Link}
                      to={`/contact?service=${encodeURIComponent(tier.name)}&budget=${encodeURIComponent(tier.price || '')}`}
                      variant={tier.popular ? 'primary' : 'outline'}
                      size="md"
                      fullWidth
                      rightIcon={<ArrowRight className="w-4 h-4 arrow-nudge-icon" />}
                      className="group"
                    >
                      {tier.ctaText || 'Inquire for Sprint'}
                    </Button>
                  </Card>
                </Reveal>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Services Detailed List */}
      <section className="mb-24">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="font-mono text-xs text-teal-700 font-semibold uppercase tracking-wider mb-2">
            // Capabilities Catalog
          </p>
          <h2 className="font-display text-3xl font-bold text-ink tracking-tight">
            {settings?.servicesCatalogTitle || 'Specialized Engineering Modules'}
          </h2>
          <p className="text-sm text-ink-muted mt-1.5 font-sans">
            {settings?.servicesCatalogSubtitle ||
              'Modular services we assemble to create tailored, high-performance solutions for your platform.'}
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-24">
            {[1, 2, 3, 4].map((n) => (
              <ServiceSkeleton key={n} />
            ))}
          </div>
        ) : enabledServices.length === 0 ? (
          <EmptyState
            icon={Layers}
            title="No engineering services published yet"
            description="Engineering capabilities configured in the studio settings will appear here."
          />
        ) : (
          <div className="space-y-8">
            {enabledServices.map((service, index) => (
              <Reveal key={service.id || index} delayMs={60}>
                <Card variant="interactive" className="p-6 sm:p-8 lg:p-10">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    {/* Left Overview Column */}
                    <div className="lg:col-span-6 space-y-4">
                      <div className="flex items-center flex-wrap gap-2.5">
                        <Badge variant="emerald" mono size="sm">
                          // {service.code || `0${index + 1}`}
                        </Badge>
                        <Badge variant="mint" mono size="sm">
                          {service.priceLabel
                            ? service.priceLabel
                            : service.price > 0
                            ? `${settings?.paymentDetails?.currencySymbol || '₹'}${Number(service.price).toLocaleString('en-IN')}`
                            : 'Contact for pricing'}
                        </Badge>
                        {service.typicalTimeline && (
                          <span className="font-mono text-xs text-ink-muted flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                            <span>Timeline: {service.typicalTimeline}</span>
                          </span>
                        )}
                      </div>

                      <h3 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
                        {service.title}
                      </h3>

                      <p className="text-sm text-ink-muted leading-relaxed font-sans">
                        {service.overview || service.shortDescription}
                      </p>

                      {service.technologies && service.technologies.length > 0 && (
                        <div className="pt-2">
                          <p className="font-mono text-xs text-teal-700 font-semibold mb-2">// Core Stack</p>
                          <div className="flex flex-wrap gap-1.5">
                            {service.technologies.map((t) => (
                              <span
                                key={t}
                                className="px-2.5 py-1 rounded-md text-xs font-mono bg-canvas-subtle border border-border text-ink"
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="pt-4 flex flex-wrap items-center gap-3">
                        <Button
                          as={Link}
                          to={`/contact?service=${encodeURIComponent(service.title)}`}
                          variant="primary"
                          size="md"
                          rightIcon={<ArrowRight className="w-4 h-4" />}
                        >
                          Inquire About {service.title}
                        </Button>
                        <Button
                          as={Link}
                          to={`/services/${toSlug(service.title)}`}
                          variant="outline"
                          size="md"
                          rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                        >
                          Service Details &amp; Case Studies
                        </Button>
                      </div>
                    </div>

                    {/* Right Columns: Problems & Deliverables */}
                    <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-6 bg-canvas-subtle p-6 rounded-xl border border-border">
                      <div>
                        <h4 className="font-mono text-xs text-amber-700 uppercase tracking-wider mb-3 font-semibold">
                          Problems We Solve
                        </h4>
                        <ul className="space-y-2.5 text-xs sm:text-sm text-ink-muted font-sans">
                          {(service.problemsSolved || []).map((p, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <span className="text-amber-700 mt-0.5 font-bold" aria-hidden="true">›</span>
                              <span>{p}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <h4 className="font-mono text-xs text-emerald-800 uppercase tracking-wider mb-3 font-semibold">
                          What We Deliver
                        </h4>
                        <ul className="space-y-2.5 text-xs sm:text-sm text-ink-muted font-sans">
                          {(service.deliverables || []).map((d, idx) => {
                            const deliverableText = typeof d === 'string' ? d : d.text;
                            if (!deliverableText) return null;
                            return (
                              <li key={idx} className="flex items-start gap-2">
                                <CheckCircle2
                                  className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
                                  aria-hidden="true"
                                />
                                <span>{deliverableText}</span>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    </div>
                  </div>
                </Card>
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* Interactive Scope Estimator & Roadmap Builder */}
      <section id="estimator" className="mb-24 scroll-mt-28">
        <Tabs value={plannerTab} onChange={setPlannerTab} ariaLabel="Interactive project planners">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <p className="font-mono text-xs text-emerald-700 font-semibold uppercase tracking-wider mb-1">
                // Interactive Planning Tools
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
                Scope &amp; Timeline Calculators
              </h2>
            </div>
            <TabList ariaLabel="Choose planner tool">
              <Tab value="estimator" icon={<Calculator className="w-3.5 h-3.5" />}>
                Cost Estimator
              </Tab>
              <Tab value="roadmap" icon={<Map className="w-3.5 h-3.5" />}>
                MVP Roadmap Builder
              </Tab>
            </TabList>
          </div>

          <TabPanel value="estimator">
            <Suspense fallback={<div className="h-96 rounded-2xl border border-border bg-surface skeleton-shimmer" />}>
              <ProjectEstimator settings={settings} promoDiscount={settings?.discountPercentage ?? 10} />
            </Suspense>
          </TabPanel>

          <TabPanel value="roadmap">
            <Suspense fallback={<div className="h-80 rounded-2xl border border-border bg-surface skeleton-shimmer" />}>
              <RoadmapBuilder />
            </Suspense>
          </TabPanel>
        </Tabs>
      </section>

      {/* Admin-Managed Payment Details & Milestone Billing */}
      {settings?.paymentDetails?.enabled !== false && settings?.paymentDetails && (
        <section id="payment-details" className="mb-24 scroll-mt-28">
          <div className="max-w-2xl mb-10">
            <p className="font-mono text-xs text-teal-700 font-semibold uppercase tracking-wider mb-2">
              // Transparent Billing &amp; Payment Channels
            </p>
            <h2 className="font-display text-3xl font-bold text-ink tracking-tight">
              Milestone Payment Schedule &amp; Details
            </h2>
            <p className="text-sm text-ink-muted mt-1.5 font-sans">
              {settings.paymentDetails.paymentNotes ||
                'All milestone payments include an official invoice. 100% source code & IP ownership transfers upon final settlement.'}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Milestone Breakdown */}
            <Card padding="lg" className="lg:col-span-6 space-y-5">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h3 className="font-display font-bold text-lg text-ink flex items-center gap-2">
                  <Wallet className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                  <span>Milestone Payment Split</span>
                </h3>
                <Badge variant="emerald" mono size="sm">
                  {settings.paymentDetails.currencyCode || 'INR'} ({settings.paymentDetails.currencySymbol || '₹'})
                </Badge>
              </div>

              <div className="space-y-3">
                {(settings.paymentDetails.milestoneBreakdown || []).map((ms, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl border border-border bg-canvas-subtle flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="font-display font-semibold text-sm text-ink">{ms.label}</p>
                      {ms.note && <p className="text-xs text-ink-muted mt-0.5">{ms.note}</p>}
                    </div>
                    <Badge variant="mint" mono size="md" className="font-bold tabular-nums shrink-0">
                      {ms.percentage}%
                    </Badge>
                  </div>
                ))}
              </div>

              {(settings.paymentDetails.acceptedMethods || []).length > 0 && (
                <div className="pt-2">
                  <p className="text-[11px] font-mono text-teal-700 font-semibold uppercase tracking-wider mb-2">
                    Accepted Methods
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {settings.paymentDetails.acceptedMethods.map((method, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 rounded-lg bg-canvas-subtle border border-border text-xs font-mono text-ink"
                      >
                        {method}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {(settings.paymentDetails.gstEnabled ||
                settings.paymentDetails.gstNumber ||
                settings.paymentDetails.billingEmail) && (
                <div className="pt-3 border-t border-border text-xs font-mono text-ink-muted space-y-1">
                  {settings.paymentDetails.gstEnabled && (
                    <p>
                      Tax / GST:{' '}
                      <span className="text-ink font-semibold">
                        {settings.paymentDetails.gstPercentage}% GST applicable
                      </span>
                      {settings.paymentDetails.gstNumber ? ` • GSTIN: ${settings.paymentDetails.gstNumber}` : ''}
                    </p>
                  )}
                  {!settings.paymentDetails.gstEnabled && settings.paymentDetails.gstNumber && (
                    <p>
                      GSTIN: <span className="text-ink">{settings.paymentDetails.gstNumber}</span>
                    </p>
                  )}
                  {settings.paymentDetails.billingEmail && (
                    <p>
                      Billing Desk:{' '}
                      <a
                        href={`mailto:${settings.paymentDetails.billingEmail}`}
                        className="text-emerald-700 hover:underline font-semibold"
                      >
                        {settings.paymentDetails.billingEmail}
                      </a>
                    </p>
                  )}
                </div>
              )}
            </Card>

            {/* Direct Payment Channels (UPI / QR / Bank / Link) */}
            <Card padding="lg" className="lg:col-span-6 space-y-5">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h3 className="font-display font-bold text-lg text-ink flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                  <span>Direct Payment Channels</span>
                </h3>
                {settings.paymentDetails.showPaymentLink !== false && settings.paymentDetails.paymentLink && (
                  <Button
                    as={SafeExternalLink}
                    href={settings.paymentDetails.paymentLink}
                    variant="primary"
                    size="xs"
                    rightIcon={<ExternalLink className="w-3 h-3" />}
                  >
                    Pay Online
                  </Button>
                )}
              </div>

              {/* UPI & QR */}
              {settings.paymentDetails.showUpiDetails !== false &&
                (settings.paymentDetails.upiId || settings.paymentDetails.qrCodeImage) && (
                  <div className="p-4 rounded-xl border border-border bg-canvas-subtle flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="space-y-2 min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-mono text-emerald-800 font-semibold">
                        <QrCode className="w-4 h-4" aria-hidden="true" />
                        <span>UPI Instant Transfer</span>
                      </div>
                      {settings.paymentDetails.upiMerchantName && (
                        <p className="text-xs text-ink-muted">
                          Payee: <span className="text-ink font-medium">{settings.paymentDetails.upiMerchantName}</span>
                        </p>
                      )}
                      {settings.paymentDetails.upiId && (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <code className="px-2.5 py-1 rounded-md bg-surface border border-border text-emerald-800 font-mono text-xs break-all font-semibold">
                              {settings.paymentDetails.upiId}
                            </code>
                            <button
                              type="button"
                              onClick={() => handleCopy(settings.paymentDetails.upiId, 'upi')}
                              aria-label="Copy UPI ID"
                              className="p-1.5 rounded-md bg-surface border border-border text-ink-muted hover:text-ink hover:border-emerald-300 transition-colors"
                              title="Copy UPI ID"
                            >
                              {copiedKey === 'upi' ? (
                                <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                              )}
                            </button>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <input
                              type="number"
                              min="0"
                              aria-label="Optional UPI payment amount"
                              placeholder={`Amount (${settings.paymentDetails.currencySymbol || '₹'}) optional`}
                              value={upiAmountInput}
                              onChange={(e) => setUpiAmountInput(e.target.value)}
                              className="w-40 px-2.5 py-1.5 rounded-lg bg-surface border border-border text-xs font-mono text-ink placeholder:text-ink-subtle focus:border-emerald-600 outline-none"
                            />
                            <Button
                              as="a"
                              href={buildUpiUri({
                                upiId: settings.paymentDetails.upiId,
                                payeeName:
                                  settings.paymentDetails.upiMerchantName ||
                                  settings.companyName ||
                                  'Syntax Studio',
                                amount: Number(upiAmountInput) || 0,
                                currencyCode: settings.paymentDetails.currencyCode || 'INR',
                                note: 'Syntax Studio Milestone Payment',
                              })}
                              variant="soft"
                              size="xs"
                              rightIcon={<ExternalLink className="w-3 h-3" />}
                              className="font-mono"
                            >
                              Pay via UPI App
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                    {settings.paymentDetails.qrCodeImage && (
                      <div className="w-24 h-24 rounded-xl border border-border bg-white dark:bg-white p-1.5 shrink-0 overflow-hidden shadow-card">
                        <img
                          src={settings.paymentDetails.qrCodeImage}
                          alt="Studio Payment QR"
                          width={96}
                          height={96}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-contain"
                        />
                      </div>
                    )}
                  </div>
                )}

              {/* Bank Transfer Details */}
              {settings.paymentDetails.showBankDetails !== false &&
                (settings.paymentDetails.accountNumber ||
                  settings.paymentDetails.bankName ||
                  settings.paymentDetails.ifscCode) && (
                  <div className="p-4 rounded-xl border border-border bg-canvas-subtle space-y-2.5 font-mono text-xs">
                    <div className="flex items-center gap-1.5 text-emerald-800 font-semibold">
                      <Landmark className="w-4 h-4" aria-hidden="true" />
                      <span>Bank Transfer (NEFT / IMPS / RTGS / Wire)</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
                      {settings.paymentDetails.accountHolderName && (
                        <div>
                          <span className="text-ink-muted block">Account Name</span>
                          <span className="text-ink font-semibold">
                            {settings.paymentDetails.accountHolderName}
                          </span>
                        </div>
                      )}
                      {settings.paymentDetails.bankName && (
                        <div>
                          <span className="text-ink-muted block">Bank</span>
                          <span className="text-ink font-semibold">{settings.paymentDetails.bankName}</span>
                        </div>
                      )}
                      {settings.paymentDetails.accountNumber && (
                        <div className="flex items-center justify-between gap-2 bg-surface px-3 py-2 rounded-lg border border-border">
                          <div className="min-w-0">
                            <span className="text-ink-muted block text-[10px]">Account No.</span>
                            <span className="text-ink font-semibold truncate block">
                              {settings.paymentDetails.accountNumber}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopy(settings.paymentDetails.accountNumber, 'acc')}
                            aria-label="Copy Account Number"
                            className="text-ink-muted hover:text-ink p-1"
                            title="Copy Account Number"
                          >
                            {copiedKey === 'acc' ? (
                              <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      )}
                      {settings.paymentDetails.ifscCode && (
                        <div className="flex items-center justify-between gap-2 bg-surface px-3 py-2 rounded-lg border border-border">
                          <div className="min-w-0">
                            <span className="text-ink-muted block text-[10px]">IFSC Code</span>
                            <span className="text-emerald-800 font-semibold truncate block">
                              {settings.paymentDetails.ifscCode}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopy(settings.paymentDetails.ifscCode, 'ifsc')}
                            aria-label="Copy IFSC Code"
                            className="text-ink-muted hover:text-ink p-1"
                            title="Copy IFSC"
                          >
                            {copiedKey === 'ifsc' ? (
                              <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      )}
                      {settings.paymentDetails.branchName && (
                        <div>
                          <span className="text-ink-muted block">Branch</span>
                          <span className="text-ink">{settings.paymentDetails.branchName}</span>
                        </div>
                      )}
                      {settings.paymentDetails.swiftCode && (
                        <div>
                          <span className="text-ink-muted block">SWIFT / BIC</span>
                          <span className="text-ink">{settings.paymentDetails.swiftCode}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

              {!(
                (settings.paymentDetails.showUpiDetails !== false &&
                  (settings.paymentDetails.upiId || settings.paymentDetails.qrCodeImage)) ||
                (settings.paymentDetails.showBankDetails !== false &&
                  (settings.paymentDetails.accountNumber || settings.paymentDetails.bankName)) ||
                (settings.paymentDetails.showPaymentLink !== false && settings.paymentDetails.paymentLink)
              ) && (
                <div className="p-5 rounded-xl border border-dashed border-border text-xs font-mono text-ink-muted">
                  Direct payment instructions and invoice links are issued upon project scope approval.
                </div>
              )}
            </Card>
          </div>
        </section>
      )}

      {/* Client Questions & Answers */}
      <section className="mb-20">
        <div className="max-w-2xl mb-10">
          <p className="font-mono text-xs text-emerald-700 font-semibold uppercase tracking-wider mb-2">
            // Client Questions &amp; Answers
          </p>
          <h2 className="font-display text-3xl font-bold text-ink tracking-tight">
            Frequently Asked Questions
          </h2>
          <p className="text-sm text-ink-muted mt-1.5 font-sans">
            Clear, honest answers about our engineering process, milestones, and guarantees.
          </p>
        </div>

        <Suspense fallback={<FaqSkeleton />}>
          <FaqAccordion customFaqs={settings?.faqs} loading={loading} />
        </Suspense>
      </section>

      {/* Final Call to Action */}
      <Card
        variant="elevated"
        className="p-8 sm:p-14 text-center space-y-5 relative overflow-hidden bg-gradient-to-br from-surface via-surface to-emerald-50/70 dark:to-[#1A2230]/80"
      >
        <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink tracking-tight">
          {settings?.ctaTitle || 'Ready to ship high-performance software?'}
        </h2>
        <p className="text-sm sm:text-base text-ink-muted max-w-lg mx-auto font-sans leading-relaxed">
          {settings?.ctaDescription ||
            'Skip the agency bureaucracy. Speak directly with the engineers who will architect and build your product from day one.'}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <MagneticButton>
            <Button
              as={Link}
              viewTransition
              to="/contact"
              variant="primary"
              size="lg"
              rightIcon={<ArrowRight className="w-4 h-4 arrow-nudge-icon" />}
              className="group"
            >
              Request a Technical Proposal
            </Button>
          </MagneticButton>
        </div>
      </Card>
    </div>
  );
}
