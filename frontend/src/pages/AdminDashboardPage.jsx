import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  SNAPPY_SPRING,
  modalBackdropVariants,
  modalPanelVariants,
  toastVariants,
  tabPanelVariants,
} from '../motion/variants';
import {
  ShieldCheck,
  Lock,
  LogOut,
  Plus,
  Trash2,
  Edit,
  Mail,
  CheckCircle,
  Clock,
  Layers,
  Users,
  FileCode,
  ExternalLink,
  Save,
  X,
  Settings,
  Star,
  Globe,
  Upload,
  RefreshCw,
  Phone,
  AlertCircle,
  Tag,
  Menu,
  LayoutDashboard,
  DollarSign,
  Check,
  XCircle,
  ChevronUp,
  ChevronDown,
  GripVertical,
  BookOpen,
  Activity,
  Calculator,
  CreditCard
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
  getSettings,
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
  resetAdminMfaApi
} from '../api/client';
import ImageUploader from '../components/ImageUploader';
import StudioSettingsManager from '../components/StudioSettingsManager';
import AdminOverview from '../components/admin/AdminOverview';
import AdminInquiriesManager from '../components/admin/AdminInquiriesManager';
import AdminBlogManager from '../components/admin/AdminBlogManager';
import AdminAuditLogs from '../components/admin/AdminAuditLogs';
import { sanitizeUrl, SafeExternalLink, sanitizeInput } from '../utils/security';

