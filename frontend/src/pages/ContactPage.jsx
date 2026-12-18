import React, { useState, useEffect, useRef, useCallback, useId } from 'react';
import { useSearchParams, useLocation, Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Mail,
  Phone,
  CheckCircle,
  AlertCircle,
  Send,
  Clock,
  ShieldCheck,
  KeyRound,
  Tag,
  Sparkles,
  Lock,
  GitBranch,
  Zap,
  ChevronRight,
  ChevronLeft,
  User,
  Building2,
  MessageSquare,
  Layers,
  Wallet,
  Calendar,
  Award,
  CheckCheck,
} from 'lucide-react';
import { KineticText, MagneticButton, Reveal } from '../components/MotionPrimitives';
import { tabPanelVariants, SNAPPY_SPRING, STUDIO_EASE } from '../motion/variants';
import {
  submitContact,
  getServices,
  getSettings,
  sendVerificationEmailApi,
  verifyEmailOtpApi,
} from '../api/client';
import { sanitizeInput, sanitizePromoCode, SafeExternalLink } from '../utils/security';
import { contactInquirySchema } from '../utils/validationSchemas';
import { trackEvent } from '../utils/analytics';
import SEO, { SITE_ORIGIN } from '../components/SEO';
import {
  auth,
  validateIndianPhone,
  validateEmail,
  initRecaptchaVerifier,
  resetRecaptchaVerifier,
  sendPhoneOtp,
  confirmPhoneOtp,
  getCurrentUserIdToken,
  signOutFirebaseAuth,
} from '../firebase/firebaseClient';
import { onAuthStateChanged } from 'firebase/auth';
import { Badge, Button, Card, useToast } from '../components/ui';

const STEPS = [
  { id: 1, label: 'About You', icon: User },
  { id: 2, label: 'Project', icon: Layers },
  { id: 3, label: 'Verify', icon: ShieldCheck },
  { id: 4, label: 'Submit', icon: Send },
];

const STATS = [
  { value: 'Custom', label: 'Production Code', icon: Award },
  { value: '24h', label: 'Response SLA', icon: Clock },
  { value: '100%', label: 'IP Ownership', icon: GitBranch },
  { value: '14d', label: 'Launch Warranty', icon: ShieldCheck },
];

const PROCESS_STEPS = [
  { num: '01', title: 'Brief & Discovery', desc: 'We analyze your requirements and ask targeted technical questions.' },
  { num: '02', title: 'Scope & Estimate', desc: 'You receive a detailed scope document with timeline and pricing.' },
  { num: '03', title: 'Build & Iterate', desc: 'Development with weekly milestones and live preview deployments.' },
  { num: '04', title: 'Launch & Handoff', desc: 'Production deployment, code repo transfer, and 14-day warranty.' },
];

const FIREBASE_TEST_NUMBERS = ['+919876543210', '+919027278481', '+919999999999'];

