import React, { Component, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { SNAPPY_SPRING, tabPanelVariants } from '../motion/variants';
import {
  ShieldCheck,
  Lock,
  LogOut,
  Plus,
  Trash2,
  Edit,
  Mail,
  CheckCircle2,
  Clock,
  Layers,
  Users,
  FileCode,
  ExternalLink,
  Save,
  Settings,
  Star,
  Globe,
  RefreshCw,
  AlertCircle,
  Menu,
  LayoutDashboard,
  DollarSign,
  XCircle,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Calculator,
  CreditCard,
  Search,
  PanelLeftClose,
  PanelLeftOpen,
  Copy,
  KeyRound,
  Activity,
  ArrowRight,
} from 'lucide-react';
import SEO from '../components/SEO';
import {
  loginAdmin,
  logoutAdmin,
  verifyAdminToken,
  getInquiries,
  updateInquiry,
  deleteInquiry,
  sendInquiryInvoiceApi,
  getProjects,
  createProjectApi,
  updateProjectApi,
  deleteProjectApi,
  getServices,
  createServiceApi,
  updateServiceApi,
  deleteServiceApi,
  getTeam,
  createTeamMemberApi,
  updateTeamMemberApi,
  deleteTeamMemberApi,
  getTestimonials,
  createTestimonialApi,
  updateTestimonialApi,
  deleteTestimonialApi,
  getAdminSettings,
  updateSettingsApi,
  getBlogPosts,
  createBlogPostApi,
  updateBlogPostApi,
  deleteBlogPostApi,
  getAuditLogsApi,
  getSystemHealthApi,
  getMfaStatusApi,
  startMfaEnrollmentApi,
  confirmMfaEnrollmentApi,
  verifyMfaChallengeApi,
  regenerateRecoveryCodesApi,
  resetAdminMfaApi,
} from '../api/client';
import ImageUploader from '../components/ImageUploader';
import StudioSettingsManager from '../components/StudioSettingsManager';
import AdminOverview from '../components/admin/AdminOverview';
import AdminInquiriesManager from '../components/admin/AdminInquiriesManager';
import AdminBlogManager from '../components/admin/AdminBlogManager';
import AdminAuditLogs from '../components/admin/AdminAuditLogs';
import { SafeExternalLink } from '../utils/security';
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CardContent,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  Select,
  SlideOverSheet,
  Switch,
  Textarea,
  ThemeToggle,
  Tooltip,
  useToast,
} from '../components/ui';

const AUDIT_PAGE_SIZE = 100;

class AdminTabErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'Unexpected error rendering this management panel.',
    };
  }

  componentDidUpdate(prevProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, message: '' });
    }
  }

  componentDidCatch(error, info) {
    console.error('AdminTabErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <Card padding="lg" className="text-center space-y-4">
          <div className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-red-50 border border-red-200 text-red-700 mx-auto">
            <AlertCircle className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-ink">
              Unable to render this admin section
            </h2>
            <p className="text-xs font-mono text-ink-muted max-w-md mx-auto break-words">
              {this.state.message}
            </p>
          </div>
          <div className="flex items-center justify-center gap-2.5">
            <Button
              variant="primary"
              size="sm"
              onClick={() => this.setState({ hasError: false, message: '' })}
            >
              Retry Section
            </Button>
            {this.props.onResetTab && (
              <Button variant="outline" size="sm" onClick={this.props.onResetTab}>
                Go to Overview
              </Button>
            )}
          </div>
        </Card>
      );
    }
    return this.props.children;
  }
}

