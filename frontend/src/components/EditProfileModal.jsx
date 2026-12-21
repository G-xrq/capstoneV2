import React, { useState, useRef, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import './EditProfileModal.css';
import VercelIcon from './VercelIcon';
import OtpPinBoxes from './OtpPinBoxes';
import { useToast } from '../context/ToastContext';
import { regions as fetchRegions, provinces as fetchProvinces, cities as fetchCities, barangays as fetchBarangays } from 'select-philippines-address';
import { autoCropQrScreenshot, extractQrVoucherText } from '../utils/qrCropper';
import { formatPhoneNumber } from '../utils/formatters';

import { API_URL } from '../config';

const PROHIBITED_WORDS = [
  'sex', 'sexy', 'porn', 'porno', 'nude', 'naked', 'penis', 'cock', 'vagina', 'pussy', 'dick', 'boobs', 'tits', 'anal',
  'blowjob', 'handjob', 'cum', 'sperm', 'horny', 'masturbat', 'hentai', 'escort', 'onlyfans', 'dildo', 'orgasm', 'nsfw', 'erotic', 'pedophile', 'pedo',
  'fuck', 'shit', 'bitch', 'asshole', 'bastard', 'cunt', 'whore', 'slut', 'fag', 'faggot', 'nigger', 'nigga', 'retard', 'bullshit', 'motherfucker',
  'putangina', 'tangina', 'tanginamo', 'gago', 'tarantado', 'ulol', 'bobo', 'inutil', 'puta', 'leche', 'pakshet', 'tanga', 'kupal', 'pakyu', 'pokpok',
  'bayag', 'bilat', 'burat', 'puke', 'pekpek', 'kantot', 'jakol', 'tamod', 'chupa', 'hindot', 'tae', 'yawa', 'piste', 'atay', 'oten', 'giatay', 'buang',
  'admin', 'administrator', 'system', 'root', 'bbdrts_official', 'bbdrts_admin', 'official_support', 'moderator', 'staff', 'support_team', 'scammer', 'phishing', 'hacker'
];

function collapseRepeats(str) {
  return (str || '').replace(/(.)\1+/g, '$1');
}

function checkDisplayNameValidation(name) {
  if (!name || typeof name !== 'string') return '';
  const clean = name.trim();
  if (clean.length > 0 && clean.length < 3) {
    return 'Display name must be at least 3 characters long.';
  }
  if (clean.length > 35) {
    return 'Display name cannot exceed 35 characters.';
  }
  const validCharRegex = /^[a-zA-Z0-9\s._\-ñÑáéíóúÁÉÍÓÚ]+$/;
  if (clean.length > 0 && !validCharRegex.test(clean)) {
    return 'Display name can only contain letters, numbers, spaces, dots, hyphens, and underscores.';
  }

  const lower = clean.toLowerCase();
  const collapsed = collapseRepeats(lower);

  const matched = PROHIBITED_WORDS.find(w => {
    if (lower.includes(w) || collapsed.includes(w)) return true;
    return false;
  });

  if (matched) {
    return `The name contains an unauthorized or inappropriate term ("${matched}"). Please choose an appropriate public name.`;
  }

  if (
    collapsed === 'fuck' ||
    collapsed === 'shit' ||
    collapsed === 'bitch' ||
    collapsed === 'cum' ||
    collapsed === 'ass' ||
    collapsed.includes('sex')
  ) {
    return 'This display name contains prohibited or inappropriate words. Please choose an appropriate name.';
  }

  return '';
}

const DONOR_AVATAR_PRESETS = [
  { id: 'shield', icon: 'shield', label: 'Relief Guardian', color: '#22c55e' },
  { id: 'volunteer_activism', icon: 'volunteer_activism', label: 'Humanitarian Donor', color: '#38bdf8' },
  { id: 'handshake', icon: 'handshake', label: 'Community Patron', color: '#f59e0b' },
  { id: 'favorite', icon: 'favorite', label: 'Compassion Hero', color: '#ec4899' },
  { id: 'water_drop', icon: 'water_drop', label: 'Emergency Water Aid', color: '#06b6d4' },
  { id: 'medical_services', icon: 'medical_services', label: 'First Responder Partner', color: '#10b981' }
];

const NGO_BANNER_PRESETS = [
  { id: 'typhoon', label: 'Typhoon Relief Ops', gradient: 'linear-gradient(135deg, #064e3b 0%, #0f172a 100%)', icon: 'cyclone' },
  { id: 'medical', label: 'First Responder Ops', gradient: 'linear-gradient(135deg, #881337 0%, #1e1b4b 100%)', icon: 'medical_services' },
  { id: 'water', label: 'Water & Food Supply', gradient: 'linear-gradient(135deg, #0c4a6e 0%, #042f2e 100%)', icon: 'water_drop' },
  { id: 'shelter', label: 'Community Shelter', gradient: 'linear-gradient(135deg, #78350f 0%, #1e293b 100%)', icon: 'foundation' },
  { id: 'humanitarian', label: 'Red Cross Taskforce', gradient: 'linear-gradient(135deg, #1e1b4b 0%, #064e3b 100%)', icon: 'volunteer_activism' }
];

const NGO_AVATAR_PRESETS = [
  { id: 'corporate_fare', icon: 'corporate_fare', label: 'NGO Headquarters', color: '#22c55e' },
  { id: 'medical_services', icon: 'medical_services', label: 'Medical Response', color: '#ef4444' },
  { id: 'health_and_safety', icon: 'health_and_safety', label: 'Safety & Relief', color: '#38bdf8' },
  { id: 'shield', icon: 'shield', label: 'Disaster Guardian', color: '#f59e0b' },
  { id: 'volunteer_activism', icon: 'volunteer_activism', label: 'Humanitarian Volunteer', color: '#ec4899' },
  { id: 'domain', icon: 'domain', label: 'Institutional Center', color: '#10b981' }
];

const ADMIN_AVATAR_PRESETS = [
  { id: 'shield_person', icon: 'shield_person', label: 'Governance Lead', color: '#10b981' },
  { id: 'admin_panel_settings', icon: 'admin_panel_settings', label: 'System Admin', color: '#38bdf8' },
  { id: 'verified_user', icon: 'verified_user', label: 'Compliance Officer', color: '#22c55e' },
  { id: 'gavel', icon: 'gavel', label: 'Policy Oversight', color: '#f59e0b' },
  { id: 'security', icon: 'security', label: 'Platform Security', color: '#a855f7' },
  { id: 'policy', icon: 'policy', label: 'Audit Controller', color: '#06b6d4' }
];


// ── Philippine Mobile Number Formatter (0000 000 0000) & NTC Carrier Validator ──
const PH_CARRIER_PREFIXES = {
  'Globe / TM': new Set([
    '0817', '0905', '0906', '0915', '0916', '0917', '0926', '0927',
    '0935', '0936', '0937', '0945', '0953', '0954', '0955', '0956',
    '0965', '0966', '0967', '0975', '0976', '0977', '0978', '0979',
    '0995', '0996', '0997'
  ]),
  'Smart / TNT': new Set([
    '0813', '0907', '0908', '0909', '0910', '0911', '0912', '0913', '0914',
    '0918', '0919', '0920', '0921', '0922', '0923', '0924', '0925',
    '0928', '0929', '0930', '0931', '0932', '0933', '0934', '0938', '0939',
    '0940', '0941', '0942', '0943', '0944', '0946', '0947', '0948', '0949',
    '0950', '0951', '0961', '0962', '0963', '0964', '0968', '0969', '0970',
    '0981', '0985', '0989', '0998', '0999'
  ]),
  'DITO': new Set([
    '0895', '0896', '0897', '0898', '0991', '0992', '0993', '0994'
  ])
};

function normalizePhMobileDigits(raw) {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.startsWith('63') && digits.length >= 11) {
    digits = '0' + digits.slice(2);
  } else if (digits.length === 10 && digits.startsWith('9')) {
    digits = '0' + digits;
  }
  return digits.slice(0, 11);
}