function StepIndicator({ currentStep, onSelectStep, canNavigateTo }) {
  const shouldReduceMotion = useReducedMotion();
  return (
    <div className="flex items-center justify-center gap-0 mb-6 sm:mb-8 select-none max-w-full overflow-hidden px-1" role="navigation" aria-label="Inquiry steps">
      {STEPS.map((step, idx) => {
        const Icon = step.icon;
        const isActive = currentStep === step.id;
        const isDone = currentStep > step.id;
        const clickable = typeof canNavigateTo === 'function' ? canNavigateTo(step.id) : isDone;
        return (
          <React.Fragment key={step.id}>
            <button
              type="button"
              disabled={!clickable && !isActive}
              onClick={() => clickable && !isActive && onSelectStep?.(step.id)}
              aria-current={isActive ? 'step' : undefined}
              className={`flex flex-col items-center gap-1.5 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded-xl px-1 py-0.5 ${
                clickable && !isActive ? 'cursor-pointer' : isActive ? 'cursor-default' : 'cursor-not-allowed opacity-75'
              }`}
            >
              <motion.div
                animate={{ scale: !shouldReduceMotion && isActive ? 1.07 : 1 }}
                transition={shouldReduceMotion ? { duration: 0 } : SNAPPY_SPRING}
                className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center border-2 transition-colors duration-300 ${
                  isDone
                    ? 'bg-emerald-700 border-emerald-700 text-white dark:bg-[#6FCF97] dark:border-[#6FCF97] dark:text-[#0B0F14]'
                    : isActive
                    ? 'bg-emerald-50 border-emerald-600 text-emerald-800 shadow-emerald-sm dark:bg-[#E8A33D]/20 dark:border-[#E8A33D] dark:text-[#E8A33D] dark:shadow-glow-amber'
                    : 'bg-canvas-subtle border-border text-ink-muted'
                }`}
              >
                {isDone ? (
                  <CheckCheck className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Icon className="w-4 h-4" aria-hidden="true" />
                )}
              </motion.div>
              <span
                className={`text-[11px] font-mono hidden sm:block transition-colors ${
                  isActive
                    ? 'text-emerald-800 dark:text-[#E8A33D] font-semibold'
                    : isDone
                    ? 'text-emerald-700 dark:text-[#6FCF97] font-medium'
                    : 'text-ink-muted'
                }`}
              >
                {step.label}
              </span>
            </button>
            {idx < STEPS.length - 1 && (
              <div className="w-5 xs:w-8 sm:w-16 h-[2px] mx-0.5 sm:mx-1.5 mb-1 sm:mb-6 rounded bg-border overflow-hidden shrink">
                <motion.div
                  className="h-full w-full origin-left bg-emerald-600 dark:bg-[#6FCF97]"
                  initial={false}
                  animate={{ scaleX: currentStep > step.id ? 1 : 0 }}
                  transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.35, ease: STUDIO_EASE }}
                />
              </div>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

function Field({ label, required, badge, children, error, hint, htmlFor }) {
  const shouldReduceMotion = useReducedMotion();
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={htmlFor} className="text-xs font-semibold text-ink">
          {label}
          {required && (
            <span className="text-red-600 dark:text-[#EF6E6E] ml-0.5" aria-hidden="true">
              *
            </span>
          )}
        </label>
        {badge}
      </div>
      {hint && !error && <p className="text-xs text-ink-muted leading-snug">{hint}</p>}
      {children}
      <AnimatePresence initial={false}>
        {error && (
          <motion.p
            key="field-error"
            role="alert"
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="flex items-center gap-1.5 text-xs font-medium text-red-700 dark:text-[#EF6E6E]"
          >
            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

function StatusBadge({ verified, label }) {
  const shouldReduceMotion = useReducedMotion();
  return verified ? (
    <motion.span
      initial={shouldReduceMotion ? { opacity: 1 } : { scale: 0.88, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={shouldReduceMotion ? { duration: 0 } : SNAPPY_SPRING}
      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-emerald-50 border border-emerald-200 text-emerald-800 dark:bg-[#6FCF97]/15 dark:border-[#6FCF97]/40 dark:text-[#6FCF97]"
    >
      <CheckCircle className="w-3 h-3" aria-hidden="true" /> {label || 'Verified'}
    </motion.span>
  ) : (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono text-ink-muted bg-canvas-subtle border border-border">
      Unverified
    </span>
  );
}

export default function ContactPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const shouldReduceMotion = useReducedMotion();
  const toast = useToast();

  const estimateDetails = location.state?.estimateDetails || null;
  const preselectedService = searchParams.get('service') || searchParams.get('projectType') || '';
  const preselectedFounder = searchParams.get('founder') || '';
  const preselectedProject = searchParams.get('project') || searchParams.get('projectRef') || '';
  const preselectedBudget = searchParams.get('budget') || '';
  const preselectedTimeline = searchParams.get('timeline') || '';
  const preselectedCode = searchParams.get('code') || '';
  const preselectedScope = searchParams.get('scopeSummary') || '';

  const [services, setServices] = useState([]);
  const [settings, setSettings] = useState(null);
  const [step, setStep] = useState(1);

  const recaptchaResetTimerRef = useRef(null);
  const spamReminderTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (recaptchaResetTimerRef.current) clearTimeout(recaptchaResetTimerRef.current);
      if (spamReminderTimerRef.current) clearTimeout(spamReminderTimerRef.current);
    };
  }, []);

  const initialMessage = preselectedScope
    ? preselectedScope
    : preselectedProject
    ? `Hi Syntax Studio team, I am interested in building a solution similar to ${preselectedProject}. Here are some specifics about our requirements:`
    : preselectedFounder
    ? `Hi ${preselectedFounder}, I would like to discuss a project with you.`
    : '';

  const fieldBaseId = useId();
  const [formData, setFormData] = useState(() => {
    const defaults = {
      name: '',
      email: '',
      company: '',
      phone: '',
      projectType: preselectedService || '',
      budget: preselectedBudget || '',
      timeline: preselectedTimeline || '',
      code: preselectedCode || '',
      message: initialMessage,
    };
    try {
      const saved = sessionStorage.getItem('syntax_contact_draft_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return {
            ...defaults,
            name: typeof parsed.name === 'string' ? parsed.name : defaults.name,
            email: typeof parsed.email === 'string' ? parsed.email : defaults.email,
            company: typeof parsed.company === 'string' ? parsed.company : defaults.company,
            phone: typeof parsed.phone === 'string' ? parsed.phone : defaults.phone,
            projectType:
              preselectedService ||
              (typeof parsed.projectType === 'string' ? parsed.projectType : defaults.projectType),
            budget:
              preselectedBudget ||
              (typeof parsed.budget === 'string' ? parsed.budget : defaults.budget),
            timeline:
              preselectedTimeline ||
              (typeof parsed.timeline === 'string' ? parsed.timeline : defaults.timeline),
            code:
              preselectedCode || (typeof parsed.code === 'string' ? parsed.code : defaults.code),
            message:
              initialMessage ||
              (typeof parsed.message === 'string' ? parsed.message : defaults.message),
          };
        }
      }
    } catch {
      /* ignore storage errors */
    }
    return defaults;
  });

  // Ref for reading current phone inside one-time onAuthStateChanged subscription
  const phoneRef = useRef(formData.phone);
  phoneRef.current = formData.phone;

  useEffect(() => {
    try {
      const hasDraftContent = Boolean(
        formData.name.trim() ||
        formData.email.trim() ||
        formData.company.trim() ||
        formData.phone.trim() ||
        formData.code.trim() ||
        formData.message.trim()
      );
      if (hasDraftContent) {
        sessionStorage.setItem('syntax_contact_draft_v1', JSON.stringify(formData));
      } else {
        sessionStorage.removeItem('syntax_contact_draft_v1');
      }
    } catch {
      /* ignore storage quota errors */
    }
  }, [formData]);

  const [appliedDiscount, setAppliedDiscount] = useState(null);
  const [codeFeedback, setCodeFeedback] = useState(null);
  const [termsAccepted, setTermsAccepted] = useState(false);

  const [touched, setTouched] = useState({
    name: false,
    email: false,
    phone: false,
    message: false,
  });
  const phoneValidation = validateIndianPhone(formData.phone);
  const emailValidation = validateEmail(formData.email);

  // Phone OTP
  const [isPhoneVerified, setIsPhoneVerified] = useState(false);
  const [verifiedPhone, setVerifiedPhone] = useState('');
  const [phoneConfirmationResult, setPhoneConfirmationResult] = useState(null);
  const [phoneOtp, setPhoneOtp] = useState('');
  const [phoneOtpSent, setPhoneOtpSent] = useState(false);
  const [phoneSendingOtp, setPhoneSendingOtp] = useState(false);
  const [phoneVerifyingOtp, setPhoneVerifyingOtp] = useState(false);
  const [phoneError, setPhoneError] = useState(null);
  const [phoneTimer, setPhoneTimer] = useState(0);
  const [recaptchaSolved, setRecaptchaSolved] = useState(false);
  const isFirebaseTestNumber =
    phoneValidation.isValid && FIREBASE_TEST_NUMBERS.includes(phoneValidation.e164);

  // Email OTP
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [verifiedEmail, setVerifiedEmail] = useState('');
  const [emailOtp, setEmailOtp] = useState('');
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailSendingOtp, setEmailSendingOtp] = useState(false);
  const [emailVerifyingOtp, setEmailVerifyingOtp] = useState(false);
  const [emailError, setEmailError] = useState(null);
  const [emailSuccess, setEmailSuccess] = useState(null);
  const [emailTimer, setEmailTimer] = useState(0);
  const [emailVerificationProof, setEmailVerificationProof] = useState('');

  // Auth token & submission state
  const [firebaseToken, setFirebaseToken] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);

  const hasAtLeastOneVerified = isEmailVerified || isPhoneVerified;

  useEffect(() => {
    let t = null;
    if (phoneTimer > 0) t = setInterval(() => setPhoneTimer((p) => p - 1), 1000);
    return () => clearInterval(t);
  }, [phoneTimer]);

  useEffect(() => {
    let t = null;
    if (emailTimer > 0) t = setInterval(() => setEmailTimer((p) => p - 1), 1000);
    return () => clearInterval(t);
  }, [emailTimer]);

  useEffect(() => {
    async function loadData() {
      try {
        const [servicesData, settingsData] = await Promise.all([
          getServices(),
          getSettings().catch(() => null),
        ]);
        setServices(servicesData || []);
        setSettings(settingsData || null);
      } catch {
        // Fallback to static defaults
      }
    }
    loadData();
    return () => {
      resetRecaptchaVerifier('recaptcha-container');
    };
  }, []);

  useEffect(() => {
    const verifiedParam = searchParams.get('emailVerified');
    const emailParam = searchParams.get('email');
    const proofParam = searchParams.get('proof');
    const errorParam = searchParams.get('emailError');

    if (verifiedParam === 'true' && emailParam) {
      const decoded = decodeURIComponent(emailParam).trim().toLowerCase();
      setIsEmailVerified(true);
      setVerifiedEmail(decoded);
      if (proofParam) setEmailVerificationProof(decodeURIComponent(proofParam));
      setFormData((p) => ({ ...p, email: decoded }));
      setEmailSuccess('Email verified successfully! You can now submit your inquiry.');
      setEmailError(null);
      setSearchParams({}, { replace: true });
    } else if (errorParam) {
      setEmailError(decodeURIComponent(errorParam));
      if (emailParam) setFormData((p) => ({ ...p, email: decodeURIComponent(emailParam) }));
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Subscribe once to Firebase Auth state (reads current phone via phoneRef)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const token = await user.getIdToken();
          setFirebaseToken(token);
          if (user.phoneNumber) {
            const check = validateIndianPhone(phoneRef.current);
            if (
              check.isValid &&
              (user.phoneNumber === check.e164 || user.phoneNumber.endsWith(check.normalized))
            ) {
              setIsPhoneVerified(true);
              setVerifiedPhone(user.phoneNumber);
            }
          }
        } catch {
          /* token unavailable */
        }
      }
    });
    return () => unsub();
  }, []);

  const currencySymbol = settings?.paymentDetails?.currencySymbol || '₹';
  const projectTypes =
    settings?.projectTypes?.length > 0
      ? settings.projectTypes
      : services?.length > 0
      ? services.filter((s) => s.enabled !== false).map((s) => s.title)
      : ['Custom Engineering'];

  const baseBudgetRanges =
    settings?.budgetRanges?.length > 0
      ? settings.budgetRanges
      : ['₹8,000 – ₹15,000', '₹15,000 – ₹30,000', '₹30,000 – ₹60,000', '₹60,000+'];
  const budgetRanges =
    preselectedBudget && !baseBudgetRanges.includes(preselectedBudget)
      ? [preselectedBudget, ...baseBudgetRanges]
      : baseBudgetRanges;

  const baseTimelineRanges =
    settings?.timelineRanges?.length > 0
      ? settings.timelineRanges
      : ['1 – 2 Weeks (Express)', '2 – 4 Weeks (Standard)', '1 – 2 Months', '2+ Months (Enterprise)'];
  const timelineRanges =
    preselectedTimeline && !baseTimelineRanges.includes(preselectedTimeline)
      ? [preselectedTimeline, ...baseTimelineRanges]
      : baseTimelineRanges;

  const baseProjectTypeOptions = services
    .filter((s) => s.enabled !== false)
    .map((s) => ({
      label:
        s.price > 0
          ? `${s.title} — ${currencySymbol}${Number(s.price).toLocaleString('en-IN')}`
          : s.title,
      value: s.title,
    }));
  const projectTypeOptions =
    preselectedService &&
    baseProjectTypeOptions.length > 0 &&
    !baseProjectTypeOptions.some((o) => o.value.toLowerCase() === preselectedService.toLowerCase())
      ? [{ label: preselectedService, value: preselectedService }, ...baseProjectTypeOptions]
      : baseProjectTypeOptions;

  useEffect(() => {
    setFormData((prev) => {
      const u = { ...prev };
      if (!u.projectType) {
        if (preselectedService) {
          const m = projectTypes.find(
            (p) =>
              p.toLowerCase() === preselectedService.toLowerCase() ||
              preselectedService.toLowerCase().includes(p.toLowerCase())
          );
          u.projectType = m || preselectedService;
        } else if (projectTypes.length > 0) {
          u.projectType = projectTypes[0];
        }
      }
      if (!u.budget) {
        if (preselectedBudget) {
          const m = budgetRanges.find(
            (b) =>
              b.toLowerCase().includes(preselectedBudget.toLowerCase()) ||
              preselectedBudget.toLowerCase().includes(b.toLowerCase())
          );
          u.budget = m || preselectedBudget;
        } else if (budgetRanges.length > 0) {
          u.budget = budgetRanges[0];
        }
      }
      if (!u.timeline) {
        if (preselectedTimeline) {
          const m = timelineRanges.find(
            (t) =>
              t.toLowerCase().includes(preselectedTimeline.toLowerCase()) ||
              preselectedTimeline.toLowerCase().includes(t.toLowerCase())
          );
          u.timeline = m || preselectedTimeline;
        } else if (timelineRanges.length > 0) {
          u.timeline = timelineRanges[0];
        }
      }
      return u;
    });
  }, [preselectedService, preselectedBudget, preselectedTimeline, settings, services]);

  useEffect(() => {
    if (preselectedCode && settings) {
      const activeCode = (
        settings?.promoCode ||
        import.meta.env.VITE_DEFAULT_PROMO_CODE ||
        'syntaxStudio'
      ).trim();
      const discountPercent =
        settings?.discountPercentage ??
        (parseInt(import.meta.env.VITE_DEFAULT_DISCOUNT_PERCENT, 10) || 10);
      const isPromoActive = settings?.promoActive !== false;
      if (isPromoActive && preselectedCode.toLowerCase() === activeCode.toLowerCase()) {
        setAppliedDiscount({
          code: activeCode,
          percent: discountPercent,
          label: settings?.discountLabel || `${discountPercent}% Special Studio Discount`,
        });
        setCodeFeedback(
          `Promo code "${activeCode}" automatically applied. ${discountPercent}% discount activated.`
        );
      }
    }
  }, [preselectedCode, settings]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((p) => ({ ...p, [name]: value }));
    if (name === 'phone') {
      phoneRef.current = value;
      if (isPhoneVerified) {
        const check = validateIndianPhone(value);
        if (!check.isValid || check.e164 !== verifiedPhone) setIsPhoneVerified(false);
      }
      if (phoneOtpSent) {
        setPhoneOtpSent(false);
        setPhoneConfirmationResult(null);
        setPhoneOtp('');
      }
      setRecaptchaSolved(false);
      setPhoneError(null);
    }
    if (name === 'email') {
      if (isEmailVerified && value.trim().toLowerCase() !== verifiedEmail.toLowerCase()) {
        setIsEmailVerified(false);
        setVerifiedEmail('');
        setEmailVerificationProof('');
        setEmailSuccess(null);
      }
      if (emailOtpSent) {
        setEmailOtpSent(false);
        setEmailOtp('');
      }
      setEmailError(null);
    }
  };

  const handleBlur = (field) => setTouched((p) => ({ ...p, [field]: true }));

  const handleApplyCode = () => {
    const input = (formData.code || '').trim();
    if (!input) {
      setCodeFeedback('Please enter a promo code first.');
      setAppliedDiscount(null);
      return;
    }
    const activeCode = (
      settings?.promoCode ||
      import.meta.env.VITE_DEFAULT_PROMO_CODE ||
      'syntaxStudio'
    ).trim();
    const discountPercent =
      settings?.discountPercentage ??
      (parseInt(import.meta.env.VITE_DEFAULT_DISCOUNT_PERCENT, 10) || 10);
    const isPromoActive = settings?.promoActive !== false;
    if (!isPromoActive) {
      setCodeFeedback('This promo code is currently inactive.');
      setAppliedDiscount(null);
      return;
    }
    if (input.toLowerCase() === activeCode.toLowerCase()) {
      setAppliedDiscount({
        code: activeCode,
        percent: discountPercent,
        label: settings?.discountLabel || `${discountPercent}% Special Studio Discount`,
      });
      setCodeFeedback(`Promo code "${activeCode}" applied. ${discountPercent}% discount activated.`);
    } else {
      setAppliedDiscount(null);
      setCodeFeedback('Invalid promo code. Please check the spelling and try again.');
    }
  };

  const handleCodeChange = (e) => {
    setFormData((p) => ({ ...p, code: e.target.value }));
    if (appliedDiscount || codeFeedback) {
      setAppliedDiscount(null);
      setCodeFeedback(null);
    }
  };

  const setupRecaptcha = useCallback(() => {
    try {
      const theme = document.documentElement.classList.contains('dark') ? 'dark' : 'light';
      const verifier = initRecaptchaVerifier('recaptcha-container', {
        size: 'normal',
        theme,
        onSuccess: () => {
          setRecaptchaSolved(true);
          setPhoneError(null);
        },
        onExpired: () => setRecaptchaSolved(false),
        onError: () => setRecaptchaSolved(false),
      });
      if (verifier?.render) verifier.render().catch(() => {});
      return verifier;
    } catch {
      return null;
    }
  }, []);

  const handleResetRecaptcha = () => {
    resetRecaptchaVerifier('recaptcha-container');
    setRecaptchaSolved(false);
    setPhoneError(null);
    if (recaptchaResetTimerRef.current) clearTimeout(recaptchaResetTimerRef.current);
    recaptchaResetTimerRef.current = setTimeout(() => setupRecaptcha(), 100);
  };

  useEffect(() => {
    if (step === 1 && phoneValidation.isValid && !isPhoneVerified && !phoneOtpSent) {
      const t = setTimeout(() => setupRecaptcha(), 150);
      return () => clearTimeout(t);
    }
  }, [step, phoneValidation.isValid, isPhoneVerified, phoneOtpSent, setupRecaptcha]);

  const handleSendPhoneOtp = async () => {
    setTouched((p) => ({ ...p, phone: true }));
    if (!phoneValidation.isValid) {
      setPhoneError(phoneValidation.error);
      return;
    }
    let verifier = window.recaptchaVerifier;
    const container = document.getElementById('recaptcha-container');
    if (!verifier || !container?.hasChildNodes()) verifier = setupRecaptcha();
    if (!recaptchaSolved) {
      setPhoneError("Please check the 'I'm not a robot' security box first.");
      return;
    }
    setPhoneSendingOtp(true);
    setPhoneError(null);
    try {
      const result = await sendPhoneOtp(phoneValidation.e164, verifier);
      setPhoneConfirmationResult(result);
      setPhoneOtpSent(true);
      setPhoneTimer(60);
      setPhoneError(null);
    } catch (err) {
      resetRecaptchaVerifier('recaptcha-container');
      setRecaptchaSolved(false);
      const isBilling =
        err.code === 'auth/billing-not-enabled' ||
        err.message?.toLowerCase().includes('billing-not-enabled');
      if (isBilling)
        setPhoneError('SMS verification is currently unavailable. Please verify via Work Email above.');
      else if (err.code === 'auth/unauthorized-domain')
        setPhoneError('Domain not authorized in Firebase. Please use Work Email verification instead.');
      else if (err.code === 'auth/operation-not-allowed')
        setPhoneError('Phone sign-in is disabled in Firebase Console. Please use Work Email verification.');
      else if (
        err.code === 'auth/captcha-check-failed' ||
        err.code === 'auth/app-not-authorized'
      )
        setPhoneError('Security verification failed. Please check the box again or use Work Email.');
      else if (err.code === 'auth/too-many-requests')
        setPhoneError('Too many attempts. Please wait a few minutes or verify via Work Email.');
      else if (err.code === 'auth/invalid-phone-number')
        setPhoneError('Invalid phone number. Please enter a 10-digit Indian mobile number.');
      else if (err.code === 'auth/quota-exceeded')
        setPhoneError('SMS daily quota reached. Please verify via Work Email instead.');
      else
        setPhoneError(
          err.message || 'Failed to send OTP. Please try again or use Work Email verification.'
        );
    } finally {
      setPhoneSendingOtp(false);
    }
  };

  const handleVerifyPhoneOtp = async () => {
    if (!phoneConfirmationResult) {
      setPhoneError('Please request an OTP first.');
      return;
    }
    if (!phoneOtp || phoneOtp.trim().length !== 6) {
      setPhoneError('Please enter a valid 6-digit code.');
      return;
    }
    setPhoneVerifyingOtp(true);
    setPhoneError(null);
    try {
      const { token } = await confirmPhoneOtp(phoneConfirmationResult, phoneOtp.trim());
      setIsPhoneVerified(true);
      setVerifiedPhone(phoneValidation.e164);
      setFirebaseToken(token);
      setPhoneOtpSent(false);
      setPhoneOtp('');
      setPhoneError(null);
      toast.success('Phone number verified');
    } catch (err) {
      let msg = 'Invalid verification code. Please check and try again.';
      if (err.code === 'auth/code-expired')
        msg = 'Verification code has expired. Please request a new OTP.';
      else if (err.code === 'auth/invalid-verification-code')
        msg = 'Incorrect OTP. Please check and try again.';
      else if (err.message) msg = err.message;
      setPhoneError(msg);
    } finally {
      setPhoneVerifyingOtp(false);
    }
  };

  const handleSendEmailVerification = async () => {
    setTouched((p) => ({ ...p, email: true }));
    if (!emailValidation.isValid) {
      setEmailError(emailValidation.error);
      return;
    }
    setEmailSendingOtp(true);
    setEmailError(null);
    setEmailSuccess(null);
    try {
      const res = await sendVerificationEmailApi(formData.email.trim());
      setEmailOtpSent(true);
      setEmailTimer(res.data?.cooldownSeconds || 60);
      if (res.data?.devFallback && res.data?.devOtp) {
        setEmailSuccess(`Dev Mode: Your OTP is [ ${res.data.devOtp} ]`);
      } else {
        setEmailSuccess(
          res.data?.devNotice
            ? 'Code generated! Check backend terminal for OTP (dev mode).'
            : `Verification email sent to ${formData.email.trim()}. Enter the 6-digit code below.`
        );
        if (spamReminderTimerRef.current) clearTimeout(spamReminderTimerRef.current);
        spamReminderTimerRef.current = setTimeout(() => {
          toast.info("Email sent. Can't find it? Check your spam or promotions folder.");
        }, 1800);
      }
    } catch (err) {
      setEmailError(err.message || 'Failed to send verification email. Please try again.');
    } finally {
      setEmailSendingOtp(false);
    }
  };

  const handleVerifyEmailOtp = async () => {
    if (!emailOtp || emailOtp.trim().length !== 6) {
      setEmailError('Please enter a valid 6-digit code.');
      return;
    }
    setEmailVerifyingOtp(true);
    setEmailError(null);
    try {
      const res = await verifyEmailOtpApi(formData.email.trim(), emailOtp.trim());
      setIsEmailVerified(true);
      setVerifiedEmail(formData.email.trim());
      setEmailVerificationProof(res.data?.verificationProof || '');
      setEmailOtpSent(false);
      setEmailOtp('');
      setEmailSuccess('Email verified successfully! You can now proceed.');
      toast.success('Work email verified');
    } catch (err) {
      let msg = err.message || 'Invalid verification code. Please check and try again.';
      if (err.data?.remainingAttempts !== undefined) {
        msg = `Incorrect code. ${err.data.remainingAttempts} attempt(s) remaining.`;
      }
      setEmailError(msg);
    } finally {
      setEmailVerifyingOtp(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ name: true, email: true, phone: true, message: true });
    setSuccessMessage(null);
    setErrorMessage(null);

    if (!termsAccepted) {
      setErrorMessage('Please accept the Terms & Conditions before submitting.');
      return;
    }
    const schemaCheck = contactInquirySchema.safeParse({
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      message: formData.message,
    });
    if (!schemaCheck.success) {
      setErrorMessage(schemaCheck.error.issues[0]?.message || 'Please review the highlighted fields.');
      return;
    }
    if (!emailValidation.isValid) {
      setErrorMessage(emailValidation.error);
      return;
    }
    if (formData.phone.trim() && !phoneValidation.isValid) {
      setErrorMessage(phoneValidation.error);
      return;
    }
    if (!isEmailVerified && !isPhoneVerified) {
      setErrorMessage(
        'Verification required: Please verify your Work Email or Indian Mobile Number before submitting.'
      );
      return;
    }

    setSubmitting(true);
    try {
      let tokenToUse = null;
      if (isPhoneVerified) tokenToUse = (await getCurrentUserIdToken()) || firebaseToken;

      let verificationMethod = 'email';
      if (isEmailVerified && isPhoneVerified) verificationMethod = 'both';
      else if (isPhoneVerified) verificationMethod = 'phone';

      const payload = {
        name: sanitizeInput(formData.name, 100),
        email: formData.email.trim().toLowerCase(),
        company: sanitizeInput(formData.company, 120),
        phone: formData.phone.trim() ? phoneValidation.e164 : '',
        projectType: sanitizeInput(formData.projectType, 50),
        budget: sanitizeInput(formData.budget, 80),
        timeline: sanitizeInput(formData.timeline, 80),
        code: sanitizePromoCode(formData.code),
        promoCode: sanitizePromoCode(formData.code),
        discountApplied: appliedDiscount ? `${appliedDiscount.percent}% OFF` : null,
        message: sanitizeInput(formData.message, 3000),
        firebaseToken: tokenToUse || '',
        emailVerificationProof: emailVerificationProof || '',
        verificationMethod,
        ...(estimateDetails && typeof estimateDetails === 'object' ? { estimateDetails } : {}),
        termsAccepted: true,
      };

      const res = await submitContact(payload);
      trackEvent('generate_lead', {
        project_type: payload.projectType || 'custom',
        verification_method: verificationMethod,
        has_estimate: Boolean(estimateDetails),
      });
      const okMsg =
        res.message ||
        'Your verified inquiry has been received! Our founders will review it and respond within 24 hours.';
      setSuccessMessage(okMsg);
      toast.success('Inquiry submitted successfully');

      setFormData({
        name: '',
        email: '',
        company: '',
        phone: '',
        projectType: projectTypes[0] || '',
        budget: budgetRanges[0] || '',
        timeline: timelineRanges[0] || '',
        code: '',
        message: '',
      });
      setAppliedDiscount(null);
      setCodeFeedback(null);
      setTermsAccepted(false);
      setTouched({ name: false, email: false, phone: false, message: false });
      setIsEmailVerified(false);
      setIsPhoneVerified(false);
      setVerifiedEmail('');
      setVerifiedPhone('');
      setEmailVerificationProof('');
      setFirebaseToken('');
      setEmailOtp('');
      setEmailOtpSent(false);
      setEmailSuccess(null);
      setStep(1);
      await signOutFirebaseAuth();
      resetRecaptchaVerifier('recaptcha-container');
      try {
        localStorage.removeItem('syntax_contact_draft');
        sessionStorage.removeItem('syntax_contact_draft_v1');
      } catch {
        /* ignore */
      }
    } catch (err) {
      setErrorMessage(err.message || 'Failed to submit inquiry. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const canProceedStep1 = formData.name.trim().length >= 2 && emailValidation.isValid;
  const canProceedStep2 = formData.message.trim().length >= 10;
  const canProceedStep3 = hasAtLeastOneVerified;

  const notifyValidationError = (msg) => {
    setErrorMessage(msg);
    toast.error(msg);
  };

  const contactHighlight = (settings?.contactTitleHighlight || 'Exceptional').trim();
  const rawContactTitle = (settings?.contactTitle || "Let's Build Something").trim();
  const contactTitleBase = rawContactTitle.toLowerCase().endsWith(contactHighlight.toLowerCase())
    ? rawContactTitle.slice(0, rawContactTitle.length - contactHighlight.length).trim()
    : rawContactTitle;

  const contactSchema = {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: 'Start a Project & Contact — Syntax Studio',
    url: `${SITE_ORIGIN}/contact`,
    mainEntity: {
      '@type': 'Organization',
      name: settings?.companyName || 'Syntax Studio',
      url: SITE_ORIGIN,
      email: settings?.contactEmail || 'guptaakshat7795@gmail.com',
    },
  };

  const inputBaseClass =
    'w-full rounded-xl bg-surface dark:bg-[#1A2230] border text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 dark:focus:border-[#E8A33D] dark:focus:ring-[#E8A33D]/20 transition-all';

  return (
    <div className="relative min-h-screen pt-[116px] sm:pt-28 pb-24 overflow-x-clip">
      <SEO
        title="Start a Project & Contact"
        description="Start your web application, SaaS, or API project with Syntax Studio. Verified multi-step intake with 24-hour founder response."
        path="/contact"
        imageAlt="Start a Project with Syntax Studio — Direct Founder Contact"
        structuredData={contactSchema}
      />

      <div className="absolute inset-0 overflow-hidden pointer-events-none -z-10">
        <div className="aurora-glow absolute top-14 left-1/2 -translate-x-1/2 w-[320px] sm:w-[700px] h-[280px] rounded-full" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Hero Header */}
        <div className="text-center mb-14 max-w-4xl mx-auto">
          <Badge
            variant="emerald"
            mono
            size="md"
            icon={<Sparkles className="w-3.5 h-3.5" />}
            className="mb-5"
          >
            {settings?.contactBadge || '// Start a Conversation'}
          </Badge>
          <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl font-bold text-ink mb-5 tracking-tight leading-[1.1]">
            <KineticText
              text={`${contactTitleBase} ${contactHighlight}`}
              highlightWords={contactHighlight.split(/\s+/)}
              highlightClassName="gradient-text-emerald"
            />
          </h1>
          <p className="text-base sm:text-lg text-ink-muted leading-relaxed max-w-2xl mx-auto">
            {settings?.contactSubtitle ||
              'Tell us about your project. We review inquiries directly and respond with technical insights and an estimated scope within 24 hours.'}
          </p>
        </div>

        {/* Stats Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-12 max-w-3xl mx-auto">
          {(settings?.contactStats?.length > 0
            ? settings.contactStats.map((st, idx) => ({
                ...st,
                icon: STATS[idx % STATS.length].icon,
              }))
            : STATS
          ).map(({ value, label, icon: Icon }, idx) => (
            <Reveal key={label} variant="fade-up" delayMs={idx * 65}>
              <Card
                variant="interactive"
                padding="sm"
                className="flex flex-col items-center text-center gap-1 h-full"
              >
                <Icon
                  className="w-4 h-4 text-emerald-700 dark:text-[#E8A33D] mb-1"
                  aria-hidden="true"
                />
                <span className="font-display text-2xl font-bold text-ink tabular-nums">
                  {value}
                </span>
                <span className="text-[11px] font-mono text-ink-muted">{label}</span>
              </Card>
            </Reveal>
          ))}
        </div>

        {/* Main Grid: Form + Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Wizard Form Panel */}
          <div className="lg:col-span-7">
            <Reveal variant="fade-up" delayMs={40}>
              <Card variant="elevated" className="overflow-hidden">
                <div className="px-5 sm:px-8 pt-6 sm:pt-7 pb-0">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-1">
                    <h2 className="font-display text-lg sm:text-xl font-bold text-ink">
                      {STEPS[step - 1].label}
                    </h2>
                    <Badge variant="neutral" mono size="sm" className="self-start sm:self-auto">
                      Step {step} / {STEPS.length}
                    </Badge>
                  </div>
                </div>

                <div className="px-3 sm:px-8 pt-4 sm:pt-5">
                  <StepIndicator
                    currentStep={step}
                    onSelectStep={(targetStep) => {
                      setErrorMessage(null);
                      setStep(targetStep);
                    }}
                    canNavigateTo={(targetStep) =>
                      targetStep <= step ||
                      (targetStep === 2 && canProceedStep1) ||
                      (targetStep === 3 && canProceedStep1 && canProceedStep2) ||
                      (targetStep === 4 && canProceedStep1 && canProceedStep2 && canProceedStep3)
                    }
                  />
                </div>

                {/* Promo Banner */}
                {appliedDiscount && (
                  <div className="mx-4 sm:mx-8 mb-4 p-3 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-[#6FCF97]/40 dark:bg-[#6FCF97]/10 dark:text-[#6FCF97] flex items-center justify-between text-xs font-mono">
                    <span className="flex items-center gap-2 font-semibold">
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      {appliedDiscount.percent}% discount active on your quotation!
                    </span>
                    <Badge variant="mint" mono size="sm" className="uppercase font-bold">
                      {appliedDiscount.code}
                    </Badge>
                  </div>
                )}

                {/* Global alerts */}
                <AnimatePresence initial={false}>
                  {successMessage && (
                    <motion.div
                      key="contact-success"
                      initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                      role="status"
                      className="mx-4 sm:mx-8 mb-4 p-4 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-[#6FCF97]/40 dark:bg-[#6FCF97]/10 dark:text-[#6FCF97] flex items-start gap-3 text-xs font-mono"
                    >
                      <CheckCircle
                        className="w-4 h-4 text-emerald-700 dark:text-[#6FCF97] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{successMessage}</span>
                    </motion.div>
                  )}
                  {errorMessage && (
                    <motion.div
                      key="contact-error"
                      initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                      role="alert"
                      className="mx-4 sm:mx-8 mb-4 p-4 rounded-xl border border-red-200 bg-red-50 text-red-800 dark:border-[#EF6E6E]/40 dark:bg-[#EF6E6E]/10 dark:text-[#EF6E6E] flex items-start gap-3 text-xs font-mono"
                    >
                      <AlertCircle
                        className="w-4 h-4 text-red-700 dark:text-[#EF6E6E] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{errorMessage}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                <form onSubmit={handleSubmit}>
                  <div className="px-4 sm:px-8 pb-8 space-y-5 max-w-full overflow-hidden">
                    <AnimatePresence mode="wait">
                      {/* STEP 1: About You */}
                      {step === 1 && (
                        <motion.div
                          key="step-1"
                          variants={shouldReduceMotion ? undefined : tabPanelVariants}
                          initial={shouldReduceMotion ? { opacity: 1 } : 'initial'}
                          animate="animate"
                          exit={shouldReduceMotion ? { opacity: 0 } : 'exit'}
                          className="space-y-5"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <Field
                              htmlFor={`${fieldBaseId}-name`}
                              label="Full Name"
                              required
                              error={
                                touched.name && !formData.name.trim()
                                  ? 'Full name is required'
                                  : null
                              }
                            >
                              <div className="relative">
                                <User
                                  className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-subtle pointer-events-none"
                                  aria-hidden="true"
                                />
                                <input
                                  id={`${fieldBaseId}-name`}
                                  type="text"
                                  name="name"
                                  required
                                  value={formData.name}
                                  onChange={handleChange}
                                  onBlur={() => handleBlur('name')}
                                  placeholder="Aarav Sharma"
                                  className={`${inputBaseClass} pl-10 pr-3.5 py-2.5 ${
                                    touched.name && !formData.name.trim()
                                      ? 'border-red-400 dark:border-[#EF6E6E]'
                                      : 'border-border hover:border-border-strong'
                                  }`}
                                />
                              </div>
                            </Field>

                            <Field htmlFor={`${fieldBaseId}-company`} label="Company / Organization">
                              <div className="relative">
                                <Building2
                                  className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-subtle pointer-events-none"
                                  aria-hidden="true"
                                />
                                <input
                                  id={`${fieldBaseId}-company`}
                                  type="text"
                                  name="company"
                                  value={formData.company}
                                  onChange={handleChange}
                                  placeholder="Acme Labs"
                                  className={`${inputBaseClass} pl-10 pr-3.5 py-2.5 border-border hover:border-border-strong`}
                                />
                              </div>
                            </Field>
                          </div>

                          {/* Email */}
                          <Field
                            htmlFor={`${fieldBaseId}-email`}
                            label="Work Email Address"
                            required
                            badge={<StatusBadge verified={isEmailVerified} label="Verified" />}
                            error={
                              touched.email && !emailValidation.isValid
                                ? emailValidation.error
                                : null
                            }
                          >
                            <div className="flex flex-col sm:flex-row gap-2">
                              <div className="relative flex-1">
                                <Mail
                                  className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-subtle pointer-events-none"
                                  aria-hidden="true"
                                />
                                <input
                                  id={`${fieldBaseId}-email`}
                                  type="email"
                                  name="email"
                                  required
                                  value={formData.email}
                                  onChange={handleChange}
                                  onBlur={() => handleBlur('email')}
                                  placeholder="founder@company.com"
                                  className={`${inputBaseClass} pl-10 pr-3.5 py-2.5 ${
                                    touched.email && !emailValidation.isValid
                                      ? 'border-red-400 dark:border-[#EF6E6E]'
                                      : 'border-border hover:border-border-strong'
                                  }`}
                                />
                              </div>
                              {!isEmailVerified && (
                                <Button
                                  type="button"
                                  variant="soft"
                                  size="md"
                                  onClick={handleSendEmailVerification}
                                  disabled={
                                    emailSendingOtp ||
                                    !formData.email ||
                                    !emailValidation.isValid ||
                                    emailTimer > 0
                                  }
                                  loading={emailSendingOtp}
                                  leftIcon={!emailSendingOtp ? <Mail className="w-3.5 h-3.5" /> : null}
                                  className="font-mono shrink-0"
                                >
                                  {emailSendingOtp
                                    ? 'Sending...'
                                    : emailTimer > 0
                                    ? `Resend in ${emailTimer}s`
                                    : 'Verify Email'}
                                </Button>
                              )}
                            </div>

                            {emailOtpSent && !isEmailVerified && (
                              <div className="mt-3 p-4 rounded-xl bg-canvas-subtle border border-emerald-200 dark:border-[#5FC8C8]/30 space-y-3 max-w-full overflow-hidden">
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                  <span className="text-xs font-mono text-emerald-800 dark:text-[#5FC8C8] font-semibold flex items-center gap-1.5">
                                    <KeyRound className="w-3.5 h-3.5" aria-hidden="true" /> Enter 6-digit OTP
                                  </span>
                                  {emailTimer > 0 ? (
                                    <span className="text-[11px] font-mono text-ink-muted flex items-center gap-1">
                                      <Clock className="w-3 h-3" aria-hidden="true" /> {emailTimer}s
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={handleSendEmailVerification}
                                      disabled={emailSendingOtp}
                                      className="text-[11px] font-mono text-emerald-700 dark:text-[#E8A33D] hover:underline font-semibold"
                                    >
                                      Resend Code
                                    </button>
                                  )}
                                </div>

                                <input
                                  type="text"
                                  inputMode="numeric"
                                  aria-label="Email 6-digit OTP"
                                  maxLength={6}
                                  value={emailOtp}
                                  onChange={(e) => setEmailOtp(e.target.value.replace(/\D/g, ''))}
                                  placeholder="······"
                                  className="w-full block px-2 py-3 rounded-xl bg-surface border border-border font-mono text-xl sm:text-2xl font-bold text-ink focus:border-emerald-600 dark:focus:border-[#E8A33D] outline-none text-center placeholder:text-ink-subtle/40"
                                  style={{ letterSpacing: 'clamp(0.12em, 2vw, 0.28em)' }}
                                />

                                <Button
                                  type="button"
                                  variant="primary"
                                  size="md"
                                  fullWidth
                                  loading={emailVerifyingOtp}
                                  onClick={handleVerifyEmailOtp}
                                  disabled={emailVerifyingOtp || emailOtp.length !== 6}
                                  leftIcon={
                                    !emailVerifyingOtp ? <CheckCircle className="w-4 h-4" /> : null
                                  }
                                >
                                  {emailVerifyingOtp ? 'Verifying...' : 'Confirm OTP'}
                                </Button>

                                <p className="text-[11px] font-mono text-ink-muted flex items-start gap-1.5 leading-relaxed">
                                  <Mail
                                    className="w-3.5 h-3.5 text-emerald-700 dark:text-[#5FC8C8] shrink-0 mt-0.5"
                                    aria-hidden="true"
                                  />
                                  <span>
                                    Prefer a link? Click <strong>Verify Email</strong> in the email sent to your inbox.
                                  </span>
                                </p>
                              </div>
                            )}

                            {emailSuccess && (
                              <div className="mt-2 flex items-start gap-1.5 text-xs font-mono text-emerald-700 dark:text-[#6FCF97] font-medium">
                                <CheckCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                                <span className="break-words">{emailSuccess}</span>
                              </div>
                            )}
                            {emailError && (
                              <div className="mt-2 flex items-start gap-1.5 text-xs font-mono text-red-700 dark:text-[#EF6E6E] font-medium">
                                <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                                <span className="break-words">{emailError}</span>
                              </div>
                            )}
                          </Field>

                          {/* Phone */}
                          <Field
                            htmlFor={`${fieldBaseId}-phone`}
                            label="Indian Mobile Number"
                            badge={<StatusBadge verified={isPhoneVerified} label="Verified (+91)" />}
                            error={
                              touched.phone && formData.phone && !phoneValidation.isValid
                                ? phoneValidation.error
                                : null
                            }
                            hint={
                              !isPhoneVerified && !formData.phone
                                ? 'Optional but recommended. Supports +91 Indian numbers only.'
                                : undefined
                            }
                          >
                            <div className="flex flex-col sm:flex-row gap-2">
                              <div className="flex flex-1 rounded-xl border border-border bg-surface dark:bg-[#1A2230] focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-600/15 dark:focus-within:border-[#E8A33D] dark:focus-within:ring-[#E8A33D]/20 overflow-hidden transition-all">
                                <span className="px-3.5 py-2.5 bg-canvas-subtle dark:bg-[#222C3D] border-r border-border font-mono text-sm text-emerald-800 dark:text-[#5FC8C8] font-semibold flex items-center shrink-0 gap-1.5">
                                  🇮🇳 <span>+91</span>
                                </span>
                                <input
                                  id={`${fieldBaseId}-phone`}
                                  type="tel"
                                  name="phone"
                                  value={formData.phone}
                                  onChange={handleChange}
                                  onBlur={() => handleBlur('phone')}
                                  maxLength={15}
                                  placeholder="98765 43210"
                                  className="w-full px-3.5 py-2.5 bg-transparent text-sm text-ink placeholder:text-ink-subtle focus:outline-none"
                                />
                              </div>
                              {!isPhoneVerified && (
                                <Button
                                  type="button"
                                  variant={recaptchaSolved ? 'primary' : 'outline'}
                                  size="md"
                                  onClick={handleSendPhoneOtp}
                                  disabled={
                                    phoneSendingOtp ||
                                    !formData.phone ||
                                    !phoneValidation.isValid ||
                                    phoneTimer > 0
                                  }
                                  loading={phoneSendingOtp}
                                  leftIcon={
                                    !phoneSendingOtp ? (
                                      recaptchaSolved ? (
                                        <Send className="w-3.5 h-3.5" />
                                      ) : (
                                        <Phone className="w-3.5 h-3.5" />
                                      )
                                    ) : null
                                  }
                                  className="font-mono shrink-0"
                                >
                                  {phoneSendingOtp
                                    ? 'Sending...'
                                    : phoneTimer > 0
                                    ? `Resend in ${phoneTimer}s`
                                    : recaptchaSolved
                                    ? 'Send OTP'
                                    : 'Verify Phone'}
                                </Button>
                              )}
                            </div>

                            {!isPhoneVerified && !phoneOtpSent && phoneValidation.isValid && (
                              <div className="mt-2 space-y-2">
                                <div className="flex items-center justify-between text-xs font-mono">
                                  <span className="text-ink-muted flex items-center gap-1.5">
                                    <ShieldCheck
                                      className={`w-3.5 h-3.5 ${
                                        recaptchaSolved
                                          ? 'text-emerald-700 dark:text-[#6FCF97]'
                                          : 'text-amber-600 dark:text-[#E8A33D]'
                                      }`}
                                      aria-hidden="true"
                                    />
                                    {recaptchaSolved
                                      ? "Security passed — click 'Send OTP'"
                                      : 'Security check required:'}
                                  </span>
                                  {!recaptchaSolved && (
                                    <button
                                      type="button"
                                      onClick={handleResetRecaptcha}
                                      className="text-emerald-700 dark:text-[#5FC8C8] hover:underline text-[11px] font-semibold"
                                    >
                                      Reload
                                    </button>
                                  )}
                                </div>
                                {isFirebaseTestNumber && (
                                  <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 dark:bg-[#E8A33D]/10 dark:border-[#E8A33D]/30 dark:text-[#E8A33D] text-xs font-mono flex items-center gap-2">
                                    <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                    <span>
                                      Test number detected — use OTP <strong>123456</strong>
                                    </span>
                                  </div>
                                )}
                              </div>
                            )}

                            <div
                              style={{
                                display:
                                  !isPhoneVerified && !phoneOtpSent && phoneValidation.isValid
                                    ? 'block'
                                    : 'none',
                              }}
                              className="overflow-x-auto py-1 max-w-full"
                            >
                              <div
                                id="recaptcha-container"
                                className="origin-left scale-[0.8] xs:scale-[0.88] sm:scale-100 min-h-[78px] max-w-full"
                              />
                            </div>

                            {phoneOtpSent && !isPhoneVerified && (
                              <div className="mt-3 p-4 rounded-xl bg-canvas-subtle border border-emerald-200 dark:border-[#E8A33D]/30 space-y-3 max-w-full overflow-hidden">
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                  <span className="text-xs font-mono text-emerald-800 dark:text-[#E8A33D] font-semibold flex items-center gap-1.5 min-w-0">
                                    <KeyRound className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                    <span className="truncate">OTP → {phoneValidation.display}</span>
                                  </span>
                                  {phoneTimer > 0 ? (
                                    <span className="text-[11px] font-mono text-ink-muted shrink-0 flex items-center gap-1">
                                      <Clock className="w-3 h-3" aria-hidden="true" />
                                      {phoneTimer}s
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={handleSendPhoneOtp}
                                      disabled={phoneSendingOtp}
                                      className="text-[11px] font-mono text-emerald-700 dark:text-[#5FC8C8] hover:underline font-semibold shrink-0"
                                    >
                                      Resend OTP
                                    </button>
                                  )}
                                </div>

                                {isFirebaseTestNumber && (
                                  <p className="text-xs font-mono text-amber-800 dark:text-[#E8A33D] flex items-center gap-1">
                                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" /> Test mode — use code{' '}
                                    <strong>123456</strong>
                                  </p>
                                )}

                                <input
                                  type="text"
                                  inputMode="numeric"
                                  aria-label="Phone 6-digit OTP"
                                  maxLength={6}
                                  value={phoneOtp}
                                  onChange={(e) => setPhoneOtp(e.target.value.replace(/\D/g, ''))}
                                  placeholder="······"
                                  className="w-full block px-2 py-3 rounded-xl bg-surface border border-border font-mono text-xl sm:text-2xl font-bold text-ink focus:border-emerald-600 dark:focus:border-[#E8A33D] outline-none text-center placeholder:text-ink-subtle/40"
                                  style={{ letterSpacing: 'clamp(0.12em, 2vw, 0.28em)' }}
                                />

                                <Button
                                  type="button"
                                  variant="primary"
                                  size="md"
                                  fullWidth
                                  loading={phoneVerifyingOtp}
                                  onClick={handleVerifyPhoneOtp}
                                  disabled={phoneVerifyingOtp || phoneOtp.length !== 6}
                                  leftIcon={
                                    !phoneVerifyingOtp ? <CheckCircle className="w-4 h-4" /> : null
                                  }
                                >
                                  {phoneVerifyingOtp ? 'Verifying...' : 'Confirm OTP'}
                                </Button>
                              </div>
                            )}

                            {phoneError && (
                              <div className="mt-2 space-y-0.5 max-w-full overflow-hidden">
                                <p className="flex items-start gap-1.5 text-xs font-mono text-red-700 dark:text-[#EF6E6E] break-words">
                                  <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                                  <span className="break-words">{phoneError}</span>
                                </p>
                                <p className="text-[11px] font-mono text-ink-muted pl-5">
                                  Tip: You can also verify instantly via Work Email above.
                                </p>
                              </div>
                            )}
                          </Field>
                        </motion.div>
                      )}

                      {/* STEP 2: Project Details */}
                      {step === 2 && (
                        <motion.div
                          key="step-2"
                          variants={shouldReduceMotion ? undefined : tabPanelVariants}
                          initial={shouldReduceMotion ? { opacity: 1 } : 'initial'}
                          animate="animate"
                          exit={shouldReduceMotion ? { opacity: 0 } : 'exit'}
                          className="space-y-5"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <Field htmlFor={`${fieldBaseId}-projectType`} label="Project Type" required>
                              <div className="relative">
                                <Layers
                                  className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-subtle pointer-events-none z-10"
                                  aria-hidden="true"
                                />
                                <select
                                  id={`${fieldBaseId}-projectType`}
                                  name="projectType"
                                  value={formData.projectType}
                                  onChange={handleChange}
                                  className={`${inputBaseClass} pl-10 pr-3 py-2.5 border-border hover:border-border-strong`}
                                >
                                  {projectTypeOptions.length > 0
                                    ? projectTypeOptions.map((o) => (
                                        <option key={o.value} value={o.value}>
                                          {o.label}
                                        </option>
                                      ))
                                    : projectTypes.map((t) => (
                                        <option key={t} value={t}>
                                          {t}
                                        </option>
                                      ))}
                                </select>
                              </div>
                            </Field>

                            <Field
                              htmlFor={`${fieldBaseId}-budget`}
                              label={`Budget (${settings?.paymentDetails?.currencyCode || 'INR'} ${currencySymbol})`}
                              required
                            >
                              <div className="relative">
                                <Wallet
                                  className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-subtle pointer-events-none"
                                  aria-hidden="true"
                                />
                                <select
                                  id={`${fieldBaseId}-budget`}
                                  name="budget"
                                  value={formData.budget}
                                  onChange={handleChange}
                                  className={`${inputBaseClass} pl-10 pr-3 py-2.5 border-border hover:border-border-strong`}
                                >
                                  {budgetRanges.map((b) => (
                                    <option key={b} value={b}>
                                      {b}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </Field>

                            <Field htmlFor={`${fieldBaseId}-timeline`} label="Timeline" required>
                              <div className="relative">
                                <Calendar
                                  className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-subtle pointer-events-none"
                                  aria-hidden="true"
                                />
                                <select
                                  id={`${fieldBaseId}-timeline`}
                                  name="timeline"
                                  value={formData.timeline}
                                  onChange={handleChange}
                                  className={`${inputBaseClass} pl-10 pr-3 py-2.5 border-border hover:border-border-strong`}
                                >
                                  {timelineRanges.map((t) => (
                                    <option key={t} value={t}>
                                      {t}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </Field>
                          </div>

                          {/* Promo Code */}
                          <Field
                            htmlFor={`${fieldBaseId}-code`}
                            label="Promo / Referral Code"
                            badge={
                              appliedDiscount ? (
                                <Badge variant="emerald" mono size="sm" icon={<CheckCircle className="w-3 h-3" />}>
                                  {appliedDiscount.percent}% Off
                                </Badge>
                              ) : (
                                <span className="text-[11px] font-mono text-ink-muted">Optional</span>
                              )
                            }
                          >
                            <div className="flex gap-2">
                              <div className="flex flex-1 rounded-xl border border-border bg-surface dark:bg-[#1A2230] focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-600/15 dark:focus-within:border-[#E8A33D] dark:focus-within:ring-[#E8A33D]/20 overflow-hidden transition-all">
                                <span className="px-3.5 py-2.5 bg-canvas-subtle dark:bg-[#222C3D] border-r border-border font-mono text-sm text-emerald-700 dark:text-[#E8A33D] flex items-center shrink-0">
                                  <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                                </span>
                                <input
                                  id={`${fieldBaseId}-code`}
                                  type="text"
                                  name="code"
                                  value={formData.code}
                                  onChange={handleCodeChange}
                                  placeholder="STUDIO10"
                                  className="w-full px-3.5 py-2.5 bg-transparent text-sm text-ink font-mono focus:outline-none uppercase tracking-widest placeholder:text-ink-subtle"
                                />
                              </div>
                              <Button
                                type="button"
                                variant="soft"
                                size="md"
                                onClick={handleApplyCode}
                                disabled={!formData.code.trim()}
                                leftIcon={<Sparkles className="w-3.5 h-3.5" />}
                                className="font-mono shrink-0"
                              >
                                Apply
                              </Button>
                            </div>
                            {codeFeedback && (
                              <p
                                className={`flex items-center gap-1.5 text-xs font-mono mt-1 ${
                                  appliedDiscount
                                    ? 'text-emerald-700 dark:text-[#6FCF97]'
                                    : 'text-red-700 dark:text-[#EF6E6E]'
                                }`}
                              >
                                {appliedDiscount ? (
                                  <CheckCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                ) : (
                                  <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                )}
                                <span>{codeFeedback}</span>
                              </p>
                            )}
                          </Field>

                          {/* Message */}
                          <Field
                            htmlFor={`${fieldBaseId}-message`}
                            label="Project Details / Problem Statement"
                            required
                            error={
                              touched.message &&
                              (!formData.message.trim() || formData.message.trim().length < 10)
                                ? 'Please provide project details (minimum 10 characters)'
                                : null
                            }
                          >
                            <div className="relative">
                              <MessageSquare
                                className="w-4 h-4 absolute left-3.5 top-3.5 text-ink-subtle pointer-events-none"
                                aria-hidden="true"
                              />
                              <textarea
                                id={`${fieldBaseId}-message`}
                                name="message"
                                required
                                rows={5}
                                maxLength={3000}
                                value={formData.message}
                                onChange={handleChange}
                                onBlur={() => handleBlur('message')}
                                placeholder="Share your goals, key workflows, and target launch window..."
                                className={`${inputBaseClass} pl-10 pr-3.5 py-2.5 resize-y ${
                                  touched.message &&
                                  (!formData.message.trim() || formData.message.trim().length < 10)
                                    ? 'border-red-400 dark:border-[#EF6E6E]'
                                    : 'border-border hover:border-border-strong'
                                }`}
                              />
                            </div>
                            <p className="flex items-center justify-end text-[11px] font-mono text-ink-muted tabular-nums">
                              {formData.message.trim().length} / 3000 chars
                            </p>
                          </Field>
                        </motion.div>
                      )}

                      {/* STEP 3: Verify */}
                      {step === 3 && (
                        <motion.div
                          key="step-3"
                          variants={shouldReduceMotion ? undefined : tabPanelVariants}
                          initial={shouldReduceMotion ? { opacity: 1 } : 'initial'}
                          animate="animate"
                          exit={shouldReduceMotion ? { opacity: 0 } : 'exit'}
                          className="space-y-5"
                        >
                          <p className="text-sm text-ink-muted">
                            To prevent spam, at least <strong className="text-ink">one contact method</strong> must be verified before submission.
                          </p>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div
                              className={`p-5 rounded-2xl border transition-colors ${
                                isEmailVerified
                                  ? 'border-emerald-300 bg-emerald-50/70 dark:border-[#6FCF97]/40 dark:bg-[#6FCF97]/10'
                                  : 'border-border bg-canvas-subtle'
                              }`}
                            >
                              <div className="flex items-center gap-3 mb-3">
                                <div
                                  className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                                    isEmailVerified
                                      ? 'bg-emerald-700 text-white dark:bg-[#6FCF97] dark:text-[#0B0F14]'
                                      : 'bg-surface border border-border text-ink-muted'
                                  }`}
                                >
                                  <Mail className="w-4 h-4" aria-hidden="true" />
                                </div>
                                <p className="text-sm font-semibold text-ink font-mono">Work Email</p>
                                <div className="ml-auto">
                                  <StatusBadge verified={isEmailVerified} label="Verified" />
                                </div>
                              </div>
                              {isEmailVerified ? (
                                <p className="text-xs font-mono text-emerald-800 dark:text-[#6FCF97] flex items-center gap-1.5 break-all">
                                  <CheckCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                  <span>{verifiedEmail}</span>
                                </p>
                              ) : (
                                <div className="space-y-2.5">
                                  <div className="flex items-center justify-between gap-2 text-xs font-mono text-ink-muted">
                                    <span className="truncate">{formData.email || 'No email entered'}</span>
                                    <Button
                                      type="button"
                                      variant="soft"
                                      size="sm"
                                      onClick={handleSendEmailVerification}
                                      disabled={
                                        emailSendingOtp ||
                                        !formData.email ||
                                        !emailValidation.isValid ||
                                        emailTimer > 0
                                      }
                                      loading={emailSendingOtp}
                                      className="font-mono shrink-0"
                                    >
                                      {emailTimer > 0 ? `${emailTimer}s` : emailOtpSent ? 'Resend' : 'Send Code'}
                                    </Button>
                                  </div>

                                  {emailOtpSent && (
                                    <div className="flex items-center gap-2">
                                      <input
                                        type="text"
                                        inputMode="numeric"
                                        aria-label="Step 3 Email 6-digit OTP"
                                        maxLength={6}
                                        value={emailOtp}
                                        onChange={(e) => setEmailOtp(e.target.value.replace(/\D/g, ''))}
                                        placeholder="6-digit OTP"
                                        className="min-w-0 flex-1 px-3 py-2 rounded-lg bg-surface border border-border font-mono text-sm font-bold text-ink focus:border-emerald-600 dark:focus:border-[#E8A33D] outline-none tracking-widest text-center"
                                      />
                                      <Button
                                        type="button"
                                        variant="primary"
                                        size="sm"
                                        loading={emailVerifyingOtp}
                                        onClick={handleVerifyEmailOtp}
                                        disabled={emailVerifyingOtp || emailOtp.length !== 6}
                                        className="font-mono shrink-0"
                                      >
                                        Confirm
                                      </Button>
                                    </div>
                                  )}

                                  {emailError && (
                                    <p className="text-[11px] font-mono text-red-700 dark:text-[#EF6E6E] break-words">
                                      {emailError}
                                    </p>
                                  )}
                                  {emailSuccess && (
                                    <p className="text-[11px] font-mono text-emerald-700 dark:text-[#6FCF97] break-words">
                                      {emailSuccess}
                                    </p>
                                  )}
                                </div>
                              )}
                            </div>

                            <div
                              className={`p-5 rounded-2xl border transition-colors ${
                                isPhoneVerified
                                  ? 'border-emerald-300 bg-emerald-50/70 dark:border-[#6FCF97]/40 dark:bg-[#6FCF97]/10'
                                  : 'border-border bg-canvas-subtle'
                              }`}
                            >
                              <div className="flex items-center gap-3 mb-3">
                                <div
                                  className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                                    isPhoneVerified
                                      ? 'bg-emerald-700 text-white dark:bg-[#6FCF97] dark:text-[#0B0F14]'
                                      : 'bg-surface border border-border text-ink-muted'
                                  }`}
                                >
                                  <Phone className="w-4 h-4" aria-hidden="true" />
                                </div>
                                <p className="text-sm font-semibold text-ink font-mono">Phone (India)</p>
                                <div className="ml-auto">
                                  <StatusBadge verified={isPhoneVerified} label="Verified" />
                                </div>
                              </div>
                              {isPhoneVerified ? (
                                <p className="text-xs font-mono text-emerald-800 dark:text-[#6FCF97] flex items-center gap-1.5">
                                  <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                                  {verifiedPhone}
                                </p>
                              ) : (
                                <div className="space-y-2.5">
                                  <div className="flex items-center gap-2">
                                    <input
                                      type="tel"
                                      name="phone"
                                      aria-label="Indian mobile number for verification"
                                      value={formData.phone}
                                      onChange={handleChange}
                                      maxLength={15}
                                      placeholder="+91 98765 43210"
                                      className="min-w-0 flex-1 px-3 py-2 rounded-lg bg-surface border border-border font-mono text-xs text-ink focus:border-emerald-600 dark:focus:border-[#E8A33D] outline-none"
                                    />
                                    <Button
                                      type="button"
                                      variant={recaptchaSolved ? 'primary' : 'outline'}
                                      size="sm"
                                      onClick={handleSendPhoneOtp}
                                      disabled={
                                        phoneSendingOtp ||
                                        !formData.phone ||
                                        !phoneValidation.isValid ||
                                        phoneTimer > 0
                                      }
                                      loading={phoneSendingOtp}
                                      className="font-mono shrink-0"
                                    >
                                      {phoneTimer > 0 ? `${phoneTimer}s` : recaptchaSolved ? 'Send OTP' : 'Verify'}
                                    </Button>
                                  </div>

                                  {step === 3 && !phoneOtpSent && phoneValidation.isValid && (
                                    <div className="overflow-x-auto max-w-full">
                                      <div id="recaptcha-container" className="origin-left scale-[0.78] sm:scale-90 min-h-[70px]" />
                                    </div>
                                  )}

                                  {phoneOtpSent && (
                                    <div className="flex items-center gap-2">
                                      <input
                                        type="text"
                                        inputMode="numeric"
                                        aria-label="Step 3 Phone 6-digit OTP"
                                        maxLength={6}
                                        value={phoneOtp}
                                        onChange={(e) => setPhoneOtp(e.target.value.replace(/\D/g, ''))}
                                        placeholder="6-digit OTP"
                                        className="min-w-0 flex-1 px-3 py-2 rounded-lg bg-surface border border-border font-mono text-sm font-bold text-ink focus:border-emerald-600 dark:focus:border-[#E8A33D] outline-none tracking-widest text-center"
                                      />
                                      <Button
                                        type="button"
                                        variant="primary"
                                        size="sm"
                                        loading={phoneVerifyingOtp}
                                        onClick={handleVerifyPhoneOtp}
                                        disabled={phoneVerifyingOtp || phoneOtp.length !== 6}
                                        className="font-mono shrink-0"
                                      >
                                        Confirm
                                      </Button>
                                    </div>
                                  )}

                                  {phoneError && (
                                    <p className="text-[11px] font-mono text-red-700 dark:text-[#EF6E6E] break-words">
                                      {phoneError}
                                    </p>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>

                          <div
                            className={`p-4 rounded-xl border font-mono text-xs flex items-start gap-3 ${
                              hasAtLeastOneVerified
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-[#6FCF97]/40 dark:bg-[#6FCF97]/10 dark:text-[#6FCF97]'
                                : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-[#E8A33D]/40 dark:bg-[#E8A33D]/10 dark:text-[#E8A33D]'
                            }`}
                          >
                            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                            <div>
                              {hasAtLeastOneVerified ? (
                                <>
                                  <strong>Ready to submit!</strong> Your identity has been verified. Click
                                  Review &amp; Submit to inspect your summary.
                                </>
                              ) : (
                                <>
                                  <strong>Verification required.</strong> Verify your Work Email or Indian
                                  Mobile Number right above to unlock submission.
                                </>
                              )}
                            </div>
                          </div>
                        </motion.div>
                      )}

                      {/* STEP 4: Review & Submit */}
                      {step === 4 && (
                        <motion.div
                          key="step-4"
                          variants={shouldReduceMotion ? undefined : tabPanelVariants}
                          initial={shouldReduceMotion ? { opacity: 1 } : 'initial'}
                          animate="animate"
                          exit={shouldReduceMotion ? { opacity: 0 } : 'exit'}
                          className="space-y-5"
                        >
                          <div className="p-5 rounded-2xl border border-border bg-canvas-subtle space-y-3">
                            <p className="text-xs font-mono text-emerald-800 dark:text-[#E8A33D] font-semibold uppercase tracking-wider mb-2">
                              // Inquiry Summary
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-xs font-mono">
                              {[
                                { label: 'Name', value: formData.name, icon: User },
                                { label: 'Email', value: formData.email, icon: Mail },
                                { label: 'Company', value: formData.company || '—', icon: Building2 },
                                {
                                  label: 'Phone',
                                  value: formData.phone ? phoneValidation.display : '—',
                                  icon: Phone,
                                },
                                { label: 'Project Type', value: formData.projectType || '—', icon: Layers },
                                { label: 'Budget', value: formData.budget || '—', icon: Wallet },
                                { label: 'Timeline', value: formData.timeline || '—', icon: Calendar },
                                {
                                  label: 'Promo Code',
                                  value: appliedDiscount
                                    ? `${appliedDiscount.code} (${appliedDiscount.percent}% off)`
                                    : '—',
                                  icon: Tag,
                                },
                              ].map(({ label, value, icon: Icon }) => (
                                <div key={label} className="flex items-start gap-2">
                                  <Icon className="w-3.5 h-3.5 text-ink-subtle shrink-0 mt-0.5" aria-hidden="true" />
                                  <div>
                                    <span className="text-ink-muted">{label}: </span>
                                    <span className="text-ink font-medium break-all">{value}</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                            <div className="pt-2 border-t border-border">
                              <p className="text-[11px] font-mono text-ink-muted mb-1 flex items-center gap-1.5">
                                <MessageSquare className="w-3 h-3" aria-hidden="true" /> Project Details
                              </p>
                              <p className="text-xs text-ink-muted line-clamp-3 leading-relaxed">
                                {formData.message || '—'}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-2.5 font-mono text-xs">
                            <Badge
                              variant={isEmailVerified ? 'emerald' : 'neutral'}
                              mono
                              size="md"
                              icon={<Mail className="w-3.5 h-3.5" />}
                            >
                              Email {isEmailVerified ? '✓' : '—'}
                            </Badge>
                            <Badge
                              variant={isPhoneVerified ? 'emerald' : 'neutral'}
                              mono
                              size="md"
                              icon={<Phone className="w-3.5 h-3.5" />}
                            >
                              Phone {isPhoneVerified ? '✓' : '—'}
                            </Badge>
                          </div>

                          <label className="flex items-start gap-3 cursor-pointer group">
                            <input
                              type="checkbox"
                              checked={termsAccepted}
                              onChange={(e) => setTermsAccepted(e.target.checked)}
                              className="mt-1 w-4 h-4 rounded border-border text-emerald-700 dark:text-[#E8A33D] focus:ring-emerald-600 dark:focus:ring-[#E8A33D] accent-emerald-700 dark:accent-[#E8A33D]"
                            />
                            <span className="text-xs text-ink-muted font-mono leading-relaxed group-hover:text-ink transition-colors">
                              I have read and agree to the{' '}
                              <a
                                href="/terms"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-emerald-700 dark:text-[#5FC8C8] font-semibold hover:underline"
                              >
                                Terms &amp; Conditions
                              </a>{' '}
                              and{' '}
                              <a
                                href="/privacy"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-emerald-700 dark:text-[#5FC8C8] font-semibold hover:underline"
                              >
                                Privacy Policy
                              </a>{' '}
                              of Syntax Studio. *
                            </span>
                          </label>

                          <MagneticButton className="w-full" strength={0.12}>
                            <Button
                              type="submit"
                              variant="primary"
                              size="lg"
                              fullWidth
                              loading={submitting}
                              disabled={submitting || !hasAtLeastOneVerified || !termsAccepted}
                              rightIcon={!submitting ? <Send className="w-4 h-4" /> : null}
                            >
                              {submitting ? 'Transmitting inquiry...' : 'Send Project Inquiry'}
                            </Button>
                          </MagneticButton>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Step Navigation */}
                    <div className="flex items-center justify-between pt-4 border-t border-border">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setStep((s) => Math.max(1, s - 1))}
                        disabled={step === 1}
                        leftIcon={<ChevronLeft className="w-4 h-4" />}
                        className="font-mono"
                      >
                        Back
                      </Button>

                      {step < 4 && (
                        <Button
                          type="button"
                          variant={step === 3 && !canProceedStep3 ? 'secondary' : 'primary'}
                          size="sm"
                          disabled={step === 3 && !canProceedStep3}
                          rightIcon={<ChevronRight className="w-4 h-4" />}
                          className="font-mono"
                          onClick={() => {
                            if (step === 1) {
                              setTouched((p) => ({ ...p, name: true, email: true }));
                              if (!canProceedStep1) {
                                if (!formData.name.trim())
                                  notifyValidationError('Please enter your full name to continue.');
                                else
                                  notifyValidationError('Please enter a valid email address to continue.');
                                return;
                              }
                            }
                            if (step === 2) {
                              setTouched((p) => ({ ...p, message: true }));
                              if (!canProceedStep2) {
                                notifyValidationError(
                                  'Please describe your project (at least 10 characters) to continue.'
                                );
                                return;
                              }
                            }
                            if (step === 3 && !canProceedStep3) {
                              notifyValidationError(
                                'Verification required — please verify your Work Email or Indian Mobile Number before proceeding.'
                              );
                              return;
                            }
                            setErrorMessage(null);
                            setStep((s) => Math.min(4, s + 1));
                          }}
                        >
                          {step === 3 ? 'Review & Submit' : 'Continue'}
                        </Button>
                      )}
                    </div>
                  </div>
                </form>
              </Card>
            </Reveal>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-5 space-y-6">
            {/* Process steps */}
            <Reveal variant="fade-up" delayMs={80}>
              <Card padding="lg" className="space-y-4">
                <p className="text-xs font-mono text-emerald-700 dark:text-[#E8A33D] font-semibold uppercase tracking-wider">
                  // How We Work
                </p>
                <div className="space-y-4">
                  {PROCESS_STEPS.map((s, i) => (
                    <Reveal key={s.num} variant="fade-up" delayMs={i * 70}>
                      <div className="relative flex gap-4">
                        <div className="flex flex-col items-center shrink-0">
                          <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 dark:bg-[#1A2230] dark:border-[#26303F] flex items-center justify-center font-mono text-xs font-bold text-emerald-800 dark:text-[#E8A33D]">
                            {s.num}
                          </div>
                          {i < PROCESS_STEPS.length - 1 && (
                            <div className="w-px flex-1 bg-border mt-2 min-h-[14px]" aria-hidden="true" />
                          )}
                        </div>
                        <div className="pb-1">
                          <p className="text-sm font-semibold text-ink mb-0.5">{s.title}</p>
                          <p className="text-xs text-ink-muted leading-relaxed">{s.desc}</p>
                        </div>
                      </div>
                    </Reveal>
                  ))}
                </div>
              </Card>
            </Reveal>

            {/* Studio payment & milestone terms */}
            {settings?.paymentDetails?.enabled !== false && settings?.paymentDetails && (
              <Reveal variant="fade-up" delayMs={140}>
                <Card padding="lg" className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-mono text-teal-700 dark:text-[#5FC8C8] font-semibold uppercase tracking-wider">
                      // Billing &amp; Payment Terms
                    </p>
                    <Link
                      viewTransition
                      to="/services#payment-details"
                      className="text-xs font-mono text-emerald-700 dark:text-[#E8A33D] font-semibold hover:underline"
                    >
                      view_details() ↗
                    </Link>
                  </div>
                  {(settings.paymentDetails.milestoneBreakdown || []).length > 0 && (
                    <div className="space-y-1.5">
                      {settings.paymentDetails.milestoneBreakdown.map((ms, i) => (
                        <div
                          key={i}
                          className="flex items-center justify-between text-xs font-mono text-ink-muted"
                        >
                          <span className="truncate pr-2">{ms.label}</span>
                          <span className="text-emerald-700 dark:text-[#E8A33D] font-bold shrink-0 tabular-nums">
                            {ms.percentage}%
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                  {settings.paymentDetails.showUpiDetails !== false && settings.paymentDetails.upiId && (
                    <p className="text-xs font-mono text-ink-muted pt-2 border-t border-border">
                      UPI: <span className="text-ink font-medium">{settings.paymentDetails.upiId}</span>
                    </p>
                  )}
                  {settings.paymentDetails.gstEnabled && (
                    <p className="text-xs font-mono text-ink-muted">
                      GST: <span className="text-ink font-medium">{settings.paymentDetails.gstPercentage}%</span>
                      {settings.paymentDetails.gstNumber ? ` (${settings.paymentDetails.gstNumber})` : ''}
                    </p>
                  )}
                  {settings.paymentDetails.showPaymentLink !== false && settings.paymentDetails.paymentLink && (
                    <SafeExternalLink
                      href={settings.paymentDetails.paymentLink}
                      className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-700 dark:text-[#E8A33D] font-semibold hover:underline pt-1"
                    >
                      <Wallet className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Direct Payment Gateway Link ↗</span>
                    </SafeExternalLink>
                  )}
                </Card>
              </Reveal>
            )}

            {/* Studio commitments */}
            {settings?.commitments?.length > 0 && (
              <Reveal variant="fade-up" delayMs={180}>
                <Card padding="lg" className="space-y-3">
                  <p className="text-xs font-mono text-emerald-700 dark:text-[#E8A33D] font-semibold uppercase tracking-wider">
                    {settings?.commitmentsBadge || '// Our Commitment'}
                  </p>
                  <div className="space-y-2.5">
                    {settings.commitments.map((c, i) => {
                      const icons = [Clock, ShieldCheck, CheckCircle, Zap, Lock];
                      const Icon = icons[i % icons.length];
                      return (
                        <div key={i} className="flex items-center gap-2.5 text-xs font-mono text-ink-muted">
                          <Icon
                            className="w-4 h-4 text-emerald-700 dark:text-[#5FC8C8] shrink-0"
                            aria-hidden="true"
                          />
                          <span>{typeof c === 'string' ? c : c.text}</span>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              </Reveal>
            )}

            {/* Trust badges */}
            <div className="grid grid-cols-2 gap-3">
              {[
                { icon: Lock, title: '100% NDA Safe', sub: 'Strict Confidentiality' },
                { icon: Clock, title: '<24h Response', sub: 'Direct Founder SLA' },
                { icon: GitBranch, title: 'Day-1 Repo Transfer', sub: 'Full IP Ownership' },
                { icon: ShieldCheck, title: '14-Day Warranty', sub: 'Post-Launch Support' },
              ].map(({ icon: Icon, title, sub }, idx) => (
                <Reveal key={title} variant="fade-up" delayMs={200 + idx * 50}>
                  <Card variant="interactive" padding="sm" className="flex items-center gap-2.5 h-full">
                    <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 dark:bg-[#1A2230] dark:border-[#26303F] dark:text-[#E8A33D] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-mono font-bold text-ink truncate">{title}</p>
                      <p className="text-[10px] text-ink-muted truncate">{sub}</p>
                    </div>
                  </Card>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
