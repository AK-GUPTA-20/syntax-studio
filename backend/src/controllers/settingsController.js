import { FirestoreService } from '../services/firestoreService.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { sanitizeInput, sanitizeObject } from '../utils/sanitize.js';
import { config } from '../config/env.js';
import { logAuditEvent, AuditEventType } from '../services/auditLogger.js';
import {
  getOrLoadCached,
  invalidateCacheNamespace,
  sendPublicCachedResponse
} from '../utils/responseCache.js';

const settingsService = new FirestoreService('settings');

export const DEFAULT_ESTIMATOR_CONFIG = {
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

export const DEFAULT_PAYMENT_DETAILS = {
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

export const DEFAULT_BUDGET_RANGES = [
  '₹8,000 – ₹15,000',
  '₹15,000 – ₹30,000',
  '₹30,000 – ₹60,000',
  '₹60,000+'
];

export const DEFAULT_TIMELINE_RANGES = [
  '1 – 2 Weeks (Express)',
  '2 – 4 Weeks (Standard)',
  '1 – 2 Months',
  '2+ Months (Enterprise)'
];

// Permitted fields (BOPLA prevention)
const ALLOWED_SETTINGS_FIELDS = [
  // Core Identity & Contact
  'studioName',
  'companyName',
  'heroAnnouncement',
  'tagline',
  'subtagline',
  'contactEmail',
  'contactPhone',
  'location',
  'workingHours',
  'aboutStory',
  'stats',
  'ctaTitle',
  'ctaDescription',
  'founders',
  // Capabilities & Branding
  'capabilitiesBadge',
  'capabilitiesTitle',
  'capabilitiesSubtitle',
  'capabilities',
  'primaryStack',
  'academicCenters',
  'footerTechStack',
  // Homepage Section Headers & Data
  'featuredProjectsBadge',
  'featuredProjectsTitle',
  'servicesSectionBadge',
  'servicesSectionTitle',
  'servicesSectionSubtitle',
  'teamSectionBadge',
  'teamSectionTitle',
  'teamSectionSubtitle',
  'techSectionBadge',
  'techSectionTitle',
  'techSectionSubtitle',
  'testimonialsSectionBadge',
  'testimonialsSectionTitle',
  'testimonialsSectionSubtitle',
  'comparisonData',
  'processSteps',
  // Subpage Headers
  'aboutBadge',
  'aboutStoryTitle',
  'principlesBadge',
  'principlesTitle',
  'meetFoundersTitle',
  'meetFoundersSubtitle',
  'servicesPageBadge',
  'servicesPageTitle',
  'servicesPageSubtitle',
  'servicesCatalogTitle',
  'servicesCatalogSubtitle',
  'teamPageBadge',
  'teamPageTitle',
  'advantageBadge',
  'advantageTitle',
  'contactBadge',
  'contactTitle',
  'contactTitleHighlight',
  'contactSubtitle',
  'contactFormTitle',
  'commitmentsBadge',
  'projectsPageBadge',
  'projectsPageTitle',
  'projectsPageSubtitle',
  // Content Arrays & Tiers
  'commitments',
  'values',
  'advantages',
  'faqs',
  'engagementTiers',
  'customSections',
  'projectTypes',
  'budgetRanges',
  'timelineRanges',
  // Promo & Discounts
  'promoCode',
  'discountPercentage',
  'discountLabel',
  'promoDescription',
  'promoActive',
  // Estimator & Payment Configuration
  'estimatorConfig',
  'paymentDetails',
  // Dynamic CRO & Page Content
  'unlockableCaseStudy',
  'contactStats',
  'contactProcessSteps',
  'projectsGuarantees',
  'projectScorecard',
  // Terms & Conditions
  'termsAndConditions',
  'termsVersion',
  'termsLastUpdated'
];

export const DEFAULT_UNLOCKABLE_CASE_STUDY = {
  enabled: true,
  badge: 'Premium Case Study',
  headline: 'How we scaled a SaaS platform to 100k+ active users in 3 months.',
  description: 'A deep dive into the architecture, database optimizations, and the exact strategies we used to reduce cloud costs by 60% while handling 10x traffic.',
  highlights: [
    'Full PostgreSQL & Firestore Schema Breakdown',
    'React Rendering Optimization Techniques',
    'Zero-Downtime CI/CD Deployment Pipeline'
  ],
  ctaText: 'Reveal Case Study',
  unlockedTitle: 'Blueprint Unlocked',
  unlockedDescription: 'Thank you! Access your architectural blueprint below or book a strategy call to implement these strategies in your project.',
  blueprintUrl: ''
};

function sanitizeUrlField(val) {
  const cleaned = sanitizeInput(String(val ?? ''), 1000);
  return cleaned.replace(/^\s*(data|file|blob)\s*:/gi, '');
}

function sanitizeEstimatorConfig(raw) {
  if (!raw || typeof raw !== 'object') return DEFAULT_ESTIMATOR_CONFIG;

  const projectTypes = Array.isArray(raw.projectTypes)
    ? raw.projectTypes.map((pt, idx) => ({
        id: sanitizeInput(String(pt.id || `type_${idx + 1}`), 60).replace(/[^a-zA-Z0-9_-]/g, '') || `type_${idx + 1}`,
        title: sanitizeInput(String(pt.title || 'Custom Architecture'), 120),
        description: sanitizeInput(String(pt.description || ''), 500),
        basePrice: Math.max(0, Number(pt.basePrice) || 0),
        baseWeeks: Math.max(1, parseInt(pt.baseWeeks, 10) || 1),
        iconName: sanitizeInput(String(pt.iconName || 'Layers'), 40),
        recommendedStack: Array.isArray(pt.recommendedStack)
          ? pt.recommendedStack.map(s => sanitizeInput(String(s), 50)).filter(Boolean)
          : []
      }))
    : DEFAULT_ESTIMATOR_CONFIG.projectTypes;

  const featureAddons = Array.isArray(raw.featureAddons)
    ? raw.featureAddons.map((fa, idx) => ({
        id: sanitizeInput(String(fa.id || `addon_${idx + 1}`), 60).replace(/[^a-zA-Z0-9_-]/g, '') || `addon_${idx + 1}`,
        label: sanitizeInput(String(fa.label || 'Custom Feature'), 120),
        price: Math.max(0, Number(fa.price) || 0),
        days: Math.max(0, parseInt(fa.days, 10) || 0)
      }))
    : DEFAULT_ESTIMATOR_CONFIG.featureAddons;

  const timelineSpeeds = Array.isArray(raw.timelineSpeeds)
    ? raw.timelineSpeeds.map((ts, idx) => ({
        id: sanitizeInput(String(ts.id || `speed_${idx + 1}`), 60).replace(/[^a-zA-Z0-9_-]/g, '') || `speed_${idx + 1}`,
        label: sanitizeInput(String(ts.label || 'Standard'), 100),
        multiplier: Math.max(0.1, Math.min(10, Number(ts.multiplier) || 1.0)),
        badge: sanitizeInput(String(ts.badge || ''), 60),
        description: sanitizeInput(String(ts.description || ''), 300)
      }))
    : DEFAULT_ESTIMATOR_CONFIG.timelineSpeeds;

  return {
    enabled: raw.enabled !== false,
    currencySymbol: sanitizeInput(String(raw.currencySymbol || '₹'), 10) || '₹',
    projectTypes,
    featureAddons,
    timelineSpeeds
  };
}

function sanitizePaymentDetails(raw) {
  if (!raw || typeof raw !== 'object') return DEFAULT_PAYMENT_DETAILS;

  const milestoneBreakdown = Array.isArray(raw.milestoneBreakdown)
    ? raw.milestoneBreakdown.map((m) => ({
        label: sanitizeInput(String(m.label || 'Milestone'), 150),
        percentage: Math.max(0, Math.min(100, Number(m.percentage) || 0)),
        note: sanitizeInput(String(m.note || ''), 300)
      }))
    : DEFAULT_PAYMENT_DETAILS.milestoneBreakdown;

  const acceptedMethods = Array.isArray(raw.acceptedMethods)
    ? raw.acceptedMethods.map(m => sanitizeInput(String(m), 100)).filter(Boolean)
    : DEFAULT_PAYMENT_DETAILS.acceptedMethods;

  const gstNum = Number(raw.gstPercentage);
  const advNum = Number(raw.advancePercentage);

  return {
    enabled: raw.enabled !== false,
    showUpiDetails: raw.showUpiDetails !== false,
    showBankDetails: raw.showBankDetails !== false,
    showPaymentLink: raw.showPaymentLink !== false,
    currencyCode: sanitizeInput(String(raw.currencyCode || 'INR'), 10).toUpperCase() || 'INR',
    currencySymbol: sanitizeInput(String(raw.currencySymbol || '₹'), 10) || '₹',
    acceptedMethods,
    upiId: sanitizeInput(String(raw.upiId || ''), 120),
    upiMerchantName: sanitizeInput(String(raw.upiMerchantName || ''), 120),
    qrCodeImage: raw.qrCodeImage ? sanitizeUrlField(raw.qrCodeImage) : '',
    bankName: sanitizeInput(String(raw.bankName || ''), 150),
    accountHolderName: sanitizeInput(String(raw.accountHolderName || ''), 150),
    accountNumber: sanitizeInput(String(raw.accountNumber || ''), 60),
    ifscCode: sanitizeInput(String(raw.ifscCode || ''), 30).toUpperCase(),
    branchName: sanitizeInput(String(raw.branchName || ''), 150),
    swiftCode: sanitizeInput(String(raw.swiftCode || ''), 30).toUpperCase(),
    paymentLink: raw.paymentLink ? sanitizeUrlField(raw.paymentLink) : '',
    gstEnabled: Boolean(raw.gstEnabled),
    gstNumber: sanitizeInput(String(raw.gstNumber || ''), 40).toUpperCase(),
    gstPercentage: Number.isFinite(gstNum) ? Math.max(0, Math.min(100, gstNum)) : 18,
    advancePercentage: Number.isFinite(advNum) ? Math.max(0, Math.min(100, advNum)) : 40,
    milestoneBreakdown,
    billingEmail: sanitizeInput(String(raw.billingEmail || ''), 120),
    paymentNotes: sanitizeInput(String(raw.paymentNotes || ''), 2000)
  };
}

function pickSettingsData(rawBody) {
  const picked = {};
  for (const field of ALLOWED_SETTINGS_FIELDS) {
    if (!(field in rawBody)) continue;
    const val = rawBody[field];

    if (field === 'promoCode' && typeof val === 'string') {
      picked[field] = val.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 50);
    } else if (field === 'discountPercentage') {
      const parsed = parseInt(val, 10);
      picked[field] = Number.isFinite(parsed) ? Math.max(0, Math.min(100, parsed)) : 0;
    } else if (field === 'promoActive') {
      picked[field] = Boolean(val);
    } else if (field === 'estimatorConfig') {
      picked[field] = sanitizeEstimatorConfig(val);
    } else if (field === 'paymentDetails') {
      picked[field] = sanitizePaymentDetails(val);
    } else if (typeof val === 'string') {
      const maxLen = field === 'termsAndConditions' ? 50000 : ['aboutStory', 'subtagline'].includes(field) ? 5000 : 1000;
      picked[field] = sanitizeInput(val, maxLen);
    } else if (typeof val === 'object' && val !== null) {
      picked[field] = sanitizeObject(val);
    } else {
      picked[field] = val;
    }
  }
  return picked;
}

function hydrateSettingsDefaults(settings) {
  const result = { ...settings };

  if (!result.promoCode) {
    result.promoCode = config.promoCode || 'syntaxStudio';
  }
  if (result.discountPercentage === undefined) {
    result.discountPercentage = config.discountPercentage ?? 10;
  }
  if (result.discountLabel === undefined) {
    result.discountLabel = `${result.discountPercentage}% Special Studio Discount`;
  }
  if (result.promoActive === undefined) {
    result.promoActive = true;
  }
  if (!result.estimatorConfig || typeof result.estimatorConfig !== 'object') {
    result.estimatorConfig = DEFAULT_ESTIMATOR_CONFIG;
  } else {
    result.estimatorConfig = {
      ...DEFAULT_ESTIMATOR_CONFIG,
      ...result.estimatorConfig,
      projectTypes: Array.isArray(result.estimatorConfig.projectTypes) && result.estimatorConfig.projectTypes.length > 0
        ? result.estimatorConfig.projectTypes
        : DEFAULT_ESTIMATOR_CONFIG.projectTypes,
      featureAddons: Array.isArray(result.estimatorConfig.featureAddons) && result.estimatorConfig.featureAddons.length > 0
        ? result.estimatorConfig.featureAddons
        : DEFAULT_ESTIMATOR_CONFIG.featureAddons,
      timelineSpeeds: Array.isArray(result.estimatorConfig.timelineSpeeds) && result.estimatorConfig.timelineSpeeds.length > 0
        ? result.estimatorConfig.timelineSpeeds
        : DEFAULT_ESTIMATOR_CONFIG.timelineSpeeds
    };
  }
  if (!result.paymentDetails || typeof result.paymentDetails !== 'object') {
    result.paymentDetails = DEFAULT_PAYMENT_DETAILS;
  } else {
    result.paymentDetails = {
      ...DEFAULT_PAYMENT_DETAILS,
      ...result.paymentDetails,
      milestoneBreakdown: Array.isArray(result.paymentDetails.milestoneBreakdown)
        ? result.paymentDetails.milestoneBreakdown
        : DEFAULT_PAYMENT_DETAILS.milestoneBreakdown,
      acceptedMethods: Array.isArray(result.paymentDetails.acceptedMethods)
        ? result.paymentDetails.acceptedMethods
        : DEFAULT_PAYMENT_DETAILS.acceptedMethods
    };
  }
  if (!Array.isArray(result.budgetRanges) || result.budgetRanges.length === 0) {
    result.budgetRanges = DEFAULT_BUDGET_RANGES;
  }
  if (!Array.isArray(result.timelineRanges) || result.timelineRanges.length === 0) {
    result.timelineRanges = DEFAULT_TIMELINE_RANGES;
  }
  if (!result.unlockableCaseStudy || typeof result.unlockableCaseStudy !== 'object') {
    result.unlockableCaseStudy = DEFAULT_UNLOCKABLE_CASE_STUDY;
  } else {
    result.unlockableCaseStudy = {
      ...DEFAULT_UNLOCKABLE_CASE_STUDY,
      ...result.unlockableCaseStudy,
      highlights: Array.isArray(result.unlockableCaseStudy.highlights)
        ? result.unlockableCaseStudy.highlights
        : DEFAULT_UNLOCKABLE_CASE_STUDY.highlights
    };
  }

  return result;
}

export async function getCachedSettingsEntry() {
  return getOrLoadCached('settings:general', async () => {
    let settings = await settingsService.getById('general');
    if (!settings) {
      settings = await settingsService.create({
        id: 'general',
        studioName: 'Syntax Studio',
        companyName: 'Syntax Studio',
        contactEmail: 'contact@syntaxstudio.dev',
        workingHours: 'Mon - Fri: 9:00 AM - 7:00 PM IST',
        promoCode: config.promoCode || 'syntaxStudio',
        discountPercentage: config.discountPercentage ?? 10,
        discountLabel: '10% Special Studio Discount',
        promoActive: true,
        estimatorConfig: DEFAULT_ESTIMATOR_CONFIG,
        paymentDetails: DEFAULT_PAYMENT_DETAILS,
        budgetRanges: DEFAULT_BUDGET_RANGES,
        timelineRanges: DEFAULT_TIMELINE_RANGES
      });
    }
    return hydrateSettingsDefaults(settings);
  });
}

/**
 * Strips disabled payment credentials & private blueprint download URLs before
 * returning studio settings to unauthenticated public callers.
 */
export function sanitizePublicSettings(settings) {
  if (!settings || typeof settings !== 'object') return settings;
  const pub = { ...settings };

  if (pub.paymentDetails && typeof pub.paymentDetails === 'object') {
    const pd = { ...pub.paymentDetails };
    if (pd.enabled === false) {
      pub.paymentDetails = {
        enabled: false,
        currencyCode: pd.currencyCode || 'INR',
        currencySymbol: pd.currencySymbol || '₹',
        acceptedMethods: [],
      };
    } else {
      if (pd.showUpiDetails === false) {
        pd.upiId = '';
        pd.upiMerchantName = '';
        pd.qrCodeImage = '';
      }
      if (pd.showBankDetails === false) {
        pd.bankName = '';
        pd.accountHolderName = '';
        pd.accountNumber = '';
        pd.ifscCode = '';
        pd.branchName = '';
        pd.swiftCode = '';
      }
      if (pd.showPaymentLink === false) {
        pd.paymentLink = '';
      }
      if (pd.gstEnabled !== true) {
        pd.gstNumber = '';
      }
      pub.paymentDetails = pd;
    }
  }

  if (pub.unlockableCaseStudy && typeof pub.unlockableCaseStudy === 'object') {
    const { blueprintUrl: _hiddenBlueprintUrl, ...publicBlueprintMeta } = pub.unlockableCaseStudy;
    pub.unlockableCaseStudy = publicBlueprintMeta;
  }

  return pub;
}

export const getSettings = async (req, res, next) => {
  try {
    const { data, etag, cacheStatus } = await getCachedSettingsEntry();
    const publicData = sanitizePublicSettings(data);
    return sendPublicCachedResponse(res, req, 'Studio settings retrieved', publicData, { etag, cacheStatus });
  } catch (error) {
    next(error);
  }
};

export const getAdminSettings = async (req, res, next) => {
  try {
    const { data } = await getCachedSettingsEntry();
    if (typeof res.setHeader === 'function') {
      res.setHeader('Cache-Control', 'private, no-store');
    }
    return ApiResponse.success(res, 'Admin studio settings retrieved', data);
  } catch (error) {
    next(error);
  }
};

export const updateSettings = async (req, res, next) => {
  try {
    const cleanData = pickSettingsData(req.body);
    let updated = await settingsService.update('general', cleanData);
    if (!updated) {
      updated = await settingsService.create({ id: 'general', ...cleanData });
    }
    invalidateCacheNamespace('settings');

    await logAuditEvent({
      eventType: AuditEventType.SETTINGS_UPDATED,
      actor: req.adminUser?.email || 'admin',
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      status: 'SUCCESS',
      details: { updatedKeys: Object.keys(cleanData) }
    });

    return ApiResponse.success(res, 'Studio settings updated successfully', hydrateSettingsDefaults(updated));
  } catch (error) {
    next(error);
  }
};
