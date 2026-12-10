import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import './SettingsPanel.css';
import { ROLES, ROLE_META } from '../roleConfig';
import { contractAddress } from '../contractConfig';
import { shortAddr } from './CampaignCard';
import { useToast } from '../context/ToastContext';
import PageGuideButton from './PageGuideButton';
import EditProfileModal from './EditProfileModal';
import DonorBadge, { getDonorTier } from './DonorBadge';
import { formatPhoneNumber } from '../utils/formatters';
import NgoProfileModal from './NgoProfileModal';
import { autoCropQrScreenshot, extractQrVoucherText } from '../utils/qrCropper';
import SmartQrUploadModal from './SmartQrUploadModal';
import OtpPinBoxes from './OtpPinBoxes';
import PasswordRequirementsPopover from './PasswordRequirementsPopover';
import { getWorkspaceStrings } from '../data/workspaceTranslations';
import { ACCENT_THEMES, normalizeAccentTheme } from '../data/accentThemes';

import { API_URL } from '../config';
import { notifyLocalMutation } from '../utils/realtimeSync';

// Module-level + sessionStorage cache so switching pages and returning to Settings
// never flashes "2FA Off / Disabled" or blank security lists while revalidating.
const settingsSecurityCache = new Map();

const buildSecurityCacheKey = (user) => {
  if (!user) return 'anon';
  const role = String(user.role || 'donor').toLowerCase();
  const identity = user.id ?? (user.email ? String(user.email).trim().toLowerCase() : 'anon');
  return `${role}:${identity}`;
};

const normalizeTfaStatus = (raw, fallbackEnabled = false) => ({
  enabled: typeof raw?.enabled === 'boolean' ? raw.enabled : Boolean(fallbackEnabled),
  remainingBackupCodes: Number.isFinite(Number(raw?.remainingBackupCodes)) ? Number(raw.remainingBackupCodes) : 0,
  totalBackupCodes: Number.isFinite(Number(raw?.totalBackupCodes)) ? Number(raw.totalBackupCodes) : 0
});

