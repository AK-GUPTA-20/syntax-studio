import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  HelpCircle,
  Layers,
  Zap,
  Shield,
  Clock,
  Sparkles,
  Award,
  Check,
  CreditCard,
  Copy,
  ExternalLink,
  Landmark,
  QrCode,
  Wallet
} from 'lucide-react';
import { getServices, getSettings } from '../api/client';
import { ServiceSkeleton, TierSkeleton, FaqSkeleton } from '../components/SkeletonLoader';
import { SafeExternalLink } from '../utils/security';
import { buildUpiUri } from '../utils/paymentHelpers';
import SEO, { SITE_ORIGIN } from '../components/SEO';
import { toSlug } from '../utils/seoHelpers';
import { Reveal, SpotlightCard, KineticText, MagneticButton } from '../components/MotionPrimitives';
import { useGsapScrollChoreography } from '../motion/useSmoothScrollAndGsap';

const FaqAccordion = lazy(() => import('../components/FaqAccordion'));
const ProjectEstimator = lazy(() => import('../components/ProjectEstimator'));

export default function ServicesPage() {
  const [services, setServices] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copiedKey, setCopiedKey] = useState(null);
  const [upiAmountInput, setUpiAmountInput] = useState('');
  const pageRef = useRef(null);

  useGsapScrollChoreography(pageRef, [loading, services.length]);

  const handleCopy = (val, key) => {
    if (!val) return;
    navigator.clipboard.writeText(val);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  useEffect(() => {
    async function loadData() {
      try {
        const [servicesData, settingsData] = await Promise.all([
          getServices(),
          getSettings().catch(() => null)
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
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-2 text-xs font-mono mb-4 text-cyan shadow-sm">
          <span>{settings?.servicesPageBadge || "// Full-Cycle Engineering Services"}</span>
        </div>
        <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-text mb-5 leading-tight tracking-tight">
          <KineticText
            text={settings?.servicesPageTitle || "Engineered for Velocity, Scale & Security"}
            highlightWords={['Velocity,', 'Scale', 'Security']}
            highlightClassName="gradient-text-amber"
          />
        </h1>
        <p className="text-base sm:text-lg text-muted leading-relaxed font-sans">
          {settings?.servicesPageSubtitle || "From responsive, hand-crafted frontend interfaces to resilient high-throughput backend APIs, we engineer custom software that solves real business bottlenecks."}
        </p>
      </div>

      {/* Engagement Models & Tiers */}
      {(loading || engagementTiers.length > 0) && (
        <section className="mb-24">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="font-mono text-xs text-amber uppercase tracking-wider mb-2">// Engagement Models</p>
            <h2 className="font-display text-3xl font-bold text-text">Transparent, Milestone-Based Sprints</h2>
            <p className="text-xs sm:text-sm text-muted mt-1 font-sans">
              Every engagement is fixed-price. Zero hourly surprises, zero retainers until work is delivered.
            </p>
          </div>

          {loading ? (
            <TierSkeleton />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {engagementTiers.map((tier, idx) => (
                <Reveal key={idx} delayMs={idx * 80}>
                  <SpotlightCard
                    accent={tier.popular ? 'amber' : 'cyan'}
                    className={`rounded-2xl p-5 sm:p-8 flex flex-col justify-between transition-all relative h-full studio-card ${
                      tier.popular
                        ? 'border-amber shadow-glow-amber/20 ring-1 ring-amber/50'
                        : 'hover:border-cyan/40'
                    }`}
                  >
                    {tier.popular && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-amber text-ink text-[11px] font-mono font-bold uppercase tracking-wider inline-flex items-center gap-1 shadow-md">
                        <Sparkles size={11} strokeWidth={1.75} aria-hidden="true" />
                        <span>Most Popular</span>
                      </div>
                    )}

                  <div>
                    <div className="flex items-center justify-between mb-3">
                      {tier.badge && (
                        <span className="text-[11px] font-mono text-cyan bg-cyan/10 px-2 py-0.5 rounded border border-cyan/20">
                          {tier.badge}
                        </span>
                      )}
                      {tier.timeline && (
                        <span className="text-xs font-mono text-muted flex items-center gap-1">
                          <Clock size={12} className="text-amber" />
                          {tier.timeline}
                        </span>
                      )}
                    </div>

                    <h3 className="font-display text-xl font-bold text-text mb-2">{tier.name}</h3>
                    {tier.target && (
                      <p className="text-xs text-muted leading-relaxed font-sans mb-5">{tier.target}</p>
                    )}

                    {tier.price && (
                      <div className="pb-5 mb-5 border-b border-border/80">
                        <span className="font-mono text-xs text-muted block">Fixed-Price Range</span>
                        <span className="font-display text-2xl font-bold text-amber">{tier.price}</span>
                      </div>
                    )}

                    {tier.features && tier.features.length > 0 && (
                      <div className="space-y-2.5 mb-8">
                        <p className="text-[11px] font-mono text-text font-semibold uppercase tracking-wider">// Included Deliverables:</p>
                        {tier.features.map((feat, fIdx) => (
                          <div key={fIdx} className="flex items-start gap-2 text-xs font-mono text-muted">
                            <Check size={14} className="text-green shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <Link
                    to={`/contact?service=${encodeURIComponent(tier.name)}&budget=${encodeURIComponent(tier.price || '')}`}
                    className={`group w-full py-3 rounded-lg text-xs font-mono font-semibold flex items-center justify-center gap-2 transition-all btn-micro ${
                      tier.popular
                        ? 'bg-amber text-ink hover:bg-amber/90 shadow-md'
                        : 'bg-surface2 border border-border text-text hover:border-cyan/50 hover:text-cyan'
                    }`}
                  >
                    <span>{tier.ctaText || 'Inquire for Sprint'}</span>
                    <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" className="arrow-nudge-icon" />
                  </Link>
                  </SpotlightCard>
                </Reveal>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Services Detailed List */}
      <section className="mb-24">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="font-mono text-xs text-cyan uppercase tracking-wider mb-2">// Capabilities Catalog</p>
          <h2 className="font-display text-3xl font-bold text-text">
            {settings?.servicesCatalogTitle || "Specialized Engineering Modules"}
          </h2>
          <p className="text-xs sm:text-sm text-muted mt-1 font-sans">
            {settings?.servicesCatalogSubtitle || "Modular services we assemble to create tailored, high-performance solutions for your platform."}
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-24">
            {[1, 2, 3, 4].map((n) => <ServiceSkeleton key={n} />)}
          </div>
        ) : services.length === 0 ? (
          <div className="p-12 rounded-2xl border border-border bg-surface text-center space-y-3 font-mono text-xs">
            <p className="text-text font-medium text-sm">No engineering services found in the database.</p>
            <p className="text-muted">Use the administrative panel to publish new service modules.</p>
          </div>
        ) : (
          <div className="space-y-12">
            {services.filter(s => s.enabled !== false).map((service, index) => (
              <Reveal key={service.id || index} delayMs={60}>
                <SpotlightCard
                  accent="cyan"
                  className="rounded-2xl studio-card p-5 sm:p-8 lg:p-10 hover-lift relative"
                >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  {/* Left Overview Column */}
                  <div className="lg:col-span-6 space-y-4">
                    <div className="flex items-center flex-wrap gap-3">
                      <span className="font-mono text-xs text-amber font-semibold px-2.5 py-1 rounded bg-amber/10 border border-amber/30">
                        // {service.code || `0${index + 1}`}
                      </span>
                      <span className="font-mono text-xs text-amber font-bold border border-amber/20 px-2 py-0.5 rounded">
                        {service.priceLabel
                          ? service.priceLabel
                          : service.price > 0
                          ? `${settings?.paymentDetails?.currencySymbol || '₹'}${Number(service.price).toLocaleString('en-IN')}`
                          : 'Contact for pricing'}
                      </span>
                      {service.typicalTimeline && (
                        <span className="font-mono text-xs text-muted flex items-center gap-1">
                          <Clock size={12} className="text-amber" />
                          <span>Timeline: {service.typicalTimeline}</span>
                        </span>
                      )}
                    </div>

                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-text">
                      {service.title}
                    </h2>

                    <p className="text-sm text-muted leading-relaxed font-sans">
                      {service.overview || service.shortDescription}
                    </p>

                    {/* Tech stack */}
                    {service.technologies && service.technologies.length > 0 && (
                      <div className="pt-2">
                        <p className="font-mono text-xs text-cyan mb-2">// Core Stack</p>
                        <div className="flex flex-wrap gap-1.5">
                          {service.technologies.map((t) => (
                            <span
                              key={t}
                              className="px-2.5 py-1 rounded text-xs font-mono bg-surface2 border border-border text-text/90"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="pt-4 flex flex-wrap items-center gap-3">
                      <Link
                        to={`/contact?service=${encodeURIComponent(service.title)}`}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-mono font-semibold bg-amber text-ink hover:bg-amber/90 transition-all shadow-sm active:scale-95"
                      >
                        <span>Inquire About {service.title}</span>
                        <ArrowRight size={14} />
                      </Link>
                      <Link
                        to={`/services/${toSlug(service.title)}`}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-mono border border-border bg-surface2 text-cyan hover:border-cyan/60 transition-all"
                      >
                        <span>Service Details &amp; Case Studies</span>
                        <ArrowRight size={13} />
                      </Link>
                    </div>
                  </div>

                  {/* Right Columns: Problems & Deliverables */}
                  <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-6 bg-surface2/40 p-6 rounded-xl border border-border/60">
                    {/* Problems We Solve */}
                    <div>
                      <h3 className="font-mono text-xs text-amber uppercase tracking-wider mb-3 font-semibold">
                        Problems We Solve:
                      </h3>
                      <ul className="space-y-2 text-xs text-muted font-sans">
                        {(service.problemsSolved || []).map((p, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="text-amber mt-0.5 font-bold">›</span>
                            <span>{p}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Deliverables */}
                    <div>
                      <h3 className="font-mono text-xs text-green uppercase tracking-wider mb-3 font-semibold">
                        What We Deliver:
                      </h3>
                      <ul className="space-y-2 text-xs text-muted font-sans">
                        {(service.deliverables || []).map((d, idx) => {
                          const deliverableText = typeof d === 'string' ? d : d.text;
                          if (!deliverableText) return null;
                          return (
                            <li key={idx} className="flex items-start gap-2">
                              <CheckCircle2 size={13} className="text-green shrink-0 mt-0.5" />
                              <span>{deliverableText}</span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </div>
                </div>
                </SpotlightCard>
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* Interactive Project Cost & Timeline Estimator */}
      <section id="estimator" className="mb-24 scroll-mt-28">
        <Suspense fallback={<div className="h-96 rounded-2xl border border-border bg-surface/60" />}>
          <ProjectEstimator settings={settings} promoDiscount={settings?.discountPercentage ?? 10} />
        </Suspense>
      </section>

      {/* Admin-Managed Payment Details & Milestone Billing */}
      {settings?.paymentDetails?.enabled !== false && settings?.paymentDetails && (
        <section id="payment-details" className="mb-24 scroll-mt-28">
          <div className="max-w-2xl mb-10">
            <p className="font-mono text-xs text-cyan uppercase tracking-wider mb-2">
              // Transparent Billing & Payment Channels
            </p>
            <h2 className="font-display text-3xl font-bold text-text">
              Milestone Payment Schedule & Details
            </h2>
            <p className="text-xs sm:text-sm text-muted mt-1 font-sans">
              {settings.paymentDetails.paymentNotes || 'All milestone payments include an official invoice. 100% source code & IP ownership transfers upon final settlement.'}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Milestone Breakdown */}
            <div className="lg:col-span-6 p-6 rounded-2xl border border-border bg-surface space-y-5">
              <div className="flex items-center justify-between border-b border-border/60 pb-3">
                <h3 className="font-display font-bold text-lg text-text flex items-center gap-2">
                  <Wallet size={18} className="text-amber" />
                  <span>Milestone Payment Split</span>
                </h3>
                <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-amber/10 border border-amber/30 text-amber">
                  {settings.paymentDetails.currencyCode || 'INR'} ({settings.paymentDetails.currencySymbol || '₹'})
                </span>
              </div>

              <div className="space-y-3">
                {(settings.paymentDetails.milestoneBreakdown || []).map((ms, idx) => (
                  <div key={idx} className="p-3.5 rounded-xl border border-border bg-surface2/50 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-display font-semibold text-sm text-text">{ms.label}</p>
                      {ms.note && <p className="text-xs text-muted mt-0.5">{ms.note}</p>}
                    </div>
                    <span className="font-mono text-base font-bold text-amber px-3 py-1 rounded-lg bg-amber/10 border border-amber/30 shrink-0">
                      {ms.percentage}%
                    </span>
                  </div>
                ))}
              </div>

              {(settings.paymentDetails.acceptedMethods || []).length > 0 && (
                <div className="pt-2">
                  <p className="text-[11px] font-mono text-cyan uppercase tracking-wider mb-2">Accepted Methods</p>
                  <div className="flex flex-wrap gap-2">
                    {settings.paymentDetails.acceptedMethods.map((method, i) => (
                      <span key={i} className="px-2.5 py-1 rounded-lg bg-surface2 border border-border text-xs font-mono text-text">
                        {method}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {(settings.paymentDetails.gstEnabled || settings.paymentDetails.gstNumber || settings.paymentDetails.billingEmail) && (
                <div className="pt-3 border-t border-border/60 text-xs font-mono text-muted space-y-1">
                  {settings.paymentDetails.gstEnabled && (
                    <p>
                      Tax / GST: <span className="text-text font-semibold">{settings.paymentDetails.gstPercentage}% GST applicable</span>
                      {settings.paymentDetails.gstNumber ? ` • GSTIN: ${settings.paymentDetails.gstNumber}` : ''}
                    </p>
                  )}
                  {!settings.paymentDetails.gstEnabled && settings.paymentDetails.gstNumber && (
                    <p>GSTIN: <span className="text-text">{settings.paymentDetails.gstNumber}</span></p>
                  )}
                  {settings.paymentDetails.billingEmail && (
                    <p>
                      Billing Desk:{' '}
                      <a href={`mailto:${settings.paymentDetails.billingEmail}`} className="text-cyan hover:underline">
                        {settings.paymentDetails.billingEmail}
                      </a>
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Direct Payment Channels (UPI / QR / Bank / Link) */}
            <div className="lg:col-span-6 p-6 rounded-2xl border border-border bg-surface space-y-5">
              <div className="flex items-center justify-between border-b border-border/60 pb-3">
                <h3 className="font-display font-bold text-lg text-text flex items-center gap-2">
                  <CreditCard size={18} className="text-cyan" />
                  <span>Direct Payment Channels</span>
                </h3>
                {settings.paymentDetails.showPaymentLink !== false && settings.paymentDetails.paymentLink && (
                  <SafeExternalLink
                    href={settings.paymentDetails.paymentLink}
                    className="px-3 py-1.5 rounded-lg bg-amber text-ink font-mono text-xs font-bold hover:bg-amber/90 flex items-center gap-1.5"
                  >
                    <span>Pay Online</span>
                    <ExternalLink size={12} />
                  </SafeExternalLink>
                )}
              </div>

              {/* UPI & QR */}
              {settings.paymentDetails.showUpiDetails !== false &&
                (settings.paymentDetails.upiId || settings.paymentDetails.qrCodeImage) && (
                  <div className="p-4 rounded-xl border border-border bg-surface2/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-mono text-cyan font-semibold">
                        <QrCode size={14} />
                        <span>UPI Instant Transfer</span>
                      </div>
                      {settings.paymentDetails.upiMerchantName && (
                        <p className="text-xs text-muted">Payee: <span className="text-text">{settings.paymentDetails.upiMerchantName}</span></p>
                      )}
                      {settings.paymentDetails.upiId && (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <code className="px-2.5 py-1 rounded bg-ink border border-border text-amber font-mono text-xs break-all">
                              {settings.paymentDetails.upiId}
                            </code>
                            <button
                              type="button"
                              onClick={() => handleCopy(settings.paymentDetails.upiId, 'upi')}
                              className="p-1.5 rounded bg-surface border border-border text-muted hover:text-text"
                              title="Copy UPI ID"
                            >
                              {copiedKey === 'upi' ? <Check size={13} className="text-green" /> : <Copy size={13} />}
                            </button>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <input
                              type="number"
                              min="0"
                              placeholder={`Amount (${settings.paymentDetails.currencySymbol || '₹'}) optional`}
                              value={upiAmountInput}
                              onChange={(e) => setUpiAmountInput(e.target.value)}
                              className="w-36 px-2.5 py-1 rounded bg-ink border border-border text-[11px] font-mono text-text"
                            />
                            <a
                              href={buildUpiUri({
                                upiId: settings.paymentDetails.upiId,
                                payeeName: settings.paymentDetails.upiMerchantName || settings.companyName || 'Syntax Studio',
                                amount: Number(upiAmountInput) || 0,
                                currencyCode: settings.paymentDetails.currencyCode || 'INR',
                                note: 'Syntax Studio Milestone Payment'
                              })}
                              className="px-2.5 py-1 rounded bg-cyan/15 border border-cyan/40 text-cyan font-mono text-[11px] font-semibold hover:bg-cyan/25 flex items-center gap-1"
                            >
                              <span>Pay via UPI App</span>
                              <ExternalLink size={11} />
                            </a>
                          </div>
                        </div>
                      )}
                    </div>
                    {settings.paymentDetails.qrCodeImage && (
                      <div className="w-24 h-24 rounded-xl border border-border bg-white p-1 shrink-0 overflow-hidden">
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
                (settings.paymentDetails.accountNumber || settings.paymentDetails.bankName || settings.paymentDetails.ifscCode) && (
                  <div className="p-4 rounded-xl border border-border bg-surface2/50 space-y-2.5 font-mono text-xs">
                    <div className="flex items-center gap-1.5 text-amber font-semibold">
                      <Landmark size={14} />
                      <span>Bank Transfer (NEFT / IMPS / RTGS / Wire)</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                      {settings.paymentDetails.accountHolderName && (
                        <div>
                          <span className="text-muted block">Account Name</span>
                          <span className="text-text font-semibold">{settings.paymentDetails.accountHolderName}</span>
                        </div>
                      )}
                      {settings.paymentDetails.bankName && (
                        <div>
                          <span className="text-muted block">Bank</span>
                          <span className="text-text font-semibold">{settings.paymentDetails.bankName}</span>
                        </div>
                      )}
                      {settings.paymentDetails.accountNumber && (
                        <div className="flex items-center justify-between gap-2 bg-ink/60 px-2.5 py-1.5 rounded border border-border/60">
                          <div>
                            <span className="text-muted block text-[10px]">Account No.</span>
                            <span className="text-text font-semibold">{settings.paymentDetails.accountNumber}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopy(settings.paymentDetails.accountNumber, 'acc')}
                            className="text-muted hover:text-text"
                            title="Copy Account Number"
                          >
                            {copiedKey === 'acc' ? <Check size={12} className="text-green" /> : <Copy size={12} />}
                          </button>
                        </div>
                      )}
                      {settings.paymentDetails.ifscCode && (
                        <div className="flex items-center justify-between gap-2 bg-ink/60 px-2.5 py-1.5 rounded border border-border/60">
                          <div>
                            <span className="text-muted block text-[10px]">IFSC Code</span>
                            <span className="text-cyan font-semibold">{settings.paymentDetails.ifscCode}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopy(settings.paymentDetails.ifscCode, 'ifsc')}
                            className="text-muted hover:text-text"
                            title="Copy IFSC"
                          >
                            {copiedKey === 'ifsc' ? <Check size={12} className="text-green" /> : <Copy size={12} />}
                          </button>
                        </div>
                      )}
                      {settings.paymentDetails.branchName && (
                        <div>
                          <span className="text-muted block">Branch</span>
                          <span className="text-text">{settings.paymentDetails.branchName}</span>
                        </div>
                      )}
                      {settings.paymentDetails.swiftCode && (
                        <div>
                          <span className="text-muted block">SWIFT / BIC</span>
                          <span className="text-text">{settings.paymentDetails.swiftCode}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

              {!(
                (settings.paymentDetails.showUpiDetails !== false && (settings.paymentDetails.upiId || settings.paymentDetails.qrCodeImage)) ||
                (settings.paymentDetails.showBankDetails !== false && (settings.paymentDetails.accountNumber || settings.paymentDetails.bankName)) ||
                (settings.paymentDetails.showPaymentLink !== false && settings.paymentDetails.paymentLink)
              ) && (
                <div className="p-5 rounded-xl border border-dashed border-border text-xs font-mono text-muted">
                  Direct payment instructions and invoice links are issued upon project scope approval.
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Client Questions & Answers */}
      <section className="mb-20">
        <div className="max-w-2xl mb-12">
          <p className="font-mono text-xs text-amber uppercase tracking-wider mb-2">
            // Client Questions & Answers
          </p>
          <h2 className="font-display text-3xl font-bold text-text">
            Frequently Asked Questions
          </h2>
          <p className="text-xs sm:text-sm text-muted mt-1 font-sans">
            Clear, honest answers about our engineering process, milestones, and guarantees.
          </p>
        </div>

        <Suspense fallback={<FaqSkeleton />}>
          <FaqAccordion customFaqs={settings?.faqs} loading={loading} />
        </Suspense>
      </section>

      {/* Final Call to Action */}
      <div className="p-8 sm:p-14 rounded-2xl border border-border bg-surface text-center space-y-5 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-64 h-64 bg-amber/5 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-cyan/5 rounded-full blur-3xl pointer-events-none"></div>

        <h2 className="font-display text-3xl sm:text-4xl font-bold text-text">
          {settings?.ctaTitle || "Ready to ship high-performance software?"}
        </h2>
        <p className="text-sm text-muted max-w-lg mx-auto font-sans">
          {settings?.ctaDescription || "Skip the agency bureaucracy. Speak directly with the engineers who will architect and build your product from day one."}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <MagneticButton>
            <Link
              viewTransition
              to="/contact"
              className="group inline-flex items-center gap-2 px-7 py-3.5 rounded-lg text-xs font-mono font-semibold bg-amber text-ink hover:bg-amber/90 hover:shadow-glow-amber transition-all shadow-md btn-micro"
            >
              <span>Request a Technical Proposal</span>
              <ArrowRight size={15} className="arrow-nudge-icon" />
            </Link>
          </MagneticButton>
        </div>
      </div>
    </div>
  );
}
