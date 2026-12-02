import React, { useState, useMemo, useEffect } from 'react';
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
  CheckCircle,
  AlertCircle,
  RotateCcw,
  ChevronRight,
  Info,
  Layers,
  FileText,
  PlusCircle,
  ExternalLink,
  Tag,
  Percent,
  Calculator,
  CreditCard,
  Wallet
} from 'lucide-react';
import ImageUploader from './ImageUploader';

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
  ],
  featureAddons: [
    { id: 'auth', label: 'Auth & Role Permissions', price: 2000, days: 3 },
    { id: 'payment', label: 'Payment Gateway (UPI/Cards)', price: 3000, days: 4 },
    { id: 'ai', label: 'Gemini / AI Intelligence', price: 4500, days: 5 },
    { id: 'realtime', label: 'Live WebSockets / Notifications', price: 2500, days: 3 },
    { id: 'admin', label: 'Executive Admin Dashboard', price: 3500, days: 4 },
    { id: 'media', label: 'ImageKit / Cloud CDN Delivery', price: 1500, days: 2 },
    { id: 'seo', label: 'Enterprise SEO & Schema Markup', price: 1800, days: 2 },
    { id: 'audit', label: 'Bank-Grade Security Hardening', price: 2200, days: 3 }
  ],
  timelineSpeeds: [
    { id: 'standard', label: 'Standard Delivery', multiplier: 1.0, badge: 'Standard Sprint', description: 'Balanced sprints with comprehensive unit testing.' },
    { id: 'express', label: 'Accelerated Pace', multiplier: 1.25, badge: '25% Faster', description: 'Dedicated daily pair-programming velocity.' },
    { id: 'urgent', label: 'Rapid Prototype / MVP', multiplier: 1.5, badge: 'Priority Sprint', description: 'Fastest track with prioritized architecture delivery.' }
  ]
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
    'Razorpay / Credit & Debit Cards'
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
    { label: 'Production Launch & IP Handover', percentage: 30, note: 'Payable prior to final repo transfer' }
  ],
  billingEmail: '',
  paymentNotes: 'All milestone payments include an official invoice. 100% source code & IP ownership transfers upon final settlement.'
};

