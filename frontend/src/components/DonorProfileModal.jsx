import  { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { API_URL } from '../config';
import { useRealtimeSync } from '../hooks/useRealtimeSync';
import { getDonorTier, DonorTierModal } from './DonorBadge';
import './DonorProfileModal.css';

const SEPOLIA_TX_EXPLORER = 'https://sepolia.etherscan.io/tx/';

const CATEGORY_LABELS = {
  DR: 'Disaster Relief',
  CD: 'Charity Drive',
  ER: 'Emergency Response',
  CR: 'Community Recovery',
  MED: 'Medical Aid',
  FOOD: 'Food & Water Aid',
  SHELTER: 'Shelter & Evacuation',
  WATER: 'Clean Water & Sanitation',
  'FIRE AID': 'Fire Recovery',
  TYPHOON: 'Typhoon Relief'
};

const SOCIAL_PLATFORM_META = {
  website: { label: 'Website', icon: 'language' },
  facebook: { label: 'Facebook', icon: 'public' },
  linkedin: { label: 'LinkedIn', icon: 'work' },
  x: { label: 'X / Twitter', icon: 'alternate_email' },
  instagram: { label: 'Instagram', icon: 'photo_camera' },
  github: { label: 'GitHub', icon: 'code' },
  youtube: { label: 'YouTube', icon: 'play_circle' },
  tiktok: { label: 'TikTok', icon: 'videocam' },
  other: { label: 'Link', icon: 'link' }
};

const RAIL_META = {
  GCASH: { label: 'GCash', color: '#0ea5e9' },
  MAYA: { label: 'Maya', color: '#10b981' },
  CARD: { label: 'Bank / Card', color: '#f59e0b' }
};

function formatCategory(cat) {
  if (!cat) return 'Disaster Relief';
  const clean = String(cat).trim();
  return CATEGORY_LABELS[clean.toUpperCase()] || clean;
}

function formatPhp(val) {
  const n = Math.round(Number(val) || 0);
  return `₱${n.toLocaleString('en-US')}`;
}

function formatCompactPhp(val) {
  const n = Number(val) || 0;
  if (n >= 1_000_000) return `₱${(n / 1_000_000).toFixed(2).replace(/\.?0+$/, '')}M`;
  return `₱${Math.round(n).toLocaleString('en-US')}`;
}

function getInitials(name) {
  const parts = String(name || 'VD').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'VD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatMonthYear(dateVal) {
  if (!dateVal) return null;
  const normalized = typeof dateVal === 'string' && !dateVal.includes('T') && !dateVal.endsWith('Z')
    ? `${dateVal.replace(' ', 'T')}Z`
    : dateVal;
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

function formatTxDate(dateVal) {
  if (!dateVal) return 'Recently';
  const normalized = typeof dateVal === 'string' && !dateVal.includes('T') && !dateVal.endsWith('Z')
    ? `${dateVal.replace(' ', 'T')}Z`
    : dateVal;
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return 'Recently';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function ExpandableBio({ text, maxLen = 200 }) {
  const [expanded, setExpanded] = useState(false);
  if (!text) return null;
  const clean = String(text).trim();
  if (clean.length <= maxLen) {
    return <p className="dpm-bio">{clean}</p>;
  }
  return (
    <p className="dpm-bio">
      {expanded ? clean : `${clean.slice(0, maxLen).trim()}…`}{' '}
      <button
        type="button"
        className="dpm-inline-toggle"
        onClick={(e) => {
          e.stopPropagation();
          setExpanded((prev) => !prev);
        }}
      >
        {expanded ? 'Show less' : 'Read more'}
      </button>
    </p>
  );
}

// Module-level RAM cache for instant reopening with stale-while-revalidate
const donorProfileCache = new Map();

export default function DonorProfileModal({
  donorId,
  initialHint = null,
  onClose,
  onSelectCampaign,
  onOpenNgoProfile,
  theme
}) {
  const cacheKey = donorId ? String(donorId) : '';

  const [profile, setProfile] = useState(() => {
    if (cacheKey && donorProfileCache.has(cacheKey)) {
      return donorProfileCache.get(cacheKey);
    }
    return null;
  });
  const [loading, setLoading] = useState(() => {
    if (cacheKey && donorProfileCache.has(cacheKey)) return false;
    return Boolean(cacheKey);
  });
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('campaigns'); // 'campaigns' | 'donations'
  const [railFilter, setRailFilter] = useState('ALL'); // 'ALL' | 'GCASH' | 'MAYA' | 'CARD'
  const [copiedTx, setCopiedTx] = useState(null);
  const [showCertModal, setShowCertModal] = useState(false);

  const fetchProfile = useCallback((idToFetch) => {
    if (!idToFetch) return;
    const key = String(idToFetch);

    if (donorProfileCache.has(key)) {
      setProfile(donorProfileCache.get(key));
      setLoading(false);
      setError('');
    } else {
      setLoading(true);
      setError('');
    }

    const headers = {};
    try {
      const token = localStorage.getItem('bbdrts_token') || localStorage.getItem('token');
      if (token && token !== 'null') {
        headers.Authorization = `Bearer ${token}`;
      }
    } catch { /* Storage can be unavailable in private browsing. */ }

    fetch(`${API_URL}/api/donors/${encodeURIComponent(idToFetch)}/public-profile?_t=${Date.now()}`, {
      cache: 'no-store',
      headers
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || 'Donor profile record not found.');
        }
        return data;
      })
      .then((data) => {
        if (data && !data.error) {
          donorProfileCache.set(key, data);
          if (data.donorId) donorProfileCache.set(String(data.donorId), data);
          setProfile(data);
        }
        setLoading(false);
      })
      .catch((err) => {
        if (!donorProfileCache.has(key)) {
          setError(err.message || 'Unable to load donor profile.');
        }
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    setActiveTab('campaigns');
    setRailFilter('ALL');
    setShowCertModal(false);
    if (donorId) {
      fetchProfile(donorId);
    }
  }, [donorId, fetchProfile]);

  useRealtimeSync(
    ['donations', 'manual_donations', 'campaigns', 'profile', 'donors'],
    () => {
      if (donorId) fetchProfile(donorId);
    },
    { enabled: Boolean(donorId), debounceMs: 300 }
  );

  // Lock body scroll & handle ESC cleanly (nested certificate modal closes first)
  useEffect(() => {
    if (!donorId || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      if (showCertModal) {
        setShowCertModal(false);
      } else {
        onClose?.();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [donorId, onClose, showCertModal]);

  const handleCopyHash = (txHash) => {
    if (!txHash) return;
    navigator.clipboard?.writeText(String(txHash)).catch(() => {});
    setCopiedTx(txHash);
    setTimeout(() => setCopiedTx((prev) => (prev === txHash ? null : prev)), 1800);
  };

  const handleOpenCampaign = (camp) => {
    if (!camp) return;
    onClose?.();
    if (typeof onSelectCampaign === 'function') {
      onSelectCampaign(camp);
    }
    window.dispatchEvent(new CustomEvent('bbdrts_navigate_campaigns'));
    setTimeout(() => {
      const cardEl = document.getElementById(`campaign-${camp.id}`);
      if (cardEl) {
        const y = window.pageYOffset + cardEl.getBoundingClientRect().top - 90;
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      } else {
        document.getElementById('campaigns')?.scrollIntoView({ behavior: 'smooth' });
      }
    }, 120);
  };

  const handleOpenNgo = (orgId) => {
    if (!orgId) return;
    onClose?.();
    if (typeof onOpenNgoProfile === 'function') {
      onOpenNgoProfile(orgId);
    }
  };

  const displayName = useMemo(() => {
    if (profile?.displayName) return profile.displayName;
    if (initialHint?.donorName) return initialHint.donorName;
    if (loading) return 'Loading Donor…';
    return 'Donor Profile';
  }, [profile, initialHint, loading]);

  const isPrivate = Boolean(profile?.privateProfile || profile?.isAnonymous);
  const avatarUrl = profile?.avatarUrl || initialHint?.avatarUrl || '';
  const hasImageAvatar = Boolean(
    avatarUrl && (avatarUrl.startsWith('data:') || avatarUrl.startsWith('http') || avatarUrl.startsWith('/'))
  );
  const hasIconAvatar = Boolean(!hasImageAvatar && avatarUrl && avatarUrl.length < 30);

  const memberSinceStr = useMemo(() => formatMonthYear(profile?.memberSince), [profile?.memberSince]);
  const stats = profile?.stats || { totalEth: 0, totalPhp: 0, donationCount: 0, campaignsSupported: 0, byRail: {} };
  const supportedCampaigns = useMemo(
    () => (Array.isArray(profile?.supportedCampaigns) ? profile?.supportedCampaigns : []),
    [profile?.supportedCampaigns]
  );
  const donations = useMemo(
    () => (Array.isArray(profile?.donations) ? profile?.donations : []),
    [profile?.donations]
  );
  const socialLinks = useMemo(
    () => (Array.isArray(profile?.socialLinks) ? profile?.socialLinks : []),
    [profile?.socialLinks]
  );

  const donorTier = useMemo(() => {
    if (isPrivate || profile?.hideBadge) return null;
    if ((stats.totalPhp || 0) <= 0 && (stats.totalEth || 0) <= 0) return null;
    return getDonorTier(stats.totalEth || 0, stats.totalPhp || 0);
  }, [isPrivate, profile?.hideBadge, stats.totalEth, stats.totalPhp]);

  const filteredDonations = useMemo(() => {
    if (railFilter === 'ALL') return donations;
    return donations.filter((d) => d.rail === railFilter);
  }, [donations, railFilter]);

  const railTotalCount = (stats.byRail?.GCASH || 0) + (stats.byRail?.MAYA || 0) + (stats.byRail?.CARD || 0);

  const effectiveTheme =
    theme ||
    (typeof document !== 'undefined' ? document.documentElement.getAttribute('data-theme') || 'dark' : 'dark');

  if (!donorId) return null;

  const TierIcon = donorTier?.IconComponent || null;

  return createPortal(
    <div className="dpm-backdrop" onClick={onClose} data-theme={effectiveTheme}>
      <div
        className="dpm-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={displayName}
      >
        {/* ── 1. Slim Top Utility Bar (Exact Geist V4 Parity with NgoProfileModal) ── */}
        <header className="dpm-topbar">
          <div className="dpm-topbar-left">
            <span className="dpm-crumb-static">Community</span>
            <span className="dpm-sep">/</span>
            <span className="dpm-crumb-current">{displayName}</span>

            {loading && !profile && (
              <span className="dpm-skel dpm-skel-chip" aria-hidden="true" />
            )}
            {!loading && profile && !error && (
              isPrivate ? (
                <span className="dpm-status-chip is-private">
                  <span className="dpm-dot" />
                  <span>Anonymous Mode</span>
                </span>
              ) : (
                <span className="dpm-status-chip is-verified">
                  <span className="dpm-dot" />
                  <span>Verified Donor</span>
                </span>
              )
            )}
          </div>

          <div className="dpm-topbar-right">
            {loading && !profile && (
              <span className="dpm-skel dpm-skel-report-btn" aria-hidden="true" />
            )}
            {!loading && profile && !error && !isPrivate && !profile.isSelf && profile.donorId && (() => {
              let isAdminViewer = false;
              try {
                const cu = JSON.parse(localStorage.getItem('bbdrts_user') || 'null');
                if (String(cu?.role || '').toLowerCase() === 'admin') isAdminViewer = true;
              } catch { /* Storage can be unavailable in private browsing. */ }
              if (isAdminViewer) return null;
              return (
                <button
                  type="button"
                  className="dpm-report-btn"
                  onClick={() => {
                    window.dispatchEvent(new CustomEvent('bbdrts_open_report_modal', {
                      detail: {
                        targetType: 'donor',
                        targetId: profile.donorId,
                        targetLabel: displayName
                      }
                    }));
                  }}
                  title="Report a concern about this donor profile"
                  aria-label="Report donor profile"
                >
                  <span className="material-symbols-outlined">flag</span>
                  <span>Report</span>
                </button>
              );
            })()}
            <button type="button" className="bbdrts-kbd-btn" onClick={onClose} title="Press Esc to close">
              ESC
            </button>
            <button
              type="button"
              className="dpm-close-btn"
              onClick={onClose}
              aria-label="Close donor profile"
              title="Close (Esc)"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
        </header>

        {/* ── 2. Body: Loading / Error / Privacy / Editorial 2-Pane Split ── */}
        {loading && !profile ? (
          <div className="dpm-scroll" role="status" aria-live="polite" aria-label="Loading donor profile">
            <div className="dpm-split">
              {/* Left Editorial Pane Skeleton (Exact 1:1 with Loaded Open Canvas) */}
              <div className="dpm-main">
                <section className="dpm-identity" style={{ '--skel-delay': '0ms' }}>
                  <div className="dpm-id-row">
                    <div className="dpm-skel dpm-skel-avatar" />
                    <div className="dpm-id-meta dpm-skel-meta-col">
                      <div className="dpm-skel dpm-skel-title" />
                      <div className="dpm-skel dpm-skel-subline-1" />
                    </div>
                  </div>

                  <div className="dpm-skel-bio">
                    <div className="dpm-skel dpm-skel-line" style={{ width: '92%' }} />
                    <div className="dpm-skel dpm-skel-line" style={{ width: '66%' }} />
                  </div>
                </section>

                {/* 3-Column KPI Ledger Strip (real static labels, shimmering values) */}
                <section className="dpm-kpi-ledger" style={{ '--skel-delay': '90ms' }}>
                  <div className="dpm-kpi-item">
                    <span className="dpm-kpi-lbl">Total contributed</span>
                    <span className="dpm-skel dpm-skel-kpi-val" style={{ width: '74px' }} />
                    <span className="dpm-kpi-sub">100% escrow audited</span>
                  </div>
                  <div className="dpm-kpi-item">
                    <span className="dpm-kpi-lbl">Verified donations</span>
                    <span className="dpm-skel dpm-skel-kpi-val" style={{ width: '36px' }} />
                    <span className="dpm-kpi-sub">Sepolia notarized</span>
                  </div>
                  <div className="dpm-kpi-item">
                    <span className="dpm-kpi-lbl">Campaigns supported</span>
                    <span className="dpm-skel dpm-skel-kpi-val" style={{ width: '32px' }} />
                    <span className="dpm-kpi-sub">public relief drives</span>
                  </div>
                </section>

                {/* Clean Underline Tabs (real static tabs, shimmering count badges) */}
                <nav className="dpm-tabs" aria-hidden="true" style={{ '--skel-delay': '150ms' }}>
                  <div className="dpm-tab is-active">
                    <span>Campaigns Supported</span>
                    <span className="dpm-skel dpm-skel-tab-cnt" />
                  </div>
                  <div className="dpm-tab">
                    <span>Verified Donations</span>
                    <span className="dpm-skel dpm-skel-tab-cnt" />
                  </div>
                </nav>

                {/* Open Hairline-Separated Campaign Rows (exact .dpm-ops-list & .dpm-op-row) */}
                <div className="dpm-ops-list" style={{ '--skel-delay': '200ms' }}>
                  {[0, 1].map((idx) => (
                    <div key={idx} className="dpm-op-row">
                      <div className="dpm-op-top">
                        <div className="dpm-op-head-left dpm-skel-op-head">
                          <span className="dpm-skel dpm-skel-op-cat" style={{ width: idx === 0 ? '96px' : '110px' }} />
                          <span className="dpm-skel dpm-skel-op-title" style={{ width: idx === 0 ? '240px' : '205px' }} />
                        </div>
                        <span className="dpm-skel dpm-skel-op-pill" />
                      </div>
                      <div className="dpm-skel dpm-skel-line" style={{ width: idx === 0 ? '68%' : '56%' }} />
                      <div className="dpm-op-footer">
                        <span className="dpm-skel dpm-skel-meta" style={{ width: '164px' }} />
                        <span className="dpm-skel dpm-skel-meta" style={{ width: '74px' }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Sticky Rail Skeleton (real static headings, shimmering values) */}
              <aside className="dpm-rail">
                <div className="dpm-rail-hero" style={{ '--skel-delay': '60ms' }}>
                  <h3 className="dpm-section-label">Giving Circle</h3>
                  <div className="dpm-tier-head">
                    <div className="dpm-skel dpm-skel-tier-ico" />
                    <div className="dpm-skel-lines">
                      <div className="dpm-skel dpm-skel-line" style={{ width: '72%', height: '15px' }} />
                      <div className="dpm-skel dpm-skel-meta" style={{ width: '54%' }} />
                    </div>
                  </div>
                  <div className="dpm-skel-bio">
                    <div className="dpm-skel dpm-skel-line" style={{ width: '94%' }} />
                    <div className="dpm-skel dpm-skel-line" style={{ width: '70%' }} />
                  </div>
                  <div className="dpm-skel dpm-skel-btn" />
                </div>

                <div className="dpm-rail-section" style={{ '--skel-delay': '140ms' }}>
                  <h3 className="dpm-section-label">Payment Channels</h3>
                  <div className="dpm-skel dpm-skel-channel-bar" />
                  <div className="dpm-rail-kv">
                    {[
                      { k: '72px', v: '66px' },
                      { k: '64px', v: '58px' },
                      { k: '84px', v: '62px' }
                    ].map((row, idx) => (
                      <div key={idx} className="dpm-rail-kv-row">
                        <span className="dpm-skel dpm-skel-meta" style={{ width: row.k }} />
                        <span className="dpm-skel dpm-skel-meta" style={{ width: row.v }} />
                      </div>
                    ))}
                  </div>
                </div>
              </aside>
            </div>
          </div>
        ) : error && !profile ? (
          <div className="dpm-center-state">
            <span className="material-symbols-outlined dpm-state-ico">error_outline</span>
            <h3>Donor Profile Unavailable</h3>
            <p>{error}</p>
            <div className="dpm-state-actions">
              <button type="button" className="dpm-btn-primary" onClick={() => fetchProfile(donorId)}>
                Retry
              </button>
              <button type="button" className="dpm-btn-secondary" onClick={onClose}>
                Close
              </button>
            </div>
          </div>
        ) : isPrivate ? (
          <div className="dpm-center-state">
            <span className="material-symbols-outlined dpm-state-ico">visibility_off</span>
            <h3>Anonymous Donor Mode Enabled</h3>
            <p>
              This contributor has enabled Anonymous Donor Mode in their privacy settings. Their display profile,
              social links, and donation history are hidden from public view.
            </p>
            {profile?.isSelf && (
              <div className="dpm-self-note">
                <span className="material-symbols-outlined">info</span>
                <span>This is how other users see your profile while Anonymous Donor Mode is active.</span>
              </div>
            )}
            <div className="dpm-state-actions">
              <button type="button" className="dpm-btn-secondary" onClick={onClose}>
                Close
              </button>
            </div>
          </div>
        ) : (
          <div className="dpm-scroll">
            <div className="dpm-split">
              {/* ════════ LEFT EDITORIAL PANE (Open Canvas — Zero Box Clutter) ════════ */}
              <div className="dpm-main">
                {/* Identity Block */}
                <section className="dpm-identity">
                  <div className="dpm-id-row">
                    <div className={`dpm-avatar${hasIconAvatar ? ' is-icon' : ''}`}>
                      {hasImageAvatar ? (
                        <img src={avatarUrl} alt={displayName} />
                      ) : hasIconAvatar ? (
                        <span className="material-symbols-outlined dpm-avatar-symbol">{avatarUrl}</span>
                      ) : (
                        <span>{getInitials(displayName)}</span>
                      )}
                      <span className="dpm-avatar-check" title="Verified Donor">
                        <span className="material-symbols-outlined">check</span>
                      </span>
                    </div>

                    <div className="dpm-id-meta">
                      <div className="dpm-title-row">
                        <h2 className="dpm-title">{displayName}</h2>
                        {profile?.isSelf && <span className="dpm-you-pill">You</span>}
                      </div>

                      <div className="dpm-subline">
                        <span>Verified Contributor</span>
                        {memberSinceStr && (
                          <>
                            <span className="dpm-dot-sep">·</span>
                            <span>Member since {memberSinceStr}</span>
                          </>
                        )}
                        {profile?.location && (
                          <>
                            <span className="dpm-dot-sep">·</span>
                            <span className="dpm-loc-inline" title={profile.location}>{profile.location}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {profile?.bio ? (
                    <ExpandableBio text={profile.bio} />
                  ) : (
                    <p className="dpm-bio is-muted">
                      Verified disaster relief contributor supporting transparent, Sepolia-audited relief campaigns across the Philippines.
                    </p>
                  )}

                  {/* Sanitized Public Social Links (Flat Geist Tags matching .ngp-tag) */}
                  {socialLinks.length > 0 && (
                    <div className="dpm-tags" aria-label="Donor public links">
                      {socialLinks.map((link, idx) => {
                        const meta = SOCIAL_PLATFORM_META[link.platform] || SOCIAL_PLATFORM_META.other;
                        return (
                          <a
                            key={`${link.platform}-${idx}`}
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="dpm-social-tag"
                            title={link.url}
                          >
                            <span className="material-symbols-outlined">{meta.icon}</span>
                            <span>{meta.label}</span>
                            <span className="material-symbols-outlined dpm-social-ext">arrow_outward</span>
                          </a>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* Hairline 3-Column KPI Ledger Strip (Zero Box Clutter — Exact Parity with .ngp-kpi-ledger) */}
                <section className="dpm-kpi-ledger" aria-label="Donor impact metrics">
                  <div className="dpm-kpi-item">
                    <span className="dpm-kpi-lbl">Total contributed</span>
                    <strong className="dpm-kpi-val is-emerald">{formatCompactPhp(stats.totalPhp)}</strong>
                    <span className="dpm-kpi-sub">100% escrow audited</span>
                  </div>
                  <div className="dpm-kpi-item">
                    <span className="dpm-kpi-lbl">Verified donations</span>
                    <strong className="dpm-kpi-val">{(stats.donationCount || 0).toLocaleString('en-US')}</strong>
                    <span className="dpm-kpi-sub">Sepolia notarized</span>
                  </div>
                  <div className="dpm-kpi-item">
                    <span className="dpm-kpi-lbl">Campaigns supported</span>
                    <strong className="dpm-kpi-val">{(stats.campaignsSupported || 0).toLocaleString('en-US')}</strong>
                    <span className="dpm-kpi-sub">public relief drives</span>
                  </div>
                </section>

                {/* Clean Underline Tab Navigation (Exact Parity with .ngp-tabs) */}
                <nav className="dpm-tabs" role="tablist" aria-label="Donor profile sections">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'campaigns'}
                    className={`dpm-tab${activeTab === 'campaigns' ? ' is-active' : ''}`}
                    onClick={() => setActiveTab('campaigns')}
                  >
                    <span>Campaigns Supported</span>
                    <span className="dpm-tab-count">{supportedCampaigns.length}</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'donations'}
                    className={`dpm-tab${activeTab === 'donations' ? ' is-active' : ''}`}
                    onClick={() => setActiveTab('donations')}
                  >
                    <span>Verified Donations</span>
                    <span className="dpm-tab-count">{donations.length}</span>
                  </button>
                </nav>

                {/* ── TAB 1: CAMPAIGNS SUPPORTED ── */}
                {activeTab === 'campaigns' && (
                  <section className="dpm-tab-panel">
                    {supportedCampaigns.length === 0 ? (
                      <div className="dpm-empty-inline">
                        <span className="material-symbols-outlined">volunteer_activism</span>
                        <div>
                          <div className="dpm-empty-title">No public campaigns yet</div>
                          <p className="dpm-empty-sub">
                            Publicly visible campaign contributions made by this donor will appear here.
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="dpm-ops-list">
                        {supportedCampaigns.map((camp) => (
                          <article key={camp.id} className="dpm-op-row">
                            <div className="dpm-op-top">
                              <div className="dpm-op-head-left">
                                <span className="dpm-op-cat">{formatCategory(camp.category)}</span>
                                <h4 className="dpm-op-title">{camp.title}</h4>
                              </div>
                              <span className={`dpm-status-chip${camp.isActive ? ' is-verified' : ''}`}>
                                <span className="dpm-dot" />
                                <span>{camp.isActive ? 'Active' : 'Completed'}</span>
                              </span>
                            </div>

                            {camp.description && (
                              <p className="dpm-op-desc">{camp.description}</p>
                            )}

                            <div className="dpm-op-footer">
                              <div className="dpm-op-meta">
                                {camp.orgId && onOpenNgoProfile ? (
                                  <button
                                    type="button"
                                    className="dpm-org-inline-btn"
                                    onClick={() => handleOpenNgo(camp.orgId)}
                                  >
                                    {camp.orgName}
                                  </button>
                                ) : (
                                  <span>{camp.orgName}</span>
                                )}
                                {camp.locationRegion && (
                                  <>
                                    <span className="dpm-dot-sep">·</span>
                                    <span>{camp.locationRegion}</span>
                                  </>
                                )}
                                <span className="dpm-dot-sep">·</span>
                                <span className="dpm-op-contrib">
                                  <strong>{formatPhp(camp.totalContributedPhp)}</strong>
                                  <span> ({camp.donationCount} {camp.donationCount === 1 ? 'donation' : 'donations'})</span>
                                </span>
                              </div>

                              <button
                                type="button"
                                className="dpm-op-go-btn"
                                onClick={() => handleOpenCampaign(camp)}
                              >
                                <span>View Campaign</span>
                                <span className="material-symbols-outlined">arrow_forward</span>
                              </button>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </section>
                )}

                {/* ── TAB 2: VERIFIED DONATIONS ── */}
                {activeTab === 'donations' && (
                  <section className="dpm-tab-panel">
                    {donations.length > 0 && (
                      <div className="dpm-filter-pills">
                        {[
                          { id: 'ALL', label: `All (${donations.length})` },
                          { id: 'GCASH', label: `GCash (${stats.byRail?.GCASH || 0})` },
                          { id: 'MAYA', label: `Maya (${stats.byRail?.MAYA || 0})` },
                          { id: 'CARD', label: `Bank / Card (${stats.byRail?.CARD || 0})` }
                        ].map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            className={`dpm-filter-pill${railFilter === f.id ? ' is-active' : ''}`}
                            onClick={() => setRailFilter(f.id)}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                    )}

                    {filteredDonations.length === 0 ? (
                      <div className="dpm-empty-inline">
                        <span className="material-symbols-outlined">receipt_long</span>
                        <div>
                          <div className="dpm-empty-title">No matching public donations</div>
                          <p className="dpm-empty-sub">
                            {railFilter !== 'ALL'
                              ? 'Switch back to All to inspect every verified public donation.'
                              : 'This donor has no publicly listed donations yet.'}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="dpm-tx-list">
                        {filteredDonations.map((tx) => {
                          const railInfo = RAIL_META[tx.rail] || RAIL_META.CARD;
                          const isOnChain = Boolean(tx.txHash && tx.txHash.startsWith('0x') && tx.txHash.length >= 42);
                          const shortHash = tx.txHash
                            ? `${tx.txHash.slice(0, 8)}…${tx.txHash.slice(-6)}`
                            : 'Verified';

                          return (
                            <div key={tx.id || tx.txHash} className="dpm-tx-row">
                              <div className="dpm-tx-left">
                                <div className="dpm-tx-camp" title={tx.campaignTitle}>
                                  {tx.campaignId ? (
                                    <button
                                      type="button"
                                      className="dpm-tx-camp-btn"
                                      onClick={() => handleOpenCampaign({ id: tx.campaignId, title: tx.campaignTitle })}
                                    >
                                      {tx.campaignTitle}
                                    </button>
                                  ) : (
                                    <span>{tx.campaignTitle}</span>
                                  )}
                                </div>
                                <div className="dpm-tx-sub">
                                  <span className="dpm-rail-tag">
                                    <span className="dpm-rail-dot" style={{ backgroundColor: railInfo.color }} />
                                    <span>{railInfo.label}</span>
                                  </span>
                                  <span className="dpm-dot-sep">·</span>
                                  <span>{formatTxDate(tx.createdAt)}</span>
                                  {tx.txHash && (
                                    <>
                                      <span className="dpm-dot-sep">·</span>
                                      {isOnChain ? (
                                        <a
                                          href={`${SEPOLIA_TX_EXPLORER}${tx.txHash}`}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="dpm-tx-hash-link"
                                          title="Verify transaction on Sepolia Etherscan"
                                        >
                                          <span>{shortHash}</span>
                                          <span className="material-symbols-outlined">open_in_new</span>
                                        </a>
                                      ) : (
                                        <button
                                          type="button"
                                          className="dpm-tx-hash-btn"
                                          onClick={() => handleCopyHash(tx.txHash)}
                                          title="Copy verification reference"
                                        >
                                          <span>{copiedTx === tx.txHash ? 'Copied' : shortHash}</span>
                                        </button>
                                      )}
                                    </>
                                  )}
                                </div>
                              </div>

                              <div className="dpm-tx-amt">{formatPhp(tx.amountPhp)}</div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                )}
              </div>

              {/* ════════ RIGHT STICKY RAIL (Exact Tonal Parity with .ngp-rail) ════════ */}
              <aside className="dpm-rail">
                {/* Giving Circle Recognition */}
                {donorTier && TierIcon ? (
                  <div className="dpm-rail-hero">
                    <h3 className="dpm-section-label">Giving Circle</h3>
                    <div className="dpm-tier-head">
                      <TierIcon size={40} />
                      <div className="dpm-tier-meta">
                        <div className="dpm-tier-name">{donorTier.name}</div>
                        <div className="dpm-tier-sub">{donorTier.subtitle}</div>
                      </div>
                    </div>
                    <p className="dpm-tier-desc">{donorTier.description}</p>
                    <button
                      type="button"
                      className="dpm-btn-primary"
                      onClick={() => setShowCertModal(true)}
                    >
                      <span className="material-symbols-outlined">workspace_premium</span>
                      <span>View Appreciation Certificate</span>
                    </button>
                  </div>
                ) : profile?.hideBadge ? (
                  <div className="dpm-rail-hero">
                    <h3 className="dpm-section-label">Giving Circle</h3>
                    <p className="dpm-tier-desc">
                      Giving Circle insignia is hidden by this donor&apos;s privacy preference.
                    </p>
                  </div>
                ) : (
                  <div className="dpm-rail-hero">
                    <h3 className="dpm-section-label">Community Standing</h3>
                    <p className="dpm-tier-desc">
                      Verified BBDRTS donor account participating in transparent Philippine disaster relief.
                    </p>
                  </div>
                )}

                {/* Channel Breakdown */}
                {railTotalCount > 0 && (
                  <div className="dpm-rail-section">
                    <h3 className="dpm-section-label">Payment Channels</h3>
                    <div className="dpm-channel-bar" aria-hidden="true">
                      {['GCASH', 'MAYA', 'CARD'].map((rKey) => {
                        const count = stats.byRail?.[rKey] || 0;
                        if (!count) return null;
                        const pct = (count / railTotalCount) * 100;
                        return (
                          <span
                            key={rKey}
                            className="dpm-channel-seg"
                            style={{ width: `${pct}%`, backgroundColor: RAIL_META[rKey].color }}
                          />
                        );
                      })}
                    </div>
                    <dl className="dpm-rail-kv">
                      {['GCASH', 'MAYA', 'CARD'].map((rKey) => {
                        const count = stats.byRail?.[rKey] || 0;
                        if (!count) return null;
                        return (
                          <div key={rKey} className="dpm-rail-kv-row">
                            <dt>
                              <span className="dpm-rail-dot" style={{ backgroundColor: RAIL_META[rKey].color }} />
                              <span>{RAIL_META[rKey].label}</span>
                            </dt>
                            <dd className="dpm-mono">{count} {count === 1 ? 'donation' : 'donations'}</dd>
                          </div>
                        );
                      })}
                    </dl>
                  </div>
                )}

                {/* Verification & Privacy Summary */}
                <div className="dpm-rail-section">
                  <h3 className="dpm-section-label">Audit &amp; Privacy</h3>
                  <dl className="dpm-rail-kv">
                    <div className="dpm-rail-kv-row">
                      <dt>Ledger Network</dt>
                      <dd className="is-emerald">Ethereum Sepolia</dd>
                    </div>
                    <div className="dpm-rail-kv-row">
                      <dt>Visibility Scope</dt>
                      <dd>Public Donations Only</dd>
                    </div>
                    <div className="dpm-rail-kv-row">
                      <dt>Contact &amp; Identity</dt>
                      <dd>Private &amp; Protected</dd>
                    </div>
                  </dl>
                  <p className="dpm-rail-note">
                    Totals reflect publicly shared, verified PHP donations only. Anonymous donations and personal contact details are never disclosed.
                  </p>
                </div>
              </aside>
            </div>
          </div>
        )}
      </div>

      {/* Nested Appreciation Certificate Modal */}
      {showCertModal && profile && !isPrivate && (
        <DonorTierModal
          isOpen={showCertModal}
          onClose={() => setShowCertModal(false)}
          donorId={profile.donorId}
          transactions={donations}
          totalDonatedEth={stats.totalEth || 0}
          totalDonatedPhp={stats.totalPhp || 0}
          donationCount={stats.donationCount || 0}
          campaignsSupported={stats.campaignsSupported || 0}
          donorName={displayName}
          initialTab="certificate"
        />
      )}
    </div>,
    document.body
  );
}