function formatPhMobileDisplay(raw) {
  const digits = normalizePhMobileDigits(raw);
  if (!digits) return '';
  if (digits.length <= 4) return digits;
  if (digits.length <= 7) return `${digits.slice(0, 4)} ${digits.slice(4)}`;
  return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7, 11)}`;
}

function validatePhMobile(raw, { required = false } = {}) {
  const digits = normalizePhMobileDigits(raw);
  if (!digits) {
    return required
      ? { state: 'invalid', valid: false, carrier: '', message: 'A valid 11-digit Philippine mobile number is required.' }
      : { state: 'empty', valid: true, carrier: '', message: '' };
  }
  if (digits.length < 11) {
    return {
      state: 'incomplete',
      valid: false,
      carrier: '',
      message: `${digits.length}/11 digits · Format: 09XX XXX XXXX`
    };
  }
  const prefix = digits.slice(0, 4);
  let matchedCarrier = '';
  for (const [carrier, set] of Object.entries(PH_CARRIER_PREFIXES)) {
    if (set.has(prefix)) {
      matchedCarrier = carrier;
      break;
    }
  }
  if (!matchedCarrier) {
    return {
      state: 'invalid',
      valid: false,
      carrier: '',
      message: `Prefix ${prefix} is not a recognized Philippine mobile network.`
    };
  }
  if (/(\d)\1{6}$/.test(digits)) {
    return {
      state: 'invalid',
      valid: false,
      carrier: '',
      message: 'Please enter a real active mobile number (repeated digits rejected).'
    };
  }
  return {
    state: 'valid',
    valid: true,
    carrier: matchedCarrier,
    message: `Valid Philippine mobile (${matchedCarrier})`
  };
}

// ── Custom Searchable / Typeable Vercel Combobox Dropdown (Portaled — Zero Overflow Clipping) ──
function SearchableLocationSelect({
  id,
  value,
  options = [],
  onChange,
  placeholder = 'Select or type to search...',
  disabled = false,
  emptyMessage = 'No matching locations'
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightIdx, setHighlightIdx] = useState(0);
  const [menuPos, setMenuPos] = useState(null);
  const containerRef = useRef(null);
  const menuRef = useRef(null);
  const inputRef = useRef(null);

  const selectedOption = options.find((opt) => opt.value === value) || null;

  const filtered = query.trim()
    ? options.filter((opt) => opt.label.toLowerCase().includes(query.trim().toLowerCase()))
    : options;

  const updateMenuPosition = () => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const preferredH = 224;
    const openUpward = spaceBelow < 180 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(120, Math.min(preferredH, openUpward ? spaceAbove - 6 : spaceBelow - 6));
    const themeAttr = containerRef.current.closest('[data-theme]')?.getAttribute('data-theme') || 'dark';
    setMenuPos({
      left: rect.left,
      width: rect.width,
      top: openUpward ? undefined : rect.bottom + 5,
      bottom: openUpward ? window.innerHeight - rect.top + 5 : undefined,
      maxHeight,
      theme: themeAttr
    });
  };

  useEffect(() => {
    if (!open) return;
    updateMenuPosition();
    const handleReposition = (e) => {
      if (e?.type === 'scroll' && menuRef.current && (e.target === menuRef.current || menuRef.current.contains(e.target))) {
        return;
      }
      updateMenuPosition();
    };
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open, filtered.length]);

  useEffect(() => {
    const handleOutside = (e) => {
      const inControl = containerRef.current && containerRef.current.contains(e.target);
      const inMenu = menuRef.current && menuRef.current.contains(e.target);
      if (!inControl && !inMenu) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    setHighlightIdx(0);
  }, [query, open]);

  const handleSelectOption = (opt) => {
    onChange({ target: { value: opt.value } });
    setOpen(false);
    setQuery('');
    inputRef.current?.blur();
  };

  const handleClear = (e) => {
    e.stopPropagation();
    onChange({ target: { value: '' } });
    setQuery('');
    setOpen(true);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (disabled) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) setOpen(true);
      else setHighlightIdx((idx) => Math.min(filtered.length - 1, idx + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIdx((idx) => Math.max(0, idx - 1));
    } else if (e.key === 'Enter' && open) {
      e.preventDefault();
      if (filtered[highlightIdx]) {
        handleSelectOption(filtered[highlightIdx]);
      }
    } else if (e.key === 'Escape' && open) {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
      setQuery('');
    }
  };

  return (
    <div
      ref={containerRef}
      className={`epm2-combo ${open ? 'is-open' : ''} ${disabled ? 'is-disabled' : ''}`}
    >
      <div
        className="epm2-combo-control"
        onClick={() => {
          if (disabled) return;
          setOpen(true);
          inputRef.current?.focus();
        }}
      >
        <input
          ref={inputRef}
          id={id}
          type="text"
          className="epm2-combo-input"
          value={open ? query : (selectedOption ? selectedOption.label : '')}
          placeholder={open ? 'Type to search...' : placeholder}
          disabled={disabled}
          autoComplete="off"
          onFocus={() => {
            if (!disabled) {
              setOpen(true);
              setQuery('');
            }
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!open) setOpen(true);
          }}
          onKeyDown={handleKeyDown}
        />

        {!disabled && (value || query) && (
          <button
            type="button"
            className="epm2-combo-clear"
            onClick={handleClear}
            tabIndex={-1}
            aria-label="Clear selection"
          >
            <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>close</span>
          </button>
        )}

        <span className="material-symbols-outlined epm2-combo-chev">expand_more</span>
      </div>

      {open && !disabled && menuPos && typeof document !== 'undefined' && createPortal(
        <div
          ref={menuRef}
          className="epm2-combo-menu epm2-combo-menu--portaled"
          data-theme={menuPos.theme}
          role="listbox"
          style={{
            position: 'fixed',
            left: `${menuPos.left}px`,
            width: `${menuPos.width}px`,
            top: menuPos.top !== undefined ? `${menuPos.top}px` : 'auto',
            bottom: menuPos.bottom !== undefined ? `${menuPos.bottom}px` : 'auto',
            maxHeight: `${menuPos.maxHeight}px`,
            zIndex: 2147483647
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {filtered.length === 0 ? (
            <div className="epm2-combo-empty">{emptyMessage}</div>
          ) : (
            filtered.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isHighlighted = idx === highlightIdx;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={`epm2-combo-opt ${isSelected ? 'is-selected' : ''} ${isHighlighted ? 'is-highlighted' : ''}`}
                  onMouseEnter={() => setHighlightIdx(idx)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelectOption(opt);
                  }}
                >
                  <span className="epm2-combo-opt-label">{opt.label}</span>
                  {isSelected && (
                    <span className="material-symbols-outlined epm2-combo-check">check</span>
                  )}
                </button>
              );
            })
          )}
        </div>,
        document.body
      )}
    </div>
  );
}

// ── Custom Portaled Vercel Platform Dropdown (1:1 match with SearchableLocationSelect) ──
function SocialPlatformSelect({ value, options = [], onChange }) {
  const [open, setOpen] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState(0);
  const [menuPos, setMenuPos] = useState(null);
  const containerRef = useRef(null);
  const menuRef = useRef(null);

  const selectedOption = options.find((opt) => opt.id === value) || options[0];

  const updateMenuPosition = () => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const preferredH = 260;
    const openUpward = spaceBelow < 180 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(140, Math.min(preferredH, openUpward ? spaceAbove - 6 : spaceBelow - 6));
    const themeAttr = containerRef.current.closest('[data-theme]')?.getAttribute('data-theme') || 'dark';
    setMenuPos({
      left: rect.left,
      width: Math.max(rect.width, 168),
      top: openUpward ? undefined : rect.bottom + 5,
      bottom: openUpward ? window.innerHeight - rect.top + 5 : undefined,
      maxHeight,
      theme: themeAttr
    });
  };

  useEffect(() => {
    if (!open) return;
    const currentIdx = options.findIndex((o) => o.id === value);
    setHighlightIdx(currentIdx >= 0 ? currentIdx : 0);
    updateMenuPosition();
    const handleReposition = (e) => {
      if (e?.type === 'scroll' && menuRef.current && (e.target === menuRef.current || menuRef.current.contains(e.target))) {
        return;
      }
      updateMenuPosition();
    };
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open, value]);

  useEffect(() => {
    const handleOutside = (e) => {
      const inControl = containerRef.current && containerRef.current.contains(e.target);
      const inMenu = menuRef.current && menuRef.current.contains(e.target);
      if (!inControl && !inMenu) setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSelect = (opt) => {
    onChange(opt.id);
    setOpen(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) setOpen(true);
      else setHighlightIdx((idx) => Math.min(options.length - 1, idx + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) setOpen(true);
      else setHighlightIdx((idx) => Math.max(0, idx - 1));
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!open) setOpen(true);
      else if (options[highlightIdx]) handleSelect(options[highlightIdx]);
    } else if (e.key === 'Escape' && open) {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
    }
  };

  return (
    <div ref={containerRef} className={`epm2-combo epm2-platform-combo ${open ? 'is-open' : ''}`}>
      <button
        type="button"
        className="epm2-combo-control epm2-platform-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
      >
        <span className="material-symbols-outlined epm2-platform-trig-icon">
          {selectedOption?.icon || 'link'}
        </span>
        <span className="epm2-platform-trig-label">{selectedOption?.label || 'Link'}</span>
        <span className="material-symbols-outlined epm2-combo-chev">expand_more</span>
      </button>

      {open && menuPos && typeof document !== 'undefined' && createPortal(
        <div
          ref={menuRef}
          className="epm2-combo-menu epm2-combo-menu--portaled"
          data-theme={menuPos.theme}
          role="listbox"
          style={{
            position: 'fixed',
            left: `${menuPos.left}px`,
            width: `${menuPos.width}px`,
            top: menuPos.top !== undefined ? `${menuPos.top}px` : 'auto',
            bottom: menuPos.bottom !== undefined ? `${menuPos.bottom}px` : 'auto',
            maxHeight: `${menuPos.maxHeight}px`,
            zIndex: 2147483647
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {options.map((opt, idx) => {
            const isSelected = opt.id === value;
            const isHighlighted = idx === highlightIdx;
            return (
              <button
                key={opt.id}
                type="button"
                role="option"
                aria-selected={isSelected}
                className={`epm2-combo-opt ${isSelected ? 'is-selected' : ''} ${isHighlighted ? 'is-highlighted' : ''}`}
                onMouseEnter={() => setHighlightIdx(idx)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSelect(opt);
                }}
              >
                <span className="epm2-platform-opt-inner">
                  <span className="material-symbols-outlined epm2-platform-opt-icon">{opt.icon}</span>
                  <span className="epm2-combo-opt-label">{opt.label}</span>
                </span>
                {isSelected && (
                  <span className="material-symbols-outlined epm2-combo-check">check</span>
                )}
              </button>
            );
          })}
        </div>,
        document.body
      )}
    </div>
  );
}

export default function EditProfileModal({ currentUser, onClose, onProfileUpdated, theme, setTheme }) {
  const { showSuccess, showError, showWarning } = useToast();
  const fileInputRef = useRef(null);
  const bannerInputRef = useRef(null);
  const gcashFileInputRef = useRef(null);
  const mayaFileInputRef = useRef(null);
  const bankFileInputRef = useRef(null);
  const [saving, setSaving] = useState(false);

  const role = currentUser?.role || 'donor';
  const isOrg = role === 'organization';
  const isAdmin = role === 'admin';

  let initialLegalName = currentUser?.legal_name || currentUser?.name || '';
  if (!initialLegalName || initialLegalName.includes('@')) {
    const handle = currentUser?.email ? currentUser.email.split('@')[0] : 'Donor';
    if (handle.toLowerCase() === 'gestermacaldo') {
      initialLegalName = 'Gester Macaldo';
    } else {
      initialLegalName = handle.replace(/[\._]/g, ' ').split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    }
  }

  let initialDisplayName = currentUser?.display_name || currentUser?.name || initialLegalName;
  if (!initialDisplayName || initialDisplayName.includes('@')) {
    initialDisplayName = initialLegalName;
  }

  // Parse preferences & granular location from JSON if exists
  let initialPrefs = {
    notifEmailReceipts: true,
    notifSmsAlerts: true,
    notifMilestones: true,
    notifReliefProof: true,
    is_anonymous: false,
    banner_url: '',
    regionCode: '',
    regionName: '',
    provinceCode: '',
    provinceName: '',
    cityCode: '',
    cityName: '',
    barangayCode: '',
    barangayName: '',
    region: '',
    province: '',
    municipality: '',
    barangay: ''
  };
  if (currentUser?.preferences) {
    try {
      const parsed = typeof currentUser.preferences === 'string' ? JSON.parse(currentUser.preferences) : currentUser.preferences;
      initialPrefs = { ...initialPrefs, ...parsed };
    } catch (_) { }
  }

  // Form State
  const [legalName] = useState(initialLegalName);
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [displayNameError, setDisplayNameError] = useState('');
  const [orgName, setOrgName] = useState(currentUser?.name || currentUser?.org_name || '');
  const [avatarUrl, setAvatarUrl] = useState(currentUser?.avatar_url || '');
  const [bannerUrl, setBannerUrl] = useState(currentUser?.banner_url || initialPrefs.banner_url || '');
  const [originalImageSrc, setOriginalImageSrc] = useState(currentUser?.avatar_url || '');
  const [originalBannerSrc, setOriginalBannerSrc] = useState(currentUser?.banner_url || initialPrefs.banner_url || '');
  const [phone, setPhone] = useState(() => formatPhMobileDisplay(currentUser?.phone || ''));
  const [verifiedPhoneDigits, setVerifiedPhoneDigits] = useState(() =>
    currentUser?.mobile_verified ? String(currentUser?.phone || '').replace(/\D/g, '') : ''
  );
  const [otpStep, setOtpStep] = useState('idle'); // 'idle' | 'sent'
  const [otpCode, setOtpCode] = useState('');
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [otpTargetDisplay, setOtpTargetDisplay] = useState('');
  const [otpError, setOtpError] = useState('');
  const [otpProvider, setOtpProvider] = useState('');

  useEffect(() => {
    if (otpCooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setOtpCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [otpCooldown]);

  const currentPhoneDigits = String(phone || '').replace(/\D/g, '');
  const isCurrentPhoneVerified = Boolean(
    currentPhoneDigits.length === 11 &&
    verifiedPhoneDigits &&
    currentPhoneDigits === verifiedPhoneDigits
  );

  const handlePhoneInputChange = (rawVal) => {
    const formatted = formatPhMobileDisplay(rawVal);
    setPhone(formatted);
    const nextDigits = formatted.replace(/\D/g, '');
    if (otpStep === 'sent' && otpTargetDisplay && otpTargetDisplay.replace(/\D/g, '') !== nextDigits) {
      setOtpStep('idle');
      setOtpCode('');
      setOtpError('');
    }
  };

  const handleSendMobileOtp = async () => {
    const check = validatePhMobile(phone, { required: true });
    if (!check.valid) {
      setOtpError(check.message || 'Please enter a valid 11-digit Philippine mobile number.');
      return;
    }
    setOtpSending(true);
    setOtpError('');
    try {
      const token = localStorage.getItem('bbdrts_token');
      const res = await fetch(`${API_URL}/api/profile/mobile-otp/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ phone: formatPhMobileDisplay(phone) })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data?.retryAfterSec) setOtpCooldown(Number(data.retryAfterSec));
        const msg = data?.error || 'Could not dispatch SMS verification code.';
        setOtpError(msg);
        showError(msg, data?.notConfigured ? 'SMS Gateway Setup Needed' : 'SMS Dispatch Failed');
        return;
      }
      setOtpStep('sent');
      setOtpCode('');
      setOtpTargetDisplay(data.recipient || formatPhMobileDisplay(phone));
      setOtpProvider(data.provider || 'TextBee Android SIM Gateway');
      setOtpCooldown(Number(data.cooldownSec || 60));
      showSuccess(`6-digit SMS code sent to ${data.recipient || formatPhMobileDisplay(phone)}.`, 'SMS Sent');
    } catch (err) {
      const msg = err?.message || 'Network error while requesting SMS OTP.';
      setOtpError(msg);
      showError(msg, 'SMS Dispatch Failed');
    } finally {
      setOtpSending(false);
    }
  };

  const handleVerifyMobileOtp = async () => {
    const cleanCode = String(otpCode || '').replace(/\D/g, '');
    if (cleanCode.length !== 6) {
      setOtpError('Please enter all 6 digits from your SMS message.');
      return;
    }
    setOtpVerifying(true);
    setOtpError('');
    try {
      const token = localStorage.getItem('bbdrts_token');
      const res = await fetch(`${API_URL}/api/profile/mobile-otp/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          phone: formatPhMobileDisplay(phone),
          code: cleanCode
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data?.error || 'Invalid or expired verification code.';
        setOtpError(msg);
        showError(msg, 'Verification Failed');
        return;
      }
      const confirmedDisplay = formatPhMobileDisplay(data?.user?.phone || phone);
      setPhone(confirmedDisplay);
      setVerifiedPhoneDigits(confirmedDisplay.replace(/\D/g, ''));
      setOtpStep('idle');
      setOtpCode('');
      setOtpError('');
      if (data?.user && typeof onProfileUpdated === 'function') {
        onProfileUpdated(data.user);
      }
      showSuccess(`${confirmedDisplay} is now verified via SMS!`, 'Phone Number Verified');
    } catch (err) {
      const msg = err?.message || 'Network error while verifying SMS code.';
      setOtpError(msg);
      showError(msg, 'Verification Failed');
    } finally {
      setOtpVerifying(false);
    }
  };

  const renderMobileOtpBlock = (check) => {
    if (!check || check.state !== 'valid') return null;

    if (isCurrentPhoneVerified) {
      return (
        <div className="epm2-otp-verified-bar">
          <span className="material-symbols-outlined epm2-otp-verified-ico">verified</span>
          <span>SMS Verified ({check.carrier}) — confirmed on this device.</span>
        </div>
      );
    }

    return (
      <div className="epm2-otp-wrap">
        {otpStep === 'idle' ? (
          <div className="epm2-otp-trigger-row">
            <span className="epm2-otp-hint">
              {check.message} · Verify ownership via real SMS OTP
            </span>
            <button
              type="button"
              className="epm2-otp-send-btn"
              onClick={handleSendMobileOtp}
              disabled={otpSending || otpCooldown > 0}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>sms</span>
              <span>
                {otpSending
                  ? 'Sending SMS...'
                  : otpCooldown > 0
                    ? `Wait ${otpCooldown}s`
                    : 'Send SMS OTP'}
              </span>
            </button>
          </div>
        ) : (
          <div className="epm2-otp-card">
            <div className="epm2-otp-card-head">
              <div>
                <div className="epm2-otp-card-title">
                  Enter 6-digit SMS code sent to <strong className="epm2-mono">{otpTargetDisplay}</strong>
                </div>
                <div className="epm2-otp-card-sub">
                  Delivered via {otpProvider || 'TextBee SMS Gateway'} · Expires in 5 minutes
                </div>
              </div>
              <button
                type="button"
                className="epm2-otp-resend-btn"
                onClick={handleSendMobileOtp}
                disabled={otpSending || otpCooldown > 0}
              >
                {otpSending ? 'Sending...' : otpCooldown > 0 ? `Resend (${otpCooldown}s)` : 'Resend OTP'}
              </button>
            </div>

            <div className="epm2-otp-input-row" style={{ flexWrap: 'wrap', gap: '10px', justifyContent: 'space-between' }}>
              <OtpPinBoxes
                value={otpCode}
                onChange={(next) => {
                  setOtpCode(next);
                  if (otpError) setOtpError('');
                }}
                autoFocus={true}
                onSubmit={() => {
                  if (otpCode.length === 6 && !otpVerifying) {
                    handleVerifyMobileOtp();
                  }
                }}
              />
              <button
                type="button"
                className="epm2-otp-verify-btn"
                onClick={handleVerifyMobileOtp}
                disabled={otpVerifying || otpCode.length !== 6}
              >
                {otpVerifying ? 'Verifying...' : 'Verify Number'}
              </button>
            </div>
          </div>
        )}

        {otpError && (
          <p className="epm2-error-text" style={{ marginTop: '6px' }}>{otpError}</p>
        )}
      </div>
    );
  };
  const [location, setLocation] = useState(currentUser?.location || '');
  const [adminTitle, setAdminTitle] = useState(currentUser?.title || '');
  const [adminAgency, setAdminAgency] = useState(currentUser?.agency || '');

  const verifiedDateStr = currentUser?.verified_date
    ? new Date(currentUser.verified_date).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : currentUser?.verified_at
      ? new Date(currentUser.verified_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      : currentUser?.created_at
        ? new Date(currentUser.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
        : 'October 2024';

  // Smooth Save & Close State ('idle' | 'saving' | 'success')
  const [saveState, setSaveState] = useState('idle');
  const [isClosing, setIsClosing] = useState(false);

  const [cropper, setCropper] = useState({
    active: false,
    mode: 'avatar', // 'avatar' | 'banner'
    imageSrc: null,
    zoom: 1,
    rotation: 0,
    panX: 0,
    panY: 0,
    isDragging: false,
    dragStartX: 0,
    dragStartY: 0,
    imgNaturalWidth: 400,
    imgNaturalHeight: 400
  });

  const cropperImgRef = useRef(null);

  const handleBannerSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      return showError('Please select a valid image file (PNG, JPG, WEBP).', 'Invalid File');
    }
    if (file.size > 15 * 1024 * 1024) {
      showWarning('Banner image exceeds 15MB limit. Please choose a smaller photo.', 'File Too Large');
      return;
    }
    const reader = new FileReader();
    reader.onload = (evt) => {
      setOriginalBannerSrc(evt.target.result);
      const img = new Image();
      img.onload = () => {
        setCropper({
          active: true,
          mode: 'banner',
          imageSrc: evt.target.result,
          zoom: 1,
          rotation: 0,
          panX: 0,
          panY: 0,
          isDragging: false,
          dragStartX: 0,
          dragStartY: 0,
          imgNaturalWidth: img.naturalWidth || 800,
          imgNaturalHeight: img.naturalHeight || 400
        });
      };
      img.src = evt.target.result;
    };
    reader.readAsDataURL(file);
    if (bannerInputRef.current) bannerInputRef.current.value = '';
  };

  // Complete 100% PSA PSGC Cascading Location Lists & Codes
  const [regionList, setRegionList] = useState([]);
  const [provinceList, setProvinceList] = useState([]);
  const [cityList, setCityList] = useState([]);
  const [barangayList, setBarangayList] = useState([]);

  const [regionCode, setRegionCode] = useState(initialPrefs.regionCode || '');
  const [regionName, setRegionName] = useState(initialPrefs.regionName || initialPrefs.region || '');
  const [provinceCode, setProvinceCode] = useState(initialPrefs.provinceCode || '');
  const [provinceName, setProvinceName] = useState(initialPrefs.provinceName || initialPrefs.province || '');
  const [cityCode, setCityCode] = useState(initialPrefs.cityCode || '');
  const [cityName, setCityName] = useState(initialPrefs.cityName || initialPrefs.municipality || '');
  const [barangayCode, setBarangayCode] = useState(initialPrefs.barangayCode || '');
  const [barangayName, setBarangayName] = useState(initialPrefs.barangayName || initialPrefs.barangay || '');

  // Fetch official regions and pre-load children if previously saved
  useEffect(() => {
    fetchRegions().then((data) => {
      setRegionList(data || []);
      if (initialPrefs.regionCode) {
        fetchProvinces(initialPrefs.regionCode).then((provs) => {
          setProvinceList(provs || []);
          if (initialPrefs.provinceCode) {
            fetchCities(initialPrefs.provinceCode).then((cts) => {
              setCityList(cts || []);
              if (initialPrefs.cityCode) {
                fetchBarangays(initialPrefs.cityCode).then((brgys) => {
                  setBarangayList(brgys || []);
                });
              }
            });
          }
        });
      }
    }).catch(err => console.warn('Failed to load regions:', err));
  }, []);

  const handleSmoothClose = () => {
    if (saveState === 'saving') return;
    setIsClosing(true);
    setTimeout(() => {
      onClose();
    }, 280);
  };

  const [notifEmailReceipts, setNotifEmailReceipts] = useState(initialPrefs.notifEmailReceipts !== false);
  const [notifSmsAlerts, setNotifSmsAlerts] = useState(initialPrefs.notifSmsAlerts !== false);
  const [notifMilestones, setNotifMilestones] = useState(initialPrefs.notifMilestones !== false);
  const [notifReliefProof, setNotifReliefProof] = useState(initialPrefs.notifReliefProof !== false);
  const [isAnonymous, setIsAnonymous] = useState(() => {
    if (currentUser?.is_anonymous !== undefined) return Boolean(currentUser.is_anonymous);
    if (initialPrefs.is_anonymous !== undefined) return Boolean(initialPrefs.is_anonymous);
    if (typeof window !== 'undefined') {
      return localStorage.getItem('bbdrts_anon_default') === 'true';
    }
    return false;
  });
  const [showBadge, setShowBadge] = useState(() => {
    if (currentUser?.show_badge !== undefined) return Boolean(currentUser.show_badge);
    if (currentUser?.hide_badge !== undefined) return !currentUser.hide_badge;
    if (initialPrefs.show_badge !== undefined) return Boolean(initialPrefs.show_badge);
    if (initialPrefs.hide_badge !== undefined) return !initialPrefs.hide_badge;
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('bbdrts_show_badge');
      if (stored !== null) return stored === 'true';
    }
    return true;
  });
  const [bio, setBio] = useState(currentUser?.bio || '');
  const [emergencyHotline, setEmergencyHotline] = useState(currentUser?.emergency_hotline || '');
  const [website, setWebsite] = useState(currentUser?.website || initialPrefs.website || '');
  const [occupation, setOccupation] = useState(initialPrefs.occupation || '');
  const [socialLink, setSocialLink] = useState(initialPrefs.socialLink || '');
  const [preferredCauses, setPreferredCauses] = useState(initialPrefs.preferredCauses || '');
  const [customCauseDraft, setCustomCauseDraft] = useState('');

  // Structured Emergency Contact (auto-hydrates from legacy "Name · Phone" string)
  const rawEmg = String(initialPrefs.emergencyContact || '').trim();
  const emgParts = rawEmg ? rawEmg.split(/\s*[·•|]\s*/).filter(Boolean) : [];
  const [emergencyContactName, setEmergencyContactName] = useState(emgParts[0] || '');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState(emgParts.slice(1).join(' · ') || '');
  const emergencyContact = [emergencyContactName.trim(), emergencyContactPhone.trim()].filter(Boolean).join(' · ');

  // Multi-Profile Links & Socials Builder (auto-migrates legacy website + socialLink)
  const SOCIAL_PLATFORMS = [
    { id: 'website', label: 'Website', icon: 'language', placeholder: 'https://yourwebsite.com' },
    { id: 'facebook', label: 'Facebook', icon: 'public', placeholder: 'https://facebook.com/username' },
    { id: 'linkedin', label: 'LinkedIn', icon: 'work', placeholder: 'https://linkedin.com/in/username' },
    { id: 'x', label: 'X / Twitter', icon: 'alternate_email', placeholder: 'https://x.com/username or @handle' },
    { id: 'instagram', label: 'Instagram', icon: 'photo_camera', placeholder: 'https://instagram.com/username' },
    { id: 'github', label: 'GitHub', icon: 'code', placeholder: 'https://github.com/username' },
    { id: 'youtube', label: 'YouTube', icon: 'play_circle', placeholder: 'https://youtube.com/@channel' },
    { id: 'tiktok', label: 'TikTok', icon: 'videocam', placeholder: 'https://tiktok.com/@username' },
    { id: 'other', label: 'Other Link', icon: 'link', placeholder: 'https://... or @handle' }
  ];

  const detectPlatformFromUrl = (rawVal, fallback = 'other') => {
    const v = String(rawVal || '').toLowerCase().trim();
    if (!v) return fallback;
    if (v.includes('facebook.com') || v.includes('fb.com')) return 'facebook';
    if (v.includes('linkedin.com')) return 'linkedin';
    if (v.includes('x.com') || v.includes('twitter.com')) return 'x';
    if (v.includes('instagram.com')) return 'instagram';
    if (v.includes('github.com')) return 'github';
    if (v.includes('youtube.com') || v.includes('youtu.be')) return 'youtube';
    if (v.includes('tiktok.com')) return 'tiktok';
    if (/^https?:\/\//.test(v)) return 'website';
    return fallback;
  };

  const [socialLinks, setSocialLinks] = useState(() => {
    if (Array.isArray(initialPrefs.socialLinks) && initialPrefs.socialLinks.length > 0) {
      return initialPrefs.socialLinks
        .filter((item) => item && typeof item.url === 'string')
        .slice(0, 6)
        .map((item, idx) => ({
          id: item.id || `sl-${idx}-${Date.now()}`,
          platform: item.platform || detectPlatformFromUrl(item.url, 'website'),
          url: item.url
        }));
    }
    const seeded = [];
    const legacyWeb = String(currentUser?.website || initialPrefs.website || '').trim();
    const legacySoc = String(initialPrefs.socialLink || '').trim();
    if (legacyWeb) seeded.push({ id: 'sl-web-0', platform: detectPlatformFromUrl(legacyWeb, 'website'), url: legacyWeb });
    if (legacySoc && legacySoc !== legacyWeb) {
      seeded.push({ id: 'sl-soc-1', platform: detectPlatformFromUrl(legacySoc, 'other'), url: legacySoc });
    }
    return seeded;
  });

  const handleAddSocialLink = (platformId = 'facebook') => {
    setSocialLinks((prev) => {
      if (prev.length >= 6) return prev;
      return [...prev, { id: `sl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, platform: platformId, url: '' }];
    });
  };

  const handleUpdateSocialLink = (rowId, field, value) => {
    setSocialLinks((prev) =>
      prev.map((row) => {
        if (row.id !== rowId) return row;
        if (field === 'url') {
          const detected = detectPlatformFromUrl(value, null);
          const nextPlatform = detected && (row.platform === 'other' || row.platform === 'website') ? detected : row.platform;
          return { ...row, url: value, platform: nextPlatform };
        }
        return { ...row, [field]: value };
      })
    );
  };

  const handleRemoveSocialLink = (rowId) => {
    setSocialLinks((prev) => prev.filter((row) => row.id !== rowId));
  };

  const cleanedSocialLinks = useMemo(
    () => socialLinks.map((r) => ({ platform: r.platform || 'other', url: String(r.url || '').trim() })).filter((r) => r.url.length > 0),
    [socialLinks]
  );

  const parsedCausesList = useMemo(
    () => (preferredCauses || '').split(',').map((s) => s.trim()).filter(Boolean),
    [preferredCauses]
  );

  const toggleCauseValue = (causeLabel) => {
    const clean = String(causeLabel || '').trim();
    if (!clean) return;
    const exists = parsedCausesList.some((c) => c.toLowerCase() === clean.toLowerCase());
    if (exists) {
      setPreferredCauses(parsedCausesList.filter((c) => c.toLowerCase() !== clean.toLowerCase()).join(', '));
    } else {
      setPreferredCauses([...parsedCausesList, clean].join(', '));
    }
  };

  const renderMultiLinksBuilder = (sectionTitle, sectionSubtitle) => (
    <div className="epm2-section">
      <div className="epm2-field-head">
        <div>
          <span className="epm2-field-title">{sectionTitle}</span>
          <p className="epm2-field-sub">{sectionSubtitle}</p>
        </div>
        <span className="epm2-links-count-pill">{socialLinks.length} / 6</span>
      </div>

      {socialLinks.length > 0 && (
        <div className="epm2-links-list">
          {socialLinks.map((row) => {
            const meta = SOCIAL_PLATFORMS.find((p) => p.id === row.platform) || SOCIAL_PLATFORMS[0];
            return (
              <div key={row.id} className="epm2-link-row">
                <SocialPlatformSelect
                  value={row.platform}
                  options={SOCIAL_PLATFORMS}
                  onChange={(nextPlatform) => handleUpdateSocialLink(row.id, 'platform', nextPlatform)}
                />
                <input
                  type="text"
                  className="epm2-input"
                  value={row.url}
                  onChange={(e) => handleUpdateSocialLink(row.id, 'url', e.target.value)}
                  placeholder={meta.placeholder}
                  maxLength={180}
                />
                <button
                  type="button"
                  className="epm2-link-remove-btn"
                  onClick={() => handleRemoveSocialLink(row.id)}
                  title="Remove link"
                  aria-label="Remove link"
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>close</span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {socialLinks.length < 6 && (
        <div className="epm2-links-quick-row">
          {[
            { id: 'website', label: 'Website' },
            { id: 'facebook', label: 'Facebook' },
            { id: 'linkedin', label: 'LinkedIn' },
            { id: 'x', label: 'X / Twitter' },
            { id: 'instagram', label: 'Instagram' },
            { id: 'github', label: 'GitHub' },
            { id: 'other', label: 'Other Link' }
          ].map((quick) => (
            <button
              key={quick.id}
              type="button"
              className="epm2-link-add-chip"
              onClick={() => handleAddSocialLink(quick.id)}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>add</span>
              <span>{quick.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
  const [missionStatement, setMissionStatement] = useState(initialPrefs.missionStatement || '');
  const [focusAreas, setFocusAreas] = useState(initialPrefs.focusAreas || '');
  const [hqLandmark, setHqLandmark] = useState(initialPrefs.hqLandmark || '');
  const [gcashName, setGcashName] = useState(currentUser?.gcash_name || initialPrefs.gcash_name || '');
  const [gcashNumber, setGcashNumber] = useState(currentUser?.gcash_number || '');
  const [gcashQrUrl, setGcashQrUrl] = useState(currentUser?.gcash_qr_url || initialPrefs.gcash_qr_url || '');
  const [mayaName, setMayaName] = useState(currentUser?.maya_name || initialPrefs.maya_name || '');
  const [mayaNumber, setMayaNumber] = useState(currentUser?.maya_number || '');
  const [mayaQrUrl, setMayaQrUrl] = useState(currentUser?.maya_qr_url || initialPrefs.maya_qr_url || '');

  // Extract structured bank fields if available
  let initBankName = currentUser?.bank_name || initialPrefs.bank_name || '';
  let initBankAccountName = currentUser?.bank_account_name || initialPrefs.bank_account_name || '';
  let initBankAccountNumber = currentUser?.bank_account_number || initialPrefs.bank_account_number || '';
  if (!initBankName && !initBankAccountNumber && currentUser?.bank_details) {
    const parts = currentUser.bank_details.split('•').map(s => s.trim());
    if (parts.length >= 2) {
      initBankName = parts[0] || '';
      const acctPart = parts.find(p => p.toLowerCase().includes('acct')) || parts[parts.length - 1];
      initBankAccountNumber = acctPart.replace(/acct:?/i, '').trim();
      if (parts.length >= 3) {
        initBankAccountName = parts[1] || '';
      }
    } else {
      initBankName = currentUser.bank_details;
    }
  }

  const [bankName, setBankName] = useState(initBankName);
  const [bankAccountName, setBankAccountName] = useState(initBankAccountName);
  const [bankAccountNumber, setBankAccountNumber] = useState(initBankAccountNumber);
  const [bankDetails, setBankDetails] = useState(currentUser?.bank_details || '');
  const [bankQrUrl, setBankQrUrl] = useState(currentUser?.bank_qr_url || initialPrefs.bank_qr_url || '');

  // ── Smart QR Auto-Cropping, OCR Extraction & Saved QR Library Integration ──
  const [isProcessingQr, setIsProcessingQr] = useState(false);
  const [savedQrLibrary, setSavedQrLibrary] = useState([]);
  const [showQrPicker, setShowQrPicker] = useState(null); // 'GCash' | 'Maya' | 'Bank' | null
  const [activePaymentChannelTab, setActivePaymentChannelTab] = useState('gcash');
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);

  // Snapshot initial form values on mount for unsaved changes detection
  const initialFormRef = useRef({
    displayName: initialDisplayName,
    orgName: currentUser?.name || currentUser?.org_name || '',
    avatarUrl: currentUser?.avatar_url || '',
    bannerUrl: currentUser?.banner_url || initialPrefs.banner_url || '',
    phone: currentUser?.phone || '',
    location: currentUser?.location || '',
    bio: currentUser?.bio || '',
    emergencyHotline: currentUser?.emergency_hotline || '',
    website: currentUser?.website || initialPrefs.website || '',
    gcashName: currentUser?.gcash_name || initialPrefs.gcash_name || '',
    gcashNumber: currentUser?.gcash_number || '',
    gcashQrUrl: currentUser?.gcash_qr_url || initialPrefs.gcash_qr_url || '',
    mayaName: currentUser?.maya_name || initialPrefs.maya_name || '',
    mayaNumber: currentUser?.maya_number || '',
    mayaQrUrl: currentUser?.maya_qr_url || initialPrefs.maya_qr_url || '',
    bankName: initBankName,
    bankAccountName: initBankAccountName,
    bankAccountNumber: initBankAccountNumber,
    bankQrUrl: currentUser?.bank_qr_url || initialPrefs.bank_qr_url || '',
    missionStatement: initialPrefs.missionStatement || '',
    focusAreas: initialPrefs.focusAreas || '',
    hqLandmark: initialPrefs.hqLandmark || '',
    adminTitle: currentUser?.title || '',
    adminAgency: currentUser?.agency || ''
  });

  const isFormDirty = () => {
    const init = initialFormRef.current;
    if (!init) return false;
    return (
      displayName !== init.displayName ||
      orgName !== init.orgName ||
      avatarUrl !== init.avatarUrl ||
      bannerUrl !== init.bannerUrl ||
      phone !== init.phone ||
      location !== init.location ||
      bio !== init.bio ||
      emergencyHotline !== init.emergencyHotline ||
      website !== init.website ||
      gcashName !== init.gcashName ||
      gcashNumber !== init.gcashNumber ||
      gcashQrUrl !== init.gcashQrUrl ||
      mayaName !== init.mayaName ||
      mayaNumber !== init.mayaNumber ||
      mayaQrUrl !== init.mayaQrUrl ||
      bankName !== init.bankName ||
      bankAccountName !== init.bankAccountName ||
      bankAccountNumber !== init.bankAccountNumber ||
      bankQrUrl !== init.bankQrUrl ||
      missionStatement !== init.missionStatement ||
      focusAreas !== init.focusAreas ||
      hqLandmark !== init.hqLandmark ||
      adminTitle !== init.adminTitle ||
      adminAgency !== init.adminAgency
    );
  };

  const handleAttemptClose = () => {
    if (saveState === 'saving') return;
    if (isFormDirty()) {
      setShowDiscardConfirm(true);
    } else {
      handleSmoothClose();
    }
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (cropper.active) {
          setCropper(prev => ({ ...prev, active: false }));
          return;
        }
        if (showQrPicker) {
          setShowQrPicker(null);
          return;
        }
        if (showDiscardConfirm) {
          setShowDiscardConfirm(false);
          return;
        }
        handleAttemptClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    cropper.active, showQrPicker, showDiscardConfirm, saveState,
    displayName, orgName, avatarUrl, bannerUrl, phone, location, bio,
    emergencyHotline, website, gcashName, gcashNumber, gcashQrUrl,
    mayaName, mayaNumber, mayaQrUrl, bankName, bankAccountName, bankAccountNumber, bankQrUrl
  ]);

  const refreshQrLibrary = async () => {
    if (!isOrg) return;
    try {
      const token = localStorage.getItem('bbdrts_token') || localStorage.getItem('token');
      const r = await fetch(`${API_URL}/api/organization/qr-codes?org_id=${currentUser?.id || 8}`, {
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) }
      });
      if (r.ok) {
        const data = await r.json();
        if (Array.isArray(data)) setSavedQrLibrary(data);
      }
    } catch (_) {}
  };

  useEffect(() => {
    refreshQrLibrary();
  }, [isOrg, currentUser?.id]);

  // Inline Add New QR Composer state inside Payout Rails tab
  const [addingQrChannel, setAddingQrChannel] = useState(null); // 'GCash' | 'Maya' | 'Bank' | null
  const [draftQrLabel, setDraftQrLabel] = useState('');
  const [draftQrAcctName, setDraftQrAcctName] = useState('');
  const [draftQrAcctNum, setDraftQrAcctNum] = useState('');
  const [draftQrImage, setDraftQrImage] = useState('');
  const [draftQrMeta, setDraftQrMeta] = useState({ nameSource: '', isMaskedNumber: false });
  const [savingNewQr, setSavingNewQr] = useState(false);
  const inlineQrInputRef = useRef(null);

  const handleOpenAddQr = (channel) => {
    const existingCount = savedQrLibrary.filter(q => q.payment_method === channel).length;
    setAddingQrChannel(channel);
    setDraftQrLabel(`${channel} Relief #${existingCount + 1}`);
    setDraftQrAcctName('');
    setDraftQrAcctNum('');
    setDraftQrImage('');
    setDraftQrMeta({ nameSource: '', isMaskedNumber: false });
  };

  const handleDraftQrFile = async (file, channel) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showWarning('Please select a valid image file (PNG, JPG, WEBP).', 'Invalid File');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      showWarning('QR image exceeds 8MB. Choose a smaller photo.', 'File Too Large');
      return;
    }
    setIsProcessingQr(true);
    setDraftQrAcctName('');
    setDraftQrAcctNum('');
    setDraftQrMeta({ nameSource: '', isMaskedNumber: false });
    try {
      const cropResult = await autoCropQrScreenshot(file);
      setDraftQrImage(cropResult.croppedUrl);

      // Instant fill from decoded EMVCo QR Tag 59 before OCR even finishes
      if (cropResult.emvRecipientName) {
        setDraftQrAcctName(cropResult.emvRecipientName);
        setDraftQrMeta((prev) => ({ ...prev, nameSource: 'emv' }));
      }
      if (cropResult.emvAccountNumber) {
        setDraftQrAcctNum(channel === 'Bank' ? cropResult.emvAccountNumber : formatPhMobileDisplay(cropResult.emvAccountNumber));
      }

      try {
        const { detectedName, detectedNumber, isMaskedNumber, nameSource } = await extractQrVoucherText(cropResult);
        if (detectedName) setDraftQrAcctName(detectedName);
        if (detectedNumber) {
          setDraftQrAcctNum(channel === 'Bank' ? detectedNumber : (isMaskedNumber ? detectedNumber : formatPhMobileDisplay(detectedNumber)));
        }
        setDraftQrMeta({
          nameSource: detectedName ? (nameSource || (cropResult.emvRecipientName ? 'emv' : 'ocr')) : '',
          isMaskedNumber: Boolean(isMaskedNumber)
        });
        if (detectedName) {
          showSuccess(`Pure ${channel} QR extracted · Recipient: ${detectedName}`, 'QR Auto-Filled');
        } else if (cropResult.wasCropped) {
          showSuccess(`Pure ${channel} QR code cropped cleanly.`, 'QR Processed');
        }
      } catch (_) {}
    } catch (_) {
      const reader = new FileReader();
      reader.onload = (e) => setDraftQrImage(e.target.result);
      reader.readAsDataURL(file);
    } finally {
      setIsProcessingQr(false);
    }
  };

  const handleSaveDraftQrToLibrary = async () => {
    if (!addingQrChannel || !draftQrImage) {
      showWarning('Please upload a QR code image first.', 'QR Image Required');
      return;
    }
    setSavingNewQr(true);
    try {
      const token = localStorage.getItem('bbdrts_token') || localStorage.getItem('token');
      const targetOrgId = currentUser?.id || 8;
      const res = await fetch(`${API_URL}/api/organization/qr-codes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          org_id: targetOrgId,
          payment_method: addingQrChannel,
          custom_name: draftQrLabel.trim() || `${addingQrChannel} Relief QR`,
          account_name: draftQrAcctName.trim(),
          account_number: draftQrAcctNum.trim(),
          qr_image_url: draftQrImage,
          is_default: 1
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save QR code.');

      // Sync active form state immediately with newly saved QR (avoid overwriting a complete 11-digit profile number with a masked QR prefix)
      const draftDigits = normalizePhMobileDigits(draftQrAcctNum);
      const isCompleteMobile = draftDigits.length === 11 && !draftQrAcctNum.includes('*');
      if (addingQrChannel === 'GCash') {
        setGcashQrUrl(draftQrImage);
        if (draftQrAcctName.trim()) setGcashName(draftQrAcctName.trim());
        if (isCompleteMobile || (!gcashNumber && draftQrAcctNum.trim())) {
          setGcashNumber(isCompleteMobile ? formatPhMobileDisplay(draftQrAcctNum.trim()) : draftQrAcctNum.trim());
        }
      } else if (addingQrChannel === 'Maya') {
        setMayaQrUrl(draftQrImage);
        if (draftQrAcctName.trim()) setMayaName(draftQrAcctName.trim());
        if (isCompleteMobile || (!mayaNumber && draftQrAcctNum.trim())) {
          setMayaNumber(isCompleteMobile ? formatPhMobileDisplay(draftQrAcctNum.trim()) : draftQrAcctNum.trim());
        }
      } else if (addingQrChannel === 'Bank') {
        setBankQrUrl(draftQrImage);
        if (draftQrAcctName.trim()) setBankAccountName(draftQrAcctName.trim());
        if (draftQrAcctNum.trim()) setBankAccountNumber(draftQrAcctNum.trim());
      }

      showSuccess(`Saved "${draftQrLabel.trim() || addingQrChannel}" to your QR library and set as active.`, 'QR Added');
      setAddingQrChannel(null);
      setDraftQrImage('');
      await refreshQrLibrary();
    } catch (err) {
      showError(err.message || 'Could not save QR code.', 'Save Error');
    } finally {
      setSavingNewQr(false);
    }
  };

  const handleSetActiveLibraryQr = async (qr) => {
    handleSelectFromLibrary(qr);
    try {
      const token = localStorage.getItem('bbdrts_token') || localStorage.getItem('token');
      const targetOrgId = currentUser?.id || 8;
      await fetch(`${API_URL}/api/organization/qr-codes/${qr.id}`, {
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
      await refreshQrLibrary();
    } catch (_) {}
  };

  const handleDeleteLibraryQr = async (qr) => {
    if (!window.confirm(`Delete "${qr.custom_name}" from your ${qr.payment_method} QR library?`)) return;
    try {
      const token = localStorage.getItem('bbdrts_token') || localStorage.getItem('token');
      const targetOrgId = currentUser?.id || 8;
      const res = await fetch(`${API_URL}/api/organization/qr-codes/${qr.id}?org_id=${targetOrgId}`, {
        method: 'DELETE',
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) }
      });
      if (res.ok) {
        if (qr.payment_method === 'GCash' && gcashQrUrl === qr.qr_image_url) setGcashQrUrl('');
        if (qr.payment_method === 'Maya' && mayaQrUrl === qr.qr_image_url) setMayaQrUrl('');
        if (qr.payment_method === 'Bank' && bankQrUrl === qr.qr_image_url) setBankQrUrl('');
        showSuccess(`Removed "${qr.custom_name}" from QR library.`, 'QR Deleted');
        await refreshQrLibrary();
      }
    } catch (err) {
      showError(err.message || 'Failed to delete QR code.', 'Delete Error');
    }
  };

  const handleSelectFromLibrary = (qr) => {
    if (qr.payment_method === 'GCash') {
      setGcashQrUrl(qr.qr_image_url);
      if (qr.account_name) setGcashName(qr.account_name);
      if (qr.account_number) setGcashNumber(formatPhoneNumber(qr.account_number));
      showSuccess(`Assigned saved "${qr.custom_name}" GCash QR to profile!`, 'QR Applied');
    } else if (qr.payment_method === 'Maya') {
      setMayaQrUrl(qr.qr_image_url);
      if (qr.account_name) setMayaName(qr.account_name);
      if (qr.account_number) setMayaNumber(formatPhoneNumber(qr.account_number));
      showSuccess(`Assigned saved "${qr.custom_name}" Maya QR to profile!`, 'QR Applied');
    } else if (qr.payment_method === 'Bank') {
      setBankQrUrl(qr.qr_image_url);
      if (qr.account_name) setBankAccountName(qr.account_name);
      if (qr.account_number) setBankAccountNumber(formatPhoneNumber(qr.account_number));
      showSuccess(`Assigned saved "${qr.custom_name}" Bank QR to profile!`, 'QR Applied');
    }
    setShowQrPicker(null);
  };

  const handleQrUpload = async (file, setter, channelName) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showWarning('Please select a valid image file (PNG, JPG, WEBP).', 'Invalid File');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      showWarning('QR Code image exceeds 8MB. Please select a smaller photo.', 'File Too Large');
      return;
    }

    setIsProcessingQr(true);
    showSuccess(`Analyzing ${channelName} image & auto-cropping voucher...`, 'Processing QR');

    try {
      const cropResult = await autoCropQrScreenshot(file);
      const { croppedUrl, wasCropped } = cropResult;
      setter(croppedUrl);

      // Run EMVCo + OCR recipient detection on pre-crop text strip
      try {
        const { detectedName, detectedNumber, isMaskedNumber } = await extractQrVoucherText(cropResult);
        if (channelName === 'GCash') {
          if (detectedName) setGcashName(detectedName);
          if (detectedNumber && (!isMaskedNumber || !gcashNumber)) setGcashNumber(isMaskedNumber ? detectedNumber : formatPhoneNumber(detectedNumber));
        } else if (channelName === 'Maya') {
          if (detectedName) setMayaName(detectedName);
          if (detectedNumber && (!isMaskedNumber || !mayaNumber)) setMayaNumber(isMaskedNumber ? detectedNumber : formatPhoneNumber(detectedNumber));
        } else if (channelName === 'Bank') {
          if (detectedName) setBankAccountName(detectedName);
          if (detectedNumber && (!isMaskedNumber || !bankAccountNumber)) setBankAccountNumber(isMaskedNumber ? detectedNumber : formatPhoneNumber(detectedNumber));
        }

        if (detectedName) {
          showSuccess(`Pure ${channelName} QR extracted · Recipient detected: ${detectedName}`, 'QR & Recipient Ready');
        } else if (wasCropped) {
          showSuccess(`Pure ${channelName} QR code extracted cleanly!`, 'QR Extracted');
        } else {
          showSuccess(`${channelName} QR Code attached successfully!`, 'QR Uploaded');
        }
      } catch (ocrErr) {
        console.warn('OCR error:', ocrErr);
        showSuccess(`${channelName} QR Code attached successfully!`, 'QR Uploaded');
      }
    } catch (cropErr) {
      console.warn('Auto-crop error, falling back to standard reader:', cropErr);
      const reader = new FileReader();
      reader.onload = (e) => {
        setter(e.target.result);
        showSuccess(`${channelName} QR Code attached!`, 'QR Uploaded');
      };
      reader.readAsDataURL(file);
    } finally {
      setIsProcessingQr(false);
    }
  };
  const [activeTab, setActiveTab] = useState(isAdmin ? 'admin_profile' : isOrg ? 'org_details' : 'persona');

  // Cascading Handlers: selecting parent resets all lower levels
  const handleRegionSelect = (e) => {
    const code = e.target.value;
    const item = regionList.find(r => r.region_code === code);
    setRegionCode(code);
    setRegionName(item ? item.region_name : '');

    setProvinceCode('');
    setProvinceName('');
    setCityCode('');
    setCityName('');
    setBarangayCode('');
    setBarangayName('');
    setProvinceList([]);
    setCityList([]);
    setBarangayList([]);

    if (code) {
      fetchProvinces(code).then(data => setProvinceList(data || [])).catch(console.warn);
    }
  };

  const handleProvinceSelect = (e) => {
    const code = e.target.value;
    const item = provinceList.find(p => p.province_code === code);
    setProvinceCode(code);
    setProvinceName(item ? item.province_name : '');

    setCityCode('');
    setCityName('');
    setBarangayCode('');
    setBarangayName('');
    setCityList([]);
    setBarangayList([]);

    if (code) {
      fetchCities(code).then(data => setCityList(data || [])).catch(console.warn);
    }
  };

  const handleCitySelect = (e) => {
    const code = e.target.value;
    const item = cityList.find(c => c.city_code === code);
    setCityCode(code);
    setCityName(item ? item.city_name : '');

    setBarangayCode('');
    setBarangayName('');
    setBarangayList([]);

    if (code) {
      fetchBarangays(code).then(data => setBarangayList(data || [])).catch(console.warn);
    }
  };

  const handleBarangaySelect = (e) => {
    const code = e.target.value;
    const item = barangayList.find(b => b.brgy_code === code);
    setBarangayCode(code);
    setBarangayName(item ? item.brgy_name : '');
  };

  // 14-Day Cooldown Calculator for Donor Display Name
  const COOLDOWN_DAYS = 14;
  const lastChangedStr = currentUser?.name_last_changed_at;
  let isCooldownActive = false;
  let daysRemaining = 0;
  let nextAvailableDateStr = '';

  if (lastChangedStr && !isOrg && !isAdmin) {
    const lastChangedTime = new Date(lastChangedStr).getTime();
    if (!isNaN(lastChangedTime)) {
      const now = Date.now();
      const cooldownMs = COOLDOWN_DAYS * 24 * 60 * 60 * 1000;
      const elapsed = now - lastChangedTime;
      if (elapsed < cooldownMs) {
        isCooldownActive = true;
        daysRemaining = Math.ceil((cooldownMs - elapsed) / (24 * 60 * 60 * 1000));
        const nextDate = new Date(lastChangedTime + cooldownMs);
        nextAvailableDateStr = nextDate.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric'
        });
      }
    }
  }

  // Handle Photo Selection -> Open 1:1 Interactive Adjuster
  const handleImageFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      return showError('Please select a valid image file (PNG, JPG, WEBP).', 'Invalid File');
    }
    if (file.size > 15 * 1024 * 1024) {
      return showWarning('Image size exceeds 15MB limit. Please choose a smaller photo.', 'File Too Large');
    }

    const reader = new FileReader();
    reader.onload = () => {
      setOriginalImageSrc(reader.result);
      const img = new Image();
      img.onload = () => {
        setCropper({
          active: true,
          mode: 'avatar',
          imageSrc: reader.result,
          zoom: 1,
          rotation: 0,
          panX: 0,
          panY: 0,
          isDragging: false,
          dragStartX: 0,
          dragStartY: 0,
          imgNaturalWidth: img.naturalWidth || 400,
          imgNaturalHeight: img.naturalHeight || 400
        });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Re-open Adjuster on Current Avatar Image without re-uploading
  const handleOpenAdjuster = () => {
    const srcToAdjust = originalImageSrc || avatarUrl;
    if (!srcToAdjust || srcToAdjust.length < 30) {
      fileInputRef.current?.click();
      return;
    }
    const img = new Image();
    img.onload = () => {
      setCropper({
        active: true,
        mode: 'avatar',
        imageSrc: srcToAdjust,
        zoom: 1,
        rotation: 0,
        panX: 0,
        panY: 0,
        isDragging: false,
        dragStartX: 0,
        dragStartY: 0,
        imgNaturalWidth: img.naturalWidth || 400,
        imgNaturalHeight: img.naturalHeight || 400
      });
    };
    img.src = srcToAdjust;
  };

  // Re-open Adjuster on Current Cover Banner without re-uploading
  const handleOpenBannerAdjuster = () => {
    const srcToAdjust = originalBannerSrc || bannerUrl;
    if (!srcToAdjust || srcToAdjust.length < 30 || srcToAdjust.startsWith('linear-gradient')) {
      bannerInputRef.current?.click();
      return;
    }
    const img = new Image();
    img.onload = () => {
      setCropper({
        active: true,
        mode: 'banner',
        imageSrc: srcToAdjust,
        zoom: 1,
        rotation: 0,
        panX: 0,
        panY: 0,
        isDragging: false,
        dragStartX: 0,
        dragStartY: 0,
        imgNaturalWidth: img.naturalWidth || 800,
        imgNaturalHeight: img.naturalHeight || 400
      });
    };
    img.src = srcToAdjust;
  };

  // Dynamic Viewport & Base Image Dimensions (Aspect Ratio Aware)
  const isBannerMode = cropper.mode === 'banner';
  const viewportW = isBannerMode ? 460 : 250;
  const viewportH = isBannerMode ? 155 : 250;
  const targetAspect = viewportW / viewportH;

  const isRotated90or270 = cropper.rotation === 90 || cropper.rotation === 270;
  const effectiveW = isRotated90or270 ? (cropper.imgNaturalHeight || 400) : (cropper.imgNaturalWidth || 400);
  const effectiveH = isRotated90or270 ? (cropper.imgNaturalWidth || 400) : (cropper.imgNaturalHeight || 400);
  const imgAspect = effectiveW / (effectiveH || 1);

  let baseW, baseH;
  if (imgAspect >= targetAspect) {
    baseH = viewportH;
    baseW = viewportH * imgAspect;
  } else {
    baseW = viewportW;
    baseH = viewportW / imgAspect;
  }

  // Strict Pan Clamping: Image edges will NEVER enter inside the active viewport
  const getClampedPan = (panX, panY, zoom) => {
    const currentW = baseW * zoom;
    const currentH = baseH * zoom;

    const maxPanX = Math.max(0, (currentW - viewportW) / 2);
    const maxPanY = Math.max(0, (currentH - viewportH) / 2);

    return {
      panX: Math.max(-maxPanX, Math.min(maxPanX, panX)),
      panY: Math.max(-maxPanY, Math.min(maxPanY, panY))
    };
  };

  // Pointer Capture Drag Handlers for seamless 2D drag
  const handlePointerDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setCropper(prev => ({
      ...prev,
      isDragging: true,
      dragStartX: e.clientX - prev.panX,
      dragStartY: e.clientY - prev.panY
    }));
  };

  const handlePointerMove = (e) => {
    if (!cropper.isDragging) return;
    const rawPanX = e.clientX - cropper.dragStartX;
    const rawPanY = e.clientY - cropper.dragStartY;
    const clamped = getClampedPan(rawPanX, rawPanY, cropper.zoom);
    setCropper(prev => ({
      ...prev,
      panX: clamped.panX,
      panY: clamped.panY
    }));
  };

  const handlePointerUp = (e) => {
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch (_) { }
    setCropper(prev => ({ ...prev, isDragging: false }));
  };

  // Zoom Handler with automatic pan boundary re-clamping
  const handleZoomChange = (newZoom) => {
    const targetZoom = Math.min(3.5, Math.max(1.0, +newZoom.toFixed(2)));
    setCropper(prev => {
      const clamped = getClampedPan(prev.panX, prev.panY, targetZoom);
      return {
        ...prev,
        zoom: targetZoom,
        panX: clamped.panX,
        panY: clamped.panY
      };
    });
  };

  // Mouse Wheel Zoom
  const handleWheelZoom = (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.08 : -0.08;
    handleZoomChange(cropper.zoom + delta);
  };

  // Rotate 90 Degrees Clockwise
  const handleRotate = () => {
    setCropper(prev => ({
      ...prev,
      rotation: (prev.rotation + 90) % 360,
      panX: 0,
      panY: 0
    }));
  };

  // Reset Adjuster
  const handleResetAdjuster = () => {
    setCropper(prev => ({
      ...prev,
      zoom: 1,
      rotation: 0,
      panX: 0,
      panY: 0
    }));
  };

  // Confirm Crop / Framing using HTML5 Canvas
  const handleApplyCrop = () => {
    try {
      const canvas = document.createElement('canvas');
      const outW = isBannerMode ? 1200 : 300;
      const outH = isBannerMode ? 400 : 300;
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');

      const img = cropperImgRef.current;
      if (!img) return;

      const scale = cropper.zoom;

      ctx.save();
      // Translate to canvas center for rotation & scaling
      ctx.translate(outW / 2, outH / 2);
      ctx.rotate((cropper.rotation * Math.PI) / 180);
      ctx.scale(scale, scale);

      // Draw image centered with user clamped pan offset
      const ratio = outW / viewportW;
      const drawX = (-baseW / 2 + cropper.panX / scale) * ratio;
      const drawY = (-baseH / 2 + cropper.panY / scale) * ratio;
      const drawW = baseW * ratio;
      const drawH = baseH * ratio;

      ctx.drawImage(img, drawX, drawY, drawW, drawH);
      ctx.restore();

      const croppedBase64 = canvas.toDataURL('image/jpeg', 0.92);
      if (isBannerMode) {
        setBannerUrl(croppedBase64);
        showSuccess('Cover banner framed and ready to save.', 'Banner Ready');
      } else {
        setAvatarUrl(croppedBase64);
        showSuccess('Profile photo framed and ready to save.', 'Photo Ready');
      }
      setCropper(prev => ({ ...prev, active: false, imageSrc: null }));
    } catch (err) {
      console.error('Crop failed:', err);
      showError('Failed to process image adjustment.', 'Adjustment Error');
    }
  };

  const handleRemovePhoto = () => {
    setAvatarUrl('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isAdmin) {
      const cleanAdminName = (displayName || '').trim();
      if (cleanAdminName.length < 2) {
        setActiveTab('admin_profile');
        setDisplayNameError('Administrator name must be at least 2 characters.');
        return;
      }
      if (cleanAdminName.length > 60) {
        setActiveTab('admin_profile');
        setDisplayNameError('Administrator name cannot exceed 60 characters.');
        return;
      }
      const adminPhoneCheck = validatePhMobile(phone, { required: false });
      if (!adminPhoneCheck.valid) {
        setActiveTab('admin_contact');
        showError(adminPhoneCheck.message, 'Invalid Contact Number');
        return;
      }
    } else if (!isOrg) {
      const clientErr = checkDisplayNameValidation(displayName);
      if (clientErr) {
        setDisplayNameError(clientErr);
        return;
      }
      const donorPhoneCheck = validatePhMobile(phone, { required: false });
      if (!donorPhoneCheck.valid) {
        setActiveTab('contact');
        showError(donorPhoneCheck.message, 'Invalid Contact Number');
        return;
      }
    } else {
      const ngoPhoneCheck = validatePhMobile(phone, { required: true });
      if (!ngoPhoneCheck.valid) {
        setActiveTab('org_contact');
        showError(ngoPhoneCheck.message, 'Valid Mobile Number Required');
        return;
      }
    }

    setSaveState('saving');
    setDisplayNameError('');

    const token = localStorage.getItem('bbdrts_token') || localStorage.getItem('token');
    try {
      const constructedLocation = [
        barangayName ? `Brgy. ${barangayName}` : '',
        cityName,
        provinceName,
        regionName
      ].filter(Boolean).join(', ');

      const payload = isAdmin
        ? {
          id: currentUser?.id,
          email: currentUser?.email,
          role: 'admin',
          name: (displayName || '').trim(),
          phone: (phone || '').trim(),
          title: (adminTitle || '').trim(),
          agency: (adminAgency || '').trim(),
          avatar_url: avatarUrl
        }
        : isOrg
        ? {
          id: currentUser?.id,
          email: currentUser?.email,
          role: 'organization',
          name: orgName,
          phone,
          location: constructedLocation || location,
          bio,
          avatar_url: avatarUrl,
          banner_url: bannerUrl,
          emergency_hotline: emergencyHotline,
          website,
          gcash_name: gcashName,
          gcash_number: gcashNumber,
          gcash_qr_url: gcashQrUrl,
          maya_name: mayaName,
          maya_number: mayaNumber,
          maya_qr_url: mayaQrUrl,
          bank_name: bankName,
          bank_account_name: bankAccountName,
          bank_account_number: bankAccountNumber,
          bank_details: [bankName, bankAccountName, bankAccountNumber ? `Acct: ${bankAccountNumber}` : ''].filter(Boolean).join(' • ') || bankDetails,
          bank_qr_url: bankQrUrl,
          preferences: JSON.stringify({
            regionCode,
            regionName,
            provinceCode,
            provinceName,
            cityCode,
            cityName,
            barangayCode,
            barangayName,
            region: regionName,
            province: provinceName,
            municipality: cityName,
            barangay: barangayName,
            phone_verified: true,
            banner_url: bannerUrl || '',
            gcash_name: gcashName,
            gcash_number: gcashNumber,
            gcash_qr_url: gcashQrUrl || '',
            maya_name: mayaName,
            maya_number: mayaNumber,
            maya_qr_url: mayaQrUrl || '',
            bank_name: bankName,
            bank_account_name: bankAccountName,
            bank_account_number: bankAccountNumber,
            bank_details: [bankName, bankAccountName, bankAccountNumber ? `Acct: ${bankAccountNumber}` : ''].filter(Boolean).join(' • ') || bankDetails,
            bank_qr_url: bankQrUrl || '',
            notifEmailReceipts,
            notifSmsAlerts,
            notifMilestones,
            notifReliefProof,
            website: (cleanedSocialLinks.find((l) => l.platform === 'website')?.url || website || '').trim(),
            occupation,
            socialLink: (cleanedSocialLinks.find((l) => l.platform !== 'website')?.url || cleanedSocialLinks[0]?.url || socialLink || '').trim(),
            socialLinks: cleanedSocialLinks,
            preferredCauses,
            missionStatement,
            focusAreas,
            hqLandmark,
            emergencyHotline,
            emergencyContact
          })
        }
        : {
          id: currentUser?.id,
          email: currentUser?.email,
          role: 'donor',
          name: isCooldownActive ? (currentUser?.display_name || currentUser?.name) : displayName,
          display_name: isCooldownActive ? (currentUser?.display_name || currentUser?.name) : displayName,
          avatar_url: avatarUrl,
          phone,
          location: constructedLocation || location,
          bio,
          is_anonymous: isAnonymous,
          show_badge: showBadge,
          hide_badge: !showBadge,
          preferences: JSON.stringify({
            regionCode,
            regionName,
            provinceCode,
            provinceName,
            cityCode,
            cityName,
            barangayCode,
            barangayName,
            region: regionName,
            province: provinceName,
            municipality: cityName,
            barangay: barangayName,
            phone_verified: true,
            is_anonymous: isAnonymous,
            anonymous: isAnonymous,
            show_badge: showBadge,
            hide_badge: !showBadge,
            notifEmailReceipts,
            notifSmsAlerts,
            notifMilestones,
            notifReliefProof,
            website: (cleanedSocialLinks.find((l) => l.platform === 'website')?.url || '').trim(),
            occupation,
            socialLink: (cleanedSocialLinks.find((l) => l.platform !== 'website')?.url || cleanedSocialLinks[0]?.url || '').trim(),
            socialLinks: cleanedSocialLinks,
            preferredCauses,
            missionStatement,
            focusAreas,
            hqLandmark,
            emergencyHotline,
            emergencyContact
          })
        };

      const res = await fetch(`${API_URL}/api/auth/profile`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        setSaveState('idle');
        const errorMsg = data.error || 'Failed to update profile.';
        if (!isOrg) {
          setDisplayNameError(errorMsg);
        } else {
          showError(errorMsg, 'Update Failed');
        }
        return;
      }

      setSaveState('success');
      showSuccess('Profile updated successfully!', 'Profile Saved');

      if (data.user) {
        try {
          localStorage.setItem('bbdrts_user', JSON.stringify(data.user));
          localStorage.setItem('bbdrts_anon_default', String(isAnonymous));
          localStorage.setItem('bbdrts_show_badge', String(showBadge));
          if (data.user?.id || data.user?.email) {
            localStorage.setItem(`bbdrts_anon_default_${data.user.id || data.user.email}`, String(isAnonymous));
            localStorage.setItem(`bbdrts_show_badge_${data.user.id || data.user.email}`, String(showBadge));
          }
        } catch (_) { }
        window.dispatchEvent(new CustomEvent('bbdrts_profile_updated', { detail: data.user }));
        window.dispatchEvent(new CustomEvent('bbdrts_anon_changed', { detail: { isAnonymous } }));
      }
      if (onProfileUpdated && data.user) {
        onProfileUpdated(data.user);
      }

      // Smooth visual confirmation before closing
      setTimeout(() => {
        setIsClosing(true);
        setTimeout(() => {
          onClose();
        }, 280);
      }, 650);

    } catch (err) {
      setSaveState('idle');
      console.error('Profile update error:', err);
      if (!isOrg && err.message) {
        setDisplayNameError(err.message);
      } else {
        showError(err.message || 'Failed to update profile.', 'Update Failed');
      }
    }
  };

  const userInitials = (isOrg ? (orgName || currentUser?.name || 'NGO') : (displayName || legalName || currentUser?.email || 'US'))
    .replace('@gmail.com', '')
    .split(' ')
    .filter(Boolean)
    .map(n => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  // Render via createPortal directly into document.body to ensure perfect center alignment
  return createPortal(
    <div className={`bbdrts-edit-profile-backdrop ${isClosing ? 'closing' : ''}`} onClick={handleAttemptClose} data-theme={theme}>
      <div className="bbdrts-profile-studio-modal" onClick={e => e.stopPropagation()}>

        {/* ── Minimal Vercel Studio Header ── */}
        <div className="bbdrts-studio-header epm2-header">
          <div className="epm2-header-copy">
            <h3>{isAdmin ? 'Edit Administrator Profile' : isOrg ? 'Edit Organization Profile' : 'Edit Profile'}</h3>
            <p>
              {isAdmin
                ? 'Manage your governance display name, photo, official title, and contact desk.'
                : isOrg
                  ? 'Manage institutional identity, hotlines, payout rails, and accreditation.'
                  : 'Manage your public display name, photo, contact details, and relief profile.'}
            </p>
          </div>
          <div className="epm2-header-right">
            <button type="button" className="bbdrts-kbd-btn" onClick={handleAttemptClose} title="Press Esc to close">ESC</button>
            <button type="button" className="epm2-close-btn" onClick={handleAttemptClose} aria-label="Close" title="Close (Esc)">
              <span className="material-symbols-outlined" style={{ fontSize: '17px' }}>close</span>
            </button>
          </div>
        </div>

        {/* ── 2-Column Vercel Studio Body (Left Navigation Rail + Right Content Canvas) ── */}
        <div className="bbdrts-studio-body epm2-body">

          {/* Left Navigation Rail */}
          <aside className="bbdrts-studio-sidebar epm2-sidebar">
            <div className="epm2-nav-group">
              <span className="epm2-nav-heading">{isAdmin ? 'Governance' : isOrg ? 'Organization' : 'Profile'}</span>

              {isAdmin ? (
                <>
                  <button
                    type="button"
                    className={`epm2-nav-item ${activeTab === 'admin_profile' ? 'active' : ''}`}
                    onClick={() => setActiveTab('admin_profile')}
                  >
                    <span className="material-symbols-outlined">shield_person</span>
                    <span>Admin Profile</span>
                  </button>
                  <button
                    type="button"
                    className={`epm2-nav-item ${activeTab === 'admin_contact' ? 'active' : ''}`}
                    onClick={() => setActiveTab('admin_contact')}
                  >
                    <span className="material-symbols-outlined">call</span>
                    <span>Contact &amp; Desk</span>
                  </button>
                  <button
                    type="button"
                    className={`epm2-nav-item ${activeTab === 'admin_credentials' ? 'active' : ''}`}
                    onClick={() => setActiveTab('admin_credentials')}
                  >
                    <span className="material-symbols-outlined">verified_user</span>
                    <span>Access &amp; Audit</span>
                  </button>
                </>
              ) : !isOrg ? (
                <>
                  <button
                    type="button"
                    className={`epm2-nav-item ${activeTab === 'persona' ? 'active' : ''}`}
                    onClick={() => setActiveTab('persona')}
                  >
                    <span className="material-symbols-outlined">person</span>
                    <span>Public Profile</span>
                  </button>
                  <button
                    type="button"
                    className={`epm2-nav-item ${activeTab === 'contact' ? 'active' : ''}`}
                    onClick={() => setActiveTab('contact')}
                  >
                    <span className="material-symbols-outlined">call</span>
                    <span>Contact &amp; Location</span>
                  </button>
                  <button
                    type="button"
                    className={`epm2-nav-item ${activeTab === 'additional' ? 'active' : ''}`}
                    onClick={() => setActiveTab('additional')}
                  >
                    <span className="material-symbols-outlined">badge</span>
                    <span>Additional Info</span>
                  </button>
                  <button
                    type="button"
                    className={`epm2-nav-item ${activeTab === 'verified' ? 'active' : ''}`}
                    onClick={() => setActiveTab('verified')}
                  >
                    <span className="material-symbols-outlined">verified_user</span>
                    <span>Verified Identity</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className={`epm2-nav-item ${activeTab === 'org_details' ? 'active' : ''}`}
                    onClick={() => setActiveTab('org_details')}
                  >
                    <span className="material-symbols-outlined">corporate_fare</span>
                    <span>Organization Profile</span>
                  </button>
                  <button
                    type="button"
                    className={`epm2-nav-item ${activeTab === 'org_contact' ? 'active' : ''}`}
                    onClick={() => setActiveTab('org_contact')}
                  >
                    <span className="material-symbols-outlined">support_agent</span>
                    <span>Hotlines &amp; Location</span>
                  </button>
                  <button
                    type="button"
                    className={`epm2-nav-item ${activeTab === 'org_additional' ? 'active' : ''}`}
                    onClick={() => setActiveTab('org_additional')}
                  >
                    <span className="material-symbols-outlined">info</span>
                    <span>Additional Info</span>
                  </button>
                  <button
                    type="button"
                    className={`epm2-nav-item ${activeTab === 'org_payments' ? 'active' : ''}`}
                    onClick={() => setActiveTab('org_payments')}
                  >
                    <span className="material-symbols-outlined">account_balance_wallet</span>
                    <span>Payout Rails</span>
                  </button>
                  <button
                    type="button"
                    className={`epm2-nav-item ${activeTab === 'org_kyc' ? 'active' : ''}`}
                    onClick={() => setActiveTab('org_kyc')}
                  >
                    <span className="material-symbols-outlined">verified</span>
                    <span>Accreditation</span>
                  </button>
                </>
              )}
            </div>

            {/* Subtle Account Identity Anchor at Bottom of Rail */}
            <div className="epm2-sidebar-foot">
              <div className="epm2-mini-card">
                <div className="epm2-mini-avatar">
                  {avatarUrl && (avatarUrl.startsWith('data:') || avatarUrl.startsWith('http')) ? (
                    <img src={avatarUrl} alt="Avatar" />
                  ) : avatarUrl && avatarUrl.length < 30 ? (
                    <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>{avatarUrl}</span>
                  ) : (
                    userInitials
                  )}
                </div>
                <div className="epm2-mini-info">
                  <strong title={isOrg ? (orgName || displayName) : displayName}>
                    {isOrg ? (orgName || displayName) : displayName}
                  </strong>
                  <span className="epm2-mini-id">
                    <span className="epm2-dot" />
                    <span>BBDRTS-{isAdmin ? 'ADMIN' : isOrg ? 'NGO' : 'DONOR'}-2026</span>
                  </span>
                </div>
              </div>
            </div>
          </aside>

          {/* Right Content Canvas */}
          <main className="bbdrts-studio-main epm2-main">
            <form onSubmit={handleSubmit} className="bbdrts-studio-form">

              {/* Hidden Global File Inputs (Always Mounted & Available Across All Tabs) */}
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleImageFileChange}
                accept="image/png, image/jpeg, image/webp"
                style={{ display: 'none' }}
              />
              <input
                type="file"
                ref={bannerInputRef}
                onChange={handleBannerSelect}
                accept="image/png, image/jpeg, image/webp"
                style={{ display: 'none' }}
              />

              <div className="bbdrts-studio-scroll-area epm2-scroll">
                {/* ══════════════════════════════════════════════════
                    DONOR: PUBLIC PROFILE TAB
                   ══════════════════════════════════════════════════ */}
                {!isOrg && !isAdmin && activeTab === 'persona' && (
                  <div className="epm2-pane" key="epm2-persona">

                    {/* Borderless Avatar Identity Section */}
                    <div className="epm2-section">
                      <div className="epm2-avatar-row">
                        <button
                          type="button"
                          className="epm2-avatar-btn"
                          onClick={() => fileInputRef.current?.click()}
                          title="Upload profile photo"
                        >
                          <div className="epm2-avatar-circle">
                            {avatarUrl && (avatarUrl.startsWith('data:') || avatarUrl.startsWith('http')) ? (
                              <img src={avatarUrl} alt="Avatar" />
                            ) : avatarUrl && avatarUrl.length < 30 ? (
                              <span className="material-symbols-outlined" style={{ fontSize: '28px' }}>{avatarUrl}</span>
                            ) : (
                              <span>{userInitials}</span>
                            )}
                          </div>
                          <span className="epm2-avatar-overlay">
                            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>photo_camera</span>
                          </span>
                        </button>

                        <div className="epm2-avatar-meta">
                          <div className="epm2-name-line">
                            <h4>{displayName || 'Donor'}</h4>
                            <span className="material-symbols-outlined epm2-verified-icon" title="Verified Donor">verified</span>
                          </div>
                          <p className="epm2-sub-line">PNG, JPG, or WEBP up to 15MB · 1:1 square recommended</p>

                          <div className="epm2-btn-row">
                            <button
                              type="button"
                              className="epm2-btn epm2-btn--solid"
                              onClick={() => fileInputRef.current?.click()}
                            >
                              Upload Photo
                            </button>

                            {(avatarUrl || originalImageSrc) && (avatarUrl?.startsWith('data:') || avatarUrl?.startsWith('http') || originalImageSrc?.startsWith('data:') || originalImageSrc?.startsWith('http')) && (
                              <button
                                type="button"
                                className="epm2-btn epm2-btn--outline"
                                onClick={handleOpenAdjuster}
                                title="Adjust zoom, pan, and rotation"
                              >
                                Adjust Framing
                              </button>
                            )}

                            {avatarUrl && (
                              <button
                                type="button"
                                className="epm2-btn epm2-btn--ghost-danger"
                                onClick={handleRemovePhoto}
                              >
                                Remove
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Monochrome Supporter Icon Presets */}
                      <div className="epm2-preset-bar">
                        <span className="epm2-preset-lbl">Or choose an icon badge</span>
                        <div className="epm2-preset-list">
                          {DONOR_AVATAR_PRESETS.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              className={`epm2-preset-btn ${avatarUrl === p.icon ? 'active' : ''}`}
                              onClick={() => setAvatarUrl(p.icon)}
                              title={p.label}
                            >
                              <span className="material-symbols-outlined">{p.icon}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Public Display Name Section */}
                    <div className="epm2-section">
                      <div className="epm2-field-head">
                        <div>
                          <label htmlFor="epm2-donor-name" className="epm2-field-title">Public Display Name</label>
                          <p className="epm2-field-sub">Shown on public campaign donor lists, passes, and receipts.</p>
                        </div>
                        {isCooldownActive ? (
                          <span className="epm2-status-pill is-warn" title={`Cooldown in effect until ${nextAvailableDateStr}`}>
                            <span className="epm2-dot is-warn" />
                            <span>Cooldown · {nextAvailableDateStr}</span>
                          </span>
                        ) : (
                          <span className="epm2-status-pill">
                            <span className="epm2-dot" />
                            <span>Editable</span>
                          </span>
                        )}
                      </div>

                      <input
                        id="epm2-donor-name"
                        type="text"
                        className={`epm2-input ${isCooldownActive ? 'is-disabled' : ''} ${displayNameError ? 'is-error' : ''}`}
                        value={displayName}
                        onChange={e => {
                          const val = e.target.value;
                          setDisplayName(val);
                          setDisplayNameError(checkDisplayNameValidation(val));
                        }}
                        placeholder="e.g. ReliefPatron, LeyteRelief"
                        disabled={isCooldownActive}
                        required
                      />

                      {displayNameError ? (
                        <p className="epm2-error-text">{displayNameError}</p>
                      ) : (
                        <p className="epm2-note-text">
                          {isCooldownActive
                            ? `Display name changes are limited to once every ${COOLDOWN_DAYS} days. Photos can be changed anytime.`
                            : `3–35 characters. Updating starts a ${COOLDOWN_DAYS}-day security cooldown.`}
                        </p>
                      )}
                    </div>

                    {/* Personal Bio Section */}
                    <div className="epm2-section">
                      <div className="epm2-field-head">
                        <div>
                          <label htmlFor="epm2-donor-bio" className="epm2-field-title">Bio / Supporter Note</label>
                          <p className="epm2-field-sub">Share a short message about your humanitarian focus.</p>
                        </div>
                      </div>
                      <textarea
                        id="epm2-donor-bio"
                        className="epm2-textarea"
                        rows="3"
                        value={bio}
                        onChange={e => setBio(e.target.value)}
                        placeholder="e.g. Supporting transparent disaster response across Eastern Visayas..."
                      />
                    </div>

                  </div>
                )}

                {/* ══════════════════════════════════════════════════
                  DONOR: CONTACT & LOCATION TAB (CLEAN VERCEL REWORK)
                 ══════════════════════════════════════════════════ */}
                {!isOrg && !isAdmin && activeTab === 'contact' && (() => {
                  const phoneCheck = validatePhMobile(phone, { required: false });
                  return (
                  <div className="epm2-pane" key="epm2-contact">

                    {/* Section 1: Mobile Contact Number (Strict 0000 000 0000 + Real NTC Carrier Verification) */}
                    <div className="epm2-section">
                      <div className="epm2-field-head">
                        <div>
                          <label htmlFor="epm2-donor-phone" className="epm2-field-title">Mobile Number</label>
                          <p className="epm2-field-sub">Optional for donors. Validated against Philippine mobile networks (09XX XXX XXXX).</p>
                        </div>
                        {phoneCheck.state === 'valid' && (
                          <span className="epm2-status-pill">
                            <span className="epm2-dot" />
                            <span>{phoneCheck.carrier}</span>
                          </span>
                        )}
                        {(phoneCheck.state === 'invalid' || phoneCheck.state === 'incomplete') && (
                          <span className="epm2-status-pill is-warn">
                            <span className="epm2-dot is-warn" />
                            <span>{phoneCheck.state === 'incomplete' ? 'Incomplete' : 'Unrecognized prefix'}</span>
                          </span>
                        )}
                      </div>

                      <div className={`epm2-phone-wrap ${phoneCheck.state === 'invalid' ? 'is-error' : ''}`}>
                        <span className="epm2-phone-prefix">PH</span>
                        <input
                          id="epm2-donor-phone"
                          type="tel"
                          inputMode="numeric"
                          maxLength={13}
                          className="epm2-phone-input epm2-mono"
                          value={formatPhMobileDisplay(phone)}
                          onChange={e => handlePhoneInputChange(e.target.value)}
                          onBlur={() => setPhone(prev => formatPhMobileDisplay(prev))}
                          placeholder="0917 123 4567"
                        />
                        {phone && (
                          <button
                            type="button"
                            className="epm2-combo-clear"
                            style={{ marginRight: '8px' }}
                            onClick={() => handlePhoneInputChange('')}
                            aria-label="Clear mobile number"
                          >
                            <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>close</span>
                          </button>
                        )}
                      </div>

                      {phoneCheck.state === 'valid' ? (
                        renderMobileOtpBlock(phoneCheck)
                      ) : (
                        phoneCheck.message && (
                          <p className={phoneCheck.valid ? 'epm2-note-text' : 'epm2-error-text'}>
                            {phoneCheck.message}
                          </p>
                        )
                      )}
                    </div>

                    {/* Section 2: Registered Philippine Location (Searchable PSGC Comboboxes) */}
                    <div className="epm2-section">
                      <div className="epm2-field-head">
                        <div>
                          <span className="epm2-field-title">Registered Location</span>
                          <p className="epm2-field-sub">Type or select your Region, Province, City, and Barangay.</p>
                        </div>
                        {(regionName || provinceName || cityName || barangayName) && (
                          <span className="epm2-status-pill" title="Selected location">
                            <span className="epm2-dot" />
                            <span>
                              {[barangayName ? `Brgy. ${barangayName}` : '', cityName, provinceName].filter(Boolean).join(', ') || regionName}
                            </span>
                          </span>
                        )}
                      </div>

                      <div className="epm2-grid-2">
                        <div className="epm2-field">
                          <label htmlFor="epm2-region" className="epm2-label-sm">Region</label>
                          <SearchableLocationSelect
                            id="epm2-region"
                            value={regionCode}
                            options={regionList.map((r) => ({ value: r.region_code, label: r.region_name }))}
                            onChange={handleRegionSelect}
                            placeholder={regionList.length > 0 ? 'Search or select region...' : 'Loading regions...'}
                          />
                        </div>

                        <div className="epm2-field">
                          <label htmlFor="epm2-province" className="epm2-label-sm">Province</label>
                          <SearchableLocationSelect
                            id="epm2-province"
                            value={provinceCode}
                            options={provinceList.map((p) => ({ value: p.province_code, label: p.province_name }))}
                            onChange={handleProvinceSelect}
                            disabled={!regionCode || provinceList.length === 0}
                            placeholder={!regionCode ? 'Select region first' : 'Search or select province...'}
                          />
                        </div>

                        <div className="epm2-field">
                          <label htmlFor="epm2-city" className="epm2-label-sm">Municipality / City</label>
                          <SearchableLocationSelect
                            id="epm2-city"
                            value={cityCode}
                            options={cityList.map((c) => ({ value: c.city_code, label: c.city_name }))}
                            onChange={handleCitySelect}
                            disabled={!provinceCode || cityList.length === 0}
                            placeholder={!provinceCode ? 'Select province first' : 'Search or select city...'}
                          />
                        </div>

                        <div className="epm2-field">
                          <label htmlFor="epm2-brgy" className="epm2-label-sm">Barangay</label>
                          <SearchableLocationSelect
                            id="epm2-brgy"
                            value={barangayCode}
                            options={barangayList.map((b) => ({ value: b.brgy_code, label: b.brgy_name }))}
                            onChange={handleBarangaySelect}
                            disabled={!cityCode || barangayList.length === 0}
                            placeholder={!cityCode ? 'Select city first' : 'Search or select barangay...'}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Section 3: SMS Alert Toggle */}
                    <div className="epm2-section">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={notifSmsAlerts}
                        className="epm2-switch-row"
                        onClick={() => setNotifSmsAlerts(prev => !prev)}
                      >
                        <div>
                          <span className="epm2-field-title">Emergency SMS &amp; On-Chain Receipts</span>
                          <p className="epm2-field-sub">Receive priority SMS alerts for critical regional disasters and notarized receipts.</p>
                        </div>
                        <span className={`epm2-switch ${notifSmsAlerts ? 'is-on' : ''}`}>
                          <span className="epm2-switch-thumb" />
                        </span>
                      </button>
                    </div>

                  </div>
                  );
                })()}

                {/* ══════════════════════════════════════════════════
                  DONOR: ADDITIONAL INFO TAB (CLEAN VERCEL REWORK)
                 ══════════════════════════════════════════════════ */}
                {!isOrg && !isAdmin && activeTab === 'additional' && (
                  <div className="epm2-pane" key="epm2-additional">

                    {/* Section 1: Background & Emergency Contact */}
                    <div className="epm2-section">
                      <div className="epm2-field-head">
                        <div>
                          <span className="epm2-field-title">Background &amp; Emergency Contact</span>
                          <p className="epm2-field-sub">Optional personal context and an emergency point of contact.</p>
                        </div>
                      </div>

                      <div className="epm2-field">
                        <label htmlFor="epm2-occupation" className="epm2-label-sm">Occupation / Profession</label>
                        <input
                          id="epm2-occupation"
                          type="text"
                          className="epm2-input"
                          value={occupation}
                          onChange={e => setOccupation(e.target.value)}
                          placeholder="e.g. Software Engineer, Educator, Nurse"
                          maxLength={80}
                        />
                      </div>

                      <div className="epm2-grid-2">
                        <div className="epm2-field">
                          <label htmlFor="epm2-emergency-name" className="epm2-label-sm">Emergency Contact Name</label>
                          <input
                            id="epm2-emergency-name"
                            type="text"
                            className="epm2-input"
                            value={emergencyContactName}
                            onChange={e => setEmergencyContactName(e.target.value)}
                            placeholder="e.g. Maria Santos"
                            maxLength={60}
                          />
                        </div>

                        <div className="epm2-field">
                          <label htmlFor="epm2-emergency-phone" className="epm2-label-sm">Contact Number</label>
                          <input
                            id="epm2-emergency-phone"
                            type="tel"
                            className="epm2-input"
                            value={emergencyContactPhone}
                            onChange={e => setEmergencyContactPhone(e.target.value)}
                            placeholder="e.g. 0917 123 4567"
                            maxLength={32}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Section 2: Multiple Websites & Social Profiles */}
                    {renderMultiLinksBuilder(
                      'Websites & Social Profiles',
                      'Add as many personal websites or social handles as you want (auto-detects platforms).'
                    )}

                    {/* Section 3: Preferred Relief Causes with Interactive Tag Bar */}
                    <div className="epm2-section">
                      <div className="epm2-field-head">
                        <div>
                          <label htmlFor="epm2-causes" className="epm2-field-title">Preferred Relief Causes</label>
                          <p className="epm2-field-sub">Select relief sectors you prioritize or type a custom cause and press Enter.</p>
                        </div>
                      </div>

                      <div className="epm2-cause-selected-bar">
                        {parsedCausesList.map((cause) => (
                          <span key={cause} className="epm2-cause-tag">
                            <span>{cause}</span>
                            <button
                              type="button"
                              className="epm2-cause-tag-x"
                              onClick={() => toggleCauseValue(cause)}
                              aria-label={`Remove ${cause}`}
                            >
                              <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>close</span>
                            </button>
                          </span>
                        ))}
                        <input
                          id="epm2-causes"
                          type="text"
                          className="epm2-cause-inline-input"
                          value={customCauseDraft}
                          onChange={(e) => setCustomCauseDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if ((e.key === 'Enter' || e.key === ',') && customCauseDraft.trim()) {
                              e.preventDefault();
                              const clean = customCauseDraft.replace(/,/g, '').trim();
                              if (clean && !parsedCausesList.some((c) => c.toLowerCase() === clean.toLowerCase())) {
                                setPreferredCauses([...parsedCausesList, clean].join(', '));
                              }
                              setCustomCauseDraft('');
                            } else if (e.key === 'Backspace' && !customCauseDraft && parsedCausesList.length > 0) {
                              setPreferredCauses(parsedCausesList.slice(0, -1).join(', '));
                            }
                          }}
                          placeholder={parsedCausesList.length === 0 ? 'Select below or type a custom cause...' : 'Add another cause...'}
                          maxLength={48}
                        />
                      </div>

                      <div className="epm2-chip-row">
                        {[
                          'Typhoon Relief',
                          'Flood Evacuation',
                          'Medical Aid',
                          'Food & Clean Water',
                          'Shelter Rebuilding',
                          'Education & Youth',
                          'Earthquake Response',
                          'Livelihood Recovery'
                        ].map((cause) => {
                          const hasCause = parsedCausesList.some((c) => c.toLowerCase() === cause.toLowerCase());
                          return (
                            <button
                              key={cause}
                              type="button"
                              className={`epm2-chip ${hasCause ? 'is-selected' : ''}`}
                              onClick={() => toggleCauseValue(cause)}
                            >
                              {hasCause ? '✓ ' : '+ '}{cause}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                  </div>
                )}

                {/* ══════════════════════════════════════════════════
                  DONOR: VERIFIED IDENTITY TAB (CLEAN VERCEL REWORK)
                 ══════════════════════════════════════════════════ */}
                {!isOrg && !isAdmin && activeTab === 'verified' && (
                  <div className="epm2-pane" key="epm2-verified">

                    <div className="epm2-section">
                      <div className="epm2-field-head">
                        <div>
                          <span className="epm2-field-title">Verified Identity &amp; Ledger Record</span>
                          <p className="epm2-field-sub">Immutable credentials bound to your notarized Sepolia donation receipts.</p>
                        </div>
                      </div>

                      <div className="epm2-kv-card">
                        <div className="epm2-kv-row">
                          <div className="epm2-kv-info">
                            <span className="epm2-kv-lbl">Registered Legal Name</span>
                            <span className="epm2-kv-val">{legalName}</span>
                          </div>
                          <span className="epm2-status-pill">
                            <span className="material-symbols-outlined" style={{ fontSize: '12px', opacity: 0.75 }}>lock</span>
                            <span>Permanent</span>
                          </span>
                        </div>

                        <div className="epm2-kv-row">
                          <div className="epm2-kv-info">
                            <span className="epm2-kv-lbl">Account Email</span>
                            <span className="epm2-kv-val">{currentUser?.email || 'Not provided'}</span>
                          </div>
                          <span className="epm2-status-pill">
                            <span className="epm2-dot" />
                            <span>Verified</span>
                          </span>
                        </div>

                        <div className="epm2-kv-row">
                          <div className="epm2-kv-info">
                            <span className="epm2-kv-lbl">Account Identifier</span>
                            <span className="epm2-kv-val epm2-mono">
                              {currentUser?.system_id || `BBDRTS-DONOR-2026-${String(currentUser?.id || 1).padStart(5, '0')}`}
                            </span>
                          </div>
                          <span className="epm2-status-pill">
                            <span>Verified Donor</span>
                          </span>
                        </div>

                        <div className="epm2-kv-row">
                          <div className="epm2-kv-info">
                            <span className="epm2-kv-lbl">Blockchain Audit Trail</span>
                            <span className="epm2-kv-val">Gasless Ethereum Sepolia · Chain ID 11155111</span>
                          </div>
                          <span className="epm2-status-pill">
                            <span className="epm2-dot" />
                            <span>Active</span>
                          </span>
                        </div>
                      </div>

                      <p className="epm2-note-text" style={{ marginTop: '4px' }}>
                        To update your login email, password, or two-factor authentication, visit the Security tab in Profile &amp; Settings.
                      </p>
                    </div>

                  </div>
                )}

                {/* ══════════════════════════════════════════════════
                  DONOR: NOTIFICATION PREFERENCES TAB
                 ══════════════════════════════════════════════════ */}
                {!isOrg && !isAdmin && activeTab === 'notifications' && (
                  <div className="bbdrts-studio-pane fade-in">
                    <div className="bbdrts-studio-card">
                      <div className="bbdrts-studio-card-header">
                        <div className="bbdrts-studio-card-title-wrap">
                          <div className="bbdrts-studio-card-icon-box">
                            <span className="material-symbols-outlined">notifications</span>
                          </div>
                          <div>
                            <h5>Disaster & Ledger Notification Channels</h5>
                            <span>Configure which event alerts are dispatched to your email and phone.</span>
                          </div>
                        </div>
                      </div>

                      <div className="bbdrts-sms-toggles-list">
                        <label className="bbdrts-toggle-row">
                          <div className="bbdrts-toggle-meta">
                            <strong>Email Donation Receipts & Tax Summaries</strong>
                            <span>Send official cryptographic donation certificates to {currentUser?.email}.</span>
                          </div>
                          <input
                            type="checkbox"
                            className="bbdrts-switch-checkbox"
                            checked={notifEmailReceipts}
                            onChange={e => setNotifEmailReceipts(e.target.checked)}
                          />
                        </label>

                        <label className="bbdrts-toggle-row">
                          <div className="bbdrts-toggle-meta">
                            <strong>Critical Calamity Warnings (Signal 3+ / M6.0+ Quake)</strong>
                            <span>Receive priority SMS dispatches when severe disaster campaigns launch in your region.</span>
                          </div>
                          <input
                            type="checkbox"
                            className="bbdrts-switch-checkbox"
                            checked={notifSmsAlerts}
                            onChange={e => setNotifSmsAlerts(e.target.checked)}
                          />
                        </label>

                        <label className="bbdrts-toggle-row">
                          <div className="bbdrts-toggle-meta">
                            <strong>Campaign Milestone & Escrow Release Alerts</strong>
                            <span>Notify me when smart contract fund milestones are verified and released to NGOs.</span>
                          </div>
                          <input
                            type="checkbox"
                            className="bbdrts-switch-checkbox"
                            checked={notifMilestones}
                            onChange={e => setNotifMilestones(e.target.checked)}
                          />
                        </label>

                        <label className="bbdrts-toggle-row">
                          <div className="bbdrts-toggle-meta">
                            <strong>Beneficiary Proof of Delivery Updates</strong>
                            <span>Notify me when field officers upload photo proof of aid distribution to affected families.</span>
                          </div>
                          <input
                            type="checkbox"
                            className="bbdrts-switch-checkbox"
                            checked={notifReliefProof}
                            onChange={e => setNotifReliefProof(e.target.checked)}
                          />
                        </label>

                        <label className="bbdrts-toggle-row">
                          <div className="bbdrts-toggle-meta">
                            <strong>Anonymous Donor Mode</strong>
                            <span>Hide your name across your public profile, leaderboard, and all donations.</span>
                          </div>
                          <input
                            type="checkbox"
                            className="bbdrts-switch-checkbox"
                            checked={isAnonymous}
                            onChange={e => setIsAnonymous(e.target.checked)}
                          />
                        </label>
                      </div>
                    </div>
                  </div>
                )}

                {/* ══════════════════════════════════════════════════
                  DONOR: APPEARANCE & THEME TAB
                 ══════════════════════════════════════════════════ */}
                {/* ══════════════════════════════════════════════════
                  APPEARANCE & THEME TAB (UNIVERSAL)
                 ══════════════════════════════════════════════════ */}
                {activeTab === 'appearance' && (
                  <div className="bbdrts-studio-pane fade-in">
                    <div className="bbdrts-studio-card">
                      <div className="bbdrts-studio-card-header">
                        <div className="bbdrts-studio-card-title-wrap">
                          <div className="bbdrts-studio-card-icon-box">
                            <span className="material-symbols-outlined">palette</span>
                          </div>
                          <div>
                            <h5>Visual Appearance & Theme</h5>
                            <span>Select your preferred visual palette across the BBDRTS relief ecosystem.</span>
                          </div>
                        </div>
                      </div>

                      <div className="bbdrts-theme-selection-grid">
                        {/* Light Mode (Default) */}
                        <div
                          className={`bbdrts-theme-choice-card ${theme === 'light' ? 'active' : ''}`}
                          onClick={() => {
                            if (setTheme) setTheme('light');
                            document.documentElement.setAttribute('data-theme', 'light');
                            localStorage.setItem('bbdrts_theme', 'light');
                          }}
                        >
                          <div className="bbdrts-theme-preview-box light">
                            <span className="material-symbols-outlined">light_mode</span>
                          </div>
                          <div className="bbdrts-theme-choice-info">
                            <div className="bbdrts-theme-choice-title">
                              <strong>Light Mode (Default)</strong>
                              {theme === 'light' && <span className="bbdrts-theme-active-tag">Active</span>}
                            </div>
                            <span>Clean, spacious white canvas with soft borders and readable typography.</span>
                          </div>
                        </div>

                        {/* Dark Mode */}
                        <div
                          className={`bbdrts-theme-choice-card ${theme === 'dark' ? 'active' : ''}`}
                          onClick={() => {
                            if (setTheme) setTheme('dark');
                            document.documentElement.setAttribute('data-theme', 'dark');
                            localStorage.setItem('bbdrts_theme', 'dark');
                          }}
                        >
                          <div className="bbdrts-theme-preview-box dark">
                            <span className="material-symbols-outlined">dark_mode</span>
                          </div>
                          <div className="bbdrts-theme-choice-info">
                            <div className="bbdrts-theme-choice-title">
                              <strong>Dark Mode</strong>
                              {theme === 'dark' && <span className="bbdrts-theme-active-tag">Active</span>}
                            </div>
                            <span>Deep charcoal and obsidian background with comfortable contrast.</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* ══════════════════════════════════════════════════
                  SECURITY & WEB3 SESSIONS TAB (UNIVERSAL)
                 ══════════════════════════════════════════════════ */}
                {activeTab === 'security' && (
                  <div className="bbdrts-studio-pane fade-in">
                    <div className="bbdrts-studio-card">
                      <div className="bbdrts-studio-card-header">
                        <div className="bbdrts-studio-card-title-wrap">
                          <div className="bbdrts-studio-card-icon-box">
                            <span className="material-symbols-outlined">security</span>
                          </div>
                          <div>
                            <h5>Account Security &amp; Blockchain Audit Export</h5>
                            <span>Inspect your active authentication session and download your Sepolia audit record.</span>
                          </div>
                        </div>
                      </div>

                      <div className="bbdrts-studio-credentials-list">
                        <div className="bbdrts-studio-cred-row">
                          <div className="bbdrts-studio-cred-meta">
                            <span className="bbdrts-studio-cred-label">Blockchain Notarization Engine</span>
                            <span className="bbdrts-studio-cred-val">Gasless Ethereum Sepolia Audit Relayer Active</span>
                          </div>
                          <span className="bbdrts-verified-badge-inline">
                            <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>verified</span>
                            Secure
                          </span>
                        </div>

                        <div className="bbdrts-studio-cred-row">
                          <div className="bbdrts-studio-cred-meta">
                            <span className="bbdrts-studio-cred-label">Authenticated Session Token</span>
                            <span className="bbdrts-studio-cred-val">JWT Multi-Factor Bearer Session</span>
                          </div>
                          <span className="bbdrts-permanent-badge-inline">
                            <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>key</span>
                            Active
                          </span>
                        </div>
                      </div>

                      <div className="bbdrts-security-actions-row" style={{ marginTop: '14px' }}>
                        <button
                          type="button"
                          className="bbdrts-studio-btn-sm outline"
                          onClick={() => {
                            const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify({
                              entity: isOrg ? (orgName || currentUser?.name) : (currentUser?.name || currentUser?.email),
                              role: currentUser?.role || 'user',
                              audit_mode: 'Gasless Sepolia Relayer (PHP Native)',
                              export_date: new Date().toISOString(),
                              protocol: "BBDRTS Sepolia Relief Ledger"
                            }, null, 2));
                            const downloadAnchor = document.createElement('a');
                            downloadAnchor.setAttribute("href", dataStr);
                            downloadAnchor.setAttribute("download", `bbdrts_${isOrg ? 'ngo' : 'donor'}_audit_${currentUser?.id || 'export'}.json`);
                            document.body.appendChild(downloadAnchor);
                            downloadAnchor.click();
                            downloadAnchor.remove();
                            showSuccess('On-chain audit certificate exported successfully!', 'Audit Exported');
                          }}
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>download</span>
                          <span>Export On-Chain Relief Record (JSON)</span>
                        </button>
                      </div>

                    </div>
                  </div>
                )}

                {/* ══════════════════════════════════════════════════
                  ORGANIZATION TABS: PROFILE & COVER BANNER STUDIO
                 ══════════════════════════════════════════════════ */}
                {isOrg && activeTab === 'org_details' && (
                  <div className="epm2-pane" key="epm2-org-details">

                    {/* Banner + Cleanly Anchored Logo & Identity Row */}
                    <div className="epm2-section">
                      <div
                        className="epm2-ngo-banner"
                        onClick={() => bannerInputRef.current?.click()}
                      >
                        <div
                          className="epm2-ngo-banner-img"
                          style={
                            bannerUrl && (bannerUrl.startsWith('data:') || bannerUrl.startsWith('http') || bannerUrl.startsWith('/') || bannerUrl.includes('.jpg') || bannerUrl.includes('.png'))
                              ? { backgroundImage: `url(${bannerUrl})` }
                              : bannerUrl && bannerUrl.startsWith('linear-gradient')
                                ? { background: bannerUrl }
                                : { background: 'linear-gradient(135deg, #0d0d0f 0%, #18181b 100%)' }
                          }
                        />
                        <div className="epm2-ngo-banner-scrim" />
                        <div className="epm2-ngo-banner-actions">
                          <button
                            type="button"
                            className="epm2-banner-pill"
                            onClick={(e) => {
                              e.stopPropagation();
                              bannerInputRef.current?.click();
                            }}
                          >
                            <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>photo_camera</span>
                            <span>{bannerUrl ? 'Change Banner' : 'Upload Banner'}</span>
                          </button>
                          {bannerUrl && (
                            <button
                              type="button"
                              className="epm2-banner-pill is-danger"
                              onClick={(e) => {
                                e.stopPropagation();
                                setBannerUrl('');
                              }}
                              title="Remove cover banner"
                            >
                              <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>delete</span>
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="epm2-ngo-id-row">
                        <div className="epm2-ngo-id-left">
                          <button
                            type="button"
                            className="epm2-avatar-btn epm2-ngo-logo-btn"
                            onClick={() => fileInputRef.current?.click()}
                            title="Change organization logo"
                          >
                            <div className="epm2-avatar-circle epm2-avatar-circle--ngo">
                              {avatarUrl && (avatarUrl.startsWith('data:') || avatarUrl.startsWith('http')) ? (
                                <img src={avatarUrl} alt="Logo" />
                              ) : avatarUrl && avatarUrl.length < 30 ? (
                                <span className="material-symbols-outlined" style={{ fontSize: '28px' }}>{avatarUrl}</span>
                              ) : (
                                <span>{userInitials}</span>
                              )}
                            </div>
                            <span className="epm2-avatar-overlay">
                              <span className="material-symbols-outlined" style={{ fontSize: '17px' }}>photo_camera</span>
                            </span>
                          </button>

                          <div className="epm2-ngo-id-copy">
                            <div className="epm2-name-line">
                              <h4>{orgName || 'Organization Profile'}</h4>
                              {(currentUser?.verification_status === 'Approved' || currentUser?.Verification_Status === 'Approved') && (
                                <span
                                  className="material-symbols-outlined epm2-verified-icon"
                                  title={`SEC Verified NGO · Verified ${verifiedDateStr}`}
                                >
                                  verified
                                </span>
                              )}
                            </div>
                            <p className="epm2-sub-line">
                              {(currentUser?.verification_status === 'Approved' || currentUser?.Verification_Status === 'Approved')
                                ? `SEC & DSWD Accredited · ${verifiedDateStr}`
                                : (currentUser?.verification_status === 'Pending' || currentUser?.Verification_Status === 'Pending')
                                  ? `Accreditation Pending · ${verifiedDateStr}`
                                  : 'Registered Humanitarian Entity'}
                            </p>
                          </div>
                        </div>

                        <div className="epm2-ngo-logo-actions">
                          <button
                            type="button"
                            className="epm2-btn epm2-btn--solid epm2-btn--sm"
                            onClick={() => fileInputRef.current?.click()}
                          >
                            {avatarUrl ? 'Change Logo' : 'Upload Logo'}
                          </button>
                          {(avatarUrl || originalImageSrc) && (avatarUrl?.startsWith('data:') || avatarUrl?.startsWith('http') || originalImageSrc?.startsWith('data:') || originalImageSrc?.startsWith('http')) && (
                            <button
                              type="button"
                              className="epm2-btn epm2-btn--outline epm2-btn--sm"
                              onClick={handleOpenAdjuster}
                              title="Adjust logo framing"
                            >
                              Adjust
                            </button>
                          )}
                          {avatarUrl && (
                            <button
                              type="button"
                              className="epm2-btn epm2-btn--ghost-danger epm2-btn--sm"
                              onClick={handleRemovePhoto}
                              title="Remove logo"
                            >
                              <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>delete</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Official Non-Profit Name & Website (Balanced 2-Col) */}
                    <div className="epm2-section">
                      <div className="epm2-grid-2">
                        <div className="epm2-field">
                          <label htmlFor="epm2-org-name" className="epm2-label-sm">Official Organization Name</label>
                          <input
                            id="epm2-org-name"
                            type="text"
                            className="epm2-input"
                            value={orgName}
                            onChange={e => setOrgName(e.target.value)}
                            placeholder="e.g. Philippine Red Cross - Southern Leyte"
                            required
                          />
                        </div>

                        <div className="epm2-field">
                          <label htmlFor="epm2-org-web" className="epm2-label-sm">Official Website</label>
                          <input
                            id="epm2-org-web"
                            type="url"
                            className="epm2-input"
                            value={website}
                            onChange={e => setWebsite(e.target.value)}
                            placeholder="https://redcross.org.ph"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Humanitarian Mission Statement */}
                    <div className="epm2-section">
                      <div className="epm2-field-head">
                        <div>
                          <label htmlFor="epm2-org-bio" className="epm2-field-title">Humanitarian Mission Statement</label>
                          <p className="epm2-field-sub">Displayed on your public NGO audit profile and active relief campaigns.</p>
                        </div>
                        <span className="epm2-kbd">{(bio || '').length} / 500</span>
                      </div>
                      <textarea
                        id="epm2-org-bio"
                        className="epm2-textarea"
                        rows="3"
                        maxLength={500}
                        value={bio}
                        onChange={e => setBio(e.target.value)}
                        placeholder="Describe your organization's mission, emergency focus, and disaster response capabilities..."
                      />
                    </div>

                  </div>
                )}

                {/* ══════════════════════════════════════════════════
                  ORGANIZATION TABS: HOTLINES & REGIONAL BASE
                 ══════════════════════════════════════════════════ */}
                {isOrg && activeTab === 'org_contact' && (() => {
                  const ngoPhoneCheck = validatePhMobile(phone, { required: true });
                  return (
                  <div className="epm2-pane" key="epm2-org-contact">

                    {/* Section 1: Emergency Operations & Mandatory Verified PH Mobile Dispatch */}
                    <div className="epm2-section">
                      <div className="epm2-field-head">
                        <div>
                          <span className="epm2-field-title">Emergency Dispatch &amp; Hotlines</span>
                          <p className="epm2-field-sub">Verified Philippine mobile number is required for NGO relief coordination.</p>
                        </div>
                        {ngoPhoneCheck.state === 'valid' ? (
                          <span className="epm2-status-pill">
                            <span className="epm2-dot" />
                            <span>{ngoPhoneCheck.carrier}</span>
                          </span>
                        ) : (
                          <span className="epm2-status-pill is-warn">
                            <span className="epm2-dot is-warn" />
                            <span>Required</span>
                          </span>
                        )}
                      </div>

                      <div className="epm2-grid-2">
                        <div className="epm2-field">
                          <label htmlFor="epm2-ngo-hotline" className="epm2-label-sm">24/7 Operations Hotline</label>
                          <input
                            id="epm2-ngo-hotline"
                            type="text"
                            className="epm2-input"
                            value={emergencyHotline}
                            onChange={e => setEmergencyHotline(e.target.value)}
                            placeholder="e.g. (053) 570-9111 / 143"
                          />
                        </div>

                        <div className="epm2-field">
                          <label htmlFor="epm2-ngo-phone" className="epm2-label-sm">Primary Mobile Dispatch *</label>
                          <div className={`epm2-phone-wrap ${!ngoPhoneCheck.valid && phone ? 'is-error' : ''}`}>
                            <span className="epm2-phone-prefix">PH</span>
                            <input
                              id="epm2-ngo-phone"
                              type="tel"
                              inputMode="numeric"
                              maxLength={13}
                              className="epm2-phone-input epm2-mono"
                              value={formatPhMobileDisplay(phone)}
                              onChange={e => handlePhoneInputChange(e.target.value)}
                              onBlur={() => setPhone(prev => formatPhMobileDisplay(prev))}
                              placeholder="0917 888 9999"
                              required
                            />
                          </div>
                          {ngoPhoneCheck.state === 'valid' ? (
                            renderMobileOtpBlock(ngoPhoneCheck)
                          ) : (
                            ngoPhoneCheck.message && (
                              <p className={ngoPhoneCheck.valid ? 'epm2-note-text' : 'epm2-error-text'}>
                                {ngoPhoneCheck.message}
                              </p>
                            )
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Section 2: Headquarters / Regional Base (Searchable PSGC Comboboxes) */}
                    <div className="epm2-section">
                      <div className="epm2-field-head">
                        <div>
                          <span className="epm2-field-title">Headquarters Location (PSGC)</span>
                          <p className="epm2-field-sub">Type or select your Region, Province, City, and Barangay.</p>
                        </div>
                        {(barangayName || cityName || provinceName || regionName) && (
                          <span className="epm2-status-pill">
                            <span className="epm2-dot" />
                            <span>
                              {[barangayName ? `Brgy. ${barangayName}` : '', cityName, provinceName].filter(Boolean).join(', ') || regionName}
                            </span>
                          </span>
                        )}
                      </div>

                      <div className="epm2-grid-2">
                        <div className="epm2-field">
                          <label htmlFor="epm2-ngo-region" className="epm2-label-sm">Region</label>
                          <SearchableLocationSelect
                            id="epm2-ngo-region"
                            value={regionCode}
                            options={regionList.map((r) => ({ value: r.region_code, label: r.region_name }))}
                            onChange={handleRegionSelect}
                            placeholder={regionList.length > 0 ? 'Search or select region...' : 'Loading regions...'}
                          />
                        </div>

                        <div className="epm2-field">
                          <label htmlFor="epm2-ngo-province" className="epm2-label-sm">Province / District</label>
                          <SearchableLocationSelect
                            id="epm2-ngo-province"
                            value={provinceCode}
                            options={provinceList.map((p) => ({ value: p.province_code, label: p.province_name }))}
                            onChange={handleProvinceSelect}
                            disabled={!regionCode || provinceList.length === 0}
                            placeholder={!regionCode ? 'Select region first' : 'Search or select province...'}
                          />
                        </div>

                        <div className="epm2-field">
                          <label htmlFor="epm2-ngo-city" className="epm2-label-sm">Municipality / City</label>
                          <SearchableLocationSelect
                            id="epm2-ngo-city"
                            value={cityCode}
                            options={cityList.map((c) => ({ value: c.city_code, label: c.city_name }))}
                            onChange={handleCitySelect}
                            disabled={!provinceCode || cityList.length === 0}
                            placeholder={!provinceCode ? 'Select province first' : 'Search or select city...'}
                          />
                        </div>

                        <div className="epm2-field">
                          <label htmlFor="epm2-ngo-brgy" className="epm2-label-sm">Barangay</label>
                          <SearchableLocationSelect
                            id="epm2-ngo-brgy"
                            value={barangayCode}
                            options={barangayList.map((b) => ({ value: b.brgy_code, label: b.brgy_name }))}
                            onChange={handleBarangaySelect}
                            disabled={!cityCode || barangayList.length === 0}
                            placeholder={!cityCode ? 'Select city first' : 'Search or select barangay...'}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Section 3: Disaster Broadcast SMS Alerts */}
                    <div className="epm2-section">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={notifSmsAlerts}
                        className="epm2-switch-row"
                        onClick={() => setNotifSmsAlerts(prev => !prev)}
                      >
                        <div>
                          <span className="epm2-field-title">Disaster Dispatch &amp; Emergency SMS Alerts</span>
                          <p className="epm2-field-sub">Receive immediate SMS alerts when emergency relief campaigns are assigned to your base.</p>
                        </div>
                        <span className={`epm2-switch ${notifSmsAlerts ? 'is-on' : ''}`}>
                          <span className="epm2-switch-thumb" />
                        </span>
                      </button>
                    </div>

                  </div>
                  );
                })()}

                {/* ══════════════════════════════════════════════════
                  NGO: ADDITIONAL INFO TAB (CLEAN VERCEL REWORK)
                 ══════════════════════════════════════════════════ */}
                {isOrg && activeTab === 'org_additional' && (
                  <div className="epm2-pane" key="epm2-org-additional">

                    {/* Section 1: Headquarters Logistics */}
                    <div className="epm2-section">
                      <div className="epm2-field-head">
                        <div>
                          <span className="epm2-field-title">Headquarters Logistics</span>
                          <p className="epm2-field-sub">Landmark or dispatch base displayed on your public NGO profile.</p>
                        </div>
                      </div>

                      <div className="epm2-field">
                        <label htmlFor="epm2-ngo-landmark" className="epm2-label-sm">HQ Landmark / Logistics Base</label>
                        <input
                          id="epm2-ngo-landmark"
                          type="text"
                          className="epm2-input"
                          value={hqLandmark}
                          onChange={e => setHqLandmark(e.target.value)}
                          placeholder="e.g. Near Provincial Capitol"
                          maxLength={120}
                        />
                      </div>
                    </div>

                    {/* Section 2: Official Websites & Social Profiles */}
                    {renderMultiLinksBuilder(
                      'Official Websites & Social Profiles',
                      'Add your NGO website, Facebook page, LinkedIn, X, YouTube, or field update channels.'
                    )}

                    {/* Section 2: Primary Disaster Response Focus Areas + Interactive Chips */}
                    <div className="epm2-section">
                      <div className="epm2-field-head">
                        <div>
                          <label htmlFor="epm2-ngo-focus" className="epm2-field-title">Disaster Response Focus Areas</label>
                          <p className="epm2-field-sub">Key humanitarian sectors and field deployment capabilities.</p>
                        </div>
                      </div>

                      <input
                        id="epm2-ngo-focus"
                        type="text"
                        className="epm2-input"
                        value={focusAreas}
                        onChange={e => setFocusAreas(e.target.value)}
                        placeholder="e.g. Typhoon Relief, Medical First Response, Clean Water"
                        maxLength={160}
                      />

                      <div className="epm2-chip-row">
                        {[
                          'Typhoon Relief',
                          'Flood Evacuation',
                          'Medical First Response',
                          'Food & Clean Water',
                          'Search & Rescue',
                          'Shelter Rebuilding',
                          'Psychosocial Support'
                        ].map((area) => {
                          const hasArea = (focusAreas || '').toLowerCase().includes(area.toLowerCase());
                          return (
                            <button
                              key={area}
                              type="button"
                              className={`epm2-chip ${hasArea ? 'is-selected' : ''}`}
                              onClick={() => {
                                if (hasArea) {
                                  const next = (focusAreas || '')
                                    .split(',')
                                    .map(s => s.trim())
                                    .filter(s => s && s.toLowerCase() !== area.toLowerCase())
                                    .join(', ');
                                  setFocusAreas(next);
                                } else {
                                  setFocusAreas(prev => prev ? `${prev}, ${area}` : area);
                                }
                              }}
                            >
                              {hasArea ? '✓ ' : '+ '}{area}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Section 3: Core Mandate Summary */}
                    <div className="epm2-section">
                      <div className="epm2-field-head">
                        <div>
                          <label htmlFor="epm2-ngo-mandate" className="epm2-field-title">Core Mandate Summary</label>
                          <p className="epm2-field-sub">Short public mandate displayed in campaign headers and audit profiles.</p>
                        </div>
                        <span className="epm2-kbd">{(missionStatement || '').length} / 350</span>
                      </div>

                      <textarea
                        id="epm2-ngo-mandate"
                        className="epm2-textarea"
                        value={missionStatement}
                        onChange={e => setMissionStatement(e.target.value)}
                        placeholder="Summarize your organization's core disaster response mandate and community goals..."
                        rows={3}
                        maxLength={350}
                      />
                    </div>

                  </div>
                )}

                {/* ══════════════════════════════════════════════════
                  NGO: PAYOUT RAILS TAB (CLEAN VERCEL REWORK)
                 ══════════════════════════════════════════════════ */}
                {isOrg && activeTab === 'org_payments' && (() => {
                  const gcashQrs = savedQrLibrary.filter(q => q.payment_method === 'GCash');
                  const mayaQrs = savedQrLibrary.filter(q => q.payment_method === 'Maya');
                  const bankQrs = savedQrLibrary.filter(q => q.payment_method === 'Bank');

                  const activeChannelName = activePaymentChannelTab === 'gcash' ? 'GCash' : activePaymentChannelTab === 'maya' ? 'Maya' : 'Bank';
                  const activeChannelQrs = activePaymentChannelTab === 'gcash' ? gcashQrs : activePaymentChannelTab === 'maya' ? mayaQrs : bankQrs;
                  const activeChannelQrUrl = activePaymentChannelTab === 'gcash' ? gcashQrUrl : activePaymentChannelTab === 'maya' ? mayaQrUrl : bankQrUrl;

                  const gcashReady = Boolean(gcashNumber || gcashQrUrl || gcashQrs.length > 0);
                  const mayaReady = Boolean(mayaNumber || mayaQrUrl || mayaQrs.length > 0);
                  const bankReady = Boolean(bankAccountNumber || bankQrUrl || bankQrs.length > 0);

                  const gcashCheck = validatePhMobile(gcashNumber, { required: false });
                  const mayaCheck = validatePhMobile(mayaNumber, { required: false });

                  return (
                  <div className="epm2-pane" key="epm2-org-payments">

                    {/* Header & Full-Width 3-Column Channel Switcher with Live QR Counts */}
                    <div className="epm2-section">
                      <div className="epm2-field-head">
                        <div>
                          <span className="epm2-field-title">Donation Receiving Channels</span>
                          <p className="epm2-field-sub">Manage receiving accounts and upload multiple reusable QR codes per channel.</p>
                        </div>
                      </div>

                      <div className="epm2-seg-group epm2-seg-group--full" role="tablist" aria-label="Payout rail channels">
                        <button
                          type="button"
                          role="tab"
                          aria-selected={activePaymentChannelTab === 'gcash'}
                          className={`epm2-seg-btn ${activePaymentChannelTab === 'gcash' ? 'active' : ''}`}
                          onClick={() => { setActivePaymentChannelTab('gcash'); setAddingQrChannel(null); }}
                        >
                          <span className={`epm2-dot ${gcashReady ? '' : 'is-off'}`} />
                          <span>GCash</span>
                          <span className="epm2-seg-count">{gcashQrs.length}</span>
                        </button>

                        <button
                          type="button"
                          role="tab"
                          aria-selected={activePaymentChannelTab === 'maya'}
                          className={`epm2-seg-btn ${activePaymentChannelTab === 'maya' ? 'active' : ''}`}
                          onClick={() => { setActivePaymentChannelTab('maya'); setAddingQrChannel(null); }}
                        >
                          <span className={`epm2-dot ${mayaReady ? '' : 'is-off'}`} />
                          <span>Maya</span>
                          <span className="epm2-seg-count">{mayaQrs.length}</span>
                        </button>

                        <button
                          type="button"
                          role="tab"
                          aria-selected={activePaymentChannelTab === 'bank'}
                          className={`epm2-seg-btn ${activePaymentChannelTab === 'bank' ? 'active' : ''}`}
                          onClick={() => { setActivePaymentChannelTab('bank'); setAddingQrChannel(null); }}
                        >
                          <span className={`epm2-dot ${bankReady ? '' : 'is-off'}`} />
                          <span>Bank Transfer</span>
                          <span className="epm2-seg-count">{bankQrs.length}</span>
                        </button>
                      </div>
                    </div>

                    {/* Section 1: Active Receiving Account Details for Selected Channel */}
                    <div className="epm2-section">
                      {activePaymentChannelTab === 'gcash' && (
                        <div className="epm2-grid-2">
                          <div className="epm2-field">
                            <label htmlFor="epm2-gcash-name" className="epm2-label-sm">Active GCash Account Name</label>
                            <input
                              id="epm2-gcash-name"
                              type="text"
                              className="epm2-input"
                              placeholder="e.g. Philippine Red Cross - Southern Leyte"
                              value={gcashName}
                              onChange={e => setGcashName(e.target.value)}
                            />
                          </div>

                          <div className="epm2-field">
                            <div className="epm2-field-head" style={{ alignItems: 'center' }}>
                              <label htmlFor="epm2-gcash-num" className="epm2-label-sm">GCash Receiving Number</label>
                              {gcashCheck.state === 'valid' && (
                                <span className="epm2-inline-carrier">
                                  <span className="epm2-dot" />
                                  <span>{gcashCheck.carrier}</span>
                                </span>
                              )}
                            </div>
                            <input
                              id="epm2-gcash-num"
                              type="tel"
                              inputMode="numeric"
                              maxLength={13}
                              className={`epm2-input epm2-mono ${gcashCheck.state === 'invalid' ? 'is-error' : ''}`}
                              placeholder="0992 982 4615"
                              value={formatPhMobileDisplay(gcashNumber)}
                              onChange={e => setGcashNumber(formatPhMobileDisplay(e.target.value))}
                            />
                          </div>
                        </div>
                      )}

                      {activePaymentChannelTab === 'maya' && (
                        <div className="epm2-grid-2">
                          <div className="epm2-field">
                            <label htmlFor="epm2-maya-name" className="epm2-label-sm">Active Maya Account / Merchant</label>
                            <input
                              id="epm2-maya-name"
                              type="text"
                              className="epm2-input"
                              placeholder="e.g. Philippine Red Cross Official"
                              value={mayaName}
                              onChange={e => setMayaName(e.target.value)}
                            />
                          </div>

                          <div className="epm2-field">
                            <div className="epm2-field-head" style={{ alignItems: 'center' }}>
                              <label htmlFor="epm2-maya-num" className="epm2-label-sm">Maya Receiving Number</label>
                              {mayaCheck.state === 'valid' && (
                                <span className="epm2-inline-carrier">
                                  <span className="epm2-dot" />
                                  <span>{mayaCheck.carrier}</span>
                                </span>
                              )}
                            </div>
                            <input
                              id="epm2-maya-num"
                              type="tel"
                              inputMode="numeric"
                              maxLength={13}
                              className={`epm2-input epm2-mono ${mayaCheck.state === 'invalid' ? 'is-error' : ''}`}
                              placeholder="0918 765 1430"
                              value={formatPhMobileDisplay(mayaNumber)}
                              onChange={e => setMayaNumber(formatPhMobileDisplay(e.target.value))}
                            />
                          </div>
                        </div>
                      )}

                      {activePaymentChannelTab === 'bank' && (
                        <div className="epm2-grid-2">
                          <div className="epm2-field">
                            <label htmlFor="epm2-bank-name" className="epm2-label-sm">Bank / Institution</label>
                            <input
                              id="epm2-bank-name"
                              type="text"
                              className="epm2-input"
                              value={bankName}
                              onChange={e => {
                                const bName = e.target.value;
                                setBankName(bName);
                                setBankDetails([bName, bankAccountName, bankAccountNumber ? `Acct: ${bankAccountNumber}` : ''].filter(Boolean).join(' • '));
                              }}
                              placeholder="e.g. Land Bank / BDO"
                            />
                          </div>

                          <div className="epm2-field">
                            <label htmlFor="epm2-bank-num" className="epm2-label-sm">Account Number</label>
                            <input
                              id="epm2-bank-num"
                              type="text"
                              className="epm2-input epm2-mono"
                              value={bankAccountNumber}
                              onChange={e => {
                                const bNum = e.target.value;
                                setBankAccountNumber(bNum);
                                setBankDetails([bankName, bankAccountName, bNum ? `Acct: ${bNum}` : ''].filter(Boolean).join(' • '));
                              }}
                              placeholder="e.g. 0142-8891-23"
                            />
                          </div>

                          <div className="epm2-field" style={{ gridColumn: '1 / -1' }}>
                            <label htmlFor="epm2-bank-holder" className="epm2-label-sm">Account Holder Name</label>
                            <input
                              id="epm2-bank-holder"
                              type="text"
                              className="epm2-input"
                              value={bankAccountName}
                              onChange={e => {
                                const bAcctName = e.target.value;
                                setBankAccountName(bAcctName);
                                setBankDetails([bankName, bAcctName, bankAccountNumber ? `Acct: ${bankAccountNumber}` : ''].filter(Boolean).join(' • '));
                              }}
                              placeholder="Registered institutional account name"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Section 2: Multi-QR Library for Selected Channel (+ Add QR Code right here!) */}
                    <div className="epm2-section">
                      <div className="epm2-field-head" style={{ alignItems: 'center' }}>
                        <div>
                          <span className="epm2-field-title">Saved {activeChannelName} QR Codes ({activeChannelQrs.length})</span>
                          <p className="epm2-field-sub">Add multiple QR codes and choose which one is active for donor checkouts.</p>
                        </div>

                        {addingQrChannel === activeChannelName ? (
                          <button
                            type="button"
                            className="epm2-btn epm2-btn--outline epm2-btn--sm"
                            onClick={() => setAddingQrChannel(null)}
                          >
                            Cancel
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="epm2-btn epm2-btn--solid epm2-btn--sm"
                            onClick={() => handleOpenAddQr(activeChannelName)}
                          >
                            <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>add</span>
                            <span>Add {activeChannelName} QR</span>
                          </button>
                        )}
                      </div>

                      {/* Inline Add New QR Composer (Auto-Crop + OCR) */}
                      {addingQrChannel === activeChannelName && (
                        <div className="epm2-add-qr-panel">
                          <input
                            type="file"
                            ref={inlineQrInputRef}
                            accept="image/*"
                            style={{ display: 'none' }}
                            onChange={(e) => {
                              const picked = e.target.files?.[0];
                              e.target.value = '';
                              handleDraftQrFile(picked, activeChannelName);
                            }}
                          />

                          <div className="epm2-add-qr-grid">
                            <div
                              className="epm2-add-qr-drop"
                              onClick={() => inlineQrInputRef.current?.click()}
                            >
                              {isProcessingQr ? (
                                <span className="epm2-note-text">Auto-cropping &amp; extracting OCR...</span>
                              ) : draftQrImage ? (
                                <img src={draftQrImage} alt="New QR preview" className="epm2-add-qr-thumb" />
                              ) : (
                                <>
                                  <span className="material-symbols-outlined epm2-qr-drop-icon">qr_code_scanner</span>
                                  <span className="epm2-qr-drop-title">Upload {activeChannelName} Screenshot</span>
                                  <span className="epm2-qr-drop-sub">Auto-crops borders &amp; reads details</span>
                                </>
                              )}
                            </div>

                            <div className="epm2-add-qr-fields">
                              <div className="epm2-field">
                                <label className="epm2-label-sm">QR Label</label>
                                <input
                                  type="text"
                                  className="epm2-input"
                                  value={draftQrLabel}
                                  onChange={(e) => setDraftQrLabel(e.target.value)}
                                  placeholder={`e.g. ${activeChannelName} Main Relief`}
                                />
                              </div>

                              <div className="epm2-field">
                                <div className="epm2-label-row">
                                  <label className="epm2-label-sm">Account Name (QR / OCR Auto-Fill)</label>
                                  {isProcessingQr ? (
                                    <span className="epm2-autofill-tag epm2-autofill-tag--pending">Scanning QR...</span>
                                  ) : draftQrMeta.nameSource && draftQrAcctName ? (
                                    <span className="epm2-autofill-tag epm2-autofill-tag--ok">
                                      {draftQrMeta.nameSource === 'emv' ? 'QR Decoded' : 'OCR Detected'}
                                    </span>
                                  ) : null}
                                </div>
                                <input
                                  type="text"
                                  className="epm2-input"
                                  value={draftQrAcctName}
                                  onChange={(e) => setDraftQrAcctName(e.target.value)}
                                  placeholder={isProcessingQr ? 'Decoding QR payload...' : 'Extracted or enter name'}
                                />
                                {draftQrAcctName.includes('*') && (
                                  <span className="epm2-qr-hint">
                                    Provider masks P2P names in QR Ph — you may enter the full account name.
                                  </span>
                                )}
                              </div>

                              <div className="epm2-field">
                                <label className="epm2-label-sm">Account Number</label>
                                <input
                                  type="text"
                                  className="epm2-input epm2-mono"
                                  value={draftQrAcctNum}
                                  onChange={(e) => {
                                    const val = activeChannelName === 'Bank' ? e.target.value : formatPhMobileDisplay(e.target.value);
                                    setDraftQrAcctNum(val);
                                    if (!val.includes('*')) {
                                      setDraftQrMeta((prev) => ({ ...prev, isMaskedNumber: false }));
                                    }
                                  }}
                                  placeholder={activeChannelName === 'Bank' ? '0142-8891-23' : '0917 123 4567'}
                                />
                                {draftQrMeta.isMaskedNumber && draftQrAcctNum.includes('*') && (
                                  <span className="epm2-qr-hint epm2-qr-hint--warn">
                                    Last 4 digits were masked on the screenshot — complete your 11-digit number.
                                  </span>
                                )}
                              </div>

                              <div className="epm2-add-qr-actions">
                                <button
                                  type="button"
                                  className="epm2-btn epm2-btn--solid epm2-btn--sm"
                                  onClick={handleSaveDraftQrToLibrary}
                                  disabled={savingNewQr || !draftQrImage}
                                >
                                  {savingNewQr ? 'Saving...' : 'Save & Set Active'}
                                </button>
                                {draftQrImage && (
                                  <button
                                    type="button"
                                    className="epm2-btn epm2-btn--outline epm2-btn--sm"
                                    onClick={() => inlineQrInputRef.current?.click()}
                                  >
                                    Change Image
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* List of ALL Saved QR Codes for Selected Channel */}
                      {activeChannelQrs.length === 0 ? (
                        !addingQrChannel && (
                          <button
                            type="button"
                            className="epm2-qr-dropzone"
                            style={{ width: '100%', minHeight: '116px' }}
                            onClick={() => handleOpenAddQr(activeChannelName)}
                          >
                            <span className="material-symbols-outlined epm2-qr-drop-icon">add_photo_alternate</span>
                            <span className="epm2-qr-drop-title">No {activeChannelName} QR codes saved yet</span>
                            <span className="epm2-qr-drop-sub">Click to upload &amp; auto-crop your first {activeChannelName} QR voucher</span>
                          </button>
                        )
                      ) : (
                        <div className="epm2-lib-grid">
                          {activeChannelQrs.map((qr) => {
                            const isActive = Boolean(qr.is_default) || (activeChannelQrUrl && activeChannelQrUrl === qr.qr_image_url);
                            return (
                              <div key={qr.id} className={`epm2-lib-card ${isActive ? 'is-active' : ''}`}>
                                <div className="epm2-lib-top">
                                  <div className="epm2-lib-thumb">
                                    <img src={qr.qr_image_url} alt={qr.custom_name} />
                                  </div>
                                  <div className="epm2-lib-info">
                                    <strong className="epm2-lib-name" title={qr.custom_name}>{qr.custom_name}</strong>
                                    <span className="epm2-lib-acct">{qr.account_name || 'No account name'}</span>
                                    <span className="epm2-lib-num epm2-mono">
                                      {qr.account_number
                                        ? (activeChannelName === 'Bank' ? qr.account_number : formatPhMobileDisplay(qr.account_number))
                                        : 'No number'}
                                    </span>
                                  </div>
                                </div>

                                <div className="epm2-lib-foot">
                                  {isActive ? (
                                    <span className="epm2-lib-active-lbl">
                                      <span className="epm2-dot" />
                                      <span>Active Default</span>
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      className="epm2-btn epm2-btn--outline epm2-btn--xs"
                                      onClick={() => handleSetActiveLibraryQr(qr)}
                                    >
                                      Set Active
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    className="epm2-btn epm2-btn--ghost-danger epm2-btn--xs"
                                    onClick={() => handleDeleteLibraryQr(qr)}
                                    title="Delete QR from library"
                                  >
                                    <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>delete</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                  </div>
                  );
                })()}

                {/* ══════════════════════════════════════════════════
                  NGO: ACCREDITATION TAB (CLEAN VERCEL REWORK)
                 ══════════════════════════════════════════════════ */}
                {isOrg && activeTab === 'org_kyc' && (
                  <div className="epm2-pane" key="epm2-org-kyc">

                    <div className="epm2-section">
                      <div className="epm2-field-head">
                        <div>
                          <span className="epm2-field-title">Government Compliance &amp; Accreditation</span>
                          <p className="epm2-field-sub">Official regulatory credentials verified on the BBDRTS protocol.</p>
                        </div>
                      </div>

                      <div className="epm2-kv-card">
                        <div className="epm2-kv-row">
                          <div className="epm2-kv-info">
                            <span className="epm2-kv-lbl">SEC Registration Number</span>
                            <span className="epm2-kv-val epm2-mono">
                              {currentUser?.sec_registration_no || currentUser?.Sec_Registration_No || 'SEC-CN2020-001234'}
                            </span>
                          </div>
                          <span className="epm2-status-pill">
                            <span className="epm2-dot" />
                            <span>SEC Registered</span>
                          </span>
                        </div>

                        <div className="epm2-kv-row">
                          <div className="epm2-kv-info">
                            <span className="epm2-kv-lbl">DSWD Accreditation Number</span>
                            <span className="epm2-kv-val epm2-mono">
                              {currentUser?.dswd_accreditation_no || currentUser?.Dswd_Accreditation_No || 'DSWD-SB-A-2024-0089'}
                            </span>
                          </div>
                          <span className="epm2-status-pill">
                            <span className="epm2-dot" />
                            <span>DSWD Accredited</span>
                          </span>
                        </div>

                        <div className="epm2-kv-row">
                          <div className="epm2-kv-info">
                            <span className="epm2-kv-lbl">Verification Standing</span>
                            <span className="epm2-kv-val">
                              {currentUser?.verification_status || currentUser?.Verification_Status || 'Approved'}
                            </span>
                          </div>
                          <span className="epm2-status-pill">
                            <span className="epm2-dot" />
                            <span>Verified NGO</span>
                          </span>
                        </div>

                        <div className="epm2-kv-row">
                          <div className="epm2-kv-info">
                            <span className="epm2-kv-lbl">Blockchain Audit Ledger</span>
                            <span className="epm2-kv-val">Gasless Ethereum Sepolia · Chain ID 11155111</span>
                          </div>
                          <span className="epm2-status-pill">
                            <span className="epm2-dot" />
                            <span>Active</span>
                          </span>
                        </div>
                      </div>

                      <p className="epm2-note-text" style={{ marginTop: '4px' }}>
                        Regulatory registration numbers are verified by BBDRTS administrators and cannot be altered directly.
                      </p>
                    </div>

                  </div>
                )}

                {/* ══════════════════════════════════════════════════
                  ADMIN: PROFILE & IDENTITY TAB
                 ══════════════════════════════════════════════════ */}
                {isAdmin && activeTab === 'admin_profile' && (
                  <div className="epm2-pane" key="epm2-admin-profile">

                    {/* Borderless Avatar Identity Section */}
                    <div className="epm2-section">
                      <div className="epm2-avatar-row">
                        <button
                          type="button"
                          className="epm2-avatar-btn"
                          onClick={() => fileInputRef.current?.click()}
                          title="Upload profile photo"
                        >
                          <div className="epm2-avatar-circle">
                            {avatarUrl && (avatarUrl.startsWith('data:') || avatarUrl.startsWith('http')) ? (
                              <img src={avatarUrl} alt="Admin Avatar" />
                            ) : avatarUrl && avatarUrl.length < 30 ? (
                              <span className="material-symbols-outlined" style={{ fontSize: '28px' }}>{avatarUrl}</span>
                            ) : (
                              <span>{userInitials}</span>
                            )}
                          </div>
                          <span className="epm2-avatar-overlay">
                            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>photo_camera</span>
                          </span>
                        </button>

                        <div className="epm2-avatar-meta">
                          <div className="epm2-name-line">
                            <h4>{displayName || 'System Administrator'}</h4>
                            <span className="material-symbols-outlined epm2-verified-icon" title="Verified System Administrator">verified</span>
                          </div>
                          <p className="epm2-sub-line">PNG, JPG, or WEBP up to 15MB · 1:1 square recommended</p>

                          <div className="epm2-btn-row">
                            <button
                              type="button"
                              className="epm2-btn epm2-btn--solid"
                              onClick={() => fileInputRef.current?.click()}
                            >
                              Upload Photo
                            </button>

                            {(avatarUrl || originalImageSrc) && (avatarUrl?.startsWith('data:') || avatarUrl?.startsWith('http') || originalImageSrc?.startsWith('data:') || originalImageSrc?.startsWith('http')) && (
                              <button
                                type="button"
                                className="epm2-btn epm2-btn--outline"
                                onClick={handleOpenAdjuster}
                                title="Adjust zoom, pan, and rotation"
                              >
                                Adjust Framing
                              </button>
                            )}

                            {avatarUrl && (
                              <button
                                type="button"
                                className="epm2-btn epm2-btn--ghost-danger"
                                onClick={handleRemovePhoto}
                              >
                                Remove
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="epm2-preset-bar">
                        <span className="epm2-preset-lbl">Or choose a governance icon</span>
                        <div className="epm2-preset-list">
                          {ADMIN_AVATAR_PRESETS.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              className={`epm2-preset-btn ${avatarUrl === p.icon ? 'active' : ''}`}
                              onClick={() => setAvatarUrl(p.icon)}
                              title={p.label}
                            >
                              <span className="material-symbols-outlined">{p.icon}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Administrator Name */}
                    <div className="epm2-section">
                      <div className="epm2-field-head">
                        <div>
                          <label htmlFor="epm2-admin-name" className="epm2-field-title">Administrator Name</label>
                          <p className="epm2-field-sub">Displayed across admin governance logs, approvals, and session lists.</p>
                        </div>
                        <span className="epm2-status-pill">
                          <span className="epm2-dot" />
                          <span>Editable</span>
                        </span>
                      </div>

                      <input
                        id="epm2-admin-name"
                        type="text"
                        className={`epm2-input ${displayNameError ? 'is-error' : ''}`}
                        value={displayName}
                        onChange={(e) => {
                          setDisplayName(e.target.value);
                          if (displayNameError) setDisplayNameError('');
                        }}
                        placeholder="e.g. System Administrator"
                        required
                      />
                      {displayNameError && <p className="epm2-error-text">{displayNameError}</p>}
                    </div>

                    {/* Official Title & Agency */}
                    <div className="epm2-section">
                      <div className="epm2-grid-2">
                        <div>
                          <label htmlFor="epm2-admin-title" className="epm2-field-title">Official Title</label>
                          <p className="epm2-field-sub">Role title shown on governance records.</p>
                          <input
                            id="epm2-admin-title"
                            type="text"
                            className="epm2-input"
                            value={adminTitle}
                            onChange={(e) => setAdminTitle(e.target.value)}
                            placeholder="e.g. Lead Platform Administrator"
                            style={{ marginTop: '6px' }}
                          />
                        </div>

                        <div>
                          <label htmlFor="epm2-admin-agency" className="epm2-field-title">Agency / Office</label>
                          <p className="epm2-field-sub">Oversight office or coordinating unit.</p>
                          <input
                            id="epm2-admin-agency"
                            type="text"
                            className="epm2-input"
                            value={adminAgency}
                            onChange={(e) => setAdminAgency(e.target.value)}
                            placeholder="e.g. BBDRTS Oversight Office"
                            style={{ marginTop: '6px' }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* ══════════════════════════════════════════════════
                  ADMIN: CONTACT & DESK TAB
                 ══════════════════════════════════════════════════ */}
                {isAdmin && activeTab === 'admin_contact' && (() => {
                  const phoneCheck = validatePhMobile(phone, { required: false });
                  return (
                    <div className="epm2-pane" key="epm2-admin-contact">
                      <div className="epm2-section">
                        <div className="epm2-field-head">
                          <div>
                            <span className="epm2-field-title">Governance Email</span>
                            <p className="epm2-field-sub">Primary verified login email for administrator governance actions.</p>
                          </div>
                        </div>

                        <div className="epm2-kv-card">
                          <div className="epm2-kv-row">
                            <div className="epm2-kv-info">
                              <span className="epm2-kv-lbl">Account Email</span>
                              <span className="epm2-kv-val">{currentUser?.email || 'bbdrts@gmail.com'}</span>
                            </div>
                            <span className="epm2-status-pill">
                              <span className="epm2-dot" />
                              <span>Verified</span>
                            </span>
                          </div>
                        </div>
                        <p className="epm2-note-text" style={{ marginTop: '6px' }}>
                          To change your administrator login email or password, use Account Settings in the Admin Governance Console.
                        </p>
                      </div>

                      <div className="epm2-section">
                        <div className="epm2-field-head">
                          <div>
                            <label htmlFor="epm2-admin-phone" className="epm2-field-title">Direct Mobile Number</label>
                            <p className="epm2-field-sub">Optional Philippine mobile number (09XX XXX XXXX) for escalation coordination.</p>
                          </div>
                          {phoneCheck.carrier && (
                            <span className="epm2-status-pill">
                              <span className="epm2-dot" />
                              <span>{phoneCheck.carrier}</span>
                            </span>
                          )}
                        </div>

                        <input
                          id="epm2-admin-phone"
                          type="tel"
                          className={`epm2-input ${phone && !phoneCheck.valid ? 'is-error' : ''}`}
                          value={phone}
                          onChange={(e) => handlePhoneInputChange(e.target.value)}
                          placeholder="0992 982 4615"
                        />

                        {phone && !phoneCheck.valid ? (
                          <p className="epm2-error-text">{phoneCheck.message}</p>
                        ) : phoneCheck.state === 'valid' ? (
                          renderMobileOtpBlock(phoneCheck)
                        ) : (
                          <p className="epm2-note-text">
                            Stored securely in the administrator directory. Leave blank if not applicable.
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* ══════════════════════════════════════════════════
                  ADMIN: ACCESS & AUDIT CREDENTIALS TAB
                 ══════════════════════════════════════════════════ */}
                {isAdmin && activeTab === 'admin_credentials' && (
                  <div className="epm2-pane" key="epm2-admin-credentials">
                    <div className="epm2-section">
                      <div className="epm2-field-head">
                        <div>
                          <span className="epm2-field-title">Governance Credentials &amp; Protocol Access</span>
                          <p className="epm2-field-sub">Read-only system identity, privilege scope, and audit ledger binding.</p>
                        </div>
                      </div>

                      <div className="epm2-kv-card">
                        <div className="epm2-kv-row">
                          <div className="epm2-kv-info">
                            <span className="epm2-kv-lbl">Administrator System ID</span>
                            <span className="epm2-kv-val epm2-mono">
                              {currentUser?.system_id || `BBDRTS-ADMIN-2026-${String(currentUser?.id || 1).padStart(5, '0')}`}
                            </span>
                          </div>
                          <span className="epm2-status-pill">
                            <span className="epm2-dot" />
                            <span>Active</span>
                          </span>
                        </div>

                        <div className="epm2-kv-row">
                          <div className="epm2-kv-info">
                            <span className="epm2-kv-lbl">Privilege Scope</span>
                            <span className="epm2-kv-val">Full Governance Console · NGO Accreditation · System Operations</span>
                          </div>
                          <span className="epm2-status-pill">
                            <span className="epm2-dot" />
                            <span>Admin</span>
                          </span>
                        </div>

                        <div className="epm2-kv-row">
                          <div className="epm2-kv-info">
                            <span className="epm2-kv-lbl">Two-Factor Security</span>
                            <span className="epm2-kv-val">
                              {currentUser?.two_factor_enabled ? 'Email OTP Two-Factor Enabled' : 'Standard Password Authentication'}
                            </span>
                          </div>
                          <span className={`epm2-status-pill ${currentUser?.two_factor_enabled ? '' : 'is-warn'}`}>
                            <span className={`epm2-dot ${currentUser?.two_factor_enabled ? '' : 'is-warn'}`} />
                            <span>{currentUser?.two_factor_enabled ? 'Protected' : 'Optional'}</span>
                          </span>
                        </div>

                        <div className="epm2-kv-row">
                          <div className="epm2-kv-info">
                            <span className="epm2-kv-lbl">Blockchain Audit Ledger</span>
                            <span className="epm2-kv-val">Gasless Ethereum Sepolia · Chain ID 11155111</span>
                          </div>
                          <span className="epm2-status-pill">
                            <span className="epm2-dot" />
                            <span>Synced</span>
                          </span>
                        </div>
                      </div>

                      <p className="epm2-note-text" style={{ marginTop: '6px' }}>
                        Every administrator profile modification is recorded in the platform activity audit log with field-level diffs.
                      </p>
                    </div>
                  </div>
                )}

              </div>

              {/* ── Minimal Vercel Footer ── */}
              <div className="bbdrts-studio-footer epm2-footer">
                <div className="epm2-footer-meta">
                  <span className="epm2-dot" />
                  <span>
                    {isAdmin
                      ? 'Logged to administrator audit trail'
                      : 'Syncs with official registry & Sepolia receipts'}
                  </span>
                </div>
                <div className="epm2-footer-actions">
                  <button
                    type="button"
                    className="epm2-btn epm2-btn--outline"
                    onClick={handleSmoothClose}
                    disabled={saveState === 'saving' || saveState === 'success'}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className={`epm2-btn epm2-btn--solid ${saveState === 'success' ? 'is-saved' : ''}`}
                    disabled={saveState === 'saving' || saveState === 'success'}
                  >
                    {saveState === 'saving' && (
                      <>
                        <div className="spinner" style={{ width: '13px', height: '13px' }} />
                        <span>Saving...</span>
                      </>
                    )}
                    {saveState === 'success' && (
                      <>
                        <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>check</span>
                        <span>Saved</span>
                      </>
                    )}
                    {saveState === 'idle' && <span>Save Changes</span>}
                  </button>
                </div>
              </div>

            </form>
          </main>

        </div>

      </div>


      {/* ── Discard Unsaved Changes Confirmation Dialog ── */}
      {showDiscardConfirm && (
        <div className="bbdrts-discard-backdrop" onClick={() => setShowDiscardConfirm(false)}>
          <div className="bbdrts-discard-card" onClick={e => e.stopPropagation()} role="alertdialog" aria-modal="true">
            <div className="bbdrts-discard-header">
              <div className="bbdrts-discard-icon-wrap">
                <VercelIcon name="error" size={20} color="#ef4444" />
              </div>
              <div className="bbdrts-discard-titles">
                <h4>Discard Unsaved Changes?</h4>
                <p>You have unsaved modifications in your profile. Discarding will revert all changes and close the editor.</p>
              </div>
            </div>
            <div className="bbdrts-discard-actions">
              <button
                type="button"
                className="bbdrts-discard-btn-cancel"
                onClick={() => setShowDiscardConfirm(false)}
                autoFocus
              >
                Keep Editing
              </button>
              <button
                type="button"
                className="bbdrts-discard-btn-confirm"
                onClick={() => {
                  setShowDiscardConfirm(false);
                  handleSmoothClose();
                }}
              >
                Discard Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          INTERACTIVE IMAGE & BANNER ADJUSTER MODAL LIGHTBOX
          (Supports both 1:1 Profile Photo & 3:1 Cover Banner Framing)
         ══════════════════════════════════════════════════ */}
      {cropper.active && cropper.imageSrc && (
        <div className="bbdrts-cropper-overlay" data-theme={theme || document.documentElement.getAttribute('data-theme') || 'dark'} onClick={() => setCropper(prev => ({ ...prev, active: false }))}>
          <div className={`bbdrts-cropper-modal ${isBannerMode ? 'banner-mode' : ''}`} onClick={e => e.stopPropagation()}>

            <div className="epm2-crop-header">
              <div className="epm2-crop-title-row">
                <h4>{isBannerMode ? 'Adjust Cover Banner' : 'Adjust Photo'}</h4>
                <span className="epm2-kbd">{isBannerMode ? '3:1' : '1:1'}</span>
              </div>
              <button
                type="button"
                className="epm2-close-btn"
                onClick={() => setCropper(prev => ({ ...prev, active: false }))}
                aria-label="Close adjuster"
              >
                <span className="material-symbols-outlined" style={{ fontSize: '17px' }}>close</span>
              </button>
            </div>

            <div className="epm2-crop-body">
              <p className="epm2-crop-hint">
                {isBannerMode
                  ? 'Drag to reposition banner · Scroll or use slider to zoom'
                  : 'Drag to reposition photo · Scroll or use slider to zoom'}
              </p>

              {/* Recessed Obsidian Framing Stage */}
              <div className="epm2-crop-stage">
                <div
                  className={`bbdrts-cropper-viewport epm2-crop-viewport ${isBannerMode ? 'banner-viewport' : ''}`}
                  style={{
                    width: `${viewportW}px`,
                    height: `${viewportH}px`,
                    borderRadius: isBannerMode ? '10px' : '12px'
                  }}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  onWheel={handleWheelZoom}
                >
                  <img
                    ref={cropperImgRef}
                    src={cropper.imageSrc}
                    alt="Adjust Source"
                    className="bbdrts-cropper-img"
                    style={{
                      width: `${baseW}px`,
                      height: `${baseH}px`,
                      maxWidth: 'none',
                      maxHeight: 'none',
                      transform: `translate(${cropper.panX}px, ${cropper.panY}px) rotate(${cropper.rotation}deg) scale(${cropper.zoom})`,
                      transformOrigin: 'center center',
                      pointerEvents: 'none',
                      userSelect: 'none'
                    }}
                    draggable={false}
                  />

                  <div className="bbdrts-cropper-grid-overlay epm2-crop-grid">
                    <div className="bbdrts-grid-line-v v1" />
                    <div className="bbdrts-grid-line-v v2" />
                    <div className="bbdrts-grid-line-h h1" />
                    <div className="bbdrts-grid-line-h h2" />
                  </div>

                  {!isBannerMode && <div className="bbdrts-cropper-circular-mask epm2-crop-mask" />}
                </div>
              </div>

              {/* Unified Zoom Slider + Rotate / Reset Controls */}
              <div className="epm2-crop-controls">
                <div className="epm2-crop-zoom-row">
                  <button
                    type="button"
                    className="epm2-crop-icon-btn"
                    onClick={() => handleZoomChange(cropper.zoom - 0.1)}
                    title="Zoom out"
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>remove</span>
                  </button>

                  <input
                    type="range"
                    className="epm2-crop-slider"
                    min="1"
                    max="3.5"
                    step="0.02"
                    value={cropper.zoom}
                    onChange={e => handleZoomChange(parseFloat(e.target.value))}
                    aria-label="Zoom level"
                  />

                  <button
                    type="button"
                    className="epm2-crop-icon-btn"
                    onClick={() => handleZoomChange(cropper.zoom + 0.1)}
                    title="Zoom in"
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>add</span>
                  </button>

                  <span className="epm2-crop-pct">{(cropper.zoom * 100).toFixed(0)}%</span>
                </div>

                <div className="epm2-crop-tools">
                  <button
                    type="button"
                    className="epm2-btn epm2-btn--outline"
                    onClick={handleRotate}
                    title="Rotate 90° clockwise"
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>rotate_right</span>
                    <span>Rotate 90°</span>
                  </button>

                  <button
                    type="button"
                    className="epm2-btn epm2-btn--outline"
                    onClick={handleResetAdjuster}
                    title="Reset framing"
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>restart_alt</span>
                    <span>Reset</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="epm2-crop-footer">
              <button
                type="button"
                className="epm2-btn epm2-btn--outline"
                onClick={() => setCropper(prev => ({ ...prev, active: false }))}
              >
                Cancel
              </button>
              <button
                type="button"
                className="epm2-btn epm2-btn--solid"
                onClick={handleApplyCrop}
              >
                <span>{isBannerMode ? 'Apply Cover Banner' : 'Apply Photo'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>,
    document.body
  );
}
