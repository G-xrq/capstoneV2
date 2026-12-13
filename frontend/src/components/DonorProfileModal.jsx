import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { API_URL } from '../config';
import { useRealtimeSync } from '../hooks/useRealtimeSync';
import { getDonorTier, DonorTierModal } from './DonorBadge';
import './DonorProfileModal.css';

const SEPOLIA_TX_EXPLORER = 'https://sepolia.etherscan.io/tx/';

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
  GCASH: { label: 'GCash', color: '#0ea5e9', cls: 'is-gcash' },
  MAYA: { label: 'Maya', color: '#10b981', cls: 'is-maya' },
  CARD: { label: 'Bank / Card', color: '#f59e0b', cls: 'is-card' }
};

function formatPhp(val) {
  const n = Math.round(Number(val) || 0);
  return `₱${n.toLocaleString('en-US')}`;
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
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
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

function ExpandableBio({ text, maxLen = 210 }) {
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
    } catch (_) {}

    fetch(`${API_URL}/api/donors/${encodeURIComponent(idToFetch)}/public-profile?_t=${Date.now()}`, {
      cache: 'no-store',
      headers
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || 'Donor profile not found.');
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
    ['donations', 'campaigns', 'profiles'],
    () => {
      if (donorId) fetchProfile(donorId);
    },
    { enabled: Boolean(donorId), debounceMs: 350 }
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
    () => (Array.isArray(profile?.supportedCampaigns) ? profile.supportedCampaigns : []),
    [profile?.supportedCampaigns]
  );
  const donations = useMemo(
    () => (Array.isArray(profile?.donations) ? profile.donations : []),
    [profile?.donations]
  );
  const socialLinks = useMemo(
    () => (Array.isArray(profile?.socialLinks) ? profile.socialLinks : []),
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
            <span className="dpm-esc">ESC</span>
            <button
              type="button"
              className="dpm-close-btn"
              onClick={onClose}
              aria-label="Close donor profile"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
        </header>

        {/* ── 2. Modal Body ── */}
        <div className="dpm-scroll">
          {loading && !profile ? (
            <div className="dpm-loading-state">
              <div className="dpm-skel-header">
                <div className="dpm-skel-avatar" />
                <div className="dpm-skel-lines">
                  <div className="dpm-skel-line is-title" />
                  <div className="dpm-skel-line is-sub" />
                </div>
              </div>
              <div className="dpm-skel-grid">
                <div className="dpm-skel-card" />
                <div className="dpm-skel-card" />
                <div className="dpm-skel-card" />
              </div>
              <div className="dpm-skel-list">
                <div className="dpm-skel-row" />
                <div className="dpm-skel-row" />
                <div className="dpm-skel-row" />
              </div>
            </div>
          ) : error ? (
            <div className="dpm-center-state">
              <div className="dpm-state-icon">
                <span className="material-symbols-outlined">person_off</span>
              </div>
              <h3 className="dpm-state-title">Profile Unavailable</h3>
              <p className="dpm-state-desc">{error}</p>
              <button type="button" className="dpm-btn-secondary" onClick={onClose}>
                Close
              </button>
            </div>
          ) : isPrivate ? (
            <div className="dpm-center-state">
              <div className="dpm-state-icon is-privacy">
                <span className="material-symbols-outlined">visibility_off</span>
              </div>
              <h3 className="dpm-state-title">Anonymous Donor Mode Enabled</h3>
              <p className="dpm-state-desc">
                This contributor has enabled Anonymous Donor Mode in their privacy settings. Their display profile,
                social links, and donation history are hidden from public view.
              </p>
              {profile?.isSelf && (
                <div className="dpm-self-note">
                  <span className="material-symbols-outlined">info</span>
                  <span>This is how other users see your profile while Anonymous Donor Mode is active.</span>
                </div>
              )}
              <button type="button" className="dpm-btn-secondary" onClick={onClose}>
                Close
              </button>
            </div>
          ) : (
            <div className="dpm-split">
              {/* ── Left Editorial Column ── */}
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
                        {profile?.location && (
                          <>
                            <span className="dpm-meta-item">
                              <span className="material-symbols-outlined">location_on</span>
                              <span className="dpm-loc-inline" title={profile.location}>{profile.location}</span>
                            </span>
                            {memberSinceStr && <span className="dpm-dot-sep">·</span>}
                          </>
                        )}
                        {memberSinceStr && (
                          <span className="dpm-meta-item">
                            <span className="material-symbols-outlined">calendar_today</span>
                            <span>Member since {memberSinceStr}</span>
                          </span>
                        )}
                        {!profile?.location && !memberSinceStr && (
                          <span className="dpm-meta-item">
                            <span className="material-symbols-outlined">verified_user</span>
                            <span>Verified BBDRTS Community Contributor</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {profile?.bio ? (
                    <ExpandableBio text={profile.bio} />
                  ) : (
                    <p className="dpm-bio is-muted">
                      Verified disaster relief donor contributing through transparent, on-chain audited PHP relief channels.
                    </p>
                  )}

                  {/* Sanitized Public Social Links */}
                  {socialLinks.length > 0 && (
                    <div className="dpm-socials" aria-label="Donor public links">
                      {socialLinks.map((link, idx) => {
                        const meta = SOCIAL_PLATFORM_META[link.platform] || SOCIAL_PLATFORM_META.other;
                        return (
                          <a
                            key={`${link.platform}-${idx}`}
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="dpm-social-chip"
                            title={link.url}
                          >
                            <span className="material-symbols-outlined">{meta.icon}</span>
                            <span className="dpm-social-label">{meta.label}</span>
                            <span className="material-symbols-outlined dpm-social-ext">arrow_outward</span>
                          </a>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* Tab Bar */}
                <div className="dpm-tabs" role="tablist">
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
                </div>

                {/* Tab Content */}
                {activeTab === 'campaigns' ? (
                  <div className="dpm-panel">
                    {supportedCampaigns.length === 0 ? (
                      <div className="dpm-empty-panel">
                        <span className="material-symbols-outlined">volunteer_activism</span>
                        <div>
                          <div className="dpm-empty-title">No public campaigns yet</div>
                          <p className="dpm-empty-sub">
                            Publicly visible campaign contributions made by this donor will appear here.
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="dpm-camp-list">
                        {supportedCampaigns.map((camp) => (
                          <div key={camp.id} className="dpm-camp-card">
                            <div className="dpm-camp-thumb">
                              {camp.imageUrl ? (
                                <img src={camp.imageUrl} alt={camp.title} />
                              ) : (
                                <span className="material-symbols-outlined">campaign</span>
                              )}
                            </div>

                            <div className="dpm-camp-info">
                              <div className="dpm-camp-top">
                                <button
                                  type="button"
                                  className="dpm-camp-title-btn"
                                  onClick={() => handleOpenCampaign(camp)}
                                  title={camp.title}
                                >
                                  {camp.title}
                                </button>
                                <span className={`dpm-camp-status${camp.isActive ? ' is-active' : ''}`}>
                                  {camp.isActive ? 'Active' : 'Completed'}
                                </span>
                              </div>

                              <div className="dpm-camp-meta">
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
                              </div>

                              <div className="dpm-camp-foot">
                                <span className="dpm-camp-contrib">
                                  <strong>{formatPhp(camp.totalContributedPhp)}</strong>
                                  <span>
                                    {' '}across {camp.donationCount} {camp.donationCount === 1 ? 'donation' : 'donations'}
                                  </span>
                                </span>
                                <button
                                  type="button"
                                  className="dpm-camp-go"
                                  onClick={() => handleOpenCampaign(camp)}
                                >
                                  <span>View</span>
                                  <span className="material-symbols-outlined">arrow_forward</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="dpm-panel">
                    {donations.length > 0 && (
                      <div className="dpm-rail-filters">
                        {[
                          { id: 'ALL', label: 'All Channels', count: donations.length },
                          { id: 'GCASH', label: 'GCash', count: stats.byRail?.GCASH || 0 },
                          { id: 'MAYA', label: 'Maya', count: stats.byRail?.MAYA || 0 },
                          { id: 'CARD', label: 'Bank / Card', count: stats.byRail?.CARD || 0 }
                        ].map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            className={`dpm-rail-pill${railFilter === f.id ? ' is-active' : ''}`}
                            onClick={() => setRailFilter(f.id)}
                          >
                            <span>{f.label}</span>
                            <span className="dpm-rail-pill-n">{f.count}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {filteredDonations.length === 0 ? (
                      <div className="dpm-empty-panel">
                        <span className="material-symbols-outlined">receipt_long</span>
                        <div>
                          <div className="dpm-empty-title">No matching public donations</div>
                          <p className="dpm-empty-sub">
                            {railFilter !== 'ALL'
                              ? 'Try switching to All Channels to view all verified public donations.'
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
                                  <span className={`dpm-rail-tag ${railInfo.cls}`}>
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
                  </div>
                )}
              </div>

              {/* ── Right Sticky Impact Rail ── */}
              <aside className="dpm-rail">
                {/* Giving Circle Card */}
                {donorTier && TierIcon ? (
                  <div className="dpm-rail-section">
                    <div className="dpm-rail-kicker">Giving Circle</div>
                    <div className="dpm-tier-card">
                      <div className="dpm-tier-head">
                        <div className="dpm-tier-icon-wrap">
                          <TierIcon size={38} />
                        </div>
                        <div className="dpm-tier-meta">
                          <div className="dpm-tier-name">{donorTier.name}</div>
                          <div className="dpm-tier-sub">{donorTier.subtitle}</div>
                        </div>
                      </div>
                      <p className="dpm-tier-desc">{donorTier.description}</p>
                      <button
                        type="button"
                        className="dpm-cert-btn"
                        onClick={() => setShowCertModal(true)}
                      >
                        <span className="material-symbols-outlined">workspace_premium</span>
                        <span>View Appreciation Certificate</span>
                      </button>
                    </div>
                  </div>
                ) : profile?.hideBadge ? (
                  <div className="dpm-rail-section">
                    <div className="dpm-rail-kicker">Giving Circle</div>
                    <div className="dpm-muted-note">
                      <span className="material-symbols-outlined">shield_person</span>
                      <span>Giving Circle badge is hidden by this donor&apos;s preference.</span>
                    </div>
                  </div>
                ) : null}

                {/* Impact Metrics */}
                <div className="dpm-rail-section">
                  <div className="dpm-rail-kicker">Public Relief Impact</div>
                  <div className="dpm-stat-primary">
                    <span className="dpm-stat-label">Total Contributed</span>
                    <span className="dpm-stat-big">{formatPhp(stats.totalPhp)}</span>
                  </div>
                  <div className="dpm-stat-pair">
                    <div className="dpm-stat-box">
                      <span className="dpm-stat-label">Verified Donations</span>
                      <span className="dpm-stat-val">{(stats.donationCount || 0).toLocaleString('en-US')}</span>
                    </div>
                    <div className="dpm-stat-box">
                      <span className="dpm-stat-label">Campaigns</span>
                      <span className="dpm-stat-val">{(stats.campaignsSupported || 0).toLocaleString('en-US')}</span>
                    </div>
                  </div>
                </div>

                {/* Channel Breakdown */}
                {railTotalCount > 0 && (
                  <div className="dpm-rail-section">
                    <div className="dpm-rail-kicker">Payment Channels</div>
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
                    <div className="dpm-channel-legend">
                      {['GCASH', 'MAYA', 'CARD'].map((rKey) => {
                        const count = stats.byRail?.[rKey] || 0;
                        if (!count) return null;
                        return (
                          <div key={rKey} className="dpm-legend-row">
                            <span className="dpm-legend-left">
                              <span className="dpm-rail-dot" style={{ backgroundColor: RAIL_META[rKey].color }} />
                              <span>{RAIL_META[rKey].label}</span>
                            </span>
                            <span className="dpm-legend-count">{count}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Audit & Privacy Footnote */}
                <div className="dpm-rail-footnote">
                  <span className="material-symbols-outlined">verified_user</span>
                  <span>
                    Reflects publicly shared, Sepolia-audited PHP relief donations. Private or anonymous donations
                    and personal contact details are never disclosed.
                  </span>
                </div>
              </aside>
            </div>
          )}
        </div>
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