export default function AdminDashboardPage() {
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
    } catch (e) {}
    return 0;
  });

  // Layout states
  const [activeTab, setActiveTab] = useState('overview');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  
  // Custom Confirmation Dialog
  const [confirmDialog, setConfirmDialog] = useState({ isOpen: false, title: '', message: '', onConfirm: null });

  // Data states
  const [inquiries, setInquiries] = useState([]);
  const [refreshingInquiries, setRefreshingInquiries] = useState(false);
  const [projects, setProjects] = useState([]);
  const [services, setServices] = useState([]);
  const [team, setTeam] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [blogPosts, setBlogPosts] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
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

  const [isEditingMember, setIsEditingMember] = useState(false);
  const [currentMember, setCurrentMember] = useState(null);

  const [isEditingService, setIsEditingService] = useState(false);
  const [currentService, setCurrentService] = useState(null);
  const [serviceTechInput, setServiceTechInput] = useState('');
  const [serviceProblemInput, setServiceProblemInput] = useState('');
  const [settingsSubTab, setSettingsSubTab] = useState('identity');

  const [isEditingTestimonial, setIsEditingTestimonial] = useState(false);
  const [currentTestimonial, setCurrentTestimonial] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const confirmAction = (title, message, onConfirm) => {
    setConfirmDialog({ isOpen: true, title, message, onConfirm });
  };

  // Lockout countdown timer
  useEffect(() => {
    if (lockoutTimer <= 0) return;
    const interval = setInterval(() => {
      setLockoutTimer((prev) => {
        if (prev <= 1) {
          try {
            sessionStorage.removeItem('syntax_admin_lockout_until');
          } catch (e) {}
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [lockoutTimer]);

  // Handle global 401 / 403 auth expiration dispatched by api client (guarded against pre-login/duplicate triggers)
  useEffect(() => {
    const handleAuthExpired = () => {
      if (!isAuthenticatedRef.current || isLoggingOutRef.current) return;
      handleLogout('Session expired or unauthorized access detected. Please log in again.');
    };
    window.addEventListener('syntax-auth-expired', handleAuthExpired);
    return () => window.removeEventListener('syntax-auth-expired', handleAuthExpired);
  }, []);

  // 30-minute inactivity auto-logout for admin session security
  useEffect(() => {
    if (!isAuthenticated) return;
    const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes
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
  }, [isAuthenticated]);

  // Escape key closes active CRUD or confirmation modals
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (stepUpModal.isOpen) {
        setStepUpModal((prev) => ({ ...prev, isOpen: false, onSubmitCode: null }));
      } else if (confirmDialog.isOpen) {
        setConfirmDialog({ isOpen: false, title: '', message: '', onConfirm: null });
      } else if (isEditingProject) {
        setIsEditingProject(false);
      } else if (isEditingMember) {
        setIsEditingMember(false);
      } else if (isEditingService) {
        setIsEditingService(false);
      } else if (isEditingTestimonial) {
        setIsEditingTestimonial(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stepUpModal.isOpen, confirmDialog.isOpen, isEditingProject, isEditingMember, isEditingService, isEditingTestimonial]);

  // Verify HttpOnly cookie session on mount & clean up any legacy web storage tokens
  useEffect(() => {
    try {
      sessionStorage.removeItem('syntax_admin_session_token');
      localStorage.removeItem('syntax_admin_token');
    } catch (e) {}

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
    return () => { cancelled = true; };
  }, []);

  // Load dashboard data when authenticated
  useEffect(() => {
    if (!isAuthenticated) return;
    loadAllData();
  }, [isAuthenticated]);

  async function loadAllData() {
    setLoadingData(true);
    try {
      const [inqData, projData, servData, teamData, testData, settData, blogData, auditData, healthRes, mfaRes] = await Promise.allSettled([
        getInquiries(token),
        getProjects({}, { forceRefresh: true }),
        getServices(),
        getTeam(),
        getTestimonials(),
        getSettings(),
        getBlogPosts({ includeDrafts: true }),
        getAuditLogsApi(token, 100),
        getSystemHealthApi(),
        getMfaStatusApi(token)
      ]);

      setInquiries(inqData.status === 'fulfilled' ? inqData.value || [] : []);
      setProjects(projData.status === 'fulfilled' ? projData.value || [] : []);
      setServices(servData.status === 'fulfilled' ? servData.value || [] : []);
      setTeam(teamData.status === 'fulfilled' ? teamData.value || [] : []);
      setTestimonials(testData.status === 'fulfilled' ? testData.value || [] : []);
      setSettings(settData.status === 'fulfilled' ? settData.value || null : null);
      setBlogPosts(blogData.status === 'fulfilled' ? blogData.value || [] : []);
      setAuditLogs(auditData.status === 'fulfilled' ? auditData.value || [] : []);
      setHealthData(healthRes.status === 'fulfilled' ? healthRes.value || null : null);
      setMfaStatus(mfaRes.status === 'fulfilled' ? mfaRes.value || null : null);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
      showToast('Error refreshing data');
    } finally {
      setLoadingData(false);
    }
  }

  const clearLoginFailureCounters = () => {
    try {
      sessionStorage.removeItem('syntax_admin_session_token');
      localStorage.removeItem('syntax_admin_token');
      sessionStorage.removeItem('syntax_admin_failures');
      sessionStorage.removeItem('syntax_admin_lockout_until');
    } catch (e) {}
  };

  const resetMfaAuthFlow = () => {
    setAuthStep('password');
    setMfaChallengeToken('');
    setMfaSetupToken('');
    setMfaCode('');
    setRecoveryCodeInput('');
    setUseRecoveryMode(false);
    setMfaEnrollPayload(null);
    setAuthError('');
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
        showToast('Welcome back, Admin!');
      } else {
        setAuthError('MFA verification is required to sign in.');
      }
    } catch (err) {
      let failures = 1;
      try {
        failures = (parseInt(sessionStorage.getItem('syntax_admin_failures') || '0', 10)) + 1;
        sessionStorage.setItem('syntax_admin_failures', failures.toString());
      } catch (e) {}

      if (failures >= 5) {
        const lockoutPeriod = 30;
        const until = Date.now() + lockoutPeriod * 1000;
        try {
          sessionStorage.setItem('syntax_admin_lockout_until', until.toString());
        } catch (e) {}
        setLockoutTimer(lockoutPeriod);
        setAuthError(`Too many failed login attempts. Locked out for ${lockoutPeriod} seconds.`);
      } else {
        setAuthError(`${err.message || 'Incorrect admin password. Access denied.'} (${5 - failures} attempts remaining)`);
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
        showToast(`Signed in with recovery code (${res.remainingRecoveryCodes} remaining)`);
      } else {
        showToast('MFA verified. Welcome back, Admin!');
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
        setMfaStatus((prev) => (prev ? { ...prev, remainingRecoveryCodes: res?.remainingRecoveryCodes ?? 8 } : prev));
        showToast('Fresh recovery codes generated — store them securely!');
      }
    );
  };

  const handleResetMfa = () => {
    promptStepUpVerification(
      'Reset Admin MFA Device',
      'Enter a fresh 6-digit authenticator code. This clears your current authenticator and logs you out so a new device can be enrolled.',
      async (stepUpCode) => {
        await resetAdminMfaApi(stepUpCode, token);
        resetMfaAuthFlow();
        setIsAuthenticated(false);
        setInquiries([]);
        showToast('MFA reset complete. Sign in to enroll a new authenticator.');
      }
    );
  };

  const handleLogout = async (reason = 'Logged out successfully') => {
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
    } catch (e) {}
    setIsAuthenticated(false);
    resetMfaAuthFlow();
    setGeneratedRecoveryCodes([]);
    setMfaStatus(null);
    setInquiries([]);
    showToast(reason);
  };

  // Inquiry actions
  const handleRefreshInquiries = async () => {
    setRefreshingInquiries(true);
    try {
      const inqData = await getInquiries(token);
      setInquiries(inqData || []);
      showToast('Client inquiries refreshed from database');
    } catch (err) {
      showToast(err.message || 'Failed to refresh inquiries');
    } finally {
      setRefreshingInquiries(false);
    }
  };

  const handleInquiryStatus = async (id, status) => {
    try {
      await updateInquiry(id, { status }, token);
      setInquiries((prev) =>
        prev.map((inq) => (inq.id === id ? { ...inq, status } : inq))
      );
      showToast(`Inquiry marked as ${status}`);
    } catch (err) {
      showToast(err.message || 'Failed to update status');
    }
  };

  const handleDeleteInquiry = (id) => {
    confirmAction('Delete Inquiry', 'Are you sure you want to delete this inquiry?', async () => {
      try {
        await deleteInquiry(id, token);
        setInquiries((prev) => prev.filter((inq) => inq.id !== id));
        showToast('Inquiry removed');
      } catch (err) {
        if (err?.status === 428 || err?.data?.code === 'STEP_UP_REQUIRED') {
          setConfirmDialog({ isOpen: false, title: '', message: '', onConfirm: null });
          promptStepUpVerification(
            'Verify MFA to Delete Inquiry',
            'Deleting an inquiry requires fresh 6-digit MFA step-up verification.',
            async (stepUpCode) => {
              await deleteInquiry(id, token, stepUpCode);
              setInquiries((prev) => prev.filter((inq) => inq.id !== id));
              showToast('Inquiry removed with step-up verification');
            }
          );
          return;
        }
        showToast(err.message || 'Failed to delete inquiry');
      }
      setConfirmDialog({ isOpen: false, title: '', message: '', onConfirm: null });
    });
  };

  const handleUpdateInquiryData = async (id, data) => {
    try {
      await updateInquiry(id, data, token);
      setInquiries((prev) =>
        prev.map((inq) => (inq.id === id ? { ...inq, ...data } : inq))
      );
      showToast('Inquiry record updated');
    } catch (err) {
      showToast(err.message || 'Failed to update inquiry');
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
      showToast(res?.message || 'Milestone invoice email sent');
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
            showToast(retried?.message || 'Milestone invoice email sent');
          }
        );
        return;
      }
      showToast(err.message || 'Failed to send invoice email');
      throw err;
    }
  };

  // Blog post save & delete
  const handleSaveBlogPost = async (postData) => {
    try {
      if (postData.id) {
        await updateBlogPostApi(postData.id, postData, token);
        showToast('Blog dispatch updated successfully');
      } else {
        await createBlogPostApi(postData, token);
        showToast('New blog dispatch published');
      }
      const updated = await getBlogPosts({ includeDrafts: true });
      setBlogPosts(updated || []);
    } catch (err) {
      showToast(err.message || 'Failed to save blog post');
      throw err;
    }
  };

  const handleDeleteBlogPost = (id) => {
    confirmAction('Delete Article', 'Are you sure you want to delete this technical dispatch?', async () => {
      try {
        await deleteBlogPostApi(id, token);
        setBlogPosts((prev) => prev.filter((p) => p.id !== id));
        showToast('Article deleted');
      } catch (err) {
        if (err?.status === 428 || err?.data?.code === 'STEP_UP_REQUIRED') {
          setConfirmDialog({ isOpen: false, title: '', message: '', onConfirm: null });
          promptStepUpVerification('Verify MFA to Delete Article', 'Deleting a blog article requires fresh 6-digit MFA step-up verification.', async (stepUpCode) => {
            await deleteBlogPostApi(id, token, stepUpCode);
            setBlogPosts((prev) => prev.filter((p) => p.id !== id));
            showToast('Article deleted');
          });
          return;
        }
        showToast(err.message || 'Failed to delete article');
      }
      setConfirmDialog({ isOpen: false, title: '', message: '', onConfirm: null });
    });
  };

  // Audit Logs refresh
  const handleRefreshAuditLogs = async () => {
    setLoadingAuditLogs(true);
    try {
      const logs = await getAuditLogsApi(token, 100);
      setAuditLogs(logs || []);
      const health = await getSystemHealthApi();
      setHealthData(health || null);
      showToast('Security audit trail synced');
    } catch (err) {
      showToast(err.message || 'Failed to sync audit logs');
    } finally {
      setLoadingAuditLogs(false);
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
      accentColor: '#5FC8C8',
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
      results: ''
    };
  };

  const openCreateProjectModal = () => {
    setCurrentProject(createEmptyProject());
    setTechInput('');
    setFeatureInput('');
    setGalleryUrlInput('');
    setIsSlugManuallyEdited(false);
    setIsEditingProject(true);
  };

  const openEditProjectModal = (proj) => {
    setCurrentProject({
      ...createEmptyProject(),
      ...proj,
      technologies: Array.isArray(proj.technologies) ? [...proj.technologies] : [],
      keyFeatures: Array.isArray(proj.keyFeatures) ? [...proj.keyFeatures] : [],
      images: Array.isArray(proj.images) ? [...proj.images] : [],
      featured: proj.featured !== false,
      accentColor: proj.accentColor || '#5FC8C8',
      priority: proj.priority ?? 99,
      customerRating: proj.customerRating ?? ''
    });
    setTechInput('');
    setFeatureInput('');
    setGalleryUrlInput('');
    setIsSlugManuallyEdited(true);
    setIsEditingProject(true);
  };

  // Project save & delete
  const handleSaveProject = async (e) => {
    e.preventDefault();
    if (!currentProject || savingProject) return;

    const normalizedSlug = (currentProject.slug || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9_-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-+|-+$/g, '');

    if ((currentProject.title || '').trim().length < 2) {
      showToast('Project title must be at least 2 characters');
      return;
    }
    if (normalizedSlug.length < 2) {
      showToast('Project slug must be at least 2 valid characters (a-z, 0-9, -, _)');
      return;
    }
    if ((currentProject.shortDescription || '').trim().length < 5) {
      showToast('Short description must be at least 5 characters');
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
        showToast('Project updated successfully');
      } else {
        await createProjectApi(payload, token);
        showToast('New project created successfully');
      }
      setIsEditingProject(false);
      await loadAllData();
    } catch (err) {
      showToast(err.message || 'Failed to save project');
    } finally {
      setSavingProject(false);
    }
  };

  const handleDeleteProject = (id) => {
    confirmAction('Delete Project', 'Are you sure you want to delete this project?', async () => {
      try {
        await deleteProjectApi(id, token);
        setProjects((prev) => prev.filter((p) => p.id !== id));
        showToast('Project deleted');
      } catch (err) {
        if (err?.status === 428 || err?.data?.code === 'STEP_UP_REQUIRED') {
          setConfirmDialog({ isOpen: false, title: '', message: '', onConfirm: null });
          promptStepUpVerification('Verify MFA to Delete Project', 'Deleting a project requires fresh 6-digit MFA step-up verification.', async (stepUpCode) => {
            await deleteProjectApi(id, token, stepUpCode);
            setProjects((prev) => prev.filter((p) => p.id !== id));
            showToast('Project deleted');
          });
          return;
        }
        showToast(err.message || 'Failed to delete project');
      }
      setConfirmDialog({ isOpen: false, title: '', message: '', onConfirm: null });
    });
  };

  // Team Member save
  const handleSaveMember = async (e) => {
    e.preventDefault();
    try {
      if (currentMember.id) {
        await updateTeamMemberApi(currentMember.id, currentMember, token);
        showToast(`${currentMember.name} updated successfully`);
      } else {
        await createTeamMemberApi(currentMember, token);
        showToast('New team member added');
      }
      setIsEditingMember(false);
      loadAllData();
    } catch (err) {
      showToast(err.message || 'Failed to update team profile');
    }
  };

  const handleDeleteMember = (id, name) => {
    confirmAction('Delete Team Member', `Are you sure you want to remove ${name || 'this member'}?`, async () => {
      try {
        await deleteTeamMemberApi(id, token);
        setTeam((prev) => prev.filter((m) => m.id !== id));
        showToast('Team member removed');
      } catch (err) {
        if (err?.status === 428 || err?.data?.code === 'STEP_UP_REQUIRED') {
          setConfirmDialog({ isOpen: false, title: '', message: '', onConfirm: null });
          promptStepUpVerification('Verify MFA to Remove Team Member', 'Removing a founder or team profile requires fresh 6-digit MFA step-up verification.', async (stepUpCode) => {
            await deleteTeamMemberApi(id, token, stepUpCode);
            setTeam((prev) => prev.filter((m) => m.id !== id));
            showToast('Team member removed');
          });
          return;
        }
        showToast(err.message || 'Failed to delete team member');
      }
      setConfirmDialog({ isOpen: false, title: '', message: '', onConfirm: null });
    });
  };

  // Service save & delete
  const handleSaveService = async (e) => {
    e.preventDefault();
    try {
      if (currentService.id) {
        await updateServiceApi(currentService.id, currentService, token);
        showToast('Service updated successfully');
      } else {
        await createServiceApi(currentService, token);
        showToast('Service created successfully');
      }
      setIsEditingService(false);
      loadAllData();
    } catch (err) {
      showToast(err.message || 'Failed to save service');
    }
  };

  const handleDeleteService = (id) => {
    confirmAction('Delete Service', 'Are you sure you want to delete this service?', async () => {
      try {
        await deleteServiceApi(id, token);
        setServices((prev) => prev.filter((s) => s.id !== id));
        showToast('Service deleted');
      } catch (err) {
        if (err?.status === 428 || err?.data?.code === 'STEP_UP_REQUIRED') {
          setConfirmDialog({ isOpen: false, title: '', message: '', onConfirm: null });
          promptStepUpVerification('Verify MFA to Delete Service', 'Deleting a service module requires fresh 6-digit MFA step-up verification.', async (stepUpCode) => {
            await deleteServiceApi(id, token, stepUpCode);
            setServices((prev) => prev.filter((s) => s.id !== id));
            showToast('Service deleted');
          });
          return;
        }
        showToast(err.message || 'Failed to delete service');
      }
      setConfirmDialog({ isOpen: false, title: '', message: '', onConfirm: null });
    });
  };

  // Testimonial save & delete
  const handleSaveTestimonial = async (e) => {
    e.preventDefault();
    try {
      if (currentTestimonial.id) {
        await updateTestimonialApi(currentTestimonial.id, currentTestimonial, token);
        showToast('Testimonial updated');
      } else {
        await createTestimonialApi(currentTestimonial, token);
        showToast('Testimonial added');
      }
      setIsEditingTestimonial(false);
      loadAllData();
    } catch (err) {
      showToast(err.message || 'Failed to save testimonial');
    }
  };

  const handleDeleteTestimonial = (id) => {
    confirmAction('Delete Testimonial', 'Are you sure you want to delete this testimonial?', async () => {
      try {
        await deleteTestimonialApi(id, token);
        setTestimonials((prev) => prev.filter((t) => t.id !== id));
        showToast('Testimonial deleted');
      } catch (err) {
        if (err?.status === 428 || err?.data?.code === 'STEP_UP_REQUIRED') {
          setConfirmDialog({ isOpen: false, title: '', message: '', onConfirm: null });
          promptStepUpVerification('Verify MFA to Delete Testimonial', 'Deleting a client testimonial requires fresh 6-digit MFA step-up verification.', async (stepUpCode) => {
            await deleteTestimonialApi(id, token, stepUpCode);
            setTestimonials((prev) => prev.filter((t) => t.id !== id));
            showToast('Testimonial deleted');
          });
          return;
        }
        showToast(err.message || 'Failed to delete testimonial');
      }
      setConfirmDialog({ isOpen: false, title: '', message: '', onConfirm: null });
    });
  };

  // Settings save
  const handleSaveSettings = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setSavingSettings(true);
    try {
      const updated = await updateSettingsApi(settings, token);
      if (updated) setSettings(updated);
      showToast('Studio settings saved & published to database');
    } catch (err) {
      if (err?.status === 428 || err?.data?.code === 'STEP_UP_REQUIRED') {
        promptStepUpVerification(
          'Verify MFA to Update Studio Settings',
          'Modifying global studio configuration requires fresh 6-digit MFA verification.',
          async (stepUpCode) => {
            const updated = await updateSettingsApi(settings, token, stepUpCode);
            if (updated) setSettings(updated);
            showToast('Studio settings saved & published to database');
          }
        );
        return;
      }
      showToast(err.message || 'Failed to save studio settings');
    } finally {
      setSavingSettings(false);
    }
  };

  const sidebarNav = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'inquiries', label: 'Inquiries CRM', icon: Mail, count: inquiries.length },
    { id: 'projects', label: 'Case Studies', icon: Layers, count: projects.length },
    { id: 'blog', label: 'Tech Blog', icon: BookOpen, count: blogPosts.length },
    { id: 'audit', label: 'Security Logs', icon: ShieldCheck },
    { id: 'services', label: 'Pricing & Services', icon: DollarSign, count: services.length },
    { id: 'team', label: 'Founders & Team', icon: Users, count: team.length },
    { id: 'testimonials', label: 'Testimonials', icon: Star, count: testimonials.length },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  // Login view if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="relative pt-[116px] sm:pt-32 pb-28 max-w-md mx-auto px-4 sm:px-0 overflow-x-clip min-h-screen">
        <SEO
          title="Admin Portal"
          description="Protected administrative portal for Syntax Studio."
          path="/admin"
          noindex
        />
        <div className="p-6 sm:p-8 rounded-2xl border border-border bg-surface shadow-2xl">
          <div className="flex flex-col items-center text-center mb-6">
            <div className="w-12 h-12 rounded-xl bg-amber/10 border border-amber/30 flex items-center justify-center text-amber mb-3">
              <ShieldCheck size={26} />
            </div>
            <h1 className="font-display text-2xl font-bold text-text">
              {authStep === 'password' && 'Admin Authentication'}
              {authStep === 'mfa_challenge' && 'MFA Verification'}
              {authStep === 'mfa_setup' && 'Enroll Authenticator (MFA)'}
              {authStep === 'mfa_recovery_backup' && 'Save Recovery Codes'}
            </h1>
            <p className="text-xs font-mono text-muted mt-1">
              Protected Studio Console • /admin
            </p>
          </div>

          {authStep === 'password' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-mono text-cyan mb-1.5">
                  ENTER ADMIN PASSWORD
                </label>
                <input
                  type="password"
                  required
                  disabled={lockoutTimer > 0}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={lockoutTimer > 0 ? `Locked out (${lockoutTimer}s)` : '••••••••'}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-surface2 border border-border text-sm text-text focus:border-amber transition-colors font-mono disabled:opacity-50"
                />
              </div>

              {lockoutTimer > 0 && (
                <div className="p-2.5 rounded-lg bg-red/10 border border-red/30 text-red text-xs font-mono flex items-center gap-2">
                  <AlertCircle size={14} />
                  <span>Security lockout active: Retry in {lockoutTimer}s</span>
                </div>
              )}

              {authError && (
                <p className="text-xs font-mono text-red">{authError}</p>
              )}

              <button
                type="submit"
                disabled={authLoading || lockoutTimer > 0}
                className="w-full py-2.5 rounded-lg text-xs font-mono font-semibold bg-amber text-ink hover:bg-amber/90 disabled:opacity-50 active:scale-95 transition-all flex items-center justify-center gap-2"
              >
                <Lock size={14} />
                <span>
                  {authLoading
                    ? 'verifying()...'
                    : lockoutTimer > 0
                    ? `locked_out(${lockoutTimer}s)`
                    : 'continue_to_mfa()'}
                </span>
              </button>
            </form>
          )}

          {authStep === 'mfa_challenge' && (
            <form onSubmit={handleVerifyMfaChallenge} className="space-y-4">
              {!useRecoveryMode ? (
                <div>
                  <label className="block text-xs font-mono text-cyan mb-1.5">
                    6-DIGIT AUTHENTICATOR CODE
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    required
                    value={mfaCode}
                    onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="123456"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-surface2 border border-border text-center tracking-[0.4em] text-base text-text focus:border-amber transition-colors font-mono"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-mono text-cyan mb-1.5">
                    ONE-TIME RECOVERY CODE
                  </label>
                  <input
                    type="text"
                    required
                    value={recoveryCodeInput}
                    onChange={(e) => setRecoveryCodeInput(e.target.value.toUpperCase())}
                    placeholder="XXXXX-XXXXX"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-surface2 border border-border text-center tracking-widest text-sm text-text focus:border-amber transition-colors font-mono"
                  />
                </div>
              )}

              {authError && <p className="text-xs font-mono text-red">{authError}</p>}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-2.5 rounded-lg text-xs font-mono font-semibold bg-amber text-ink hover:bg-amber/90 disabled:opacity-50 active:scale-95 transition-all flex items-center justify-center gap-2"
              >
                <ShieldCheck size={14} />
                <span>{authLoading ? 'verifying_mfa()...' : 'verify_mfa_and_enter()'}</span>
              </button>

              <div className="flex items-center justify-between text-[11px] font-mono">
                <button
                  type="button"
                  onClick={() => {
                    setUseRecoveryMode((v) => !v);
                    setAuthError('');
                  }}
                  className="text-cyan hover:underline"
                >
                  {useRecoveryMode ? 'Use authenticator app instead' : 'Use a recovery code'}
                </button>
                <button
                  type="button"
                  onClick={resetMfaAuthFlow}
                  className="text-muted hover:text-text"
                >
                  back_to_login()
                </button>
              </div>
            </form>
          )}

          {authStep === 'mfa_setup' && mfaEnrollPayload && (
            <form onSubmit={handleConfirmMfaSetup} className="space-y-4">
              <div className="p-3 rounded-xl bg-surface2 border border-border text-center space-y-2.5">
                <p className="text-xs font-mono text-muted">
                  Scan this QR code in Google Authenticator, 1Password, or Bitwarden:
                </p>
                <div className="inline-block p-2 rounded-lg bg-white">
                  <img
                    src={mfaEnrollPayload.qrDataUrl}
                    alt="Syntax Studio TOTP MFA QR Code"
                    width={180}
                    height={180}
                    className="w-[180px] h-[180px]"
                  />
                </div>
                <div className="text-[11px] font-mono text-muted break-all">
                  <span className="text-cyan block">Manual setup key:</span>
                  <code className="select-all text-text">{mfaEnrollPayload.manualEntryKey}</code>
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono text-cyan mb-1.5">
                  CONFIRM WITH FIRST 6-DIGIT CODE
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-surface2 border border-border text-center tracking-[0.4em] text-base text-text focus:border-amber transition-colors font-mono"
                />
              </div>

              {authError && <p className="text-xs font-mono text-red">{authError}</p>}

              <button
                type="submit"
                disabled={authLoading || mfaCode.length !== 6}
                className="w-full py-2.5 rounded-lg text-xs font-mono font-semibold bg-amber text-ink hover:bg-amber/90 disabled:opacity-50 active:scale-95 transition-all"
              >
                {authLoading ? 'activating_mfa()...' : 'activate_mfa()'}
              </button>
            </form>
          )}

          {authStep === 'mfa_recovery_backup' && (
            <div className="space-y-4">
              <div className="p-3 rounded-xl bg-amber/10 border border-amber/30 text-xs font-mono text-amber">
                Save these one-time recovery codes now. They will NOT be shown again.
              </div>
              <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-surface2 border border-border font-mono text-xs text-text">
                {generatedRecoveryCodes.map((rc) => (
                  <code key={rc} className="px-2 py-1 rounded bg-surface border border-border text-center">
                    {rc}
                  </code>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(generatedRecoveryCodes.join('\n'));
                  showToast('Recovery codes copied to clipboard');
                }}
                className="w-full py-2 rounded-lg text-xs font-mono border border-border text-cyan hover:bg-surface2 transition-colors"
              >
                copy_recovery_codes()
              </button>
              <button
                type="button"
                onClick={() => {
                  setGeneratedRecoveryCodes([]);
                  resetMfaAuthFlow();
                  setIsAuthenticated(true);
                  showToast('MFA enrolled! Welcome to Studio Console.');
                }}
                className="w-full py-2.5 rounded-lg text-xs font-mono font-semibold bg-amber text-ink hover:bg-amber/90 transition-all"
              >
                enter_studio_console()
              </button>
            </div>
          )}
          <div className="mt-4 pt-4 border-t border-border/60 text-center">
            <p className="text-[11px] font-mono text-muted flex items-center justify-center gap-1">
              <ShieldCheck size={12} className="text-cyan" /> Secure studio console • End-to-end token authenticated
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative pt-[116px] sm:pt-28 pb-24 max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 overflow-x-clip min-h-screen">
      <SEO
        title="Admin Dashboard"
        description="Protected administrative dashboard for Syntax Studio."
        path="/admin"
        noindex
      />
      {/* Toast Alert */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            key="admin-toast"
            variants={toastVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            role="status"
            aria-live="polite"
            className="fixed bottom-6 right-6 z-[110] px-4 py-2.5 rounded-xl glass-2 border border-amber/60 text-amber text-xs font-mono shadow-2xl"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Confirm Dialog */}
      <AnimatePresence>
        {confirmDialog.isOpen && (
          <motion.div
            key="admin-confirm-backdrop"
            variants={modalBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-ink/80 backdrop-blur-sm"
          >
            <motion.div
              variants={modalPanelVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              role="dialog"
              aria-modal="true"
              aria-labelledby="confirm-dialog-title"
              className="bg-surface border border-border p-6 rounded-2xl max-w-sm w-full shadow-2xl"
            >
              <h3 id="confirm-dialog-title" className="font-display font-bold text-lg text-text mb-2">{confirmDialog.title}</h3>
              <p className="text-sm text-muted mb-6">{confirmDialog.message}</p>
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setConfirmDialog({ isOpen: false, title: '', message: '', onConfirm: null })}
                  className="px-4 py-2 rounded-lg text-xs font-mono bg-surface2 text-muted hover:text-text transition-colors btn-micro"
                >
                  cancel()
                </button>
                <button
                  onClick={confirmDialog.onConfirm}
                  className="px-4 py-2 rounded-lg text-xs font-mono bg-red text-ink font-bold hover:bg-red/90 transition-colors btn-micro"
                >
                  confirm()
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Step-Up MFA Verification Modal */}
      <AnimatePresence>
        {stepUpModal.isOpen && (
          <motion.div
            key="admin-stepup-backdrop"
            variants={modalBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="fixed inset-0 z-[105] flex items-center justify-center p-4 bg-ink/80 backdrop-blur-sm"
          >
            <motion.form
              variants={modalPanelVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              onSubmit={handleStepUpSubmit}
              className="bg-surface border border-amber/40 p-6 rounded-2xl max-w-sm w-full shadow-2xl space-y-4"
            >
              <div className="flex items-center gap-2.5 text-amber">
                <ShieldCheck size={20} />
                <h3 className="font-display font-bold text-base text-text">{stepUpModal.title}</h3>
              </div>
              <p className="text-xs text-muted leading-relaxed">{stepUpModal.description}</p>
              <input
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
                className="w-full px-3.5 py-2.5 rounded-lg bg-surface2 border border-border text-center tracking-[0.4em] text-base text-text font-mono focus:border-amber"
              />
              {stepUpModal.error && <p className="text-xs font-mono text-red">{stepUpModal.error}</p>}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setStepUpModal((prev) => ({ ...prev, isOpen: false, onSubmitCode: null }))}
                  className="px-4 py-2 rounded-lg text-xs font-mono bg-surface2 text-muted hover:text-text btn-micro"
                >
                  cancel()
                </button>
                <button
                  type="submit"
                  disabled={stepUpModal.loading || stepUpModal.code.length !== 6}
                  className="px-4 py-2 rounded-lg text-xs font-mono bg-amber text-ink font-semibold disabled:opacity-50 btn-micro"
                >
                  {stepUpModal.loading ? 'verifying()...' : 'authorize()'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 mb-8 border-b border-border">
        <div className="flex items-start gap-4 w-full sm:w-auto">
          <button 
            className="md:hidden mt-1 p-2 rounded-lg bg-surface border border-border text-text active:scale-95 transition-transform"
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          >
            <Menu size={20} />
          </button>
          <div>
            <h1 className="font-display text-3xl font-bold text-text">
              Studio Management Console
            </h1>
            <p className="text-xs font-mono text-muted mt-1">
              ImageKit CDN Connected • Local & Cloud Firestore Persistent
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-end sm:self-auto">
          <button
            onClick={loadAllData}
            className="px-3.5 py-2 rounded-lg bg-surface border border-border text-xs font-mono text-muted hover:text-text transition-colors active:scale-95"
          >
            refresh_data()
          </button>
          <button
            onClick={() => handleLogout()}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red/10 border border-red/30 text-red text-xs font-mono hover:bg-red/20 transition-colors active:scale-95"
          >
            <LogOut size={13} />
            <span>logout()</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-8 items-start relative">
        {/* Sidebar */}
        <aside className={`${isSidebarOpen ? 'block' : 'hidden'} md:block w-full md:w-64 shrink-0 space-y-1 bg-surface border border-border rounded-xl p-3`}>
          {sidebarNav.map(item => {
            const isTabActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => { setActiveTab(item.id); setIsSidebarOpen(false); }}
                className={`relative w-full flex items-center justify-between px-4 py-3 rounded-lg transition-colors text-sm font-mono active:scale-[0.98] ${
                  isTabActive
                    ? 'text-ink font-bold'
                    : 'text-muted hover:bg-surface2/60 hover:text-text'
                }`}
              >
                {isTabActive && (
                  <motion.span
                    layoutId="admin-sidebar-active"
                    transition={SNAPPY_SPRING}
                    className="absolute inset-0 rounded-lg bg-amber shadow-sm"
                  />
                )}
                <div className="relative z-10 flex items-center gap-3">
                  <item.icon size={18} />
                  <span>{item.label}</span>
                </div>
                {item.count !== undefined && (
                  <span className={`relative z-10 px-2 py-0.5 rounded-full text-[10px] ${
                    isTabActive ? 'bg-ink/20 text-ink' : 'bg-surface2 text-muted border border-border'
                  }`}>
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 w-full min-w-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              variants={tabPanelVariants}
              initial="initial"
              animate="animate"
            >
          
          {/* 0. OVERVIEW TAB (DEFAULT) */}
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
              onNavigateTab={(tab) => setActiveTab(tab)}
              onNewProject={openCreateProjectModal}
              onNewBlogPost={() => {
                setActiveTab('blog');
              }}
              onRefreshData={loadAllData}
            />
          )}

          {/* 1. INQUIRIES CRM TAB */}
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

          {/* 2. TECH BLOG / DISPATCHES TAB */}
          {activeTab === 'blog' && (
            <AdminBlogManager
              blogPosts={blogPosts}
              token={token}
              onSavePost={handleSaveBlogPost}
              onDeletePost={handleDeleteBlogPost}
              showToast={showToast}
              loading={loadingData}
            />
          )}

          {/* 3. SECURITY AUDIT LOGS & MFA CONTROLS TAB */}
          {activeTab === 'audit' && (
            <div className="space-y-6">
              <div className="p-5 rounded-xl bg-surface border border-border space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <ShieldCheck size={18} className="text-emerald" />
                      <h3 className="font-display font-bold text-base text-text">
                        Admin Multi-Factor Authentication (TOTP)
                      </h3>
                    </div>
                    <p className="text-xs font-mono text-muted mt-1">
                      {mfaStatus?.enrolled
                        ? `Status: ACTIVE • Recovery Codes Remaining: ${mfaStatus.remainingRecoveryCodes}`
                        : 'Status: MFA Status Loading or Pending'}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleRegenerateRecoveryCodes}
                      className="px-3 py-1.5 rounded-lg text-xs font-mono bg-surface2 border border-border text-cyan hover:border-cyan/50 transition-colors"
                    >
                      rotate_recovery_codes()
                    </button>
                    <button
                      type="button"
                      onClick={handleResetMfa}
                      className="px-3 py-1.5 rounded-lg text-xs font-mono bg-red/10 border border-red/30 text-red hover:bg-red/20 transition-colors"
                    >
                      reset_mfa_device()
                    </button>
                  </div>
                </div>

                {generatedRecoveryCodes.length > 0 && (
                  <div className="p-4 rounded-xl bg-amber/10 border border-amber/30 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono text-amber font-semibold">
                        New One-Time Recovery Codes (Shown Once)
                      </span>
                      <button
                        type="button"
                        onClick={() => setGeneratedRecoveryCodes([])}
                        className="text-xs font-mono text-muted hover:text-text"
                      >
                        dismiss()
                      </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs text-text">
                      {generatedRecoveryCodes.map((rc) => (
                        <code key={rc} className="px-2 py-1 rounded bg-surface border border-border text-center">
                          {rc}
                        </code>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <AdminAuditLogs
                auditLogs={auditLogs}
                healthData={healthData}
                onRefresh={handleRefreshAuditLogs}
                loading={loadingAuditLogs}
              />
            </div>
          )}

          {/* 2. PROJECTS TAB */}
          {activeTab === 'projects' && (
            <div className="space-y-6 animate-fadeIn">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-text">Project Case Studies</h2>
                  <p className="text-xs font-mono text-muted mt-0.5">Manage portfolio projects</p>
                </div>
                <button
                  onClick={openCreateProjectModal}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-mono font-semibold bg-amber text-ink hover:bg-amber/90 transition-all shadow-sm active:scale-95"
                >
                  <Plus size={15} />
                  <span>add_new_project()</span>
                </button>
              </div>

              {projects.length === 0 ? (
                <div className="p-12 text-center border border-border rounded-xl bg-surface font-mono text-sm text-muted">
                  No projects found. Add one to get started.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {projects.map((proj) => (
                    <div key={proj.id} className="rounded-xl border border-border bg-surface overflow-hidden flex flex-col justify-between">
                      {/* Cover image preview */}
                      <div className="h-32 w-full bg-surface2 relative overflow-hidden border-b border-border">
                        <img
                          src={proj.coverImage && !proj.coverImage.startsWith('/images/') ? proj.coverImage : 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600&auto=format&fit=crop&q=80'}
                          alt={proj.title}
                          className="w-full h-full object-cover"
                        />
                        {proj.liveUrl && (
                          <SafeExternalLink
                            href={proj.liveUrl}
                            className="absolute top-2 right-2 px-2 py-0.5 rounded text-[10px] font-mono bg-ink/90 border border-amber/60 text-amber flex items-center gap-1"
                          >
                            <Globe size={11} /> live ↗
                          </SafeExternalLink>
                        )}
                      </div>

                      <div className="p-5 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex justify-between items-center mb-1 text-xs font-mono text-muted">
                            <span className="text-cyan">{proj.category}</span>
                            <div className="flex items-center gap-1.5">
                              <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                (Number(proj.priority) || 99) <= 4
                                  ? 'bg-amber/20 border border-amber/50 text-amber'
                                  : 'bg-surface2 text-muted border border-border'
                              }`}>
                                <span>P{proj.priority || '—'}</span>
                                {(Number(proj.priority) || 99) <= 4 && (
                                  <>
                                    <Star size={10} strokeWidth={1.75} className="fill-amber text-amber" aria-hidden="true" />
                                    <span>Home</span>
                                  </>
                                )}
                              </span>
                              {proj.featured === false && (
                                <span className="px-1.5 py-0.5 rounded text-[10px] bg-surface2 text-muted border border-border">
                                  Unfeatured
                                </span>
                              )}
                              <span>{proj.year}</span>
                            </div>
                          </div>
                          <h3 className="font-display text-base font-bold text-text mb-1">{proj.title}</h3>
                          <p className="text-xs text-muted line-clamp-2 mb-3">{proj.shortDescription}</p>
                        </div>

                        <div className="pt-3 border-t border-border flex items-center justify-between text-xs font-mono">
                          <span className="text-muted text-[11px] truncate w-3/5">/{proj.slug}</span>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              onClick={() => openEditProjectModal(proj)}
                              className="p-1 rounded text-cyan hover:bg-cyan/10 active:scale-95"
                              title="Edit project"
                            >
                              <Edit size={14} />
                            </button>
                            <button
                              onClick={() => handleDeleteProject(proj.id)}
                              className="p-1 rounded text-red hover:bg-red/10 active:scale-95"
                              title="Delete project"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 3. TEAM TAB */}
          {activeTab === 'team' && (
            <div className="space-y-6 animate-fadeIn">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-text">Team Members & Portfolios</h2>
                  <p className="text-xs font-mono text-muted mt-0.5">Manage founders and team</p>
                </div>
                <button
                  onClick={() => {
                    setCurrentMember({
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
                        { label: 'Projects Built', value: 5, suffix: '+' }
                      ],
                      education: { degree: 'B.Tech', institution: 'University', duration: '2023-2027', score: '8.5 CGPA' },
                      skills: [
                        { category: 'Frontend', items: ['React', 'Tailwind'] },
                        { category: 'Backend', items: ['Node.js', 'Express'] }
                      ],
                      rolesTypewriter: ['Full-Stack Developer', 'Software Engineer'],
                      contact: { email: '', phone: '', location: '', github: '', linkedin: '', resumeUrl: '' }
                    });
                    setIsEditingMember(true);
                  }}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-mono font-semibold bg-amber text-ink hover:bg-amber/90 transition-all shadow-sm active:scale-95"
                >
                  <Plus size={15} />
                  <span>add_team_member()</span>
                </button>
              </div>

              {team.length === 0 ? (
                <div className="p-12 text-center border border-border rounded-xl bg-surface font-mono text-sm text-muted">
                  No team members found.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {team.map((mbr) => (
                    <div key={mbr.id} className="p-6 rounded-xl border border-border bg-surface space-y-4">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-14 h-14 rounded-xl bg-surface2 border border-border overflow-hidden">
                            <img src={mbr.profileImage || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300'} alt={mbr.name} className="w-full h-full object-cover" />
                          </div>
                          <div>
                            <h3 className="font-display text-lg font-bold text-text">{mbr.name}</h3>
                            <p className="text-xs font-mono text-amber">{mbr.role}</p>
                            <p className="text-xs text-muted">{mbr.specialty}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              setCurrentMember({
                                ...mbr,
                                stats: Array.isArray(mbr.stats) ? [...mbr.stats] : [],
                                skills: Array.isArray(mbr.skills) ? [...mbr.skills] : [],
                                journey: Array.isArray(mbr.journey) ? [...mbr.journey] : [],
                                rolesTypewriter: Array.isArray(mbr.rolesTypewriter) ? [...mbr.rolesTypewriter] : [],
                                education: mbr.education || { degree: '', institution: '', duration: '', score: '' },
                                contact: mbr.contact || { email: '', phone: '', location: '', github: '', linkedin: '', resumeUrl: '' }
                              });
                              setIsEditingMember(true);
                            }}
                            className="p-1.5 rounded bg-surface2 border border-border text-cyan hover:border-cyan text-xs font-mono flex items-center gap-1 active:scale-95"
                          >
                            <Edit size={13} /> Edit
                          </button>
                          <button
                            onClick={() => handleDeleteMember(mbr.id, mbr.name)}
                            className="p-1.5 rounded bg-red/10 border border-red/30 text-red hover:bg-red/20 text-xs font-mono flex items-center gap-1 active:scale-95"
                            title="Delete team member"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>

                      <p className="text-xs text-muted leading-relaxed line-clamp-2">
                        {mbr.shortBio || mbr.bio}
                      </p>

                      <div className="pt-2 border-t border-border flex justify-between items-center text-xs font-mono">
                        <span className="text-muted truncate w-3/5">/team/{mbr.slug}</span>
                        <SafeExternalLink
                          href={`/team/${mbr.slug}`}
                          className="text-amber hover:underline flex items-center gap-1 shrink-0"
                        >
                          <span>portfolio()</span>
                          <ExternalLink size={12} />
                        </SafeExternalLink>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 4. SERVICES TAB */}
          {activeTab === 'services' && (
            <div className="space-y-6 animate-fadeIn">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-text">Pricing & Services</h2>
                  <p className="text-xs font-mono text-muted mt-0.5">Manage agency offerings, estimator rates, tiers, and payment details</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => {
                      setSettingsSubTab('estimator');
                      setActiveTab('settings');
                    }}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-mono bg-surface border border-cyan/40 text-cyan hover:bg-cyan/10 transition-all active:scale-95"
                  >
                    <Calculator size={14} />
                    <span>Estimator Pricing</span>
                  </button>
                  <button
                    onClick={() => {
                      setSettingsSubTab('payment');
                      setActiveTab('settings');
                    }}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-mono bg-surface border border-amber/40 text-amber hover:bg-amber/10 transition-all active:scale-95"
                  >
                    <CreditCard size={14} />
                    <span>Payment & Billing</span>
                  </button>
                  <button
                    onClick={() => {
                      setSettingsSubTab('tiers');
                      setActiveTab('settings');
                    }}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-mono bg-surface border border-border text-muted hover:text-text transition-all active:scale-95"
                  >
                    <Layers size={14} />
                    <span>Engagement Tiers</span>
                  </button>
                  <button
                    onClick={() => {
                      setCurrentService({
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
                        deliverables: [
                          { id: Date.now(), text: 'New deliverable', order: 1 }
                        ]
                      });
                      setServiceTechInput('');
                      setServiceProblemInput('');
                      setIsEditingService(true);
                    }}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-mono font-semibold bg-amber text-ink hover:bg-amber/90 transition-all shadow-sm active:scale-95"
                  >
                    <Plus size={15} />
                    <span>add_service()</span>
                  </button>
                </div>
              </div>

              {services.length === 0 ? (
                <div className="p-12 text-center border border-border rounded-xl bg-surface font-mono text-sm text-muted">
                  No services found. Add one to get started.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  {services.map((serv) => (
                    <div key={serv.id} className="p-5 rounded-xl border border-border bg-surface flex flex-col sm:flex-row justify-between gap-4 items-start sm:items-center">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-1">
                          <span className="font-mono text-xs text-amber font-bold">// {serv.code}</span>
                          <h3 className="font-display font-bold text-text text-base">{serv.title}</h3>
                          {serv.enabled === false ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-red/10 border border-red/30 text-red flex items-center gap-1">
                              <XCircle size={10} /> Disabled
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-green/10 border border-green/30 text-green flex items-center gap-1">
                              <CheckCircle size={10} /> Active
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted line-clamp-1 mb-2">{serv.shortDescription}</p>
                        <div className="flex flex-wrap items-center gap-3 font-mono text-[10px] text-muted">
                          <span className="flex items-center gap-1"><Clock size={12} /> {serv.typicalTimeline}</span>
                          {serv.price > 0 && (
                            <span className="text-amber font-bold text-xs bg-amber/10 px-2 py-0.5 rounded border border-amber/20">
                              {settings?.paymentDetails?.currencySymbol || '₹'}{Number(serv.price).toLocaleString('en-IN')}
                            </span>
                          )}
                          {serv.priceLabel && <span className="text-cyan">{serv.priceLabel}</span>}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-3 sm:pt-0 w-full sm:w-auto justify-end border-t border-border sm:border-0 mt-2 sm:mt-0">
                        <button
                          onClick={() => {
                            // Ensure backward compatibility if deliverables were simple strings
                            let mappedDeliverables = serv.deliverables || [];
                            if (mappedDeliverables.length > 0 && typeof mappedDeliverables[0] === 'string') {
                              mappedDeliverables = mappedDeliverables.map((d, i) => ({ id: Date.now() + i, text: d, order: i + 1 }));
                            }
                            setCurrentService({
                              ...serv,
                              problemsSolved: Array.isArray(serv.problemsSolved) ? [...serv.problemsSolved] : [],
                              technologies: Array.isArray(serv.technologies) ? [...serv.technologies] : [],
                              deliverables: mappedDeliverables
                            });
                            setServiceTechInput('');
                            setServiceProblemInput('');
                            setIsEditingService(true);
                          }}
                          className="px-3 py-1.5 rounded bg-surface2 border border-border text-cyan hover:border-cyan text-xs font-mono flex items-center gap-1 active:scale-95"
                        >
                          <Edit size={13} /> Edit
                        </button>
                        <button
                          onClick={() => handleDeleteService(serv.id)}
                          className="px-3 py-1.5 rounded bg-red/10 border border-red/30 text-red hover:bg-red/20 text-xs font-mono flex items-center gap-1 active:scale-95"
                        >
                          <Trash2 size={13} /> Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 5. TESTIMONIALS TAB */}
          {activeTab === 'testimonials' && (
            <div className="space-y-6 animate-fadeIn">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-text">Client Testimonials</h2>
                  <p className="text-xs font-mono text-muted mt-0.5">Manage reviews and ratings</p>
                </div>
                <button
                  onClick={() => {
                    setCurrentTestimonial({
                      clientName: '',
                      role: '',
                      company: '',
                      content: '',
                      rating: 5,
                      projectRef: '',
                      verified: true,
                      isSample: false
                    });
                    setIsEditingTestimonial(true);
                  }}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-mono font-semibold bg-amber text-ink hover:bg-amber/90 transition-all shadow-sm active:scale-95"
                >
                  <Plus size={15} />
                  <span>add_testimonial()</span>
                </button>
              </div>

              {testimonials.length === 0 ? (
                <div className="p-12 text-center border border-border rounded-xl bg-surface font-mono text-sm text-muted">
                  No testimonials found.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {testimonials.map((test) => (
                    <div key={test.id} className="p-6 rounded-xl border border-border bg-surface flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex gap-1 text-amber">
                            {[...Array(test.rating || 5)].map((_, i) => (
                              <Star key={i} size={13} fill="#E8A33D" stroke="#E8A33D" />
                            ))}
                          </div>
                          {test.verified !== false ? (
                            <span className="font-mono text-[9px] uppercase px-1.5 py-0.5 rounded bg-green/10 border border-green/30 text-green">
                              Verified
                            </span>
                          ) : (
                            <span className="font-mono text-[9px] uppercase px-1.5 py-0.5 rounded bg-surface2 border border-border text-muted">
                              Unverified
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-text/90 italic mb-4">"{test.content}"</p>
                      </div>

                      <div className="pt-3 border-t border-border flex items-center justify-between text-xs font-mono">
                        <div>
                          <h4 className="font-bold text-text text-xs">{test.clientName}</h4>
                          <p className="text-[10px] text-muted">{test.role}, {test.company}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              setCurrentTestimonial({
                                ...test,
                                content: test.content || test.quote || '',
                                rating: test.rating ?? 5,
                                verified: test.verified !== false
                              });
                              setIsEditingTestimonial(true);
                            }}
                            className="p-1 rounded text-cyan hover:bg-cyan/10 active:scale-95"
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            onClick={() => handleDeleteTestimonial(test.id)}
                            className="p-1 rounded text-red hover:bg-red/10 active:scale-95"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 6. SETTINGS TAB */}
          {activeTab === 'settings' && settings && (
            <div className="animate-fadeIn">
              <div className="mb-6">
                <h2 className="font-display text-xl font-bold text-text">Studio Settings</h2>
                <p className="text-xs font-mono text-muted mt-0.5">Manage global agency configurations</p>
              </div>
              <StudioSettingsManager
                settings={settings}
                setSettings={setSettings}
                onSave={handleSaveSettings}
                saving={savingSettings}
                showToast={showToast}
                token={token}
                initialSubTab={settingsSubTab}
              />
            </div>
          )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* --- MODALS --- */}

      {/* Project Edit Modal */}
      <AnimatePresence>
      {isEditingProject && currentProject && (
        <motion.div
          key="modal-edit-project"
          variants={modalBackdropVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          style={{ overscrollBehavior: 'contain' }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/80 backdrop-blur-sm"
        >
          <motion.div
            variants={modalPanelVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            role="dialog"
            aria-modal="true"
            className="rounded-2xl border border-border bg-surface p-6 sm:p-8 max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
          >
            <div className="flex justify-between items-center mb-6 pb-3 border-b border-border">
              <h3 className="font-display text-xl font-bold text-text">
                {currentProject.id ? 'Edit Project Case Study' : 'Create New Project'}
              </h3>
              <button onClick={() => setIsEditingProject(false)} className="p-1 rounded text-muted hover:text-text active:scale-95">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveProject} className="space-y-5 text-xs font-mono">
              {/* Cover Upload */}
              <div className="p-4 rounded-xl border border-border bg-surface2">
                <ImageUploader
                  label="PROJECT COVER IMAGE (IMAGEKIT UPLOAD)"
                  currentImageUrl={currentProject.coverImage}
                  folder="/syntax-studio/projects"
                  token={token}
                  onUploadComplete={(url) => {
                    setCurrentProject({ ...currentProject, coverImage: url });
                    showToast('Project image uploaded to ImageKit!');
                  }}
                />
                <input
                  type="text"
                  placeholder="Or paste direct image URL"
                  value={currentProject.coverImage || ''}
                  onChange={(e) => setCurrentProject({ ...currentProject, coverImage: e.target.value })}
                  className="w-full mt-2 px-3 py-1.5 rounded bg-surface border border-border text-text text-[11px]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-cyan mb-1">PROJECT TITLE *</label>
                  <input
                    type="text"
                    required
                    value={currentProject.title || ''}
                    onChange={(e) => {
                      const titleVal = e.target.value;
                      if (!currentProject.id && !isSlugManuallyEdited) {
                        const generated = autoGenerateProjectSlug(titleVal);
                        setCurrentProject({
                          ...currentProject,
                          title: titleVal,
                          slug: generated.length >= 2 ? generated : currentProject.slug
                        });
                      } else {
                        setCurrentProject({ ...currentProject, title: titleVal });
                      }
                    }}
                    className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text"
                  />
                </div>
                <div>
                  <label className="block text-cyan mb-1">SLUG (URL KEY) *</label>
                  <input
                    type="text"
                    required
                    value={currentProject.slug || ''}
                    onChange={(e) => {
                      setIsSlugManuallyEdited(true);
                      setCurrentProject({
                        ...currentProject,
                        slug: e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '-')
                      });
                    }}
                    className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-cyan mb-1">PRIORITY *</label>
                  <input
                    type="number"
                    min="1"
                    max="9999"
                    value={currentProject.priority ?? 99}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setCurrentProject({
                        ...currentProject,
                        priority: raw === '' ? '' : parseInt(raw, 10)
                      });
                    }}
                    className="w-full px-3 py-2 rounded bg-surface2 border border-border text-amber font-bold"
                  />
                </div>
                <div>
                  <label className="block text-cyan mb-1">CATEGORY</label>
                  <select
                    value={currentProject.category || 'Web Application'}
                    onChange={(e) => setCurrentProject({ ...currentProject, category: e.target.value })}
                    className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text"
                  >
                    {[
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
                        'AI & Machine Learning'
                      ].includes(currentProject.category)
                        ? [currentProject.category]
                        : [])
                    ].map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-cyan mb-1">AUTHOR</label>
                  <select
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
                    className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text"
                  >
                    {(team.length > 0
                      ? team.map((m) => ({ name: m.name, slug: m.slug }))
                      : [
                          { name: 'Akshat Gupta', slug: 'akshat-gupta' },
                          { name: 'Vasu Singhal', slug: 'vasu-singhal' }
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
                  </select>
                </div>
                <div>
                  <label className="block text-cyan mb-1">YEAR</label>
                  <input
                    type="text"
                    value={currentProject.year || ''}
                    onChange={(e) => setCurrentProject({ ...currentProject, year: e.target.value })}
                    placeholder="2026"
                    className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text"
                  />
                </div>
              </div>

              {/* Featured & Accent Color */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center p-3 rounded-xl border border-border bg-surface2/60">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <div>
                    <span className="block text-text font-semibold">Featured on Homepage</span>
                    <span className="text-[10px] text-muted">Include in top-4 priority homepage showcase</span>
                  </div>
                  <div className="relative">
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={currentProject.featured !== false}
                      onChange={(e) => setCurrentProject({ ...currentProject, featured: e.target.checked })}
                    />
                    <div className={`block w-10 h-6 rounded-full transition-colors ${currentProject.featured !== false ? 'bg-green/30' : 'bg-surface border border-border'}`}></div>
                    <div className={`dot absolute left-1 top-1 w-4 h-4 rounded-full transition-transform ${currentProject.featured !== false ? 'transform translate-x-4 bg-green' : 'bg-muted'}`}></div>
                  </div>
                </label>

                <div className="flex items-center justify-between gap-3">
                  <div>
                    <span className="block text-cyan font-semibold">ACCENT COLOR</span>
                    <span className="text-[10px] text-muted">Project card badge indicator</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={/^#[0-9a-fA-F]{6}$/.test(currentProject.accentColor || '') ? currentProject.accentColor : '#5FC8C8'}
                      onChange={(e) => setCurrentProject({ ...currentProject, accentColor: e.target.value })}
                      className="w-8 h-8 rounded border border-border bg-surface cursor-pointer"
                    />
                    <input
                      type="text"
                      value={currentProject.accentColor || '#5FC8C8'}
                      onChange={(e) => setCurrentProject({ ...currentProject, accentColor: e.target.value })}
                      placeholder="#5FC8C8"
                      className="w-24 px-2 py-1.5 rounded bg-surface border border-border text-text text-[11px]"
                    />
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-cyan">SHORT DESCRIPTION *</label>
                  <span className="text-[10px] text-muted">{(currentProject.shortDescription || '').length}/1000</span>
                </div>
                <textarea
                  rows={2}
                  required
                  maxLength={1000}
                  value={currentProject.shortDescription || ''}
                  onChange={(e) => setCurrentProject({ ...currentProject, shortDescription: e.target.value })}
                  className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text resize-none"
                ></textarea>
              </div>

              <div>
                <label className="block text-cyan mb-1">OVERVIEW</label>
                <textarea
                  rows={3}
                  value={currentProject.overview || ''}
                  onChange={(e) => setCurrentProject({ ...currentProject, overview: e.target.value })}
                  className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text resize-none"
                ></textarea>
              </div>

              {/* Key Technical Features */}
              <div>
                <label className="block text-cyan mb-1">KEY TECHNICAL FEATURES</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={featureInput}
                    onChange={(e) => setFeatureInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (!featureInput.trim()) return;
                        setCurrentProject({
                          ...currentProject,
                          keyFeatures: [...(currentProject.keyFeatures || []), featureInput.trim()]
                        });
                        setFeatureInput('');
                      }
                    }}
                    placeholder="e.g. Sub-50ms edge caching & real-time WebSocket updates"
                    className="flex-1 px-3 py-1.5 rounded bg-surface2 border border-border text-text"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!featureInput.trim()) return;
                      setCurrentProject({
                        ...currentProject,
                        keyFeatures: [...(currentProject.keyFeatures || []), featureInput.trim()]
                      });
                      setFeatureInput('');
                    }}
                    className="px-3 py-1.5 rounded bg-cyan text-ink font-semibold active:scale-95 transition-transform"
                  >
                    + Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 p-2 rounded border border-border bg-surface2 min-h-[40px]">
                  {(currentProject.keyFeatures || []).length === 0 ? (
                    <span className="text-[11px] text-muted px-1">No key features added yet.</span>
                  ) : (
                    (currentProject.keyFeatures || []).map((feat, i) => (
                      <span key={i} className="px-2 py-0.5 rounded bg-surface border border-border text-text flex items-center gap-1.5">
                        {feat}
                        <button
                          type="button"
                          onClick={() =>
                            setCurrentProject({
                              ...currentProject,
                              keyFeatures: currentProject.keyFeatures.filter((_, idx) => idx !== i)
                            })
                          }
                          className="text-red font-bold hover:text-red/80"
                        >
                          ×
                        </button>
                      </span>
                    ))
                  )}
                </div>
              </div>

              {/* Added Customer Details Section */}
              <div className="p-4 rounded-xl border border-border bg-surface2/50 space-y-4">
                <h4 className="font-display font-bold text-text text-sm flex items-center gap-2">
                  <Star size={14} className="text-amber" /> Customer Feedback & Details
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-cyan mb-1">CUSTOMER NAME</label>
                    <input
                      type="text"
                      value={currentProject.customerName || ''}
                      onChange={(e) => setCurrentProject({ ...currentProject, customerName: e.target.value })}
                      placeholder="e.g. Jane Doe"
                      className="w-full px-3 py-2 rounded bg-surface border border-border text-text"
                    />
                  </div>
                  <div className="flex gap-4">
                    <div className="flex-1">
                      <label className="block text-cyan mb-1">DESIGNATION</label>
                      <input
                        type="text"
                        value={currentProject.customerDesignation || ''}
                        onChange={(e) => setCurrentProject({ ...currentProject, customerDesignation: e.target.value })}
                        placeholder="e.g. CEO"
                        className="w-full px-3 py-2 rounded bg-surface border border-border text-text"
                      />
                    </div>
                    <div className="w-24">
                      <label className="block text-cyan mb-1">RATING (1-5)</label>
                      <input
                        type="number"
                        min="1"
                        max="5"
                        step="0.1"
                        placeholder="5"
                        value={currentProject.customerRating ?? ''}
                        onChange={(e) =>
                          setCurrentProject({
                            ...currentProject,
                            customerRating: e.target.value === '' ? '' : Number(e.target.value)
                          })
                        }
                        className="w-full px-3 py-2 rounded bg-surface border border-border text-amber font-bold text-center"
                      />
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-cyan mb-1">COMPANY</label>
                  <input
                    type="text"
                    value={currentProject.customerCompany || ''}
                    onChange={(e) => setCurrentProject({ ...currentProject, customerCompany: e.target.value })}
                    placeholder="e.g. Acme Corp"
                    className="w-full px-3 py-2 rounded bg-surface border border-border text-text"
                  />
                </div>
                <div>
                  <label className="block text-cyan mb-1">CUSTOMER FEEDBACK / TESTIMONIAL</label>
                  <textarea
                    rows={3}
                    value={currentProject.customerFeedback || ''}
                    onChange={(e) => setCurrentProject({ ...currentProject, customerFeedback: e.target.value })}
                    placeholder="What did the customer say about this project?"
                    className="w-full px-3 py-2 rounded bg-surface border border-border text-text resize-none"
                  ></textarea>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-cyan mb-1">LIVE DEMO URL</label>
                  <input
                    type="text"
                    value={currentProject.liveUrl || ''}
                    onChange={(e) => setCurrentProject({ ...currentProject, liveUrl: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text"
                  />
                </div>
                <div>
                  <label className="block text-cyan mb-1">GITHUB REPO URL</label>
                  <input
                    type="text"
                    value={currentProject.githubUrl || ''}
                    onChange={(e) => setCurrentProject({ ...currentProject, githubUrl: e.target.value })}
                    placeholder="https://github.com/..."
                    className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text"
                  />
                </div>
              </div>

              <div>
                <label className="block text-cyan mb-1">TECHNOLOGIES</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={techInput}
                    onChange={(e) => setTechInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (!techInput.trim()) return;
                        setCurrentProject({
                          ...currentProject,
                          technologies: [...(currentProject.technologies || []), techInput.trim()]
                        });
                        setTechInput('');
                      }
                    }}
                    placeholder="e.g. Next.js"
                    className="flex-1 px-3 py-1.5 rounded bg-surface2 border border-border text-text"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!techInput.trim()) return;
                      setCurrentProject({
                        ...currentProject,
                        technologies: [...(currentProject.technologies || []), techInput.trim()]
                      });
                      setTechInput('');
                    }}
                    className="px-3 py-1.5 rounded bg-amber text-ink font-semibold active:scale-95 transition-transform"
                  >
                    + Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 p-2 rounded border border-border bg-surface2 min-h-[40px]">
                  {(currentProject.technologies || []).map((t, i) => (
                    <span key={i} className="px-2 py-0.5 rounded bg-surface border border-border text-text flex items-center gap-1">
                      {t}
                      <button
                        type="button"
                        onClick={() =>
                          setCurrentProject({
                            ...currentProject,
                            technologies: currentProject.technologies.filter((_, idx) => idx !== i)
                          })
                        }
                        className="text-red font-bold hover:text-red/80"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Multi-Image Project Gallery */}
              <div className="p-4 rounded-xl border border-border bg-surface2/40 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-cyan font-bold">PROJECT GALLERY SCREENSHOTS (OPTIONAL)</label>
                  <span className="text-[10px] text-muted">{(currentProject.images || []).length} image(s)</span>
                </div>
                <ImageUploader
                  label="UPLOAD GALLERY SCREENSHOT TO IMAGEKIT"
                  currentImageUrl=""
                  folder="/syntax-studio/projects/gallery"
                  token={token}
                  onUploadComplete={(url) => {
                    setCurrentProject({
                      ...currentProject,
                      images: [...(currentProject.images || []), url]
                    });
                    showToast('Gallery screenshot added!');
                  }}
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={galleryUrlInput}
                    onChange={(e) => setGalleryUrlInput(e.target.value)}
                    placeholder="Or paste screenshot URL and click + Add"
                    className="flex-1 px-3 py-1.5 rounded bg-surface border border-border text-text text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!galleryUrlInput.trim()) return;
                      setCurrentProject({
                        ...currentProject,
                        images: [...(currentProject.images || []), galleryUrlInput.trim()]
                      });
                      setGalleryUrlInput('');
                    }}
                    className="px-3 py-1.5 rounded bg-cyan text-ink font-semibold"
                  >
                    + Add
                  </button>
                </div>
                {(currentProject.images || []).length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                    {currentProject.images.map((imgUrl, idx) => (
                      <div key={idx} className="relative group rounded-lg border border-border bg-surface overflow-hidden h-20">
                        <img src={imgUrl} alt={`Gallery ${idx + 1}`} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() =>
                            setCurrentProject({
                              ...currentProject,
                              images: currentProject.images.filter((_, i) => i !== idx)
                            })
                          }
                          className="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-ink/90 text-red text-[10px] font-bold hover:bg-red hover:text-ink"
                          title="Remove screenshot"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Technical Case Study Details (Optional) */}
              <div className="p-4 rounded-xl border border-border bg-surface2/40 space-y-4">
                <h4 className="font-display font-bold text-text text-sm flex items-center gap-2">
                  <FileCode size={14} className="text-cyan" /> Architecture & Impact Details (Optional)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-cyan mb-1">THE PROBLEM</label>
                    <textarea
                      rows={2}
                      value={currentProject.problem || ''}
                      onChange={(e) => setCurrentProject({ ...currentProject, problem: e.target.value })}
                      placeholder="Core challenge the client faced..."
                      className="w-full px-3 py-2 rounded bg-surface border border-border text-text resize-none"
                    ></textarea>
                  </div>
                  <div>
                    <label className="block text-cyan mb-1">THE SOLUTION</label>
                    <textarea
                      rows={2}
                      value={currentProject.solution || ''}
                      onChange={(e) => setCurrentProject({ ...currentProject, solution: e.target.value })}
                      placeholder="How we architected the solution..."
                      className="w-full px-3 py-2 rounded bg-surface border border-border text-text resize-none"
                    ></textarea>
                  </div>
                </div>
                <div>
                  <label className="block text-cyan mb-1">TECHNICAL & ARCHITECTURAL APPROACH</label>
                  <textarea
                    rows={2}
                    value={currentProject.approach || ''}
                    onChange={(e) => setCurrentProject({ ...currentProject, approach: e.target.value })}
                    placeholder="System design, database modeling, caching, security..."
                    className="w-full px-3 py-2 rounded bg-surface border border-border text-text resize-none"
                  ></textarea>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-cyan mb-1">OBSTACLES OVERCOME</label>
                    <textarea
                      rows={2}
                      value={currentProject.challenges || ''}
                      onChange={(e) => setCurrentProject({ ...currentProject, challenges: e.target.value })}
                      placeholder="Bottlenecks or edge cases resolved..."
                      className="w-full px-3 py-2 rounded bg-surface border border-border text-text resize-none"
                    ></textarea>
                  </div>
                  <div>
                    <label className="block text-cyan mb-1">MEASURABLE IMPACT & METRICS</label>
                    <textarea
                      rows={2}
                      value={currentProject.results || ''}
                      onChange={(e) => setCurrentProject({ ...currentProject, results: e.target.value })}
                      placeholder="e.g. 3x faster checkout, 99.9% uptime..."
                      className="w-full px-3 py-2 rounded bg-surface border border-border text-text resize-none"
                    ></textarea>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsEditingProject(false)}
                  className="px-4 py-2 rounded bg-surface2 text-muted hover:text-text active:scale-95 transition-colors"
                >
                  cancel()
                </button>
                <button
                  type="submit"
                  disabled={savingProject}
                  className="px-5 py-2 rounded bg-amber text-ink font-bold hover:bg-amber/90 disabled:opacity-60 flex items-center gap-1.5 btn-micro transition-all"
                >
                  <Save size={14} />
                  <span>{savingProject ? 'saving...' : 'save_project()'}</span>
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>

      {/* Team Member Edit Modal */}
      <AnimatePresence>
      {isEditingMember && currentMember && (
        <motion.div
          key="modal-edit-member"
          variants={modalBackdropVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          style={{ overscrollBehavior: 'contain' }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/80 backdrop-blur-sm"
        >
          <motion.div
            variants={modalPanelVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            role="dialog"
            aria-modal="true"
            className="rounded-2xl border border-border bg-surface p-6 sm:p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
          >
            <div className="flex justify-between items-center mb-6 pb-3 border-b border-border">
              <h3 className="font-display text-xl font-bold text-text">
                Edit Founder Profile ({currentMember.name})
              </h3>
              <button onClick={() => setIsEditingMember(false)} className="p-1 rounded text-muted hover:text-text active:scale-95">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveMember} className="space-y-4 text-xs font-mono">
              <div className="p-4 rounded-xl border border-border bg-surface2">
                <ImageUploader
                  label="FOUNDER PROFILE AVATAR (IMAGEKIT UPLOAD)"
                  currentImageUrl={currentMember.profileImage}
                  folder="/syntax-studio/team"
                  token={token}
                  onUploadComplete={(url) => {
                    setCurrentMember({ ...currentMember, profileImage: url });
                    showToast('Profile photo uploaded to ImageKit!');
                  }}
                />
                <input
                  type="text"
                  placeholder="Or paste direct image URL"
                  value={currentMember.profileImage || ''}
                  onChange={(e) => setCurrentMember({ ...currentMember, profileImage: e.target.value })}
                  className="w-full mt-2 px-3 py-1.5 rounded bg-surface border border-border text-text text-[11px]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-cyan mb-1">NAME</label>
                  <input
                    type="text"
                    required
                    value={currentMember.name}
                    onChange={(e) => setCurrentMember({ ...currentMember, name: e.target.value })}
                    className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text"
                  />
                </div>
                <div>
                  <label className="block text-cyan mb-1">ROLE</label>
                  <input
                    type="text"
                    required
                    value={currentMember.role}
                    onChange={(e) => setCurrentMember({ ...currentMember, role: e.target.value })}
                    className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-cyan mb-1">SLUG (URL KEY) *</label>
                  <input
                    type="text"
                    required
                    value={currentMember.slug || ''}
                    onChange={(e) =>
                      setCurrentMember({
                        ...currentMember,
                        slug: e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '-')
                      })
                    }
                    className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text"
                  />
                </div>
                <div>
                  <label className="block text-cyan mb-1">SPECIALTY SUBTITLE</label>
                  <input
                    type="text"
                    value={currentMember.specialty || ''}
                    onChange={(e) => setCurrentMember({ ...currentMember, specialty: e.target.value })}
                    className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text"
                  />
                </div>
              </div>

              <div>
                <label className="block text-cyan mb-1">SHORT BIO (CARD SUMMARY)</label>
                <textarea
                  rows={2}
                  value={currentMember.shortBio || ''}
                  onChange={(e) => setCurrentMember({ ...currentMember, shortBio: e.target.value })}
                  className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text resize-none"
                ></textarea>
              </div>

              <div>
                <label className="block text-cyan mb-1">FULL BIOGRAPHY</label>
                <textarea
                  rows={3}
                  value={currentMember.bio || ''}
                  onChange={(e) => setCurrentMember({ ...currentMember, bio: e.target.value })}
                  className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text resize-none"
                ></textarea>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-cyan mb-1">ENGINEERING PHILOSOPHY QUOTE</label>
                  <input
                    type="text"
                    value={currentMember.quote || ''}
                    onChange={(e) => setCurrentMember({ ...currentMember, quote: e.target.value })}
                    className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text"
                  />
                </div>
                <div>
                  <label className="block text-cyan mb-1">TYPEWRITER ROLES (comma-separated)</label>
                  <input
                    type="text"
                    value={(currentMember.rolesTypewriter || []).join(', ')}
                    onChange={(e) =>
                      setCurrentMember({
                        ...currentMember,
                        rolesTypewriter: e.target.value.split(',').map((s) => s.trim()).filter(Boolean)
                      })
                    }
                    className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text"
                  />
                </div>
              </div>

              {/* Contact & Links */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-cyan mb-1">EMAIL</label>
                  <input
                    type="email"
                    value={currentMember.contact?.email || ''}
                    onChange={(e) =>
                      setCurrentMember({
                        ...currentMember,
                        contact: { ...currentMember.contact, email: e.target.value }
                      })
                    }
                    className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text"
                  />
                </div>
                <div>
                  <label className="block text-cyan mb-1">PHONE</label>
                  <input
                    type="text"
                    value={currentMember.contact?.phone || ''}
                    onChange={(e) =>
                      setCurrentMember({
                        ...currentMember,
                        contact: { ...currentMember.contact, phone: e.target.value }
                      })
                    }
                    className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text"
                  />
                </div>
                <div>
                  <label className="block text-cyan mb-1">LOCATION</label>
                  <input
                    type="text"
                    value={currentMember.contact?.location || ''}
                    onChange={(e) =>
                      setCurrentMember({
                        ...currentMember,
                        contact: { ...currentMember.contact, location: e.target.value }
                      })
                    }
                    className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text"
                  />
                </div>
                <div>
                  <label className="block text-cyan mb-1">GITHUB URL</label>
                  <input
                    type="text"
                    value={currentMember.contact?.github || ''}
                    onChange={(e) =>
                      setCurrentMember({
                        ...currentMember,
                        contact: { ...currentMember.contact, github: e.target.value }
                      })
                    }
                    className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text"
                  />
                </div>
                <div>
                  <label className="block text-cyan mb-1">LINKEDIN URL</label>
                  <input
                    type="text"
                    value={currentMember.contact?.linkedin || ''}
                    onChange={(e) =>
                      setCurrentMember({
                        ...currentMember,
                        contact: { ...currentMember.contact, linkedin: e.target.value }
                      })
                    }
                    className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text"
                  />
                </div>
                <div>
                  <label className="block text-cyan mb-1">RESUME PDF URL</label>
                  <input
                    type="text"
                    value={currentMember.contact?.resumeUrl || ''}
                    onChange={(e) =>
                      setCurrentMember({
                        ...currentMember,
                        contact: { ...currentMember.contact, resumeUrl: e.target.value }
                      })
                    }
                    className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text"
                  />
                </div>
              </div>

              {/* Education */}
              <div className="p-3.5 rounded-xl border border-border bg-surface2/40 space-y-3">
                <p className="text-amber font-bold">// EDUCATION &amp; CREDENTIALS</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Degree (e.g. B.Tech CSE)"
                    value={currentMember.education?.degree || ''}
                    onChange={(e) =>
                      setCurrentMember({
                        ...currentMember,
                        education: { ...(currentMember.education || {}), degree: e.target.value }
                      })
                    }
                    className="px-3 py-1.5 rounded bg-surface border border-border text-text"
                  />
                  <input
                    type="text"
                    placeholder="Institution"
                    value={currentMember.education?.institution || ''}
                    onChange={(e) =>
                      setCurrentMember({
                        ...currentMember,
                        education: { ...(currentMember.education || {}), institution: e.target.value }
                      })
                    }
                    className="px-3 py-1.5 rounded bg-surface border border-border text-text"
                  />
                  <input
                    type="text"
                    placeholder="Duration (e.g. 2023-2027)"
                    value={currentMember.education?.duration || ''}
                    onChange={(e) =>
                      setCurrentMember({
                        ...currentMember,
                        education: { ...(currentMember.education || {}), duration: e.target.value }
                      })
                    }
                    className="px-3 py-1.5 rounded bg-surface border border-border text-text"
                  />
                  <input
                    type="text"
                    placeholder="Score (e.g. 8.8 CGPA)"
                    value={currentMember.education?.score || ''}
                    onChange={(e) =>
                      setCurrentMember({
                        ...currentMember,
                        education: { ...(currentMember.education || {}), score: e.target.value }
                      })
                    }
                    className="px-3 py-1.5 rounded bg-surface border border-border text-text"
                  />
                </div>
              </div>

              {/* Stats & Skills */}
              <div className="p-3.5 rounded-xl border border-border bg-surface2/40 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-amber font-bold">// PORTFOLIO STATS</p>
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentMember({
                        ...currentMember,
                        stats: [...(currentMember.stats || []), { label: 'Projects', value: 10, suffix: '+' }]
                      })
                    }
                    className="text-cyan hover:underline"
                  >
                    + Add Stat
                  </button>
                </div>
                {(currentMember.stats || []).map((st, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      placeholder="Label"
                      value={st.label || ''}
                      onChange={(e) => {
                        const next = [...(currentMember.stats || [])];
                        next[idx] = { ...next[idx], label: e.target.value };
                        setCurrentMember({ ...currentMember, stats: next });
                      }}
                      className="col-span-6 px-2.5 py-1.5 rounded bg-surface border border-border text-text"
                    />
                    <input
                      type="number"
                      placeholder="Value"
                      value={st.value ?? 0}
                      onChange={(e) => {
                        const next = [...(currentMember.stats || [])];
                        next[idx] = { ...next[idx], value: Number(e.target.value) || 0 };
                        setCurrentMember({ ...currentMember, stats: next });
                      }}
                      className="col-span-3 px-2.5 py-1.5 rounded bg-surface border border-border text-amber font-bold"
                    />
                    <input
                      type="text"
                      placeholder="+"
                      value={st.suffix || ''}
                      onChange={(e) => {
                        const next = [...(currentMember.stats || [])];
                        next[idx] = { ...next[idx], suffix: e.target.value };
                        setCurrentMember({ ...currentMember, stats: next });
                      }}
                      className="col-span-2 px-2.5 py-1.5 rounded bg-surface border border-border text-text text-center"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setCurrentMember({
                          ...currentMember,
                          stats: (currentMember.stats || []).filter((_, i) => i !== idx)
                        })
                      }
                      className="col-span-1 text-red"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>

              <div className="p-3.5 rounded-xl border border-border bg-surface2/40 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-amber font-bold">// SKILL CATEGORIES</p>
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentMember({
                        ...currentMember,
                        skills: [...(currentMember.skills || []), { category: 'Tools', items: ['Git'] }]
                      })
                    }
                    className="text-cyan hover:underline"
                  >
                    + Add Group
                  </button>
                </div>
                {(currentMember.skills || []).map((grp, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      placeholder="Category"
                      value={grp.category || ''}
                      onChange={(e) => {
                        const next = [...(currentMember.skills || [])];
                        next[idx] = { ...next[idx], category: e.target.value };
                        setCurrentMember({ ...currentMember, skills: next });
                      }}
                      className="col-span-4 px-2.5 py-1.5 rounded bg-surface border border-border text-cyan"
                    />
                    <input
                      type="text"
                      placeholder="Comma-separated skills"
                      value={(grp.items || []).join(', ')}
                      onChange={(e) => {
                        const next = [...(currentMember.skills || [])];
                        next[idx] = {
                          ...next[idx],
                          items: e.target.value.split(',').map((s) => s.trim()).filter(Boolean)
                        };
                        setCurrentMember({ ...currentMember, skills: next });
                      }}
                      className="col-span-7 px-2.5 py-1.5 rounded bg-surface border border-border text-text"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setCurrentMember({
                          ...currentMember,
                          skills: (currentMember.skills || []).filter((_, i) => i !== idx)
                        })
                      }
                      className="col-span-1 text-red"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsEditingMember(false)}
                  className="px-4 py-2 rounded bg-surface2 text-muted hover:text-text active:scale-95 transition-colors"
                >
                  cancel()
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded bg-amber text-ink font-bold hover:bg-amber/90 flex items-center gap-1.5 btn-micro transition-all"
                >
                  <Save size={14} />
                  <span>save_founder_profile()</span>
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>

      {/* Service Edit Modal */}
      <AnimatePresence>
      {isEditingService && currentService && (
        <motion.div
          key="modal-edit-service"
          variants={modalBackdropVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          style={{ overscrollBehavior: 'contain' }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/80 backdrop-blur-sm"
        >
          <motion.div
            variants={modalPanelVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            role="dialog"
            aria-modal="true"
            className="rounded-2xl border border-border bg-surface p-6 sm:p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
          >
            <div className="flex justify-between items-center mb-6 pb-3 border-b border-border">
              <h3 className="font-display text-xl font-bold text-text">
                {currentService.id ? 'Edit Service & Pricing' : 'Add New Service'}
              </h3>
              <button onClick={() => setIsEditingService(false)} className="p-1 rounded text-muted hover:text-text active:scale-95">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveService} className="space-y-5 text-xs font-mono">
              <div className="flex items-center justify-between p-3 rounded-lg bg-surface2 border border-border">
                <div className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full ${currentService.enabled !== false ? 'bg-green' : 'bg-red'}`}></div>
                  <span className="font-bold text-text text-sm">Service Status</span>
                </div>
                <label className="flex items-center cursor-pointer">
                  <div className="relative">
                    <input 
                      type="checkbox" 
                      className="sr-only"
                      checked={currentService.enabled !== false}
                      onChange={(e) => setCurrentService({ ...currentService, enabled: e.target.checked })}
                    />
                    <div className={`block w-10 h-6 rounded-full transition-colors ${currentService.enabled !== false ? 'bg-green/30' : 'bg-surface border border-border'}`}></div>
                    <div className={`dot absolute left-1 top-1 bg-text w-4 h-4 rounded-full transition-transform ${currentService.enabled !== false ? 'transform translate-x-4 bg-green' : 'bg-muted'}`}></div>
                  </div>
                  <span className="ml-3 text-muted">
                    {currentService.enabled !== false ? 'Active (Visible)' : 'Disabled (Hidden)'}
                  </span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-cyan mb-1">SERVICE TITLE *</label>
                  <input
                    type="text"
                    required
                    value={currentService.title}
                    onChange={(e) => setCurrentService({ ...currentService, title: e.target.value })}
                    className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text"
                  />
                </div>
                <div>
                  <label className="block text-cyan mb-1">CODE NUMBER (e.g. 01)</label>
                  <input
                    type="text"
                    value={currentService.code}
                    onChange={(e) => setCurrentService({ ...currentService, code: e.target.value })}
                    className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-amber mb-1 font-bold flex items-center gap-1">
                    <DollarSign size={14}/> BASE PRICE (₹)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-muted">₹</span>
                    <input
                      type="number"
                      min="0"
                      value={currentService.price || 0}
                      onChange={(e) => setCurrentService({ ...currentService, price: Number(e.target.value) })}
                      className="w-full pl-8 pr-3 py-2 rounded bg-surface2 border border-amber/30 text-amber font-bold"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-cyan mb-1">PRICE LABEL (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Starting from ₹25,000"
                    value={currentService.priceLabel || ''}
                    onChange={(e) => setCurrentService({ ...currentService, priceLabel: e.target.value })}
                    className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text"
                  />
                </div>
              </div>

              <div>
                <label className="block text-cyan mb-1">SHORT DESCRIPTION *</label>
                <textarea
                  rows={2}
                  required
                  value={currentService.shortDescription || ''}
                  onChange={(e) => setCurrentService({ ...currentService, shortDescription: e.target.value })}
                  className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text resize-none"
                ></textarea>
              </div>

              <div>
                <label className="block text-cyan mb-1">DETAILED OVERVIEW (OPTIONAL)</label>
                <textarea
                  rows={3}
                  value={currentService.overview || ''}
                  onChange={(e) => setCurrentService({ ...currentService, overview: e.target.value })}
                  placeholder="In-depth service description shown on /services page..."
                  className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text resize-none"
                ></textarea>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-cyan mb-1">TYPICAL TIMELINE</label>
                  <input
                    type="text"
                    value={currentService.typicalTimeline || ''}
                    onChange={(e) => setCurrentService({ ...currentService, typicalTimeline: e.target.value })}
                    className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text"
                  />
                </div>
                <div>
                  <label className="block text-cyan mb-1">DISPLAY ORDER</label>
                  <input
                    type="number"
                    min="0"
                    value={currentService.order ?? 0}
                    onChange={(e) => setCurrentService({ ...currentService, order: parseInt(e.target.value, 10) || 0 })}
                    className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text"
                  />
                </div>
              </div>

              {/* Technologies */}
              <div>
                <label className="block text-cyan mb-1">CORE TECHNOLOGIES</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={serviceTechInput}
                    onChange={(e) => setServiceTechInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (!serviceTechInput.trim()) return;
                        setCurrentService({
                          ...currentService,
                          technologies: [...(currentService.technologies || []), serviceTechInput.trim()]
                        });
                        setServiceTechInput('');
                      }
                    }}
                    placeholder="e.g. React, PostgreSQL"
                    className="flex-1 px-3 py-1.5 rounded bg-surface2 border border-border text-text"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!serviceTechInput.trim()) return;
                      setCurrentService({
                        ...currentService,
                        technologies: [...(currentService.technologies || []), serviceTechInput.trim()]
                      });
                      setServiceTechInput('');
                    }}
                    className="px-3 py-1.5 rounded bg-amber text-ink font-semibold"
                  >
                    + Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 p-2 rounded border border-border bg-surface2 min-h-[36px]">
                  {(currentService.technologies || []).map((t, i) => (
                    <span key={i} className="px-2 py-0.5 rounded bg-surface border border-border text-text flex items-center gap-1">
                      {t}
                      <button
                        type="button"
                        onClick={() =>
                          setCurrentService({
                            ...currentService,
                            technologies: currentService.technologies.filter((_, idx) => idx !== i)
                          })
                        }
                        className="text-red font-bold"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Problems Solved */}
              <div>
                <label className="block text-cyan mb-1">PROBLEMS SOLVED</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={serviceProblemInput}
                    onChange={(e) => setServiceProblemInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (!serviceProblemInput.trim()) return;
                        setCurrentService({
                          ...currentService,
                          problemsSolved: [...(currentService.problemsSolved || []), serviceProblemInput.trim()]
                        });
                        setServiceProblemInput('');
                      }
                    }}
                    placeholder="e.g. Slow legacy checkout conversion"
                    className="flex-1 px-3 py-1.5 rounded bg-surface2 border border-border text-text"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!serviceProblemInput.trim()) return;
                      setCurrentService({
                        ...currentService,
                        problemsSolved: [...(currentService.problemsSolved || []), serviceProblemInput.trim()]
                      });
                      setServiceProblemInput('');
                    }}
                    className="px-3 py-1.5 rounded bg-cyan text-ink font-semibold"
                  >
                    + Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 p-2 rounded border border-border bg-surface2 min-h-[36px]">
                  {(currentService.problemsSolved || []).map((prob, i) => (
                    <span key={i} className="px-2 py-0.5 rounded bg-surface border border-border text-text flex items-center gap-1">
                      {prob}
                      <button
                        type="button"
                        onClick={() =>
                          setCurrentService({
                            ...currentService,
                            problemsSolved: currentService.problemsSolved.filter((_, idx) => idx !== i)
                          })
                        }
                        className="text-red font-bold"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Managed Deliverables List */}
              <div className="border-t border-border pt-4">
                <div className="flex items-center justify-between mb-3">
                  <label className="block text-cyan mb-1">DELIVERABLES INCLUDED</label>
                  <button
                    type="button"
                    onClick={() => {
                      const newId = Date.now();
                      const currentDels = currentService.deliverables || [];
                      setCurrentService({
                        ...currentService,
                        deliverables: [...currentDels, { id: newId, text: '', order: currentDels.length + 1 }]
                      });
                    }}
                    className="px-2 py-1 rounded bg-surface2 border border-border text-cyan text-[10px] hover:border-cyan transition-colors flex items-center gap-1 active:scale-95"
                  >
                    <Plus size={12} /> Add Item
                  </button>
                </div>
                
                <div className="space-y-2 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                  {(!currentService.deliverables || currentService.deliverables.length === 0) ? (
                    <div className="p-4 text-center text-muted bg-surface2 rounded border border-dashed border-border/50">
                      No deliverables added yet.
                    </div>
                  ) : (
                    currentService.deliverables.sort((a,b) => (a.order || 0) - (b.order || 0)).map((del, index) => (
                      <div key={del.id || index} className="flex items-center gap-2 bg-surface2 p-2 rounded border border-border">
                        <div className="flex flex-col gap-1 text-muted shrink-0 px-1">
                          <button type="button" onClick={() => {
                            if (index > 0) {
                              const newDels = [...currentService.deliverables];
                              [newDels[index - 1], newDels[index]] = [newDels[index], newDels[index - 1]];
                              newDels.forEach((d, i) => d.order = i + 1);
                              setCurrentService({ ...currentService, deliverables: newDels });
                            }
                          }} className="hover:text-amber disabled:opacity-30" disabled={index === 0}>
                            <ChevronUp size={14} />
                          </button>
                          <button type="button" onClick={() => {
                            if (index < currentService.deliverables.length - 1) {
                              const newDels = [...currentService.deliverables];
                              [newDels[index + 1], newDels[index]] = [newDels[index], newDels[index + 1]];
                              newDels.forEach((d, i) => d.order = i + 1);
                              setCurrentService({ ...currentService, deliverables: newDels });
                            }
                          }} className="hover:text-amber disabled:opacity-30" disabled={index === currentService.deliverables.length - 1}>
                            <ChevronDown size={14} />
                          </button>
                        </div>
                        <input
                          type="text"
                          value={del.text || ''}
                          placeholder="e.g. Custom UI Design"
                          onChange={(e) => {
                            const newDels = [...currentService.deliverables];
                            newDels[index].text = e.target.value;
                            setCurrentService({ ...currentService, deliverables: newDels });
                          }}
                          className="flex-1 px-3 py-1.5 rounded bg-surface border border-border text-text text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const newDels = currentService.deliverables.filter((_, i) => i !== index);
                            newDels.forEach((d, i) => d.order = i + 1);
                            setCurrentService({ ...currentService, deliverables: newDels });
                          }}
                          className="p-1.5 rounded text-red hover:bg-red/10 shrink-0"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-border mt-6">
                <button
                  type="button"
                  onClick={() => setIsEditingService(false)}
                  className="px-4 py-2 rounded bg-surface2 text-muted hover:text-text active:scale-95 transition-colors"
                >
                  cancel()
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded bg-amber text-ink font-bold hover:bg-amber/90 flex items-center gap-1.5 btn-micro transition-all"
                >
                  <Save size={14} />
                  <span>save_service()</span>
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>

      {/* Testimonial Edit Modal */}
      <AnimatePresence>
      {isEditingTestimonial && currentTestimonial && (
        <motion.div
          key="modal-edit-testimonial"
          variants={modalBackdropVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          style={{ overscrollBehavior: 'contain' }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/80 backdrop-blur-sm"
        >
          <motion.div
            variants={modalPanelVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            role="dialog"
            aria-modal="true"
            className="rounded-2xl border border-border bg-surface p-6 sm:p-8 max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
          >
            <div className="flex justify-between items-center mb-6 pb-3 border-b border-border">
              <h3 className="font-display text-xl font-bold text-text">
                {currentTestimonial.id ? 'Edit Testimonial' : 'Add Testimonial'}
              </h3>
              <button onClick={() => setIsEditingTestimonial(false)} className="p-1 rounded text-muted hover:text-text active:scale-95">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveTestimonial} className="space-y-4 text-xs font-mono">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-cyan mb-1">CLIENT NAME *</label>
                  <input
                    type="text"
                    required
                    value={currentTestimonial.clientName}
                    onChange={(e) => setCurrentTestimonial({ ...currentTestimonial, clientName: e.target.value })}
                    className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text"
                  />
                </div>
                <div>
                  <label className="block text-cyan mb-1">ROLE / TITLE</label>
                  <input
                    type="text"
                    value={currentTestimonial.role}
                    onChange={(e) => setCurrentTestimonial({ ...currentTestimonial, role: e.target.value })}
                    className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-cyan mb-1">COMPANY</label>
                  <input
                    type="text"
                    value={currentTestimonial.company}
                    onChange={(e) => setCurrentTestimonial({ ...currentTestimonial, company: e.target.value })}
                    className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text"
                  />
                </div>
                <div>
                  <label className="block text-cyan mb-1">PROJECT REFERENCE</label>
                  <input
                    type="text"
                    value={currentTestimonial.projectRef}
                    onChange={(e) => setCurrentTestimonial({ ...currentTestimonial, projectRef: e.target.value })}
                    className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div>
                  <label className="block text-cyan mb-1">STAR RATING (1-5)</label>
                  <select
                    value={currentTestimonial.rating ?? 5}
                    onChange={(e) =>
                      setCurrentTestimonial({ ...currentTestimonial, rating: parseInt(e.target.value, 10) || 5 })
                    }
                    className="w-full px-3 py-2 rounded bg-surface2 border border-border text-amber font-bold"
                  >
                    <option value={5}>5 Stars (★★★★★)</option>
                    <option value={4}>4 Stars (★★★★)</option>
                    <option value={3}>3 Stars (★★★)</option>
                    <option value={2}>2 Stars (★★)</option>
                    <option value={1}>1 Star (★)</option>
                  </select>
                </div>
                <label className="flex items-center justify-between gap-3 p-3 rounded-lg bg-surface2 border border-border cursor-pointer mt-4 sm:mt-0">
                  <span className="text-text font-semibold">Verified Client Badge</span>
                  <input
                    type="checkbox"
                    checked={currentTestimonial.verified !== false}
                    onChange={(e) => setCurrentTestimonial({ ...currentTestimonial, verified: e.target.checked })}
                    className="w-4 h-4 accent-green"
                  />
                </label>
              </div>

              <div>
                <label className="block text-cyan mb-1">FEEDBACK / REVIEW CONTENT *</label>
                <textarea
                  rows={4}
                  required
                  value={currentTestimonial.content || ''}
                  onChange={(e) => setCurrentTestimonial({ ...currentTestimonial, content: e.target.value })}
                  className="w-full px-3 py-2 rounded bg-surface2 border border-border text-text resize-none"
                ></textarea>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsEditingTestimonial(false)}
                  className="px-4 py-2 rounded bg-surface2 text-muted hover:text-text active:scale-95 transition-colors"
                >
                  cancel()
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded bg-amber text-ink font-bold hover:bg-amber/90 flex items-center gap-1.5 btn-micro transition-all"
                >
                  <Save size={14} />
                  <span>save_testimonial()</span>
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
}