export default function AdminDashboardPage() {
  const toast = useToast();
  const shouldReduceMotion = useReducedMotion();

  // Admin JWT lives exclusively in an HttpOnly cookie (never in localStorage or sessionStorage)
  const token = '';
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const isAuthenticatedRef = useRef(false);
  const isLoggingOutRef = useRef(false);
  useEffect(() => {
    isAuthenticatedRef.current = isAuthenticated;
  }, [isAuthenticated]);

  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Admin Multi-Factor Authentication (TOTP) & Step-Up state
  const [authStep, setAuthStep] = useState('password'); // 'password' | 'mfa_challenge' | 'mfa_setup' | 'mfa_recovery_backup'
  const [mfaChallengeToken, setMfaChallengeToken] = useState('');
  const [mfaSetupToken, setMfaSetupToken] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [useRecoveryMode, setUseRecoveryMode] = useState(false);
  const [recoveryCodeInput, setRecoveryCodeInput] = useState('');
  const [mfaEnrollPayload, setMfaEnrollPayload] = useState(null);
  const [generatedRecoveryCodes, setGeneratedRecoveryCodes] = useState([]);
  const [mfaStatus, setMfaStatus] = useState(null);
  const [stepUpModal, setStepUpModal] = useState({
    isOpen: false,
    title: 'Step-Up Verification Required',
    description: 'Enter a fresh 6-digit authenticator code to authorize this sensitive action.',
    code: '',
    error: '',
    loading: false,
    onSubmitCode: null,
  });

  // Security: Brute-force protection lockout timer
  const [lockoutTimer, setLockoutTimer] = useState(() => {
    try {
      const lockoutUntil = sessionStorage.getItem('syntax_admin_lockout_until');
      if (lockoutUntil) {
        const remaining = Math.ceil((parseInt(lockoutUntil, 10) - Date.now()) / 1000);
        return remaining > 0 ? remaining : 0;
      }
    } catch {
      // ignore storage errors
    }
    return 0;
  });

  // Layout states
  const [activeTab, setActiveTab] = useState('overview');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isQuickSearchOpen, setIsQuickSearchOpen] = useState(false);
  const [quickSearchQuery, setQuickSearchQuery] = useState('');
  const [autoCreateBlog, setAutoCreateBlog] = useState(false);

  // ConfirmDialog state
  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmLabel: 'Confirm',
    loading: false,
    onConfirm: null,
  });

  // Data states
  const [inquiries, setInquiries] = useState([]);
  const [refreshingInquiries, setRefreshingInquiries] = useState(false);
  const [projects, setProjects] = useState([]);
  const [services, setServices] = useState([]);
  const [team, setTeam] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [blogPosts, setBlogPosts] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [hasMoreAuditLogs, setHasMoreAuditLogs] = useState(false);
  const [loadingMoreAuditLogs, setLoadingMoreAuditLogs] = useState(false);
  const [healthData, setHealthData] = useState(null);
  const [loadingAuditLogs, setLoadingAuditLogs] = useState(false);
  const [settings, setSettings] = useState(null);
  const [loadingData, setLoadingData] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);

  // Modals & form state
  const [isEditingProject, setIsEditingProject] = useState(false);
  const [currentProject, setCurrentProject] = useState(null);
  const [techInput, setTechInput] = useState('');
  const [featureInput, setFeatureInput] = useState('');
  const [galleryUrlInput, setGalleryUrlInput] = useState('');
  const [savingProject, setSavingProject] = useState(false);
  const [isSlugManuallyEdited, setIsSlugManuallyEdited] = useState(false);
  const [projectFormError, setProjectFormError] = useState('');

  const [isEditingMember, setIsEditingMember] = useState(false);
  const [currentMember, setCurrentMember] = useState(null);
  const [savingMember, setSavingMember] = useState(false);

  const [isEditingService, setIsEditingService] = useState(false);
  const [currentService, setCurrentService] = useState(null);
  const [serviceTechInput, setServiceTechInput] = useState('');
  const [serviceProblemInput, setServiceProblemInput] = useState('');
  const [savingService, setSavingService] = useState(false);
  const [settingsSubTab, setSettingsSubTab] = useState('identity');

  const [isEditingTestimonial, setIsEditingTestimonial] = useState(false);
  const [currentTestimonial, setCurrentTestimonial] = useState(null);
  const [savingTestimonial, setSavingTestimonial] = useState(false);

  // Initial snapshots for unsaved-changes modal close guards
  const initialProjectSnapshotRef = useRef('');
  const initialMemberSnapshotRef = useRef('');
  const initialServiceSnapshotRef = useRef('');
  const initialTestimonialSnapshotRef = useRef('');

  const showToast = useCallback(
    (msg, variant = 'info') => {
      if (!msg) return;
      if (variant === 'success' && toast.success) {
        toast.success(msg);
      } else if (variant === 'error' && toast.error) {
        toast.error(msg);
      } else if (variant === 'warning' && toast.warning) {
        toast.warning(msg);
      } else if (toast.info) {
        toast.info(msg);
      } else {
        toast({ title: msg });
      }
    },
    [toast]
  );

  const confirmAction = useCallback((title, message, onConfirm, confirmLabel = 'Delete') => {
    setConfirmDialog({
      isOpen: true,
      title,
      message,
      confirmLabel,
      loading: false,
      onConfirm,
    });
  }, []);

  // Lockout countdown timer
  useEffect(() => {
    if (lockoutTimer <= 0) return;
    const interval = setInterval(() => {
      setLockoutTimer((prev) => {
        if (prev <= 1) {
          try {
            sessionStorage.removeItem('syntax_admin_lockout_until');
          } catch {
            // ignore
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [lockoutTimer]);

  const resetMfaAuthFlow = useCallback(() => {
    setAuthStep('password');
    setMfaChallengeToken('');
    setMfaSetupToken('');
    setMfaCode('');
    setRecoveryCodeInput('');
    setUseRecoveryMode(false);
    setMfaEnrollPayload(null);
    setAuthError('');
  }, []);

  const handleLogout = useCallback(
    async (reason = 'Logged out successfully') => {
      if (isLoggingOutRef.current) return;
      isLoggingOutRef.current = true;
      try {
        await logoutAdmin();
      } catch {
        // Clear local UI state even if logout endpoint fails (e.g., already expired)
      } finally {
        isLoggingOutRef.current = false;
      }
      try {
        sessionStorage.removeItem('syntax_admin_session_token');
        localStorage.removeItem('syntax_admin_token');
      } catch {
        // ignore
      }
      setIsAuthenticated(false);
      resetMfaAuthFlow();
      setGeneratedRecoveryCodes([]);
      setMfaStatus(null);
      setInquiries([]);
      showToast(reason, 'info');
    },
    [resetMfaAuthFlow, showToast]
  );

  // Handle global 401 / 403 auth expiration dispatched by api client
  useEffect(() => {
    const handleAuthExpired = () => {
      if (!isAuthenticatedRef.current || isLoggingOutRef.current) return;
      handleLogout('Session expired or unauthorized access detected. Please log in again.');
    };
    window.addEventListener('syntax-auth-expired', handleAuthExpired);
    return () => window.removeEventListener('syntax-auth-expired', handleAuthExpired);
  }, [handleLogout]);

  // 30-minute inactivity auto-logout for admin session security
  useEffect(() => {
    if (!isAuthenticated) return;
    const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000;
    let idleTimer = setTimeout(() => {
      handleLogout('Admin session timed out after 30 minutes of inactivity.');
    }, INACTIVITY_TIMEOUT_MS);

    const resetIdleTimer = () => {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        handleLogout('Admin session timed out after 30 minutes of inactivity.');
      }, INACTIVITY_TIMEOUT_MS);
    };

    const userEvents = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];
    userEvents.forEach((ev) => window.addEventListener(ev, resetIdleTimer, { passive: true }));

    return () => {
      clearTimeout(idleTimer);
      userEvents.forEach((ev) => window.removeEventListener(ev, resetIdleTimer));
    };
  }, [isAuthenticated, handleLogout]);

  // Ctrl+K / Cmd+K quick search shortcut inside Admin
  useEffect(() => {
    if (!isAuthenticated) return;
    const handleKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickSearchQuery('');
        setIsQuickSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isAuthenticated]);

  // Verify HttpOnly cookie session on mount & clean up any legacy web storage tokens
  useEffect(() => {
    try {
      sessionStorage.removeItem('syntax_admin_session_token');
      localStorage.removeItem('syntax_admin_token');
    } catch {
      // ignore
    }

    let cancelled = false;
    async function verify() {
      try {
        const res = await verifyAdminToken();
        if (!cancelled && res?.authenticated) {
          setIsAuthenticated(true);
        }
      } catch {
        if (!cancelled) {
          setIsAuthenticated(false);
        }
      }
    }
    verify();
    return () => {
      cancelled = true;
    };
  }, []);

  const loadAllData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [
        inqData,
        projData,
        servData,
        teamData,
        testData,
        settData,
        blogData,
        auditData,
        healthRes,
        mfaRes,
      ] = await Promise.allSettled([
        getInquiries(token),
        getProjects({}, { forceRefresh: true }),
        getServices(),
        getTeam(),
        getTestimonials(),
        getAdminSettings(token),
        getBlogPosts({ includeDrafts: true }),
        getAuditLogsApi(token, AUDIT_PAGE_SIZE),
        getSystemHealthApi(),
        getMfaStatusApi(token),
      ]);

      setInquiries(inqData.status === 'fulfilled' ? inqData.value || [] : []);
      setProjects(projData.status === 'fulfilled' ? projData.value || [] : []);
      setServices(servData.status === 'fulfilled' ? servData.value || [] : []);
      setTeam(teamData.status === 'fulfilled' ? teamData.value || [] : []);
      setTestimonials(testData.status === 'fulfilled' ? testData.value || [] : []);
      setSettings(settData.status === 'fulfilled' ? settData.value || null : null);
      setBlogPosts(blogData.status === 'fulfilled' ? blogData.value || [] : []);
      const logs = auditData.status === 'fulfilled' ? auditData.value || [] : [];
      setAuditLogs(logs);
      setHasMoreAuditLogs(logs.length >= AUDIT_PAGE_SIZE);
      setHealthData(healthRes.status === 'fulfilled' ? healthRes.value || null : null);
      setMfaStatus(mfaRes.status === 'fulfilled' ? mfaRes.value || null : null);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
      showToast('Error refreshing data', 'error');
    } finally {
      setLoadingData(false);
    }
  }, [showToast, token]);

  // Load dashboard data when authenticated
  useEffect(() => {
    if (!isAuthenticated) return;
    loadAllData();
  }, [isAuthenticated, loadAllData]);

  const clearLoginFailureCounters = () => {
    try {
      sessionStorage.removeItem('syntax_admin_session_token');
      localStorage.removeItem('syntax_admin_token');
      sessionStorage.removeItem('syntax_admin_failures');
      sessionStorage.removeItem('syntax_admin_lockout_until');
    } catch {
      // ignore
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (lockoutTimer > 0) return;

    setAuthLoading(true);
    setAuthError('');

    try {
      const res = await loginAdmin(password);

      if (res?.mfaSetupRequired && res?.setupToken) {
        const enrollData = await startMfaEnrollmentApi(res.setupToken);
        setMfaSetupToken(res.setupToken);
        setMfaEnrollPayload(enrollData);
        setMfaCode('');
        setAuthStep('mfa_setup');
        setPassword('');
        return;
      }

      if (res?.mfaRequired && res?.challengeToken) {
        setMfaChallengeToken(res.challengeToken);
        setMfaCode('');
        setRecoveryCodeInput('');
        setUseRecoveryMode(false);
        setAuthStep('mfa_challenge');
        setPassword('');
        return;
      }

      if (res?.authenticated) {
        clearLoginFailureCounters();
        setIsAuthenticated(true);
        setPassword('');
        showToast('Welcome back, Admin!', 'success');
      } else {
        setAuthError('MFA verification is required to sign in.');
      }
    } catch (err) {
      let failures = 1;
      try {
        failures = parseInt(sessionStorage.getItem('syntax_admin_failures') || '0', 10) + 1;
        sessionStorage.setItem('syntax_admin_failures', failures.toString());
      } catch {
        // ignore
      }

      if (failures >= 5) {
        const lockoutPeriod = 30;
        const until = Date.now() + lockoutPeriod * 1000;
        try {
          sessionStorage.setItem('syntax_admin_lockout_until', until.toString());
        } catch {
          // ignore
        }
        setLockoutTimer(lockoutPeriod);
        setAuthError(`Too many failed login attempts. Locked out for ${lockoutPeriod} seconds.`);
      } else {
        setAuthError(
          `${err.message || 'Incorrect admin password. Access denied.'} (${5 - failures} attempts remaining)`
        );
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleVerifyMfaChallenge = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');
    try {
      const payload = useRecoveryMode
        ? { challengeToken: mfaChallengeToken, recoveryCode: recoveryCodeInput.trim() }
        : { challengeToken: mfaChallengeToken, code: mfaCode.trim() };
      const res = await verifyMfaChallengeApi(payload);
      clearLoginFailureCounters();
      resetMfaAuthFlow();
      setIsAuthenticated(true);
      if (useRecoveryMode && res?.remainingRecoveryCodes !== undefined) {
        showToast(
          `Signed in with recovery code (${res.remainingRecoveryCodes} remaining)`,
          'warning'
        );
      } else {
        showToast('MFA verified. Welcome back, Admin!', 'success');
      }
    } catch (err) {
      setAuthError(err.message || 'Invalid MFA verification code.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleConfirmMfaSetup = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');
    try {
      const res = await confirmMfaEnrollmentApi({
        setupToken: mfaSetupToken,
        code: mfaCode.trim(),
      });
      clearLoginFailureCounters();
      setGeneratedRecoveryCodes(res?.recoveryCodes || []);
      setMfaSetupToken('');
      setMfaEnrollPayload(null);
      setMfaCode('');
      setAuthStep('mfa_recovery_backup');
    } catch (err) {
      setAuthError(err.message || 'Unable to confirm authenticator code.');
    } finally {
      setAuthLoading(false);
    }
  };

  const promptStepUpVerification = (title, description, actionFn) => {
    setStepUpModal({
      isOpen: true,
      title,
      description,
      code: '',
      error: '',
      loading: false,
      onSubmitCode: actionFn,
    });
  };

  const handleStepUpSubmit = async (e) => {
    e.preventDefault();
    if (!stepUpModal.onSubmitCode) return;
    setStepUpModal((prev) => ({ ...prev, loading: true, error: '' }));
    try {
      await stepUpModal.onSubmitCode(stepUpModal.code.trim());
      setStepUpModal({
        isOpen: false,
        title: 'Step-Up Verification Required',
        description: '',
        code: '',
        error: '',
        loading: false,
        onSubmitCode: null,
      });
    } catch (err) {
      setStepUpModal((prev) => ({
        ...prev,
        loading: false,
        error: err.message || 'Step-up verification failed.',
      }));
    }
  };

  const handleRegenerateRecoveryCodes = () => {
    promptStepUpVerification(
      'Rotate One-Time Recovery Codes',
      'Enter a fresh 6-digit authenticator code. Previous recovery codes will be invalidated immediately.',
      async (stepUpCode) => {
        const res = await regenerateRecoveryCodesApi(stepUpCode, token);
        setGeneratedRecoveryCodes(res?.recoveryCodes || []);
        setMfaStatus((prev) =>
          prev ? { ...prev, remainingRecoveryCodes: res?.remainingRecoveryCodes ?? 8 } : prev
        );
        showToast('Fresh recovery codes generated — store them securely!', 'success');
      }
    );
  };

  const handleResetMfa = () => {
    confirmAction(
      'Reset Admin MFA Device',
      'This clears your current authenticator and logs you out immediately so a new device can be enrolled. Continue to MFA verification?',
      () => {
        setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
        promptStepUpVerification(
          'Authorize MFA Device Reset',
          'Enter a fresh 6-digit authenticator code to complete the MFA reset.',
          async (stepUpCode) => {
            await resetAdminMfaApi(stepUpCode, token);
            resetMfaAuthFlow();
            setIsAuthenticated(false);
            setInquiries([]);
            showToast('MFA reset complete. Sign in to enroll a new authenticator.', 'info');
          }
        );
      },
      'Continue to Verify'
    );
  };

  // Inquiry actions
  const handleRefreshInquiries = async () => {
    setRefreshingInquiries(true);
    try {
      const inqData = await getInquiries(token);
      setInquiries(inqData || []);
      showToast('Client inquiries refreshed from database', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to refresh inquiries', 'error');
    } finally {
      setRefreshingInquiries(false);
    }
  };

  const handleInquiryStatus = async (id, status) => {
    try {
      await updateInquiry(id, { status }, token);
      setInquiries((prev) => prev.map((inq) => (inq.id === id ? { ...inq, status } : inq)));
      showToast(`Inquiry marked as ${status}`, 'success');
    } catch (err) {
      showToast(err.message || 'Failed to update status', 'error');
    }
  };

  const handleDeleteInquiry = (id) => {
    confirmAction('Delete Inquiry', 'Are you sure you want to permanently delete this inquiry?', async () => {
      try {
        await deleteInquiry(id, token);
        setInquiries((prev) => prev.filter((inq) => inq.id !== id));
        showToast('Inquiry removed', 'success');
      } catch (err) {
        if (err?.status === 428 || err?.data?.code === 'STEP_UP_REQUIRED') {
          setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
          promptStepUpVerification(
            'Verify MFA to Delete Inquiry',
            'Deleting an inquiry requires fresh 6-digit MFA step-up verification.',
            async (stepUpCode) => {
              await deleteInquiry(id, token, stepUpCode);
              setInquiries((prev) => prev.filter((inq) => inq.id !== id));
              showToast('Inquiry removed with step-up verification', 'success');
            }
          );
          return;
        }
        showToast(err.message || 'Failed to delete inquiry', 'error');
      }
      setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
    });
  };

  const handleUpdateInquiryData = async (id, data) => {
    try {
      await updateInquiry(id, data, token);
      setInquiries((prev) => prev.map((inq) => (inq.id === id ? { ...inq, ...data } : inq)));
      showToast('Inquiry record updated', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to update inquiry', 'error');
      throw err;
    }
  };

  const handleSendInquiryInvoice = async (id, data) => {
    try {
      const res = await sendInquiryInvoiceApi(id, data, token);
      if (res?.data?.inquiry) {
        setInquiries((prev) =>
          prev.map((inq) => (inq.id === id ? { ...inq, ...res.data.inquiry } : inq))
        );
      }
      showToast(res?.message || 'Milestone invoice email sent', 'success');
    } catch (err) {
      if (err?.status === 428 || err?.data?.code === 'STEP_UP_REQUIRED') {
        promptStepUpVerification(
          'Verify MFA to Send Invoice',
          'Dispatching billing invoices requires fresh 6-digit MFA step-up verification.',
          async (stepUpCode) => {
            const retried = await sendInquiryInvoiceApi(id, data, token, stepUpCode);
            if (retried?.data?.inquiry) {
              setInquiries((prev) =>
                prev.map((inq) => (inq.id === id ? { ...inq, ...retried.data.inquiry } : inq))
              );
            }
            showToast(retried?.message || 'Milestone invoice email sent', 'success');
          }
        );
        return;
      }
      showToast(err.message || 'Failed to send invoice email', 'error');
      throw err;
    }
  };

  // Blog post save & delete
  const handleSaveBlogPost = async (postData) => {
    try {
      if (postData.id) {
        await updateBlogPostApi(postData.id, postData, token);
        showToast('Blog dispatch updated successfully', 'success');
      } else {
        await createBlogPostApi(postData, token);
        showToast('New blog dispatch published', 'success');
      }
      const updated = await getBlogPosts({ includeDrafts: true });
      setBlogPosts(updated || []);
    } catch (err) {
      showToast(err.message || 'Failed to save blog post', 'error');
      throw err;
    }
  };

  const handleDeleteBlogPost = (id, title) => {
    confirmAction(
      'Delete Article',
      `Are you sure you want to delete "${title || 'this technical dispatch'}"?`,
      async () => {
        try {
          await deleteBlogPostApi(id, token);
          setBlogPosts((prev) => prev.filter((p) => p.id !== id));
          showToast('Article deleted', 'success');
        } catch (err) {
          if (err?.status === 428 || err?.data?.code === 'STEP_UP_REQUIRED') {
            setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
            promptStepUpVerification(
              'Verify MFA to Delete Article',
              'Deleting a blog article requires fresh 6-digit MFA step-up verification.',
              async (stepUpCode) => {
                await deleteBlogPostApi(id, token, stepUpCode);
                setBlogPosts((prev) => prev.filter((p) => p.id !== id));
                showToast('Article deleted', 'success');
              }
            );
            return;
          }
          showToast(err.message || 'Failed to delete article', 'error');
        }
        setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
      }
    );
  };

  // Audit Logs refresh & cursor pagination
  const handleRefreshAuditLogs = async () => {
    setLoadingAuditLogs(true);
    try {
      const logs = await getAuditLogsApi(token, AUDIT_PAGE_SIZE);
      setAuditLogs(logs || []);
      setHasMoreAuditLogs((logs || []).length >= AUDIT_PAGE_SIZE);
      const health = await getSystemHealthApi();
      setHealthData(health || null);
      showToast('Security audit trail synced', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to sync audit logs', 'error');
    } finally {
      setLoadingAuditLogs(false);
    }
  };

  const handleLoadMoreAuditLogs = async (cursor) => {
    if (!cursor || loadingMoreAuditLogs) return;
    setLoadingMoreAuditLogs(true);
    try {
      const older = (await getAuditLogsApi(token, AUDIT_PAGE_SIZE, cursor)) || [];
      setAuditLogs((prev) => {
        const seen = new Set(prev.map((l) => l.id));
        const uniqueOlder = older.filter((l) => !seen.has(l.id));
        return [...prev, ...uniqueOlder];
      });
      setHasMoreAuditLogs(older.length >= AUDIT_PAGE_SIZE);
      showToast(`Loaded ${older.length} older audit events`, 'info');
    } catch (err) {
      showToast(err.message || 'Failed to load older audit events', 'error');
    } finally {
      setLoadingMoreAuditLogs(false);
    }
  };

  const autoGenerateProjectSlug = (title) => {
    return (title || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s_-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 100);
  };

  const createEmptyProject = () => {
    const defaultAuthor = team[0]?.name || 'Akshat Gupta';
    const defaultAuthorSlug = team[0]?.slug || 'akshat-gupta';
    return {
      title: '',
      slug: `project-${Date.now().toString().slice(-4)}`,
      category: 'Web Application',
      priority: projects.length + 1,
      shortDescription: '',
      overview: '',
      keyFeatures: [],
      author: defaultAuthor,
      authorSlug: defaultAuthorSlug,
      year: new Date().getFullYear().toString(),
      accentColor: '#059669',
      coverImage: '',
      images: [],
      technologies: ['React', 'Node.js'],
      liveUrl: '',
      githubUrl: '',
      featured: true,
      customerName: '',
      customerRating: '',
      customerFeedback: '',
      customerDesignation: '',
      customerCompany: '',
      problem: '',
      solution: '',
      approach: '',
      challenges: '',
      results: '',
    };
  };

  const openCreateProjectModal = () => {
    const initial = createEmptyProject();
    initialProjectSnapshotRef.current = JSON.stringify(initial);
    setCurrentProject(initial);
    setTechInput('');
    setFeatureInput('');
    setGalleryUrlInput('');
    setProjectFormError('');
    setIsSlugManuallyEdited(false);
    setIsEditingProject(true);
  };

  const openEditProjectModal = (proj) => {
    const initial = {
      ...createEmptyProject(),
      ...proj,
      technologies: Array.isArray(proj.technologies) ? [...proj.technologies] : [],
      keyFeatures: Array.isArray(proj.keyFeatures) ? [...proj.keyFeatures] : [],
      images: Array.isArray(proj.images) ? [...proj.images] : [],
      featured: proj.featured !== false,
      accentColor: proj.accentColor || '#059669',
      priority: proj.priority ?? 99,
      customerRating: proj.customerRating ?? '',
    };
    initialProjectSnapshotRef.current = JSON.stringify(initial);
    setCurrentProject(initial);
    setTechInput('');
    setFeatureInput('');
    setGalleryUrlInput('');
    setProjectFormError('');
    setIsSlugManuallyEdited(true);
    setIsEditingProject(true);
  };

  const requestGuardedModalClose = (currentValue, snapshotRef, closeFn, label = 'editor') => {
    let isDirty = false;
    try {
      if (currentValue && snapshotRef.current) {
        isDirty = JSON.stringify(currentValue) !== snapshotRef.current;
      }
    } catch {
      isDirty = false;
    }
    if (!isDirty) {
      closeFn();
      return;
    }
    confirmAction(
      'Discard Unsaved Changes?',
      `You have unsaved edits in this ${label}. Closing now will discard your changes.`,
      () => {
        setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
        closeFn();
      },
      'Discard Changes'
    );
  };

  // Project save & delete
  const handleSaveProject = async (e) => {
    e.preventDefault();
    if (!currentProject || savingProject) return;
    setProjectFormError('');

    const normalizedSlug = (currentProject.slug || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9_-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-+|-+$/g, '');

    if ((currentProject.title || '').trim().length < 2) {
      const msg = 'Project title must be at least 2 characters.';
      setProjectFormError(msg);
      showToast(msg, 'warning');
      return;
    }
    if (normalizedSlug.length < 2) {
      const msg = 'Project slug must be at least 2 valid characters (a-z, 0-9, -, _).';
      setProjectFormError(msg);
      showToast(msg, 'warning');
      return;
    }
    if ((currentProject.shortDescription || '').trim().length < 5) {
      const msg = 'Short description must be at least 5 characters.';
      setProjectFormError(msg);
      showToast(msg, 'warning');
      return;
    }

    const parsedPriority = parseInt(currentProject.priority, 10);
    const parsedRating =
      currentProject.customerRating === '' ||
      currentProject.customerRating === null ||
      currentProject.customerRating === undefined
        ? null
        : Number(currentProject.customerRating);

    const payload = {
      ...currentProject,
      title: currentProject.title.trim(),
      slug: normalizedSlug,
      shortDescription: currentProject.shortDescription.trim(),
      priority: Number.isFinite(parsedPriority) ? parsedPriority : 99,
      featured: Boolean(currentProject.featured),
      customerRating: Number.isFinite(parsedRating) ? parsedRating : null,
      technologies: (currentProject.technologies || []).filter(Boolean),
      keyFeatures: (currentProject.keyFeatures || []).filter(Boolean),
      images: (currentProject.images || []).filter(Boolean),
    };

    setSavingProject(true);
    try {
      if (currentProject.id) {
        await updateProjectApi(currentProject.id, payload, token);
        showToast('Project updated successfully', 'success');
      } else {
        await createProjectApi(payload, token);
        showToast('New project created successfully', 'success');
      }
      setIsEditingProject(false);
      await loadAllData();
    } catch (err) {
      setProjectFormError(err.message || 'Failed to save project');
      showToast(err.message || 'Failed to save project', 'error');
    } finally {
      setSavingProject(false);
    }
  };

  const handleDeleteProject = (id, title) => {
    confirmAction('Delete Project', `Are you sure you want to delete "${title || 'this project'}"?`, async () => {
      try {
        await deleteProjectApi(id, token);
        setProjects((prev) => prev.filter((p) => p.id !== id));
        showToast('Project deleted', 'success');
      } catch (err) {
        if (err?.status === 428 || err?.data?.code === 'STEP_UP_REQUIRED') {
          setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
          promptStepUpVerification(
            'Verify MFA to Delete Project',
            'Deleting a project requires fresh 6-digit MFA step-up verification.',
            async (stepUpCode) => {
              await deleteProjectApi(id, token, stepUpCode);
              setProjects((prev) => prev.filter((p) => p.id !== id));
              showToast('Project deleted', 'success');
            }
          );
          return;
        }
        showToast(err.message || 'Failed to delete project', 'error');
      }
      setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
    });
  };

  // Team Member save & delete
  const handleSaveMember = async (e) => {
    e.preventDefault();
    if (savingMember) return;
    setSavingMember(true);
    try {
      if (currentMember.id) {
        await updateTeamMemberApi(currentMember.id, currentMember, token);
        showToast(`${currentMember.name} updated successfully`, 'success');
      } else {
        await createTeamMemberApi(currentMember, token);
        showToast('New team member added', 'success');
      }
      setIsEditingMember(false);
      loadAllData();
    } catch (err) {
      showToast(err.message || 'Failed to update team profile', 'error');
    } finally {
      setSavingMember(false);
    }
  };

  const handleDeleteMember = (id, name) => {
    confirmAction('Delete Team Member', `Are you sure you want to remove ${name || 'this member'}?`, async () => {
      try {
        await deleteTeamMemberApi(id, token);
        setTeam((prev) => prev.filter((m) => m.id !== id));
        showToast('Team member removed', 'success');
      } catch (err) {
        if (err?.status === 428 || err?.data?.code === 'STEP_UP_REQUIRED') {
          setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
          promptStepUpVerification(
            'Verify MFA to Remove Team Member',
            'Removing a founder or team profile requires fresh 6-digit MFA step-up verification.',
            async (stepUpCode) => {
              await deleteTeamMemberApi(id, token, stepUpCode);
              setTeam((prev) => prev.filter((m) => m.id !== id));
              showToast('Team member removed', 'success');
            }
          );
          return;
        }
        showToast(err.message || 'Failed to delete team member', 'error');
      }
      setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
    });
  };

  // Service save & delete
  const handleSaveService = async (e) => {
    e.preventDefault();
    if (savingService) return;
    setSavingService(true);
    try {
      if (currentService.id) {
        await updateServiceApi(currentService.id, currentService, token);
        showToast('Service updated successfully', 'success');
      } else {
        await createServiceApi(currentService, token);
        showToast('Service created successfully', 'success');
      }
      setIsEditingService(false);
      loadAllData();
    } catch (err) {
      showToast(err.message || 'Failed to save service', 'error');
    } finally {
      setSavingService(false);
    }
  };

  const handleDeleteService = (id, title) => {
    confirmAction('Delete Service', `Are you sure you want to delete "${title || 'this service'}"?`, async () => {
      try {
        await deleteServiceApi(id, token);
        setServices((prev) => prev.filter((s) => s.id !== id));
        showToast('Service deleted', 'success');
      } catch (err) {
        if (err?.status === 428 || err?.data?.code === 'STEP_UP_REQUIRED') {
          setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
          promptStepUpVerification(
            'Verify MFA to Delete Service',
            'Deleting a service module requires fresh 6-digit MFA step-up verification.',
            async (stepUpCode) => {
              await deleteServiceApi(id, token, stepUpCode);
              setServices((prev) => prev.filter((s) => s.id !== id));
              showToast('Service deleted', 'success');
            }
          );
          return;
        }
        showToast(err.message || 'Failed to delete service', 'error');
      }
      setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
    });
  };

  // Testimonial save & delete
  const handleSaveTestimonial = async (e) => {
    e.preventDefault();
    if (savingTestimonial) return;
    setSavingTestimonial(true);
    try {
      if (currentTestimonial.id) {
        await updateTestimonialApi(currentTestimonial.id, currentTestimonial, token);
        showToast('Testimonial updated', 'success');
      } else {
        await createTestimonialApi(currentTestimonial, token);
        showToast('Testimonial added', 'success');
      }
      setIsEditingTestimonial(false);
      loadAllData();
    } catch (err) {
      showToast(err.message || 'Failed to save testimonial', 'error');
    } finally {
      setSavingTestimonial(false);
    }
  };

  const handleDeleteTestimonial = (id, clientName) => {
    confirmAction(
      'Delete Testimonial',
      `Are you sure you want to delete the testimonial from ${clientName || 'this client'}?`,
      async () => {
        try {
          await deleteTestimonialApi(id, token);
          setTestimonials((prev) => prev.filter((t) => t.id !== id));
          showToast('Testimonial deleted', 'success');
        } catch (err) {
          if (err?.status === 428 || err?.data?.code === 'STEP_UP_REQUIRED') {
            setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
            promptStepUpVerification(
              'Verify MFA to Delete Testimonial',
              'Deleting a client testimonial requires fresh 6-digit MFA step-up verification.',
              async (stepUpCode) => {
                await deleteTestimonialApi(id, token, stepUpCode);
                setTestimonials((prev) => prev.filter((t) => t.id !== id));
                showToast('Testimonial deleted', 'success');
              }
            );
            return;
          }
          showToast(err.message || 'Failed to delete testimonial', 'error');
        }
        setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
      }
    );
  };

  // Settings save
  const handleSaveSettings = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setSavingSettings(true);
    try {
      const updated = await updateSettingsApi(settings, token);
      if (updated) setSettings(updated);
      showToast('Studio settings saved & published to database', 'success');
    } catch (err) {
      if (err?.status === 428 || err?.data?.code === 'STEP_UP_REQUIRED') {
        promptStepUpVerification(
          'Verify MFA to Update Studio Settings',
          'Modifying global studio configuration requires fresh 6-digit MFA verification.',
          async (stepUpCode) => {
            const updated = await updateSettingsApi(settings, token, stepUpCode);
            if (updated) setSettings(updated);
            showToast('Studio settings saved & published to database', 'success');
          }
        );
        return;
      }
      showToast(err.message || 'Failed to save studio settings', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const sidebarGroups = useMemo(
    () => [
      {
        label: 'Workspace',
        items: [
          { id: 'overview', label: 'Overview', icon: LayoutDashboard },
          { id: 'inquiries', label: 'Inquiries CRM', icon: Mail, count: inquiries.length },
        ],
      },
      {
        label: 'Content & Portfolio',
        items: [
          { id: 'projects', label: 'Case Studies', icon: Layers, count: projects.length },
          { id: 'blog', label: 'Tech Blog', icon: BookOpen, count: blogPosts.length },
          { id: 'testimonials', label: 'Testimonials', icon: Star, count: testimonials.length },
        ],
      },
      {
        label: 'Operations & Team',
        items: [
          { id: 'services', label: 'Pricing & Services', icon: DollarSign, count: services.length },
          { id: 'team', label: 'Founders & Team', icon: Users, count: team.length },
        ],
      },
      {
        label: 'Security & Config',
        items: [
          { id: 'audit', label: 'Security Logs', icon: ShieldCheck, count: auditLogs.length },
          { id: 'settings', label: 'Settings', icon: Settings },
        ],
      },
    ],
    [inquiries.length, projects.length, blogPosts.length, testimonials.length, services.length, team.length, auditLogs.length]
  );

  const flatNavItems = useMemo(
    () => sidebarGroups.flatMap((g) => g.items),
    [sidebarGroups]
  );
  const activeNavItem = flatNavItems.find((i) => i.id === activeTab) || flatNavItems[0];

  const quickCommands = useMemo(
    () => [
      ...flatNavItems.map((item) => ({
        id: `nav-${item.id}`,
        label: `Go to ${item.label}`,
        hint: 'Navigation',
        icon: item.icon,
        action: () => setActiveTab(item.id),
      })),
      {
        id: 'act-new-project',
        label: 'New Case Study',
        hint: 'Create',
        icon: Plus,
        action: openCreateProjectModal,
      },
      {
        id: 'act-new-blog',
        label: 'New Tech Blog Article',
        hint: 'Create',
        icon: BookOpen,
        action: () => {
          setAutoCreateBlog(true);
          setActiveTab('blog');
        },
      },
      {
        id: 'act-settings-estimator',
        label: 'Settings: Estimator Pricing',
        hint: 'Config',
        icon: Calculator,
        action: () => {
          setSettingsSubTab('estimator');
          setActiveTab('settings');
        },
      },
      {
        id: 'act-settings-payment',
        label: 'Settings: Payment & Billing',
        hint: 'Config',
        icon: CreditCard,
        action: () => {
          setSettingsSubTab('payment');
          setActiveTab('settings');
        },
      },
      {
        id: 'act-refresh',
        label: 'Sync All Dashboard Data',
        hint: 'Action',
        icon: RefreshCw,
        action: loadAllData,
      },
    ],
    [flatNavItems, loadAllData]
  );

  const filteredCommands = useMemo(() => {
    const q = quickSearchQuery.trim().toLowerCase();
    if (!q) return quickCommands;
    return quickCommands.filter(
      (c) => c.label.toLowerCase().includes(q) || c.hint.toLowerCase().includes(q)
    );
  }, [quickCommands, quickSearchQuery]);

  // ─── UNAUTHENTICATED LOGIN & MFA SCREENS ─────────────────────────────────
  if (!isAuthenticated) {
    return (
      <div className="relative pt-[116px] sm:pt-32 pb-24 max-w-md mx-auto px-4 sm:px-0 min-h-screen flex flex-col justify-center">
        <SEO
          title="Admin Portal"
          description="Protected administrative portal for Syntax Studio."
          path="/admin"
          noindex
        />

        <div className="flex justify-end mb-3">
          <ThemeToggle showLabel size="sm" />
        </div>

        <Card variant="elevated" className="overflow-hidden">
          <div className="h-1.5 bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-600 dark:from-[#E8A33D] dark:via-[#5FC8C8] dark:to-[#6FCF97]" />
          <CardContent className="p-6 sm:p-8 space-y-6">
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 dark:bg-[#E8A33D]/10 dark:border-[#E8A33D]/30 dark:text-[#E8A33D] mb-3">
                <ShieldCheck className="w-6 h-6" aria-hidden="true" />
              </div>
              <Badge variant="emerald" size="sm" mono className="mb-2">
                PROTECTED CONSOLE • /ADMIN
              </Badge>
              <h1 className="font-display text-2xl font-bold text-ink tracking-tight">
                {authStep === 'password' && 'Admin Authentication'}
                {authStep === 'mfa_challenge' && 'MFA Verification'}
                {authStep === 'mfa_setup' && 'Enroll Authenticator (MFA)'}
                {authStep === 'mfa_recovery_backup' && 'Save Recovery Codes'}
              </h1>
              <p className="text-xs text-ink-muted mt-1">
                {authStep === 'password' && 'Sign in to access Syntax Studio operations.'}
                {authStep === 'mfa_challenge' && 'Enter your 6-digit TOTP code or one-time recovery key.'}
                {authStep === 'mfa_setup' && 'Link an authenticator app before entering the console.'}
                {authStep === 'mfa_recovery_backup' && 'Store these single-use backup codes in a secure vault.'}
              </p>
            </div>

            {authStep === 'password' && (
              <form onSubmit={handleLogin} className="space-y-4">
                <Input
                  label="Admin Password"
                  type="password"
                  required
                  autoComplete="current-password"
                  disabled={lockoutTimer > 0}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={lockoutTimer > 0 ? `Locked out (${lockoutTimer}s)` : '••••••••••••'}
                  leftIcon={<Lock className="w-4 h-4" />}
                />

                {lockoutTimer > 0 && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 dark:bg-[#EF6E6E]/10 dark:border-[#EF6E6E]/35 dark:text-[#EF6E6E] text-xs font-medium flex items-center gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Security lockout active: retry in {lockoutTimer}s</span>
                  </div>
                )}

                {authError && (
                  <p role="alert" className="text-xs font-medium text-red-700 dark:text-[#EF6E6E]">
                    {authError}
                  </p>
                )}

                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  fullWidth
                  loading={authLoading}
                  disabled={lockoutTimer > 0}
                  leftIcon={<Lock className="w-4 h-4" />}
                >
                  {authLoading
                    ? 'Verifying...'
                    : lockoutTimer > 0
                    ? `Locked out (${lockoutTimer}s)`
                    : 'Continue to MFA'}
                </Button>
              </form>
            )}

            {authStep === 'mfa_challenge' && (
              <form onSubmit={handleVerifyMfaChallenge} className="space-y-4">
                {!useRecoveryMode ? (
                  <Input
                    label="6-Digit Authenticator Code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    required
                    autoFocus
                    value={mfaCode}
                    onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="123456"
                    className="text-center tracking-[0.4em] text-base font-mono font-semibold"
                  />
                ) : (
                  <Input
                    label="One-Time Recovery Code"
                    type="text"
                    required
                    autoFocus
                    value={recoveryCodeInput}
                    onChange={(e) => setRecoveryCodeInput(e.target.value.toUpperCase())}
                    placeholder="XXXXX-XXXXX"
                    className="text-center tracking-widest text-sm font-mono font-semibold"
                  />
                )}

                {authError && (
                  <p role="alert" className="text-xs font-medium text-red-700">
                    {authError}
                  </p>
                )}

                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  fullWidth
                  loading={authLoading}
                  leftIcon={<ShieldCheck className="w-4 h-4" />}
                >
                  {authLoading ? 'Verifying MFA...' : 'Verify MFA & Enter'}
                </Button>

                <div className="flex items-center justify-between text-xs pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setUseRecoveryMode((v) => !v);
                      setAuthError('');
                    }}
                    className="text-emerald-700 dark:text-[#5FC8C8] hover:underline font-medium"
                  >
                    {useRecoveryMode ? 'Use authenticator app' : 'Use a recovery code'}
                  </button>
                  <button
                    type="button"
                    onClick={resetMfaAuthFlow}
                    className="text-ink-muted hover:text-ink"
                  >
                    Back to login
                  </button>
                </div>
              </form>
            )}

            {authStep === 'mfa_setup' && mfaEnrollPayload && (
              <form onSubmit={handleConfirmMfaSetup} className="space-y-4">
                <div className="p-4 rounded-xl bg-canvas-subtle border border-border text-center space-y-3">
                  <p className="text-xs text-ink-muted">
                    Scan this QR code in Google Authenticator, 1Password, or Bitwarden:
                  </p>
                  <div className="inline-block p-2.5 rounded-xl bg-white border border-border shadow-card">
                    <img
                      src={mfaEnrollPayload.qrDataUrl}
                      alt="Syntax Studio TOTP MFA QR Code"
                      width={180}
                      height={180}
                      className="w-[180px] h-[180px]"
                    />
                  </div>
                  <div className="text-xs text-ink-muted break-all">
                    <span className="font-semibold text-ink block mb-1">Manual setup key:</span>
                    <code className="select-all font-mono text-emerald-800 bg-emerald-50 border border-emerald-200 dark:text-[#5FC8C8] dark:bg-[#1A2230] dark:border-[#26303F] px-2.5 py-1 rounded-lg inline-block">
                      {mfaEnrollPayload.manualEntryKey}
                    </code>
                  </div>
                </div>

                <Input
                  label="Confirm with First 6-Digit Code"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                  className="text-center tracking-[0.4em] text-base font-mono font-semibold"
                />

                {authError && (
                  <p role="alert" className="text-xs font-medium text-red-700">
                    {authError}
                  </p>
                )}

                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  fullWidth
                  loading={authLoading}
                  disabled={mfaCode.length !== 6}
                >
                  {authLoading ? 'Activating MFA...' : 'Activate MFA'}
                </Button>
              </form>
            )}

            {authStep === 'mfa_recovery_backup' && (
              <div className="space-y-4">
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 dark:bg-[#E8A33D]/15 dark:border-[#E8A33D]/35 dark:text-[#E8A33D] font-medium">
                  Save these one-time recovery codes now. They will NOT be shown again.
                </div>
                <div className="grid grid-cols-2 gap-2 p-3.5 rounded-xl bg-canvas-subtle border border-border font-mono text-xs text-ink">
                  {generatedRecoveryCodes.map((rc) => (
                    <code key={rc} className="px-2 py-1.5 rounded-lg bg-surface border border-border text-center">
                      {rc}
                    </code>
                  ))}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  fullWidth
                  leftIcon={<Copy className="w-3.5 h-3.5" />}
                  onClick={() => {
                    navigator.clipboard?.writeText(generatedRecoveryCodes.join('\n'));
                    showToast('Recovery codes copied to clipboard', 'success');
                  }}
                >
                  Copy Recovery Codes
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  fullWidth
                  onClick={() => {
                    setGeneratedRecoveryCodes([]);
                    resetMfaAuthFlow();
                    setIsAuthenticated(true);
                    showToast('MFA enrolled! Welcome to Studio Console.', 'success');
                  }}
                >
                  Enter Studio Console
                </Button>
              </div>
            )}

            <div className="pt-4 border-t border-border text-center">
              <p className="text-[11px] font-mono text-ink-muted inline-flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                HttpOnly Cookie Session • CSRF &amp; TOTP Protected
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isHealthy = !healthData || healthData.status === 'ok' || healthData.status === 'healthy';

  const renderSidebarNav = ({ collapsed = false, onSelect } = {}) => (
    <nav aria-label="Admin console navigation" className="space-y-5">
      {sidebarGroups.map((group) => (
        <div key={group.label} className="space-y-1">
          {!collapsed && (
            <div className="px-3 pb-1 text-[11px] font-mono uppercase tracking-wider text-ink-subtle font-semibold">
              {group.label}
            </div>
          )}
          {group.items.map((item) => {
            const isTabActive = activeTab === item.id;
            const Icon = item.icon;
            const btn = (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  onSelect?.();
                }}
                aria-current={isTabActive ? 'page' : undefined}
                aria-label={collapsed ? item.label : undefined}
                className={[
                'relative w-full flex items-center rounded-xl transition-colors text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-[#E8A33D]',
                  collapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2.5',
                  isTabActive
                    ? 'text-emerald-900 dark:text-[#E8A33D] font-semibold'
                    : 'text-ink-muted hover:bg-canvas-subtle hover:text-ink',
                ].join(' ')}
              >
                {isTabActive && (
                  <motion.span
                    layoutId={collapsed ? 'admin-sidebar-active-collapsed' : 'admin-sidebar-active'}
                    transition={shouldReduceMotion ? { duration: 0 } : SNAPPY_SPRING}
                    className="absolute inset-0 rounded-xl bg-emerald-50 border border-emerald-200 dark:bg-[#E8A33D]/15 dark:border-[#E8A33D]/40"
                    aria-hidden="true"
                  />
                )}
                <div className={`relative z-10 flex items-center ${collapsed ? '' : 'gap-2.5 min-w-0'}`}>
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 ${
                      isTabActive ? 'text-emerald-700 dark:text-[#E8A33D]' : 'text-ink-subtle'
                    }`}
                    aria-hidden="true"
                  />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </div>
                {!collapsed && item.count !== undefined && (
                  <span
                    className={`relative z-10 px-2 py-0.5 rounded-full text-[11px] font-mono leading-none ${
                      isTabActive
                        ? 'bg-emerald-700 text-white dark:bg-[#E8A33D] dark:text-[#0B0F14]'
                        : 'bg-canvas-subtle text-ink-muted border border-border'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );

            return collapsed ? (
              <Tooltip key={item.id} content={item.label} side="right">
                {btn}
              </Tooltip>
            ) : (
              btn
            );
          })}
        </div>
      ))}
    </nav>
  );

  // ─── AUTHENTICATED ADMIN CONSOLE ─────────────────────────────────────────
  return (
    <div className="relative pt-[112px] sm:pt-28 pb-20 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 min-h-screen">
      <SEO
        title="Admin Dashboard"
        description="Protected administrative dashboard for Syntax Studio."
        path="/admin"
        noindex
      />

      {/* Topbar */}
      <header className="mb-6 rounded-2xl border border-border bg-surface shadow-card px-4 py-3.5 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            className="md:hidden min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl bg-canvas-subtle border border-border text-ink hover:border-emerald-300 transition-colors"
            onClick={() => setIsSidebarOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={isSidebarOpen}
            aria-controls="admin-mobile-nav"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>

          <div className="min-w-0 space-y-1">
            <Breadcrumbs
              items={[
                { label: 'Studio', to: '/' },
                { label: 'Admin Console' },
                { label: activeNavItem?.label || 'Overview' },
              ]}
            />
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-xl sm:text-2xl font-bold text-ink tracking-tight truncate">
                {activeNavItem?.label || 'Studio Management Console'}
              </h1>
              <Badge variant={isHealthy ? 'emerald' : 'amber'} size="sm" dot mono>
                <Activity className="w-3 h-3" aria-hidden="true" />
                {healthData?.status === 'ok' ? 'System Healthy' : 'Connected'}
              </Badge>
              {mfaStatus?.enrolled && (
                <Badge variant="teal" size="sm" mono>
                  <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                  MFA Active
                </Badge>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
          <ThemeToggle showLabel size="sm" />
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Search className="w-3.5 h-3.5" />}
            onClick={() => {
              setQuickSearchQuery('');
              setIsQuickSearchOpen(true);
            }}
          >
            <span>Quick Jump</span>
            <kbd className="hidden sm:inline-block ml-1 px-1.5 py-0.5 text-[10px] font-mono bg-canvas-subtle border border-border rounded text-ink-muted">
              ⌘K
            </kbd>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            loading={loadingData}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            onClick={loadAllData}
          >
            Sync
          </Button>
          <Button
            variant="danger-outline"
            size="sm"
            leftIcon={<LogOut className="w-3.5 h-3.5" />}
            onClick={() => handleLogout()}
          >
            Logout
          </Button>
        </div>
      </header>

      {/* Main Layout: Collapsible Desktop Sidebar + Content */}
      <div className="flex flex-col md:flex-row gap-6 items-start">
        <aside
          aria-label="Desktop admin sidebar"
          className={[
            'hidden md:flex flex-col shrink-0 rounded-2xl border border-border bg-surface shadow-card transition-[width] duration-200 sticky top-24',
            isSidebarCollapsed ? 'w-[76px] p-2.5' : 'w-64 p-3.5',
          ].join(' ')}
        >
          <div
            className={`flex items-center pb-3 mb-3 border-b border-border ${
              isSidebarCollapsed ? 'justify-center' : 'justify-between px-1'
            }`}
          >
            {!isSidebarCollapsed && (
              <span className="font-mono text-xs font-semibold text-emerald-800 dark:text-[#E8A33D]">
                SYNTAX // CONSOLE
              </span>
            )}
            <button
              type="button"
              onClick={() => setIsSidebarCollapsed((v) => !v)}
              aria-label={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!isSidebarCollapsed}
              className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-canvas-subtle transition-colors"
            >
              {isSidebarCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>

          {renderSidebarNav({ collapsed: isSidebarCollapsed })}
        </aside>

        {/* Mobile SlideOverSheet Drawer */}
        <SlideOverSheet
          open={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          side="left"
          size="sm"
          title="Studio Console"
          description="Navigate management modules"
        >
          <div id="admin-mobile-nav">
            {renderSidebarNav({
              collapsed: false,
              onSelect: () => setIsSidebarOpen(false),
            })}
          </div>
        </SlideOverSheet>

        {/* Main Tab Content */}
        <main className="flex-1 w-full min-w-0">
          <AdminTabErrorBoundary resetKey={activeTab} onResetTab={() => setActiveTab('overview')}>
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                variants={tabPanelVariants}
                initial={shouldReduceMotion ? false : 'initial'}
                animate="animate"
              >
              {/* 0. OVERVIEW */}
              {activeTab === 'overview' && (
                <AdminOverview
                  projects={projects}
                  services={services}
                  inquiries={inquiries}
                  blogPosts={blogPosts}
                  testimonials={testimonials}
                  team={team}
                  auditLogs={auditLogs}
                  healthData={healthData}
                  currencySymbol={settings?.paymentDetails?.currencySymbol || '₹'}
                  onNavigateTab={(tab) => setActiveTab(tab)}
                  onNewProject={openCreateProjectModal}
                  onNewBlogPost={() => {
                    setAutoCreateBlog(true);
                    setActiveTab('blog');
                  }}
                  onRefreshData={loadAllData}
                />
              )}

              {/* 1. INQUIRIES CRM */}
              {activeTab === 'inquiries' && (
                <AdminInquiriesManager
                  inquiries={inquiries}
                  loading={loadingData}
                  refreshing={refreshingInquiries}
                  onRefresh={handleRefreshInquiries}
                  onUpdateStatus={handleInquiryStatus}
                  onUpdateInquiry={handleUpdateInquiryData}
                  onSendInvoice={handleSendInquiryInvoice}
                  onDeleteInquiry={handleDeleteInquiry}
                  currencySymbol={settings?.paymentDetails?.currencySymbol || '₹'}
                />
              )}

              {/* 2. TECH BLOG */}
              {activeTab === 'blog' && (
                <AdminBlogManager
                  blogPosts={blogPosts}
                  token={token}
                  onSavePost={handleSaveBlogPost}
                  onDeletePost={handleDeleteBlogPost}
                  showToast={showToast}
                  loading={loadingData}
                  autoOpenCreate={autoCreateBlog}
                  onAutoOpenHandled={() => setAutoCreateBlog(false)}
                />
              )}

              {/* 3. SECURITY AUDIT LOGS & MFA */}
              {activeTab === 'audit' && (
                <div className="space-y-6">
                  <Card>
                    <CardContent className="p-5 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <ShieldCheck className="w-5 h-5 text-emerald-700" aria-hidden="true" />
                            <h3 className="font-display font-bold text-base text-ink">
                              Admin Multi-Factor Authentication (TOTP)
                            </h3>
                          </div>
                          <p className="text-xs font-mono text-ink-muted mt-1">
                            {mfaStatus?.enrolled
                              ? `Status: ACTIVE • Recovery Codes Remaining: ${mfaStatus.remainingRecoveryCodes}`
                              : 'Status: MFA Status Loading or Pending'}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            leftIcon={<KeyRound className="w-3.5 h-3.5" />}
                            onClick={handleRegenerateRecoveryCodes}
                          >
                            Rotate Recovery Codes
                          </Button>
                          <Button
                            variant="danger-outline"
                            size="sm"
                            onClick={handleResetMfa}
                          >
                            Reset MFA Device
                          </Button>
                        </div>
                      </div>

                      {generatedRecoveryCodes.length > 0 && (
                        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 dark:bg-[#E8A33D]/10 dark:border-[#E8A33D]/35 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-amber-900 dark:text-[#E8A33D]">
                              New One-Time Recovery Codes (Shown Once)
                            </span>
                            <button
                              type="button"
                              onClick={() => setGeneratedRecoveryCodes([])}
                              className="text-xs font-medium text-ink-muted hover:text-ink"
                            >
                              Dismiss
                            </button>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs text-ink">
                            {generatedRecoveryCodes.map((rc) => (
                              <code
                                key={rc}
                                className="px-2 py-1.5 rounded-lg bg-surface border border-amber-200 dark:border-[#E8A33D]/30 text-center"
                              >
                                {rc}
                              </code>
                            ))}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  <AdminAuditLogs
                    auditLogs={auditLogs}
                    healthData={healthData}
                    onRefresh={handleRefreshAuditLogs}
                    loading={loadingAuditLogs}
                    onLoadMore={handleLoadMoreAuditLogs}
                    hasMore={hasMoreAuditLogs}
                    loadingMore={loadingMoreAuditLogs}
                  />
                </div>
              )}

              {/* 4. PROJECTS / CASE STUDIES */}
              {activeTab === 'projects' && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <h2 className="font-display text-2xl font-bold text-ink tracking-tight">
                          Project Case Studies
                        </h2>
                        <Badge variant="emerald" mono>
                          {projects.length} Total
                        </Badge>
                      </div>
                      <p className="text-sm text-ink-muted mt-1">
                        Manage portfolio projects, priority order, and technical case studies.
                      </p>
                    </div>
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<Plus className="w-4 h-4" />}
                      onClick={openCreateProjectModal}
                    >
                      New Case Study
                    </Button>
                  </div>

                  {projects.length === 0 ? (
                    <EmptyState
                      icon={Layers}
                      title="No case studies found"
                      description="Add your first portfolio project to showcase on the website."
                      action={{ label: 'New Case Study', onClick: openCreateProjectModal }}
                    />
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                      {projects.map((proj) => (
                        <Card key={proj.id} variant="interactive" className="overflow-hidden flex flex-col justify-between">
                          <div className="h-36 w-full bg-canvas-subtle relative overflow-hidden border-b border-border">
                            <img
                              src={proj.coverImage || '/images/og-projects.png'}
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = '/images/og-projects.png';
                              }}
                              alt={proj.title}
                              width={400}
                              height={144}
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-cover"
                            />
                            {proj.liveUrl && (
                              <SafeExternalLink
                                href={proj.liveUrl}
                                className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full text-[11px] font-mono bg-surface/95 border border-border text-emerald-800 dark:text-[#5FC8C8] font-medium inline-flex items-center gap-1 shadow-card hover:border-emerald-300 dark:hover:border-[#5FC8C8]/60"
                              >
                                <Globe className="w-3 h-3" aria-hidden="true" />
                                Live
                              </SafeExternalLink>
                            )}
                          </div>

                          <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                            <div>
                              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                                <Badge variant="teal" size="sm">
                                  {proj.category || 'Web Application'}
                                </Badge>
                                <div className="flex items-center gap-1.5">
                                  <Badge
                                    variant={(Number(proj.priority) || 99) <= 4 ? 'emerald' : 'neutral'}
                                    size="sm"
                                    mono
                                  >
                                    P{proj.priority || '—'}
                                    {(Number(proj.priority) || 99) <= 4 && ' • Home'}
                                  </Badge>
                                  {proj.featured === false && (
                                    <Badge variant="neutral" size="sm">
                                      Unfeatured
                                    </Badge>
                                  )}
                                  <span className="text-xs font-mono text-ink-muted">{proj.year}</span>
                                </div>
                              </div>
                              <h3 className="font-display text-base font-bold text-ink mb-1">
                                {proj.title}
                              </h3>
                              <p className="text-xs text-ink-muted line-clamp-2 leading-relaxed">
                                {proj.shortDescription}
                              </p>
                            </div>

                            <div className="pt-3 border-t border-border flex items-center justify-between text-xs font-mono">
                              <span className="text-ink-muted truncate max-w-[60%]">
                                /{proj.slug}
                              </span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => openEditProjectModal(proj)}
                                  aria-label={`Edit project ${proj.title}`}
                                  className="p-1.5 rounded-lg border border-border bg-surface text-ink-muted hover:text-emerald-700 hover:border-emerald-300 dark:hover:text-[#5FC8C8] dark:hover:border-[#5FC8C8]/50 transition-colors"
                                >
                                  <Edit className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteProject(proj.id, proj.title)}
                                  aria-label={`Delete project ${proj.title}`}
                                  className="p-1.5 rounded-lg border border-border bg-surface text-red-700 hover:bg-red-50 hover:border-red-300 dark:text-[#EF6E6E] dark:hover:bg-[#EF6E6E]/10 dark:hover:border-[#EF6E6E]/40 transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 5. FOUNDERS & TEAM */}
              {activeTab === 'team' && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <h2 className="font-display text-2xl font-bold text-ink tracking-tight">
                          Founders &amp; Team Portfolios
                        </h2>
                        <Badge variant="emerald" mono>
                          {team.length} Profiles
                        </Badge>
                      </div>
                      <p className="text-sm text-ink-muted mt-1">
                        Manage founder bios, skills, credentials, and portfolio links.
                      </p>
                    </div>
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<Plus className="w-4 h-4" />}
                      onClick={() => {
                        const initial = {
                          name: '',
                          slug: `member-${Date.now().toString().slice(-4)}`,
                          role: 'Full-Stack Developer',
                          specialty: 'Web Development & UI',
                          profileImage: '',
                          bio: '',
                          shortBio: '',
                          quote: '',
                          stats: [
                            { label: 'DSA Solved', value: 300, suffix: '+' },
                            { label: 'Projects Built', value: 5, suffix: '+' },
                          ],
                          education: {
                            degree: 'B.Tech',
                            institution: 'University',
                            duration: '2023-2027',
                            score: '8.5 CGPA',
                          },
                          skills: [
                            { category: 'Frontend', items: ['React', 'Tailwind'] },
                            { category: 'Backend', items: ['Node.js', 'Express'] },
                          ],
                          rolesTypewriter: ['Full-Stack Developer', 'Software Engineer'],
                          contact: {
                            email: '',
                            phone: '',
                            location: '',
                            github: '',
                            linkedin: '',
                            resumeUrl: '',
                          },
                        };
                        initialMemberSnapshotRef.current = JSON.stringify(initial);
                        setCurrentMember(initial);
                        setIsEditingMember(true);
                      }}
                    >
                      Add Team Member
                    </Button>
                  </div>

                  {team.length === 0 ? (
                    <EmptyState
                      icon={Users}
                      title="No team members found"
                      description="Add founder or engineer profiles to display on /team."
                    />
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {team.map((mbr) => (
                        <Card key={mbr.id} padding="md" className="space-y-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3.5 min-w-0">
                              <div className="w-14 h-14 rounded-xl bg-canvas-subtle border border-border overflow-hidden shrink-0">
                                <img
                                  src={mbr.profileImage || '/favicon.png'}
                                  onError={(e) => {
                                    e.currentTarget.onerror = null;
                                    e.currentTarget.src = '/favicon.png';
                                  }}
                                  alt={mbr.name}
                                  width={56}
                                  height={56}
                                  loading="lazy"
                                  decoding="async"
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="min-w-0">
                                <h3 className="font-display text-lg font-bold text-ink truncate">
                                  {mbr.name}
                                </h3>
                                <p className="text-xs font-semibold text-emerald-700 dark:text-[#E8A33D] truncate">
                                  {mbr.role}
                                </p>
                                <p className="text-xs text-ink-muted truncate">{mbr.specialty}</p>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <Button
                                variant="outline"
                                size="xs"
                                leftIcon={<Edit className="w-3.5 h-3.5" />}
                                onClick={() => {
                                  const initial = {
                                    ...mbr,
                                    stats: Array.isArray(mbr.stats) ? [...mbr.stats] : [],
                                    skills: Array.isArray(mbr.skills) ? [...mbr.skills] : [],
                                    journey: Array.isArray(mbr.journey) ? [...mbr.journey] : [],
                                    rolesTypewriter: Array.isArray(mbr.rolesTypewriter)
                                      ? [...mbr.rolesTypewriter]
                                      : [],
                                    education: mbr.education || {
                                      degree: '',
                                      institution: '',
                                      duration: '',
                                      score: '',
                                    },
                                    contact: mbr.contact || {
                                      email: '',
                                      phone: '',
                                      location: '',
                                      github: '',
                                      linkedin: '',
                                      resumeUrl: '',
                                    },
                                  };
                                  initialMemberSnapshotRef.current = JSON.stringify(initial);
                                  setCurrentMember(initial);
                                  setIsEditingMember(true);
                                }}
                              >
                                Edit
                              </Button>
                              <button
                                type="button"
                                aria-label={`Delete team member ${mbr.name}`}
                                onClick={() => handleDeleteMember(mbr.id, mbr.name)}
                                className="p-1.5 rounded-lg border border-border text-red-700 hover:bg-red-50 hover:border-red-300 dark:text-[#EF6E6E] dark:hover:bg-[#EF6E6E]/10 dark:hover:border-[#EF6E6E]/40 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>

                          <p className="text-xs text-ink-muted leading-relaxed line-clamp-2">
                            {mbr.shortBio || mbr.bio}
                          </p>

                          <div className="pt-3 border-t border-border flex justify-between items-center text-xs font-mono">
                            <span className="text-ink-muted truncate max-w-[60%]">
                              /team/{mbr.slug}
                            </span>
                            <SafeExternalLink
                              href={`/team/${mbr.slug}`}
                              className="text-emerald-700 dark:text-[#5FC8C8] hover:underline inline-flex items-center gap-1 shrink-0 font-medium"
                            >
                              <span>View Portfolio</span>
                              <ExternalLink className="w-3 h-3" aria-hidden="true" />
                            </SafeExternalLink>
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 6. PRICING & SERVICES */}
              {activeTab === 'services' && (
                <div className="space-y-6">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <h2 className="font-display text-2xl font-bold text-ink tracking-tight">
                          Pricing &amp; Services
                        </h2>
                        <Badge variant="emerald" mono>
                          {services.length} Services
                        </Badge>
                      </div>
                      <p className="text-sm text-ink-muted mt-1">
                        Manage agency offerings, estimator rates, engagement tiers, and payment channels.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        leftIcon={<Calculator className="w-3.5 h-3.5" />}
                        onClick={() => {
                          setSettingsSubTab('estimator');
                          setActiveTab('settings');
                        }}
                      >
                        Estimator Pricing
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        leftIcon={<CreditCard className="w-3.5 h-3.5" />}
                        onClick={() => {
                          setSettingsSubTab('payment');
                          setActiveTab('settings');
                        }}
                      >
                        Payment &amp; Billing
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        leftIcon={<Layers className="w-3.5 h-3.5" />}
                        onClick={() => {
                          setSettingsSubTab('tiers');
                          setActiveTab('settings');
                        }}
                      >
                        Engagement Tiers
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        leftIcon={<Plus className="w-4 h-4" />}
                        onClick={() => {
                          const initial = {
                            code: `0${services.length + 1}`,
                            title: '',
                            shortDescription: '',
                            overview: '',
                            typicalTimeline: '2–3 Weeks',
                            problemsSolved: [],
                            technologies: ['React', 'Node.js'],
                            price: 0,
                            priceLabel: '',
                            order: services.length + 1,
                            enabled: true,
                            deliverables: [{ id: Date.now(), text: 'New deliverable', order: 1 }],
                          };
                          initialServiceSnapshotRef.current = JSON.stringify(initial);
                          setCurrentService(initial);
                          setServiceTechInput('');
                          setServiceProblemInput('');
                          setIsEditingService(true);
                        }}
                      >
                        Add Service
                      </Button>
                    </div>
                  </div>

                  {services.length === 0 ? (
                    <EmptyState
                      icon={DollarSign}
                      title="No services found"
                      description="Create your first service offering to display on /services."
                    />
                  ) : (
                    <div className="grid grid-cols-1 gap-4">
                      {services.map((serv) => (
                        <Card key={serv.id} padding="md">
                          <div className="flex flex-col sm:flex-row justify-between gap-4 items-start sm:items-center">
                            <div className="flex-1 min-w-0 space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2.5">
                                <Badge variant="neutral" mono>
                                  // {serv.code}
                                </Badge>
                                <h3 className="font-display font-bold text-ink text-base">
                                  {serv.title}
                                </h3>
                                {serv.enabled === false ? (
                                  <Badge variant="red" size="sm" icon={<XCircle className="w-3 h-3" />}>
                                    Disabled
                                  </Badge>
                                ) : (
                                  <Badge variant="emerald" size="sm" icon={<CheckCircle2 className="w-3 h-3" />}>
                                    Active
                                  </Badge>
                                )}
                              </div>
                              <p className="text-sm text-ink-muted line-clamp-1">
                                {serv.shortDescription}
                              </p>
                              <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-ink-muted">
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                                  {serv.typicalTimeline}
                                </span>
                                {serv.price > 0 && (
                                  <Badge variant="emerald" mono>
                                    {settings?.paymentDetails?.currencySymbol || '₹'}
                                    {Number(serv.price).toLocaleString('en-IN')}
                                  </Badge>
                                )}
                                {serv.priceLabel && (
                                  <span className="text-teal-700 dark:text-[#5FC8C8] font-medium">{serv.priceLabel}</span>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-2 pt-3 sm:pt-0 w-full sm:w-auto justify-end border-t border-border sm:border-0">
                              <Button
                                variant="outline"
                                size="xs"
                                leftIcon={<Edit className="w-3.5 h-3.5" />}
                                onClick={() => {
                                  let mappedDeliverables = serv.deliverables || [];
                                  if (
                                    mappedDeliverables.length > 0 &&
                                    typeof mappedDeliverables[0] === 'string'
                                  ) {
                                    mappedDeliverables = mappedDeliverables.map((d, i) => ({
                                      id: Date.now() + i,
                                      text: d,
                                      order: i + 1,
                                    }));
                                  }
                                  const initial = {
                                    ...serv,
                                    problemsSolved: Array.isArray(serv.problemsSolved)
                                      ? [...serv.problemsSolved]
                                      : [],
                                    technologies: Array.isArray(serv.technologies)
                                      ? [...serv.technologies]
                                      : [],
                                    deliverables: mappedDeliverables,
                                  };
                                  initialServiceSnapshotRef.current = JSON.stringify(initial);
                                  setCurrentService(initial);
                                  setServiceTechInput('');
                                  setServiceProblemInput('');
                                  setIsEditingService(true);
                                }}
                              >
                                Edit
                              </Button>
                              <Button
                                variant="danger-outline"
                                size="xs"
                                leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                                onClick={() => handleDeleteService(serv.id, serv.title)}
                              >
                                Delete
                              </Button>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 7. TESTIMONIALS */}
              {activeTab === 'testimonials' && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <h2 className="font-display text-2xl font-bold text-ink tracking-tight">
                          Client Testimonials
                        </h2>
                        <Badge variant="emerald" mono>
                          {testimonials.length} Reviews
                        </Badge>
                      </div>
                      <p className="text-sm text-ink-muted mt-1">
                        Manage verified client feedback and ratings shown on the site.
                      </p>
                    </div>
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<Plus className="w-4 h-4" />}
                      onClick={() => {
                        const initial = {
                          clientName: '',
                          role: '',
                          company: '',
                          content: '',
                          rating: 5,
                          projectRef: '',
                          verified: true,
                          isSample: false,
                        };
                        initialTestimonialSnapshotRef.current = JSON.stringify(initial);
                        setCurrentTestimonial(initial);
                        setIsEditingTestimonial(true);
                      }}
                    >
                      Add Testimonial
                    </Button>
                  </div>

                  {testimonials.length === 0 ? (
                    <EmptyState
                      icon={Star}
                      title="No testimonials yet"
                      description="Add verified client reviews to display social proof."
                    />
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                      {testimonials.map((test) => (
                        <Card key={test.id} padding="md" className="flex flex-col justify-between space-y-4">
                          <div>
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex gap-1" aria-label={`Rated ${test.rating || 5} out of 5 stars`}>
                                {[...Array(test.rating || 5)].map((_, i) => (
                                  <Star
                                    key={i}
                                    className="w-3.5 h-3.5 text-amber-500 fill-amber-500"
                                    aria-hidden="true"
                                  />
                                ))}
                              </div>
                              <Badge variant={test.verified !== false ? 'emerald' : 'neutral'} size="sm" mono>
                                {test.verified !== false ? 'Verified' : 'Unverified'}
                              </Badge>
                            </div>
                            <p className="text-sm text-ink-muted italic leading-relaxed">
                              "{test.content}"
                            </p>
                          </div>

                          <div className="pt-3 border-t border-border flex items-center justify-between">
                            <div className="min-w-0">
                              <h4 className="font-display font-semibold text-ink text-sm truncate">
                                {test.clientName}
                              </h4>
                              <p className="text-xs text-ink-muted truncate">
                                {test.role}
                                {test.company ? `, ${test.company}` : ''}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                aria-label={`Edit testimonial from ${test.clientName}`}
                                onClick={() => {
                                  const initial = {
                                    ...test,
                                    content: test.content || test.quote || '',
                                    rating: test.rating ?? 5,
                                    verified: test.verified !== false,
                                  };
                                  initialTestimonialSnapshotRef.current = JSON.stringify(initial);
                                  setCurrentTestimonial(initial);
                                  setIsEditingTestimonial(true);
                                }}
                                className="p-1.5 rounded-lg border border-border text-ink-muted hover:text-emerald-700 hover:border-emerald-300 transition-colors"
                              >
                                <Edit className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Delete testimonial from ${test.clientName}`}
                                onClick={() => handleDeleteTestimonial(test.id, test.clientName)}
                                className="p-1.5 rounded-lg border border-border text-red-700 hover:bg-red-50 hover:border-red-300 dark:text-[#EF6E6E] dark:hover:bg-[#EF6E6E]/10 dark:hover:border-[#EF6E6E]/40 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 8. SETTINGS */}
              {activeTab === 'settings' && settings && (
                <StudioSettingsManager
                  settings={settings}
                  setSettings={setSettings}
                  onSave={handleSaveSettings}
                  saving={savingSettings}
                  showToast={showToast}
                  token={token}
                  initialSubTab={settingsSubTab}
                />
              )}
              </motion.div>
            </AnimatePresence>
          </AdminTabErrorBoundary>
        </main>
      </div>

      {/* ─── DIALOGS & MODALS ────────────────────────────────────────────────── */}

      {/* ConfirmDialog for Destructive Deletes & MFA Resets */}
      <ConfirmDialog
        open={confirmDialog.isOpen}
        onClose={() => setConfirmDialog((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={confirmDialog.onConfirm}
        title={confirmDialog.title}
        description={confirmDialog.message}
        confirmLabel={confirmDialog.confirmLabel || 'Delete'}
        loading={confirmDialog.loading}
        variant="danger"
      />

      {/* Step-Up MFA Verification Modal */}
      <Modal
        open={stepUpModal.isOpen}
        onClose={() => setStepUpModal((prev) => ({ ...prev, isOpen: false, onSubmitCode: null }))}
        title={stepUpModal.title}
        description={stepUpModal.description}
        size="sm"
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                setStepUpModal((prev) => ({ ...prev, isOpen: false, onSubmitCode: null }))
              }
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="stepup-mfa-form"
              variant="primary"
              size="sm"
              loading={stepUpModal.loading}
              disabled={stepUpModal.code.length !== 6}
            >
              Authorize Action
            </Button>
          </>
        }
      >
        <form id="stepup-mfa-form" onSubmit={handleStepUpSubmit} className="space-y-4">
          <Input
            label="6-Digit Authenticator Code"
            type="text"
            inputMode="numeric"
            maxLength={6}
            required
            autoFocus
            value={stepUpModal.code}
            onChange={(e) =>
              setStepUpModal((prev) => ({
                ...prev,
                code: e.target.value.replace(/\D/g, '').slice(0, 6),
              }))
            }
            placeholder="123456"
            className="text-center tracking-[0.4em] text-base font-mono font-semibold"
            error={stepUpModal.error || undefined}
          />
        </form>
      </Modal>

      {/* Quick Jump / Command Search Modal */}
      <Modal
        open={isQuickSearchOpen}
        onClose={() => setIsQuickSearchOpen(false)}
        title="Quick Jump & Actions"
        description="Jump to any console tab, settings section, or quick action."
        size="md"
      >
        <div className="space-y-4">
          <Input
            aria-label="Search admin commands"
            autoFocus
            leftIcon={<Search className="w-4 h-4" />}
            placeholder="Type a section, setting, or action..."
            value={quickSearchQuery}
            onChange={(e) => setQuickSearchQuery(e.target.value)}
          />
          <div className="max-h-72 overflow-y-auto divide-y divide-border rounded-xl border border-border">
            {filteredCommands.length > 0 ? (
              filteredCommands.map((cmd) => {
                const Icon = cmd.icon;
                return (
                  <button
                    key={cmd.id}
                    type="button"
                    onClick={() => {
                      setIsQuickSearchOpen(false);
                      cmd.action();
                    }}
                    className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-emerald-50/60 dark:hover:bg-[#1A2230] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon className="w-4 h-4 text-emerald-700 dark:text-[#E8A33D] shrink-0" aria-hidden="true" />
                      <span className="text-sm font-medium text-ink truncate">{cmd.label}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant="neutral" size="sm" mono>
                        {cmd.hint}
                      </Badge>
                      <ArrowRight className="w-3.5 h-3.5 text-ink-subtle" aria-hidden="true" />
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="p-6 text-center text-xs text-ink-muted">
                No matching admin sections or actions.
              </div>
            )}
          </div>
        </div>
      </Modal>

      {/* Project Edit Modal */}
      <Modal
        open={Boolean(isEditingProject && currentProject)}
        onClose={() =>
          requestGuardedModalClose(
            currentProject,
            initialProjectSnapshotRef,
            () => setIsEditingProject(false),
            'project case study'
          )
        }
        title={currentProject?.id ? 'Edit Project Case Study' : 'Create New Case Study'}
        description="Configure portfolio metadata, technical narrative, gallery screenshots, and client feedback."
        size="xl"
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                requestGuardedModalClose(
                  currentProject,
                  initialProjectSnapshotRef,
                  () => setIsEditingProject(false),
                  'project case study'
                )
              }
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="project-editor-form"
              variant="primary"
              size="sm"
              loading={savingProject}
              leftIcon={<Save className="w-3.5 h-3.5" />}
            >
              {savingProject ? 'Saving...' : 'Save Project'}
            </Button>
          </>
        }
      >
        {currentProject && (
          <form id="project-editor-form" onSubmit={handleSaveProject} className="space-y-5">
            {projectFormError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{projectFormError}</span>
              </div>
            )}

            <div className="p-4 rounded-xl border border-border bg-canvas-subtle space-y-3">
              <ImageUploader
                label="Project Cover Image (ImageKit Upload)"
                currentImageUrl={currentProject.coverImage}
                folder="/syntax-studio/projects"
                token={token}
                onUploadComplete={(url) => {
                  setCurrentProject((prev) => (prev ? { ...prev, coverImage: url } : prev));
                  if (url) showToast('Project image uploaded to ImageKit!', 'success');
                }}
              />
              <Input
                label="Or Paste Direct Cover URL"
                placeholder="https://..."
                value={currentProject.coverImage || ''}
                onChange={(e) => setCurrentProject({ ...currentProject, coverImage: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Project Title"
                required
                value={currentProject.title || ''}
                onChange={(e) => {
                  const titleVal = e.target.value;
                  if (!currentProject.id && !isSlugManuallyEdited) {
                    const generated = autoGenerateProjectSlug(titleVal);
                    setCurrentProject({
                      ...currentProject,
                      title: titleVal,
                      slug: generated.length >= 2 ? generated : currentProject.slug,
                    });
                  } else {
                    setCurrentProject({ ...currentProject, title: titleVal });
                  }
                }}
              />
              <Input
                label="Slug (URL Key)"
                required
                value={currentProject.slug || ''}
                onChange={(e) => {
                  setIsSlugManuallyEdited(true);
                  setCurrentProject({
                    ...currentProject,
                    slug: e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '-'),
                  });
                }}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <Input
                label="Priority"
                type="number"
                min="1"
                max="9999"
                required
                value={currentProject.priority ?? 99}
                onChange={(e) => {
                  const raw = e.target.value;
                  setCurrentProject({
                    ...currentProject,
                    priority: raw === '' ? '' : parseInt(raw, 10),
                  });
                }}
              />
              <Select
                label="Category"
                value={currentProject.category || 'Web Application'}
                onChange={(e) => setCurrentProject({ ...currentProject, category: e.target.value })}
                options={[
                  'E-commerce',
                  'Web Application',
                  'Systems & APIs',
                  'Business Website',
                  'AI & Machine Learning',
                  ...(currentProject.category &&
                  ![
                    'E-commerce',
                    'Web Application',
                    'Systems & APIs',
                    'Business Website',
                    'AI & Machine Learning',
                  ].includes(currentProject.category)
                    ? [currentProject.category]
                    : []),
                ]}
              />
              <Select
                label="Author"
                value={currentProject.author || 'Akshat Gupta'}
                onChange={(e) => {
                  const author = e.target.value;
                  const matchedMember = team.find((m) => m.name === author);
                  const authorSlug =
                    matchedMember?.slug ||
                    (author.toLowerCase().includes('akshat')
                      ? 'akshat-gupta'
                      : author.toLowerCase().includes('vasu')
                      ? 'vasu-singhal'
                      : autoGenerateProjectSlug(author));
                  setCurrentProject({ ...currentProject, author, authorSlug });
                }}
              >
                {(team.length > 0
                  ? team.map((m) => ({ name: m.name, slug: m.slug }))
                  : [
                      { name: 'Akshat Gupta', slug: 'akshat-gupta' },
                      { name: 'Vasu Singhal', slug: 'vasu-singhal' },
                    ]
                ).map((m) => (
                  <option key={m.slug || m.name} value={m.name}>
                    {m.name}
                  </option>
                ))}
                {currentProject.author &&
                  !(team.length > 0
                    ? team.some((m) => m.name === currentProject.author)
                    : ['Akshat Gupta', 'Vasu Singhal'].includes(currentProject.author)) && (
                    <option value={currentProject.author}>{currentProject.author}</option>
                  )}
              </Select>
              <Input
                label="Year"
                value={currentProject.year || ''}
                onChange={(e) => setCurrentProject({ ...currentProject, year: e.target.value })}
                placeholder="2026"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center p-4 rounded-xl border border-border bg-canvas-subtle">
              <Switch
                checked={currentProject.featured !== false}
                onCheckedChange={(checked) =>
                  setCurrentProject({ ...currentProject, featured: checked })
                }
                label="Featured on Homepage"
                description="Include in top-4 priority homepage showcase"
              />

              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="block text-xs font-semibold text-ink">Accent Color</span>
                  <span className="text-xs text-ink-muted">Project card badge indicator</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    aria-label="Accent color picker"
                    type="color"
                    value={
                      /^#[0-9a-fA-F]{6}$/.test(currentProject.accentColor || '')
                        ? currentProject.accentColor
                        : '#059669'
                    }
                    onChange={(e) =>
                      setCurrentProject({ ...currentProject, accentColor: e.target.value })
                    }
                    className="w-9 h-9 rounded-lg border border-border bg-surface cursor-pointer"
                  />
                  <Input
                    aria-label="Accent hex color"
                    value={currentProject.accentColor || '#059669'}
                    onChange={(e) =>
                      setCurrentProject({ ...currentProject, accentColor: e.target.value })
                    }
                    containerClassName="w-28"
                  />
                </div>
              </div>
            </div>

            <Textarea
              label="Short Description"
              required
              labelRight={`${(currentProject.shortDescription || '').length}/1000`}
              rows={2}
              maxLength={1000}
              value={currentProject.shortDescription || ''}
              onChange={(e) =>
                setCurrentProject({ ...currentProject, shortDescription: e.target.value })
              }
            />

            <Textarea
              label="Overview"
              rows={3}
              value={currentProject.overview || ''}
              onChange={(e) => setCurrentProject({ ...currentProject, overview: e.target.value })}
            />

            {/* Key Technical Features */}
            <div className="space-y-2">
              <div className="flex items-end gap-2">
                <Input
                  label="Key Technical Features"
                  value={featureInput}
                  onChange={(e) => setFeatureInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (!featureInput.trim()) return;
                      setCurrentProject({
                        ...currentProject,
                        keyFeatures: [...(currentProject.keyFeatures || []), featureInput.trim()],
                      });
                      setFeatureInput('');
                    }
                  }}
                  placeholder="e.g. Sub-50ms edge caching & WebSocket updates"
                  containerClassName="flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    if (!featureInput.trim()) return;
                    setCurrentProject({
                      ...currentProject,
                      keyFeatures: [...(currentProject.keyFeatures || []), featureInput.trim()],
                    });
                    setFeatureInput('');
                  }}
                >
                  + Add
                </Button>
              </div>
              <div className="flex flex-wrap gap-1.5 p-2.5 rounded-xl border border-border bg-canvas-subtle min-h-[42px]">
                {(currentProject.keyFeatures || []).length === 0 ? (
                  <span className="text-xs text-ink-muted px-1">No key features added yet.</span>
                ) : (
                  (currentProject.keyFeatures || []).map((feat, i) => (
                    <Badge key={i} variant="neutral" size="md">
                      {feat}
                      <button
                        type="button"
                        aria-label={`Remove feature ${feat}`}
                        onClick={() =>
                          setCurrentProject({
                            ...currentProject,
                            keyFeatures: currentProject.keyFeatures.filter((_, idx) => idx !== i),
                          })
                        }
                        className="ml-1 text-red-700 font-bold"
                      >
                        ×
                      </button>
                    </Badge>
                  ))
                )}
              </div>
            </div>

            {/* Customer Details */}
            <div className="p-4 rounded-xl border border-border bg-canvas-subtle space-y-4">
              <h4 className="font-display font-semibold text-ink text-sm flex items-center gap-2">
                <Star className="w-4 h-4 text-amber-500" aria-hidden="true" />
                Customer Feedback &amp; Details
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Input
                  label="Customer Name"
                  value={currentProject.customerName || ''}
                  onChange={(e) =>
                    setCurrentProject({ ...currentProject, customerName: e.target.value })
                  }
                  placeholder="e.g. Jane Doe"
                />
                <Input
                  label="Designation"
                  value={currentProject.customerDesignation || ''}
                  onChange={(e) =>
                    setCurrentProject({ ...currentProject, customerDesignation: e.target.value })
                  }
                  placeholder="e.g. CEO"
                />
                <Input
                  label="Rating (1-5)"
                  type="number"
                  min="1"
                  max="5"
                  step="0.1"
                  placeholder="5"
                  value={currentProject.customerRating ?? ''}
                  onChange={(e) =>
                    setCurrentProject({ ...currentProject, customerRating: e.target.value })
                  }
                />
              </div>
              <Input
                label="Company"
                value={currentProject.customerCompany || ''}
                onChange={(e) =>
                  setCurrentProject({ ...currentProject, customerCompany: e.target.value })
                }
                placeholder="e.g. Acme Corp"
              />
              <Textarea
                label="Customer Feedback / Testimonial"
                rows={2}
                value={currentProject.customerFeedback || ''}
                onChange={(e) =>
                  setCurrentProject({ ...currentProject, customerFeedback: e.target.value })
                }
                placeholder="What did the customer say about this project?"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Live Demo URL"
                value={currentProject.liveUrl || ''}
                onChange={(e) => setCurrentProject({ ...currentProject, liveUrl: e.target.value })}
                placeholder="https://..."
              />
              <Input
                label="GitHub Repo URL"
                value={currentProject.githubUrl || ''}
                onChange={(e) => setCurrentProject({ ...currentProject, githubUrl: e.target.value })}
                placeholder="https://github.com/..."
              />
            </div>

            {/* Technologies */}
            <div className="space-y-2">
              <div className="flex items-end gap-2">
                <Input
                  label="Technologies"
                  value={techInput}
                  onChange={(e) => setTechInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (!techInput.trim()) return;
                      setCurrentProject({
                        ...currentProject,
                        technologies: [...(currentProject.technologies || []), techInput.trim()],
                      });
                      setTechInput('');
                    }
                  }}
                  placeholder="e.g. Next.js"
                  containerClassName="flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    if (!techInput.trim()) return;
                    setCurrentProject({
                      ...currentProject,
                      technologies: [...(currentProject.technologies || []), techInput.trim()],
                    });
                    setTechInput('');
                  }}
                >
                  + Add
                </Button>
              </div>
              <div className="flex flex-wrap gap-1.5 p-2.5 rounded-xl border border-border bg-canvas-subtle min-h-[42px]">
                {(currentProject.technologies || []).map((t, i) => (
                  <Badge key={i} variant="emerald" size="md" mono>
                    {t}
                    <button
                      type="button"
                      aria-label={`Remove technology ${t}`}
                      onClick={() =>
                        setCurrentProject({
                          ...currentProject,
                          technologies: currentProject.technologies.filter((_, idx) => idx !== i),
                        })
                      }
                      className="ml-1 text-red-700 font-bold"
                    >
                      ×
                    </button>
                  </Badge>
                ))}
              </div>
            </div>

            {/* Gallery */}
            <div className="p-4 rounded-xl border border-border bg-canvas-subtle space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink">
                  Project Gallery Screenshots (Optional)
                </span>
                <Badge variant="neutral" mono>
                  {(currentProject.images || []).length} images
                </Badge>
              </div>
              <ImageUploader
                label="Upload Gallery Screenshot to ImageKit"
                currentImageUrl=""
                folder="/syntax-studio/projects/gallery"
                token={token}
                onUploadComplete={(url) => {
                  if (!url) return;
                  setCurrentProject((prev) => {
                    if (!prev) return prev;
                    const existing = Array.isArray(prev.images) ? prev.images : [];
                    return { ...prev, images: [...existing, url] };
                  });
                  showToast('Gallery screenshot added!', 'success');
                }}
              />
              <div className="flex items-end gap-2">
                <Input
                  aria-label="Paste gallery screenshot URL"
                  value={galleryUrlInput}
                  onChange={(e) => setGalleryUrlInput(e.target.value)}
                  placeholder="Or paste screenshot URL and click + Add"
                  containerClassName="flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    if (!galleryUrlInput.trim()) return;
                    setCurrentProject({
                      ...currentProject,
                      images: [...(currentProject.images || []), galleryUrlInput.trim()],
                    });
                    setGalleryUrlInput('');
                  }}
                >
                  + Add
                </Button>
              </div>

              {(currentProject.images || []).length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                  {currentProject.images.map((imgUrl, idx) => (
                    <div
                      key={idx}
                      className="relative group rounded-xl border border-border bg-surface overflow-hidden h-20"
                    >
                      <img
                        src={imgUrl}
                        alt={`Gallery ${idx + 1}`}
                        width={160}
                        height={80}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-1 left-1 flex items-center gap-0.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          aria-label={`Move gallery screenshot ${idx + 1} left`}
                          onClick={() =>
                            setCurrentProject((prev) => {
                              if (!prev || !Array.isArray(prev.images) || idx === 0) return prev;
                              const nextImages = [...prev.images];
                              [nextImages[idx - 1], nextImages[idx]] = [nextImages[idx], nextImages[idx - 1]];
                              return { ...prev, images: nextImages };
                            })
                          }
                          className="p-0.5 rounded bg-slate-900/80 text-white hover:bg-emerald-700 disabled:opacity-35 disabled:pointer-events-none"
                        >
                          <ChevronLeft className="w-3 h-3" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === currentProject.images.length - 1}
                          aria-label={`Move gallery screenshot ${idx + 1} right`}
                          onClick={() =>
                            setCurrentProject((prev) => {
                              if (!prev || !Array.isArray(prev.images) || idx >= prev.images.length - 1) return prev;
                              const nextImages = [...prev.images];
                              [nextImages[idx + 1], nextImages[idx]] = [nextImages[idx], nextImages[idx + 1]];
                              return { ...prev, images: nextImages };
                            })
                          }
                          className="p-0.5 rounded bg-slate-900/80 text-white hover:bg-emerald-700 disabled:opacity-35 disabled:pointer-events-none"
                        >
                          <ChevronRight className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove gallery screenshot ${idx + 1}`}
                        onClick={() =>
                          setCurrentProject({
                            ...currentProject,
                            images: currentProject.images.filter((_, i) => i !== idx),
                          })
                        }
                        className="absolute top-1 right-1 px-1.5 py-0.5 rounded-md bg-slate-900/85 text-white text-xs font-bold hover:bg-red-600"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Architecture Details */}
            <div className="p-4 rounded-xl border border-border bg-canvas-subtle space-y-4">
              <h4 className="font-display font-semibold text-ink text-sm flex items-center gap-2">
                <FileCode className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                Architecture &amp; Impact Details (Optional)
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Textarea
                  label="The Problem"
                  rows={2}
                  value={currentProject.problem || ''}
                  onChange={(e) => setCurrentProject({ ...currentProject, problem: e.target.value })}
                />
                <Textarea
                  label="The Solution"
                  rows={2}
                  value={currentProject.solution || ''}
                  onChange={(e) => setCurrentProject({ ...currentProject, solution: e.target.value })}
                />
              </div>
              <Textarea
                label="Technical & Architectural Approach"
                rows={2}
                value={currentProject.approach || ''}
                onChange={(e) => setCurrentProject({ ...currentProject, approach: e.target.value })}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Textarea
                  label="Obstacles Overcome"
                  rows={2}
                  value={currentProject.challenges || ''}
                  onChange={(e) => setCurrentProject({ ...currentProject, challenges: e.target.value })}
                />
                <Textarea
                  label="Measurable Impact & Metrics"
                  rows={2}
                  value={currentProject.results || ''}
                  onChange={(e) => setCurrentProject({ ...currentProject, results: e.target.value })}
                />
              </div>
            </div>
          </form>
        )}
      </Modal>

      {/* Team Member Edit Modal */}
      <Modal
        open={Boolean(isEditingMember && currentMember)}
        onClose={() =>
          requestGuardedModalClose(
            currentMember,
            initialMemberSnapshotRef,
            () => setIsEditingMember(false),
            'team profile'
          )
        }
        title={
          currentMember?.id
            ? `Edit Founder Profile (${currentMember.name || 'Member'})`
            : 'Add Team Member'
        }
        size="xl"
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                requestGuardedModalClose(
                  currentMember,
                  initialMemberSnapshotRef,
                  () => setIsEditingMember(false),
                  'team profile'
                )
              }
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="member-editor-form"
              variant="primary"
              size="sm"
              loading={savingMember}
              leftIcon={<Save className="w-3.5 h-3.5" />}
            >
              Save Profile
            </Button>
          </>
        }
      >
        {currentMember && (
          <form id="member-editor-form" onSubmit={handleSaveMember} className="space-y-4">
            <div className="p-4 rounded-xl border border-border bg-canvas-subtle space-y-3">
              <ImageUploader
                label="Founder Profile Avatar (ImageKit Upload)"
                currentImageUrl={currentMember.profileImage}
                folder="/syntax-studio/team"
                token={token}
                onUploadComplete={(url) => {
                  setCurrentMember((prev) => (prev ? { ...prev, profileImage: url } : prev));
                  if (url) showToast('Profile photo uploaded to ImageKit!', 'success');
                }}
              />
              <Input
                label="Or Paste Direct Avatar URL"
                value={currentMember.profileImage || ''}
                onChange={(e) =>
                  setCurrentMember({ ...currentMember, profileImage: e.target.value })
                }
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Name"
                required
                value={currentMember.name}
                onChange={(e) => setCurrentMember({ ...currentMember, name: e.target.value })}
              />
              <Input
                label="Role"
                required
                value={currentMember.role}
                onChange={(e) => setCurrentMember({ ...currentMember, role: e.target.value })}
              />
              <Input
                label="Slug (URL Key)"
                required
                value={currentMember.slug || ''}
                onChange={(e) =>
                  setCurrentMember({
                    ...currentMember,
                    slug: e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '-'),
                  })
                }
              />
              <Input
                label="Specialty Subtitle"
                value={currentMember.specialty || ''}
                onChange={(e) => setCurrentMember({ ...currentMember, specialty: e.target.value })}
              />
            </div>

            <Textarea
              label="Short Bio (Card Summary)"
              rows={2}
              value={currentMember.shortBio || ''}
              onChange={(e) => setCurrentMember({ ...currentMember, shortBio: e.target.value })}
            />
            <Textarea
              label="Full Biography"
              rows={3}
              value={currentMember.bio || ''}
              onChange={(e) => setCurrentMember({ ...currentMember, bio: e.target.value })}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Engineering Philosophy Quote"
                value={currentMember.quote || ''}
                onChange={(e) => setCurrentMember({ ...currentMember, quote: e.target.value })}
              />
              <Input
                label="Typewriter Roles (comma-separated)"
                value={(currentMember.rolesTypewriter || []).join(', ')}
                onChange={(e) =>
                  setCurrentMember({
                    ...currentMember,
                    rolesTypewriter: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                label="Email"
                type="email"
                value={currentMember.contact?.email || ''}
                onChange={(e) =>
                  setCurrentMember({
                    ...currentMember,
                    contact: { ...currentMember.contact, email: e.target.value },
                  })
                }
              />
              <Input
                label="Phone"
                value={currentMember.contact?.phone || ''}
                onChange={(e) =>
                  setCurrentMember({
                    ...currentMember,
                    contact: { ...currentMember.contact, phone: e.target.value },
                  })
                }
              />
              <Input
                label="Location"
                value={currentMember.contact?.location || ''}
                onChange={(e) =>
                  setCurrentMember({
                    ...currentMember,
                    contact: { ...currentMember.contact, location: e.target.value },
                  })
                }
              />
              <Input
                label="GitHub URL"
                value={currentMember.contact?.github || ''}
                onChange={(e) =>
                  setCurrentMember({
                    ...currentMember,
                    contact: { ...currentMember.contact, github: e.target.value },
                  })
                }
              />
              <Input
                label="LinkedIn URL"
                value={currentMember.contact?.linkedin || ''}
                onChange={(e) =>
                  setCurrentMember({
                    ...currentMember,
                    contact: { ...currentMember.contact, linkedin: e.target.value },
                  })
                }
              />
              <Input
                label="Resume PDF URL"
                value={currentMember.contact?.resumeUrl || ''}
                onChange={(e) =>
                  setCurrentMember({
                    ...currentMember,
                    contact: { ...currentMember.contact, resumeUrl: e.target.value },
                  })
                }
              />
            </div>

            <div className="p-4 rounded-xl border border-border bg-canvas-subtle space-y-3">
              <h4 className="font-display font-semibold text-sm text-ink">
                Education &amp; Credentials
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Degree"
                  placeholder="B.Tech CSE"
                  value={currentMember.education?.degree || ''}
                  onChange={(e) =>
                    setCurrentMember({
                      ...currentMember,
                      education: { ...(currentMember.education || {}), degree: e.target.value },
                    })
                  }
                />
                <Input
                  label="Institution"
                  value={currentMember.education?.institution || ''}
                  onChange={(e) =>
                    setCurrentMember({
                      ...currentMember,
                      education: {
                        ...(currentMember.education || {}),
                        institution: e.target.value,
                      },
                    })
                  }
                />
                <Input
                  label="Duration"
                  placeholder="2023-2027"
                  value={currentMember.education?.duration || ''}
                  onChange={(e) =>
                    setCurrentMember({
                      ...currentMember,
                      education: { ...(currentMember.education || {}), duration: e.target.value },
                    })
                  }
                />
                <Input
                  label="Score"
                  placeholder="8.8 CGPA"
                  value={currentMember.education?.score || ''}
                  onChange={(e) =>
                    setCurrentMember({
                      ...currentMember,
                      education: { ...(currentMember.education || {}), score: e.target.value },
                    })
                  }
                />
              </div>
            </div>

            <div className="p-4 rounded-xl border border-border bg-canvas-subtle space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-display font-semibold text-sm text-ink">Portfolio Stats</h4>
                <Button
                  variant="ghost"
                  size="xs"
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                  onClick={() =>
                    setCurrentMember({
                      ...currentMember,
                      stats: [...(currentMember.stats || []), { label: 'Projects', value: 10, suffix: '+' }],
                    })
                  }
                >
                  Add Stat
                </Button>
              </div>
              {(currentMember.stats || []).map((st, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <div className="col-span-6">
                    <Input
                      aria-label={`Stat ${idx + 1} label`}
                      value={st.label || ''}
                      onChange={(e) => {
                        const next = [...(currentMember.stats || [])];
                        next[idx] = { ...next[idx], label: e.target.value };
                        setCurrentMember({ ...currentMember, stats: next });
                      }}
                    />
                  </div>
                  <div className="col-span-3">
                    <Input
                      aria-label={`Stat ${idx + 1} value`}
                      type="number"
                      value={st.value ?? 0}
                      onChange={(e) => {
                        const next = [...(currentMember.stats || [])];
                        next[idx] = { ...next[idx], value: Number(e.target.value) || 0 };
                        setCurrentMember({ ...currentMember, stats: next });
                      }}
                    />
                  </div>
                  <div className="col-span-2">
                    <Input
                      aria-label={`Stat ${idx + 1} suffix`}
                      value={st.suffix || ''}
                      onChange={(e) => {
                        const next = [...(currentMember.stats || [])];
                        next[idx] = { ...next[idx], suffix: e.target.value };
                        setCurrentMember({ ...currentMember, stats: next });
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove stat ${st.label || idx + 1}`}
                    onClick={() =>
                      setCurrentMember({
                        ...currentMember,
                        stats: (currentMember.stats || []).filter((_, i) => i !== idx),
                      })
                    }
                    className="col-span-1 p-2 text-red-700 hover:bg-red-50 dark:text-[#EF6E6E] dark:hover:bg-[#EF6E6E]/10 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>

            <div className="p-4 rounded-xl border border-border bg-canvas-subtle space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-display font-semibold text-sm text-ink">Skill Categories</h4>
                <Button
                  variant="ghost"
                  size="xs"
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                  onClick={() =>
                    setCurrentMember({
                      ...currentMember,
                      skills: [...(currentMember.skills || []), { category: 'Tools', items: ['Git'] }],
                    })
                  }
                >
                  Add Group
                </Button>
              </div>
              {(currentMember.skills || []).map((grp, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <div className="col-span-4">
                    <Input
                      aria-label={`Skill category ${idx + 1}`}
                      value={grp.category || ''}
                      onChange={(e) => {
                        const next = [...(currentMember.skills || [])];
                        next[idx] = { ...next[idx], category: e.target.value };
                        setCurrentMember({ ...currentMember, skills: next });
                      }}
                    />
                  </div>
                  <div className="col-span-7">
                    <Input
                      aria-label={`Skills in ${grp.category || idx + 1}`}
                      value={(grp.items || []).join(', ')}
                      onChange={(e) => {
                        const next = [...(currentMember.skills || [])];
                        next[idx] = {
                          ...next[idx],
                          items: e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        };
                        setCurrentMember({ ...currentMember, skills: next });
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove skill group ${grp.category || idx + 1}`}
                    onClick={() =>
                      setCurrentMember({
                        ...currentMember,
                        skills: (currentMember.skills || []).filter((_, i) => i !== idx),
                      })
                    }
                    className="col-span-1 p-2 text-red-700 hover:bg-red-50 dark:text-[#EF6E6E] dark:hover:bg-[#EF6E6E]/10 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </form>
        )}
      </Modal>

      {/* Service Edit Modal */}
      <Modal
        open={Boolean(isEditingService && currentService)}
        onClose={() =>
          requestGuardedModalClose(
            currentService,
            initialServiceSnapshotRef,
            () => setIsEditingService(false),
            'service module'
          )
        }
        title={currentService?.id ? 'Edit Service & Pricing' : 'Add New Service'}
        size="xl"
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                requestGuardedModalClose(
                  currentService,
                  initialServiceSnapshotRef,
                  () => setIsEditingService(false),
                  'service module'
                )
              }
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="service-editor-form"
              variant="primary"
              size="sm"
              loading={savingService}
              leftIcon={<Save className="w-3.5 h-3.5" />}
            >
              Save Service
            </Button>
          </>
        }
      >
        {currentService && (
          <form id="service-editor-form" onSubmit={handleSaveService} className="space-y-5">
            <div className="p-4 rounded-xl bg-canvas-subtle border border-border">
              <Switch
                checked={currentService.enabled !== false}
                onCheckedChange={(checked) =>
                  setCurrentService({ ...currentService, enabled: checked })
                }
                label="Service Visibility Status"
                description={
                  currentService.enabled !== false
                    ? 'Active and visible on public /services'
                    : 'Disabled and hidden from visitors'
                }
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Service Title"
                required
                value={currentService.title}
                onChange={(e) => setCurrentService({ ...currentService, title: e.target.value })}
              />
              <Input
                label="Code Number (e.g. 01)"
                value={currentService.code}
                onChange={(e) => setCurrentService({ ...currentService, code: e.target.value })}
              />
              <Input
                label={`Base Price (${settings?.paymentDetails?.currencySymbol || '₹'})`}
                type="number"
                min="0"
                value={currentService.price || 0}
                onChange={(e) =>
                  setCurrentService({ ...currentService, price: Number(e.target.value) })
                }
              />
              <Input
                label="Price Label (Optional)"
                placeholder="e.g. Starting from ₹25,000"
                value={currentService.priceLabel || ''}
                onChange={(e) =>
                  setCurrentService({ ...currentService, priceLabel: e.target.value })
                }
              />
            </div>

            <Textarea
              label="Short Description"
              required
              rows={2}
              value={currentService.shortDescription || ''}
              onChange={(e) =>
                setCurrentService({ ...currentService, shortDescription: e.target.value })
              }
            />

            <Textarea
              label="Detailed Overview (Optional)"
              rows={3}
              value={currentService.overview || ''}
              onChange={(e) => setCurrentService({ ...currentService, overview: e.target.value })}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Typical Timeline"
                value={currentService.typicalTimeline || ''}
                onChange={(e) =>
                  setCurrentService({ ...currentService, typicalTimeline: e.target.value })
                }
              />
              <Input
                label="Display Order"
                type="number"
                min="0"
                value={currentService.order ?? 0}
                onChange={(e) =>
                  setCurrentService({
                    ...currentService,
                    order: parseInt(e.target.value, 10) || 0,
                  })
                }
              />
            </div>

            {/* Core Technologies */}
            <div className="space-y-2">
              <div className="flex items-end gap-2">
                <Input
                  label="Core Technologies"
                  value={serviceTechInput}
                  onChange={(e) => setServiceTechInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (!serviceTechInput.trim()) return;
                      setCurrentService({
                        ...currentService,
                        technologies: [...(currentService.technologies || []), serviceTechInput.trim()],
                      });
                      setServiceTechInput('');
                    }
                  }}
                  placeholder="e.g. React, PostgreSQL"
                  containerClassName="flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    if (!serviceTechInput.trim()) return;
                    setCurrentService({
                      ...currentService,
                      technologies: [...(currentService.technologies || []), serviceTechInput.trim()],
                    });
                    setServiceTechInput('');
                  }}
                >
                  + Add
                </Button>
              </div>
              <div className="flex flex-wrap gap-1.5 p-2.5 rounded-xl border border-border bg-canvas-subtle min-h-[40px]">
                {(currentService.technologies || []).map((t, i) => (
                  <Badge key={i} variant="emerald" mono>
                    {t}
                    <button
                      type="button"
                      aria-label={`Remove service technology ${t}`}
                      onClick={() =>
                        setCurrentService({
                          ...currentService,
                          technologies: currentService.technologies.filter((_, idx) => idx !== i),
                        })
                      }
                      className="ml-1 text-red-700 font-bold"
                    >
                      ×
                    </button>
                  </Badge>
                ))}
              </div>
            </div>

            {/* Problems Solved */}
            <div className="space-y-2">
              <div className="flex items-end gap-2">
                <Input
                  label="Problems Solved"
                  value={serviceProblemInput}
                  onChange={(e) => setServiceProblemInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (!serviceProblemInput.trim()) return;
                      setCurrentService({
                        ...currentService,
                        problemsSolved: [
                          ...(currentService.problemsSolved || []),
                          serviceProblemInput.trim(),
                        ],
                      });
                      setServiceProblemInput('');
                    }
                  }}
                  placeholder="e.g. Slow legacy checkout conversion"
                  containerClassName="flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    if (!serviceProblemInput.trim()) return;
                    setCurrentService({
                      ...currentService,
                      problemsSolved: [
                        ...(currentService.problemsSolved || []),
                        serviceProblemInput.trim(),
                      ],
                    });
                    setServiceProblemInput('');
                  }}
                >
                  + Add
                </Button>
              </div>
              <div className="flex flex-wrap gap-1.5 p-2.5 rounded-xl border border-border bg-canvas-subtle min-h-[40px]">
                {(currentService.problemsSolved || []).map((prob, i) => (
                  <Badge key={i} variant="neutral">
                    {prob}
                    <button
                      type="button"
                      aria-label={`Remove problem ${prob}`}
                      onClick={() =>
                        setCurrentService({
                          ...currentService,
                          problemsSolved: currentService.problemsSolved.filter((_, idx) => idx !== i),
                        })
                      }
                      className="ml-1 text-red-700 font-bold"
                    >
                      ×
                    </button>
                  </Badge>
                ))}
              </div>
            </div>

            {/* Deliverables */}
            <div className="border-t border-border pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink">Deliverables Included</span>
                <Button
                  variant="soft"
                  size="xs"
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                  onClick={() => {
                    const newId = Date.now();
                    const currentDels = currentService.deliverables || [];
                    setCurrentService({
                      ...currentService,
                      deliverables: [
                        ...currentDels,
                        { id: newId, text: '', order: currentDels.length + 1 },
                      ],
                    });
                  }}
                >
                  Add Item
                </Button>
              </div>

              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {!currentService.deliverables || currentService.deliverables.length === 0 ? (
                  <div className="p-4 text-center text-xs text-ink-muted bg-canvas-subtle rounded-xl border border-dashed border-border">
                    No deliverables added yet.
                  </div>
                ) : (
                  [...currentService.deliverables]
                    .sort((a, b) => (a.order || 0) - (b.order || 0))
                    .map((del, index) => (
                      <div
                        key={del.id || index}
                        className="flex items-center gap-2 bg-canvas-subtle p-2.5 rounded-xl border border-border"
                      >
                        <div className="flex flex-col gap-0.5 text-ink-muted shrink-0">
                          <button
                            type="button"
                            aria-label={`Move deliverable ${index + 1} up`}
                            onClick={() => {
                              if (index > 0) {
                                const newDels = [...currentService.deliverables];
                                [newDels[index - 1], newDels[index]] = [
                                  newDels[index],
                                  newDels[index - 1],
                                ];
                                newDels.forEach((d, i) => {
                                  d.order = i + 1;
                                });
                                setCurrentService({ ...currentService, deliverables: newDels });
                              }
                            }}
                            className="hover:text-emerald-700 disabled:opacity-30"
                            disabled={index === 0}
                          >
                            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Move deliverable ${index + 1} down`}
                            onClick={() => {
                              if (index < currentService.deliverables.length - 1) {
                                const newDels = [...currentService.deliverables];
                                [newDels[index + 1], newDels[index]] = [
                                  newDels[index],
                                  newDels[index + 1],
                                ];
                                newDels.forEach((d, i) => {
                                  d.order = i + 1;
                                });
                                setCurrentService({ ...currentService, deliverables: newDels });
                              }
                            }}
                            className="hover:text-emerald-700 disabled:opacity-30"
                            disabled={index === currentService.deliverables.length - 1}
                          >
                            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>

                        <Input
                          aria-label={`Deliverable ${index + 1}`}
                          value={del.text || ''}
                          placeholder="e.g. Custom UI Design"
                          onChange={(e) => {
                            const newDels = [...currentService.deliverables];
                            newDels[index] = { ...newDels[index], text: e.target.value };
                            setCurrentService({ ...currentService, deliverables: newDels });
                          }}
                          containerClassName="flex-1"
                        />

                        <button
                          type="button"
                          aria-label={`Delete deliverable ${index + 1}`}
                          onClick={() => {
                            const newDels = currentService.deliverables.filter((_, i) => i !== index);
                            newDels.forEach((d, i) => {
                              d.order = i + 1;
                            });
                            setCurrentService({ ...currentService, deliverables: newDels });
                          }}
                          className="p-2 rounded-lg text-red-700 hover:bg-red-50 dark:text-[#EF6E6E] dark:hover:bg-[#EF6E6E]/10 shrink-0"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    ))
                )}
              </div>
            </div>
          </form>
        )}
      </Modal>

      {/* Testimonial Edit Modal */}
      <Modal
        open={Boolean(isEditingTestimonial && currentTestimonial)}
        onClose={() =>
          requestGuardedModalClose(
            currentTestimonial,
            initialTestimonialSnapshotRef,
            () => setIsEditingTestimonial(false),
            'testimonial'
          )
        }
        title={currentTestimonial?.id ? 'Edit Testimonial' : 'Add Testimonial'}
        size="lg"
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                requestGuardedModalClose(
                  currentTestimonial,
                  initialTestimonialSnapshotRef,
                  () => setIsEditingTestimonial(false),
                  'testimonial'
                )
              }
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="testimonial-editor-form"
              variant="primary"
              size="sm"
              loading={savingTestimonial}
              leftIcon={<Save className="w-3.5 h-3.5" />}
            >
              Save Testimonial
            </Button>
          </>
        }
      >
        {currentTestimonial && (
          <form id="testimonial-editor-form" onSubmit={handleSaveTestimonial} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Client Name"
                required
                value={currentTestimonial.clientName}
                onChange={(e) =>
                  setCurrentTestimonial({ ...currentTestimonial, clientName: e.target.value })
                }
              />
              <Input
                label="Role / Title"
                value={currentTestimonial.role}
                onChange={(e) =>
                  setCurrentTestimonial({ ...currentTestimonial, role: e.target.value })
                }
              />
              <Input
                label="Company"
                value={currentTestimonial.company}
                onChange={(e) =>
                  setCurrentTestimonial({ ...currentTestimonial, company: e.target.value })
                }
              />
              <Input
                label="Project Reference"
                value={currentTestimonial.projectRef}
                onChange={(e) =>
                  setCurrentTestimonial({ ...currentTestimonial, projectRef: e.target.value })
                }
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <Select
                label="Star Rating (1-5)"
                value={currentTestimonial.rating ?? 5}
                onChange={(e) =>
                  setCurrentTestimonial({
                    ...currentTestimonial,
                    rating: parseInt(e.target.value, 10) || 5,
                  })
                }
                options={[
                  { label: '5 Stars (★★★★★)', value: 5 },
                  { label: '4 Stars (★★★★)', value: 4 },
                  { label: '3 Stars (★★★)', value: 3 },
                  { label: '2 Stars (★★)', value: 2 },
                  { label: '1 Star (★)', value: 1 },
                ]}
              />

              <div className="p-3.5 rounded-xl bg-canvas-subtle border border-border mt-2 sm:mt-5">
                <Switch
                  checked={currentTestimonial.verified !== false}
                  onCheckedChange={(checked) =>
                    setCurrentTestimonial({ ...currentTestimonial, verified: checked })
                  }
                  label="Verified Client Badge"
                />
              </div>
            </div>

            <Textarea
              label="Feedback / Review Content"
              required
              rows={4}
              value={currentTestimonial.content || ''}
              onChange={(e) =>
                setCurrentTestimonial({ ...currentTestimonial, content: e.target.value })
              }
            />
          </form>
        )}
      </Modal>
    </div>
  );
}