export default function StudioSettingsManager({
  settings,
  setSettings,
  onSave,
  saving = false,
  showToast,
  token = '',
  initialSubTab = 'identity'
}) {
  // Sub-setting navigation tabs
  const [activeSubTab, setActiveSubTab] = useState(initialSubTab || 'identity');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (initialSubTab) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  // Modals for Custom Sections and Custom Settings
  const [showAddSectionModal, setShowAddSectionModal] = useState(false);
  const [newSectionName, setNewSectionName] = useState('');
  const [newSectionDesc, setNewSectionDesc] = useState('');

  const [showAddFieldModal, setShowAddFieldModal] = useState(false);
  const [targetSectionId, setTargetSectionId] = useState('');
  const [newFieldData, setNewFieldData] = useState({
    key: '',
    label: '',
    value: '',
    type: 'text'
  });

  // Track initial state to detect dirty changes
  const [isDirty, setIsDirty] = useState(false);

  const updateSetting = (key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setIsDirty(true);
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
      : DEFAULT_ESTIMATOR_CONFIG.timelineSpeeds
  };

  const paymentDetails = {
    ...DEFAULT_PAYMENT_DETAILS,
    ...(settings?.paymentDetails || {}),
    milestoneBreakdown: settings?.paymentDetails?.milestoneBreakdown?.length
      ? settings.paymentDetails.milestoneBreakdown
      : DEFAULT_PAYMENT_DETAILS.milestoneBreakdown,
    acceptedMethods: settings?.paymentDetails?.acceptedMethods?.length
      ? settings.paymentDetails.acceptedMethods
      : DEFAULT_PAYMENT_DETAILS.acceptedMethods
  };

  const updateEstimator = (patch) => {
    updateSetting('estimatorConfig', { ...estimatorConfig, ...patch });
  };

  const updatePayment = (patch) => {
    updateSetting('paymentDetails', { ...paymentDetails, ...patch });
  };

  // Sub-settings definition
  const subSections = useMemo(
    () => [
      {
        id: 'identity',
        label: 'Identity & Hero',
        desc: 'Brand name, hero headlines, contact info & CTA',
        icon: Sliders,
        badge: 'Core'
      },
      {
        id: 'estimator',
        label: 'Estimator Pricing',
        desc: 'Base platform prices, add-ons & sprint multipliers',
        icon: Calculator,
        badge: `${settings?.estimatorConfig?.projectTypes?.length || DEFAULT_ESTIMATOR_CONFIG.projectTypes.length} Types`
      },
      {
        id: 'payment',
        label: 'Payment & Billing',
        desc: 'UPI, QR, bank details, GST, milestones & budget ranges',
        icon: CreditCard,
        badge: settings?.paymentDetails?.enabled === false ? 'Hidden' : 'Active'
      },
      {
        id: 'tiers',
        label: 'Engagement Tiers',
        desc: 'Pricing tiers displayed on services page',
        icon: Layers,
        badge: `${(settings?.engagementTiers || []).length} Tiers`
      },
      {
        id: 'discounts',
        label: 'Promo Codes & Offers',
        desc: 'Inquiry discount codes, percentage & promotional offers',
        icon: Tag,
        badge: `${settings?.discountPercentage ?? 10}% OFF`
      },
      {
        id: 'capabilities',
        label: 'Capabilities',
        desc: 'Section headers & prioritized capability cards',
        icon: Zap,
        badge: `${settings?.capabilities?.length || 0} items`
      },
      {
        id: 'branding',
        label: 'Academic & Tech Stack',
        desc: 'Colleges, primary stack & footer settings',
        icon: GraduationCap,
        badge: 'Branding'
      },
      {
        id: 'homepage',
        label: 'Homepage Sections',
        desc: 'Featured projects, services preview & arsenal',
        icon: Home,
        badge: '5 Sections'
      },
      {
        id: 'subpages',
        label: 'Subpages Headers',
        desc: 'About, services, team & contact page banners',
        icon: Layout,
        badge: '4 Pages'
      },
      {
        id: 'commitments',
        label: 'Commitments',
        desc: 'Guarantees on contact page sidebar',
        icon: ShieldCheck,
        badge: `${settings?.commitments?.length || 0} items`
      },
      {
        id: 'principles',
        label: 'Core Principles',
        desc: 'Four engineering pillars on /about',
        icon: Sparkles,
        badge: `${settings?.values?.length || 0} items`
      },
      {
        id: 'advantages',
        label: 'Founder Advantages',
        desc: 'Why working with founders wins on /team',
        icon: Users,
        badge: `${settings?.advantages?.length || 0} items`
      },
      {
        id: 'faqs',
        label: 'FAQ Manager',
        desc: 'Frequently asked questions on /services',
        icon: HelpCircle,
        badge: `${settings?.faqs?.length || 0} items`
      },
      {
        id: 'cro',
        label: 'Blueprint & Metrics',
        desc: 'Unlockable case study, contact stats & SLA badges',
        icon: Sparkles,
        badge: settings?.unlockableCaseStudy?.enabled === false ? 'Hidden' : 'Active'
      },
      {
        id: 'terms',
        label: 'Terms & Conditions',
        desc: 'Legal terms shown on contact form & terms page',
        icon: FileText,
        badge: settings?.termsAndConditions ? 'Published' : 'Draft'
      },
      {
        id: 'custom',
        label: 'Custom Sections & Settings',
        desc: 'Create new sections & custom key-value settings',
        icon: FolderPlus,
        badge: `${(settings?.customSections || []).length} Sections`
      }
    ],
    [settings]
  );

  // Filter sub-settings if user searches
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

  // Handler to add a brand-new Custom Section
  const handleAddCustomSection = (e) => {
    e.preventDefault();
    if (!newSectionName.trim()) return;

    const newSec = {
      id: `sec_${Date.now()}`,
      name: newSectionName.trim(),
      description: newSectionDesc.trim(),
      fields: []
    };

    const updatedSections = [...(settings?.customSections || []), newSec];
    updateSetting('customSections', updatedSections);
    setNewSectionName('');
    setNewSectionDesc('');
    setShowAddSectionModal(false);
    if (showToast) showToast(`New settings section "${newSec.name}" created!`);
  };

  // Handler to delete a Custom Section
  const handleDeleteCustomSection = (secId) => {
    if (!window.confirm('Delete this custom settings section and all its fields?')) return;
    const updated = (settings?.customSections || []).filter((s) => s.id !== secId);
    updateSetting('customSections', updated);
    if (showToast) showToast('Custom section removed');
  };

  // Handler to add a custom field into a section
  const handleAddCustomField = (e) => {
    e.preventDefault();
    if (!newFieldData.key.trim() || !newFieldData.label.trim()) return;

    const sanitizedKey = newFieldData.key.trim().replace(/\s+/g, '_');
    const fieldItem = {
      id: `fld_${Date.now()}`,
      key: sanitizedKey,
      label: newFieldData.label.trim(),
      value: newFieldData.value,
      type: newFieldData.type || 'text'
    };

    const sections = [...(settings?.customSections || [])];
    const secIndex = sections.findIndex((s) => s.id === targetSectionId);

    if (secIndex >= 0) {
      sections[secIndex] = {
        ...sections[secIndex],
        fields: [...(sections[secIndex].fields || []), fieldItem]
      };
    } else {
      // Default fallback section
      sections.push({
        id: `sec_${Date.now()}`,
        name: 'General Additional Settings',
        description: 'User-defined custom parameters',
        fields: [fieldItem]
      });
    }

    updateSetting('customSections', sections);
    setNewFieldData({ key: '', label: '', value: '', type: 'text' });
    setShowAddFieldModal(false);
    if (showToast) showToast(`Setting "${fieldItem.label}" added!`);
  };

  // Handler to update a custom field's value
  const handleUpdateCustomFieldValue = (secId, fieldId, newValue) => {
    const sections = (settings?.customSections || []).map((sec) => {
      if (sec.id !== secId) return sec;
      return {
        ...sec,
        fields: (sec.fields || []).map((f) => (f.id === fieldId ? { ...f, value: newValue } : f))
      };
    });
    updateSetting('customSections', sections);
  };

  // Handler to delete a custom field
  const handleDeleteCustomField = (secId, fieldId) => {
    const sections = (settings?.customSections || []).map((sec) => {
      if (sec.id !== secId) return sec;
      return {
        ...sec,
        fields: (sec.fields || []).filter((f) => f.id !== fieldId)
      };
    });
    updateSetting('customSections', sections);
    if (showToast) showToast('Custom field deleted');
  };

  const activeSectionObj = subSections.find((s) => s.id === activeSubTab) || subSections[0];

  return (
    <div className="space-y-6">
      {/* Top Header & Save Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 rounded-2xl border border-border bg-surface">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1.5 rounded-lg bg-amber/10 border border-amber/30 text-amber">
              <Sliders size={18} />
            </span>
            <h2 className="font-display text-xl font-bold text-text">
              Studio Configuration & Settings
            </h2>
            {isDirty && (
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber text-ink font-bold animate-pulse">
                Unsaved Changes
              </span>
            )}
          </div>
          <p className="text-xs font-mono text-muted">
            Divided into 12 structured sub-settings. Modify branding, section titles, capabilities, or add new custom sections.
          </p>
        </div>

        {/* Global Action Buttons */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setTargetSectionId(settings?.customSections?.[0]?.id || 'default');
              setShowAddFieldModal(true);
            }}
            className="px-3.5 py-2 rounded-lg bg-surface2 border border-border text-xs font-mono text-cyan hover:border-cyan/50 hover:bg-cyan/5 transition-all flex items-center gap-1.5"
            title="Add a new custom setting field"
          >
            <Plus size={14} />
            <span>Add Custom Setting</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAddSectionModal(true)}
            className="px-3.5 py-2 rounded-lg bg-surface2 border border-border text-xs font-mono text-text hover:border-amber/50 hover:bg-amber/5 transition-all flex items-center gap-1.5"
            title="Create a new settings section"
          >
            <FolderPlus size={14} className="text-amber" />
            <span>New Section</span>
          </button>

          <button
            type="button"
            onClick={async (e) => {
              await onSave(e);
              setIsDirty(false);
            }}
            disabled={saving}
            className="px-6 py-2 rounded-lg bg-amber text-ink text-xs font-mono font-bold hover:bg-amber/90 disabled:opacity-50 transition-all flex items-center gap-2 shadow-md active:scale-95 shrink-0"
          >
            <Save size={15} />
            <span>{saving ? 'saving_all()...' : 'Save All Settings'}</span>
          </button>
        </div>
      </div>

      {/* Main Settings Layout: Sub-setting Navigation Tabs + Form Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Sub-settings Navigation Sidebar */}
        <div className="lg:col-span-4 space-y-3">
          {/* Search Sub-settings */}
          <div className="relative">
            <Search size={14} className="absolute left-3 top-3 text-muted" />
            <input
              type="text"
              placeholder="Search setting sections..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-surface border border-border text-xs text-text font-mono focus:border-amber focus:outline-none"
            />
          </div>

          <div className="rounded-2xl border border-border bg-surface p-2 space-y-1">
            <div className="px-3 py-2 text-[10px] font-mono uppercase tracking-wider text-muted font-bold flex justify-between items-center">
              <span>Sub-Settings Directory</span>
              <span>{subSections.length} Sections</span>
            </div>

            {filteredSubSections.map((sub) => {
              const Icon = sub.icon;
              const isActive = activeSubTab === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setActiveSubTab(sub.id)}
                  className={`w-full p-3 rounded-xl text-left transition-all flex items-center justify-between group ${
                    isActive
                      ? 'bg-amber/15 border border-amber/40 text-amber'
                      : 'hover:bg-surface2/60 border border-transparent text-muted hover:text-text'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon size={16} className={`shrink-0 ${isActive ? 'text-amber' : 'text-muted group-hover:text-cyan'}`} />
                    <div className="min-w-0">
                      <p className={`font-mono text-xs font-semibold truncate ${isActive ? 'text-amber' : 'text-text'}`}>
                        {sub.label}
                      </p>
                      <p className="text-[10px] text-muted truncate">{sub.desc}</p>
                    </div>
                  </div>
                  <span
                    className={`ml-2 px-2 py-0.5 rounded text-[10px] font-mono shrink-0 ${
                      isActive
                        ? 'bg-amber text-ink font-bold'
                        : 'bg-surface2 text-muted border border-border'
                    }`}
                  >
                    {sub.badge}
                  </span>
                </button>
              );
            })}

            {filteredSubSections.length === 0 && (
              <div className="p-4 text-center text-xs font-mono text-muted">
                No matching section found.
              </div>
            )}
          </div>
        </div>

        {/* Right Active Sub-Setting Content Form */}
        <div className="lg:col-span-8">
          <form
            onSubmit={async (e) => {
              await onSave(e);
              setIsDirty(false);
            }}
            className="p-7 rounded-2xl border border-border bg-surface space-y-6 text-xs font-mono shadow-lg"
          >
            {/* Section Title Banner */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/70 pb-4">
              <div className="flex items-center gap-2">
                {React.createElement(activeSectionObj.icon, {
                  size: 20,
                  className: 'text-amber shrink-0'
                })}
                <div>
                  <h3 className="font-display text-lg font-bold text-text">
                    {activeSectionObj.label}
                  </h3>
                  <p className="text-[11px] text-muted">{activeSectionObj.desc}</p>
                </div>
              </div>
              <span className="text-[11px] font-mono text-cyan bg-cyan/10 border border-cyan/30 px-2.5 py-1 rounded-full self-start sm:self-auto">
                // Section {subSections.findIndex((s) => s.id === activeSubTab) + 1} of {subSections.length}
              </span>
            </div>

            {/* 1. SUB-SETTING: IDENTITY & HERO */}
            {activeSubTab === 'identity' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-cyan mb-1.5">COMPANY NAME</label>
                    <input
                      type="text"
                      value={settings.companyName || ''}
                      onChange={(e) => updateSetting('companyName', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-surface2 border border-border text-text font-mono focus:border-amber"
                    />
                  </div>
                  <div>
                    <label className="block text-cyan mb-1.5">HERO ANNOUNCEMENT BADGE</label>
                    <input
                      type="text"
                      value={settings.heroAnnouncement || ''}
                      onChange={(e) => updateSetting('heroAnnouncement', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-surface2 border border-border text-text font-mono focus:border-amber"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-cyan mb-1.5">HERO HEADLINE (TAGLINE)</label>
                  <textarea
                    rows={2}
                    value={settings.tagline || ''}
                    onChange={(e) => updateSetting('tagline', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-surface2 border border-border text-text font-mono resize-none focus:border-amber"
                  ></textarea>
                </div>

                <div>
                  <label className="block text-cyan mb-1.5">HERO SUB-HEADLINE</label>
                  <textarea
                    rows={3}
                    value={settings.subtagline || ''}
                    onChange={(e) => updateSetting('subtagline', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-surface2 border border-border text-text font-mono resize-none focus:border-amber"
                  ></textarea>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-cyan mb-1.5">CONTACT EMAIL</label>
                    <input
                      type="email"
                      value={settings.contactEmail || ''}
                      onChange={(e) => updateSetting('contactEmail', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-surface2 border border-border text-text font-mono focus:border-amber"
                    />
                  </div>
                  <div>
                    <label className="block text-cyan mb-1.5">CONTACT PHONE</label>
                    <input
                      type="text"
                      value={settings.contactPhone || ''}
                      onChange={(e) => updateSetting('contactPhone', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-surface2 border border-border text-text font-mono focus:border-amber"
                    />
                  </div>
                  <div>
                    <label className="block text-cyan mb-1.5">STUDIO LOCATION</label>
                    <input
                      type="text"
                      value={settings.location || ''}
                      onChange={(e) => updateSetting('location', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-surface2 border border-border text-text font-mono focus:border-amber"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-cyan mb-1.5">ABOUT THE STUDIO STORY</label>
                  <textarea
                    rows={4}
                    value={settings.aboutStory || ''}
                    onChange={(e) => updateSetting('aboutStory', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-surface2 border border-border text-text font-mono resize-none focus:border-amber"
                  ></textarea>
                </div>

                <div>
                  <label className="block text-cyan mb-1.5">HOMEPAGE TRUST STATS (3 HIGHLIGHTS)</label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {[0, 1, 2].map((idx) => {
                      const stat = settings.stats?.[idx] || { value: '', label: '' };
                      return (
                        <div key={idx} className="p-3 rounded-xl bg-surface2/60 border border-border space-y-2">
                          <input
                            type="text"
                            placeholder="Value (e.g. 850+)"
                            value={stat.value}
                            onChange={(e) => {
                              const newStats = [...(settings.stats || [{}, {}, {}])];
                              newStats[idx] = { ...newStats[idx], value: e.target.value };
                              updateSetting('stats', newStats);
                            }}
                            className="w-full px-2 py-1 rounded bg-ink border border-border text-amber font-mono font-bold text-xs"
                          />
                          <input
                            type="text"
                            placeholder="Label (e.g. DSA Solved)"
                            value={stat.label}
                            onChange={(e) => {
                              const newStats = [...(settings.stats || [{}, {}, {}])];
                              newStats[idx] = { ...newStats[idx], label: e.target.value };
                              updateSetting('stats', newStats);
                            }}
                            className="w-full px-2 py-1 rounded bg-ink border border-border text-text font-mono text-[11px]"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-cyan mb-1.5">BOTTOM CTA TITLE</label>
                    <input
                      type="text"
                      value={settings.ctaTitle || ''}
                      onChange={(e) => updateSetting('ctaTitle', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-surface2 border border-border text-text font-mono focus:border-amber"
                    />
                  </div>
                  <div>
                    <label className="block text-cyan mb-1.5">BOTTOM CTA DESCRIPTION</label>
                    <input
                      type="text"
                      value={settings.ctaDescription || ''}
                      onChange={(e) => updateSetting('ctaDescription', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-surface2 border border-border text-text font-mono focus:border-amber"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 1B. SUB-SETTING: ESTIMATOR PRICING */}
            {activeSubTab === 'estimator' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-cyan/10 border border-cyan/30">
                  <div>
                    <h4 className="font-display font-bold text-text text-sm flex items-center gap-2">
                      <Calculator size={16} className="text-cyan" />
                      <span>Interactive Project Estimator Configuration</span>
                    </h4>
                    <p className="text-[11px] text-muted mt-0.5">
                      Control every base platform price, feature add-on cost, sprint multiplier, and currency shown on /services#estimator.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      updateSetting('estimatorConfig', DEFAULT_ESTIMATOR_CONFIG);
                      if (showToast) showToast('Estimator pricing reset to defaults (click Save to publish)');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-surface border border-border text-muted hover:text-amber hover:border-amber text-[11px] font-mono flex items-center gap-1.5 shrink-0 self-start sm:self-auto"
                  >
                    <RotateCcw size={12} />
                    <span>Reset Defaults</span>
                  </button>
                </div>

                {/* Estimator Toggle & Currency */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center p-4 rounded-xl border border-border bg-surface2/40">
                  <label className="flex items-center justify-between gap-3 cursor-pointer">
                    <div>
                      <span className="font-semibold text-text text-xs block">Enable Interactive Estimator</span>
                      <span className="text-[11px] text-muted">Show calculator on Services page</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={estimatorConfig.enabled !== false}
                      onChange={(e) => updateEstimator({ enabled: e.target.checked })}
                      className="w-4 h-4 accent-amber"
                    />
                  </label>
                  <div>
                    <label className="block text-cyan mb-1">CURRENCY SYMBOL</label>
                    <input
                      type="text"
                      value={estimatorConfig.currencySymbol || '₹'}
                      onChange={(e) => updateEstimator({ currencySymbol: e.target.value })}
                      className="w-28 px-3 py-1.5 rounded bg-ink border border-border text-amber font-bold"
                    />
                  </div>
                </div>

                {/* 1. Platform Architectures */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h5 className="font-display font-bold text-text text-sm">01 // Platform Architectures (Base Prices)</h5>
                      <p className="text-[11px] text-muted">Project types selectable in Step 1 of the estimator</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const newType = {
                          id: `type_${Date.now().toString().slice(-5)}`,
                          title: 'Custom Web Solution',
                          description: 'Tailored full-stack engineering scope.',
                          basePrice: 15000,
                          baseWeeks: 3,
                          iconName: 'Layers',
                          recommendedStack: ['React', 'Node.js']
                        };
                        updateEstimator({ projectTypes: [...estimatorConfig.projectTypes, newType] });
                      }}
                      className="px-3 py-1.5 rounded-lg bg-cyan/10 border border-cyan/40 text-cyan text-xs font-semibold hover:bg-cyan/20 flex items-center gap-1.5"
                    >
                      <Plus size={13} />
                      <span>add_platform()</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {estimatorConfig.projectTypes.map((pt, idx) => (
                      <div key={pt.id || idx} className="p-4 rounded-xl border border-border bg-surface2/50 space-y-3">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-amber font-bold text-xs">#{idx + 1} • {pt.id}</span>
                          <button
                            type="button"
                            onClick={() => {
                              const next = estimatorConfig.projectTypes.filter((_, i) => i !== idx);
                              updateEstimator({ projectTypes: next });
                            }}
                            className="p-1 rounded text-red hover:bg-red/10"
                            title="Remove platform"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                          <div className="sm:col-span-2">
                            <label className="block text-cyan mb-1">TITLE</label>
                            <input
                              type="text"
                              value={pt.title || ''}
                              onChange={(e) => {
                                const next = [...estimatorConfig.projectTypes];
                                next[idx] = { ...next[idx], title: e.target.value };
                                updateEstimator({ projectTypes: next });
                              }}
                              className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text"
                            />
                          </div>
                          <div>
                            <label className="block text-amber mb-1">BASE PRICE ({estimatorConfig.currencySymbol || '₹'})</label>
                            <input
                              type="number"
                              min="0"
                              value={pt.basePrice ?? 0}
                              onChange={(e) => {
                                const next = [...estimatorConfig.projectTypes];
                                next[idx] = { ...next[idx], basePrice: Number(e.target.value) || 0 };
                                updateEstimator({ projectTypes: next });
                              }}
                              className="w-full px-3 py-1.5 rounded bg-ink border border-amber/40 text-amber font-bold"
                            />
                          </div>
                          <div>
                            <label className="block text-cyan mb-1">BASE WEEKS</label>
                            <input
                              type="number"
                              min="1"
                              value={pt.baseWeeks ?? 2}
                              onChange={(e) => {
                                const next = [...estimatorConfig.projectTypes];
                                next[idx] = { ...next[idx], baseWeeks: Math.max(1, parseInt(e.target.value, 10) || 1) };
                                updateEstimator({ projectTypes: next });
                              }}
                              className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text"
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div className="sm:col-span-2">
                            <label className="block text-cyan mb-1">DESCRIPTION</label>
                            <input
                              type="text"
                              value={pt.description || ''}
                              onChange={(e) => {
                                const next = [...estimatorConfig.projectTypes];
                                next[idx] = { ...next[idx], description: e.target.value };
                                updateEstimator({ projectTypes: next });
                              }}
                              className="w-full px-3 py-1.5 rounded bg-ink border border-border text-muted"
                            />
                          </div>
                          <div>
                            <label className="block text-cyan mb-1">RECOMMENDED STACK (comma-separated)</label>
                            <input
                              type="text"
                              value={(pt.recommendedStack || []).join(', ')}
                              onChange={(e) => {
                                const next = [...estimatorConfig.projectTypes];
                                next[idx] = {
                                  ...next[idx],
                                  recommendedStack: e.target.value.split(',').map((s) => s.trim()).filter(Boolean)
                                };
                                updateEstimator({ projectTypes: next });
                              }}
                              className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 2. Modular Add-Ons */}
                <div className="space-y-3 pt-2 border-t border-border/60">
                  <div className="flex items-center justify-between">
                    <div>
                      <h5 className="font-display font-bold text-text text-sm">02 // Modular Add-Ons</h5>
                      <p className="text-[11px] text-muted">Optional feature modules selectable in Step 2</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const newAddon = {
                          id: `addon_${Date.now().toString().slice(-5)}`,
                          label: 'New Feature Module',
                          price: 2500,
                          days: 3
                        };
                        updateEstimator({ featureAddons: [...estimatorConfig.featureAddons, newAddon] });
                      }}
                      className="px-3 py-1.5 rounded-lg bg-amber/10 border border-amber/40 text-amber text-xs font-semibold hover:bg-amber/20 flex items-center gap-1.5"
                    >
                      <Plus size={13} />
                      <span>add_addon()</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {estimatorConfig.featureAddons.map((fa, idx) => (
                      <div key={fa.id || idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-3 rounded-xl border border-border bg-surface2/50">
                        <div className="sm:col-span-6">
                          <label className="block text-[10px] text-cyan mb-0.5">ADD-ON LABEL</label>
                          <input
                            type="text"
                            value={fa.label || ''}
                            onChange={(e) => {
                              const next = [...estimatorConfig.featureAddons];
                              next[idx] = { ...next[idx], label: e.target.value };
                              updateEstimator({ featureAddons: next });
                            }}
                            className="w-full px-2.5 py-1.5 rounded bg-ink border border-border text-text"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block text-[10px] text-amber mb-0.5">PRICE (+{estimatorConfig.currencySymbol || '₹'})</label>
                          <input
                            type="number"
                            min="0"
                            value={fa.price ?? 0}
                            onChange={(e) => {
                              const next = [...estimatorConfig.featureAddons];
                              next[idx] = { ...next[idx], price: Number(e.target.value) || 0 };
                              updateEstimator({ featureAddons: next });
                            }}
                            className="w-full px-2.5 py-1.5 rounded bg-ink border border-amber/40 text-amber font-bold"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-[10px] text-cyan mb-0.5">+ DAYS</label>
                          <input
                            type="number"
                            min="0"
                            value={fa.days ?? 0}
                            onChange={(e) => {
                              const next = [...estimatorConfig.featureAddons];
                              next[idx] = { ...next[idx], days: Math.max(0, parseInt(e.target.value, 10) || 0) };
                              updateEstimator({ featureAddons: next });
                            }}
                            className="w-full px-2.5 py-1.5 rounded bg-ink border border-border text-text"
                          />
                        </div>
                        <div className="sm:col-span-1 flex justify-end pt-3 sm:pt-4">
                          <button
                            type="button"
                            onClick={() => {
                              const next = estimatorConfig.featureAddons.filter((_, i) => i !== idx);
                              updateEstimator({ featureAddons: next });
                            }}
                            className="p-1.5 rounded text-red hover:bg-red/10"
                            title="Delete add-on"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 3. Sprint Velocity Multipliers */}
                <div className="space-y-3 pt-2 border-t border-border/60">
                  <div className="flex items-center justify-between">
                    <div>
                      <h5 className="font-display font-bold text-text text-sm">03 // Sprint Velocity & Price Multipliers</h5>
                      <p className="text-[11px] text-muted">Multiplier applied to (Base + Add-ons) — e.g. 1.0 = Standard, 1.25 = +25%</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const newSpeed = {
                          id: `speed_${Date.now().toString().slice(-5)}`,
                          label: 'Custom Sprint',
                          multiplier: 1.15,
                          badge: '15% Faster',
                          description: 'Custom delivery speed.'
                        };
                        updateEstimator({ timelineSpeeds: [...estimatorConfig.timelineSpeeds, newSpeed] });
                      }}
                      className="px-3 py-1.5 rounded-lg bg-green/10 border border-green/40 text-green text-xs font-semibold hover:bg-green/20 flex items-center gap-1.5"
                    >
                      <Plus size={13} />
                      <span>add_speed()</span>
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {estimatorConfig.timelineSpeeds.map((sp, idx) => (
                      <div key={sp.id || idx} className="p-3.5 rounded-xl border border-border bg-surface2/50 space-y-2.5">
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                          <div className="sm:col-span-4">
                            <label className="block text-[10px] text-cyan mb-0.5">SPEED LABEL</label>
                            <input
                              type="text"
                              value={sp.label || ''}
                              onChange={(e) => {
                                const next = [...estimatorConfig.timelineSpeeds];
                                next[idx] = { ...next[idx], label: e.target.value };
                                updateEstimator({ timelineSpeeds: next });
                              }}
                              className="w-full px-2.5 py-1.5 rounded bg-ink border border-border text-text"
                            />
                          </div>
                          <div className="sm:col-span-3">
                            <label className="block text-[10px] text-amber mb-0.5">MULTIPLIER (e.g. 1.25)</label>
                            <input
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
                              className="w-full px-2.5 py-1.5 rounded bg-ink border border-amber/40 text-amber font-bold"
                            />
                          </div>
                          <div className="sm:col-span-4">
                            <label className="block text-[10px] text-cyan mb-0.5">BADGE TEXT</label>
                            <input
                              type="text"
                              value={sp.badge || ''}
                              onChange={(e) => {
                                const next = [...estimatorConfig.timelineSpeeds];
                                next[idx] = { ...next[idx], badge: e.target.value };
                                updateEstimator({ timelineSpeeds: next });
                              }}
                              className="w-full px-2.5 py-1.5 rounded bg-ink border border-border text-text"
                            />
                          </div>
                          <div className="sm:col-span-1 flex justify-end pt-3">
                            <button
                              type="button"
                              onClick={() => {
                                const next = estimatorConfig.timelineSpeeds.filter((_, i) => i !== idx);
                                updateEstimator({ timelineSpeeds: next });
                              }}
                              className="p-1.5 rounded text-red hover:bg-red/10"
                              title="Delete speed tier"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                        <input
                          type="text"
                          placeholder="Short description..."
                          value={sp.description || ''}
                          onChange={(e) => {
                            const next = [...estimatorConfig.timelineSpeeds];
                            next[idx] = { ...next[idx], description: e.target.value };
                            updateEstimator({ timelineSpeeds: next });
                          }}
                          className="w-full px-2.5 py-1.5 rounded bg-ink border border-border text-muted text-[11px]"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 1C. SUB-SETTING: PAYMENT & BILLING DETAILS */}
            {activeSubTab === 'payment' && (
              <div className="space-y-6">
                <div className="p-4 rounded-xl bg-amber/10 border border-amber/30 space-y-1">
                  <div className="flex items-center gap-2 text-amber font-bold">
                    <CreditCard size={16} />
                    <span>Studio Payment Details, Milestones & Billing Configuration</span>
                  </div>
                  <p className="text-[11px] text-muted leading-relaxed">
                    Configure all payment channels (UPI, QR Code, Bank Account, Payment Gateway Link), GST tax settings, milestone splits, and Contact Form budget ranges.
                  </p>
                </div>

                {/* Visibility & Currency */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl border border-border bg-surface2/40">
                  <div className="space-y-2.5">
                    <label className="flex items-center justify-between gap-2 cursor-pointer">
                      <span className="text-text font-semibold">Show Payment Section Publicly</span>
                      <input
                        type="checkbox"
                        checked={paymentDetails.enabled !== false}
                        onChange={(e) => updatePayment({ enabled: e.target.checked })}
                        className="w-4 h-4 accent-amber"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2 cursor-pointer text-[11px] text-muted">
                      <span>Show UPI & QR Code</span>
                      <input
                        type="checkbox"
                        checked={paymentDetails.showUpiDetails !== false}
                        onChange={(e) => updatePayment({ showUpiDetails: e.target.checked })}
                        className="w-4 h-4 accent-cyan"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2 cursor-pointer text-[11px] text-muted">
                      <span>Show Bank Transfer Details</span>
                      <input
                        type="checkbox"
                        checked={paymentDetails.showBankDetails !== false}
                        onChange={(e) => updatePayment({ showBankDetails: e.target.checked })}
                        className="w-4 h-4 accent-cyan"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2 cursor-pointer text-[11px] text-muted">
                      <span>Show Direct Payment Link</span>
                      <input
                        type="checkbox"
                        checked={paymentDetails.showPaymentLink !== false}
                        onChange={(e) => updatePayment({ showPaymentLink: e.target.checked })}
                        className="w-4 h-4 accent-cyan"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-3 content-start">
                    <div>
                      <label className="block text-cyan mb-1">CURRENCY CODE</label>
                      <input
                        type="text"
                        value={paymentDetails.currencyCode || 'INR'}
                        onChange={(e) => updatePayment({ currencyCode: e.target.value.toUpperCase() })}
                        placeholder="INR"
                        className="w-full px-3 py-2 rounded bg-ink border border-border text-text"
                      />
                    </div>
                    <div>
                      <label className="block text-cyan mb-1">SYMBOL</label>
                      <input
                        type="text"
                        value={paymentDetails.currencySymbol || '₹'}
                        onChange={(e) => updatePayment({ currencySymbol: e.target.value })}
                        placeholder="₹"
                        className="w-full px-3 py-2 rounded bg-ink border border-border text-amber font-bold"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-cyan mb-1">BILLING / INVOICE EMAIL</label>
                      <input
                        type="email"
                        value={paymentDetails.billingEmail || ''}
                        onChange={(e) => updatePayment({ billingEmail: e.target.value })}
                        placeholder="billing@syntaxstudio.dev"
                        className="w-full px-3 py-2 rounded bg-ink border border-border text-text"
                      />
                    </div>
                  </div>
                </div>

                {/* UPI & QR Code */}
                <div className="p-4 rounded-xl border border-border bg-surface2/40 space-y-4">
                  <p className="text-amber font-bold">// UPI & QR CODE PAYMENT</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-cyan mb-1">UPI ID (VPA)</label>
                      <input
                        type="text"
                        value={paymentDetails.upiId || ''}
                        onChange={(e) => updatePayment({ upiId: e.target.value })}
                        placeholder="e.g. syntaxstudio@okicici"
                        className="w-full px-3 py-2 rounded bg-ink border border-border text-text"
                      />
                    </div>
                    <div>
                      <label className="block text-cyan mb-1">UPI MERCHANT / PAYEE NAME</label>
                      <input
                        type="text"
                        value={paymentDetails.upiMerchantName || ''}
                        onChange={(e) => updatePayment({ upiMerchantName: e.target.value })}
                        placeholder="Syntax Studio"
                        className="w-full px-3 py-2 rounded bg-ink border border-border text-text"
                      />
                    </div>
                  </div>
                  <div className="p-3 rounded-xl border border-border bg-surface">
                    <ImageUploader
                      label="PAYMENT QR CODE IMAGE (IMAGEKIT UPLOAD)"
                      currentImageUrl={paymentDetails.qrCodeImage}
                      folder="/syntax-studio/payments"
                      token={token}
                      onUploadComplete={(url) => {
                        updatePayment({ qrCodeImage: url });
                        if (showToast) showToast('Payment QR code uploaded!');
                      }}
                    />
                    <input
                      type="text"
                      placeholder="Or paste QR code image URL"
                      value={paymentDetails.qrCodeImage || ''}
                      onChange={(e) => updatePayment({ qrCodeImage: e.target.value })}
                      className="w-full mt-2 px-3 py-1.5 rounded bg-surface2 border border-border text-text text-[11px]"
                    />
                  </div>
                </div>

                {/* Bank Account & Payment Link */}
                <div className="p-4 rounded-xl border border-border bg-surface2/40 space-y-4">
                  <p className="text-amber font-bold">// BANK TRANSFER & GATEWAY LINK</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-cyan mb-1">ACCOUNT HOLDER NAME</label>
                      <input
                        type="text"
                        value={paymentDetails.accountHolderName || ''}
                        onChange={(e) => updatePayment({ accountHolderName: e.target.value })}
                        placeholder="e.g. Syntax Studio / Akshat Gupta"
                        className="w-full px-3 py-2 rounded bg-ink border border-border text-text"
                      />
                    </div>
                    <div>
                      <label className="block text-cyan mb-1">BANK NAME</label>
                      <input
                        type="text"
                        value={paymentDetails.bankName || ''}
                        onChange={(e) => updatePayment({ bankName: e.target.value })}
                        placeholder="e.g. HDFC Bank / ICICI Bank"
                        className="w-full px-3 py-2 rounded bg-ink border border-border text-text"
                      />
                    </div>
                    <div>
                      <label className="block text-cyan mb-1">ACCOUNT NUMBER</label>
                      <input
                        type="text"
                        value={paymentDetails.accountNumber || ''}
                        onChange={(e) => updatePayment({ accountNumber: e.target.value })}
                        placeholder="e.g. 50100XXXXXXXXX"
                        className="w-full px-3 py-2 rounded bg-ink border border-border text-text"
                      />
                    </div>
                    <div>
                      <label className="block text-cyan mb-1">IFSC CODE</label>
                      <input
                        type="text"
                        value={paymentDetails.ifscCode || ''}
                        onChange={(e) => updatePayment({ ifscCode: e.target.value.toUpperCase() })}
                        placeholder="e.g. HDFC0001234"
                        className="w-full px-3 py-2 rounded bg-ink border border-border text-text uppercase"
                      />
                    </div>
                    <div>
                      <label className="block text-cyan mb-1">BRANCH NAME</label>
                      <input
                        type="text"
                        value={paymentDetails.branchName || ''}
                        onChange={(e) => updatePayment({ branchName: e.target.value })}
                        placeholder="e.g. Noida Sector 62"
                        className="w-full px-3 py-2 rounded bg-ink border border-border text-text"
                      />
                    </div>
                    <div>
                      <label className="block text-cyan mb-1">SWIFT / BIC CODE (INTERNATIONAL)</label>
                      <input
                        type="text"
                        value={paymentDetails.swiftCode || ''}
                        onChange={(e) => updatePayment({ swiftCode: e.target.value.toUpperCase() })}
                        placeholder="e.g. HDFCINBB"
                        className="w-full px-3 py-2 rounded bg-ink border border-border text-text uppercase"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-cyan mb-1">RAZORPAY / STRIPE / DIRECT PAYMENT LINK URL</label>
                    <input
                      type="text"
                      value={paymentDetails.paymentLink || ''}
                      onChange={(e) => updatePayment({ paymentLink: e.target.value })}
                      placeholder="https://rzp.io/l/syntax-studio"
                      className="w-full px-3 py-2 rounded bg-ink border border-border text-text"
                    />
                  </div>
                </div>

                {/* GST / Tax & Advance */}
                <div className="p-4 rounded-xl border border-border bg-surface2/40 space-y-4">
                  <p className="text-amber font-bold">// TAX (GST) & KICKOFF ADVANCE</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                    <label className="flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(paymentDetails.gstEnabled)}
                        onChange={(e) => updatePayment({ gstEnabled: e.target.checked })}
                        className="w-4 h-4 accent-amber"
                      />
                      <span className="text-text font-semibold">Apply GST in Estimator</span>
                    </label>
                    <div>
                      <label className="block text-cyan mb-1">GST PERCENTAGE (%)</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={paymentDetails.gstPercentage ?? 18}
                        onChange={(e) => updatePayment({ gstPercentage: Number(e.target.value) || 0 })}
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text"
                      />
                    </div>
                    <div>
                      <label className="block text-cyan mb-1">GSTIN / TAX ID</label>
                      <input
                        type="text"
                        value={paymentDetails.gstNumber || ''}
                        onChange={(e) => updatePayment({ gstNumber: e.target.value.toUpperCase() })}
                        placeholder="Optional GSTIN"
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text uppercase"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-cyan mb-1">KICKOFF ADVANCE DEPOSIT (%)</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={paymentDetails.advancePercentage ?? 40}
                        onChange={(e) => updatePayment({ advancePercentage: Number(e.target.value) || 0 })}
                        className="w-full px-3 py-1.5 rounded bg-ink border border-amber/40 text-amber font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-cyan mb-1">ACCEPTED METHODS (comma-separated)</label>
                      <input
                        type="text"
                        value={(paymentDetails.acceptedMethods || []).join(', ')}
                        onChange={(e) =>
                          updatePayment({
                            acceptedMethods: e.target.value.split(',').map((s) => s.trim()).filter(Boolean)
                          })
                        }
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text"
                      />
                    </div>
                  </div>
                </div>

                {/* Milestone Breakdown */}
                <div className="p-4 rounded-xl border border-border bg-surface2/40 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-amber font-bold">// MILESTONE PAYMENT SCHEDULE</p>
                      <p className="text-[11px] text-muted">
                        Total:{' '}
                        <span
                          className={
                            paymentDetails.milestoneBreakdown.reduce((s, m) => s + (Number(m.percentage) || 0), 0) === 100
                              ? 'text-green font-bold'
                              : 'text-red font-bold'
                          }
                        >
                          {paymentDetails.milestoneBreakdown.reduce((s, m) => s + (Number(m.percentage) || 0), 0)}%
                        </span>{' '}
                        (recommended 100%)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updatePayment({
                          milestoneBreakdown: [
                            ...paymentDetails.milestoneBreakdown,
                            { label: 'New Milestone', percentage: 0, note: 'Milestone deliverable' }
                          ]
                        })
                      }
                      className="px-3 py-1.5 rounded-lg bg-cyan/10 border border-cyan/40 text-cyan text-xs font-semibold hover:bg-cyan/20 flex items-center gap-1"
                    >
                      <Plus size={13} />
                      <span>add_milestone()</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {paymentDetails.milestoneBreakdown.map((ms, idx) => (
                      <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 rounded-lg bg-ink border border-border">
                        <input
                          type="text"
                          value={ms.label || ''}
                          placeholder="Milestone name"
                          onChange={(e) => {
                            const next = [...paymentDetails.milestoneBreakdown];
                            next[idx] = { ...next[idx], label: e.target.value };
                            updatePayment({ milestoneBreakdown: next });
                          }}
                          className="sm:col-span-4 px-2.5 py-1.5 rounded bg-surface2 border border-border text-text"
                        />
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={ms.percentage ?? 0}
                          onChange={(e) => {
                            const next = [...paymentDetails.milestoneBreakdown];
                            next[idx] = { ...next[idx], percentage: Number(e.target.value) || 0 };
                            updatePayment({ milestoneBreakdown: next });
                          }}
                          className="sm:col-span-2 px-2.5 py-1.5 rounded bg-surface2 border border-amber/40 text-amber font-bold text-center"
                        />
                        <input
                          type="text"
                          value={ms.note || ''}
                          placeholder="Payment trigger note"
                          onChange={(e) => {
                            const next = [...paymentDetails.milestoneBreakdown];
                            next[idx] = { ...next[idx], note: e.target.value };
                            updatePayment({ milestoneBreakdown: next });
                          }}
                          className="sm:col-span-5 px-2.5 py-1.5 rounded bg-surface2 border border-border text-muted"
                        />
                        <div className="sm:col-span-1 flex justify-end">
                          <button
                            type="button"
                            onClick={() => {
                              const next = paymentDetails.milestoneBreakdown.filter((_, i) => i !== idx);
                              updatePayment({ milestoneBreakdown: next });
                            }}
                            className="p-1 text-red hover:bg-red/10 rounded"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div>
                    <label className="block text-cyan mb-1">PAYMENT NOTES / INVOICE POLICY</label>
                    <textarea
                      rows={2}
                      value={paymentDetails.paymentNotes || ''}
                      onChange={(e) => updatePayment({ paymentNotes: e.target.value })}
                      className="w-full px-3 py-2 rounded bg-ink border border-border text-text resize-none"
                    ></textarea>
                  </div>
                </div>

                {/* Contact Form Budget & Timeline Ranges */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl border border-border bg-surface2/40">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-cyan font-bold">CONTACT BUDGET RANGES</label>
                      <button
                        type="button"
                        onClick={() =>
                          updateSetting('budgetRanges', [
                            ...(settings.budgetRanges || []),
                            '₹20,000 – ₹40,000'
                          ])
                        }
                        className="text-[11px] text-amber hover:underline flex items-center gap-1"
                      >
                        <Plus size={12} /> Add
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      {(settings.budgetRanges || []).map((br, idx) => (
                        <div key={idx} className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={br}
                            onChange={(e) => {
                              const next = [...(settings.budgetRanges || [])];
                              next[idx] = e.target.value;
                              updateSetting('budgetRanges', next);
                            }}
                            className="flex-1 px-2.5 py-1.5 rounded bg-ink border border-border text-text text-xs"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateSetting(
                                'budgetRanges',
                                (settings.budgetRanges || []).filter((_, i) => i !== idx)
                              )
                            }
                            className="p-1 text-red hover:bg-red/10 rounded"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-cyan font-bold">CONTACT TIMELINE RANGES</label>
                      <button
                        type="button"
                        onClick={() =>
                          updateSetting('timelineRanges', [
                            ...(settings.timelineRanges || []),
                            '2 – 4 Weeks'
                          ])
                        }
                        className="text-[11px] text-amber hover:underline flex items-center gap-1"
                      >
                        <Plus size={12} /> Add
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      {(settings.timelineRanges || []).map((tr, idx) => (
                        <div key={idx} className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={tr}
                            onChange={(e) => {
                              const next = [...(settings.timelineRanges || [])];
                              next[idx] = e.target.value;
                              updateSetting('timelineRanges', next);
                            }}
                            className="flex-1 px-2.5 py-1.5 rounded bg-ink border border-border text-text text-xs"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateSetting(
                                'timelineRanges',
                                (settings.timelineRanges || []).filter((_, i) => i !== idx)
                              )
                            }
                            className="p-1 text-red hover:bg-red/10 rounded"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 2. SUB-SETTING: CAPABILITIES */}
            {activeSubTab === 'capabilities' && (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="font-display font-bold text-text text-sm">
                      Capabilities Section Headers & Order
                    </h4>
                    <p className="text-[11px] text-muted">
                      Configure section headers and manage capability cards.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const newCap = {
                        id: `cap_${Date.now()}`,
                        title: 'New Engineering Capability',
                        desc: 'Description of technical capability...',
                        priority: (settings.capabilities?.length || 0) + 1
                      };
                      updateSetting('capabilities', [...(settings.capabilities || []), newCap]);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-cyan/10 border border-cyan/40 text-cyan text-xs font-mono font-semibold hover:bg-cyan/20 transition-all flex items-center gap-1.5 shrink-0 self-start sm:self-auto"
                  >
                    <Plus size={13} />
                    <span>add_capability()</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-cyan mb-1.5">SECTION BADGE</label>
                    <input
                      type="text"
                      value={settings.capabilitiesBadge || '// Capabilities'}
                      onChange={(e) => updateSetting('capabilitiesBadge', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-surface2 border border-border text-text font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-cyan mb-1.5">SECTION TITLE</label>
                    <input
                      type="text"
                      value={settings.capabilitiesTitle || ''}
                      onChange={(e) => updateSetting('capabilitiesTitle', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-surface2 border border-border text-text font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-cyan mb-1.5">SECTION SUBTITLE</label>
                  <textarea
                    rows={2}
                    value={settings.capabilitiesSubtitle || ''}
                    onChange={(e) => updateSetting('capabilitiesSubtitle', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-surface2 border border-border text-text font-mono resize-none"
                  ></textarea>
                </div>

                <div className="space-y-3 pt-2">
                  <div className="flex justify-between items-center">
                    <label className="block text-cyan">
                      CAPABILITY CARDS ({settings.capabilities?.length || 0} TOTAL)
                    </label>
                    <span className="text-[11px] text-muted">Lower priority number = appears earlier</span>
                  </div>

                  {(settings.capabilities || []).map((cap, idx) => (
                    <div key={cap.id || idx} className="p-4 rounded-xl border border-border bg-surface2/60 space-y-3">
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-amber font-mono font-bold text-xs">Priority:</span>
                          <input
                            type="number"
                            min="1"
                            max="99"
                            value={cap.priority ?? idx + 1}
                            onChange={(e) => {
                              const newCaps = [...(settings.capabilities || [])];
                              newCaps[idx] = { ...newCaps[idx], priority: parseInt(e.target.value, 10) || 1 };
                              updateSetting('capabilities', newCaps);
                            }}
                            className="w-16 px-2 py-1 rounded bg-ink border border-border text-amber font-mono font-bold text-xs text-center"
                          />
                        </div>
                        <input
                          type="text"
                          value={cap.title || ''}
                          onChange={(e) => {
                            const newCaps = [...(settings.capabilities || [])];
                            newCaps[idx] = { ...newCaps[idx], title: e.target.value };
                            updateSetting('capabilities', newCaps);
                          }}
                          className="flex-1 px-3 py-1.5 rounded bg-ink border border-border text-text font-mono font-semibold text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const newCaps = (settings.capabilities || []).filter((_, i) => i !== idx);
                            updateSetting('capabilities', newCaps);
                          }}
                          className="p-1.5 rounded text-red hover:bg-red/10 transition-colors"
                          title="Delete capability"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>

                      <textarea
                        rows={2}
                        value={cap.desc || ''}
                        onChange={(e) => {
                          const newCaps = [...(settings.capabilities || [])];
                          newCaps[idx] = { ...newCaps[idx], desc: e.target.value };
                          updateSetting('capabilities', newCaps);
                        }}
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-muted font-mono text-xs resize-none"
                      ></textarea>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 3. SUB-SETTING: BRANDING & ACADEMIC */}
            {activeSubTab === 'branding' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-cyan mb-1.5">PRIMARY STACK (ABOUT BOX)</label>
                    <input
                      type="text"
                      value={settings.primaryStack || ''}
                      onChange={(e) => updateSetting('primaryStack', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-surface2 border border-border text-text font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-cyan mb-1.5">ACADEMIC CENTERS (ABOUT BOX)</label>
                    <input
                      type="text"
                      value={settings.academicCenters || ''}
                      onChange={(e) => updateSetting('academicCenters', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-surface2 border border-border text-text font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-cyan mb-1.5">FOOTER TECH STACK TAGLINE</label>
                    <input
                      type="text"
                      value={settings.footerTechStack || ''}
                      onChange={(e) => updateSetting('footerTechStack', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-surface2 border border-border text-text font-mono"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 4. SUB-SETTING: HOMEPAGE SECTIONS */}
            {activeSubTab === 'homepage' && (
              <div className="space-y-4">
                {/* Featured Projects */}
                <div className="p-4 rounded-xl border border-border bg-surface2/40 space-y-3">
                  <p className="text-amber font-bold">// FEATURED PROJECTS SECTION</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-cyan mb-1">SECTION BADGE</label>
                      <input
                        type="text"
                        value={settings.featuredProjectsBadge || ''}
                        onChange={(e) => updateSetting('featuredProjectsBadge', e.target.value)}
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-cyan mb-1">SECTION TITLE</label>
                      <input
                        type="text"
                        value={settings.featuredProjectsTitle || ''}
                        onChange={(e) => updateSetting('featuredProjectsTitle', e.target.value)}
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text font-mono"
                      />
                    </div>
                  </div>
                </div>

                {/* Services Section */}
                <div className="p-4 rounded-xl border border-border bg-surface2/40 space-y-3">
                  <p className="text-amber font-bold">// SERVICES PREVIEW SECTION</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-cyan mb-1">SECTION BADGE</label>
                      <input
                        type="text"
                        value={settings.servicesSectionBadge || ''}
                        onChange={(e) => updateSetting('servicesSectionBadge', e.target.value)}
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-cyan mb-1">SECTION TITLE</label>
                      <input
                        type="text"
                        value={settings.servicesSectionTitle || ''}
                        onChange={(e) => updateSetting('servicesSectionTitle', e.target.value)}
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text font-mono"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-cyan mb-1">SECTION SUBTITLE</label>
                    <textarea
                      rows={2}
                      value={settings.servicesSectionSubtitle || ''}
                      onChange={(e) => updateSetting('servicesSectionSubtitle', e.target.value)}
                      className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text font-mono resize-none"
                    ></textarea>
                  </div>
                </div>

                {/* Team Section */}
                <div className="p-4 rounded-xl border border-border bg-surface2/40 space-y-3">
                  <p className="text-amber font-bold">// TEAM PREVIEW SECTION</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-cyan mb-1">SECTION BADGE</label>
                      <input
                        type="text"
                        value={settings.teamSectionBadge || ''}
                        onChange={(e) => updateSetting('teamSectionBadge', e.target.value)}
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-cyan mb-1">SECTION TITLE</label>
                      <input
                        type="text"
                        value={settings.teamSectionTitle || ''}
                        onChange={(e) => updateSetting('teamSectionTitle', e.target.value)}
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text font-mono"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-cyan mb-1">SECTION SUBTITLE</label>
                    <textarea
                      rows={2}
                      value={settings.teamSectionSubtitle || ''}
                      onChange={(e) => updateSetting('teamSectionSubtitle', e.target.value)}
                      className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text font-mono resize-none"
                    ></textarea>
                  </div>
                </div>

                {/* Technology Arsenal */}
                <div className="p-4 rounded-xl border border-border bg-surface2/40 space-y-3">
                  <p className="text-amber font-bold">// TECHNOLOGY ARSENAL SECTION</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-cyan mb-1">SECTION BADGE</label>
                      <input
                        type="text"
                        value={settings.techSectionBadge || ''}
                        onChange={(e) => updateSetting('techSectionBadge', e.target.value)}
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-cyan mb-1">SECTION TITLE</label>
                      <input
                        type="text"
                        value={settings.techSectionTitle || ''}
                        onChange={(e) => updateSetting('techSectionTitle', e.target.value)}
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text font-mono"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-cyan mb-1">SECTION SUBTITLE</label>
                    <textarea
                      rows={2}
                      value={settings.techSectionSubtitle || ''}
                      onChange={(e) => updateSetting('techSectionSubtitle', e.target.value)}
                      className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text font-mono resize-none"
                    ></textarea>
                  </div>
                </div>

                {/* Testimonials */}
                <div className="p-4 rounded-xl border border-border bg-surface2/40 space-y-3">
                  <p className="text-amber font-bold">// TESTIMONIALS SECTION</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-cyan mb-1">SECTION BADGE</label>
                      <input
                        type="text"
                        value={settings.testimonialsSectionBadge || ''}
                        onChange={(e) => updateSetting('testimonialsSectionBadge', e.target.value)}
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-cyan mb-1">SECTION TITLE</label>
                      <input
                        type="text"
                        value={settings.testimonialsSectionTitle || ''}
                        onChange={(e) => updateSetting('testimonialsSectionTitle', e.target.value)}
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text font-mono"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-cyan mb-1">SECTION SUBTITLE</label>
                    <textarea
                      rows={2}
                      value={settings.testimonialsSectionSubtitle || ''}
                      onChange={(e) => updateSetting('testimonialsSectionSubtitle', e.target.value)}
                      className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text font-mono resize-none"
                    ></textarea>
                  </div>
                </div>
              </div>
            )}

            {/* 5. SUB-SETTING: SUBPAGES HEADERS */}
            {activeSubTab === 'subpages' && (
              <div className="space-y-4">
                {/* About Page */}
                <div className="p-4 rounded-xl border border-border bg-surface2/40 space-y-3">
                  <p className="text-amber font-bold">// ABOUT PAGE CUSTOMIZATION</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-cyan mb-1">PAGE BADGE</label>
                      <input
                        type="text"
                        value={settings.aboutBadge || ''}
                        onChange={(e) => updateSetting('aboutBadge', e.target.value)}
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-cyan mb-1">STORY TITLE</label>
                      <input
                        type="text"
                        value={settings.aboutStoryTitle || ''}
                        onChange={(e) => updateSetting('aboutStoryTitle', e.target.value)}
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-cyan mb-1">PRINCIPLES BADGE</label>
                      <input
                        type="text"
                        value={settings.principlesBadge || ''}
                        onChange={(e) => updateSetting('principlesBadge', e.target.value)}
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-cyan mb-1">PRINCIPLES TITLE</label>
                      <input
                        type="text"
                        value={settings.principlesTitle || ''}
                        onChange={(e) => updateSetting('principlesTitle', e.target.value)}
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-cyan mb-1">MEET FOUNDERS TITLE</label>
                      <input
                        type="text"
                        value={settings.meetFoundersTitle || ''}
                        onChange={(e) => updateSetting('meetFoundersTitle', e.target.value)}
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-cyan mb-1">MEET FOUNDERS SUBTITLE</label>
                      <input
                        type="text"
                        value={settings.meetFoundersSubtitle || ''}
                        onChange={(e) => updateSetting('meetFoundersSubtitle', e.target.value)}
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text font-mono"
                      />
                    </div>
                  </div>
                </div>

                {/* Services Page */}
                <div className="p-4 rounded-xl border border-border bg-surface2/40 space-y-3">
                  <p className="text-amber font-bold">// SERVICES PAGE CUSTOMIZATION</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-cyan mb-1">PAGE BADGE</label>
                      <input
                        type="text"
                        value={settings.servicesPageBadge || ''}
                        onChange={(e) => updateSetting('servicesPageBadge', e.target.value)}
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-cyan mb-1">PAGE TITLE</label>
                      <input
                        type="text"
                        value={settings.servicesPageTitle || ''}
                        onChange={(e) => updateSetting('servicesPageTitle', e.target.value)}
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text font-mono"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-cyan mb-1">PAGE SUBTITLE</label>
                    <textarea
                      rows={2}
                      value={settings.servicesPageSubtitle || ''}
                      onChange={(e) => updateSetting('servicesPageSubtitle', e.target.value)}
                      className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text font-mono resize-none"
                    ></textarea>
                  </div>
                </div>

                {/* Team Page */}
                <div className="p-4 rounded-xl border border-border bg-surface2/40 space-y-3">
                  <p className="text-amber font-bold">// TEAM PAGE CUSTOMIZATION</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-cyan mb-1">PAGE BADGE</label>
                      <input
                        type="text"
                        value={settings.teamPageBadge || ''}
                        onChange={(e) => updateSetting('teamPageBadge', e.target.value)}
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-cyan mb-1">PAGE TITLE</label>
                      <input
                        type="text"
                        value={settings.teamPageTitle || ''}
                        onChange={(e) => updateSetting('teamPageTitle', e.target.value)}
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-cyan mb-1">ADVANTAGE SECTION BADGE</label>
                      <input
                        type="text"
                        value={settings.advantageBadge || ''}
                        onChange={(e) => updateSetting('advantageBadge', e.target.value)}
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-cyan mb-1">ADVANTAGE SECTION TITLE</label>
                      <input
                        type="text"
                        value={settings.advantageTitle || ''}
                        onChange={(e) => updateSetting('advantageTitle', e.target.value)}
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text font-mono"
                      />
                    </div>
                  </div>
                </div>

                {/* Contact Page */}
                <div className="p-4 rounded-xl border border-border bg-surface2/40 space-y-3">
                  <p className="text-amber font-bold">// CONTACT PAGE CUSTOMIZATION</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-cyan mb-1">PAGE BADGE</label>
                      <input
                        type="text"
                        value={settings.contactBadge || ''}
                        onChange={(e) => updateSetting('contactBadge', e.target.value)}
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-cyan mb-1">PAGE TITLE</label>
                      <input
                        type="text"
                        value={settings.contactTitle || ''}
                        onChange={(e) => updateSetting('contactTitle', e.target.value)}
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-cyan mb-1">FORM TITLE</label>
                      <input
                        type="text"
                        value={settings.contactFormTitle || ''}
                        onChange={(e) => updateSetting('contactFormTitle', e.target.value)}
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-cyan mb-1">COMMITMENTS BOX BADGE</label>
                      <input
                        type="text"
                        value={settings.commitmentsBadge || ''}
                        onChange={(e) => updateSetting('commitmentsBadge', e.target.value)}
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text font-mono"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-cyan mb-1">PAGE SUBTITLE</label>
                    <textarea
                      rows={2}
                      value={settings.contactSubtitle || ''}
                      onChange={(e) => updateSetting('contactSubtitle', e.target.value)}
                      className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text font-mono resize-none"
                    ></textarea>
                  </div>
                </div>
              </div>
            )}

            {/* 6. SUB-SETTING: COMMITMENTS */}
            {activeSubTab === 'commitments' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-display font-bold text-text text-sm">
                      Studio Commitments (Contact Page Sidebar)
                    </h4>
                    <p className="text-[11px] text-muted">
                      Guarantees displayed in the inquiry panel.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      updateSetting('commitments', [
                        ...(settings.commitments || []),
                        'New client service guarantee'
                      ]);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-amber/10 border border-amber/40 text-amber text-xs font-mono font-semibold hover:bg-amber/20 transition-all flex items-center gap-1.5"
                  >
                    <Plus size={13} />
                    <span>add_commitment()</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {(settings.commitments || []).map((comm, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={typeof comm === 'string' ? comm : comm.text || ''}
                        onChange={(e) => {
                          const newComm = [...(settings.commitments || [])];
                          newComm[idx] = e.target.value;
                          updateSetting('commitments', newComm);
                        }}
                        className="flex-1 px-3 py-2 rounded-lg bg-surface2 border border-border text-text font-mono text-xs focus:border-amber"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const newComm = (settings.commitments || []).filter((_, i) => i !== idx);
                          updateSetting('commitments', newComm);
                        }}
                        className="p-2 rounded-lg text-red hover:bg-red/10 transition-colors"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 7. SUB-SETTING: PRINCIPLES & VALUES */}
            {activeSubTab === 'principles' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-display font-bold text-text text-sm">
                      Core Studio Values / Principles (About Page)
                    </h4>
                    <p className="text-[11px] text-muted">
                      Four pillars of engineering discipline displayed on /about.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      updateSetting('values', [
                        ...(settings.values || []),
                        { title: 'New Core Principle', desc: 'Description of studio standard...' }
                      ]);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-cyan/10 border border-cyan/40 text-cyan text-xs font-mono font-semibold hover:bg-cyan/20 transition-all flex items-center gap-1.5"
                  >
                    <Plus size={13} />
                    <span>add_principle()</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {(settings.values || []).map((val, idx) => (
                    <div key={idx} className="p-4 rounded-xl border border-border bg-surface2/50 space-y-2.5">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={val.title || ''}
                          onChange={(e) => {
                            const newVals = [...(settings.values || [])];
                            newVals[idx] = { ...newVals[idx], title: e.target.value };
                            updateSetting('values', newVals);
                          }}
                          className="flex-1 px-3 py-1.5 rounded bg-ink border border-border text-text font-mono font-bold text-xs focus:border-amber"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const newVals = (settings.values || []).filter((_, i) => i !== idx);
                            updateSetting('values', newVals);
                          }}
                          className="p-1.5 rounded text-red hover:bg-red/10 transition-colors"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={val.desc || ''}
                        onChange={(e) => {
                          const newVals = [...(settings.values || [])];
                          newVals[idx] = { ...newVals[idx], desc: e.target.value };
                          updateSetting('values', newVals);
                        }}
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-muted font-mono text-xs resize-none focus:border-amber"
                      ></textarea>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 8. SUB-SETTING: ADVANTAGES */}
            {activeSubTab === 'advantages' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-display font-bold text-text text-sm">
                      Founder Advantages (Team Page)
                    </h4>
                    <p className="text-[11px] text-muted">
                      "Why Working Directly With Founders Wins" cards on /team.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      updateSetting('advantages', [
                        ...(settings.advantages || []),
                        { title: 'New Studio Advantage', desc: 'Why working with us is superior...' }
                      ]);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-amber/10 border border-amber/40 text-amber text-xs font-mono font-semibold hover:bg-amber/20 transition-all flex items-center gap-1.5"
                  >
                    <Plus size={13} />
                    <span>add_advantage()</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {(settings.advantages || []).map((adv, idx) => (
                    <div key={idx} className="p-4 rounded-xl border border-border bg-surface2/50 space-y-2.5">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={adv.title || ''}
                          onChange={(e) => {
                            const newAdvs = [...(settings.advantages || [])];
                            newAdvs[idx] = { ...newAdvs[idx], title: e.target.value };
                            updateSetting('advantages', newAdvs);
                          }}
                          className="flex-1 px-3 py-1.5 rounded bg-ink border border-border text-text font-mono font-bold text-xs focus:border-amber"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const newAdvs = (settings.advantages || []).filter((_, i) => i !== idx);
                            updateSetting('advantages', newAdvs);
                          }}
                          className="p-1.5 rounded text-red hover:bg-red/10 transition-colors"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={adv.desc || ''}
                        onChange={(e) => {
                          const newAdvs = [...(settings.advantages || [])];
                          newAdvs[idx] = { ...newAdvs[idx], desc: e.target.value };
                          updateSetting('advantages', newAdvs);
                        }}
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-muted font-mono text-xs resize-none focus:border-amber"
                      ></textarea>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 9. SUB-SETTING: FAQS */}
            {activeSubTab === 'faqs' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-display font-bold text-text text-sm">
                      Frequently Asked Questions (Services Page)
                    </h4>
                    <p className="text-[11px] text-muted">
                      Client Q&A displayed on /services.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      updateSetting('faqs', [
                        ...(settings.faqs || []),
                        { q: 'New Frequently Asked Question?', a: 'Detailed answer from the engineering team.' }
                      ]);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-cyan/10 border border-cyan/40 text-cyan text-xs font-mono font-semibold hover:bg-cyan/20 transition-all flex items-center gap-1.5"
                  >
                    <Plus size={13} />
                    <span>add_faq()</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {(settings.faqs || []).map((faq, idx) => (
                    <div key={idx} className="p-4 rounded-xl border border-border bg-surface2/50 space-y-2.5">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={faq.q || ''}
                          onChange={(e) => {
                            const newFaqs = [...(settings.faqs || [])];
                            newFaqs[idx] = { ...newFaqs[idx], q: e.target.value };
                            updateSetting('faqs', newFaqs);
                          }}
                          className="flex-1 px-3 py-1.5 rounded bg-ink border border-border text-text font-mono font-bold text-xs focus:border-amber"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const newFaqs = (settings.faqs || []).filter((_, i) => i !== idx);
                            updateSetting('faqs', newFaqs);
                          }}
                          className="p-1.5 rounded text-red hover:bg-red/10 transition-colors"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={faq.a || ''}
                        onChange={(e) => {
                          const newFaqs = [...(settings.faqs || [])];
                          newFaqs[idx] = { ...newFaqs[idx], a: e.target.value };
                          updateSetting('faqs', newFaqs);
                        }}
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-muted font-mono text-xs resize-none focus:border-amber"
                      ></textarea>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 10. SUB-SETTING: PROMO CODES & DISCOUNT OFFERS */}
            {activeSubTab === 'discounts' && (
              <div className="space-y-6">
                <div className="p-4 rounded-xl bg-amber/10 border border-amber/30 space-y-1">
                  <div className="flex items-center gap-2 text-amber font-bold">
                    <Tag size={16} />
                    <span>Project Inquiry Promo & Discount Configuration</span>
                  </div>
                  <p className="text-[11px] text-muted leading-relaxed">
                    Configure the active promo code accepted on the Project Inquiry Form. When clients enter this code, they receive the designated percentage discount on their inquiry.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Promo Code String */}
                  <div>
                    <label className="block text-muted text-[11px] uppercase tracking-wider mb-1">
                      Active Promo Code (Case-Insensitive) *
                    </label>
                    <input
                      type="text"
                      value={settings.promoCode ?? 'syntaxStudio'}
                      onChange={(e) => updateSetting('promoCode', e.target.value.trim())}
                      className="w-full px-3 py-2 rounded bg-surface2 border border-border text-amber font-mono font-bold text-sm focus:border-amber"
                    />
                    <p className="text-[10px] text-muted mt-1">Default code: syntaxStudio</p>
                  </div>

                  {/* Discount Percentage */}
                  <div>
                    <label className="block text-muted text-[11px] uppercase tracking-wider mb-1">
                      Discount Percentage (%) *
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="1"
                        max="100"
                        value={settings.discountPercentage ?? 10}
                        onChange={(e) => updateSetting('discountPercentage', parseInt(e.target.value, 10) || 0)}
                        className="w-full px-3 py-2 rounded bg-surface2 border border-border text-cyan font-mono font-bold text-sm focus:border-amber"
                      />
                      <span className="text-cyan font-bold text-base">%</span>
                    </div>
                    <p className="text-[10px] text-muted mt-1">Default discount: 10%</p>
                  </div>
                </div>

                {/* Discount Offer Title / Description */}
                <div>
                  <label className="block text-muted text-[11px] uppercase tracking-wider mb-1">
                    Offer Badge / Discount Label
                  </label>
                  <input
                    type="text"
                    value={settings.discountLabel ?? '10% Special Studio Discount'}
                    onChange={(e) => updateSetting('discountLabel', e.target.value)}
                    className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text font-mono text-xs focus:border-amber"
                  />
                </div>

                {/* Offer Explanation / Terms */}
                <div>
                  <label className="block text-muted text-[11px] uppercase tracking-wider mb-1">
                    Promotional Terms / Description
                  </label>
                  <textarea
                    rows={2}
                    value={settings.promoDescription ?? 'Enter code syntaxStudio to apply a 10% courtesy discount across our engineering & architecture quote.'}
                    onChange={(e) => updateSetting('promoDescription', e.target.value)}
                    className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text font-mono text-xs resize-none focus:border-amber"
                  ></textarea>
                </div>

                {/* Active Status Toggle */}
                <div className="flex items-center justify-between p-4 rounded-xl border border-border bg-surface2/40">
                  <div>
                    <p className="font-semibold text-text text-xs">Enable Promo Code on Inquiry Form</p>
                    <p className="text-[11px] text-muted">
                      When enabled, clients can enter this code in the Project Inquiry form to apply the discount.
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.promoActive !== false}
                      onChange={(e) => updateSetting('promoActive', e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-surface peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-ink after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-muted peer-checked:after:bg-ink after:border-border after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber border border-border"></div>
                  </label>
                </div>
              </div>
            )}

            {/* 10B. SUB-SETTING: UNLOCKABLE BLUEPRINT & PAGE METRICS */}
            {activeSubTab === 'cro' && (() => {
              const unlock = settings.unlockableCaseStudy || {
                enabled: true,
                badge: 'Premium Case Study',
                headline: 'How we scaled a SaaS platform to 100k+ active users in 3 months.',
                description: '',
                highlights: [],
                ctaText: 'Reveal Case Study',
                unlockedTitle: 'Blueprint Unlocked',
                unlockedDescription: '',
                blueprintUrl: ''
              };
              const updateUnlock = (patch) =>
                updateSetting('unlockableCaseStudy', { ...unlock, ...patch });

              return (
                <div className="space-y-6">
                  <div className="p-4 rounded-xl border border-cyan/30 bg-cyan/10 space-y-1">
                    <div className="flex items-center gap-2 text-cyan font-bold">
                      <Sparkles size={16} />
                      <span>Unlockable Blueprint &amp; Dynamic Page Metrics</span>
                    </div>
                    <p className="text-[11px] text-muted">
                      Configure the Homepage Unlockable Case Study lead magnet and dynamic metric strips on Contact &amp; Projects pages.
                    </p>
                  </div>

                  <div className="p-4 rounded-xl border border-border bg-surface2/40 space-y-4">
                    <div className="flex items-center justify-between">
                      <p className="text-amber font-bold">// UNLOCKABLE CASE STUDY WIDGET</p>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={unlock.enabled !== false}
                          onChange={(e) => updateUnlock({ enabled: e.target.checked })}
                          className="w-4 h-4 accent-amber"
                        />
                        <span className="text-text text-xs">Visible on Home</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-cyan mb-1">BADGE</label>
                        <input
                          type="text"
                          value={unlock.badge || ''}
                          onChange={(e) => updateUnlock({ badge: e.target.value })}
                          className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text"
                        />
                      </div>
                      <div>
                        <label className="block text-cyan mb-1">CTA BUTTON TEXT</label>
                        <input
                          type="text"
                          value={unlock.ctaText || ''}
                          onChange={(e) => updateUnlock({ ctaText: e.target.value })}
                          className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-cyan mb-1">HEADLINE</label>
                      <input
                        type="text"
                        value={unlock.headline || ''}
                        onChange={(e) => updateUnlock({ headline: e.target.value })}
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text"
                      />
                    </div>

                    <div>
                      <label className="block text-cyan mb-1">DESCRIPTION</label>
                      <textarea
                        rows={2}
                        value={unlock.description || ''}
                        onChange={(e) => updateUnlock({ description: e.target.value })}
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text resize-none"
                      />
                    </div>

                    <div>
                      <label className="block text-cyan mb-1">HIGHLIGHT BULLETS (comma-separated)</label>
                      <input
                        type="text"
                        value={(unlock.highlights || []).join(', ')}
                        onChange={(e) =>
                          updateUnlock({
                            highlights: e.target.value.split(',').map((s) => s.trim()).filter(Boolean)
                          })
                        }
                        className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-cyan mb-1">BLUEPRINT PDF / DOWNLOAD URL</label>
                        <input
                          type="text"
                          placeholder="https://... (optional direct blueprint link)"
                          value={unlock.blueprintUrl || ''}
                          onChange={(e) => updateUnlock({ blueprintUrl: e.target.value })}
                          className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text"
                        />
                      </div>
                      <div>
                        <label className="block text-cyan mb-1">UNLOCKED TITLE</label>
                        <input
                          type="text"
                          value={unlock.unlockedTitle || ''}
                          onChange={(e) => updateUnlock({ unlockedTitle: e.target.value })}
                          className="w-full px-3 py-1.5 rounded bg-ink border border-border text-text"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Contact Page Stats Strip */}
                  <div className="p-4 rounded-xl border border-border bg-surface2/40 space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-amber font-bold">// CONTACT PAGE TRUST STATS</p>
                      <button
                        type="button"
                        onClick={() =>
                          updateSetting('contactStats', [
                            ...(settings.contactStats || []),
                            { value: '24h', label: 'Response SLA' }
                          ])
                        }
                        className="text-[11px] text-cyan hover:underline flex items-center gap-1"
                      >
                        <Plus size={12} /> Add Stat
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {(settings.contactStats || []).map((st, idx) => (
                        <div key={idx} className="flex items-center gap-2 bg-ink p-2 rounded-lg border border-border">
                          <input
                            type="text"
                            value={st.value || ''}
                            placeholder="24h"
                            onChange={(e) => {
                              const next = [...(settings.contactStats || [])];
                              next[idx] = { ...next[idx], value: e.target.value };
                              updateSetting('contactStats', next);
                            }}
                            className="w-20 px-2 py-1 rounded bg-surface2 border border-border text-amber font-bold"
                          />
                          <input
                            type="text"
                            value={st.label || ''}
                            placeholder="Label"
                            onChange={(e) => {
                              const next = [...(settings.contactStats || [])];
                              next[idx] = { ...next[idx], label: e.target.value };
                              updateSetting('contactStats', next);
                            }}
                            className="flex-1 px-2 py-1 rounded bg-surface2 border border-border text-text"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateSetting(
                                'contactStats',
                                (settings.contactStats || []).filter((_, i) => i !== idx)
                              )
                            }
                            className="p-1 text-red"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* 11. SUB-SETTING: ENGAGEMENT TIERS */}
            {activeSubTab === 'tiers' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-cyan/10 border border-cyan/30">
                  <div>
                    <h4 className="font-display font-bold text-text text-sm">
                      Engagement Tiers
                    </h4>
                    <p className="text-[11px] text-muted">
                      Configure pricing packages and service tiers.
                    </p>
                  </div>
                  <button
                    type="button"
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
                        features: ['Feature 1', 'Feature 2']
                      };
                      updateSetting('engagementTiers', [...(settings.engagementTiers || []), newTier]);
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-amber text-ink text-xs font-mono font-bold hover:bg-amber/90 transition-all flex items-center gap-1.5"
                  >
                    <Plus size={14} />
                    <span>add_tier()</span>
                  </button>
                </div>

                <div className="space-y-6">
                  {(settings.engagementTiers || []).map((tier, idx) => (
                    <div key={tier.id || idx} className="p-5 rounded-xl border border-border bg-surface2/40 space-y-4">
                      <div className="flex items-center justify-between border-b border-border/60 pb-3">
                        <div className="flex items-center gap-2">
                          <span className="p-1 rounded bg-amber/15 text-amber">
                            <Layers size={14} />
                          </span>
                          <h5 className="font-display font-bold text-text text-sm">{tier.name || 'Unnamed Tier'}</h5>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (!window.confirm('Delete this tier?')) return;
                            const newTiers = (settings.engagementTiers || []).filter((_, i) => i !== idx);
                            updateSetting('engagementTiers', newTiers);
                          }}
                          className="p-1.5 rounded text-red hover:bg-red/10 transition-colors"
                          title="Delete tier"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-cyan mb-1.5">TIER NAME</label>
                          <input
                            type="text"
                            value={tier.name || ''}
                            onChange={(e) => {
                              const newTiers = [...(settings.engagementTiers || [])];
                              newTiers[idx] = { ...newTiers[idx], name: e.target.value };
                              updateSetting('engagementTiers', newTiers);
                            }}
                            className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text font-mono focus:border-amber"
                          />
                        </div>
                        <div>
                          <label className="block text-cyan mb-1.5">PRICE RANGE</label>
                          <input
                            type="text"
                            value={tier.price || ''}
                            onChange={(e) => {
                              const newTiers = [...(settings.engagementTiers || [])];
                              newTiers[idx] = { ...newTiers[idx], price: e.target.value };
                              updateSetting('engagementTiers', newTiers);
                            }}
                            className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text font-mono focus:border-amber"
                          />
                        </div>
                        <div>
                          <label className="block text-cyan mb-1.5">BADGE</label>
                          <input
                            type="text"
                            value={tier.badge || ''}
                            onChange={(e) => {
                              const newTiers = [...(settings.engagementTiers || [])];
                              newTiers[idx] = { ...newTiers[idx], badge: e.target.value };
                              updateSetting('engagementTiers', newTiers);
                            }}
                            className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text font-mono focus:border-amber"
                          />
                        </div>
                        <div>
                          <label className="block text-cyan mb-1.5">TIMELINE</label>
                          <input
                            type="text"
                            value={tier.timeline || ''}
                            onChange={(e) => {
                              const newTiers = [...(settings.engagementTiers || [])];
                              newTiers[idx] = { ...newTiers[idx], timeline: e.target.value };
                              updateSetting('engagementTiers', newTiers);
                            }}
                            className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text font-mono focus:border-amber"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-cyan mb-1.5">TARGET AUDIENCE</label>
                          <input
                            type="text"
                            value={tier.target || ''}
                            onChange={(e) => {
                              const newTiers = [...(settings.engagementTiers || [])];
                              newTiers[idx] = { ...newTiers[idx], target: e.target.value };
                              updateSetting('engagementTiers', newTiers);
                            }}
                            className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text font-mono focus:border-amber"
                          />
                        </div>
                        <div>
                          <label className="block text-cyan mb-1.5">CTA TEXT</label>
                          <input
                            type="text"
                            value={tier.ctaText || ''}
                            onChange={(e) => {
                              const newTiers = [...(settings.engagementTiers || [])];
                              newTiers[idx] = { ...newTiers[idx], ctaText: e.target.value };
                              updateSetting('engagementTiers', newTiers);
                            }}
                            className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text font-mono focus:border-amber"
                          />
                        </div>
                        <div className="flex items-end pb-2">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={tier.popular || false}
                              onChange={(e) => {
                                const newTiers = [...(settings.engagementTiers || [])];
                                newTiers[idx] = { ...newTiers[idx], popular: e.target.checked };
                                updateSetting('engagementTiers', newTiers);
                              }}
                              className="rounded bg-surface2 border-border text-amber focus:ring-amber focus:ring-offset-surface"
                            />
                            <span className="text-text font-mono">Mark as Most Popular</span>
                          </label>
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <label className="block text-cyan">FEATURES & DELIVERABLES</label>
                          <button
                            type="button"
                            onClick={() => {
                              const newTiers = [...(settings.engagementTiers || [])];
                              newTiers[idx] = { ...newTiers[idx], features: [...(newTiers[idx].features || []), 'New Feature'] };
                              updateSetting('engagementTiers', newTiers);
                            }}
                            className="text-[10px] text-amber hover:text-amber/80 flex items-center gap-1"
                          >
                            <Plus size={12} /> Add Feature
                          </button>
                        </div>
                        <div className="space-y-2">
                          {(tier.features || []).map((feat, fIdx) => (
                            <div key={fIdx} className="flex items-center gap-2">
                              <span className="text-muted shrink-0 text-[10px] w-4">{fIdx + 1}.</span>
                              <input
                                type="text"
                                value={feat}
                                onChange={(e) => {
                                  const newTiers = [...(settings.engagementTiers || [])];
                                  const newFeats = [...(newTiers[idx].features || [])];
                                  newFeats[fIdx] = e.target.value;
                                  newTiers[idx] = { ...newTiers[idx], features: newFeats };
                                  updateSetting('engagementTiers', newTiers);
                                }}
                                className="flex-1 px-3 py-1.5 rounded bg-surface border border-border text-text font-mono text-xs focus:border-amber"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const newTiers = [...(settings.engagementTiers || [])];
                                  const newFeats = [...(newTiers[idx].features || [])].filter((_, i) => i !== fIdx);
                                  newTiers[idx] = { ...newTiers[idx], features: newFeats };
                                  updateSetting('engagementTiers', newTiers);
                                }}
                                className="p-1.5 text-muted hover:text-red transition-colors"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                  {(settings.engagementTiers || []).length === 0 && (
                    <div className="p-8 text-center border border-dashed border-border rounded-xl font-mono text-xs text-muted">
                      No tiers added yet. Click "add_tier()" to create one.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 12. SUB-SETTING: TERMS & CONDITIONS */}
            {activeSubTab === 'terms' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-cyan mb-1.5">TERMS VERSION</label>
                    <input
                      type="text"
                      placeholder="e.g. 1.0"
                      value={settings.termsVersion || ''}
                      onChange={(e) => updateSetting('termsVersion', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-surface2 border border-border text-text font-mono focus:border-amber"
                    />
                  </div>
                  <div>
                    <label className="block text-cyan mb-1.5">LAST UPDATED</label>
                    <div className="w-full px-3 py-2 rounded-lg bg-surface border border-border/50 text-muted font-mono flex items-center justify-between">
                      <span>{settings.termsLastUpdated || 'Never'}</span>
                      <span className="text-[10px] text-cyan">Auto-updates on save</span>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-cyan">TERMS & CONDITIONS CONTENT</label>
                    <span className="text-[10px] text-muted">
                      {(settings.termsAndConditions || '').length} characters
                    </span>
                  </div>
                  <textarea
                    rows={12}
                    value={settings.termsAndConditions || ''}
                    onChange={(e) => {
                      updateSetting('termsAndConditions', e.target.value);
                      updateSetting('termsLastUpdated', new Date().toISOString().split('T')[0]);
                    }}
                    placeholder="Enter the full terms and conditions here..."
                    className="w-full px-4 py-3 rounded-xl bg-surface2 border border-border text-text font-mono text-xs resize-y focus:border-amber"
                  ></textarea>
                </div>

                <div className="p-4 rounded-xl border border-border bg-surface2/40">
                  <p className="text-amber font-bold mb-2">// PREVIEW</p>
                  <div className="p-4 rounded-lg bg-surface border border-border/50 max-h-48 overflow-y-auto font-mono text-xs text-muted whitespace-pre-wrap">
                    {settings.termsAndConditions || 'No terms content provided yet.'}
                  </div>
                </div>
              </div>
            )}

            {/* 13. SUB-SETTING: CUSTOM SECTIONS & ADDITIONAL SETTINGS */}
            {activeSubTab === 'custom' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-cyan/10 border border-cyan/30">
                  <div>
                    <h4 className="font-display font-bold text-text text-sm">
                      Custom Settings Sections
                    </h4>
                    <p className="text-[11px] text-muted">
                      Add new custom sections (e.g. Social Handles, SEO Metadata, Compliance, API Keys) and dynamic settings fields.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddSectionModal(true)}
                      className="px-3.5 py-1.5 rounded-lg bg-amber text-ink text-xs font-mono font-bold hover:bg-amber/90 transition-all flex items-center gap-1.5"
                    >
                      <Plus size={14} />
                      <span>New Section</span>
                    </button>
                  </div>
                </div>

                {/* Render All Custom Sections */}
                {(settings.customSections || []).length > 0 ? (
                  <div className="space-y-6">
                    {(settings.customSections || []).map((sec) => (
                      <div key={sec.id} className="p-5 rounded-xl border border-border bg-surface2/40 space-y-4">
                        <div className="flex items-center justify-between border-b border-border/60 pb-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="p-1 rounded bg-amber/15 text-amber">
                                <FolderPlus size={14} />
                              </span>
                              <h5 className="font-display font-bold text-text text-sm">{sec.name}</h5>
                              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-surface border border-border text-muted">
                                {(sec.fields || []).length} fields
                              </span>
                            </div>
                            {sec.description && (
                              <p className="text-[11px] text-muted mt-0.5">{sec.description}</p>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setTargetSectionId(sec.id);
                                setShowAddFieldModal(true);
                              }}
                              className="px-2.5 py-1 rounded text-[11px] font-mono bg-cyan/10 border border-cyan/30 text-cyan hover:bg-cyan/20 transition-all flex items-center gap-1"
                            >
                              <Plus size={12} />
                              <span>Add Field</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCustomSection(sec.id)}
                              className="p-1.5 rounded text-red hover:bg-red/10 transition-colors"
                              title="Delete section"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>

                        {/* Fields inside this section */}
                        <div className="space-y-3">
                          {(sec.fields || []).map((field) => (
                            <div key={field.id} className="p-3 rounded-lg bg-surface border border-border/80 space-y-2">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <span className="text-cyan font-bold">{field.label}</span>
                                  <span className="text-[10px] font-mono text-muted bg-surface2 px-1.5 py-0.5 rounded">
                                    key: {field.key}
                                  </span>
                                  <span className="text-[10px] font-mono text-amber bg-amber/10 px-1.5 py-0.5 rounded">
                                    {field.type}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteCustomField(sec.id, field.id)}
                                  className="text-red hover:text-red/80 p-1"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>

                              {field.type === 'textarea' ? (
                                <textarea
                                  rows={2}
                                  value={field.value || ''}
                                  onChange={(e) => handleUpdateCustomFieldValue(sec.id, field.id, e.target.value)}
                                  className="w-full px-3 py-1.5 rounded bg-surface2 border border-border text-xs text-text font-mono resize-none focus:border-amber"
                                ></textarea>
                              ) : (
                                <input
                                  type={field.type === 'number' ? 'number' : 'text'}
                                  value={field.value || ''}
                                  onChange={(e) => handleUpdateCustomFieldValue(sec.id, field.id, e.target.value)}
                                  className="w-full px-3 py-1.5 rounded bg-surface2 border border-border text-xs text-text font-mono focus:border-amber"
                                />
                              )}
                            </div>
                          ))}

                          {(sec.fields || []).length === 0 && (
                            <div className="text-center py-4 text-xs font-mono text-muted border border-dashed border-border rounded-lg">
                              No fields in this section yet. Click "+ Add Field" above to add settings.
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 text-center border border-dashed border-border rounded-xl font-mono text-xs text-muted space-y-3">
                    <FolderPlus size={32} className="mx-auto text-muted/40" />
                    <p className="text-text font-semibold">No custom settings sections added yet</p>
                    <p className="max-w-md mx-auto">
                      Need custom parameters for SEO, social links, tracking IDs, or new site features? Click the button below to create your first custom section.
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowAddSectionModal(true)}
                      className="px-4 py-2 rounded-lg bg-amber text-ink font-bold hover:bg-amber/90 transition-all inline-flex items-center gap-1.5"
                    >
                      <Plus size={14} />
                      <span>Create New Section</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Bottom Form Save Action */}
            <div className="pt-4 border-t border-border flex items-center justify-between">
              <div className="flex items-center gap-2 text-muted text-[11px]">
                <Info size={13} className="text-cyan" />
                <span>Changes will be saved to Cloud Firestore and published instantly.</span>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 rounded-lg bg-amber text-ink font-bold hover:bg-amber/90 disabled:opacity-50 transition-all flex items-center gap-2 shadow-md active:scale-95"
              >
                <Save size={14} />
                <span>{saving ? 'saving_studio_settings()...' : 'save_studio_settings()'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* MODAL: Create New Custom Section */}
      {showAddSectionModal && (
        <div className="fixed inset-0 z-50 bg-ink/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md p-6 rounded-2xl border border-border bg-surface space-y-4 font-mono text-xs shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h4 className="font-display font-bold text-text text-base flex items-center gap-2">
                <FolderPlus size={16} className="text-amber" />
                <span>Create New Settings Section</span>
              </h4>
              <button
                type="button"
                onClick={() => setShowAddSectionModal(false)}
                className="text-muted hover:text-text"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddCustomSection} className="space-y-4">
              <div>
                <label className="block text-cyan mb-1.5">SECTION NAME *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Social Profiles, SEO Metadata, Compliance"
                  value={newSectionName}
                  onChange={(e) => setNewSectionName(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text font-mono focus:border-amber"
                />
              </div>

              <div>
                <label className="block text-cyan mb-1.5">DESCRIPTION (OPTIONAL)</label>
                <textarea
                  rows={2}
                  placeholder="Brief description of what this section manages..."
                  value={newSectionDesc}
                  onChange={(e) => setNewSectionDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text font-mono resize-none focus:border-amber"
                ></textarea>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowAddSectionModal(false)}
                  className="px-4 py-2 rounded bg-surface2 border border-border text-muted hover:text-text"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded bg-amber text-ink font-bold hover:bg-amber/90"
                >
                  Create Section
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Add Custom Setting Field */}
      {showAddFieldModal && (
        <div className="fixed inset-0 z-50 bg-ink/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md p-6 rounded-2xl border border-border bg-surface space-y-4 font-mono text-xs shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h4 className="font-display font-bold text-text text-base flex items-center gap-2">
                <PlusCircle size={16} className="text-cyan" />
                <span>Add Custom Setting Field</span>
              </h4>
              <button
                type="button"
                onClick={() => setShowAddFieldModal(false)}
                className="text-muted hover:text-text"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddCustomField} className="space-y-4">
              <div>
                <label className="block text-cyan mb-1.5">ASSIGN TO SECTION *</label>
                <select
                  value={targetSectionId}
                  onChange={(e) => setTargetSectionId(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text font-mono"
                >
                  {(settings.customSections || []).map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {sec.name}
                    </option>
                  ))}
                  {(settings.customSections || []).length === 0 && (
                    <option value="default">General Additional Settings (Auto-created)</option>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-cyan mb-1.5">SETTING LABEL *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. LinkedIn Company Page URL"
                  value={newFieldData.label}
                  onChange={(e) => setNewFieldData({ ...newFieldData, label: e.target.value })}
                  className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text font-mono focus:border-amber"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-cyan mb-1.5">SETTING KEY (SLUG) *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. linkedin_url"
                    value={newFieldData.key}
                    onChange={(e) => setNewFieldData({ ...newFieldData, key: e.target.value })}
                    className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text font-mono focus:border-amber"
                  />
                </div>
                <div>
                  <label className="block text-cyan mb-1.5">FIELD TYPE</label>
                  <select
                    value={newFieldData.type}
                    onChange={(e) => setNewFieldData({ ...newFieldData, type: e.target.value })}
                    className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text font-mono"
                  >
                    <option value="text">Single Line Text</option>
                    <option value="textarea">Multi-line Text</option>
                    <option value="url">URL Link</option>
                    <option value="number">Numeric</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-cyan mb-1.5">INITIAL VALUE</label>
                <input
                  type="text"
                  placeholder="e.g. https://linkedin.com/company/syntax-studio"
                  value={newFieldData.value}
                  onChange={(e) => setNewFieldData({ ...newFieldData, value: e.target.value })}
                  className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text font-mono focus:border-amber"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowAddFieldModal(false)}
                  className="px-4 py-2 rounded bg-surface2 border border-border text-muted hover:text-text"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded bg-cyan/20 border border-cyan/40 text-cyan font-bold hover:bg-cyan/30"
                >
                  Add Field
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