const readCachedSecurityState = (cacheKey, user) => {
  const fallbackEnabled = Boolean(user?.two_factor_enabled);
  const mem = settingsSecurityCache.get(cacheKey);
  if (mem) {
    return {
      tfaStatus: mem.tfaStatus
        ? normalizeTfaStatus(mem.tfaStatus, fallbackEnabled)
        : normalizeTfaStatus(null, fallbackEnabled),
      activeSessions: Array.isArray(mem.activeSessions) ? mem.activeSessions : [],
      securityEvents: Array.isArray(mem.securityEvents) ? mem.securityEvents : [],
      pendingEmailChange: mem.pendingEmailChange ?? null
    };
  }

  let storedTfa = null;
  if (cacheKey && cacheKey !== 'anon') {
    try {
      const raw = sessionStorage.getItem(`bbdrts_tfa_status_${cacheKey}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.enabled === 'boolean') {
          storedTfa = parsed;
        }
      }
    } catch (_) {}
  }

  const hasUserFlag = typeof user?.two_factor_enabled === 'boolean';
  const initialTfa = storedTfa && (!hasUserFlag || storedTfa.enabled === user.two_factor_enabled)
    ? normalizeTfaStatus(storedTfa, fallbackEnabled)
    : normalizeTfaStatus(
        hasUserFlag
          ? {
              enabled: user.two_factor_enabled,
              remainingBackupCodes: user.two_factor_enabled ? 8 : 0,
              totalBackupCodes: user.two_factor_enabled ? 8 : 0
            }
          : null,
        fallbackEnabled
      );

  return {
    tfaStatus: initialTfa,
    activeSessions: [],
    securityEvents: [],
    pendingEmailChange: null
  };
};

const writeCachedSecurityPatch = (cacheKey, patch) => {
  if (!cacheKey || cacheKey === 'anon') return;
  const prev = settingsSecurityCache.get(cacheKey) || {};
  const next = { ...prev, ...patch };
  settingsSecurityCache.set(cacheKey, next);
  if (patch.tfaStatus) {
    try {
      sessionStorage.setItem(`bbdrts_tfa_status_${cacheKey}`, JSON.stringify(patch.tfaStatus));
    } catch (_) {}
  }
};

export default function SettingsPanel({
  pageTitle,
  contract,
  currentUser,
  walletAddress,
  handleConnectWallet,
  handleLogout,
  updateDbWallet,
  theme,
  themeMode,
  setTheme,
  accentTheme = 'emerald',
  setAccentTheme,
  textSize,
  setTextSize,
  interfaceMode = 'standard',
  setInterfaceMode,
  language = 'en',
  setLanguage,
  reducedMotion = false,
  setReducedMotion,
  highContrast = false,
  setHighContrast,
  lowBandwidthMode = false,
  setLowBandwidthMode,
  onProfileUpdated,
  totalDonatedEth = 0,
  totalDonatedPhp = 0,
  onOpenHonorsLadder,
  onStartTour,
  initialTab = null
}) {
  const { showSuccess, showError, showWarning } = useToast();
  const wt = getWorkspaceStrings(language);
  const activeThemeChoice = themeMode || theme || 'dark';
  const activeAccentTheme = normalizeAccentTheme(accentTheme);
  const [activeTab, setActiveTab] = useState(initialTab || 'profile'); // 'profile' | 'qr_library' | 'wallet' | 'preferences' | 'security'

  useEffect(() => {
    if (initialTab && ['profile', 'qr_library', 'wallet', 'preferences', 'security'].includes(initialTab)) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  useEffect(() => {
    const handleSubTabEvent = (e) => {
      const sub = e?.detail?.subTab;
      if (sub && ['profile', 'qr_library', 'wallet', 'preferences', 'security'].includes(sub)) {
        setActiveTab(sub);
      }
    };
    window.addEventListener('bbdrts_settings_subtab', handleSubTabEvent);
    return () => window.removeEventListener('bbdrts_settings_subtab', handleSubTabEvent);
  }, []);

  // ── Reusable NGO Payment QR Code Library Studio State ──
  const [savedQrList, setSavedQrList] = useState([]);
  const [qrLoading, setQrLoading] = useState(false);
  const [qrFilter, setQrFilter] = useState('ALL'); // 'ALL' | 'GCash' | 'Maya' | 'Bank'
  const [showAddQrModal, setShowAddQrModal] = useState(false);
  const [previewQrModal, setPreviewQrModal] = useState(null); // QR object to view full size
  const [newQrMethod, setNewQrMethod] = useState('GCash');
  const [newQrName, setNewQrName] = useState('');
  const [newQrAccountName, setNewQrAccountName] = useState('');
  const [newQrAccountNumber, setNewQrAccountNumber] = useState('');
  const [newQrImage, setNewQrImage] = useState('');
  const [newQrIsDefault, setNewQrIsDefault] = useState(true);
  const [isCroppingQr, setIsCroppingQr] = useState(false);
  const [isOcrExtracting, setIsOcrExtracting] = useState(false);
  const [cropFeedback, setCropFeedback] = useState('');
  const [isApplyingQrToCamps, setIsApplyingQrToCamps] = useState(false);
  const [manualWallet, setManualWallet] = useState('');
  const [editModalOpen, setEditModalOpen] = useState(false);

  // NGO Profile Inputs & Live Preview Studio State
  const [previewNgoModalOpen, setPreviewNgoModalOpen] = useState(false);
  const [selectedNgoId, setSelectedNgoId] = useState(8);
  const [showNgoInputs, setShowNgoInputs] = useState(false);

  const [ngoMission, setNgoMission] = useState('');
  const [ngoLocation, setNgoLocation] = useState('');
  const [ngoLandmark, setNgoLandmark] = useState('');
  const [ngoFocusAreas, setNgoFocusAreas] = useState('');
  const [ngoHotline, setNgoHotline] = useState('');
  const [ngoPhone, setNgoPhone] = useState('');
  const [ngoWebsite, setNgoWebsite] = useState('');
  const [ngoSocialLink, setNgoSocialLink] = useState('');
  const [ngoBannerUrl, setNgoBannerUrl] = useState('');
  const [ngoAvatarUrl, setNgoAvatarUrl] = useState('');
  const [ngoLeadOfficer, setNgoLeadOfficer] = useState('');
  const [savingNgoProfile, setSavingNgoProfile] = useState(false);

  // Sync initial values from currentUser / NGO preferences
  useEffect(() => {
    if (currentUser) {
      const prefs = (() => {
        if (!currentUser?.preferences) return {};
        try {
          return typeof currentUser.preferences === 'string' ? JSON.parse(currentUser.preferences) : currentUser.preferences;
        } catch (_) {
          return {};
        }
      })();

      const isUserOrg = currentUser?.role === ROLES.ORGANIZATION || currentUser?.role === 'organization';

      if (isUserOrg) {
        setNgoMission(currentUser.bio || prefs.missionStatement || '');
        setNgoLocation(currentUser.location || '');
        setNgoLandmark(prefs.hqLandmark || '');
        setNgoFocusAreas(prefs.focusAreas || '');
        setNgoHotline(currentUser.emergency_hotline || prefs.emergencyHotline || '');
        setNgoPhone(currentUser.phone || currentUser.mobile_number || '');
        setNgoWebsite(currentUser.website || prefs.website || '');
        setNgoSocialLink(prefs.socialLink || '');
        setNgoBannerUrl(currentUser.banner_url || prefs.banner_url || '');
        setNgoAvatarUrl(currentUser.avatar_url || '');
        setNgoLeadOfficer(prefs.leadOfficer || '');
      }
    }
  }, [currentUser]);

  // Handler to persist NGO profile inputs to database
  const handleSaveNgoProfile = async () => {
    setSavingNgoProfile(true);
    try {
      const token = localStorage.getItem('bbdrts_token') || localStorage.getItem('token');
      const existingPrefs = (() => {
        try {
          return typeof currentUser?.preferences === 'string'
            ? JSON.parse(currentUser.preferences)
            : (currentUser?.preferences || {});
        } catch (_) {
          return {};
        }
      })();
      const prefsPayload = {
        ...existingPrefs,
        focusAreas: ngoFocusAreas,
        hqLandmark: ngoLandmark,
        socialLink: ngoSocialLink,
        missionStatement: ngoMission,
        emergencyHotline: ngoHotline,
        website: ngoWebsite,
        leadOfficer: ngoLeadOfficer,
        banner_url: ngoBannerUrl
      };

      const res = await fetch(`${API_URL}/api/auth/profile`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          role: 'organization',
          location: ngoLocation,
          bio: ngoMission,
          website: ngoWebsite,
          emergency_hotline: ngoHotline,
          phone: ngoPhone,
          banner_url: ngoBannerUrl,
          avatar_url: ngoAvatarUrl,
          preferences: JSON.stringify(prefsPayload)
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update organization profile.');

      showSuccess('Organization profile updated! Changes are now published live to your profile.', 'Profile Published');
      if (onProfileUpdated && (currentUser?.role === 'organization' || currentUser?.role === ROLES.ORGANIZATION)) {
        onProfileUpdated(data.user);
      }
    } catch (err) {
      showError(err.message || 'Failed to update organization profile.', 'Save Error');
    } finally {
      setSavingNgoProfile(false);
    }
  };

  const handleNgoBannerFileUpload = (e) => {
    const file = e?.target?.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showWarning('Please choose a valid image file (PNG, JPG, or WebP).', 'Invalid File');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      showWarning('Banner image must be 10 MB or smaller.', 'File Too Large');
      return;
    }
    const reader = new FileReader();
    reader.onload = (evt) => {
      const dataUrl = evt?.target?.result;
      if (typeof dataUrl === 'string') {
        setNgoBannerUrl(dataUrl);
        showSuccess('Banner image loaded. Click "Save Profile Changes" to publish.', 'Banner Ready');
      }
    };
    reader.readAsDataURL(file);
    if (e?.target) e.target.value = '';
  };



  // Helper to format registration date
  function formatMemberSince(dateVal) {
    if (!dateVal) return 'November 2026';
    try {
      const d = new Date(dateVal);
      if (isNaN(d.getTime())) return 'November 2026';
      return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    } catch (_) {
      return 'November 2026';
    }
  }

  // Unified Notification & Display Preferences (keeps SettingsPanel & EditProfileModal keys in sync)
  const readUserPrefBool = (primaryKey, altKey, lsKey, fallback = true) => {
    try {
      const p = typeof currentUser?.preferences === 'string'
        ? JSON.parse(currentUser.preferences)
        : (currentUser?.preferences || {});
      if (p && p[primaryKey] !== undefined) return Boolean(p[primaryKey]);
      if (p && altKey && p[altKey] !== undefined) return Boolean(p[altKey]);
    } catch (_) {}
    try {
      const ls = localStorage.getItem(lsKey);
      if (ls !== null) return ls !== 'false';
    } catch (_) {}
    return fallback;
  };

  const [emailNotify, setEmailNotify] = useState(() => readUserPrefBool('email_receipts', 'notifEmailReceipts', 'bbdrts_email_receipts', true));
  const [calamityAlerts, setCalamityAlerts] = useState(() => readUserPrefBool('calamity_alerts', 'notifSmsAlerts', 'bbdrts_calamity_alerts', true));
  const [milestoneAlerts, setMilestoneAlerts] = useState(() => readUserPrefBool('milestone_updates', 'notifMilestones', 'bbdrts_milestone_updates', true));
  const [proofAlerts, setProofAlerts] = useState(() => readUserPrefBool('disbursement_proofs', 'notifReliefProof', 'bbdrts_disbursement_proofs', true));
  const [glassFx, setGlassFx] = useState(() => {
    try { return localStorage.getItem('bbdrts_glass_fx') !== 'false'; } catch (_) { return true; }
  });

  useEffect(() => {
    setEmailNotify(readUserPrefBool('email_receipts', 'notifEmailReceipts', 'bbdrts_email_receipts', true));
    setCalamityAlerts(readUserPrefBool('calamity_alerts', 'notifSmsAlerts', 'bbdrts_calamity_alerts', true));
    setMilestoneAlerts(readUserPrefBool('milestone_updates', 'notifMilestones', 'bbdrts_milestone_updates', true));
    setProofAlerts(readUserPrefBool('disbursement_proofs', 'notifReliefProof', 'bbdrts_disbursement_proofs', true));
  }, [currentUser?.id, currentUser?.preferences]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-glass-fx', glassFx ? 'true' : 'false');
    }
  }, [glassFx]);

  // Anonymous default preference
  const getIsAnonymousFromUser = (user) => {
    if (!user) return false;
    if (user.is_anonymous !== undefined) return Boolean(user.is_anonymous);
    if (user.preferences) {
      try {
        const p = typeof user.preferences === 'string' ? JSON.parse(user.preferences) : user.preferences;
        if (p?.is_anonymous !== undefined) return Boolean(p.is_anonymous);
        if (p?.anonymous !== undefined) return Boolean(p.anonymous);
      } catch (_) {}
    }
    if (typeof window !== 'undefined') {
      const userKey = `bbdrts_anon_default_${user.id || user.email}`;
      const userScoped = localStorage.getItem(userKey);
      if (userScoped !== null) return userScoped === 'true';
    }
    return false;
  };

  const getShowBadgeFromUser = (user) => {
    if (!user) return true;
    if (user.show_badge !== undefined) return Boolean(user.show_badge);
    if (user.hide_badge !== undefined) return !user.hide_badge;
    if (user.preferences) {
      try {
        const p = typeof user.preferences === 'string' ? JSON.parse(user.preferences) : user.preferences;
        if (p?.show_badge !== undefined) return Boolean(p.show_badge);
        if (p?.hide_badge !== undefined) return !p.hide_badge;
      } catch (_) {}
    }
    if (typeof window !== 'undefined') {
      const userKey = `bbdrts_show_badge_${user.id || user.email}`;
      const userScoped = localStorage.getItem(userKey);
      if (userScoped !== null) return userScoped === 'true';
    }
    return true;
  };

  const [anonDefault, setAnonDefault] = useState(() => getIsAnonymousFromUser(currentUser));
  const [showBadge, setShowBadge] = useState(() => getShowBadgeFromUser(currentUser));

  useEffect(() => {
    const isAnon = getIsAnonymousFromUser(currentUser);
    setAnonDefault(isAnon);
    const badgeVis = getShowBadgeFromUser(currentUser);
    setShowBadge(badgeVis);
  }, [currentUser?.id, currentUser?.is_anonymous, currentUser?.show_badge, currentUser?.hide_badge, currentUser?.preferences]);

  const handleToggleAnonymous = async () => {
    const nextVal = !anonDefault;
    setAnonDefault(nextVal);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bbdrts_anon_default', String(nextVal));
      if (currentUser?.id || currentUser?.email) {
        localStorage.setItem(`bbdrts_anon_default_${currentUser.id || currentUser.email}`, String(nextVal));
      }
    }

    if (currentUser) {
      let currentPrefs = {};
      try {
        currentPrefs = typeof currentUser.preferences === 'string'
          ? JSON.parse(currentUser.preferences)
          : (currentUser.preferences || {});
      } catch (_) {}

      const updatedPrefs = { ...currentPrefs, is_anonymous: nextVal, anonymous: nextVal };
      const updatedUser = { ...currentUser, is_anonymous: nextVal, preferences: updatedPrefs };

      if (onProfileUpdated) onProfileUpdated(updatedUser);

      const token = localStorage.getItem('bbdrts_token') || localStorage.getItem('token');
      if (token) {
        try {
          await fetch(`${API_URL}/api/auth/profile`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ preferences: updatedPrefs, is_anonymous: nextVal })
          });
        } catch (err) {
          console.warn('Failed to sync anonymity preference:', err);
        }
      }
    }

    showSuccess(
      nextVal
        ? 'Anonymous Donor Mode active. Your identity will be hidden on public donation walls.'
        : 'Public Donor Profile active. Your name will appear on verified donation receipts.',
      nextVal ? 'Anonymous Mode Enabled' : 'Public Profile Enabled'
    );
  };

  const handleToggleBadgeVisibility = async () => {
    const nextVal = !showBadge;
    setShowBadge(nextVal);
    if (typeof window !== 'undefined') {
      localStorage.setItem('bbdrts_show_badge', String(nextVal));
      if (currentUser?.id || currentUser?.email) {
        localStorage.setItem(`bbdrts_show_badge_${currentUser.id || currentUser.email}`, String(nextVal));
      }
    }

    if (currentUser) {
      let currentPrefs = {};
      try {
        currentPrefs = typeof currentUser.preferences === 'string'
          ? JSON.parse(currentUser.preferences)
          : (currentUser.preferences || {});
      } catch (_) {}

      const updatedPrefs = { ...currentPrefs, show_badge: nextVal, hide_badge: !nextVal };
      const updatedUser = { ...currentUser, show_badge: nextVal, hide_badge: !nextVal, preferences: updatedPrefs };

      if (onProfileUpdated) onProfileUpdated(updatedUser);

      const token = localStorage.getItem('bbdrts_token') || localStorage.getItem('token');
      if (token) {
        try {
          await fetch(`${API_URL}/api/auth/profile`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ preferences: updatedPrefs, show_badge: nextVal })
          });
        } catch (err) {
          console.warn('Failed to sync badge visibility:', err);
        }
      }
    }

    showSuccess(
      nextVal
        ? 'Recognition Badge is visible next to your name on public relief records.'
        : 'Recognition Badge hidden. Your name remains visible without the badge medal.',
      nextVal ? 'Badge Visible' : 'Badge Hidden'
    );
  };

  // Sync preference toggle to backend & storage (supports optional paired EditProfileModal alias key)
  const handleTogglePreference = async (key, val, successMessage, aliasKey = null) => {
    try {
      localStorage.setItem(`bbdrts_${key}`, String(val));
      if (key === 'glass_fx' && typeof document !== 'undefined') {
        document.documentElement.setAttribute('data-glass-fx', val ? 'true' : 'false');
      }
    } catch (_) {}

    let currentPrefs = {};
    try {
      currentPrefs = typeof currentUser?.preferences === 'string'
        ? JSON.parse(currentUser.preferences)
        : (currentUser?.preferences || {});
    } catch (_) {}

    const updatedPrefs = {
      ...currentPrefs,
      [key]: val,
      ...(aliasKey ? { [aliasKey]: val } : {})
    };
    const updatedUser = { ...currentUser, preferences: updatedPrefs };
    if (onProfileUpdated) onProfileUpdated(updatedUser);

    const token = localStorage.getItem('bbdrts_token') || localStorage.getItem('token');
    if (token) {
      try {
        await fetch(`${API_URL}/api/auth/profile`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ preferences: updatedPrefs })
        });
      } catch (err) {
        console.warn('Failed to sync preference:', err);
      }
    }
    if (successMessage) showSuccess(successMessage);
  };

  const handleResetWorkspacePreferences = () => {
    if (setTheme) setTheme('dark');
    if (setAccentTheme) setAccentTheme('emerald');
    if (setInterfaceMode) setInterfaceMode('standard');
    if (setTextSize) setTextSize('normal');
    if (setLanguage) setLanguage('en');
    if (setReducedMotion) setReducedMotion(false);
    if (setHighContrast) setHighContrast(false);
    if (setLowBandwidthMode) setLowBandwidthMode(false);
    setGlassFx(true);
    try {
      localStorage.setItem('bbdrts_glass_fx', 'true');
      document.documentElement.setAttribute('data-glass-fx', 'true');
    } catch (_) {}
    showSuccess('Appearance, language, and accessibility preferences restored to defaults.', 'Preferences Reset');
  };

  // Typography Scale Options (3-tier parity with Workspace Personalization Live Preview)
  const TEXT_SIZE_OPTIONS = [
    { id: 'compact', name: 'Compact', scale: '90%', icon: 'density_small', desc: 'Higher density for large tables and records.' },
    { id: 'normal', name: 'Standard', scale: '100%', icon: 'density_medium', desc: 'Balanced hierarchy for everyday usage.' },
    { id: 'large', name: 'Large', scale: '110%', icon: 'density_large', desc: 'Enhanced size for relaxed reading comfort.' }
  ];

  const activeTextSize = textSize || 'normal';

  const handleSelectTextSize = (sizeId) => {
    if (setTextSize) {
      setTextSize(sizeId);
    }
  };

  // Password Change State & Handler
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [newPasswordFocused, setNewPasswordFocused] = useState(false);

  // Password Strength Evaluator (Exact 1:1 match with AuthView Sign Up)
  const getPasswordStrength = (pwd) => {
    if (!pwd) return { score: 0, label: 'None', color: '#64748b', percent: 0 };
    let score = 0;
    if (pwd.length >= 8) score += 1;
    if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) score += 1;
    if (/\d/.test(pwd)) score += 1;
    if (/[!@#$%^&*(),.?":{}|<>]/.test(pwd)) score += 1;

    switch (score) {
      case 1:
        return { score: 1, label: 'Weak', color: '#ef4444', percent: 25 };
      case 2:
        return { score: 2, label: 'Fair', color: '#f59e0b', percent: 50 };
      case 3:
        return { score: 3, label: 'Good', color: '#38bdf8', percent: 75 };
      case 4:
        return { score: 4, label: 'Strong', color: '#22c55e', percent: 100 };
      default:
        return { score: 0, label: 'Weak', color: '#ef4444', percent: 15 };
    }
  };

  const newPwdStrength = getPasswordStrength(newPassword);
  const newPasswordRequirements = useMemo(() => [
    { id: 'length', label: '8+ chars', full: 'At least 8 characters', met: newPassword.length >= 8 },
    { id: 'uppercase', label: 'A–Z', full: 'At least 1 uppercase letter', met: /[A-Z]/.test(newPassword) },
    { id: 'lowercase', label: 'a–z', full: 'At least 1 lowercase letter', met: /[a-z]/.test(newPassword) },
    { id: 'number', label: '0–9', full: 'At least 1 number', met: /\d/.test(newPassword) },
    { id: 'symbol', label: 'Symbol', full: 'At least 1 special symbol (@$!%*?)', met: /[!@#$%^&*(),.?":{}|<>]/.test(newPassword) }
  ], [newPassword]);
  const newPwdMetCount = useMemo(() => newPasswordRequirements.filter(r => r.met).length, [newPasswordRequirements]);
  const passwordsMatch = confirmPassword.length > 0 && newPassword === confirmPassword;
  const passwordsMismatch = confirmPassword.length > 0 && newPassword !== confirmPassword;

  const handleChangePassword = async (e, directTfaCode = null) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!currentPassword) {
      showError('Please enter your current password.', 'Validation Error');
      return;
    }
    if (newPwdMetCount < 5) {
      showError('New password must meet all 5 requirements (8+ chars, uppercase, lowercase, number, and special symbol).', 'Password Requirements');
      return;
    }
    if (newPassword !== confirmPassword) {
      showError('New passwords do not match.', 'Password Mismatch');
      return;
    }

    const codeToUse = typeof directTfaCode === 'string' ? directTfaCode.trim() : passwordTfaCode.trim();
    if (tfaStatus.enabled && !showPasswordTfaModal && codeToUse.length < 6) {
      setPasswordTfaCode('');
      setShowPasswordTfaModal(true);
      return;
    }

    setSavingPassword(true);
    try {
      const token = localStorage.getItem('bbdrts_token') || localStorage.getItem('token');
      if (!token) {
        showError('Session expired. Please log in again.', 'Unauthorized');
        setSavingPassword(false);
        return;
      }

      if (tfaStatus.enabled && codeToUse.length < 6) {
        showError('Please enter your 6-digit authenticator code to change your password.', '2FA Required');
        setSavingPassword(false);
        return;
      }

      const res = await fetch(`${API_URL}/api/auth/change-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          ...(tfaStatus.enabled ? { twoFactorCode: codeToUse } : {})
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to change password.');

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordTfaCode('');
      setShowPasswordTfaModal(false);
      showSuccess('Your password has been securely updated.', 'Password Updated');
    } catch (err) {
      showError(err.message || 'Failed to update password.', 'Error');
    } finally {
      setSavingPassword(false);
    }
  };

  // ── Account Security (2FA, Active Sessions, Email Change) State & Handlers ──
  const securityCacheKey = buildSecurityCacheKey(currentUser);
  const initialSecurityCache = readCachedSecurityState(securityCacheKey, currentUser);

  const [tfaStatus, setTfaStatus] = useState(() => initialSecurityCache.tfaStatus);
  const [tfaLoading, setTfaLoading] = useState(false);
  const [showTfaSetupModal, setShowTfaSetupModal] = useState(false);
  const [tfaWizardStep, setTfaWizardStep] = useState(1); // 1 = Scan QR, 2 = Backup Codes, 3 = Confirm 6-Digit
  const [showTfaDisableModal, setShowTfaDisableModal] = useState(false);
  const [tfaDisableStep, setTfaDisableStep] = useState(1); // 1 = Password, 2 = 2FA Code
  const [tfaSetupData, setTfaSetupData] = useState(null); // { secret, otpauth, qrCode, recoveryCodes }
  const [tfaVerificationCode, setTfaVerificationCode] = useState('');
  const [tfaDisablePassword, setTfaDisablePassword] = useState('');
  const [tfaDisableCode, setTfaDisableCode] = useState('');
  const [tfaDisableUseBackup, setTfaDisableUseBackup] = useState(false);
  const [tfaSubmitting, setTfaSubmitting] = useState(false);
  const [copiedCodes, setCopiedCodes] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);

  // Active Sessions State
  const [activeSessions, setActiveSessions] = useState(() => initialSecurityCache.activeSessions);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [revokingSessionId, setRevokingSessionId] = useState(null);
  const [revokingAllOthers, setRevokingAllOthers] = useState(false);

  // Email Change & Password 2FA Step Modal State
  const [showPasswordTfaModal, setShowPasswordTfaModal] = useState(false);
  const [showEmailChangeModal, setShowEmailChangeModal] = useState(false);
  const [emailChangeStep, setEmailChangeStep] = useState(1); // 1 = Email & Password, 2 = 2FA Code
  const [passwordTfaCode, setPasswordTfaCode] = useState('');
  const [newEmailInput, setNewEmailInput] = useState('');
  const [emailChangePassword, setEmailChangePassword] = useState('');
  const [emailChangeTfaCode, setEmailChangeTfaCode] = useState('');
  const [emailChangeSubmitting, setEmailChangeSubmitting] = useState(false);
  const [emailChangeSuccess, setEmailChangeSuccess] = useState(false);

  // Account Deletion State & Handlers
  const [showDeleteAccountModal, setShowDeleteAccountModal] = useState(false);
  const [deleteWizardStep, setDeleteWizardStep] = useState(1); // 1 = Warning, 2 = Phrase & Password, 3 = 2FA Code
  const [deleteConfirmationPhrase, setDeleteConfirmationPhrase] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [delete2faCode, setDelete2faCode] = useState('');
  const [deleteReason, setDeleteReason] = useState('Personal reasons / switching email');
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);
  const [cancellingDeletion, setCancellingDeletion] = useState(false);

  // 2FA Backup Code Regeneration State
  const [showRegenCodesModal, setShowRegenCodesModal] = useState(false);
  const [regenStep, setRegenStep] = useState(1); // 1 = Password, 2 = 2FA Code
  const [regenPassword, setRegenPassword] = useState('');
  const [regenTfaCode, setRegenTfaCode] = useState('');
  const [regenNewCodes, setRegenNewCodes] = useState([]);
  const [regenSubmitting, setRegenSubmitting] = useState(false);
  const [copiedRegenCodes, setCopiedRegenCodes] = useState(false);

  // Security Activity Log, Pending Email Change, Trusted Devices, RA 10173 Data Export & Live System Health
  const [securityEvents, setSecurityEvents] = useState(() => initialSecurityCache.securityEvents);
  const [securityEventsLoading, setSecurityEventsLoading] = useState(false);
  const [showAllSecurityEvents, setShowAllSecurityEvents] = useState(false);
  const [pendingEmailChange, setPendingEmailChange] = useState(() => initialSecurityCache.pendingEmailChange);

  const syncProfileTfaFlag = (enabled) => {
    if (
      onProfileUpdated &&
      currentUser &&
      Boolean(enabled) !== Boolean(currentUser.two_factor_enabled)
    ) {
      onProfileUpdated({ ...currentUser, two_factor_enabled: Boolean(enabled) });
    }
  };

  const applyTfaStatus = (nextOrUpdater, { syncUser = true } = {}) => {
    if (typeof nextOrUpdater === 'function') {
      setTfaStatus((prev) => {
        const normalized = normalizeTfaStatus(nextOrUpdater(prev), prev?.enabled);
        writeCachedSecurityPatch(securityCacheKey, { tfaStatus: normalized });
        return normalized;
      });
      return;
    }
    const normalized = normalizeTfaStatus(nextOrUpdater, tfaStatus?.enabled);
    writeCachedSecurityPatch(securityCacheKey, { tfaStatus: normalized });
    setTfaStatus(normalized);
    if (syncUser) {
      syncProfileTfaFlag(normalized.enabled);
    }
  };

  const applyActiveSessions = (nextOrUpdater) => {
    setActiveSessions((prev) => {
      const next = typeof nextOrUpdater === 'function' ? nextOrUpdater(prev) : nextOrUpdater;
      const list = Array.isArray(next) ? next : [];
      writeCachedSecurityPatch(securityCacheKey, { activeSessions: list });
      return list;
    });
  };

  const applySecurityEvents = (next) => {
    const list = Array.isArray(next) ? next : [];
    setSecurityEvents(list);
    writeCachedSecurityPatch(securityCacheKey, { securityEvents: list });
  };

  const applyPendingEmailChange = (next) => {
    const val = next || null;
    setPendingEmailChange(val);
    writeCachedSecurityPatch(securityCacheKey, { pendingEmailChange: val });
  };
  const [cancellingPendingEmail, setCancellingPendingEmail] = useState(false);
  const [revokingTrustedDevices, setRevokingTrustedDevices] = useState(false);
  const [exportingData, setExportingData] = useState(false);
  const [systemHealth, setSystemHealth] = useState(null);
  const [relayerStatus, setRelayerStatus] = useState(null);
  const [healthLoading, setHealthLoading] = useState(false);

  // Lock background scrolling strictly on <html> (never <body>) so sticky .ref-sidebar never breaks
  useEffect(() => {
    const isAnyModalOpen = Boolean(
      showTfaSetupModal ||
      showTfaDisableModal ||
      showRegenCodesModal ||
      showPasswordTfaModal ||
      showEmailChangeModal ||
      showDeleteAccountModal ||
      showAddQrModal ||
      previewQrModal
    );
    if (isAnyModalOpen) {
      const prevOverflow = document.documentElement.style.overflow;
      document.documentElement.style.overflow = 'hidden';
      return () => {
        document.documentElement.style.overflow = prevOverflow;
      };
    }
  }, [showTfaSetupModal, showTfaDisableModal, showRegenCodesModal, showPasswordTfaModal, showEmailChangeModal, showDeleteAccountModal, showAddQrModal, previewQrModal]);

  const loadSystemHealth = async () => {
    setHealthLoading(true);
    try {
      const [hRes, rRes] = await Promise.allSettled([
        fetch(`${API_URL}/api/health`),
        fetch(`${API_URL}/api/blockchain/relayer-status`)
      ]);
      if (hRes.status === 'fulfilled' && hRes.value.ok) {
        setSystemHealth(await hRes.value.json());
      } else {
        setSystemHealth({ status: 'degraded' });
      }
      if (rRes.status === 'fulfilled' && rRes.value.ok) {
        setRelayerStatus(await rRes.value.json());
      } else {
        setRelayerStatus({ online: false });
      }
    } catch (_) {
      setSystemHealth({ status: 'degraded' });
    } finally {
      setHealthLoading(false);
    }
  };

  const loadSecurityData = async () => {
    const token = localStorage.getItem('bbdrts_token') || localStorage.getItem('token');
    if (!token) return;

    const authHeaders = { Authorization: `Bearer ${token}` };

    // Load 2FA status, active sessions, security activity log, and pending email change in parallel
    setTfaLoading(true);
    setSessionsLoading(true);
    setSecurityEventsLoading(true);

    await Promise.allSettled([
      fetch(`${API_URL}/api/auth/2fa/status`, { headers: authHeaders })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => { if (data) applyTfaStatus(data); })
        .finally(() => setTfaLoading(false)),

      fetch(`${API_URL}/api/auth/sessions`, { headers: authHeaders })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => { if (data) applyActiveSessions(data.sessions || []); })
        .finally(() => setSessionsLoading(false)),

      fetch(`${API_URL}/api/auth/security-activity`, { headers: authHeaders })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => { if (data) applySecurityEvents(data.events || []); })
        .finally(() => setSecurityEventsLoading(false)),

      fetch(`${API_URL}/api/auth/pending-email-change`, { headers: authHeaders })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => { if (data) applyPendingEmailChange(data.pending || null); })
    ]);
  };

  const handleDownloadBackupCodesTxt = (codes = []) => {
    if (!codes.length) return;
    const text = [
      'BBDRTS — Two-Factor Authentication Recovery Codes',
      `Account: ${currentUser?.email || ''}`,
      `Generated: ${new Date().toLocaleString('en-US', { timeZone: 'Asia/Manila' })} (Asia/Manila)`,
      '',
      'Each recovery code can only be used once. Store this file offline in a secure place.',
      '',
      ...codes.map((c, idx) => `${idx + 1}. ${c}`)
    ].join('\n');
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `BBDRTS-2FA-Recovery-Codes-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRegenerateBackupCodes = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!regenPassword) {
      showError('Please enter your current password.', 'Password Required');
      return;
    }
    const cleanCode = String(regenTfaCode || '').replace(/\D/g, '');
    if (cleanCode.length !== 6) {
      showError('Please enter the 6-digit code from your authenticator app.', '2FA Code Required');
      return;
    }
    const token = localStorage.getItem('bbdrts_token') || localStorage.getItem('token');
    try {
      setRegenSubmitting(true);
      const res = await fetch(`${API_URL}/api/auth/2fa/regenerate-codes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ currentPassword: regenPassword, code: cleanCode })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to regenerate backup codes.');
      setRegenNewCodes(data.recoveryCodes || []);
      applyTfaStatus((prev) => ({
        ...prev,
        enabled: true,
        remainingBackupCodes: data.remainingBackupCodes ?? 8,
        totalBackupCodes: data.totalBackupCodes ?? 8
      }));
      showSuccess('8 fresh recovery codes generated. Previous unused codes are now invalidated.', 'Backup Codes Rotated');
    } catch (err) {
      showError(err.message, 'Regeneration Failed');
    } finally {
      setRegenSubmitting(false);
    }
  };

  const handleCancelPendingEmailChange = async () => {
    const token = localStorage.getItem('bbdrts_token') || localStorage.getItem('token');
    try {
      setCancellingPendingEmail(true);
      const res = await fetch(`${API_URL}/api/auth/cancel-pending-email-change`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to cancel pending email change.');
      applyPendingEmailChange(null);
      showSuccess(data.message || 'Pending email change cancelled.', 'Cancelled');
    } catch (err) {
      showError(err.message, 'Cancel Failed');
    } finally {
      setCancellingPendingEmail(false);
    }
  };

  const handleRevokeAllTrustedDevices = async () => {
    const token = localStorage.getItem('bbdrts_token') || localStorage.getItem('token');
    try {
      setRevokingTrustedDevices(true);
      const res = await fetch(`${API_URL}/api/auth/trusted-devices/revoke-all`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to revoke trusted devices.');
      try {
        const cleanEmail = (currentUser?.email || '').trim().toLowerCase();
        const normRole = String(currentUser?.role || 'donor').toLowerCase();
        localStorage.removeItem(`bbdrts_trusted_device_${normRole}_${cleanEmail}`);
        localStorage.removeItem(`bbdrts_trusted_device_${cleanEmail}`);
      } catch (_) {}
      showSuccess(data.message || '30-day trusted device exemptions cleared.', 'Trusted Devices Cleared');
    } catch (err) {
      showError(err.message, 'Action Failed');
    } finally {
      setRevokingTrustedDevices(false);
    }
  };

  const handleExportMyData = async () => {
    const token = localStorage.getItem('bbdrts_token') || localStorage.getItem('token');
    if (!token) return;
    try {
      setExportingData(true);
      const res = await fetch(`${API_URL}/api/auth/export-my-data`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to export personal data.');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `BBDRTS-Personal-Data-Export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showSuccess('Your personal data archive (RA 10173) has been downloaded.', 'Data Export Ready');
    } catch (err) {
      showError(err.message, 'Export Failed');
    } finally {
      setExportingData(false);
    }
  };

  useEffect(() => {
    const cached = readCachedSecurityState(securityCacheKey, currentUser);
    setTfaStatus(cached.tfaStatus);
    setActiveSessions(cached.activeSessions);
    setSecurityEvents(cached.securityEvents);
    setPendingEmailChange(cached.pendingEmailChange);

    let active = true;
    const token = localStorage.getItem('bbdrts_token') || localStorage.getItem('token');
    if (!token) return;
    fetch(`${API_URL}/api/auth/2fa/status`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) applyTfaStatus(data);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [securityCacheKey]);

  useEffect(() => {
    if (activeTab === 'security') {
      loadSecurityData();
    } else if (activeTab === 'wallet') {
      loadSystemHealth();
    }
  }, [activeTab]);

  const handleStartTfaSetup = async () => {
    const token = localStorage.getItem('bbdrts_token') || localStorage.getItem('token');
    try {
      setTfaSubmitting(true);
      const res = await fetch(`${API_URL}/api/auth/2fa/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate 2FA credentials');
      setTfaSetupData(data);
      setTfaVerificationCode('');
      setCopiedCodes(false);
      setCopiedSecret(false);
      setTfaWizardStep(1);
      setShowTfaSetupModal(true);
    } catch (err) {
      showError(err.message, '2FA Error');
    } finally {
      setTfaSubmitting(false);
    }
  };

  const handleRequestAccountDeletion = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (deleteConfirmationPhrase.trim() !== 'DELETE MY ACCOUNT') {
      showError('Please type "DELETE MY ACCOUNT" exactly to confirm.', 'Confirmation Required');
      return;
    }
    if (!deletePassword) {
      showError('Please enter your account password to verify identity.', 'Password Required');
      return;
    }
    if (tfaStatus.enabled && (!delete2faCode || delete2faCode.length !== 6)) {
      showError('Please enter your 6-digit authenticator code.', '2FA Code Required');
      return;
    }

    const token = localStorage.getItem('bbdrts_token') || localStorage.getItem('token');
    try {
      setDeleteSubmitting(true);
      const res = await fetch(`${API_URL}/api/auth/request-account-deletion`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          confirmationPhrase: deleteConfirmationPhrase.trim(),
          password: deletePassword,
          twoFactorCode: delete2faCode.trim() || undefined,
          reason: deleteReason
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to schedule account deletion');

      showSuccess(data.message || 'Account deletion scheduled with 30-day grace period.', 'Deletion Scheduled');
      setShowDeleteAccountModal(false);
      setDeleteConfirmationPhrase('');
      setDeletePassword('');
      setDelete2faCode('');
      setDeleteWizardStep(1);

      if (onProfileUpdated) {
        onProfileUpdated({
          ...currentUser,
          deletion_scheduled_at: data.deletionScheduledAt,
          deletion_effective_at: data.deletionEffectiveAt,
          deletion_reason: deleteReason
        });
      }
    } catch (err) {
      showError(err.message, 'Deletion Error');
    } finally {
      setDeleteSubmitting(false);
    }
  };

  const handleCancelAccountDeletion = async () => {
    const token = localStorage.getItem('bbdrts_token') || localStorage.getItem('token');
    try {
      setCancellingDeletion(true);
      const res = await fetch(`${API_URL}/api/auth/cancel-account-deletion`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to cancel account deletion');

      showSuccess(data.message || 'Account restored successfully!', 'Account Restored');
      if (onProfileUpdated) {
        onProfileUpdated({
          ...currentUser,
          deletion_scheduled_at: null,
          deletion_effective_at: null,
          deletion_reason: null
        });
      }
    } catch (err) {
      showError(err.message, 'Cancel Error');
    } finally {
      setCancellingDeletion(false);
    }
  };

  const handleConfirmEnableTfa = async (e, directCode = null) => {
    if (e && e.preventDefault) e.preventDefault();
    const cleanCode = (typeof directCode === 'string' ? directCode : tfaVerificationCode).replace(/\D/g, '');
    if (cleanCode.length !== 6) {
      showError('Please enter the complete 6-digit code from your authenticator app.', 'Invalid Code');
      return;
    }
    const token = localStorage.getItem('bbdrts_token') || localStorage.getItem('token');
    try {
      setTfaSubmitting(true);
      const res = await fetch(`${API_URL}/api/auth/2fa/enable`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          secret: tfaSetupData.secret,
          code: cleanCode,
          recoveryCodes: tfaSetupData.recoveryCodes
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to enable 2FA');
      showSuccess(data.message || 'Two-Factor Authentication enabled successfully!', '2FA Active');
      setShowTfaSetupModal(false);
      const totalCodes = Array.isArray(tfaSetupData?.recoveryCodes) && tfaSetupData.recoveryCodes.length > 0
        ? tfaSetupData.recoveryCodes.length
        : 8;
      applyTfaStatus({ enabled: true, remainingBackupCodes: totalCodes, totalBackupCodes: totalCodes });
      loadSecurityData();
    } catch (err) {
      showError(err.message, 'Verification Failed');
    } finally {
      setTfaSubmitting(false);
    }
  };

  const handleConfirmDisableTfa = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!tfaDisablePassword) {
      showError('Please enter your current password to confirm.', 'Password Required');
      return;
    }
    const token = localStorage.getItem('bbdrts_token') || localStorage.getItem('token');
    try {
      setTfaSubmitting(true);
      const res = await fetch(`${API_URL}/api/auth/2fa/disable`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          password: tfaDisablePassword,
          code: tfaDisableCode.trim()
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to disable 2FA');
      showSuccess(data.message || 'Two-Factor Authentication disabled.', 'Security Updated');
      setShowTfaDisableModal(false);
      setTfaDisableStep(1);
      setTfaDisableUseBackup(false);
      setTfaDisablePassword('');
      setTfaDisableCode('');
      applyTfaStatus({ enabled: false, remainingBackupCodes: 0, totalBackupCodes: 0 });
      loadSecurityData();
    } catch (err) {
      showError(err.message, 'Failed to Disable');
    } finally {
      setTfaSubmitting(false);
    }
  };

  const handleRevokeSession = async (sessionId) => {
    const token = localStorage.getItem('bbdrts_token') || localStorage.getItem('token');
    try {
      setRevokingSessionId(sessionId);
      const res = await fetch(`${API_URL}/api/auth/sessions/revoke`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ sessionId })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to terminate session');
      showSuccess('Session terminated successfully.', 'Session Revoked');
      applyActiveSessions(prev => prev.filter(s => s.sessionId !== sessionId));
    } catch (err) {
      showError(err.message, 'Revoke Failed');
    } finally {
      setRevokingSessionId(null);
    }
  };

  const handleRevokeAllOtherSessions = async () => {
    const token = localStorage.getItem('bbdrts_token') || localStorage.getItem('token');
    try {
      setRevokingAllOthers(true);
      const cleanEmail = (currentUser?.email || '').trim().toLowerCase();
      const normRole = String(currentUser?.role || 'donor').toLowerCase();
      const currentTrustedDeviceToken =
        localStorage.getItem(`bbdrts_trusted_device_${normRole}_${cleanEmail}`) ||
        localStorage.getItem(`bbdrts_trusted_device_${cleanEmail}`) ||
        null;

      const res = await fetch(`${API_URL}/api/auth/sessions/revoke-all-others`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ currentTrustedDeviceToken })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to log out other sessions');
      showSuccess('All other sessions have been logged out and their 30-day trusted device status was reset.', 'Sessions & Device Trust Cleared');
      applyActiveSessions(prev => prev.filter(s => s.isCurrent));
    } catch (err) {
      showError(err.message, 'Action Failed');
    } finally {
      setRevokingAllOthers(false);
    }
  };

  const handleRequestEmailChange = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!newEmailInput || !emailChangePassword) {
      showError('Please enter both your new email and current password.', 'Validation Error');
      return;
    }
    if (newEmailInput.trim().toLowerCase() === (currentUser?.email || '').trim().toLowerCase()) {
      showError('The new email address cannot be the same as your current email address.', 'Invalid Email');
      return;
    }
    const token = localStorage.getItem('bbdrts_token') || localStorage.getItem('token');
    try {
      setEmailChangeSubmitting(true);
      if (tfaStatus.enabled && emailChangeTfaCode.trim().length < 6) {
        showError('Please enter your 6-digit authenticator code to change your email address.', '2FA Required');
        setEmailChangeSubmitting(false);
        return;
      }

      const res = await fetch(`${API_URL}/api/auth/request-email-change`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          newEmail: newEmailInput.trim(),
          currentPassword: emailChangePassword,
          ...(tfaStatus.enabled ? { twoFactorCode: emailChangeTfaCode.trim() } : {})
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to initiate email change');
      setEmailChangeSuccess(true);
      setEmailChangeStep(1);
      applyPendingEmailChange({ newEmail: newEmailInput.trim().toLowerCase(), expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString() });
      showSuccess(data.message || 'Verification link sent to ' + newEmailInput, 'Verification Sent');
    } catch (err) {
      showError(err.message, 'Email Change Error');
    } finally {
      setEmailChangeSubmitting(false);
    }
  };


  // ── Reusable NGO Payment QR Code Management Functions ──
  const fetchSavedQrCodes = async () => {
    const isUserOrg = currentUser?.role === 'organization' || currentUser?.role === ROLES.ORGANIZATION;
    if (!isUserOrg) return;
    try {
      setQrLoading(true);
      const token = localStorage.getItem('bbdrts_token') || localStorage.getItem('token');
      const targetOrgId = currentUser?.id;
      if (!targetOrgId) return;
      const res = await fetch(`${API_URL}/api/organization/qr-codes?org_id=${targetOrgId}`, {
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) }
      });
      if (res.ok) {
        const data = await res.json();
        setSavedQrList(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.warn('Failed to fetch saved QR codes in Settings:', err);
    } finally {
      setQrLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser && (currentUser.role === 'organization' || currentUser.role === ROLES.ORGANIZATION)) {
      fetchSavedQrCodes();
    }
  }, [currentUser?.id, currentUser?.role]);

  const handleNewQrFileUpload = async (e) => {
    const file = (typeof File !== 'undefined' && e instanceof File)
      ? e
      : (e?.target?.files?.[0] || e?.dataTransfer?.files?.[0]);
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showWarning('Please upload a valid image file (PNG, JPG, WebP).', 'Invalid File');
      return;
    }

    setIsCroppingQr(true);
    setCropFeedback('Analyzing screenshot & auto-cropping QR voucher matrix...');
    showSuccess('Analyzing screenshot & auto-cropping QR matrix...', 'Processing Image');

    try {
      const cropResult = await autoCropQrScreenshot(file);
      const { croppedUrl, wasCropped } = cropResult;
      setNewQrImage(croppedUrl);
      if (cropResult.emvRecipientName) {
        setNewQrAccountName(cropResult.emvRecipientName);
      }
      if (cropResult.emvAccountNumber) {
        setNewQrAccountNumber(formatPhoneNumber(cropResult.emvAccountNumber));
      }

      setIsOcrExtracting(true);
      setCropFeedback('Extracting recipient details from QR...');
      try {
        const { detectedName, detectedNumber, isMaskedNumber } = await extractQrVoucherText(cropResult);
        if (detectedName) setNewQrAccountName(detectedName);
        if (detectedNumber && (!isMaskedNumber || !newQrAccountNumber)) {
          setNewQrAccountNumber(isMaskedNumber ? detectedNumber : formatPhoneNumber(detectedNumber));
        }

        if (detectedName) {
          const maskNote = isMaskedNumber ? ' (last 4 digits masked on screenshot)' : '';
          setCropFeedback(`Pure QR extracted · Recipient: ${detectedName}${maskNote}`);
          showSuccess(`Pure QR extracted · Recipient detected: ${detectedName}`, 'Smart QR Processed');
        } else if (wasCropped) {
          setCropFeedback('Pure QR code extracted cleanly.');
          showSuccess('Pure QR code extracted cleanly!', 'Smart QR Cropped');
        } else {
          setCropFeedback('QR code image attached.');
        }
      } catch (_) {
        setCropFeedback('QR code image attached.');
      } finally {
        setIsOcrExtracting(false);
      }

      if (!newQrName) {
        setNewQrName(`${newQrMethod} Relief Receiving Card`);
      }
    } catch (err) {
      console.warn('Crop error:', err);
      const reader = new FileReader();
      reader.onload = (uploadEvt) => setNewQrImage(uploadEvt.target.result);
      reader.readAsDataURL(file);
    } finally {
      setIsCroppingQr(false);
    }
  };

  const handleSaveNewQrToLibrary = async (e) => {
    if (e) e.preventDefault();
    if (!newQrName || !newQrName.trim()) {
      showWarning('Please provide a name for this QR code (e.g. "Primary Disaster Relief GCash").', 'Name Required');
      return;
    }
    if (!newQrImage) {
      showWarning('Please upload a QR code image or voucher screenshot.', 'Image Required');
      return;
    }

    try {
      const token = localStorage.getItem('bbdrts_token') || localStorage.getItem('token');
      const targetOrgId = (currentUser?.role === 'organization' || currentUser?.role === ROLES.ORGANIZATION)
        ? (currentUser?.id || 8)
        : 8;
      const res = await fetch(`${API_URL}/api/organization/qr-codes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          org_id: targetOrgId,
          custom_name: newQrName.trim(),
          payment_method: newQrMethod,
          account_name: newQrAccountName.trim(),
          account_number: newQrAccountNumber.trim(),
          qr_image_url: newQrImage,
          is_default: newQrIsDefault ? 1 : 0
        })
      });

      const data = await res.json();
      if (!res.ok) {
        showError(data.error || 'Failed to save QR code to library.', 'Save Failed');
        return;
      }

      showSuccess(data.message || `QR Code "${newQrName}" added to reusable library!`, 'QR Code Saved');
      setShowAddQrModal(false);
      setNewQrName('');
      setNewQrAccountName('');
      setNewQrAccountNumber('');
      setNewQrImage('');
      setCropFeedback('');
      fetchSavedQrCodes();
      if (newQrIsDefault && typeof onProfileUpdated === 'function') {
        onProfileUpdated();
      }
    } catch (err) {
      showError(err.message, 'Save Error');
    }
  };

  const handleToggleDefaultQr = async (qr) => {
    try {
      const token = localStorage.getItem('bbdrts_token') || localStorage.getItem('token');
      const targetOrgId = (currentUser?.role === 'organization' || currentUser?.role === ROLES.ORGANIZATION)
        ? (currentUser?.id || 8)
        : 8;
      const res = await fetch(`${API_URL}/api/organization/qr-codes/${qr.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          org_id: targetOrgId,
          is_default: 1,
          payment_method: qr.payment_method
        })
      });
      if (res.ok) {
        showSuccess(`"${qr.custom_name}" is now the active default ${qr.payment_method} payout channel!`, 'Default Assigned');
        fetchSavedQrCodes();
        notifyLocalMutation(['campaigns', 'organizations']);
        if (typeof onProfileUpdated === 'function') {
          onProfileUpdated();
        }
      }
    } catch (err) {
      showError(err.message, 'Update Failed');
    }
  };

  const handleDeleteQrFromLibrary = async (qrId, customName, e) => {
    if (e) e.stopPropagation();
    if (!window.confirm(`Are you sure you want to delete "${customName}" from your reusable library?`)) {
      return;
    }

    try {
      const token = localStorage.getItem('bbdrts_token') || localStorage.getItem('token');
      const targetOrgId = (currentUser?.role === 'organization' || currentUser?.role === ROLES.ORGANIZATION)
        ? (currentUser?.id || 8)
        : 8;
      const res = await fetch(`${API_URL}/api/organization/qr-codes/${qrId}?org_id=${targetOrgId}`, {
        method: 'DELETE',
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) }
      });
      if (res.ok) {
        showSuccess(`QR Code "${customName}" removed from library.`, 'Deleted');
        fetchSavedQrCodes();
      }
    } catch (err) {
      showError(err.message, 'Delete Failed');
    }
  };

  const handleMassApplyQrDefaults = async (mode = 'replace_all', specificQr = null) => {
    if (mode === 'replace_all') {
      const label = specificQr
        ? `Replace the ${specificQr.payment_method} QR code on ALL of your campaigns with "${specificQr.custom_name}"?`
        : 'Replace the QR codes on ALL of your existing campaigns with your active default QR codes?';
      if (!window.confirm(label)) return;
    }
    try {
      setIsApplyingQrToCamps(true);
      const token = localStorage.getItem('bbdrts_token') || localStorage.getItem('token');
      const targetOrgId = (currentUser?.role === 'organization' || currentUser?.role === ROLES.ORGANIZATION)
        ? (currentUser?.id || 8)
        : 8;
      const payload = {
        org_id: targetOrgId,
        mode,
        ...(specificQr ? { qr_id: specificQr.id, payment_method: specificQr.payment_method } : {})
      };
      const res = await fetch(`${API_URL}/api/organization/qr-codes/apply-to-campaigns`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) {
        showSuccess(
          data.message || (mode === 'replace_all' ? 'Replaced QR codes across all campaigns!' : 'Applied defaults to campaigns with missing QR codes!'),
          mode === 'replace_all' ? 'Mass Replace Complete' : 'Mass Apply Complete'
        );
        notifyLocalMutation(['campaigns', 'organizations']);
        if (typeof onProfileUpdated === 'function') {
          onProfileUpdated();
        }
      } else {
        showError(data.error || 'Failed to update campaign QR codes.', 'Error');
      }
    } catch (err) {
      showError(err.message, 'Mass Replace Failed');
    } finally {
      setIsApplyingQrToCamps(false);
    }
  };

  if (!currentUser) return null;

  const roleMeta = ROLE_META[currentUser.role] || ROLE_META[ROLES.PUBLIC];
  const isOrg = currentUser?.role === ROLES.ORGANIZATION || currentUser?.role === 'organization';
  const isAdmin = currentUser?.role === ROLES.ADMIN || currentUser?.role === 'admin';

  let displayName = isOrg
    ? (currentUser?.org_name || currentUser?.organization_name || currentUser?.name || 'Relief Organization')
    : (currentUser?.display_name || currentUser?.name || currentUser?.legal_name || currentUser?.email || 'Valued Donor');
  if (isOrg) {
    if (currentUser?.email?.toLowerCase().includes('relieflink') || displayName.toLowerCase().includes('relieflink')) {
      displayName = 'ReliefLink PH';
    } else if (currentUser?.email?.toLowerCase().includes('redcross') || displayName.toLowerCase().includes('redcross') || displayName.toLowerCase().includes('red cross')) {
      displayName = 'Philippine Red Cross';
    } else if (currentUser?.email?.toLowerCase().includes('ccs') || displayName.toLowerCase().includes('ccs')) {
      displayName = 'College of Computer Studies (CCS)';
    }
  } else {
    if (displayName.includes('@')) {
      const handle = displayName.split('@')[0];
      if (handle.toLowerCase() === 'gestermacaldo') {
        displayName = 'Gester Macaldo';
      } else {
        displayName = handle.charAt(0).toUpperCase() + handle.slice(1);
      }
    }
  }

  const userInitials = displayName ? displayName.split(' ').filter(Boolean).map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'US';
  const systemId = currentUser?.system_id || `BBDRTS-${isOrg ? 'NGO' : isAdmin ? 'ADMIN' : 'DONOR'}-2026-${String(currentUser?.id || 1).padStart(5, '0')}`;

  const userPrefs = (() => {
    if (!currentUser?.preferences) return {};
    try {
      return typeof currentUser.preferences === 'string' ? JSON.parse(currentUser.preferences) : (currentUser.preferences || {});
    } catch (_) {
      return {};
    }
  })();

  const donorTierInfo = (!isOrg && !isAdmin) ? getDonorTier(totalDonatedEth, totalDonatedPhp) : null;

  const savedSocialLinks = (() => {
    if (Array.isArray(userPrefs.socialLinks) && userPrefs.socialLinks.length > 0) {
      return userPrefs.socialLinks.filter((l) => l && String(l.url || '').trim());
    }
    const fallback = [];
    const w = (isOrg ? ngoWebsite : '') || userPrefs.website || currentUser?.website || '';
    const s = (isOrg ? ngoSocialLink : '') || userPrefs.socialLink || '';
    if (String(w).trim()) fallback.push({ platform: 'website', url: String(w).trim() });
    if (String(s).trim() && String(s).trim() !== String(w).trim()) fallback.push({ platform: 'other', url: String(s).trim() });
    return fallback;
  })();

  const optionalFields = !isOrg
    ? [
        { key: 'occupation', label: 'Occupation', value: userPrefs.occupation || '' },
        { key: 'causes', label: 'Preferred Causes', value: userPrefs.preferredCauses || '' },
        { key: 'links', label: 'Links & Socials', value: savedSocialLinks.length > 0 ? `${savedSocialLinks.length}` : '', links: savedSocialLinks },
        { key: 'emergency', label: 'Emergency Contact', value: userPrefs.emergencyContact || '' },
      ]
    : [
        { key: 'links', label: 'Websites & Socials', value: savedSocialLinks.length > 0 ? `${savedSocialLinks.length}` : '', links: savedSocialLinks },
        { key: 'focus', label: 'Disaster Focus', value: ngoFocusAreas || userPrefs.focusAreas || '' },
        { key: 'landmark', label: 'HQ Landmark', value: ngoLandmark || userPrefs.hqLandmark || '' },
        { key: 'mission', label: 'Mission Statement', value: ngoMission || userPrefs.missionStatement || '' },
      ];
  const filledOptionalFields = optionalFields.filter((f) => Boolean(String(f.value || '').trim()));
  const emptyOptionalFields = optionalFields.filter((f) => !String(f.value || '').trim());

  const handleCopySystemId = () => {
    try {
      navigator.clipboard.writeText(systemId);
      showSuccess('Account ID copied to clipboard.', 'Copied');
    } catch (_) {}
  };

  const handleCopyContract = () => {
    try {
      navigator.clipboard.writeText(contractAddress);
      showSuccess('Public audit contract address copied.', 'Copied');
    } catch (_) {}
  };

  return (
    <div className="bbdrts-settings-root">

      {/* ── Header Bar (Exact .admin-page-header Alignment Across All Portal Pages) ── */}
      <div className="admin-page-header" style={{ marginBottom: 0 }}>
        <div className="admin-page-title-wrap">
          <h2 className="admin-page-title">
            <span className="material-symbols-outlined icon" style={{ color: 'var(--text-primary)' }}>settings</span>
            <span>{pageTitle || 'Profile & Settings'}</span>
            <PageGuideButton guideKey="shared.settings" />
          </h2>
          <p className="admin-page-sub">
            Manage your profile identity, workspace preferences, account security, and blockchain audit ledger.
          </p>
        </div>

        <div className="admin-page-header-actions">
          <button
            type="button"
            className="vs-primary-btn"
            onClick={() => setEditModalOpen(true)}
            title="Edit your display name, contact information, location, bio, and avatar"
          >
            <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>edit</span>
            <span>Edit Profile</span>
          </button>
        </div>
      </div>

      {/* ── Vercel Horizontal Underline Navigation Tabs ── */}
      <nav className="vs-tabs" role="tablist" aria-label="Settings sections">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'profile'}
          className={`vs-tab ${activeTab === 'profile' ? 'active' : ''}`}
          onClick={() => setActiveTab('profile')}
        >
          <span>Profile</span>
        </button>

        {(isOrg || showNgoInputs) && (
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'qr_library'}
            className={`vs-tab ${activeTab === 'qr_library' ? 'active' : ''}`}
            onClick={() => setActiveTab('qr_library')}
          >
            <span>QR &amp; Payout Rails</span>
            {savedQrList.length > 0 && (
              <span className="vs-tab-count">{savedQrList.length}</span>
            )}
          </button>
        )}

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'preferences'}
          className={`vs-tab ${activeTab === 'preferences' ? 'active' : ''}`}
          onClick={() => setActiveTab('preferences')}
        >
          <span>Preferences</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'security'}
          className={`vs-tab ${activeTab === 'security' ? 'active' : ''}`}
          onClick={() => setActiveTab('security')}
        >
          <span>Security</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'wallet'}
          className={`vs-tab ${activeTab === 'wallet' ? 'active' : ''}`}
          onClick={() => setActiveTab('wallet')}
        >
          <span>Ledger &amp; System</span>
        </button>
      </nav>

      <div className="vs-content" key={activeTab}>
      {/* ══════════════════════════════════════════════════════════════════
          TAB 1: PROFILE & IDENTITY
          ══════════════════════════════════════════════════════════════════ */}
      {activeTab === 'profile' && (
        <div className="bbdrts-settings-pane vs-pane">

          {/* Full-Width Borderless Identity Strip */}
          <div className="vs-identity-band">
            <div className="vs-identity-left">
              <button
                type="button"
                className="vs-avatar-btn"
                onClick={() => setEditModalOpen(true)}
                title="Change profile photo"
              >
                <div className="vs-avatar">
                  {currentUser?.avatar_url && (currentUser.avatar_url.startsWith('data:') || currentUser.avatar_url.startsWith('http')) ? (
                    <img src={currentUser.avatar_url} alt="Profile Avatar" />
                  ) : currentUser?.avatar_url && currentUser.avatar_url.length < 30 ? (
                    <span className="material-symbols-outlined" style={{ fontSize: '26px', color: 'var(--ui-accent, #10b981)' }}>{currentUser.avatar_url}</span>
                  ) : (
                    userInitials
                  )}
                </div>
                <span className="vs-avatar-hover">
                  <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>photo_camera</span>
                </span>
              </button>

              <div className="vs-identity-info">
                <div className="vs-identity-name-row">
                  <h3 className="vs-identity-name">{displayName}</h3>
                  <span
                    className="material-symbols-outlined vs-verified-check"
                    title={isOrg ? 'Accredited NGO' : isAdmin ? 'Verified Admin' : 'Verified Donor'}
                  >
                    verified
                  </span>
                </div>
                <div className="vs-identity-meta">
                  <span>{currentUser.email || `${displayName.toLowerCase().replace(/\s+/g, '')}@bbdrts.org`}</span>
                  <span className="vs-dot-sep">·</span>
                  <span>Member since {formatMemberSince(currentUser?.created_at || currentUser?.Created_At)}</span>
                  <span className="vs-dot-sep">·</span>
                  <button
                    type="button"
                    className="vs-id-copy-btn"
                    onClick={handleCopySystemId}
                    title="Copy Account ID"
                  >
                    <span>{systemId}</span>
                    <span className="material-symbols-outlined" style={{ fontSize: '12px' }}>content_copy</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="vs-identity-pills">
              <button
                type="button"
                className="vs-status-pill"
                onClick={() => setActiveTab('wallet')}
              >
                <span className="vs-live-dot" />
                <span>Sepolia Active</span>
              </button>
              <button
                type="button"
                className="vs-status-pill"
                onClick={() => setActiveTab('security')}
              >
                <span className={`vs-live-dot ${tfaStatus?.enabled ? '' : 'is-off'}`} />
                <span>{tfaStatus?.enabled ? '2FA Enabled' : '2FA Off'}</span>
              </button>
            </div>
          </div>

          {/* Balanced 2-Column Vercel Grid (Primary Details Left · Standing & Quick Overview Right) */}
          <div className="vs-profile-grid">
            {/* LEFT COLUMN: Unified Public Profile Card */}
            <div className="vs-card">
              <div className="vs-card-head">
                <div>
                  <h4 className="vs-card-title">Public Profile</h4>
                  <p className="vs-card-desc">
                    Displayed on verified donation receipts and appreciation certificates.
                  </p>
                </div>
              </div>

              <div className="vs-kv-list">
                <div className="vs-kv-row">
                  <span className="vs-kv-key">Display Name</span>
                  <span className="vs-kv-val">{displayName}</span>
                </div>

                <div className="vs-kv-row">
                  <span className="vs-kv-key">Email Address</span>
                  <span className="vs-kv-val vs-inline-status">
                    <span>{currentUser.email || '—'}</span>
                    <button
                      type="button"
                      className="vs-add-link"
                      onClick={() => {
                        setNewEmailInput('');
                        setEmailChangePassword('');
                        setEmailChangeTfaCode('');
                        setEmailChangeSuccess(false);
                        setEmailChangeStep(1);
                        setShowEmailChangeModal(true);
                      }}
                    >
                      Change
                    </button>
                  </span>
                </div>

                <div className="vs-kv-row">
                  <span className="vs-kv-key">Contact Number</span>
                  <span className="vs-kv-val vs-inline-status">
                    {currentUser?.phone ? (
                      <>
                        <span>{formatPhoneNumber(currentUser.phone)}</span>
                        {currentUser?.mobile_verified ? (
                          <span className="vs-mini-pill">
                            <span className="vs-live-dot" />
                            <span>SMS Verified</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="vs-add-link"
                            onClick={() => setEditModalOpen(true)}
                            title="Verify mobile number via SMS OTP"
                          >
                            Verify via SMS
                          </button>
                        )}
                      </>
                    ) : (
                      <button type="button" className="vs-add-link" onClick={() => setEditModalOpen(true)}>+ Add contact number</button>
                    )}
                  </span>
                </div>

                <div className="vs-kv-row">
                  <span className="vs-kv-key">Location</span>
                  <span className="vs-kv-val">
                    {currentUser?.location || (
                      <button type="button" className="vs-add-link" onClick={() => setEditModalOpen(true)}>+ Add location</button>
                    )}
                  </span>
                </div>

                <div className="vs-kv-row is-multiline">
                  <span className="vs-kv-key">About / Bio</span>
                  <span className="vs-kv-val">
                    {currentUser?.bio || (
                      <button type="button" className="vs-add-link" onClick={() => setEditModalOpen(true)}>+ Add a short bio</button>
                    )}
                  </span>
                </div>

                {/* Only render filled optional fields as rows */}
                {filledOptionalFields.map((field) => (
                  <div key={field.key} className="vs-kv-row">
                    <span className="vs-kv-key">{field.label}</span>
                    <span className="vs-kv-val">
                      {Array.isArray(field.links) ? (
                        <div className="vs-social-pills">
                          {field.links.map((lk, idx) => {
                            const rawUrl = String(lk.url || '').trim();
                            const href = /^https?:\/\//i.test(rawUrl)
                              ? rawUrl
                              : rawUrl.includes('.')
                                ? `https://${rawUrl}`
                                : null;
                            const labelMap = {
                              website: 'Website',
                              facebook: 'Facebook',
                              linkedin: 'LinkedIn',
                              x: 'X',
                              instagram: 'Instagram',
                              github: 'GitHub',
                              youtube: 'YouTube',
                              tiktok: 'TikTok',
                              other: 'Link'
                            };
                            const iconMap = {
                              website: 'language',
                              facebook: 'public',
                              linkedin: 'work',
                              x: 'alternate_email',
                              instagram: 'photo_camera',
                              github: 'code',
                              youtube: 'play_circle',
                              tiktok: 'videocam',
                              other: 'link'
                            };
                            const platLabel = labelMap[lk.platform] || 'Link';
                            const platIcon = iconMap[lk.platform] || 'link';
                            return href ? (
                              <a
                                key={`${lk.platform}-${idx}`}
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="vs-social-pill"
                                title={rawUrl}
                              >
                                <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>{platIcon}</span>
                                <span>{platLabel}</span>
                                <span className="material-symbols-outlined" style={{ fontSize: '11px', opacity: 0.65 }}>north_east</span>
                              </a>
                            ) : (
                              <span key={`${lk.platform}-${idx}`} className="vs-social-pill" title={rawUrl}>
                                <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>{platIcon}</span>
                                <span>{platLabel}: {rawUrl}</span>
                              </span>
                            );
                          })}
                        </div>
                      ) : field.isLink ? (
                        <a href={field.value} target="_blank" rel="noopener noreferrer" className="vs-ext-link">
                          <span>{field.value}</span>
                          <span className="material-symbols-outlined" style={{ fontSize: '12px' }}>north_east</span>
                        </a>
                      ) : field.value}
                    </span>
                  </div>
                ))}

                {/* Compact chip strip for unset optional fields (Zero giant 'Not set' wall) */}
                {emptyOptionalFields.length > 0 && (
                  <div className="vs-optional-strip">
                    <span className="vs-optional-lbl">Optional details</span>
                    <div className="vs-optional-chips">
                      {emptyOptionalFields.map((field) => (
                        <button
                          key={field.key}
                          type="button"
                          className="vs-optional-chip"
                          onClick={() => setEditModalOpen(true)}
                        >
                          + {field.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="vs-card-foot">
                <span className="vs-card-foot-note">
                  Changes sync automatically across your notarized receipts.
                </span>
                <button
                  type="button"
                  className="vs-subtle-btn"
                  onClick={() => setEditModalOpen(true)}
                >
                  Edit Profile
                </button>
              </div>
            </div>

            {/* RIGHT COLUMN: Role-Tailored Standing, Visibility & Account Readiness */}
            <div className="vs-side-col">
              {/* Account Verification & Profile Readiness Checklist (All Roles) */}
              {(() => {
                const hasPayoutRail = Boolean(
                  savedQrList.length > 0 ||
                  currentUser?.gcash_number || currentUser?.Gcash_Number ||
                  currentUser?.maya_number || currentUser?.Maya_Number ||
                  currentUser?.bank_account_number || currentUser?.Bank_Account_Number || currentUser?.bank_details
                );
                const checklist = [
                  { id: 'email', label: 'Verified Login Email', done: Boolean(currentUser?.email), action: () => setActiveTab('security') },
                  { id: 'sms', label: 'SMS Mobile Verified', done: Boolean(currentUser?.mobile_verified), action: () => setEditModalOpen(true) },
                  { id: '2fa', label: 'Two-Factor Auth (2FA)', done: Boolean(tfaStatus?.enabled), action: () => setActiveTab('security') },
                  { id: 'bio', label: 'Location & Bio Complete', done: Boolean(currentUser?.location && currentUser?.bio), action: () => setEditModalOpen(true) },
                  ...(isOrg ? [{ id: 'rails', label: 'Payout Channels Active', done: hasPayoutRail, action: () => setActiveTab('qr_library') }] : [])
                ];
                const doneCount = checklist.filter((item) => item.done).length;
                const pct = Math.round((doneCount / checklist.length) * 100);
                return (
                  <div className="vs-card">
                    <div className="vs-card-head">
                      <div>
                        <h4 className="vs-card-title">Account Readiness</h4>
                        <p className="vs-card-desc">
                          {doneCount} of {checklist.length} verification &amp; profile steps completed.
                        </p>
                      </div>
                      <span className="vs-standing-pill">
                        <span className={`vs-live-dot ${pct === 100 ? '' : 'is-off'}`} />
                        <span>{pct}%</span>
                      </span>
                    </div>

                    <div className="vs-readiness-bar" aria-hidden="true">
                      <div className="vs-readiness-fill" style={{ width: `${pct}%` }} />
                    </div>

                    <div className="vs-checklist">
                      {checklist.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className={`vs-check-row ${item.done ? 'is-done' : ''}`}
                          onClick={item.action}
                        >
                          <span className="vs-check-left">
                            <span className="material-symbols-outlined vs-check-ico">
                              {item.done ? 'check_circle' : 'radio_button_unchecked'}
                            </span>
                            <span>{item.label}</span>
                          </span>
                          <span className="vs-check-cta">{item.done ? 'Done' : 'Set up'}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* DONOR RIGHT COLUMN: Recognition Standing + Public Visibility */}
              {!isOrg && !isAdmin && (
                <>
                  {donorTierInfo && (
                    <div className="vs-card">
                      <div className="vs-card-head">
                        <div>
                          <h4 className="vs-card-title">Donor Standing</h4>
                          <p className="vs-card-desc">
                            Verified recognition tier from your notarized lifetime relief contributions.
                          </p>
                        </div>
                        <DonorBadge totalEth={totalDonatedEth} totalPhp={totalDonatedPhp} size="sm" />
                      </div>

                      <div className="vs-kv-list">
                        <div className="vs-kv-row vs-kv-row--compact">
                          <span className="vs-kv-key">Current Tier</span>
                          <span className="vs-kv-val">{donorTierInfo.name || 'Relief Supporter'}</span>
                        </div>
                        <div className="vs-kv-row vs-kv-row--compact">
                          <span className="vs-kv-key">Verified Total</span>
                          <span className="vs-kv-val vs-inline-status">
                            <span className="vs-mono-val">
                              ₱{Math.round(Number(totalDonatedPhp || 0)).toLocaleString()}
                            </span>
                            <button
                              type="button"
                              className="vs-add-link"
                              onClick={() => window.dispatchEvent(new CustomEvent('bbdrts_navigate_tab', { detail: { tab: 'my-donations' } }))}
                            >
                              View receipts
                            </button>
                          </span>
                        </div>
                      </div>

                      {typeof onOpenHonorsLadder === 'function' && (
                        <button
                          type="button"
                          className="vs-card-foot-action"
                          onClick={onOpenHonorsLadder}
                        >
                          <span>View Donor Honors Ladder</span>
                          <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>arrow_forward</span>
                        </button>
                      )}
                    </div>
                  )}

                  <div className="vs-card">
                    <div className="vs-card-head">
                      <div>
                        <h4 className="vs-card-title">Public Visibility</h4>
                        <p className="vs-card-desc">
                          Control how your identity and recognition medal appear on public donor logs.
                        </p>
                      </div>
                    </div>

                    <div className="vs-toggle-list">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={anonDefault}
                        className="vs-toggle-row"
                        onClick={handleToggleAnonymous}
                      >
                        <div className="vs-toggle-info">
                          <span className="vs-toggle-label">Anonymous Donor Mode</span>
                          <span className="vs-toggle-desc">Mask your name on public donor feeds.</span>
                        </div>
                        <span className={`vs-switch ${anonDefault ? 'is-on' : ''}`}>
                          <span className="vs-switch-thumb" />
                        </span>
                      </button>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={showBadge}
                        className="vs-toggle-row"
                        onClick={handleToggleBadgeVisibility}
                      >
                        <div className="vs-toggle-info">
                          <span className="vs-toggle-label">Show Recognition Badge</span>
                          <span className="vs-toggle-desc">Display your honor medal next to verified donations.</span>
                        </div>
                        <span className={`vs-switch ${showBadge ? 'is-on' : ''}`}>
                          <span className="vs-switch-thumb" />
                        </span>
                      </button>
                    </div>
                  </div>
                </>
              )}

              {/* ADMIN RIGHT COLUMN: Governance Authority & System Scope */}
              {isAdmin && (
                <div className="vs-card">
                  <div className="vs-card-head">
                    <div>
                      <h4 className="vs-card-title">Governance Authority</h4>
                      <p className="vs-card-desc">
                        Administrative credentials and platform oversight scope.
                      </p>
                    </div>
                    <span className="vs-standing-pill">
                      <span className="vs-live-dot" />
                      <span>Active Admin</span>
                    </span>
                  </div>

                  <div className="vs-kv-list">
                    <div className="vs-kv-row vs-kv-row--compact">
                      <span className="vs-kv-key">Official Title</span>
                      <span className="vs-kv-val">{currentUser?.title || 'Platform Administrator'}</span>
                    </div>
                    <div className="vs-kv-row vs-kv-row--compact">
                      <span className="vs-kv-key">Oversight Agency</span>
                      <span className="vs-kv-val">{currentUser?.agency || 'BBDRTS Governance Desk'}</span>
                    </div>
                    <div className="vs-kv-row vs-kv-row--compact">
                      <span className="vs-kv-key">Clearance Scope</span>
                      <span className="vs-kv-val">KYC · Audit · Treasury · Security</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="vs-card-foot-action"
                    onClick={() => setActiveTab('wallet')}
                  >
                    <span>Inspect Live System &amp; Relayer Health</span>
                    <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>arrow_forward</span>
                  </button>
                </div>
              )}

              {/* NGO Right Column: Regulatory Accreditation + Payout Receiving Rails (Fixes Empty Right Column) */}
              {isOrg && (
                <>
                  <div className="vs-card">
                    <div className="vs-card-head">
                      <div>
                        <h4 className="vs-card-title">Regulatory Accreditation</h4>
                        <p className="vs-card-desc">
                          Verified legal registration and emergency dispatch contact.
                        </p>
                      </div>
                      <span className="vs-standing-pill">
                        <span className="vs-live-dot" />
                        <span>{currentUser?.verification_status || currentUser?.Verification_Status || 'Verified'}</span>
                      </span>
                    </div>

                    <div className="vs-kv-list">
                      <div className="vs-kv-row vs-kv-row--compact">
                        <span className="vs-kv-key">SEC Reg. No.</span>
                        <span className="vs-kv-val vs-mono-val">
                          {currentUser?.sec_registration_no || currentUser?.Sec_Registration_No || (
                            <span className="vs-muted-inline">Pending submission</span>
                          )}
                        </span>
                      </div>
                      <div className="vs-kv-row vs-kv-row--compact">
                        <span className="vs-kv-key">DSWD Accredit.</span>
                        <span className="vs-kv-val vs-mono-val">
                          {currentUser?.dswd_accreditation_no || currentUser?.Dswd_Accreditation_No || (
                            <span className="vs-muted-inline">Pending submission</span>
                          )}
                        </span>
                      </div>
                      <div className="vs-kv-row vs-kv-row--compact">
                        <span className="vs-kv-key">24/7 Hotline</span>
                        <span className="vs-kv-val">
                          {ngoHotline || currentUser?.emergency_hotline || currentUser?.Emergency_Hotline || (
                            <span className="vs-muted-inline">Not configured</span>
                          )}
                        </span>
                      </div>
                    </div>

                    <div className="vs-card-foot">
                      <span className="vs-card-foot-note">Update regulatory IDs via Edit Profile.</span>
                      <button
                        type="button"
                        className="vs-subtle-btn"
                        onClick={() => setEditModalOpen(true)}
                      >
                        Manage
                      </button>
                    </div>
                  </div>

                  <div className="vs-card">
                    <div className="vs-card-head">
                      <div>
                        <h4 className="vs-card-title">Payout Receiving Rails</h4>
                        <p className="vs-card-desc">
                          Active disbursement channels routed to donor checkout.
                        </p>
                      </div>
                    </div>

                    <div className="vs-kv-list">
                      <div className="vs-kv-row vs-kv-row--compact">
                        <span className="vs-kv-key">GCash Rail</span>
                        <span className="vs-kv-val vs-inline-status">
                          <span className={`vs-live-dot ${(currentUser?.gcash_number || currentUser?.Gcash_Number) ? '' : 'is-off'}`} />
                          <span>
                            {(currentUser?.gcash_number || currentUser?.Gcash_Number)
                              ? formatPhoneNumber(currentUser?.gcash_number || currentUser?.Gcash_Number)
                              : 'Not configured'}
                          </span>
                        </span>
                      </div>
                      <div className="vs-kv-row vs-kv-row--compact">
                        <span className="vs-kv-key">Maya Rail</span>
                        <span className="vs-kv-val vs-inline-status">
                          <span className={`vs-live-dot ${(currentUser?.maya_number || currentUser?.Maya_Number) ? '' : 'is-off'}`} />
                          <span>
                            {(currentUser?.maya_number || currentUser?.Maya_Number)
                              ? formatPhoneNumber(currentUser?.maya_number || currentUser?.Maya_Number)
                              : 'Not configured'}
                          </span>
                        </span>
                      </div>
                      <div className="vs-kv-row vs-kv-row--compact">
                        <span className="vs-kv-key">Bank Transfer</span>
                        <span className="vs-kv-val vs-inline-status">
                          <span className={`vs-live-dot ${(currentUser?.bank_account_number || currentUser?.Bank_Account_Number || currentUser?.bank_name || currentUser?.bank_details) ? '' : 'is-off'}`} />
                          <span>
                            {(currentUser?.bank_name || currentUser?.Bank_Name)
                              ? (currentUser?.bank_name || currentUser?.Bank_Name)
                              : (currentUser?.bank_details ? 'Configured' : 'Not configured')}
                          </span>
                        </span>
                      </div>
                      <div className="vs-kv-row vs-kv-row--compact">
                        <span className="vs-kv-key">Sepolia Audit</span>
                        <span className="vs-kv-val vs-inline-status">
                          <span className="vs-live-dot" />
                          <span>Gasless Relayer Active</span>
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="vs-card-foot-action"
                      onClick={() => setActiveTab('qr_library')}
                    >
                      <span>Manage QR &amp; Payout Library ({savedQrList.length} saved)</span>
                      <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>arrow_forward</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* NGO Public Organization Profile Studio (Clean Vercel Card Rework) */}
          {(isOrg || showNgoInputs) && (
            <div className="vs-card">
              <div className="vs-card-head">
                <div>
                  <h4 className="vs-card-title">Public Organization Profile Studio</h4>
                  <p className="vs-card-desc">
                    Configure institutional details, response capabilities, and headquarters dispatch info displayed on your public NGO profile.
                  </p>
                </div>

                <button
                  type="button"
                  className="vs-subtle-btn"
                  onClick={() => {
                    setSelectedNgoId(isOrg ? (currentUser?.id || 8) : 8);
                    setPreviewNgoModalOpen(true);
                  }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>visibility</span>
                  <span>Preview Public Profile</span>
                </button>
              </div>

              <div className="vs-form-body">
                {/* Mission Statement */}
                <div className="vs-form-field">
                  <div className="vs-field-lbl-row">
                    <label className="vs-field-lbl">Humanitarian Mission &amp; Core Mandate</label>
                    <span className="vs-id-code">{(ngoMission || '').length} / 500</span>
                  </div>
                  <textarea
                    className="vs-textarea"
                    rows={3}
                    value={ngoMission}
                    onChange={(e) => setNgoMission(e.target.value)}
                    placeholder="Describe your organization's humanitarian mission, emergency charter, and disaster response capabilities..."
                    maxLength={500}
                  />
                </div>

                {/* Headquarters Address & Landmark */}
                <div className="vs-form-grid-2">
                  <div className="vs-form-field">
                    <label className="vs-field-lbl">Headquarters Address</label>
                    <input
                      type="text"
                      className="vs-input vs-input--plain"
                      value={ngoLocation}
                      onChange={(e) => setNgoLocation(e.target.value)}
                      placeholder="e.g. 37 EDSA cor. Boni Ave, Mandaluyong City"
                    />
                  </div>

                  <div className="vs-form-field">
                    <label className="vs-field-lbl">HQ Landmark / Logistics Base</label>
                    <input
                      type="text"
                      className="vs-input vs-input--plain"
                      value={ngoLandmark}
                      onChange={(e) => setNgoLandmark(e.target.value)}
                      placeholder="e.g. Beside City Hall Complex"
                    />
                  </div>
                </div>

                {/* Primary Disaster Focus Areas */}
                <div className="vs-form-field">
                  <label className="vs-field-lbl">Primary Disaster Response Focus Areas</label>
                  <input
                    type="text"
                    className="vs-input vs-input--plain"
                    value={ngoFocusAreas}
                    onChange={(e) => setNgoFocusAreas(e.target.value)}
                    placeholder="e.g. Typhoon Relief, Flood Evacuation, Emergency First Aid"
                  />
                  <div className="vs-optional-chips" style={{ marginTop: '4px' }}>
                    {[
                      'Typhoon Relief',
                      'Flood Evacuation',
                      'Emergency First Aid',
                      'Food Packs Logistics',
                      'Clean Water & Sanitation',
                      'Search & Rescue',
                      'Post-Disaster Rebuilding',
                      'Psychosocial Support'
                    ].map((tag) => {
                      const hasTag = (ngoFocusAreas || '').includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          className={`vs-optional-chip ${hasTag ? 'is-selected' : ''}`}
                          onClick={() => {
                            if (!hasTag) {
                              setNgoFocusAreas(prev => prev ? `${prev}, ${tag}` : tag);
                            }
                          }}
                        >
                          {hasTag ? '✓ ' : '+ '}{tag}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Hotlines & Dispatch Contacts */}
                <div className="vs-form-grid-2">
                  <div className="vs-form-field">
                    <label className="vs-field-lbl">24/7 Disaster Operations Hotline</label>
                    <input
                      type="text"
                      className="vs-input vs-input--plain"
                      value={ngoHotline}
                      onChange={(e) => setNgoHotline(e.target.value)}
                      placeholder="e.g. 143 or (02) 8790-2300"
                    />
                  </div>

                  <div className="vs-form-field">
                    <label className="vs-field-lbl">Dispatch Mobile Contact</label>
                    <input
                      type="text"
                      className="vs-input vs-input--plain"
                      value={ngoPhone}
                      onChange={(e) => setNgoPhone(e.target.value)}
                      placeholder="e.g. 0992 982 4615"
                    />
                  </div>
                </div>

                {/* Website & Social */}
                <div className="vs-form-grid-2">
                  <div className="vs-form-field">
                    <label className="vs-field-lbl">Official Website URL</label>
                    <input
                      type="url"
                      className="vs-input vs-input--plain"
                      value={ngoWebsite}
                      onChange={(e) => setNgoWebsite(e.target.value)}
                      placeholder="https://www.redcross.org.ph"
                    />
                  </div>

                  <div className="vs-form-field">
                    <label className="vs-field-lbl">Official Social Media Page</label>
                    <input
                      type="text"
                      className="vs-input vs-input--plain"
                      value={ngoSocialLink}
                      onChange={(e) => setNgoSocialLink(e.target.value)}
                      placeholder="https://facebook.com/phredcross"
                    />
                  </div>
                </div>

                {/* Leadership & Banner URL */}
                <div className="vs-form-grid-2">
                  <div className="vs-form-field">
                    <label className="vs-field-lbl">Executive Leadership &amp; Signatories</label>
                    <input
                      type="text"
                      className="vs-input vs-input--plain"
                      value={ngoLeadOfficer}
                      onChange={(e) => setNgoLeadOfficer(e.target.value)}
                      placeholder="Authorized executive officers"
                    />
                  </div>

                  <div className="vs-form-field">
                    <div className="vs-field-lbl-row">
                      <label className="vs-field-lbl">Hero Cover Banner</label>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                        <label className="vs-add-link" style={{ cursor: 'pointer', margin: 0 }}>
                          <span>Upload Image</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={handleNgoBannerFileUpload}
                            style={{ display: 'none' }}
                          />
                        </label>
                        {ngoBannerUrl && (
                          <button
                            type="button"
                            className="vs-add-link"
                            onClick={() => setNgoBannerUrl('')}
                            style={{ color: '#f87171' }}
                          >
                            Clear
                          </button>
                        )}
                      </div>
                    </div>
                    <input
                      type="text"
                      className="vs-input vs-input--plain"
                      value={ngoBannerUrl}
                      onChange={(e) => setNgoBannerUrl(e.target.value)}
                      placeholder="Paste image URL or click Upload Image above..."
                    />
                    {ngoBannerUrl && (ngoBannerUrl.startsWith('http') || ngoBannerUrl.startsWith('data:image')) && (
                      <div className="vs-banner-preview">
                        <img src={ngoBannerUrl} alt="Organization Cover Banner Preview" />
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="vs-card-foot">
                <span className="vs-card-foot-note">
                  Published changes appear immediately on your live public NGO audit profile.
                </span>
                <button
                  type="button"
                  className="vs-primary-btn vs-primary-btn--sm"
                  onClick={() => handleSaveNgoProfile(isOrg ? currentUser?.id : 8)}
                  disabled={savingNgoProfile}
                >
                  <span>{savingNgoProfile ? 'Saving...' : 'Save Profile Changes'}</span>
                </button>
              </div>
            </div>
          )}

        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          TAB: REUSABLE QR CODES & PAYOUT RAILS STUDIO
          ══════════════════════════════════════════════════════════════════ */}
      {activeTab === 'qr_library' && (
        <div className="bbdrts-settings-pane vs-pane">

          {/* Studio Header & Filter Card */}
          <div className="vs-card">
            <div className="vs-card-head">
              <div>
                <h4 className="vs-card-title">Reusable QR Codes &amp; Payout Rails</h4>
                <p className="vs-card-desc">
                  Upload and auto-crop GCash, Maya, or Bank QR vouchers with automatic OCR credential extraction for instant assignment across campaigns.
                </p>
              </div>

              <div className="vs-qr-head-actions">
                <button
                  type="button"
                  className="vs-subtle-btn"
                  onClick={() => handleMassApplyQrDefaults('missing_only')}
                  disabled={isApplyingQrToCamps || savedQrList.length === 0}
                  title="Fills only campaigns that do not have a QR code yet"
                >
                  <span>{isApplyingQrToCamps ? 'Applying...' : 'Fill Missing'}</span>
                </button>
                <button
                  type="button"
                  className="vs-subtle-btn"
                  onClick={() => handleMassApplyQrDefaults('replace_all')}
                  disabled={isApplyingQrToCamps || savedQrList.length === 0}
                  title="Overwrites QR codes across ALL of your existing campaigns with your active defaults"
                  style={{ borderColor: 'rgba(16, 185, 129, 0.45)', color: '#10b981' }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>sync</span>
                  <span>{isApplyingQrToCamps ? 'Replacing...' : 'Replace All Campaigns'}</span>
                </button>
                <button
                  type="button"
                  className="vs-primary-btn vs-primary-btn--sm"
                  onClick={() => setShowAddQrModal(true)}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>add</span>
                  <span>Upload QR</span>
                </button>
              </div>
            </div>

            <div className="vs-qr-toolbar">
              <div className="vs-seg-group" role="tablist" aria-label="Filter QR channels">
                {['ALL', 'GCash', 'Maya', 'Bank'].map((filt) => {
                  const count = filt === 'ALL'
                    ? savedQrList.length
                    : savedQrList.filter(q => q.payment_method === filt).length;
                  return (
                    <button
                      key={filt}
                      type="button"
                      className={`vs-seg-btn ${qrFilter === filt ? 'active' : ''}`}
                      onClick={() => setQrFilter(filt)}
                    >
                      <span>{filt === 'ALL' ? 'All' : filt}</span>
                      <span className="vs-seg-meta">{count}</span>
                    </button>
                  );
                })}
              </div>

              <span className="vs-inline-status vs-card-foot-note">
                <span className="vs-live-dot" />
                <span>Active defaults auto-route to donor checkout</span>
              </span>
            </div>
          </div>

          {/* QR Vouchers Grid */}
          {qrLoading ? (
            <div className="vs-card vs-qr-empty">
              <span className="vs-empty-note">Loading saved payment QR vouchers...</span>
            </div>
          ) : savedQrList.length === 0 ? (
            <div className="vs-card vs-qr-empty">
              <span className="material-symbols-outlined vs-qr-empty-icon">qr_code_scanner</span>
              <h4 className="vs-card-title">No Reusable QR Codes Yet</h4>
              <p className="vs-card-desc" style={{ maxWidth: '400px', margin: '4px auto 16px' }}>
                Upload your official GCash, Maya, or Bank QR screenshot once. Mobile borders are auto-cropped and recipient credentials extracted automatically.
              </p>
              <button
                type="button"
                className="vs-primary-btn vs-primary-btn--sm"
                onClick={() => setShowAddQrModal(true)}
              >
                <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>upload_file</span>
                <span>Upload First QR Code</span>
              </button>
            </div>
          ) : (() => {
            const filteredQrs = savedQrList.filter(q => qrFilter === 'ALL' || q.payment_method === qrFilter);
            if (filteredQrs.length === 0) {
              return (
                <div className="vs-card vs-empty-card">
                  <span className="material-symbols-outlined vs-empty-icon">qr_code_2</span>
                  <h5 className="vs-empty-title">No {qrFilter} QR Codes Saved</h5>
                  <p className="vs-empty-desc">
                    Upload a reusable {qrFilter} QR code so you can attach it to new relief drives in one click.
                  </p>
                  <button
                    type="button"
                    className="vs-primary-btn vs-primary-btn--sm"
                    onClick={() => {
                      setNewQrMethod(qrFilter === 'ALL' ? 'GCash' : qrFilter);
                      setShowAddQrModal(true);
                    }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>upload_file</span>
                    <span>Upload {qrFilter} QR</span>
                  </button>
                </div>
              );
            }
            return (
            <div className="vs-qr-grid">
              {filteredQrs.map((qr) => {
                  const isDefault = Boolean(qr.is_default);
                  return (
                    <div key={qr.id} className={`vs-card vs-qr-card ${isDefault ? 'is-default' : ''}`}>
                      <div className="vs-qr-card-top">
                        <div style={{ minWidth: 0 }}>
                          <div className="vs-inline-status" style={{ marginBottom: '4px' }}>
                            <span className="vs-tier-tag">{qr.payment_method}</span>
                            {isDefault && (
                              <span className="vs-mini-pill">
                                <span className="vs-live-dot" />
                                <span>Default</span>
                              </span>
                            )}
                          </div>
                          <h5 className="vs-qr-card-name">{qr.custom_name}</h5>
                        </div>

                        <button
                          type="button"
                          className="vs-icon-copy-btn vs-qr-del-btn"
                          onClick={(e) => handleDeleteQrFromLibrary(qr.id, qr.custom_name, e)}
                          title="Delete QR code"
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>delete</span>
                        </button>
                      </div>

                      <div
                        className="vs-qr-thumb"
                        onClick={() => setPreviewQrModal(qr)}
                        title="Click to enlarge QR voucher"
                      >
                        <img src={qr.qr_image_url} alt={qr.custom_name} />
                        <span className="vs-qr-thumb-overlay">
                          <span className="material-symbols-outlined" style={{ fontSize: '17px' }}>zoom_in</span>
                          <span>Enlarge</span>
                        </span>
                      </div>

                      <div className="vs-qr-meta">
                        <div className="vs-qr-meta-row">
                          <span className="vs-kv-key">Account</span>
                          <span className="vs-qr-meta-val">{qr.account_name || 'Not extracted'}</span>
                        </div>
                        <div className="vs-qr-meta-row">
                          <span className="vs-kv-key">Number</span>
                          <span className="vs-inline-status">
                            <span className="vs-qr-meta-val vs-mono-val">
                              {qr.account_number ? formatPhoneNumber(qr.account_number) : 'Not extracted'}
                            </span>
                            {qr.account_number && (
                              <button
                                type="button"
                                className="vs-id-copy-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  navigator.clipboard.writeText(qr.account_number);
                                  showSuccess('Account number copied to clipboard.', 'Copied');
                                }}
                                title="Copy account number"
                              >
                                <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>content_copy</span>
                              </button>
                            )}
                          </span>
                        </div>
                      </div>

                      <div className="vs-qr-card-foot" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        {isDefault ? (
                          <span className="vs-inline-status" style={{ fontSize: '0.74rem', fontWeight: 600, color: '#10b981' }}>
                            <span className="vs-live-dot" />
                            <span>Active Default for {qr.payment_method}</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="vs-subtle-btn"
                            style={{ width: '100%', justifyContent: 'center' }}
                            onClick={() => handleToggleDefaultQr(qr)}
                          >
                            <span>Set as Active Default</span>
                          </button>
                        )}
                        <button
                          type="button"
                          className="vs-subtle-btn"
                          style={{ width: '100%', justifyContent: 'center', fontSize: '0.72rem' }}
                          disabled={isApplyingQrToCamps}
                          onClick={() => handleMassApplyQrDefaults('replace_all', qr)}
                          title={`Replace ${qr.payment_method} QR across ALL of your campaigns with this QR`}
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>published_with_changes</span>
                          <span>Replace on All Campaigns</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
            );
          })()}

        </div>
      )}

      {/* ── Modal: Upload & Auto-Crop New QR Voucher ── */}
      <SmartQrUploadModal
        isOpen={showAddQrModal}
        onClose={() => setShowAddQrModal(false)}
        onSubmit={handleSaveNewQrToLibrary}
        onFileUpload={handleNewQrFileUpload}
        onClearImage={() => {
          setNewQrImage('');
          setCropFeedback('');
        }}
        method={newQrMethod}
        setMethod={setNewQrMethod}
        qrName={newQrName}
        setQrName={setNewQrName}
        accountName={newQrAccountName}
        setAccountName={setNewQrAccountName}
        accountNumber={newQrAccountNumber}
        setAccountNumber={setNewQrAccountNumber}
        qrImage={newQrImage}
        isDefault={newQrIsDefault}
        setIsDefault={setNewQrIsDefault}
        isCropping={isCroppingQr}
        isOcrExtracting={isOcrExtracting}
        cropFeedback={cropFeedback}
      />

      {/* ── Lightbox: High-Resolution QR Card Viewer ── */}
      {previewQrModal && createPortal(
        <div
          className="bbdrts-modal-backdrop"
          onClick={() => setPreviewQrModal(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.88)',
            backdropFilter: 'blur(10px)',
            zIndex: 1000000090,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px'
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              maxWidth: '420px',
              width: '100%',
              background: '#0d0d0d',
              border: '1px solid #262626',
              borderRadius: '14px',
              padding: '24px',
              textAlign: 'center',
              color: '#ededed'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div style={{ textAlign: 'left' }}>
                <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 600 }}>{previewQrModal.custom_name}</h4>
                <span style={{ fontSize: '0.74rem', color: '#10b981', fontWeight: 500 }}>
                  {previewQrModal.payment_method} Verified Receiving Channel
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewQrModal(null)}
                style={{ background: 'transparent', border: 'none', color: '#888888', cursor: 'pointer', fontSize: '24px' }}
              >
                ×
              </button>
            </div>

            <div style={{ background: '#ffffff', borderRadius: '10px', padding: '16px', display: 'inline-block', border: '1px solid #262626' }}>
              <img
                src={previewQrModal.qr_image_url}
                alt={previewQrModal.custom_name}
                style={{ maxWidth: '280px', maxHeight: '280px', display: 'block', margin: '0 auto' }}
              />
            </div>

            <div style={{ marginTop: '16px', fontSize: '0.8rem', color: '#a3a3a3', background: '#141414', padding: '12px', borderRadius: '8px', textAlign: 'left' }}>
              <div style={{ marginBottom: '4px' }}>
                <strong style={{ color: '#ffffff' }}>Account Name:</strong> {previewQrModal.account_name || 'N/A'}
              </div>
              <div>
                <strong style={{ color: '#ffffff' }}>Number:</strong> {previewQrModal.account_number ? formatPhoneNumber(previewQrModal.account_number) : 'N/A'}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
              <button
                type="button"
                onClick={() => {
                  const link = document.createElement('a');
                  link.href = previewQrModal.qr_image_url;
                  link.download = `${previewQrModal.custom_name.replace(/\s+/g, '_')}_QR.png`;
                  link.click();
                }}
                style={{
                  flex: 1,
                  padding: '8px',
                  borderRadius: '6px',
                  background: '#ffffff',
                  color: '#000000',
                  border: 'none',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '5px'
                }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>download</span>
                Download Voucher
              </button>
              <button
                type="button"
                onClick={() => setPreviewQrModal(null)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '6px',
                  background: 'transparent',
                  border: '1px solid #262626',
                  color: '#888888',
                  fontSize: '0.78rem',
                  cursor: 'pointer'
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ══════════════════════════════════════════════════════════════════
          TAB 2: LEDGER & SYSTEM (BLOCKCHAIN AUDIT + INFRASTRUCTURE HEALTH)
          ══════════════════════════════════════════════════════════════════ */}
      {activeTab === 'wallet' && (
        <div className="bbdrts-settings-pane vs-pane">
          <div className="vs-card">
            <div className="vs-card-head">
              <div>
                <h4 className="vs-card-title">Gasless Sepolia Audit Contract</h4>
                <p className="vs-card-desc">
                  No MetaMask or cryptocurrency wallet is required. Every verified PHP contribution and NGO disbursement proof is notarized on Ethereum Sepolia via our gasless backend relayer.
                </p>
              </div>
              <div className="vs-standing-pill">
                <span className="vs-live-dot" />
                <span>Relayer Active</span>
              </div>
            </div>

            <div className="vs-kv-list">
              <div className="vs-kv-row">
                <span className="vs-kv-key">Public Audit Contract</span>
                <span className="vs-kv-val vs-inline-status">
                  <span className="vs-mono-val">{contractAddress}</span>
                  <button
                    type="button"
                    className="vs-icon-copy-btn"
                    onClick={handleCopyContract}
                    title="Copy contract address"
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>content_copy</span>
                  </button>
                </span>
              </div>

              <div className="vs-kv-row">
                <span className="vs-kv-key">Network Protocol</span>
                <span className="vs-kv-val vs-inline-status">
                  <span className="vs-live-dot" />
                  <span>Ethereum Sepolia</span>
                  <span className="vs-id-code">Chain ID 11155111</span>
                </span>
              </div>

              <div className="vs-kv-row">
                <span className="vs-kv-key">Supported PHP Rails</span>
                <span className="vs-kv-val">GCash (QR Ph) · Maya · Bank Transfer · Credit / Debit Card</span>
              </div>

              <div className="vs-kv-row">
                <span className="vs-kv-key">Gas Fees for Users</span>
                <span className="vs-kv-val">₱0 · Sponsored by BBDRTS Relayer</span>
              </div>
            </div>

            <div className="vs-card-foot">
              <span className="vs-card-foot-note">
                Independently verifiable public ledger powered by OpenZeppelin smart contracts.
              </span>
              <a
                href={`https://sepolia.etherscan.io/address/${contractAddress}`}
                target="_blank"
                rel="noopener noreferrer"
                className="vs-subtle-btn vs-link-btn"
              >
                <span>View on Etherscan</span>
                <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>north_east</span>
              </a>
            </div>
          </div>

          <div className="vs-card">
            <div className="vs-card-head">
              <div>
                <h4 className="vs-card-title">System &amp; Infrastructure Health</h4>
                <p className="vs-card-desc">
                  Live telemetry polled from the API gateway, Sepolia gasless relayer, and database engine.
                </p>
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <div className="vs-standing-pill">
                  <span className={`vs-live-dot ${systemHealth?.status === 'degraded' ? 'is-off' : ''}`} />
                  <span>
                    {healthLoading
                      ? 'Checking...'
                      : systemHealth?.status === 'ok'
                        ? 'All Systems Operational'
                        : systemHealth?.status === 'degraded'
                          ? 'Degraded'
                          : 'Connected'}
                  </span>
                </div>
                <button
                  type="button"
                  className="vs-subtle-btn"
                  onClick={loadSystemHealth}
                  disabled={healthLoading}
                  title="Re-check live server & relayer health"
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>refresh</span>
                  <span>{healthLoading ? 'Checking' : 'Refresh'}</span>
                </button>
              </div>
            </div>

            <div className="vs-health-grid">
              <div className="vs-health-cell">
                <span className="vs-health-lbl">Sepolia Relayer Gateway</span>
                <span className="vs-health-val">
                  <span className={`vs-live-dot ${relayerStatus && relayerStatus.online === false ? 'is-off' : ''}`} />
                  <span>
                    {healthLoading
                      ? 'Polling RPC...'
                      : relayerStatus?.configured === false
                        ? 'Standby · Offline Mode'
                        : relayerStatus?.balanceEth !== undefined
                          ? `Online · ${Number(relayerStatus.balanceEth).toFixed(4)} ETH`
                          : relayerStatus?.online === false
                            ? 'Unreachable'
                            : 'Connected & Operational'}
                  </span>
                </span>
              </div>
              <div className="vs-health-cell">
                <span className="vs-health-lbl">Milestone Smart Contract</span>
                <span className="vs-health-val">
                  <span className="vs-live-dot" />
                  <span>{relayerStatus?.network || 'Sepolia'} · OpenZeppelin</span>
                </span>
              </div>
              <div className="vs-health-cell">
                <span className="vs-health-lbl">Relief Ledger Database</span>
                <span className="vs-health-val">
                  <span className={`vs-live-dot ${systemHealth?.status === 'degraded' ? 'is-off' : ''}`} />
                  <span>
                    {systemHealth?.activeDriver
                      ? `${String(systemHealth.activeDriver).toUpperCase()} · ${systemHealth.isCloud ? 'Cloud' : 'Local'}`
                      : healthLoading
                        ? 'Checking driver...'
                        : 'Synchronized'}
                  </span>
                </span>
              </div>
              <div className="vs-health-cell">
                <span className="vs-health-lbl">Last Telemetry Sync</span>
                <span className="vs-health-val">
                  <span className="vs-live-dot" />
                  <span>
                    {systemHealth?.timestamp
                      ? new Date(systemHealth.timestamp).toLocaleTimeString('en-US', { timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit', second: '2-digit' })
                      : 'JWT Encrypted · Active'}
                  </span>
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          TAB 3: PREFERENCES (APPEARANCE, ACCESSIBILITY, NOTIFICATIONS)
          ══════════════════════════════════════════════════════════════════ */}
      {activeTab === 'preferences' && (
        <div className="bbdrts-settings-pane vs-pane">

          {/* Card 1: Appearance & Interface (Theme + Density + Text Scale + Language) */}
          <div className="vs-card">
            <div className="vs-card-head">
              <div>
                <h4 className="vs-card-title">{wt.appearanceInterfaceTitle}</h4>
                <p className="vs-card-desc">
                  {wt.appearanceInterfaceDesc}
                </p>
              </div>
              <button
                type="button"
                className="vs-subtle-btn"
                onClick={() => window.dispatchEvent(new CustomEvent('bbdrts_open_onboarding'))}
                title="Open interactive side-by-side workspace personalization wizard"
              >
                <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>tune</span>
                <span>Live Preview Setup</span>
              </button>
            </div>

            {/* Section A: Theme Picker with Mini UI Previews */}
            <div className="vs-section-block">
              <div className="vs-section-label-row">
                <div>
                  <div className="vs-section-label">{wt.themeLabel}</div>
                  <div className="vs-section-hint">{wt.themeHint}</div>
                </div>
              </div>

              <div className="vs-theme-grid">
                {[
                  { id: 'light', title: wt.themeLight, desc: wt.themeLightDesc, previewClass: 'is-light' },
                  { id: 'dark', title: wt.themeDark, desc: wt.themeDarkDesc, previewClass: 'is-dark' },
                  { id: 'system', title: wt.systemPreference, desc: wt.systemPreferenceDesc, previewClass: 'is-system' }
                ].map((opt) => {
                  const isActive = activeThemeChoice === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      className={`vs-theme-tile ${isActive ? 'active' : ''}`}
                      onClick={() => {
                        if (setTheme) setTheme(opt.id);
                      }}
                    >
                      <div className={`vs-theme-mini ${opt.previewClass}`}>
                        <span className="vs-mini-sidebar" />
                        <span className="vs-mini-main">
                          <span className="vs-mini-bar" />
                          <span className="vs-mini-cards">
                            <span />
                            <span />
                          </span>
                        </span>
                      </div>
                      <div className="vs-theme-tile-foot">
                        <div>
                          <div className="vs-theme-tile-name">{opt.title}</div>
                          <div className="vs-theme-tile-desc">{opt.desc}</div>
                        </div>
                        <span className={`vs-radio-dot ${isActive ? 'is-on' : ''}`} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Section A2: Compact Single-Box Accent Color Theme Picker */}
            <div className="vs-section-block vs-inline-control-row">
              <div>
                <div className="vs-accent-label-line">
                  <div className="vs-section-label">Accent Color</div>
                  {(() => {
                    const activePal = ACCENT_THEMES.find((p) => p.id === activeAccentTheme) || ACCENT_THEMES[0];
                    return (
                      <span
                        className="vs-accent-current-pill"
                        data-accent-static="true"
                        style={{
                          borderColor: `rgba(${activePal.rgb}, 0.35)`,
                          background: `rgba(${activePal.rgb}, 0.10)`,
                          color: activePal.primary
                        }}
                      >
                        <span
                          className="vs-accent-current-dot"
                          data-accent-static="true"
                          style={{ background: activePal.primary }}
                        />
                        <span>{activePal.name}</span>
                      </span>
                    );
                  })()}
                </div>
                <div className="vs-section-hint">
                  Applies to the BBDRTS logo, active sidebar, icons, switches, badges, and highlights.
                </div>
              </div>

              <div className="vs-accent-box" role="radiogroup" aria-label="Accent color theme" data-accent-static="true">
                {ACCENT_THEMES.map((pal) => {
                  const isActive = activeAccentTheme === pal.id;
                  return (
                    <button
                      key={pal.id}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      aria-label={pal.name}
                      title={`${pal.name} — ${pal.desc}`}
                      data-accent-static="true"
                      className={`vs-accent-swatch-btn ${isActive ? 'active' : ''}`}
                      style={{
                        background: pal.primary,
                        boxShadow: isActive ? `0 0 0 2px var(--bg-card, #0a0a0a), 0 0 0 3.5px ${pal.primary}` : 'none'
                      }}
                      onClick={() => {
                        if (setAccentTheme) setAccentTheme(pal.id);
                      }}
                    >
                      {isActive && (
                        <span className="material-symbols-outlined vs-accent-swatch-check" data-accent-static="true">
                          check
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Section B: Interface Mode */}
            <div className="vs-section-block">
              <div className="vs-section-label-row">
                <div>
                  <div className="vs-section-label">{wt.interfaceModeLabel}</div>
                  <div className="vs-section-hint">{wt.interfaceModeHint}</div>
                </div>
              </div>

              <div className="vs-mode-grid">
                <button
                  type="button"
                  className={`vs-mode-card ${interfaceMode === 'standard' ? 'active' : ''}`}
                  onClick={() => {
                    if (setInterfaceMode) setInterfaceMode('standard');
                  }}
                >
                  <div className="vs-mode-top">
                    <span className="vs-mode-title">{wt.modeStandard}</span>
                    <span className={`vs-radio-dot ${interfaceMode === 'standard' ? 'is-on' : ''}`} />
                  </div>
                  <p className="vs-mode-desc">
                    {wt.modeStandardDesc}
                  </p>
                </button>

                <button
                  type="button"
                  className={`vs-mode-card ${interfaceMode === 'simplified' ? 'active' : ''}`}
                  onClick={() => {
                    if (setInterfaceMode) setInterfaceMode('simplified');
                  }}
                >
                  <div className="vs-mode-top">
                    <span className="vs-mode-title">{wt.modeSimplified}</span>
                    <span className={`vs-radio-dot ${interfaceMode === 'simplified' ? 'is-on' : ''}`} />
                  </div>
                  <p className="vs-mode-desc">
                    {wt.modeSimplifiedDesc}
                  </p>
                </button>
              </div>
            </div>

            {/* Section C: Typography Scale (Inline Segmented Control) */}
            <div className="vs-section-block vs-inline-control-row">
              <div>
                <div className="vs-section-label">{wt.textSizeLabel}</div>
                <div className="vs-section-hint">{wt.textSizeHint}</div>
              </div>
              <div className="vs-seg-group" role="radiogroup" aria-label="Text size">
                {TEXT_SIZE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={activeTextSize === opt.id}
                    className={`vs-seg-btn ${activeTextSize === opt.id ? 'active' : ''}`}
                    onClick={() => handleSelectTextSize(opt.id)}
                  >
                    <span>{opt.name}</span>
                    <span className="vs-seg-meta">{opt.scale}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Section D: Language (Inline Segmented Control) */}
            <div className="vs-section-block vs-inline-control-row">
              <div>
                <div className="vs-section-label">{wt.platformLanguageTitle}</div>
                <div className="vs-section-hint">{wt.platformLanguageDesc}</div>
              </div>
              <div className="vs-seg-group" role="radiogroup" aria-label="Language">
                {[
                  { id: 'en', label: 'English (PH)' },
                  { id: 'fil', label: 'Filipino' },
                  { id: 'ceb', label: 'Cebuano' }
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={language === opt.id}
                    className={`vs-seg-btn ${language === opt.id ? 'active' : ''}`}
                    onClick={() => {
                      if (setLanguage) setLanguage(opt.id);
                    }}
                  >
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="vs-card-foot">
              <span className="vs-card-foot-note">
                Workspace display preferences sync automatically to your account.
              </span>
              <button
                type="button"
                className="vs-subtle-btn"
                onClick={handleResetWorkspacePreferences}
              >
                <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>restart_alt</span>
                <span>Reset to Defaults</span>
              </button>
            </div>
          </div>

          {/* Card 2 & 3 side-by-side on desktop, stacked on mobile */}
          <div className="vs-two-col">
            {/* Accessibility & Display */}
            <div className="vs-card">
              <div className="vs-card-head">
                <div>
                  <h4 className="vs-card-title">{wt.accessibilityControlsTitle || 'Accessibility & Display'}</h4>
                  <p className="vs-card-desc">
                    Motion, contrast, and bandwidth controls for comfortable viewing.
                  </p>
                </div>
              </div>

              <div className="vs-toggle-list">
                <button
                  type="button"
                  role="switch"
                  aria-checked={reducedMotion}
                  className="vs-toggle-row"
                  onClick={() => {
                    const next = !reducedMotion;
                    if (setReducedMotion) setReducedMotion(next);
                  }}
                >
                  <div className="vs-toggle-info">
                    <span className="vs-toggle-label">{wt.reducedMotionLabel}</span>
                    <span className="vs-toggle-desc">{wt.reducedMotionDesc}</span>
                  </div>
                  <span className={`vs-switch ${reducedMotion ? 'is-on' : ''}`}>
                    <span className="vs-switch-thumb" />
                  </span>
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={highContrast}
                  className="vs-toggle-row"
                  onClick={() => {
                    const next = !highContrast;
                    if (setHighContrast) setHighContrast(next);
                  }}
                >
                  <div className="vs-toggle-info">
                    <span className="vs-toggle-label">{wt.highContrastLabel}</span>
                    <span className="vs-toggle-desc">{wt.highContrastDesc}</span>
                  </div>
                  <span className={`vs-switch ${highContrast ? 'is-on' : ''}`}>
                    <span className="vs-switch-thumb" />
                  </span>
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={lowBandwidthMode}
                  className="vs-toggle-row"
                  onClick={() => {
                    const next = !lowBandwidthMode;
                    if (setLowBandwidthMode) setLowBandwidthMode(next);
                  }}
                >
                  <div className="vs-toggle-info">
                    <span className="vs-toggle-label">{wt.dataSaverLabel}</span>
                    <span className="vs-toggle-desc">{wt.dataSaverDesc}</span>
                  </div>
                  <span className={`vs-switch ${lowBandwidthMode ? 'is-on' : ''}`}>
                    <span className="vs-switch-thumb" />
                  </span>
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={glassFx}
                  className="vs-toggle-row"
                  onClick={() => {
                    const nextVal = !glassFx;
                    setGlassFx(nextVal);
                    handleTogglePreference('glass_fx', nextVal, `Backdrop blur effects ${nextVal ? 'enabled' : 'disabled'}.`);
                  }}
                >
                  <div className="vs-toggle-info">
                    <span className="vs-toggle-label">Backdrop Blur Effects</span>
                    <span className="vs-toggle-desc">Translucent surfaces on top bars and modals.</span>
                  </div>
                  <span className={`vs-switch ${glassFx ? 'is-on' : ''}`}>
                    <span className="vs-switch-thumb" />
                  </span>
                </button>
              </div>
            </div>

            {/* Notifications & Guidance */}
            <div className="vs-card">
              <div className="vs-card-head">
                <div>
                  <h4 className="vs-card-title">Notifications &amp; Guidance</h4>
                  <p className="vs-card-desc">
                    Email receipt delivery, disaster alerts, and dashboard walkthrough.
                  </p>
                </div>
              </div>

              <div className="vs-toggle-list">
                <button
                  type="button"
                  role="switch"
                  aria-checked={emailNotify}
                  className="vs-toggle-row"
                  onClick={() => {
                    const nextVal = !emailNotify;
                    setEmailNotify(nextVal);
                    handleTogglePreference('email_receipts', nextVal, `Email contribution receipts ${nextVal ? 'enabled' : 'disabled'}.`, 'notifEmailReceipts');
                  }}
                >
                  <div className="vs-toggle-info">
                    <span className="vs-toggle-label">Email Contribution Receipts</span>
                    <span className="vs-toggle-desc">Send verified donation slips and Sepolia links to your inbox.</span>
                  </div>
                  <span className={`vs-switch ${emailNotify ? 'is-on' : ''}`}>
                    <span className="vs-switch-thumb" />
                  </span>
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={calamityAlerts}
                  className="vs-toggle-row"
                  onClick={() => {
                    const nextVal = !calamityAlerts;
                    setCalamityAlerts(nextVal);
                    handleTogglePreference('calamity_alerts', nextVal, `Disaster response alerts ${nextVal ? 'enabled' : 'disabled'}.`, 'notifSmsAlerts');
                  }}
                >
                  <div className="vs-toggle-info">
                    <span className="vs-toggle-label">Urgent Calamity &amp; SMS Alerts</span>
                    <span className="vs-toggle-desc">
                      {currentUser?.mobile_verified
                        ? 'Priority typhoon, earthquake, and flood alerts via verified SMS & in-app.'
                        : (
                          <>
                            Priority in-app disaster alerts.{' '}
                            <span
                              role="button"
                              tabIndex={0}
                              className="vs-otp-switch-link"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditModalOpen(true);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setEditModalOpen(true);
                                }
                              }}
                            >
                              Verify mobile for SMS →
                            </span>
                          </>
                        )}
                    </span>
                  </div>
                  <span className={`vs-switch ${calamityAlerts ? 'is-on' : ''}`}>
                    <span className="vs-switch-thumb" />
                  </span>
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={milestoneAlerts}
                  className="vs-toggle-row"
                  onClick={() => {
                    const nextVal = !milestoneAlerts;
                    setMilestoneAlerts(nextVal);
                    handleTogglePreference('milestone_updates', nextVal, `Campaign milestone updates ${nextVal ? 'enabled' : 'disabled'}.`, 'notifMilestones');
                  }}
                >
                  <div className="vs-toggle-info">
                    <span className="vs-toggle-label">Campaign Milestone Updates</span>
                    <span className="vs-toggle-desc">Alerts when tracked campaigns reach funding goals or conclude.</span>
                  </div>
                  <span className={`vs-switch ${milestoneAlerts ? 'is-on' : ''}`}>
                    <span className="vs-switch-thumb" />
                  </span>
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={proofAlerts}
                  className="vs-toggle-row"
                  onClick={() => {
                    const nextVal = !proofAlerts;
                    setProofAlerts(nextVal);
                    handleTogglePreference('disbursement_proofs', nextVal, `Disbursement proof alerts ${nextVal ? 'enabled' : 'disabled'}.`, 'notifReliefProof');
                  }}
                >
                  <div className="vs-toggle-info">
                    <span className="vs-toggle-label">Disbursement Proof Published</span>
                    <span className="vs-toggle-desc">Notify when NGOs upload audited liquidation receipts and field photos.</span>
                  </div>
                  <span className={`vs-switch ${proofAlerts ? 'is-on' : ''}`}>
                    <span className="vs-switch-thumb" />
                  </span>
                </button>

                {onStartTour && (
                  <div className="vs-action-row">
                    <div className="vs-toggle-info">
                      <span className="vs-toggle-label">Interactive Walkthrough</span>
                      <span className="vs-toggle-desc">Replay the guided tour for your portal.</span>
                    </div>
                    <button
                      type="button"
                      className="vs-subtle-btn"
                      onClick={() => {
                        try {
                          localStorage.removeItem('bbdrts_tour_donor_done');
                          localStorage.removeItem('bbdrts_tour_ngo_done');
                          if (currentUser?.id) {
                            localStorage.removeItem(`bbdrts_tour_donor_${currentUser.id}`);
                            localStorage.removeItem(`bbdrts_tour_ngo_${currentUser.id}`);
                          }
                          localStorage.setItem('bbdrts_tour_force_launch', 'true');
                          onStartTour();
                          showSuccess('Interactive onboarding walkthrough restarted.', 'Tour Launched');
                        } catch (_) {}
                      }}
                    >
                      <span>Replay Tour</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          TAB 4: SECURITY (CREDENTIALS, 2FA, SESSIONS, DANGER ZONE)
          ══════════════════════════════════════════════════════════════════ */}
      {activeTab === 'security' && (
        <div className="bbdrts-settings-pane vs-pane">

          {/* Grace Period Banner (Shown only when account deletion is scheduled) */}
          {currentUser?.deletion_scheduled_at && (
            <div className="vs-grace-banner">
              <div className="vs-grace-info">
                <div className="vs-grace-title">
                  Account Deletion Scheduled · 30-Day Grace Period Active
                </div>
                <p className="vs-grace-desc">
                  Scheduled for permanent deactivation on{' '}
                  <strong>
                    {new Date(currentUser.deletion_effective_at || Date.now()).toLocaleDateString('en-US', {
                      timeZone: 'Asia/Manila',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </strong>{' '}
                  ({Math.max(1, Math.ceil((new Date(currentUser.deletion_effective_at) - new Date()) / 86400000))} days remaining).
                  On-chain donation proofs remain archived under RA 10173.
                </p>
              </div>
              <button
                type="button"
                className="vs-primary-btn"
                onClick={handleCancelAccountDeletion}
                disabled={cancellingDeletion}
              >
                <span>{cancellingDeletion ? 'Restoring...' : 'Cancel Deletion'}</span>
              </button>
            </div>
          )}

          {/* Card 1: Sign-In & Credentials (Primary Email + Change Password) */}
          <div className="vs-card vs-card--dropdown-safe">
            <div className="vs-card-head">
              <div>
                <h4 className="vs-card-title">Sign-In &amp; Credentials</h4>
                <p className="vs-card-desc">
                  Manage your verified login email and account password.
                </p>
              </div>
            </div>

            {/* Primary Email Sub-Row */}
            <div className="vs-action-row vs-border-bottom">
              <div className="vs-toggle-info">
                <div className="vs-inline-status">
                  <span className="vs-toggle-label">{currentUser?.email || 'Authorized User Email'}</span>
                  <span className="vs-mini-pill">
                    <span className="vs-live-dot" />
                    <span>Verified</span>
                  </span>
                </div>
                <span className="vs-toggle-desc">
                  Primary login handle. Updating requires verification of the new address with an emergency cancel alert.
                </span>
              </div>
              <button
                type="button"
                className="vs-subtle-btn"
                onClick={() => {
                  setNewEmailInput('');
                  setEmailChangePassword('');
                  setEmailChangeTfaCode('');
                  setEmailChangeStep(1);
                  setEmailChangeSuccess(false);
                  setShowEmailChangeModal(true);
                }}
              >
                <span>Change Email</span>
              </button>
            </div>

            {pendingEmailChange && (
              <div className="vs-pending-email-bar">
                <div className="vs-toggle-info">
                  <span className="vs-toggle-label">
                    Pending email change to <strong className="vs-mono-val">{pendingEmailChange.newEmail}</strong>
                  </span>
                  <span className="vs-toggle-desc">
                    Check your new inbox for the confirmation link before{' '}
                    {pendingEmailChange.expiresAt
                      ? new Date(pendingEmailChange.expiresAt).toLocaleTimeString('en-US', { timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit' })
                      : 'it expires'}.
                  </span>
                </div>
                <button
                  type="button"
                  className="vs-subtle-btn"
                  onClick={handleCancelPendingEmailChange}
                  disabled={cancellingPendingEmail}
                >
                  <span>{cancellingPendingEmail ? 'Cancelling...' : 'Cancel Request'}</span>
                </button>
              </div>
            )}

            {/* Password Update Form */}
            <form onSubmit={handleChangePassword}>
              <div className="vs-form-body">
                <div className="vs-section-label" style={{ marginBottom: '12px' }}>Update Password</div>

                <div className="vs-form-field">
                  <label className="vs-field-lbl">Current Password</label>
                  <div className="vs-input-wrap">
                    <input
                      type={showCurrentPassword ? 'text' : 'password'}
                      className="vs-input"
                      placeholder="Enter current password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      className="vs-input-eye"
                      onClick={() => setShowCurrentPassword(p => !p)}
                      tabIndex="-1"
                      aria-label={showCurrentPassword ? 'Hide password' : 'Show password'}
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>
                        {showCurrentPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="vs-form-grid-2">
                  {/* New Password — Exact 1:1 Sign Up Connected Bar & Floating 5-Rule Requirements */}
                  <div className="vs-form-field vs-pwd-group">
                    <div className="vs-field-lbl-row">
                      <label htmlFor="settings-new-password" className="vs-field-lbl">New Password</label>
                      {newPassword && (
                        <span className="vs-strength-lbl" style={{ color: newPwdStrength.color }}>
                          {newPwdStrength.label}
                        </span>
                      )}
                    </div>
                    <div className="vs-input-wrap">
                      <input
                        id="settings-new-password"
                        type={showNewPassword ? 'text' : 'password'}
                        className="vs-input"
                        placeholder="Create new password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        onFocus={() => setNewPasswordFocused(true)}
                        onBlur={() => setNewPasswordFocused(false)}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        aria-describedby={newPasswordFocused ? 'settings-pwd-requirements-panel' : undefined}
                      />
                      <button
                        type="button"
                        className="vs-input-eye"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => setShowNewPassword(p => !p)}
                        tabIndex="-1"
                        aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>
                          {showNewPassword ? 'visibility_off' : 'visibility'}
                        </span>
                      </button>
                    </div>

                    {/* Permanent Connected Horizontal Password Strength Indicator (Exact AuthView Match) */}
                    <div className="vs-pwd-strength-track" aria-hidden="true">
                      <div
                        className="vs-pwd-strength-fill"
                        style={{
                          width: newPassword ? `${newPwdStrength.percent}%` : '0%',
                          backgroundColor: newPassword ? newPwdStrength.color : 'transparent'
                        }}
                      />
                    </div>

                    {/* Floating Interactive Password Requirements Checklist (only while input is active) */}
                    {newPasswordFocused && (
                      <PasswordRequirementsPopover
                        id="settings-pwd-requirements-panel"
                        requirements={newPasswordRequirements}
                        metCount={newPwdMetCount}
                      />
                    )}
                  </div>

                  {/* Confirm New Password — Exact 1:1 Sign Up Match Indicators */}
                  <div className="vs-form-field">
                    <div className="vs-field-lbl-row">
                      <label htmlFor="settings-confirm-password" className="vs-field-lbl">Confirm New Password</label>
                      {passwordsMatch && (
                        <span className="vs-match-tag is-ok">
                          <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>check_circle</span>
                          <span>Passwords Match</span>
                        </span>
                      )}
                      {passwordsMismatch && (
                        <span className="vs-match-tag is-err">
                          <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>error</span>
                          <span>Passwords Do Not Match</span>
                        </span>
                      )}
                    </div>
                    <div className="vs-input-wrap">
                      <input
                        id="settings-confirm-password"
                        type={showConfirmPassword ? 'text' : 'password'}
                        className="vs-input"
                        placeholder="Repeat new password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        autoComplete="new-password"
                      />
                      <button
                        type="button"
                        className="vs-input-eye"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => setShowConfirmPassword(p => !p)}
                        tabIndex="-1"
                        aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>
                          {showConfirmPassword ? 'visibility_off' : 'visibility'}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="vs-card-foot">
                <span className="vs-card-foot-note">
                  Passwords are encrypted with salted bcrypt hashing (10 rounds).
                </span>
                <button
                  type="submit"
                  className="vs-primary-btn vs-primary-btn--sm"
                  disabled={savingPassword || !currentPassword || newPwdMetCount < 5 || !passwordsMatch}
                >
                  <span>{savingPassword ? 'Updating...' : 'Update Password'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Card 2: Two-Factor Authentication */}
          <div className="vs-card">
            <div className="vs-card-head">
              <div>
                <h4 className="vs-card-title">Two-Factor Authentication</h4>
                <p className="vs-card-desc">
                  Require a 6-digit TOTP code from an authenticator app whenever you sign in or change credentials.
                </p>
              </div>
              <div className="vs-standing-pill">
                <span className={`vs-live-dot ${tfaStatus.enabled ? '' : 'is-off'}`} />
                <span>{tfaStatus.enabled ? 'Enabled' : 'Off'}</span>
              </div>
            </div>

            <div className="vs-action-row">
              <div className="vs-toggle-info">
                <span className="vs-toggle-label">
                  {tfaStatus.enabled ? 'Authenticator App Active' : 'Authenticator App Not Configured'}
                </span>
                <span className="vs-toggle-desc">
                  {tfaStatus.enabled
                    ? `TOTP enforced on all sign-ins. ${tfaStatus.remainingBackupCodes} of ${tfaStatus.totalBackupCodes || 8} single-use recovery codes remaining.`
                    : 'Compatible with Google Authenticator, Microsoft Authenticator, Authy, and Apple Passwords.'}
                </span>
              </div>
            </div>

            <div className="vs-card-foot">
              <span className="vs-card-foot-note">
                {tfaStatus.enabled ? 'Keep your backup recovery codes stored offline.' : 'Strongly recommended for donor & NGO accounts.'}
              </span>
              {tfaStatus.enabled ? (
                <div className="vs-foot-actions">
                  <button
                    type="button"
                    className="vs-subtle-btn"
                    onClick={() => {
                      setRegenPassword('');
                      setRegenTfaCode('');
                      setRegenNewCodes([]);
                      setRegenStep(1);
                      setCopiedRegenCodes(false);
                      setShowRegenCodesModal(true);
                    }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>key</span>
                    <span>Regenerate Backup Codes</span>
                  </button>
                  <button
                    type="button"
                    className="vs-subtle-btn"
                    onClick={() => {
                      setTfaDisablePassword('');
                      setTfaDisableCode('');
                      setTfaDisableUseBackup(false);
                      setTfaDisableStep(1);
                      setShowTfaDisableModal(true);
                    }}
                  >
                    <span>Disable 2FA</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="vs-primary-btn vs-primary-btn--sm"
                  onClick={handleStartTfaSetup}
                  disabled={tfaSubmitting || tfaLoading}
                >
                  <span>{tfaSubmitting ? 'Configuring...' : 'Set Up Authenticator'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Card 3: Active Sessions & Trusted Devices */}
          <div className="vs-card">
            <div className="vs-card-head">
              <div>
                <h4 className="vs-card-title">Active Sessions &amp; Trusted Devices</h4>
                <p className="vs-card-desc">
                  Devices currently authenticated to your account. Revoke unrecognized sessions or 30-day 2FA trust exemptions immediately.
                </p>
              </div>
              <div className="vs-foot-actions">
                <button
                  type="button"
                  className="vs-subtle-btn"
                  onClick={handleRevokeAllTrustedDevices}
                  disabled={revokingTrustedDevices}
                  title="Require a fresh 2FA code on next sign-in from all browsers"
                >
                  <span>{revokingTrustedDevices ? 'Clearing...' : 'Reset 30d Trust'}</span>
                </button>
                <button
                  type="button"
                  className="vs-subtle-btn"
                  onClick={handleRevokeAllOtherSessions}
                  disabled={revokingAllOthers || activeSessions.filter(s => !s.isCurrent).length === 0}
                >
                  <span>{revokingAllOthers ? 'Signing out...' : 'Sign Out Other Devices'}</span>
                </button>
              </div>
            </div>

            <div className="vs-sessions-list">
              {sessionsLoading && activeSessions.length === 0 ? (
                <div className="vs-empty-note">Loading active sessions...</div>
              ) : activeSessions.length === 0 ? (
                <div className="vs-empty-note">No active session records found.</div>
              ) : (
                activeSessions.map((session, idx) => (
                  <div key={session.sessionId || idx} className="vs-session-row">
                    <div className="vs-session-left">
                      <span className="vs-session-icon">
                        <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
                          {session.deviceType === 'Mobile Phone' ? 'smartphone' : session.deviceType === 'Tablet' ? 'tablet' : 'desktop_windows'}
                        </span>
                      </span>
                      <div className="vs-session-info">
                        <div className="vs-inline-status">
                          <span className="vs-toggle-label">{session.os || 'Unknown OS'} · {session.browser || 'Web Browser'}</span>
                          {session.isCurrent && (
                            <span className="vs-mini-pill">
                              <span className="vs-live-dot" />
                              <span>This Device</span>
                            </span>
                          )}
                        </div>
                        <div className="vs-session-meta">
                          <span>
                            {String(session.location || 'Regional Station')
                              .replace(/\s*\(IP:\s*[^)]+\)\s*/gi, '')
                              .trim() || 'Philippines'}
                          </span>
                          <span>·</span>
                          <span className="vs-id-code">{session.ip || '127.0.0.1'}</span>
                          <span>·</span>
                          <span>
                            {session.lastActiveAt
                              ? new Date(session.lastActiveAt).toLocaleString('en-US', { timeZone: 'Asia/Manila', dateStyle: 'short', timeStyle: 'short' })
                              : 'Active now'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {!session.isCurrent && (
                      <button
                        type="button"
                        className="vs-subtle-btn"
                        onClick={() => handleRevokeSession(session.sessionId)}
                        disabled={revokingSessionId === session.sessionId}
                      >
                        <span>{revokingSessionId === session.sessionId ? 'Revoking...' : 'Revoke'}</span>
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Card 4: Personal Security & Sign-In Activity */}
          <div className="vs-card">
            <div className="vs-card-head">
              <div>
                <h4 className="vs-card-title">Recent Security Activity</h4>
                <p className="vs-card-desc">
                  Your recent sign-ins, credential updates, 2FA changes, and session events.
                </p>
              </div>
              <button
                type="button"
                className="vs-subtle-btn"
                onClick={loadSecurityData}
                disabled={securityEventsLoading}
              >
                <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>refresh</span>
                <span>{securityEventsLoading ? 'Loading' : 'Refresh'}</span>
              </button>
            </div>

            <div className={`vs-sessions-list vs-activity-list ${showAllSecurityEvents ? 'is-expanded' : ''}`}>
              {securityEventsLoading && securityEvents.length === 0 ? (
                <div className="vs-empty-note">Loading security log...</div>
              ) : securityEvents.length === 0 ? (
                <div className="vs-empty-note">No recent security events recorded for this account yet.</div>
              ) : (
                (showAllSecurityEvents ? securityEvents : securityEvents.slice(0, 3)).map((ev, idx) => {
                  const tone = ev.status === 'FAILED' ? 'is-err' : ev.status === 'WARNING' ? 'is-warn' : 'is-ok';
                  return (
                    <div key={ev.id || idx} className="vs-activity-row">
                      <div className="vs-activity-main">
                        <span className={`vs-activity-dot ${tone}`} />
                        <div className="vs-session-info">
                          <span className="vs-toggle-label">{ev.activity}</span>
                          <div className="vs-session-meta">
                            <span>{ev.target || 'Account Security'}</span>
                            <span>·</span>
                            <span className="vs-id-code">{ev.ipAddress || '127.0.0.1'}</span>
                            <span>·</span>
                            <span>
                              {ev.createdAt
                                ? new Date(ev.createdAt).toLocaleString('en-US', { timeZone: 'Asia/Manila', dateStyle: 'short', timeStyle: 'short' })
                                : 'Recent'}
                            </span>
                          </div>
                        </div>
                      </div>
                      <span className={`vs-activity-badge ${tone}`}>{ev.status || 'INFO'}</span>
                    </div>
                  );
                })
              )}
            </div>

            {securityEvents.length > 3 && (
              <button
                type="button"
                className="vs-card-foot-action"
                onClick={() => setShowAllSecurityEvents((prev) => !prev)}
              >
                <span>
                  {showAllSecurityEvents
                    ? 'Show fewer events'
                    : `View all ${securityEvents.length} recent events`}
                </span>
                <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>
                  {showAllSecurityEvents ? 'expand_less' : 'expand_more'}
                </span>
              </button>
            )}
          </div>

          {/* Card 5: Data Portability & Danger Zone (RA 10173 Export + Sign Out + Delete Account) */}
          <div className="vs-card vs-danger-zone">
            <div className="vs-card-head">
              <div>
                <h4 className="vs-card-title vs-danger-title">Data Privacy &amp; Danger Zone</h4>
                <p className="vs-card-desc">
                  RA 10173 data portability export, session termination, and permanent account lifecycle controls.
                </p>
              </div>
            </div>

            <div className="vs-toggle-list">
              <div className="vs-action-row">
                <div className="vs-toggle-info">
                  <span className="vs-toggle-label">Download My Data (RA 10173)</span>
                  <span className="vs-toggle-desc">Export a JSON archive of your profile, verified contribution records, on-chain hashes, and security activity.</span>
                </div>
                <button
                  type="button"
                  className="vs-subtle-btn"
                  onClick={handleExportMyData}
                  disabled={exportingData}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>download</span>
                  <span>{exportingData ? 'Exporting...' : 'Export JSON'}</span>
                </button>
              </div>

              <div className="vs-action-row">
                <div className="vs-toggle-info">
                  <span className="vs-toggle-label">Sign Out</span>
                  <span className="vs-toggle-desc">End your active session on this browser. You can sign back in anytime.</span>
                </div>
                <button
                  type="button"
                  className="vs-subtle-btn"
                  onClick={handleLogout}
                >
                  <span>Sign Out</span>
                </button>
              </div>

              <div className="vs-action-row">
                <div className="vs-toggle-info">
                  <span className="vs-toggle-label">Delete Account</span>
                  <span className="vs-toggle-desc">
                    30-day grace period with 1-click restoration. Historical blockchain proofs remain archived per RA 10173.
                  </span>
                </div>
                {currentUser?.deletion_scheduled_at ? (
                  <button
                    type="button"
                    className="vs-subtle-btn"
                    onClick={handleCancelAccountDeletion}
                    disabled={cancellingDeletion}
                  >
                    <span>Cancel Deletion</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    className="vs-danger-btn"
                    onClick={() => {
                      setDeleteConfirmationPhrase('');
                      setDeletePassword('');
                      setDelete2faCode('');
                      setDeleteWizardStep(1);
                      setShowDeleteAccountModal(true);
                    }}
                  >
                    <span>Request Deletion</span>
                  </button>
                )}
              </div>
            </div>
          </div>

        </div>
      )}

      </div>

      {/* ── Edit Profile Modal (Single Source of Truth) ── */}
      {editModalOpen && (
        <EditProfileModal
          currentUser={currentUser}
          onClose={() => setEditModalOpen(false)}
          onProfileUpdated={(updated) => {
            if (onProfileUpdated) onProfileUpdated(updated);
          }}
          theme={theme}
          setTheme={setTheme}
        />
      )}

      {/* ── NGO Public Profile Modal Preview ── */}
      {previewNgoModalOpen && (
        <NgoProfileModal
          isOpen={previewNgoModalOpen}
          onClose={() => setPreviewNgoModalOpen(false)}
          orgId={selectedNgoId}
          theme={theme}
        />
      )}

      {/* ══════════════════════════════════════════════════════════════════
          TWO-FACTOR AUTHENTICATION (2FA) SETUP MODAL (3-STEP DIALOG)
          ══════════════════════════════════════════════════════════════════ */}
      {showTfaSetupModal && tfaSetupData && createPortal(
        <div
          className="vs-modal-backdrop"
          onClick={(e) => { if (e.target === e.currentTarget && !tfaSubmitting) setShowTfaSetupModal(false); }}
        >
          <div className="vs-modal-card" style={{ maxWidth: '450px' }}>
            <div className="vs-modal-head">
              <div className="vs-modal-head-left">
                <div className="vs-modal-icon">
                  <span className="material-symbols-outlined">verified_user</span>
                </div>
                <div className="vs-modal-title-wrap">
                  <h3 className="vs-modal-title">Set Up Two-Factor Authentication</h3>
                  <p className="vs-modal-sub">
                    {tfaWizardStep === 1
                      ? 'Scan the QR code with your authenticator app'
                      : tfaWizardStep === 2
                        ? 'Save your single-use recovery codes offline'
                        : 'Verify with a 6-digit code to activate 2FA'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="vs-modal-close"
                onClick={() => setShowTfaSetupModal(false)}
                title="Close"
              >
                <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>close</span>
              </button>
            </div>

            {tfaWizardStep === 1 && (
              <div className="vs-modal-form">
                <div className="vs-modal-body">
                  <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-muted, #71717a)', lineHeight: 1.5 }}>
                    Open Google Authenticator, Microsoft Authenticator, Authy, or Apple Passwords and scan the code below.
                  </p>
                  <div className="security-qr-frame">
                    <img src={tfaSetupData.qrCode} alt="2FA QR Code" style={{ width: '136px', height: '136px', display: 'block' }} />
                  </div>
                  <div className="vs-form-field">
                    <label className="vs-field-lbl">Can&apos;t scan? Enter setup key manually</label>
                    <div className="vs-modal-input-wrap">
                      <span className="material-symbols-outlined vs-modal-input-icon">key</span>
                      <input
                        type="text"
                        readOnly
                        className="vs-modal-input"
                        value={tfaSetupData.secret}
                        style={{ fontFamily: 'var(--font-mono, monospace)', letterSpacing: '0.04em', paddingRight: '38px', fontSize: '0.78rem' }}
                      />
                      <button
                        type="button"
                        className="vs-input-eye"
                        title="Copy secret key"
                        onClick={() => {
                          navigator.clipboard.writeText(tfaSetupData.secret);
                          setCopiedSecret(true);
                          setTimeout(() => setCopiedSecret(false), 2000);
                        }}
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>
                          {copiedSecret ? 'check' : 'content_copy'}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="vs-modal-foot">
                  <div className="vs-modal-steps">
                    <div className="vs-modal-step-dots">
                      <span className="vs-modal-step-dot is-active" />
                      <span className="vs-modal-step-dot" />
                      <span className="vs-modal-step-dot" />
                    </div>
                    <span>Step 1 of 3</span>
                  </div>
                  <div className="vs-modal-actions">
                    <button
                      type="button"
                      className="vs-modal-btn-cancel"
                      onClick={() => setShowTfaSetupModal(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="vs-modal-btn-primary"
                      onClick={() => setTfaWizardStep(2)}
                    >
                      <span>Continue</span>
                      <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>arrow_forward</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {tfaWizardStep === 2 && (
              <div className="vs-modal-form">
                <div className="vs-modal-body">
                  <div className="vs-form-field">
                    <div className="vs-field-lbl-row">
                      <label className="vs-field-lbl">Emergency Recovery Codes</label>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '12px' }}>
                        <button
                          type="button"
                          className="vs-modal-inline-action"
                          onClick={() => handleDownloadBackupCodesTxt(tfaSetupData.recoveryCodes)}
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>download</span>
                          <span>Download .txt</span>
                        </button>
                        <button
                          type="button"
                          className="vs-modal-inline-action"
                          onClick={() => {
                            navigator.clipboard.writeText(tfaSetupData.recoveryCodes.join('\n'));
                            setCopiedCodes(true);
                            setTimeout(() => setCopiedCodes(false), 2000);
                          }}
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>
                            {copiedCodes ? 'check' : 'content_copy'}
                          </span>
                          <span>{copiedCodes ? 'Copied' : 'Copy All'}</span>
                        </button>
                      </div>
                    </div>
                    <p style={{ margin: '0 0 4px 0', fontSize: '0.75rem', color: 'var(--text-muted, #71717a)', lineHeight: 1.45 }}>
                      Store these 8 single-use codes safely. If you lose your device, you can sign in using one of these codes.
                    </p>
                    <div className="security-backup-grid">
                      {tfaSetupData.recoveryCodes.map((code, idx) => (
                        <div key={idx} className="security-backup-pill">{code}</div>
                      ))}
                    </div>
                  </div>

                  <div className="vs-modal-callout is-accent">
                    <span className="material-symbols-outlined">verified</span>
                    <span>Make sure you have copied or downloaded these recovery codes before continuing to verification.</span>
                  </div>
                </div>

                <div className="vs-modal-foot">
                  <div className="vs-modal-steps">
                    <div className="vs-modal-step-dots">
                      <span className="vs-modal-step-dot is-done" />
                      <span className="vs-modal-step-dot is-active" />
                      <span className="vs-modal-step-dot" />
                    </div>
                    <span>Step 2 of 3</span>
                  </div>
                  <div className="vs-modal-actions">
                    <button
                      type="button"
                      className="vs-modal-btn-cancel"
                      onClick={() => setTfaWizardStep(1)}
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      className="vs-modal-btn-primary"
                      onClick={() => setTfaWizardStep(3)}
                    >
                      <span>Continue</span>
                      <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>arrow_forward</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {tfaWizardStep === 3 && (
              <form onSubmit={handleConfirmEnableTfa} className="vs-modal-form">
                <div className="vs-modal-body">
                  <div className="vs-modal-otp-stage">
                    <p className="vs-modal-otp-title">Enter 6-Digit Authenticator Code</p>
                    <p className="vs-modal-otp-desc">
                      Enter the 6-digit verification code currently shown in your authenticator app.
                    </p>
                    <OtpPinBoxes
                      value={tfaVerificationCode}
                      onChange={setTfaVerificationCode}
                      autoFocus={true}
                      onComplete={(code) => {
                        if (!tfaSubmitting && code.length === 6) {
                          handleConfirmEnableTfa(null, code);
                        }
                      }}
                      onSubmit={(e, code) => handleConfirmEnableTfa(e, code || tfaVerificationCode)}
                    />
                  </div>

                  <div className="vs-modal-callout is-accent">
                    <span className="material-symbols-outlined">shield</span>
                    <span>Once active, signing in on new devices will require a 6-digit authenticator code.</span>
                  </div>
                </div>

                <div className="vs-modal-foot">
                  <div className="vs-modal-steps">
                    <div className="vs-modal-step-dots">
                      <span className="vs-modal-step-dot is-done" />
                      <span className="vs-modal-step-dot is-done" />
                      <span className="vs-modal-step-dot is-active" />
                    </div>
                    <span>Step 3 of 3</span>
                  </div>
                  <div className="vs-modal-actions">
                    <button
                      type="button"
                      className="vs-modal-btn-cancel"
                      onClick={() => setTfaWizardStep(2)}
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      className="vs-modal-btn-primary"
                      disabled={tfaSubmitting || tfaVerificationCode.replace(/\D/g, '').length !== 6}
                    >
                      {tfaSubmitting ? (
                        <>
                          <span className="spinner-before"></span>
                          <span>Enabling...</span>
                        </>
                      ) : (
                        <>
                          <span>Verify &amp; Enable</span>
                          <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>check</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>,
        document.body
      )}

      {/* ══════════════════════════════════════════════════════════════════
          TWO-FACTOR AUTHENTICATION (2FA) DISABLE MODAL (2-STEP DIALOG)
          ══════════════════════════════════════════════════════════════════ */}
      {showTfaDisableModal && createPortal(
        <div
          className="vs-modal-backdrop"
          onClick={(e) => { if (e.target === e.currentTarget && !tfaSubmitting) setShowTfaDisableModal(false); }}
        >
          <div className="vs-modal-card" style={{ maxWidth: '430px' }}>
            <div className="vs-modal-head">
              <div className="vs-modal-head-left">
                <div className="vs-modal-icon is-danger">
                  <span className="material-symbols-outlined">lock_open</span>
                </div>
                <div className="vs-modal-title-wrap">
                  <h3 className="vs-modal-title">Disable Two-Factor Authentication</h3>
                  <p className="vs-modal-sub">
                    {tfaDisableStep === 1 ? 'Confirm your account password to continue' : 'Verify with your authenticator or backup code'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="vs-modal-close"
                onClick={() => setShowTfaDisableModal(false)}
                title="Close"
              >
                <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>close</span>
              </button>
            </div>

            {tfaDisableStep === 1 ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!tfaDisablePassword) return;
                  setTfaDisableCode('');
                  setTfaDisableStep(2);
                }}
                className="vs-modal-form"
              >
                <div className="vs-modal-body">
                  <div className="vs-modal-callout is-danger">
                    <span className="material-symbols-outlined">warning</span>
                    <span>Disabling two-factor authentication reduces your account security. Future sign-ins will only require your password.</span>
                  </div>

                  <div className="vs-form-field">
                    <label className="vs-field-lbl">Current password</label>
                    <div className="vs-modal-input-wrap">
                      <span className="material-symbols-outlined vs-modal-input-icon">lock</span>
                      <input
                        type="password"
                        className="vs-modal-input"
                        placeholder="Enter current password"
                        value={tfaDisablePassword}
                        onChange={e => setTfaDisablePassword(e.target.value)}
                        required
                        autoFocus
                      />
                    </div>
                  </div>
                </div>

                <div className="vs-modal-foot">
                  <div className="vs-modal-steps">
                    <div className="vs-modal-step-dots">
                      <span className="vs-modal-step-dot is-active" />
                      <span className="vs-modal-step-dot" />
                    </div>
                    <span>Step 1 of 2</span>
                  </div>
                  <div className="vs-modal-actions">
                    <button
                      type="button"
                      className="vs-modal-btn-cancel"
                      onClick={() => setShowTfaDisableModal(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="vs-modal-btn-primary"
                      disabled={!tfaDisablePassword}
                    >
                      <span>Continue</span>
                      <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>arrow_forward</span>
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              <form onSubmit={handleConfirmDisableTfa} className="vs-modal-form">
                <div className="vs-modal-body">
                  {tfaDisableUseBackup ? (
                    <div className="vs-form-field">
                      <div className="vs-field-lbl-row">
                        <label className="vs-field-lbl">Backup recovery code</label>
                        <button
                          type="button"
                          className="vs-otp-switch-link"
                          onClick={() => {
                            setTfaDisableUseBackup(false);
                            setTfaDisableCode('');
                          }}
                        >
                          Use 6-digit code instead
                        </button>
                      </div>
                      <p style={{ margin: '0 0 4px 0', fontSize: '0.75rem', color: 'var(--text-muted, #71717a)', lineHeight: 1.45 }}>
                        Enter one of your single-use emergency backup codes to confirm disabling 2FA.
                      </p>
                      <div className="vs-modal-input-wrap">
                        <span className="material-symbols-outlined vs-modal-input-icon">key</span>
                        <input
                          type="text"
                          className="vs-modal-input"
                          name="bbdrts-recovery-code"
                          autoComplete="off"
                          placeholder="XXXX-XXXX"
                          value={tfaDisableCode}
                          onChange={e => setTfaDisableCode(e.target.value.toUpperCase().trim().slice(0, 12))}
                          style={{ fontFamily: 'var(--font-mono, monospace)', letterSpacing: '0.06em' }}
                          autoFocus
                          required
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="vs-modal-otp-stage">
                      <p className="vs-modal-otp-title">Enter 6-Digit Authenticator Code</p>
                      <p className="vs-modal-otp-desc">
                        Open your authenticator app and enter the current 6-digit code to disable 2FA.
                      </p>
                      <OtpPinBoxes
                        value={tfaDisableCode}
                        onChange={setTfaDisableCode}
                        autoFocus={true}
                      />
                      <button
                        type="button"
                        className="vs-otp-switch-link"
                        style={{ marginTop: '6px' }}
                        onClick={() => {
                          setTfaDisableUseBackup(true);
                          setTfaDisableCode('');
                        }}
                      >
                        Use a backup recovery code instead
                      </button>
                    </div>
                  )}
                </div>

                <div className="vs-modal-foot">
                  <div className="vs-modal-steps">
                    <div className="vs-modal-step-dots">
                      <span className="vs-modal-step-dot is-done" />
                      <span className="vs-modal-step-dot is-active" />
                    </div>
                    <span>Step 2 of 2</span>
                  </div>
                  <div className="vs-modal-actions">
                    <button
                      type="button"
                      className="vs-modal-btn-cancel"
                      onClick={() => setTfaDisableStep(1)}
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      className="vs-modal-btn-danger"
                      disabled={
                        tfaSubmitting ||
                        !tfaDisablePassword ||
                        (tfaDisableUseBackup ? tfaDisableCode.trim().length < 6 : tfaDisableCode.replace(/\D/g, '').length !== 6)
                      }
                    >
                      {tfaSubmitting ? (
                        <>
                          <span className="spinner-before"></span>
                          <span>Disabling...</span>
                        </>
                      ) : (
                        <>
                          <span>Disable 2FA</span>
                          <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>lock_open</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>,
        document.body
      )}

      {/* ══════════════════════════════════════════════════════════════════
          PASSWORD UPDATE 2FA VERIFICATION MODAL (DEDICATED STEP)
          ══════════════════════════════════════════════════════════════════ */}
      {showPasswordTfaModal && createPortal(
        <div
          className="vs-modal-backdrop"
          onClick={(e) => { if (e.target === e.currentTarget && !savingPassword) setShowPasswordTfaModal(false); }}
        >
          <div className="vs-modal-card" style={{ maxWidth: '420px' }}>
            <div className="vs-modal-head">
              <div className="vs-modal-head-left">
                <div className="vs-modal-icon">
                  <span className="material-symbols-outlined">verified_user</span>
                </div>
                <div className="vs-modal-title-wrap">
                  <h3 className="vs-modal-title">Verify Identity</h3>
                  <p className="vs-modal-sub">Confirm your 6-digit code to save your new password</p>
                </div>
              </div>
              <button
                type="button"
                className="vs-modal-close"
                onClick={() => setShowPasswordTfaModal(false)}
                title="Close"
              >
                <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>close</span>
              </button>
            </div>

            <form onSubmit={handleChangePassword} className="vs-modal-form">
              <div className="vs-modal-body">
                <div className="vs-modal-otp-stage">
                  <p className="vs-modal-otp-title">6-Digit Authenticator Code</p>
                  <p className="vs-modal-otp-desc">
                    Open your authenticator app and enter the current 6-digit verification code.
                  </p>
                  <OtpPinBoxes
                    value={passwordTfaCode}
                    onChange={setPasswordTfaCode}
                    autoFocus={true}
                    onComplete={(code) => {
                      if (!savingPassword && code.length === 6) {
                        handleChangePassword(null, code);
                      }
                    }}
                    onSubmit={(e, code) => handleChangePassword(e, code || passwordTfaCode)}
                  />
                </div>
              </div>

              <div className="vs-modal-foot is-end">
                <div className="vs-modal-actions">
                  <button
                    type="button"
                    className="vs-modal-btn-cancel"
                    onClick={() => setShowPasswordTfaModal(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="vs-modal-btn-primary"
                    disabled={savingPassword || passwordTfaCode.replace(/\D/g, '').length !== 6}
                  >
                    {savingPassword ? (
                      <>
                        <span className="spinner-before"></span>
                        <span>Updating...</span>
                      </>
                    ) : (
                      <>
                        <span>Verify &amp; Update</span>
                        <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>check</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ══════════════════════════════════════════════════════════════════
          REGENERATE 2FA BACKUP RECOVERY CODES MODAL (2-STEP DIALOG)
          ══════════════════════════════════════════════════════════════════ */}
      {showRegenCodesModal && createPortal(
        <div
          className="vs-modal-backdrop"
          onClick={(e) => { if (e.target === e.currentTarget && !regenSubmitting) setShowRegenCodesModal(false); }}
        >
          <div className="vs-modal-card" style={{ maxWidth: '440px' }}>
            <div className="vs-modal-head">
              <div className="vs-modal-head-left">
                <div className={`vs-modal-icon ${regenNewCodes.length > 0 ? '' : 'is-warn'}`}>
                  <span className="material-symbols-outlined">key</span>
                </div>
                <div className="vs-modal-title-wrap">
                  <h3 className="vs-modal-title">Regenerate Recovery Codes</h3>
                  <p className="vs-modal-sub">
                    {regenNewCodes.length > 0
                      ? 'Save your 8 new single-use recovery codes'
                      : regenStep === 1
                        ? 'Confirm your account password to continue'
                        : 'Enter your 6-digit authenticator code'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="vs-modal-close"
                onClick={() => setShowRegenCodesModal(false)}
                title="Close"
              >
                <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>close</span>
              </button>
            </div>

            {regenNewCodes.length > 0 ? (
              <div className="vs-modal-form">
                <div className="vs-modal-body">
                  <div className="vs-form-field">
                    <div className="vs-field-lbl-row">
                      <label className="vs-field-lbl">New Single-Use Recovery Codes</label>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '12px' }}>
                        <button
                          type="button"
                          className="vs-modal-inline-action"
                          onClick={() => handleDownloadBackupCodesTxt(regenNewCodes)}
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>download</span>
                          <span>Download .txt</span>
                        </button>
                        <button
                          type="button"
                          className="vs-modal-inline-action"
                          onClick={() => {
                            navigator.clipboard.writeText(regenNewCodes.join('\n'));
                            setCopiedRegenCodes(true);
                            setTimeout(() => setCopiedRegenCodes(false), 2000);
                          }}
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>
                            {copiedRegenCodes ? 'check' : 'content_copy'}
                          </span>
                          <span>{copiedRegenCodes ? 'Copied' : 'Copy All'}</span>
                        </button>
                      </div>
                    </div>
                    <p style={{ margin: '0 0 4px 0', fontSize: '0.75rem', color: 'var(--text-muted, #71717a)', lineHeight: 1.45 }}>
                      Save these 8 codes offline now. All previous unused recovery codes have been permanently invalidated.
                    </p>
                    <div className="security-backup-grid">
                      {regenNewCodes.map((code, idx) => (
                        <div key={idx} className="security-backup-pill">{code}</div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="vs-modal-foot is-end">
                  <div className="vs-modal-actions">
                    <button
                      type="button"
                      className="vs-modal-btn-primary"
                      onClick={() => {
                        setShowRegenCodesModal(false);
                        setRegenNewCodes([]);
                        setRegenPassword('');
                        setRegenTfaCode('');
                        setRegenStep(1);
                      }}
                    >
                      <span>I Have Saved My Codes</span>
                      <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>check</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : regenStep === 1 ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!regenPassword) return;
                  setRegenTfaCode('');
                  setRegenStep(2);
                }}
                className="vs-modal-form"
              >
                <div className="vs-modal-body">
                  <div className="vs-modal-callout is-warn">
                    <span className="material-symbols-outlined">warning</span>
                    <span>Generating a new set will immediately invalidate any remaining unused recovery codes.</span>
                  </div>

                  <div className="vs-form-field">
                    <label className="vs-field-lbl">Current password</label>
                    <div className="vs-modal-input-wrap">
                      <span className="material-symbols-outlined vs-modal-input-icon">lock</span>
                      <input
                        type="password"
                        className="vs-modal-input"
                        placeholder="Enter current password"
                        value={regenPassword}
                        onChange={(e) => setRegenPassword(e.target.value)}
                        required
                        autoFocus
                      />
                    </div>
                  </div>
                </div>

                <div className="vs-modal-foot">
                  <div className="vs-modal-steps">
                    <div className="vs-modal-step-dots">
                      <span className="vs-modal-step-dot is-active" />
                      <span className="vs-modal-step-dot" />
                    </div>
                    <span>Step 1 of 2</span>
                  </div>
                  <div className="vs-modal-actions">
                    <button
                      type="button"
                      className="vs-modal-btn-cancel"
                      onClick={() => setShowRegenCodesModal(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="vs-modal-btn-primary"
                      disabled={!regenPassword}
                    >
                      <span>Continue</span>
                      <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>arrow_forward</span>
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              <form onSubmit={handleRegenerateBackupCodes} className="vs-modal-form">
                <div className="vs-modal-body">
                  <div className="vs-modal-otp-stage">
                    <p className="vs-modal-otp-title">6-Digit Authenticator Code</p>
                    <p className="vs-modal-otp-desc">
                      Enter the 6-digit code from your authenticator app to issue 8 fresh recovery codes.
                    </p>
                    <OtpPinBoxes
                      value={regenTfaCode}
                      onChange={setRegenTfaCode}
                      autoFocus={true}
                    />
                  </div>
                </div>

                <div className="vs-modal-foot">
                  <div className="vs-modal-steps">
                    <div className="vs-modal-step-dots">
                      <span className="vs-modal-step-dot is-done" />
                      <span className="vs-modal-step-dot is-active" />
                    </div>
                    <span>Step 2 of 2</span>
                  </div>
                  <div className="vs-modal-actions">
                    <button
                      type="button"
                      className="vs-modal-btn-cancel"
                      onClick={() => setRegenStep(1)}
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      className="vs-modal-btn-primary"
                      disabled={regenSubmitting || !regenPassword || regenTfaCode.length !== 6}
                    >
                      {regenSubmitting ? (
                        <>
                          <span className="spinner-before"></span>
                          <span>Generating...</span>
                        </>
                      ) : (
                        <>
                          <span>Generate Codes</span>
                          <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>autorenew</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>,
        document.body
      )}

      {/* ══════════════════════════════════════════════════════════════════
          CHANGE ACCOUNT EMAIL ADDRESS MODAL (2-STEP WHEN 2FA ACTIVE)
          ══════════════════════════════════════════════════════════════════ */}
      {showEmailChangeModal && createPortal(
        <div
          className="vs-modal-backdrop"
          onClick={(e) => { if (e.target === e.currentTarget && !emailChangeSubmitting) setShowEmailChangeModal(false); }}
        >
          <div className="vs-modal-card" style={{ maxWidth: '440px' }}>
            <div className="vs-modal-head">
              <div className="vs-modal-head-left">
                <div className="vs-modal-icon">
                  <span className="material-symbols-outlined">mark_email_read</span>
                </div>
                <div className="vs-modal-title-wrap">
                  <h3 className="vs-modal-title">Change Account Email</h3>
                  <p className="vs-modal-sub">
                    {emailChangeSuccess
                      ? 'Verification link dispatched to your inbox'
                      : tfaStatus.enabled
                        ? (emailChangeStep === 1 ? 'Enter your new email address and password' : 'Confirm with your 6-digit authenticator code')
                        : 'Update your primary sign-in email with dual verification'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="vs-modal-close"
                onClick={() => setShowEmailChangeModal(false)}
                title="Close"
              >
                <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>close</span>
              </button>
            </div>

            {emailChangeSuccess ? (
              <div className="vs-modal-form">
                <div className="vs-modal-body">
                  <div className="vs-modal-callout is-accent">
                    <span className="material-symbols-outlined">verified</span>
                    <span>Confirmation link sent to <strong>{newEmailInput}</strong>. Check your inbox and click the link within 60 minutes to finalize your email change.</span>
                  </div>
                </div>
                <div className="vs-modal-foot is-end">
                  <div className="vs-modal-actions">
                    <button
                      type="button"
                      className="vs-modal-btn-primary"
                      onClick={() => setShowEmailChangeModal(false)}
                    >
                      <span>Done</span>
                      <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>check</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (!tfaStatus.enabled || emailChangeStep === 1) ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newEmailInput || !emailChangePassword) return;
                  if (newEmailInput.trim().toLowerCase() === (currentUser?.email || '').trim().toLowerCase()) {
                    showError('The new email address cannot be the same as your current email address.', 'Invalid Email');
                    return;
                  }
                  if (tfaStatus.enabled) {
                    setEmailChangeTfaCode('');
                    setEmailChangeStep(2);
                  } else {
                    handleRequestEmailChange(e);
                  }
                }}
                className="vs-modal-form"
              >
                <div className="vs-modal-body">
                  <div className="vs-modal-callout is-accent">
                    <span className="material-symbols-outlined">verified</span>
                    <span>A 60-minute verification link will be sent to your new email. Your current address (<strong>{currentUser?.email}</strong>) will also receive an alert with an immediate cancel link.</span>
                  </div>

                  <div className="vs-form-field">
                    <label className="vs-field-lbl">New email address</label>
                    <div className="vs-modal-input-wrap">
                      <span className="material-symbols-outlined vs-modal-input-icon">mail</span>
                      <input
                        type="email"
                        className="vs-modal-input"
                        placeholder="name@example.com"
                        value={newEmailInput}
                        onChange={e => setNewEmailInput(e.target.value)}
                        required
                        autoFocus
                      />
                    </div>
                  </div>

                  <div className="vs-form-field">
                    <label className="vs-field-lbl">Current password</label>
                    <div className="vs-modal-input-wrap">
                      <span className="material-symbols-outlined vs-modal-input-icon">lock</span>
                      <input
                        type="password"
                        className="vs-modal-input"
                        placeholder="Enter current password"
                        value={emailChangePassword}
                        onChange={e => setEmailChangePassword(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className={`vs-modal-foot ${tfaStatus.enabled ? '' : 'is-end'}`}>
                  {tfaStatus.enabled && (
                    <div className="vs-modal-steps">
                      <div className="vs-modal-step-dots">
                        <span className="vs-modal-step-dot is-active" />
                        <span className="vs-modal-step-dot" />
                      </div>
                      <span>Step 1 of 2</span>
                    </div>
                  )}
                  <div className="vs-modal-actions">
                    <button
                      type="button"
                      className="vs-modal-btn-cancel"
                      onClick={() => setShowEmailChangeModal(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="vs-modal-btn-primary"
                      disabled={emailChangeSubmitting || !newEmailInput || !emailChangePassword}
                    >
                      {tfaStatus.enabled ? (
                        <>
                          <span>Continue</span>
                          <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>arrow_forward</span>
                        </>
                      ) : emailChangeSubmitting ? (
                        <>
                          <span className="spinner-before"></span>
                          <span>Sending...</span>
                        </>
                      ) : (
                        <>
                          <span>Send Verification Link</span>
                          <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>send</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              <form onSubmit={handleRequestEmailChange} className="vs-modal-form">
                <div className="vs-modal-body">
                  <div className="vs-modal-otp-stage">
                    <p className="vs-modal-otp-title">6-Digit Authenticator Code</p>
                    <p className="vs-modal-otp-desc">
                      Confirm updating your login email to <strong>{newEmailInput}</strong> with your 6-digit authenticator code.
                    </p>
                    <OtpPinBoxes
                      value={emailChangeTfaCode}
                      onChange={setEmailChangeTfaCode}
                      autoFocus={true}
                    />
                  </div>
                </div>

                <div className="vs-modal-foot">
                  <div className="vs-modal-steps">
                    <div className="vs-modal-step-dots">
                      <span className="vs-modal-step-dot is-done" />
                      <span className="vs-modal-step-dot is-active" />
                    </div>
                    <span>Step 2 of 2</span>
                  </div>
                  <div className="vs-modal-actions">
                    <button
                      type="button"
                      className="vs-modal-btn-cancel"
                      onClick={() => setEmailChangeStep(1)}
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      className="vs-modal-btn-primary"
                      disabled={emailChangeSubmitting || emailChangeTfaCode.length < 6}
                    >
                      {emailChangeSubmitting ? (
                        <>
                          <span className="spinner-before"></span>
                          <span>Sending...</span>
                        </>
                      ) : (
                        <>
                          <span>Send Link</span>
                          <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>send</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>,
        document.body
      )}

      {/* ══════════════════════════════════════════════════════════════════
          MULTI-STEP ACCOUNT DELETION MODAL (30-DAY GRACE PERIOD)
          ══════════════════════════════════════════════════════════════════ */}
      {showDeleteAccountModal && createPortal(
        <div
          className="vs-modal-backdrop"
          onClick={(e) => { if (e.target === e.currentTarget && !deleteSubmitting) setShowDeleteAccountModal(false); }}
        >
          <div className="vs-modal-card" style={{ maxWidth: '450px' }}>
            <div className="vs-modal-head">
              <div className="vs-modal-head-left">
                <div className="vs-modal-icon is-danger">
                  <span className="material-symbols-outlined">person_remove</span>
                </div>
                <div className="vs-modal-title-wrap">
                  <h3 className="vs-modal-title">Request Account Deletion</h3>
                  <p className="vs-modal-sub">
                    {deleteWizardStep === 1
                      ? '30-day grace period safeguard & audit policy'
                      : deleteWizardStep === 2
                        ? 'Confirm phrase and account password'
                        : 'Verify with your 6-digit authenticator code'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="vs-modal-close"
                onClick={() => setShowDeleteAccountModal(false)}
                title="Close"
              >
                <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>close</span>
              </button>
            </div>

            {deleteWizardStep === 1 ? (
              <div className="vs-modal-form">
                <div className="vs-modal-body">
                  <div className="vs-modal-callout is-danger">
                    <span className="material-symbols-outlined">warning</span>
                    <div>
                      <strong style={{ display: 'block', marginBottom: '2px' }}>Mandatory 30-Day Grace Period</strong>
                      Your account will enter a 30-day scheduled closure. You can cancel deletion and restore full access anytime during this period by signing back in.
                    </div>
                  </div>

                  <div className="vs-modal-callout is-accent">
                    <span className="material-symbols-outlined">verified</span>
                    <div>
                      <strong style={{ display: 'block', marginBottom: '2px' }}>Compliance &amp; Audit Retention (RA 10173)</strong>
                      Historical donations, relief disbursements, and blockchain verification proofs remain preserved in immutable audit archives.
                    </div>
                  </div>

                  <div className="vs-form-field">
                    <label className="vs-field-lbl">Reason for closure (optional)</label>
                    <div className="vs-modal-input-wrap">
                      <span className="material-symbols-outlined vs-modal-input-icon">help_outline</span>
                      <select
                        className="vs-modal-select"
                        value={deleteReason}
                        onChange={e => setDeleteReason(e.target.value)}
                      >
                        <option value="Personal reasons / switching email">Personal reasons / switching email</option>
                        <option value="No longer actively donating or requesting relief">No longer actively donating or requesting relief</option>
                        <option value="Privacy or data retention preferences">Privacy or data retention preferences</option>
                        <option value="Created duplicate test account">Created duplicate test account</option>
                        <option value="Other administrative reason">Other administrative reason</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="vs-modal-foot">
                  <div className="vs-modal-steps">
                    <div className="vs-modal-step-dots">
                      <span className="vs-modal-step-dot is-active" />
                      <span className="vs-modal-step-dot" />
                      {tfaStatus.enabled && <span className="vs-modal-step-dot" />}
                    </div>
                    <span>Step 1 of {tfaStatus.enabled ? 3 : 2}</span>
                  </div>
                  <div className="vs-modal-actions">
                    <button
                      type="button"
                      className="vs-modal-btn-cancel"
                      onClick={() => setShowDeleteAccountModal(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="vs-modal-btn-danger"
                      onClick={() => setDeleteWizardStep(2)}
                    >
                      <span>Continue</span>
                      <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>arrow_forward</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : deleteWizardStep === 2 ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (deleteConfirmationPhrase.trim() !== 'DELETE MY ACCOUNT' || !deletePassword) return;
                  if (tfaStatus.enabled) {
                    setDelete2faCode('');
                    setDeleteWizardStep(3);
                  } else {
                    handleRequestAccountDeletion(e);
                  }
                }}
                className="vs-modal-form"
              >
                <div className="vs-modal-body">
                  <div className="vs-modal-callout is-danger">
                    <span className="material-symbols-outlined">lock</span>
                    <span>To prevent accidental closure, type <strong>DELETE MY ACCOUNT</strong> and enter your current password below.</span>
                  </div>

                  <div className="vs-form-field">
                    <label className="vs-field-lbl">Confirmation phrase</label>
                    <div className="vs-modal-input-wrap">
                      <span className="material-symbols-outlined vs-modal-input-icon">edit_note</span>
                      <input
                        type="text"
                        className="vs-modal-input"
                        placeholder="DELETE MY ACCOUNT"
                        value={deleteConfirmationPhrase}
                        onChange={e => setDeleteConfirmationPhrase(e.target.value)}
                        required
                        autoFocus
                        style={{ fontFamily: 'var(--font-mono, monospace)', letterSpacing: '0.04em' }}
                      />
                    </div>
                  </div>

                  <div className="vs-form-field">
                    <label className="vs-field-lbl">Current password</label>
                    <div className="vs-modal-input-wrap">
                      <span className="material-symbols-outlined vs-modal-input-icon">lock</span>
                      <input
                        type="password"
                        className="vs-modal-input"
                        placeholder="Enter current password"
                        value={deletePassword}
                        onChange={e => setDeletePassword(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className="vs-modal-foot">
                  <div className="vs-modal-steps">
                    <div className="vs-modal-step-dots">
                      <span className="vs-modal-step-dot is-done" />
                      <span className="vs-modal-step-dot is-active" />
                      {tfaStatus.enabled && <span className="vs-modal-step-dot" />}
                    </div>
                    <span>Step 2 of {tfaStatus.enabled ? 3 : 2}</span>
                  </div>
                  <div className="vs-modal-actions">
                    <button
                      type="button"
                      className="vs-modal-btn-cancel"
                      onClick={() => setDeleteWizardStep(1)}
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      className="vs-modal-btn-danger"
                      disabled={deleteSubmitting || deleteConfirmationPhrase.trim() !== 'DELETE MY ACCOUNT' || !deletePassword}
                    >
                      {tfaStatus.enabled ? (
                        <>
                          <span>Continue</span>
                          <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>arrow_forward</span>
                        </>
                      ) : deleteSubmitting ? (
                        <>
                          <span className="spinner-before"></span>
                          <span>Scheduling...</span>
                        </>
                      ) : (
                        <>
                          <span>Schedule Deletion</span>
                          <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>person_remove</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              <form onSubmit={handleRequestAccountDeletion} className="vs-modal-form">
                <div className="vs-modal-body">
                  <div className="vs-modal-otp-stage">
                    <p className="vs-modal-otp-title">6-Digit Authenticator Code</p>
                    <p className="vs-modal-otp-desc">
                      Enter the 6-digit code from your authenticator app to confirm scheduling account deletion.
                    </p>
                    <OtpPinBoxes
                      value={delete2faCode}
                      onChange={setDelete2faCode}
                      autoFocus={true}
                    />
                  </div>
                </div>

                <div className="vs-modal-foot">
                  <div className="vs-modal-steps">
                    <div className="vs-modal-step-dots">
                      <span className="vs-modal-step-dot is-done" />
                      <span className="vs-modal-step-dot is-done" />
                      <span className="vs-modal-step-dot is-active" />
                    </div>
                    <span>Step 3 of 3</span>
                  </div>
                  <div className="vs-modal-actions">
                    <button
                      type="button"
                      className="vs-modal-btn-cancel"
                      onClick={() => setDeleteWizardStep(2)}
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      className="vs-modal-btn-danger"
                      disabled={deleteSubmitting || delete2faCode.length < 6}
                    >
                      {deleteSubmitting ? (
                        <>
                          <span className="spinner-before"></span>
                          <span>Scheduling...</span>
                        </>
                      ) : (
                        <>
                          <span>Schedule Deletion</span>
                          <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>person_remove</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>,
        document.body
      )}

    </div>
  );
}
