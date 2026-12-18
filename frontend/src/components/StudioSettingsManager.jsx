import React, { useEffect, useMemo, useState } from 'react';
import {
  Save,
  Plus,
  Trash2,
  Sliders,
  Zap,
  GraduationCap,
  Home,
  Layout,
  ShieldCheck,
  Sparkles,
  Users,
  HelpCircle,
  FolderPlus,
  Search,
  RotateCcw,
  Info,
  Layers,
  FileText,
  Tag,
  Calculator,
  CreditCard,
  AlertTriangle,
} from 'lucide-react';
import ImageUploader from './ImageUploader';
import {
  Badge,
  Button,
  Card,
  CardContent,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  Select,
  Switch,
  Textarea,
  useToast,
} from './ui';

const DEFAULT_ESTIMATOR_CONFIG = {
  enabled: true,
  currencySymbol: '₹',
  projectTypes: [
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
  ],
  featureAddons: [
    { id: 'auth', label: 'Auth & Role Permissions', price: 2000, days: 3 },
    { id: 'payment', label: 'Payment Gateway (UPI/Cards)', price: 3000, days: 4 },
    { id: 'ai', label: 'Gemini / AI Intelligence', price: 4500, days: 5 },
    { id: 'realtime', label: 'Live WebSockets / Notifications', price: 2500, days: 3 },
    { id: 'admin', label: 'Executive Admin Dashboard', price: 3500, days: 4 },
    { id: 'media', label: 'ImageKit / Cloud CDN Delivery', price: 1500, days: 2 },
    { id: 'seo', label: 'Enterprise SEO & Schema Markup', price: 1800, days: 2 },
    { id: 'audit', label: 'Bank-Grade Security Hardening', price: 2200, days: 3 },
  ],
  timelineSpeeds: [
    { id: 'standard', label: 'Standard Delivery', multiplier: 1.0, badge: 'Standard Sprint', description: 'Balanced sprints with comprehensive unit testing.' },
    { id: 'express', label: 'Accelerated Pace', multiplier: 1.25, badge: '25% Faster', description: 'Dedicated daily pair-programming velocity.' },
    { id: 'urgent', label: 'Rapid Prototype / MVP', multiplier: 1.5, badge: 'Priority Sprint', description: 'Fastest track with prioritized architecture delivery.' },
  ],
};

const DEFAULT_PAYMENT_DETAILS = {
  enabled: true,
  showUpiDetails: true,
  showBankDetails: true,
  showPaymentLink: true,
  currencyCode: 'INR',
  currencySymbol: '₹',
  acceptedMethods: [
    'UPI / QR Code',
    'Bank Transfer (NEFT / IMPS / RTGS)',
    'Razorpay / Credit & Debit Cards',
  ],
  upiId: '',
  upiMerchantName: 'Syntax Studio',
  qrCodeImage: '',
  bankName: '',
  accountHolderName: '',
  accountNumber: '',
  ifscCode: '',
  branchName: '',
  swiftCode: '',
  paymentLink: '',
  gstEnabled: false,
  gstNumber: '',
  gstPercentage: 18,
  advancePercentage: 40,
  milestoneBreakdown: [
    { label: 'Project Kickoff & Architecture', percentage: 40, note: 'Payable upon scope sign-off' },
    { label: 'Mid-Sprint Staging Preview', percentage: 30, note: 'Payable upon staging approval' },
    { label: 'Production Launch & IP Handover', percentage: 30, note: 'Payable prior to final repo transfer' },
  ],
  billingEmail: '',
  paymentNotes: 'All milestone payments include an official invoice. 100% source code & IP ownership transfers upon final settlement.',
};

export default function StudioSettingsManager({
  settings,
  setSettings,
  onSave,
  saving = false,
  showToast,
  token = '',
  initialSubTab = 'identity',
}) {
  const toast = useToast();
  const [activeSubTab, setActiveSubTab] = useState(initialSubTab || 'identity');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (initialSubTab) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  const [showAddSectionModal, setShowAddSectionModal] = useState(false);
  const [newSectionName, setNewSectionName] = useState('');
  const [newSectionDesc, setNewSectionDesc] = useState('');

  const [showAddFieldModal, setShowAddFieldModal] = useState(false);
  const [targetSectionId, setTargetSectionId] = useState('');
  const [newFieldData, setNewFieldData] = useState({
    key: '',
    label: '',
    value: '',
    type: 'text',
  });

  const [confirmState, setConfirmState] = useState({
    open: false,
    title: '',
    description: '',
    onConfirm: null,
  });

  const [isDirty, setIsDirty] = useState(false);
  const [validationError, setValidationError] = useState('');

  const notify = (msg, variant = 'info') => {
    if (showToast) {
      showToast(msg, variant);
    } else {
      toast[variant]?.(msg) || toast(msg);
    }
  };

  const updateSetting = (key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setIsDirty(true);
    setValidationError('');
  };

  const estimatorConfig = {
    ...DEFAULT_ESTIMATOR_CONFIG,
    ...(settings?.estimatorConfig || {}),
    projectTypes: settings?.estimatorConfig?.projectTypes?.length
      ? settings.estimatorConfig.projectTypes
      : DEFAULT_ESTIMATOR_CONFIG.projectTypes,
    featureAddons: settings?.estimatorConfig?.featureAddons?.length
      ? settings.estimatorConfig.featureAddons
      : DEFAULT_ESTIMATOR_CONFIG.featureAddons,
    timelineSpeeds: settings?.estimatorConfig?.timelineSpeeds?.length
      ? settings.estimatorConfig.timelineSpeeds
      : DEFAULT_ESTIMATOR_CONFIG.timelineSpeeds,
  };

  const paymentDetails = {
    ...DEFAULT_PAYMENT_DETAILS,
    ...(settings?.paymentDetails || {}),
    milestoneBreakdown: settings?.paymentDetails?.milestoneBreakdown?.length
      ? settings.paymentDetails.milestoneBreakdown
      : DEFAULT_PAYMENT_DETAILS.milestoneBreakdown,
    acceptedMethods: settings?.paymentDetails?.acceptedMethods?.length
      ? settings.paymentDetails.acceptedMethods
      : DEFAULT_PAYMENT_DETAILS.acceptedMethods,
  };

  const updateEstimator = (patch) => {
    updateSetting('estimatorConfig', { ...estimatorConfig, ...patch });
  };

  const updatePayment = (patch) => {
    updateSetting('paymentDetails', { ...paymentDetails, ...patch });
  };

  const milestoneTotal = useMemo(
    () =>
      (paymentDetails.milestoneBreakdown || []).reduce(
        (sum, m) => sum + (Number(m.percentage) || 0),
        0
      ),
    [paymentDetails.milestoneBreakdown]
  );

  const subSections = useMemo(
    () => [
      { id: 'identity', label: 'Identity & Hero', desc: 'Brand name, headlines & contact info', icon: Sliders, badge: 'Core' },
      { id: 'estimator', label: 'Estimator Pricing', desc: 'Platform base rates, add-ons & multipliers', icon: Calculator, badge: `${settings?.estimatorConfig?.projectTypes?.length || DEFAULT_ESTIMATOR_CONFIG.projectTypes.length} Types` },
      { id: 'payment', label: 'Payment & Billing', desc: 'UPI, QR, bank details, GST & milestones', icon: CreditCard, badge: settings?.paymentDetails?.enabled === false ? 'Hidden' : 'Active' },
      { id: 'tiers', label: 'Engagement Tiers', desc: 'Pricing tiers displayed on /services', icon: Layers, badge: `${(settings?.engagementTiers || []).length} Tiers` },
      { id: 'discounts', label: 'Promo Codes & Offers', desc: 'Inquiry discount codes & offers', icon: Tag, badge: `${settings?.discountPercentage ?? 10}% OFF` },
      { id: 'capabilities', label: 'Capabilities', desc: 'Section headers & capability cards', icon: Zap, badge: `${settings?.capabilities?.length || 0} items` },
      { id: 'branding', label: 'Academic & Tech Stack', desc: 'Colleges, stack & footer settings', icon: GraduationCap, badge: 'Branding' },
      { id: 'homepage', label: 'Homepage Sections', desc: 'Featured projects, services & arsenal', icon: Home, badge: '5 Sections' },
      { id: 'subpages', label: 'Subpages Headers', desc: 'About, services, team & contact banners', icon: Layout, badge: '4 Pages' },
      { id: 'commitments', label: 'Commitments', desc: 'Guarantees on contact sidebar', icon: ShieldCheck, badge: `${settings?.commitments?.length || 0} items` },
      { id: 'principles', label: 'Core Principles', desc: 'Four engineering pillars on /about', icon: Sparkles, badge: `${settings?.values?.length || 0} items` },
      { id: 'advantages', label: 'Founder Advantages', desc: 'Why founders win on /team', icon: Users, badge: `${settings?.advantages?.length || 0} items` },
      { id: 'faqs', label: 'FAQ Manager', desc: 'Frequently asked questions on /services', icon: HelpCircle, badge: `${settings?.faqs?.length || 0} items` },
      { id: 'cro', label: 'Blueprint & Metrics', desc: 'Unlockable case study & SLA badges', icon: Sparkles, badge: settings?.unlockableCaseStudy?.enabled === false ? 'Hidden' : 'Active' },
      { id: 'terms', label: 'Terms & Conditions', desc: 'Legal terms on contact & /terms', icon: FileText, badge: settings?.termsAndConditions ? 'Published' : 'Draft' },
      { id: 'custom', label: 'Custom Sections', desc: 'Custom key-value settings sections', icon: FolderPlus, badge: `${(settings?.customSections || []).length} Sections` },
    ],
    [settings]
  );

  const filteredSubSections = useMemo(() => {
    if (!searchQuery.trim()) return subSections;
    const q = searchQuery.toLowerCase();
    return subSections.filter(
      (sec) =>
        sec.label.toLowerCase().includes(q) ||
        sec.desc.toLowerCase().includes(q) ||
        sec.id.toLowerCase().includes(q)
    );
  }, [subSections, searchQuery]);

  const handleSaveForm = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setValidationError('');

    if (!settings?.companyName?.trim()) {
      setValidationError('Company name in Identity & Hero cannot be empty.');
      setActiveSubTab('identity');
      notify('Company name is required before saving.', 'warning');
      return;
    }

    const discountPct = Number(settings?.discountPercentage ?? 10);
    if (discountPct < 0 || discountPct > 100) {
      setValidationError('Discount percentage must be between 0 and 100.');
      setActiveSubTab('discounts');
      notify('Invalid discount percentage (must be 0–100%).', 'warning');
      return;
    }

    await onSave(e);
    setIsDirty(false);
  };

  const handleAddCustomSection = (e) => {
    e.preventDefault();
    if (!newSectionName.trim()) return;

    const newSec = {
      id: `sec_${Date.now()}`,
      name: newSectionName.trim(),
      description: newSectionDesc.trim(),
      fields: [],
    };

    updateSetting('customSections', [...(settings?.customSections || []), newSec]);
    setNewSectionName('');
    setNewSectionDesc('');
    setShowAddSectionModal(false);
    notify(`New settings section "${newSec.name}" created!`, 'success');
  };

  const handleDeleteCustomSection = (secId, secName) => {
    setConfirmState({
      open: true,
      title: 'Delete Custom Section',
      description: `Remove "${secName || 'this section'}" and all of its custom fields? Remember to click Save All Settings to publish.`,
      onConfirm: () => {
        const updated = (settings?.customSections || []).filter((s) => s.id !== secId);
        updateSetting('customSections', updated);
        setConfirmState({ open: false, title: '', description: '', onConfirm: null });
        notify('Custom section removed', 'info');
      },
    });
  };

  const handleAddCustomField = (e) => {
    e.preventDefault();
    if (!newFieldData.key.trim() || !newFieldData.label.trim()) return;

    const sanitizedKey = newFieldData.key.trim().replace(/\s+/g, '_');
    const fieldItem = {
      id: `fld_${Date.now()}`,
      key: sanitizedKey,
      label: newFieldData.label.trim(),
      value: newFieldData.value,
      type: newFieldData.type || 'text',
    };

    const sections = [...(settings?.customSections || [])];
    const secIndex = sections.findIndex((s) => s.id === targetSectionId);

    if (secIndex >= 0) {
      sections[secIndex] = {
        ...sections[secIndex],
        fields: [...(sections[secIndex].fields || []), fieldItem],
      };
    } else {
      sections.push({
        id: `sec_${Date.now()}`,
        name: 'General Additional Settings',
        description: 'User-defined custom parameters',
        fields: [fieldItem],
      });
    }

    updateSetting('customSections', sections);
    setNewFieldData({ key: '', label: '', value: '', type: 'text' });
    setShowAddFieldModal(false);
    notify(`Setting "${fieldItem.label}" added!`, 'success');
  };

  const handleUpdateCustomFieldValue = (secId, fieldId, newValue) => {
    const sections = (settings?.customSections || []).map((sec) => {
      if (sec.id !== secId) return sec;
      return {
        ...sec,
        fields: (sec.fields || []).map((f) => (f.id === fieldId ? { ...f, value: newValue } : f)),
      };
    });
    updateSetting('customSections', sections);
  };

  const handleDeleteCustomField = (secId, fieldId) => {
    const sections = (settings?.customSections || []).map((sec) => {
      if (sec.id !== secId) return sec;
      return {
        ...sec,
        fields: (sec.fields || []).filter((f) => f.id !== fieldId),
      };
    });
    updateSetting('customSections', sections);
    notify('Custom field deleted', 'info');
  };

  const activeSectionObj = subSections.find((s) => s.id === activeSubTab) || subSections[0];

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <Card>
        <CardContent className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 dark:bg-[#E8A33D]/15 dark:border-[#E8A33D]/35 dark:text-[#E8A33D] flex items-center justify-center">
                <Sliders className="w-4 h-4" aria-hidden="true" />
              </div>
              <h2 className="font-display text-xl font-bold text-ink">
                Studio Configuration &amp; Settings
              </h2>
              {isDirty && (
                <Badge variant="amber" size="sm" dot>
                  Unsaved Changes
                </Badge>
              )}
            </div>
            <p className="text-sm text-ink-muted">
              Manage global branding, estimator rates, payment channels, engagement tiers, and custom fields.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              onClick={() => {
                setTargetSectionId(settings?.customSections?.[0]?.id || 'default');
                setShowAddFieldModal(true);
              }}
            >
              Add Custom Setting
            </Button>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<FolderPlus className="w-3.5 h-3.5" />}
              onClick={() => setShowAddSectionModal(true)}
            >
              New Section
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={saving}
              leftIcon={<Save className="w-3.5 h-3.5" />}
              onClick={handleSaveForm}
            >
              {saving ? 'Saving...' : 'Save All Settings'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {validationError && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 dark:bg-[#EF6E6E]/10 dark:border-[#EF6E6E]/35 dark:text-[#EF6E6E] text-sm flex items-center gap-2"
        >
          <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{validationError}</span>
        </div>
      )}

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Sub-settings Directory */}
        <div className="lg:col-span-4 space-y-3">
          <Input
            aria-label="Search setting sections"
            leftIcon={<Search className="w-4 h-4" />}
            placeholder="Search setting sections..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />

          <Card className="p-2 space-y-1">
            <div className="px-3 py-2 text-[11px] font-mono uppercase tracking-wider text-ink-muted font-semibold flex justify-between items-center">
              <span>Sub-Settings Directory</span>
              <span>{subSections.length} Sections</span>
            </div>

            <nav aria-label="Settings sections" className="space-y-1">
              {filteredSubSections.map((sub) => {
                const Icon = sub.icon;
                const isActive = activeSubTab === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setActiveSubTab(sub.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={[
                      'w-full p-2.5 rounded-xl text-left transition-colors flex items-center justify-between gap-2 group',
                      isActive
                        ? 'bg-emerald-50 border border-emerald-200 text-emerald-900 dark:bg-[#E8A33D]/15 dark:border-[#E8A33D]/40 dark:text-[#E8A33D]'
                        : 'hover:bg-canvas-subtle border border-transparent text-ink-muted hover:text-ink',
                    ].join(' ')}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-emerald-700 dark:text-[#E8A33D]' : 'text-ink-subtle group-hover:text-emerald-700 dark:group-hover:text-[#5FC8C8]'
                        }`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className={`text-xs font-semibold truncate ${isActive ? 'text-emerald-900 dark:text-[#E8A33D]' : 'text-ink'}`}>
                          {sub.label}
                        </p>
                        <p className="text-[11px] text-ink-muted truncate">{sub.desc}</p>
                      </div>
                    </div>
                    <Badge variant={isActive ? 'solid' : 'neutral'} size="sm" mono>
                      {sub.badge}
                    </Badge>
                  </button>
                );
              })}

              {filteredSubSections.length === 0 && (
                <div className="p-4 text-center text-xs text-ink-muted">
                  No matching section found.
                </div>
              )}
            </nav>
          </Card>
        </div>

        {/* Right Active Sub-Setting Form */}
        <div className="lg:col-span-8">
          <Card>
            <form onSubmit={handleSaveForm} className="p-5 sm:p-7 space-y-6">
              {/* Section Banner */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-4">
                <div className="flex items-center gap-2.5">
                  {React.createElement(activeSectionObj.icon, {
                    size: 20,
                    className: 'text-emerald-700 dark:text-[#E8A33D] shrink-0',
                    'aria-hidden': 'true',
                  })}
                  <div>
                    <h3 className="font-display text-lg font-bold text-ink">
                      {activeSectionObj.label}
                    </h3>
                    <p className="text-xs text-ink-muted">{activeSectionObj.desc}</p>
                  </div>
                </div>
                <Badge variant="emerald" mono className="self-start sm:self-auto">
                  Section {subSections.findIndex((s) => s.id === activeSubTab) + 1} of {subSections.length}
                </Badge>
              </div>

              {/* 1. IDENTITY & HERO */}
              {activeSubTab === 'identity' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      label="Company Name"
                      required
                      value={settings.companyName || ''}
                      onChange={(e) => updateSetting('companyName', e.target.value)}
                    />
                    <Input
                      label="Hero Announcement Badge"
                      value={settings.heroAnnouncement || ''}
                      onChange={(e) => updateSetting('heroAnnouncement', e.target.value)}
                    />
                  </div>

                  <Textarea
                    label="Hero Headline (Tagline)"
                    rows={2}
                    value={settings.tagline || ''}
                    onChange={(e) => updateSetting('tagline', e.target.value)}
                  />

                  <Textarea
                    label="Hero Sub-Headline"
                    rows={3}
                    value={settings.subtagline || ''}
                    onChange={(e) => updateSetting('subtagline', e.target.value)}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <Input
                      label="Contact Email"
                      type="email"
                      value={settings.contactEmail || ''}
                      onChange={(e) => updateSetting('contactEmail', e.target.value)}
                    />
                    <Input
                      label="Contact Phone"
                      value={settings.contactPhone || ''}
                      onChange={(e) => updateSetting('contactPhone', e.target.value)}
                    />
                    <Input
                      label="Studio Location"
                      value={settings.location || ''}
                      onChange={(e) => updateSetting('location', e.target.value)}
                    />
                  </div>

                  <Textarea
                    label="About the Studio Story"
                    rows={4}
                    value={settings.aboutStory || ''}
                    onChange={(e) => updateSetting('aboutStory', e.target.value)}
                  />

                  <div className="space-y-2">
                    <span className="block text-xs font-semibold text-ink">
                      Homepage Trust Stats (3 Highlights)
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {[0, 1, 2].map((idx) => {
                        const stat = settings.stats?.[idx] || { value: '', label: '' };
                        return (
                          <div key={idx} className="p-3 rounded-xl bg-canvas-subtle border border-border space-y-2">
                            <Input
                              aria-label={`Stat ${idx + 1} value`}
                              placeholder="Value (e.g. 850+)"
                              value={stat.value}
                              onChange={(e) => {
                                const newStats = [...(settings.stats || [{}, {}, {}])];
                                newStats[idx] = { ...newStats[idx], value: e.target.value };
                                updateSetting('stats', newStats);
                              }}
                            />
                            <Input
                              aria-label={`Stat ${idx + 1} label`}
                              placeholder="Label (e.g. DSA Solved)"
                              value={stat.label}
                              onChange={(e) => {
                                const newStats = [...(settings.stats || [{}, {}, {}])];
                                newStats[idx] = { ...newStats[idx], label: e.target.value };
                                updateSetting('stats', newStats);
                              }}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      label="Bottom CTA Title"
                      value={settings.ctaTitle || ''}
                      onChange={(e) => updateSetting('ctaTitle', e.target.value)}
                    />
                    <Input
                      label="Bottom CTA Description"
                      value={settings.ctaDescription || ''}
                      onChange={(e) => updateSetting('ctaDescription', e.target.value)}
                    />
                  </div>
                </div>
              )}

              {/* 1B. ESTIMATOR PRICING */}
              {activeSubTab === 'estimator' && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-emerald-50/70 border border-emerald-200">
                    <div>
                      <h4 className="font-display font-semibold text-ink text-sm flex items-center gap-2">
                        <Calculator className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                        Interactive Project Estimator Configuration
                      </h4>
                      <p className="text-xs text-ink-muted mt-0.5">
                        Control base platform prices, feature add-ons, sprint multipliers, and currency on /services#estimator.
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="xs"
                      leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                      onClick={() => {
                        updateSetting('estimatorConfig', DEFAULT_ESTIMATOR_CONFIG);
                        notify('Estimator pricing reset to defaults (click Save to publish)', 'info');
                      }}
                    >
                      Reset Defaults
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center p-4 rounded-xl border border-border bg-canvas-subtle">
                    <Switch
                      checked={estimatorConfig.enabled !== false}
                      onCheckedChange={(checked) => updateEstimator({ enabled: checked })}
                      label="Enable Interactive Estimator"
                      description="Show calculator on Services page"
                    />
                    <Input
                      label="Currency Symbol"
                      value={estimatorConfig.currencySymbol || '₹'}
                      onChange={(e) => updateEstimator({ currencySymbol: e.target.value })}
                      containerClassName="max-w-[160px]"
                    />
                  </div>

                  {/* Platform Architectures */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h5 className="font-display font-semibold text-ink text-sm">
                          Platform Architectures (Base Prices)
                        </h5>
                        <p className="text-xs text-ink-muted">Project types selectable in Step 1</p>
                      </div>
                      <Button
                        variant="soft"
                        size="xs"
                        leftIcon={<Plus className="w-3.5 h-3.5" />}
                        onClick={() => {
                          const newType = {
                            id: `type_${Date.now().toString().slice(-5)}`,
                            title: 'Custom Web Solution',
                            description: 'Tailored full-stack engineering scope.',
                            basePrice: 15000,
                            baseWeeks: 3,
                            iconName: 'Layers',
                            recommendedStack: ['React', 'Node.js'],
                          };
                          updateEstimator({ projectTypes: [...estimatorConfig.projectTypes, newType] });
                        }}
                      >
                        Add Platform
                      </Button>
                    </div>

                    <div className="space-y-3">
                      {estimatorConfig.projectTypes.map((pt, idx) => (
                        <div key={pt.id || idx} className="p-4 rounded-xl border border-border bg-canvas-subtle space-y-3">
                          <div className="flex items-center justify-between gap-3">
                            <Badge variant="emerald" mono>
                              #{idx + 1} • {pt.id}
                            </Badge>
                            <button
                              type="button"
                              onClick={() => {
                                const next = estimatorConfig.projectTypes.filter((_, i) => i !== idx);
                                updateEstimator({ projectTypes: next });
                              }}
                              aria-label={`Remove platform ${pt.title || idx + 1}`}
                              className="p-1.5 rounded-lg text-red-700 hover:bg-red-50 dark:text-[#EF6E6E] dark:hover:bg-[#EF6E6E]/10 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                            <div className="sm:col-span-2">
                              <Input
                                label="Title"
                                value={pt.title || ''}
                                onChange={(e) => {
                                  const next = [...estimatorConfig.projectTypes];
                                  next[idx] = { ...next[idx], title: e.target.value };
                                  updateEstimator({ projectTypes: next });
                                }}
                              />
                            </div>
                            <Input
                              label={`Base Price (${estimatorConfig.currencySymbol || '₹'})`}
                              type="number"
                              min="0"
                              value={pt.basePrice ?? 0}
                              onChange={(e) => {
                                const next = [...estimatorConfig.projectTypes];
                                next[idx] = { ...next[idx], basePrice: Number(e.target.value) || 0 };
                                updateEstimator({ projectTypes: next });
                              }}
                            />
                            <Input
                              label="Base Weeks"
                              type="number"
                              min="1"
                              value={pt.baseWeeks ?? 2}
                              onChange={(e) => {
                                const next = [...estimatorConfig.projectTypes];
                                next[idx] = {
                                  ...next[idx],
                                  baseWeeks: Math.max(1, parseInt(e.target.value, 10) || 1),
                                };
                                updateEstimator({ projectTypes: next });
                              }}
                            />
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div className="sm:col-span-2">
                              <Input
                                label="Description"
                                value={pt.description || ''}
                                onChange={(e) => {
                                  const next = [...estimatorConfig.projectTypes];
                                  next[idx] = { ...next[idx], description: e.target.value };
                                  updateEstimator({ projectTypes: next });
                                }}
                              />
                            </div>
                            <Input
                              label="Recommended Stack"
                              value={(pt.recommendedStack || []).join(', ')}
                              onChange={(e) => {
                                const next = [...estimatorConfig.projectTypes];
                                next[idx] = {
                                  ...next[idx],
                                  recommendedStack: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                                };
                                updateEstimator({ projectTypes: next });
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Modular Add-Ons */}
                  <div className="space-y-3 pt-4 border-t border-border">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h5 className="font-display font-semibold text-ink text-sm">
                          Modular Add-Ons
                        </h5>
                        <p className="text-xs text-ink-muted">Optional feature modules in Step 2</p>
                      </div>
                      <Button
                        variant="soft"
                        size="xs"
                        leftIcon={<Plus className="w-3.5 h-3.5" />}
                        onClick={() => {
                          const newAddon = {
                            id: `addon_${Date.now().toString().slice(-5)}`,
                            label: 'New Feature Module',
                            price: 2500,
                            days: 3,
                          };
                          updateEstimator({ featureAddons: [...estimatorConfig.featureAddons, newAddon] });
                        }}
                      >
                        Add Module
                      </Button>
                    </div>

                    <div className="space-y-2.5">
                      {estimatorConfig.featureAddons.map((fa, idx) => (
                        <div key={fa.id || idx} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end p-3.5 rounded-xl border border-border bg-canvas-subtle">
                          <div className="sm:col-span-6">
                            <Input
                              label="Add-on Label"
                              value={fa.label || ''}
                              onChange={(e) => {
                                const next = [...estimatorConfig.featureAddons];
                                next[idx] = { ...next[idx], label: e.target.value };
                                updateEstimator({ featureAddons: next });
                              }}
                            />
                          </div>
                          <div className="sm:col-span-3">
                            <Input
                              label={`Price (+${estimatorConfig.currencySymbol || '₹'})`}
                              type="number"
                              min="0"
                              value={fa.price ?? 0}
                              onChange={(e) => {
                                const next = [...estimatorConfig.featureAddons];
                                next[idx] = { ...next[idx], price: Number(e.target.value) || 0 };
                                updateEstimator({ featureAddons: next });
                              }}
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <Input
                              label="+ Days"
                              type="number"
                              min="0"
                              value={fa.days ?? 0}
                              onChange={(e) => {
                                const next = [...estimatorConfig.featureAddons];
                                next[idx] = {
                                  ...next[idx],
                                  days: Math.max(0, parseInt(e.target.value, 10) || 0),
                                };
                                updateEstimator({ featureAddons: next });
                              }}
                            />
                          </div>
                          <div className="sm:col-span-1 flex justify-end">
                            <button
                              type="button"
                              onClick={() => {
                                const next = estimatorConfig.featureAddons.filter((_, i) => i !== idx);
                                updateEstimator({ featureAddons: next });
                              }}
                              aria-label={`Delete add-on ${fa.label || idx + 1}`}
                              className="p-2 rounded-lg text-red-700 hover:bg-red-50 dark:text-[#EF6E6E] dark:hover:bg-[#EF6E6E]/10 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Sprint Velocity Multipliers */}
                  <div className="space-y-3 pt-4 border-t border-border">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h5 className="font-display font-semibold text-ink text-sm">
                          Sprint Velocity &amp; Price Multipliers
                        </h5>
                        <p className="text-xs text-ink-muted">
                          Applied to (Base + Add-ons) — e.g. 1.0 = Standard, 1.25 = +25%
                        </p>
                      </div>
                      <Button
                        variant="soft"
                        size="xs"
                        leftIcon={<Plus className="w-3.5 h-3.5" />}
                        onClick={() => {
                          const newSpeed = {
                            id: `speed_${Date.now().toString().slice(-5)}`,
                            label: 'Custom Sprint',
                            multiplier: 1.15,
                            badge: '15% Faster',
                            description: 'Custom delivery speed.',
                          };
                          updateEstimator({ timelineSpeeds: [...estimatorConfig.timelineSpeeds, newSpeed] });
                        }}
                      >
                        Add Speed Tier
                      </Button>
                    </div>

                    <div className="space-y-3">
                      {estimatorConfig.timelineSpeeds.map((sp, idx) => (
                        <div key={sp.id || idx} className="p-4 rounded-xl border border-border bg-canvas-subtle space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                            <div className="sm:col-span-4">
                              <Input
                                label="Speed Label"
                                value={sp.label || ''}
                                onChange={(e) => {
                                  const next = [...estimatorConfig.timelineSpeeds];
                                  next[idx] = { ...next[idx], label: e.target.value };
                                  updateEstimator({ timelineSpeeds: next });
                                }}
                              />
                            </div>
                            <div className="sm:col-span-3">
                              <Input
                                label="Multiplier"
                                type="number"
                                step="0.05"
                                min="0.5"
                                max="5"
                                value={sp.multiplier ?? 1}
                                onChange={(e) => {
                                  const next = [...estimatorConfig.timelineSpeeds];
                                  next[idx] = { ...next[idx], multiplier: Number(e.target.value) || 1 };
                                  updateEstimator({ timelineSpeeds: next });
                                }}
                              />
                            </div>
                            <div className="sm:col-span-4">
                              <Input
                                label="Badge Text"
                                value={sp.badge || ''}
                                onChange={(e) => {
                                  const next = [...estimatorConfig.timelineSpeeds];
                                  next[idx] = { ...next[idx], badge: e.target.value };
                                  updateEstimator({ timelineSpeeds: next });
                                }}
                              />
                            </div>
                            <div className="sm:col-span-1 flex justify-end">
                              <button
                                type="button"
                                onClick={() => {
                                  const next = estimatorConfig.timelineSpeeds.filter((_, i) => i !== idx);
                                  updateEstimator({ timelineSpeeds: next });
                                }}
                                aria-label={`Delete speed tier ${sp.label || idx + 1}`}
                                className="p-2 rounded-lg text-red-700 hover:bg-red-50 dark:text-[#EF6E6E] dark:hover:bg-[#EF6E6E]/10 transition-colors"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                          <Input
                            aria-label={`Description for ${sp.label || idx + 1}`}
                            placeholder="Short description..."
                            value={sp.description || ''}
                            onChange={(e) => {
                              const next = [...estimatorConfig.timelineSpeeds];
                              next[idx] = { ...next[idx], description: e.target.value };
                              updateEstimator({ timelineSpeeds: next });
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 1C. PAYMENT & BILLING */}
              {activeSubTab === 'payment' && (
                <div className="space-y-6">
                  <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1">
                    <div className="flex items-center gap-2 text-emerald-900 font-semibold text-sm">
                      <CreditCard className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                      Studio Payment Details, Milestones &amp; Billing Configuration
                    </div>
                    <p className="text-xs text-ink-muted">
                      Configure UPI, QR Code, Bank Account, Payment Gateway Link, GST tax settings, milestones, and Contact budget ranges.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 p-4 rounded-xl border border-border bg-canvas-subtle">
                    <div className="space-y-3">
                      <Switch
                        checked={paymentDetails.enabled !== false}
                        onCheckedChange={(checked) => updatePayment({ enabled: checked })}
                        label="Show Payment Section Publicly"
                      />
                      <Switch
                        checked={paymentDetails.showUpiDetails !== false}
                        onCheckedChange={(checked) => updatePayment({ showUpiDetails: checked })}
                        label="Show UPI & QR Code"
                      />
                      <Switch
                        checked={paymentDetails.showBankDetails !== false}
                        onCheckedChange={(checked) => updatePayment({ showBankDetails: checked })}
                        label="Show Bank Transfer Details"
                      />
                      <Switch
                        checked={paymentDetails.showPaymentLink !== false}
                        onCheckedChange={(checked) => updatePayment({ showPaymentLink: checked })}
                        label="Show Direct Payment Link"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3 content-start">
                      <Input
                        label="Currency Code"
                        value={paymentDetails.currencyCode || 'INR'}
                        onChange={(e) => updatePayment({ currencyCode: e.target.value.toUpperCase() })}
                        placeholder="INR"
                      />
                      <Input
                        label="Symbol"
                        value={paymentDetails.currencySymbol || '₹'}
                        onChange={(e) => updatePayment({ currencySymbol: e.target.value })}
                        placeholder="₹"
                      />
                      <div className="col-span-2">
                        <Input
                          label="Billing / Invoice Email"
                          type="email"
                          value={paymentDetails.billingEmail || ''}
                          onChange={(e) => updatePayment({ billingEmail: e.target.value })}
                          placeholder="billing@syntaxstudio.dev"
                        />
                      </div>
                    </div>
                  </div>

                  {/* UPI & QR */}
                  <div className="p-4 rounded-xl border border-border bg-canvas-subtle space-y-4">
                    <h4 className="font-display font-semibold text-sm text-ink">
                      UPI &amp; QR Code Payment
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Input
                        label="UPI ID (VPA)"
                        value={paymentDetails.upiId || ''}
                        onChange={(e) => updatePayment({ upiId: e.target.value })}
                        placeholder="e.g. syntaxstudio@okicici"
                      />
                      <Input
                        label="UPI Merchant / Payee Name"
                        value={paymentDetails.upiMerchantName || ''}
                        onChange={(e) => updatePayment({ upiMerchantName: e.target.value })}
                        placeholder="Syntax Studio"
                      />
                    </div>
                    <div className="p-3.5 rounded-xl border border-border bg-surface space-y-3">
                      <ImageUploader
                        label="Payment QR Code Image (ImageKit Upload)"
                        currentImageUrl={paymentDetails.qrCodeImage}
                        folder="/syntax-studio/payments"
                        token={token}
                        onUploadComplete={(url) => {
                          updatePayment({ qrCodeImage: url });
                          if (url) notify('Payment QR code uploaded!', 'success');
                        }}
                      />
                      <Input
                        label="Or Paste QR Code Image URL"
                        value={paymentDetails.qrCodeImage || ''}
                        onChange={(e) => updatePayment({ qrCodeImage: e.target.value })}
                        placeholder="https://..."
                      />
                    </div>
                  </div>

                  {/* Bank Details */}
                  <div className="p-4 rounded-xl border border-border bg-canvas-subtle space-y-4">
                    <h4 className="font-display font-semibold text-sm text-ink">
                      Bank Transfer &amp; Gateway Link
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Input
                        label="Account Holder Name"
                        value={paymentDetails.accountHolderName || ''}
                        onChange={(e) => updatePayment({ accountHolderName: e.target.value })}
                      />
                      <Input
                        label="Bank Name"
                        value={paymentDetails.bankName || ''}
                        onChange={(e) => updatePayment({ bankName: e.target.value })}
                      />
                      <Input
                        label="Account Number"
                        value={paymentDetails.accountNumber || ''}
                        onChange={(e) => updatePayment({ accountNumber: e.target.value })}
                      />
                      <Input
                        label="IFSC Code"
                        value={paymentDetails.ifscCode || ''}
                        onChange={(e) => updatePayment({ ifscCode: e.target.value.toUpperCase() })}
                      />
                      <Input
                        label="Branch Name"
                        value={paymentDetails.branchName || ''}
                        onChange={(e) => updatePayment({ branchName: e.target.value })}
                      />
                      <Input
                        label="SWIFT / BIC Code"
                        value={paymentDetails.swiftCode || ''}
                        onChange={(e) => updatePayment({ swiftCode: e.target.value.toUpperCase() })}
                      />
                    </div>
                    <Input
                      label="Razorpay / Stripe / Direct Payment Link"
                      value={paymentDetails.paymentLink || ''}
                      onChange={(e) => updatePayment({ paymentLink: e.target.value })}
                      placeholder="https://rzp.io/l/syntax-studio"
                    />
                  </div>

                  {/* GST & Advance */}
                  <div className="p-4 rounded-xl border border-border bg-canvas-subtle space-y-4">
                    <h4 className="font-display font-semibold text-sm text-ink">
                      Tax (GST) &amp; Kickoff Advance
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                      <Switch
                        checked={Boolean(paymentDetails.gstEnabled)}
                        onCheckedChange={(checked) => updatePayment({ gstEnabled: checked })}
                        label="Apply GST in Estimator"
                      />
                      <Input
                        label="GST Percentage (%)"
                        type="number"
                        min="0"
                        max="100"
                        value={paymentDetails.gstPercentage ?? 18}
                        onChange={(e) => updatePayment({ gstPercentage: Number(e.target.value) || 0 })}
                      />
                      <Input
                        label="GSTIN / Tax ID"
                        value={paymentDetails.gstNumber || ''}
                        onChange={(e) => updatePayment({ gstNumber: e.target.value.toUpperCase() })}
                        placeholder="Optional GSTIN"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Input
                        label="Kickoff Advance Deposit (%)"
                        type="number"
                        min="0"
                        max="100"
                        value={paymentDetails.advancePercentage ?? 40}
                        onChange={(e) => updatePayment({ advancePercentage: Number(e.target.value) || 0 })}
                      />
                      <Input
                        label="Accepted Methods (comma-separated)"
                        value={(paymentDetails.acceptedMethods || []).join(', ')}
                        onChange={(e) =>
                          updatePayment({
                            acceptedMethods: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                          })
                        }
                      />
                    </div>
                  </div>

                  {/* Milestone Breakdown */}
                  <div className="p-4 rounded-xl border border-border bg-canvas-subtle space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="font-display font-semibold text-sm text-ink">
                          Milestone Payment Schedule
                        </h4>
                        <p className="text-xs text-ink-muted">
                          Total:{' '}
                          <span
                            className={`font-mono font-bold ${
                              milestoneTotal === 100 ? 'text-emerald-700' : 'text-red-700'
                            }`}
                          >
                            {milestoneTotal}%
                          </span>{' '}
                          (should equal 100%)
                        </p>
                      </div>
                      <Button
                        variant="soft"
                        size="xs"
                        leftIcon={<Plus className="w-3.5 h-3.5" />}
                        onClick={() =>
                          updatePayment({
                            milestoneBreakdown: [
                              ...paymentDetails.milestoneBreakdown,
                              { label: 'New Milestone', percentage: 0, note: 'Milestone deliverable' },
                            ],
                          })
                        }
                      >
                        Add Milestone
                      </Button>
                    </div>

                    <div className="space-y-2.5">
                      {paymentDetails.milestoneBreakdown.map((ms, idx) => (
                        <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center p-3 rounded-xl bg-surface border border-border">
                          <div className="sm:col-span-4">
                            <Input
                              aria-label={`Milestone ${idx + 1} label`}
                              value={ms.label || ''}
                              placeholder="Milestone name"
                              onChange={(e) => {
                                const next = [...paymentDetails.milestoneBreakdown];
                                next[idx] = { ...next[idx], label: e.target.value };
                                updatePayment({ milestoneBreakdown: next });
                              }}
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <Input
                              aria-label={`Milestone ${idx + 1} percentage`}
                              type="number"
                              min="0"
                              max="100"
                              value={ms.percentage ?? 0}
                              onChange={(e) => {
                                const next = [...paymentDetails.milestoneBreakdown];
                                next[idx] = { ...next[idx], percentage: Number(e.target.value) || 0 };
                                updatePayment({ milestoneBreakdown: next });
                              }}
                            />
                          </div>
                          <div className="sm:col-span-5">
                            <Input
                              aria-label={`Milestone ${idx + 1} trigger note`}
                              value={ms.note || ''}
                              placeholder="Payment trigger note"
                              onChange={(e) => {
                                const next = [...paymentDetails.milestoneBreakdown];
                                next[idx] = { ...next[idx], note: e.target.value };
                                updatePayment({ milestoneBreakdown: next });
                              }}
                            />
                          </div>
                          <div className="sm:col-span-1 flex justify-end">
                            <button
                              type="button"
                              onClick={() => {
                                const next = paymentDetails.milestoneBreakdown.filter((_, i) => i !== idx);
                                updatePayment({ milestoneBreakdown: next });
                              }}
                              aria-label={`Delete milestone ${ms.label || idx + 1}`}
                              className="p-2 text-red-700 hover:bg-red-50 dark:text-[#EF6E6E] dark:hover:bg-[#EF6E6E]/10 rounded-lg"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <Textarea
                      label="Payment Notes / Invoice Policy"
                      rows={2}
                      value={paymentDetails.paymentNotes || ''}
                      onChange={(e) => updatePayment({ paymentNotes: e.target.value })}
                    />
                  </div>

                  {/* Contact Budget & Timeline Ranges */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl border border-border bg-canvas-subtle">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-ink">Contact Budget Ranges</span>
                        <Button
                          variant="ghost"
                          size="xs"
                          leftIcon={<Plus className="w-3 h-3" />}
                          onClick={() =>
                            updateSetting('budgetRanges', [
                              ...(settings.budgetRanges || []),
                              '₹20,000 – ₹40,000',
                            ])
                          }
                        >
                          Add
                        </Button>
                      </div>
                      <div className="space-y-2">
                        {(settings.budgetRanges || []).map((br, idx) => (
                          <div key={idx} className="flex items-center gap-2">
                            <Input
                              aria-label={`Budget range ${idx + 1}`}
                              value={br}
                              onChange={(e) => {
                                const next = [...(settings.budgetRanges || [])];
                                next[idx] = e.target.value;
                                updateSetting('budgetRanges', next);
                              }}
                              containerClassName="flex-1"
                            />
                            <button
                              type="button"
                              aria-label={`Remove budget range ${br}`}
                              onClick={() =>
                                updateSetting(
                                  'budgetRanges',
                                  (settings.budgetRanges || []).filter((_, i) => i !== idx)
                                )
                              }
                              className="p-2 text-red-700 hover:bg-red-50 dark:text-[#EF6E6E] dark:hover:bg-[#EF6E6E]/10 rounded-lg"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-ink">Contact Timeline Ranges</span>
                        <Button
                          variant="ghost"
                          size="xs"
                          leftIcon={<Plus className="w-3 h-3" />}
                          onClick={() =>
                            updateSetting('timelineRanges', [
                              ...(settings.timelineRanges || []),
                              '2 – 4 Weeks',
                            ])
                          }
                        >
                          Add
                        </Button>
                      </div>
                      <div className="space-y-2">
                        {(settings.timelineRanges || []).map((tr, idx) => (
                          <div key={idx} className="flex items-center gap-2">
                            <Input
                              aria-label={`Timeline range ${idx + 1}`}
                              value={tr}
                              onChange={(e) => {
                                const next = [...(settings.timelineRanges || [])];
                                next[idx] = e.target.value;
                                updateSetting('timelineRanges', next);
                              }}
                              containerClassName="flex-1"
                            />
                            <button
                              type="button"
                              aria-label={`Remove timeline range ${tr}`}
                              onClick={() =>
                                updateSetting(
                                  'timelineRanges',
                                  (settings.timelineRanges || []).filter((_, i) => i !== idx)
                                )
                              }
                              className="p-2 text-red-700 hover:bg-red-50 dark:text-[#EF6E6E] dark:hover:bg-[#EF6E6E]/10 rounded-lg"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 2. CAPABILITIES */}
              {activeSubTab === 'capabilities' && (
                <div className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h4 className="font-display font-semibold text-ink text-sm">
                        Capabilities Section Headers &amp; Order
                      </h4>
                      <p className="text-xs text-ink-muted">
                        Configure section headers and manage capability cards.
                      </p>
                    </div>
                    <Button
                      variant="soft"
                      size="xs"
                      leftIcon={<Plus className="w-3.5 h-3.5" />}
                      onClick={() => {
                        const newCap = {
                          id: `cap_${Date.now()}`,
                          title: 'New Engineering Capability',
                          desc: 'Description of technical capability...',
                          priority: (settings.capabilities?.length || 0) + 1,
                        };
                        updateSetting('capabilities', [...(settings.capabilities || []), newCap]);
                      }}
                    >
                      Add Capability
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      label="Section Badge"
                      value={settings.capabilitiesBadge || '// Capabilities'}
                      onChange={(e) => updateSetting('capabilitiesBadge', e.target.value)}
                    />
                    <Input
                      label="Section Title"
                      value={settings.capabilitiesTitle || ''}
                      onChange={(e) => updateSetting('capabilitiesTitle', e.target.value)}
                    />
                  </div>

                  <Textarea
                    label="Section Subtitle"
                    rows={2}
                    value={settings.capabilitiesSubtitle || ''}
                    onChange={(e) => updateSetting('capabilitiesSubtitle', e.target.value)}
                  />

                  <div className="space-y-3 pt-2">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-semibold text-ink">
                        Capability Cards ({settings.capabilities?.length || 0})
                      </span>
                      <span className="text-ink-muted">Lower priority number = appears earlier</span>
                    </div>

                    {(settings.capabilities || []).map((cap, idx) => (
                      <div key={cap.id || idx} className="p-4 rounded-xl border border-border bg-canvas-subtle space-y-3">
                        <div className="flex flex-wrap sm:flex-nowrap items-end gap-3">
                          <Input
                            label="Priority"
                            type="number"
                            min="1"
                            max="99"
                            value={cap.priority ?? idx + 1}
                            onChange={(e) => {
                              const newCaps = [...(settings.capabilities || [])];
                              newCaps[idx] = { ...newCaps[idx], priority: parseInt(e.target.value, 10) || 1 };
                              updateSetting('capabilities', newCaps);
                            }}
                            containerClassName="w-24"
                          />
                          <Input
                            label="Capability Title"
                            value={cap.title || ''}
                            onChange={(e) => {
                              const newCaps = [...(settings.capabilities || [])];
                              newCaps[idx] = { ...newCaps[idx], title: e.target.value };
                              updateSetting('capabilities', newCaps);
                            }}
                            containerClassName="flex-1 min-w-[180px]"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const newCaps = (settings.capabilities || []).filter((_, i) => i !== idx);
                              updateSetting('capabilities', newCaps);
                            }}
                            aria-label={`Delete capability ${cap.title || idx + 1}`}
                            className="p-2 rounded-lg text-red-700 hover:bg-red-50 dark:text-[#EF6E6E] dark:hover:bg-[#EF6E6E]/10 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>

                        <Textarea
                          aria-label={`Description for ${cap.title || idx + 1}`}
                          rows={2}
                          value={cap.desc || ''}
                          onChange={(e) => {
                            const newCaps = [...(settings.capabilities || [])];
                            newCaps[idx] = { ...newCaps[idx], desc: e.target.value };
                            updateSetting('capabilities', newCaps);
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 3. BRANDING & ACADEMIC */}
              {activeSubTab === 'branding' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Primary Stack (About Box)"
                    value={settings.primaryStack || ''}
                    onChange={(e) => updateSetting('primaryStack', e.target.value)}
                  />
                  <Input
                    label="Academic Centers (About Box)"
                    value={settings.academicCenters || ''}
                    onChange={(e) => updateSetting('academicCenters', e.target.value)}
                  />
                  <div className="sm:col-span-2">
                    <Input
                      label="Footer Tech Stack Tagline"
                      value={settings.footerTechStack || ''}
                      onChange={(e) => updateSetting('footerTechStack', e.target.value)}
                    />
                  </div>
                </div>
              )}

              {/* 4. HOMEPAGE SECTIONS */}
              {activeSubTab === 'homepage' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl border border-border bg-canvas-subtle space-y-3">
                    <h4 className="font-display font-semibold text-sm text-ink">Featured Projects Section</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input
                        label="Section Badge"
                        value={settings.featuredProjectsBadge || ''}
                        onChange={(e) => updateSetting('featuredProjectsBadge', e.target.value)}
                      />
                      <Input
                        label="Section Title"
                        value={settings.featuredProjectsTitle || ''}
                        onChange={(e) => updateSetting('featuredProjectsTitle', e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="p-4 rounded-xl border border-border bg-canvas-subtle space-y-3">
                    <h4 className="font-display font-semibold text-sm text-ink">Services Preview Section</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input
                        label="Section Badge"
                        value={settings.servicesSectionBadge || ''}
                        onChange={(e) => updateSetting('servicesSectionBadge', e.target.value)}
                      />
                      <Input
                        label="Section Title"
                        value={settings.servicesSectionTitle || ''}
                        onChange={(e) => updateSetting('servicesSectionTitle', e.target.value)}
                      />
                    </div>
                    <Textarea
                      label="Section Subtitle"
                      rows={2}
                      value={settings.servicesSectionSubtitle || ''}
                      onChange={(e) => updateSetting('servicesSectionSubtitle', e.target.value)}
                    />
                  </div>

                  <div className="p-4 rounded-xl border border-border bg-canvas-subtle space-y-3">
                    <h4 className="font-display font-semibold text-sm text-ink">Team Preview Section</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input
                        label="Section Badge"
                        value={settings.teamSectionBadge || ''}
                        onChange={(e) => updateSetting('teamSectionBadge', e.target.value)}
                      />
                      <Input
                        label="Section Title"
                        value={settings.teamSectionTitle || ''}
                        onChange={(e) => updateSetting('teamSectionTitle', e.target.value)}
                      />
                    </div>
                    <Textarea
                      label="Section Subtitle"
                      rows={2}
                      value={settings.teamSectionSubtitle || ''}
                      onChange={(e) => updateSetting('teamSectionSubtitle', e.target.value)}
                    />
                  </div>

                  <div className="p-4 rounded-xl border border-border bg-canvas-subtle space-y-3">
                    <h4 className="font-display font-semibold text-sm text-ink">Technology Arsenal Section</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input
                        label="Section Badge"
                        value={settings.techSectionBadge || ''}
                        onChange={(e) => updateSetting('techSectionBadge', e.target.value)}
                      />
                      <Input
                        label="Section Title"
                        value={settings.techSectionTitle || ''}
                        onChange={(e) => updateSetting('techSectionTitle', e.target.value)}
                      />
                    </div>
                    <Textarea
                      label="Section Subtitle"
                      rows={2}
                      value={settings.techSectionSubtitle || ''}
                      onChange={(e) => updateSetting('techSectionSubtitle', e.target.value)}
                    />
                  </div>

                  <div className="p-4 rounded-xl border border-border bg-canvas-subtle space-y-3">
                    <h4 className="font-display font-semibold text-sm text-ink">Testimonials Section</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input
                        label="Section Badge"
                        value={settings.testimonialsSectionBadge || ''}
                        onChange={(e) => updateSetting('testimonialsSectionBadge', e.target.value)}
                      />
                      <Input
                        label="Section Title"
                        value={settings.testimonialsSectionTitle || ''}
                        onChange={(e) => updateSetting('testimonialsSectionTitle', e.target.value)}
                      />
                    </div>
                    <Textarea
                      label="Section Subtitle"
                      rows={2}
                      value={settings.testimonialsSectionSubtitle || ''}
                      onChange={(e) => updateSetting('testimonialsSectionSubtitle', e.target.value)}
                    />
                  </div>
                </div>
              )}

              {/* 5. SUBPAGES HEADERS */}
              {activeSubTab === 'subpages' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl border border-border bg-canvas-subtle space-y-3">
                    <h4 className="font-display font-semibold text-sm text-ink">About Page Customization</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input
                        label="Page Badge"
                        value={settings.aboutBadge || ''}
                        onChange={(e) => updateSetting('aboutBadge', e.target.value)}
                      />
                      <Input
                        label="Story Title"
                        value={settings.aboutStoryTitle || ''}
                        onChange={(e) => updateSetting('aboutStoryTitle', e.target.value)}
                      />
                      <Input
                        label="Principles Badge"
                        value={settings.principlesBadge || ''}
                        onChange={(e) => updateSetting('principlesBadge', e.target.value)}
                      />
                      <Input
                        label="Principles Title"
                        value={settings.principlesTitle || ''}
                        onChange={(e) => updateSetting('principlesTitle', e.target.value)}
                      />
                      <Input
                        label="Meet Founders Title"
                        value={settings.meetFoundersTitle || ''}
                        onChange={(e) => updateSetting('meetFoundersTitle', e.target.value)}
                      />
                      <Input
                        label="Meet Founders Subtitle"
                        value={settings.meetFoundersSubtitle || ''}
                        onChange={(e) => updateSetting('meetFoundersSubtitle', e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="p-4 rounded-xl border border-border bg-canvas-subtle space-y-3">
                    <h4 className="font-display font-semibold text-sm text-ink">Services Page Customization</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input
                        label="Page Badge"
                        value={settings.servicesPageBadge || ''}
                        onChange={(e) => updateSetting('servicesPageBadge', e.target.value)}
                      />
                      <Input
                        label="Page Title"
                        value={settings.servicesPageTitle || ''}
                        onChange={(e) => updateSetting('servicesPageTitle', e.target.value)}
                      />
                    </div>
                    <Textarea
                      label="Page Subtitle"
                      rows={2}
                      value={settings.servicesPageSubtitle || ''}
                      onChange={(e) => updateSetting('servicesPageSubtitle', e.target.value)}
                    />
                  </div>

                  <div className="p-4 rounded-xl border border-border bg-canvas-subtle space-y-3">
                    <h4 className="font-display font-semibold text-sm text-ink">Team Page Customization</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input
                        label="Page Badge"
                        value={settings.teamPageBadge || ''}
                        onChange={(e) => updateSetting('teamPageBadge', e.target.value)}
                      />
                      <Input
                        label="Page Title"
                        value={settings.teamPageTitle || ''}
                        onChange={(e) => updateSetting('teamPageTitle', e.target.value)}
                      />
                      <Input
                        label="Advantage Section Badge"
                        value={settings.advantageBadge || ''}
                        onChange={(e) => updateSetting('advantageBadge', e.target.value)}
                      />
                      <Input
                        label="Advantage Section Title"
                        value={settings.advantageTitle || ''}
                        onChange={(e) => updateSetting('advantageTitle', e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="p-4 rounded-xl border border-border bg-canvas-subtle space-y-3">
                    <h4 className="font-display font-semibold text-sm text-ink">Contact Page Customization</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input
                        label="Page Badge"
                        value={settings.contactBadge || ''}
                        onChange={(e) => updateSetting('contactBadge', e.target.value)}
                      />
                      <Input
                        label="Page Title"
                        value={settings.contactTitle || ''}
                        onChange={(e) => updateSetting('contactTitle', e.target.value)}
                      />
                      <Input
                        label="Form Title"
                        value={settings.contactFormTitle || ''}
                        onChange={(e) => updateSetting('contactFormTitle', e.target.value)}
                      />
                      <Input
                        label="Commitments Box Badge"
                        value={settings.commitmentsBadge || ''}
                        onChange={(e) => updateSetting('commitmentsBadge', e.target.value)}
                      />
                    </div>
                    <Textarea
                      label="Page Subtitle"
                      rows={2}
                      value={settings.contactSubtitle || ''}
                      onChange={(e) => updateSetting('contactSubtitle', e.target.value)}
                    />
                  </div>
                </div>
              )}

              {/* 6. COMMITMENTS */}
              {activeSubTab === 'commitments' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h4 className="font-display font-semibold text-ink text-sm">
                        Studio Commitments (Contact Page Sidebar)
                      </h4>
                      <p className="text-xs text-ink-muted">Guarantees displayed in the inquiry panel.</p>
                    </div>
                    <Button
                      variant="soft"
                      size="xs"
                      leftIcon={<Plus className="w-3.5 h-3.5" />}
                      onClick={() =>
                        updateSetting('commitments', [
                          ...(settings.commitments || []),
                          'New client service guarantee',
                        ])
                      }
                    >
                      Add Commitment
                    </Button>
                  </div>

                  <div className="space-y-2.5">
                    {(settings.commitments || []).map((comm, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <Input
                          aria-label={`Commitment ${idx + 1}`}
                          value={typeof comm === 'string' ? comm : comm.text || ''}
                          onChange={(e) => {
                            const newComm = [...(settings.commitments || [])];
                            newComm[idx] = e.target.value;
                            updateSetting('commitments', newComm);
                          }}
                          containerClassName="flex-1"
                        />
                        <button
                          type="button"
                          aria-label={`Delete commitment ${idx + 1}`}
                          onClick={() => {
                            const newComm = (settings.commitments || []).filter((_, i) => i !== idx);
                            updateSetting('commitments', newComm);
                          }}
                          className="p-2 rounded-lg text-red-700 hover:bg-red-50 dark:text-[#EF6E6E] dark:hover:bg-[#EF6E6E]/10 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 7. CORE PRINCIPLES */}
              {activeSubTab === 'principles' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h4 className="font-display font-semibold text-ink text-sm">
                        Core Studio Values / Principles (About Page)
                      </h4>
                      <p className="text-xs text-ink-muted">
                        Four pillars of engineering discipline displayed on /about.
                      </p>
                    </div>
                    <Button
                      variant="soft"
                      size="xs"
                      leftIcon={<Plus className="w-3.5 h-3.5" />}
                      onClick={() =>
                        updateSetting('values', [
                          ...(settings.values || []),
                          { title: 'New Core Principle', desc: 'Description of studio standard...' },
                        ])
                      }
                    >
                      Add Principle
                    </Button>
                  </div>

                  <div className="space-y-3">
                    {(settings.values || []).map((val, idx) => (
                      <div key={idx} className="p-4 rounded-xl border border-border bg-canvas-subtle space-y-2.5">
                        <div className="flex items-center gap-2">
                          <Input
                            aria-label={`Principle ${idx + 1} title`}
                            value={val.title || ''}
                            onChange={(e) => {
                              const newVals = [...(settings.values || [])];
                              newVals[idx] = { ...newVals[idx], title: e.target.value };
                              updateSetting('values', newVals);
                            }}
                            containerClassName="flex-1"
                          />
                          <button
                            type="button"
                            aria-label={`Delete principle ${val.title || idx + 1}`}
                            onClick={() => {
                              const newVals = (settings.values || []).filter((_, i) => i !== idx);
                              updateSetting('values', newVals);
                            }}
                            className="p-2 rounded-lg text-red-700 hover:bg-red-50 dark:text-[#EF6E6E] dark:hover:bg-[#EF6E6E]/10 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                        <Textarea
                          aria-label={`Principle ${idx + 1} description`}
                          rows={2}
                          value={val.desc || ''}
                          onChange={(e) => {
                            const newVals = [...(settings.values || [])];
                            newVals[idx] = { ...newVals[idx], desc: e.target.value };
                            updateSetting('values', newVals);
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 8. FOUNDER ADVANTAGES */}
              {activeSubTab === 'advantages' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h4 className="font-display font-semibold text-ink text-sm">
                        Founder Advantages (Team Page)
                      </h4>
                      <p className="text-xs text-ink-muted">
                        "Why Working Directly With Founders Wins" cards on /team.
                      </p>
                    </div>
                    <Button
                      variant="soft"
                      size="xs"
                      leftIcon={<Plus className="w-3.5 h-3.5" />}
                      onClick={() =>
                        updateSetting('advantages', [
                          ...(settings.advantages || []),
                          { title: 'New Studio Advantage', desc: 'Why working with us is superior...' },
                        ])
                      }
                    >
                      Add Advantage
                    </Button>
                  </div>

                  <div className="space-y-3">
                    {(settings.advantages || []).map((adv, idx) => (
                      <div key={idx} className="p-4 rounded-xl border border-border bg-canvas-subtle space-y-2.5">
                        <div className="flex items-center gap-2">
                          <Input
                            aria-label={`Advantage ${idx + 1} title`}
                            value={adv.title || ''}
                            onChange={(e) => {
                              const newAdvs = [...(settings.advantages || [])];
                              newAdvs[idx] = { ...newAdvs[idx], title: e.target.value };
                              updateSetting('advantages', newAdvs);
                            }}
                            containerClassName="flex-1"
                          />
                          <button
                            type="button"
                            aria-label={`Delete advantage ${adv.title || idx + 1}`}
                            onClick={() => {
                              const newAdvs = (settings.advantages || []).filter((_, i) => i !== idx);
                              updateSetting('advantages', newAdvs);
                            }}
                            className="p-2 rounded-lg text-red-700 hover:bg-red-50 dark:text-[#EF6E6E] dark:hover:bg-[#EF6E6E]/10 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                        <Textarea
                          aria-label={`Advantage ${idx + 1} description`}
                          rows={2}
                          value={adv.desc || ''}
                          onChange={(e) => {
                            const newAdvs = [...(settings.advantages || [])];
                            newAdvs[idx] = { ...newAdvs[idx], desc: e.target.value };
                            updateSetting('advantages', newAdvs);
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 9. FAQS */}
              {activeSubTab === 'faqs' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h4 className="font-display font-semibold text-ink text-sm">
                        Frequently Asked Questions (Services Page)
                      </h4>
                      <p className="text-xs text-ink-muted">Client Q&amp;A displayed on /services.</p>
                    </div>
                    <Button
                      variant="soft"
                      size="xs"
                      leftIcon={<Plus className="w-3.5 h-3.5" />}
                      onClick={() =>
                        updateSetting('faqs', [
                          ...(settings.faqs || []),
                          {
                            q: 'New Frequently Asked Question?',
                            a: 'Detailed answer from the engineering team.',
                          },
                        ])
                      }
                    >
                      Add FAQ
                    </Button>
                  </div>

                  <div className="space-y-3">
                    {(settings.faqs || []).map((faq, idx) => (
                      <div key={idx} className="p-4 rounded-xl border border-border bg-canvas-subtle space-y-2.5">
                        <div className="flex items-center gap-2">
                          <Input
                            aria-label={`FAQ ${idx + 1} question`}
                            value={faq.q || ''}
                            onChange={(e) => {
                              const newFaqs = [...(settings.faqs || [])];
                              newFaqs[idx] = { ...newFaqs[idx], q: e.target.value };
                              updateSetting('faqs', newFaqs);
                            }}
                            containerClassName="flex-1"
                          />
                          <button
                            type="button"
                            aria-label={`Delete FAQ ${idx + 1}`}
                            onClick={() => {
                              const newFaqs = (settings.faqs || []).filter((_, i) => i !== idx);
                              updateSetting('faqs', newFaqs);
                            }}
                            className="p-2 rounded-lg text-red-700 hover:bg-red-50 dark:text-[#EF6E6E] dark:hover:bg-[#EF6E6E]/10 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                        <Textarea
                          aria-label={`FAQ ${idx + 1} answer`}
                          rows={2}
                          value={faq.a || ''}
                          onChange={(e) => {
                            const newFaqs = [...(settings.faqs || [])];
                            newFaqs[idx] = { ...newFaqs[idx], a: e.target.value };
                            updateSetting('faqs', newFaqs);
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 10. PROMO CODES & DISCOUNTS */}
              {activeSubTab === 'discounts' && (
                <div className="space-y-5">
                  <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1">
                    <div className="flex items-center gap-2 text-emerald-900 font-semibold text-sm">
                      <Tag className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                      Project Inquiry Promo &amp; Discount Configuration
                    </div>
                    <p className="text-xs text-ink-muted">
                      Configure the promo code accepted on /contact to grant a courtesy percentage discount.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      label="Active Promo Code (Case-Insensitive)"
                      required
                      hint="Default code: syntaxStudio"
                      value={settings.promoCode ?? 'syntaxStudio'}
                      onChange={(e) => updateSetting('promoCode', e.target.value.trim())}
                    />
                    <Input
                      label="Discount Percentage (%)"
                      type="number"
                      min="1"
                      max="100"
                      required
                      hint="Default discount: 10%"
                      value={settings.discountPercentage ?? 10}
                      onChange={(e) =>
                        updateSetting('discountPercentage', parseInt(e.target.value, 10) || 0)
                      }
                    />
                  </div>

                  <Input
                    label="Offer Badge / Discount Label"
                    value={settings.discountLabel ?? '10% Special Studio Discount'}
                    onChange={(e) => updateSetting('discountLabel', e.target.value)}
                  />

                  <Textarea
                    label="Promotional Terms / Description"
                    rows={2}
                    value={
                      settings.promoDescription ??
                      'Enter code syntaxStudio to apply a 10% courtesy discount across our engineering & architecture quote.'
                    }
                    onChange={(e) => updateSetting('promoDescription', e.target.value)}
                  />

                  <div className="p-4 rounded-xl border border-border bg-canvas-subtle">
                    <Switch
                      checked={settings.promoActive !== false}
                      onCheckedChange={(checked) => updateSetting('promoActive', checked)}
                      label="Enable Promo Code on Inquiry Form"
                      description="Allow clients to enter this code on /contact to apply the discount."
                    />
                  </div>
                </div>
              )}

              {/* 10B. BLUEPRINT & METRICS */}
              {activeSubTab === 'cro' &&
                (() => {
                  const unlock = settings.unlockableCaseStudy || {
                    enabled: true,
                    badge: 'Premium Case Study',
                    headline: 'How we scaled a SaaS platform to 100k+ active users in 3 months.',
                    description: '',
                    highlights: [],
                    ctaText: 'Reveal Case Study',
                    unlockedTitle: 'Blueprint Unlocked',
                    unlockedDescription: '',
                    blueprintUrl: '',
                  };
                  const updateUnlock = (patch) =>
                    updateSetting('unlockableCaseStudy', { ...unlock, ...patch });

                  return (
                    <div className="space-y-6">
                      <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/70 space-y-1">
                        <div className="flex items-center gap-2 text-emerald-900 font-semibold text-sm">
                          <Sparkles className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                          Unlockable Blueprint &amp; Dynamic Page Metrics
                        </div>
                        <p className="text-xs text-ink-muted">
                          Configure the Unlockable Case Study lead magnet and dynamic trust metric strips.
                        </p>
                      </div>

                      <div className="p-4 rounded-xl border border-border bg-canvas-subtle space-y-4">
                        <Switch
                          checked={unlock.enabled !== false}
                          onCheckedChange={(checked) => updateUnlock({ enabled: checked })}
                          label="Unlockable Case Study Widget"
                          description="Show lead magnet on homepage"
                        />

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <Input
                            label="Badge"
                            value={unlock.badge || ''}
                            onChange={(e) => updateUnlock({ badge: e.target.value })}
                          />
                          <Input
                            label="CTA Button Text"
                            value={unlock.ctaText || ''}
                            onChange={(e) => updateUnlock({ ctaText: e.target.value })}
                          />
                        </div>

                        <Input
                          label="Headline"
                          value={unlock.headline || ''}
                          onChange={(e) => updateUnlock({ headline: e.target.value })}
                        />

                        <Textarea
                          label="Description"
                          rows={2}
                          value={unlock.description || ''}
                          onChange={(e) => updateUnlock({ description: e.target.value })}
                        />

                        <Input
                          label="Highlight Bullets (comma-separated)"
                          value={(unlock.highlights || []).join(', ')}
                          onChange={(e) =>
                            updateUnlock({
                              highlights: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                            })
                          }
                        />

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <Input
                            label="Blueprint PDF / Download URL"
                            placeholder="https://... (optional direct link)"
                            value={unlock.blueprintUrl || ''}
                            onChange={(e) => updateUnlock({ blueprintUrl: e.target.value })}
                          />
                          <Input
                            label="Unlocked Title"
                            value={unlock.unlockedTitle || ''}
                            onChange={(e) => updateUnlock({ unlockedTitle: e.target.value })}
                          />
                        </div>
                      </div>

                      {/* Contact Page Stats Strip */}
                      <div className="p-4 rounded-xl border border-border bg-canvas-subtle space-y-3">
                        <div className="flex items-center justify-between">
                          <h4 className="font-display font-semibold text-sm text-ink">
                            Contact Page Trust Stats
                          </h4>
                          <Button
                            variant="ghost"
                            size="xs"
                            leftIcon={<Plus className="w-3.5 h-3.5" />}
                            onClick={() =>
                              updateSetting('contactStats', [
                                ...(settings.contactStats || []),
                                { value: '24h', label: 'Response SLA' },
                              ])
                            }
                          >
                            Add Stat
                          </Button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {(settings.contactStats || []).map((st, idx) => (
                            <div key={idx} className="flex items-center gap-2 bg-surface p-2.5 rounded-xl border border-border">
                              <Input
                                aria-label={`Contact stat ${idx + 1} value`}
                                value={st.value || ''}
                                placeholder="24h"
                                onChange={(e) => {
                                  const next = [...(settings.contactStats || [])];
                                  next[idx] = { ...next[idx], value: e.target.value };
                                  updateSetting('contactStats', next);
                                }}
                                containerClassName="w-24"
                              />
                              <Input
                                aria-label={`Contact stat ${idx + 1} label`}
                                value={st.label || ''}
                                placeholder="Label"
                                onChange={(e) => {
                                  const next = [...(settings.contactStats || [])];
                                  next[idx] = { ...next[idx], label: e.target.value };
                                  updateSetting('contactStats', next);
                                }}
                                containerClassName="flex-1"
                              />
                              <button
                                type="button"
                                aria-label={`Delete contact stat ${st.label || idx + 1}`}
                                onClick={() =>
                                  updateSetting(
                                    'contactStats',
                                    (settings.contactStats || []).filter((_, i) => i !== idx)
                                  )
                                }
                                className="p-1.5 text-red-700 hover:bg-red-50 dark:text-[#EF6E6E] dark:hover:bg-[#EF6E6E]/10 rounded-lg"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })()}

              {/* 11. ENGAGEMENT TIERS */}
              {activeSubTab === 'tiers' && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-emerald-50/70 border border-emerald-200">
                    <div>
                      <h4 className="font-display font-semibold text-ink text-sm">Engagement Tiers</h4>
                      <p className="text-xs text-ink-muted">
                        Configure pricing packages and service tiers displayed on /services.
                      </p>
                    </div>
                    <Button
                      variant="primary"
                      size="xs"
                      leftIcon={<Plus className="w-3.5 h-3.5" />}
                      onClick={() => {
                        const newTier = {
                          id: `tier_${Date.now()}`,
                          name: 'New Tier',
                          price: '₹0',
                          badge: 'New',
                          target: 'Target audience',
                          timeline: '1-2 weeks',
                          popular: false,
                          ctaText: 'Start Project',
                          features: ['Feature 1', 'Feature 2'],
                        };
                        updateSetting('engagementTiers', [...(settings.engagementTiers || []), newTier]);
                      }}
                    >
                      Add Tier
                    </Button>
                  </div>

                  <div className="space-y-5">
                    {(settings.engagementTiers || []).map((tier, idx) => (
                      <div key={tier.id || idx} className="p-5 rounded-xl border border-border bg-canvas-subtle space-y-4">
                        <div className="flex items-center justify-between border-b border-border pb-3">
                          <div className="flex items-center gap-2">
                            <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-700">
                              <Layers className="w-4 h-4" aria-hidden="true" />
                            </span>
                            <h5 className="font-display font-semibold text-ink text-sm">
                              {tier.name || 'Unnamed Tier'}
                            </h5>
                          </div>
                          <button
                            type="button"
                            aria-label={`Delete tier ${tier.name || idx + 1}`}
                            onClick={() => {
                              setConfirmState({
                                open: true,
                                title: 'Delete Engagement Tier',
                                description: `Remove "${tier.name || 'this tier'}" from pricing packages?`,
                                onConfirm: () => {
                                  const newTiers = (settings.engagementTiers || []).filter((_, i) => i !== idx);
                                  updateSetting('engagementTiers', newTiers);
                                  setConfirmState({ open: false, title: '', description: '', onConfirm: null });
                                },
                              });
                            }}
                            className="p-1.5 rounded-lg text-red-700 hover:bg-red-50 dark:text-[#EF6E6E] dark:hover:bg-[#EF6E6E]/10 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <Input
                            label="Tier Name"
                            value={tier.name || ''}
                            onChange={(e) => {
                              const newTiers = [...(settings.engagementTiers || [])];
                              newTiers[idx] = { ...newTiers[idx], name: e.target.value };
                              updateSetting('engagementTiers', newTiers);
                            }}
                          />
                          <Input
                            label="Price Range"
                            value={tier.price || ''}
                            onChange={(e) => {
                              const newTiers = [...(settings.engagementTiers || [])];
                              newTiers[idx] = { ...newTiers[idx], price: e.target.value };
                              updateSetting('engagementTiers', newTiers);
                            }}
                          />
                          <Input
                            label="Badge"
                            value={tier.badge || ''}
                            onChange={(e) => {
                              const newTiers = [...(settings.engagementTiers || [])];
                              newTiers[idx] = { ...newTiers[idx], badge: e.target.value };
                              updateSetting('engagementTiers', newTiers);
                            }}
                          />
                          <Input
                            label="Timeline"
                            value={tier.timeline || ''}
                            onChange={(e) => {
                              const newTiers = [...(settings.engagementTiers || [])];
                              newTiers[idx] = { ...newTiers[idx], timeline: e.target.value };
                              updateSetting('engagementTiers', newTiers);
                            }}
                          />
                          <div className="sm:col-span-2">
                            <Input
                              label="Target Audience"
                              value={tier.target || ''}
                              onChange={(e) => {
                                const newTiers = [...(settings.engagementTiers || [])];
                                newTiers[idx] = { ...newTiers[idx], target: e.target.value };
                                updateSetting('engagementTiers', newTiers);
                              }}
                            />
                          </div>
                          <Input
                            label="CTA Text"
                            value={tier.ctaText || ''}
                            onChange={(e) => {
                              const newTiers = [...(settings.engagementTiers || [])];
                              newTiers[idx] = { ...newTiers[idx], ctaText: e.target.value };
                              updateSetting('engagementTiers', newTiers);
                            }}
                          />
                          <div className="flex items-end pb-1">
                            <Switch
                              checked={Boolean(tier.popular)}
                              onCheckedChange={(checked) => {
                                const newTiers = [...(settings.engagementTiers || [])];
                                newTiers[idx] = { ...newTiers[idx], popular: checked };
                                updateSetting('engagementTiers', newTiers);
                              }}
                              label="Mark as Most Popular"
                              className="w-full"
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-ink">
                              Features &amp; Deliverables
                            </span>
                            <Button
                              variant="ghost"
                              size="xs"
                              leftIcon={<Plus className="w-3 h-3" />}
                              onClick={() => {
                                const newTiers = [...(settings.engagementTiers || [])];
                                newTiers[idx] = {
                                  ...newTiers[idx],
                                  features: [...(newTiers[idx].features || []), 'New Feature'],
                                };
                                updateSetting('engagementTiers', newTiers);
                              }}
                            >
                              Add Feature
                            </Button>
                          </div>
                          <div className="space-y-2">
                            {(tier.features || []).map((feat, fIdx) => (
                              <div key={fIdx} className="flex items-center gap-2">
                                <span className="text-ink-muted font-mono text-xs w-5 shrink-0">
                                  {fIdx + 1}.
                                </span>
                                <Input
                                  aria-label={`Tier ${tier.name || idx + 1} feature ${fIdx + 1}`}
                                  value={feat}
                                  onChange={(e) => {
                                    const newTiers = [...(settings.engagementTiers || [])];
                                    const newFeats = [...(newTiers[idx].features || [])];
                                    newFeats[fIdx] = e.target.value;
                                    newTiers[idx] = { ...newTiers[idx], features: newFeats };
                                    updateSetting('engagementTiers', newTiers);
                                  }}
                                  containerClassName="flex-1"
                                />
                                <button
                                  type="button"
                                  aria-label={`Delete feature ${fIdx + 1} from ${tier.name || 'tier'}`}
                                  onClick={() => {
                                    const newTiers = [...(settings.engagementTiers || [])];
                                    const newFeats = [...(newTiers[idx].features || [])].filter(
                                      (_, i) => i !== fIdx
                                    );
                                    newTiers[idx] = { ...newTiers[idx], features: newFeats };
                                    updateSetting('engagementTiers', newTiers);
                                  }}
                                  className="p-2 text-ink-muted hover:text-red-700 hover:bg-red-50 dark:hover:text-[#EF6E6E] dark:hover:bg-[#EF6E6E]/10 rounded-lg transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                    {(settings.engagementTiers || []).length === 0 && (
                      <EmptyState
                        compact
                        icon={Layers}
                        title="No engagement tiers yet"
                        description="Create pricing packages to display on /services."
                      />
                    )}
                  </div>
                </div>
              )}

              {/* 12. TERMS & CONDITIONS */}
              {activeSubTab === 'terms' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      label="Terms Version"
                      placeholder="e.g. 1.0"
                      value={settings.termsVersion || ''}
                      onChange={(e) => updateSetting('termsVersion', e.target.value)}
                    />
                    <div className="space-y-1.5">
                      <span className="block text-xs font-semibold text-ink">Last Updated</span>
                      <div className="min-h-[40px] px-3.5 py-2 rounded-xl bg-canvas-subtle border border-border text-sm text-ink-muted font-mono flex items-center justify-between">
                        <span>{settings.termsLastUpdated || 'Never'}</span>
                        <Badge variant="emerald" size="sm">Auto-updates</Badge>
                      </div>
                    </div>
                  </div>

                  <Textarea
                    label="Terms & Conditions Content"
                    labelRight={`${(settings.termsAndConditions || '').length} characters`}
                    rows={12}
                    value={settings.termsAndConditions || ''}
                    onChange={(e) => {
                      updateSetting('termsAndConditions', e.target.value);
                      updateSetting('termsLastUpdated', new Date().toISOString().split('T')[0]);
                    }}
                    placeholder="Enter the full terms and conditions here..."
                    className="font-mono text-xs"
                  />

                  <div className="p-4 rounded-xl border border-border bg-canvas-subtle space-y-2">
                    <span className="text-xs font-semibold text-ink block">Live Preview</span>
                    <div className="p-4 rounded-xl bg-surface border border-border max-h-48 overflow-y-auto text-xs text-ink-muted whitespace-pre-wrap leading-relaxed">
                      {settings.termsAndConditions || 'No terms content provided yet.'}
                    </div>
                  </div>
                </div>
              )}

              {/* 13. CUSTOM SECTIONS */}
              {activeSubTab === 'custom' && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-emerald-50/70 border border-emerald-200">
                    <div>
                      <h4 className="font-display font-semibold text-ink text-sm">
                        Custom Settings Sections
                      </h4>
                      <p className="text-xs text-ink-muted">
                        Add custom sections (Social Handles, SEO Metadata, Compliance) and dynamic fields.
                      </p>
                    </div>
                    <Button
                      variant="primary"
                      size="xs"
                      leftIcon={<Plus className="w-3.5 h-3.5" />}
                      onClick={() => setShowAddSectionModal(true)}
                    >
                      New Section
                    </Button>
                  </div>

                  {(settings.customSections || []).length > 0 ? (
                    <div className="space-y-5">
                      {(settings.customSections || []).map((sec) => (
                        <div key={sec.id} className="p-5 rounded-xl border border-border bg-canvas-subtle space-y-4">
                          <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-700">
                                  <FolderPlus className="w-4 h-4" aria-hidden="true" />
                                </span>
                                <h5 className="font-display font-semibold text-ink text-sm">
                                  {sec.name}
                                </h5>
                                <Badge variant="neutral" mono>
                                  {(sec.fields || []).length} fields
                                </Badge>
                              </div>
                              {sec.description && (
                                <p className="text-xs text-ink-muted mt-1">{sec.description}</p>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              <Button
                                variant="soft"
                                size="xs"
                                leftIcon={<Plus className="w-3 h-3" />}
                                onClick={() => {
                                  setTargetSectionId(sec.id);
                                  setShowAddFieldModal(true);
                                }}
                              >
                                Add Field
                              </Button>
                              <button
                                type="button"
                                aria-label={`Delete custom section ${sec.name}`}
                                onClick={() => handleDeleteCustomSection(sec.id, sec.name)}
                                className="p-1.5 rounded-lg text-red-700 hover:bg-red-50 dark:text-[#EF6E6E] dark:hover:bg-[#EF6E6E]/10 transition-colors"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            </div>
                          </div>

                          <div className="space-y-3">
                            {(sec.fields || []).map((field) => (
                              <div key={field.id} className="p-3.5 rounded-xl bg-surface border border-border space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-semibold text-ink text-xs">{field.label}</span>
                                    <Badge variant="neutral" mono>key: {field.key}</Badge>
                                    <Badge variant="emerald" mono>{field.type}</Badge>
                                  </div>
                                  <button
                                    type="button"
                                    aria-label={`Delete field ${field.label}`}
                                    onClick={() => handleDeleteCustomField(sec.id, field.id)}
                                    className="p-1 text-red-700 hover:bg-red-50 dark:text-[#EF6E6E] dark:hover:bg-[#EF6E6E]/10 rounded-md"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  </button>
                                </div>

                                {field.type === 'textarea' ? (
                                  <Textarea
                                    aria-label={field.label}
                                    rows={2}
                                    value={field.value || ''}
                                    onChange={(e) =>
                                      handleUpdateCustomFieldValue(sec.id, field.id, e.target.value)
                                    }
                                  />
                                ) : (
                                  <Input
                                    aria-label={field.label}
                                    type={field.type === 'number' ? 'number' : 'text'}
                                    value={field.value || ''}
                                    onChange={(e) =>
                                      handleUpdateCustomFieldValue(sec.id, field.id, e.target.value)
                                    }
                                  />
                                )}
                              </div>
                            ))}

                            {(sec.fields || []).length === 0 && (
                              <div className="text-center py-4 text-xs text-ink-muted border border-dashed border-border rounded-xl">
                                No fields in this section yet. Click "Add Field" above.
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyState
                      compact
                      icon={FolderPlus}
                      title="No custom sections yet"
                      description="Create custom settings sections for SEO metadata, social links, or studio parameters."
                      action={{ label: 'Create New Section', onClick: () => setShowAddSectionModal(true) }}
                    />
                  )}
                </div>
              )}

              {/* Form Footer Save */}
              <div className="pt-4 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-ink-muted text-xs">
                  <Info className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                  <span>Changes are persisted to Cloud Firestore upon saving.</span>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  loading={saving}
                  leftIcon={<Save className="w-4 h-4" />}
                >
                  {saving ? 'Saving Settings...' : 'Save Studio Settings'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </div>

      {/* Modal: Create Custom Section */}
      <Modal
        open={showAddSectionModal}
        onClose={() => setShowAddSectionModal(false)}
        title="Create New Settings Section"
        description="Group custom parameters under a named section."
        size="sm"
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setShowAddSectionModal(false)}>
              Cancel
            </Button>
            <Button type="submit" form="add-section-form" variant="primary" size="sm">
              Create Section
            </Button>
          </>
        }
      >
        <form id="add-section-form" onSubmit={handleAddCustomSection} className="space-y-4">
          <Input
            label="Section Name"
            required
            placeholder="e.g. Social Profiles, SEO Metadata"
            value={newSectionName}
            onChange={(e) => setNewSectionName(e.target.value)}
          />
          <Textarea
            label="Description (Optional)"
            rows={2}
            placeholder="Brief description of what this section manages..."
            value={newSectionDesc}
            onChange={(e) => setNewSectionDesc(e.target.value)}
          />
        </form>
      </Modal>

      {/* Modal: Add Custom Field */}
      <Modal
        open={showAddFieldModal}
        onClose={() => setShowAddFieldModal(false)}
        title="Add Custom Setting Field"
        description="Add a typed key-value setting inside a custom section."
        size="sm"
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setShowAddFieldModal(false)}>
              Cancel
            </Button>
            <Button type="submit" form="add-field-form" variant="primary" size="sm">
              Add Field
            </Button>
          </>
        }
      >
        <form id="add-field-form" onSubmit={handleAddCustomField} className="space-y-4">
          <Select
            label="Assign to Section"
            required
            value={targetSectionId}
            onChange={(e) => setTargetSectionId(e.target.value)}
          >
            {(settings.customSections || []).map((sec) => (
              <option key={sec.id} value={sec.id}>
                {sec.name}
              </option>
            ))}
            {(settings.customSections || []).length === 0 && (
              <option value="default">General Additional Settings (Auto-created)</option>
            )}
          </Select>

          <Input
            label="Setting Label"
            required
            placeholder="e.g. LinkedIn Company Page URL"
            value={newFieldData.label}
            onChange={(e) => setNewFieldData({ ...newFieldData, label: e.target.value })}
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Setting Key (Slug)"
              required
              placeholder="e.g. linkedin_url"
              value={newFieldData.key}
              onChange={(e) => setNewFieldData({ ...newFieldData, key: e.target.value })}
            />
            <Select
              label="Field Type"
              value={newFieldData.type}
              onChange={(e) => setNewFieldData({ ...newFieldData, type: e.target.value })}
              options={[
                { label: 'Single Line Text', value: 'text' },
                { label: 'Multi-line Text', value: 'textarea' },
                { label: 'URL Link', value: 'url' },
                { label: 'Numeric', value: 'number' },
              ]}
            />
          </div>

          <Input
            label="Initial Value"
            placeholder="e.g. https://linkedin.com/company/syntax-studio"
            value={newFieldData.value}
            onChange={(e) => setNewFieldData({ ...newFieldData, value: e.target.value })}
          />
        </form>
      </Modal>

      {/* Accessible ConfirmDialog (replaces window.confirm) */}
      <ConfirmDialog
        open={confirmState.open}
        onClose={() => setConfirmState({ open: false, title: '', description: '', onConfirm: null })}
        onConfirm={confirmState.onConfirm}
        title={confirmState.title}
        description={confirmState.description}
        confirmLabel="Remove"
        variant="danger"
      />
    </div>
  );
}
