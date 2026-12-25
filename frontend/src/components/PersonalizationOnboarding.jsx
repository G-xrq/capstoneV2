import  { useState, useMemo, useEffect } from 'react';
import VercelIcon from './VercelIcon';
import BbdrtsLogo from './BbdrtsLogo';
import SidebarToggleIcon from './SidebarToggleIcon';
import { getWorkspaceStrings } from '../data/workspaceTranslations';
import './PersonalizationOnboarding.css';

/**
 * BBDRTS — Post-Signup Workspace Setup & Personalization Wizard
 * Synchronizes dashboard layout, theme, language, typography, and accessibility preferences
 * with a faithful, real-time side-by-side Live Preview powered by the shared translation dictionary.
 */

const FALLBACK_SAMPLE_CAMPAIGNS = [
  {
    id: 'sample-1',
    title: 'Typhoon Emergency Relief & Shelter — Tacloban',
    location: 'Tacloban City, Leyte',
    org: 'ReliefLink PH',
    raisedPhp: 425000,
    targetPhp: 500000,
    pct: 85,
    critical: true
  },
  {
    id: 'sample-2',
    title: 'Cebu Flash Flood Recovery & Clean Water Drive',
    location: 'Cebu City',
    org: 'Philippine Red Cross',
    raisedPhp: 184000,
    targetPhp: 300000,
    pct: 61,
    critical: false
  },
  {
    id: 'sample-3',
    title: 'Cagayan de Oro Family Food Packs & Medical Aid',
    location: 'Misamis Oriental',
    org: 'Bayanihan Relief PH',
    raisedPhp: 96500,
    targetPhp: 200000,
    pct: 48,
    critical: false
  }
];

export default function PersonalizationOnboarding({
  isOpen = true,
  onClose,
  onComplete,
  user = { name: 'Jeo Lee', email: 'jeo.lee@bbdrts.gov.ph', role: 'donor' },
  initialTheme = 'dark',
  initialMode = 'standard',
  campaigns = []
}) {
  // Steps:
  // 0 = Welcome
  // 1 = Interface Mode (Standard vs Simplified)
  // 2 = Display Theme (Dark / Light / System)
  // 3 = Platform Language (EN / FIL / CEB)
  // 4 = Typography Scale (Compact / Standard / Large)
  // 5 = Comfort & Data Controls (Reduced Motion / High Contrast / Data Saver)
  // 6 = Review Preferences
  // 7 = Setup Complete
  const buildInitialPrefs = () => {
    let saved = {};
    try {
      const rawPrefs = user?.preferences;
      if (rawPrefs) {
        saved = typeof rawPrefs === 'string' ? JSON.parse(rawPrefs) : rawPrefs;
      }
    } catch { /* Keep the fallback for malformed data. */ }

    const rawTextSize = saved?.textSize || 'comfortable';
    const mappedTextSize =
      rawTextSize === 'compact'
        ? 'compact'
        : rawTextSize === 'large' || rawTextSize === 'extra-large'
          ? 'large'
          : 'comfortable';
    const rawThemePref = saved?.themePreference || initialTheme;
    const mappedTheme = ['light', 'dark', 'system'].includes(rawThemePref)
      ? rawThemePref
      : initialTheme === 'light'
        ? 'light'
        : 'dark';
    const rawMode = saved?.experienceMode || initialMode;
    const rawLang = saved?.language;

    return {
      experienceMode: rawMode === 'simplified' ? 'simplified' : 'standard',
      themePreference: mappedTheme,
      language: ['en', 'fil', 'ceb'].includes(rawLang) ? rawLang : 'en',
      textSize: mappedTextSize,
      reducedMotion: Boolean(saved?.reducedMotion),
      highContrast: Boolean(saved?.highContrast),
      lowBandwidthMode: Boolean(saved?.lowBandwidthMode)
    };
  };

  const [step, setStep] = useState(0);
  const [slideDirection, setSlideDirection] = useState('next');
  const [mobileShowPreview, setMobileShowPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [prefs, setPrefs] = useState(buildInitialPrefs);

  useEffect(() => {
    if (isOpen) {
      setStep(0);
      setSlideDirection('next');
      setMobileShowPreview(false);
      setSaveError('');
      setPrefs(buildInitialPrefs());
      document.body.dataset.onboardingOpen = 'true';
    } else {
      delete document.body.dataset.onboardingOpen;
    }
    return () => {
      delete document.body.dataset.onboardingOpen;
    };
  }, [isOpen, initialMode, initialTheme, user?.id, user?.email]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e) => {
      if (e.key === 'Escape' && step < 7 && !saving && onClose) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, step, saving, onClose]);

  const rawCampaigns = useMemo(() => {
    if (Array.isArray(campaigns) && campaigns.length > 0) return campaigns;
    try {
      const cached = localStorage.getItem('bbdrts_cached_campaigns_v2');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch { /* Storage can be unavailable in private browsing. */ }
    return [];
  }, [campaigns]);

  const activeCampaignsList = useMemo(
    () => rawCampaigns.filter((c) => c.isActive !== false && !c.isClosed),
    [rawCampaigns]
  );

  const activeCampaignsCount = useMemo(() => {
    if (rawCampaigns.length === 0) return 15;
    return activeCampaignsList.length;
  }, [rawCampaigns, activeCampaignsList]);

  // Real sample cards for the Live Preview (campaign titles remain untranslated by design)
  const previewSamples = useMemo(() => {
    const source = activeCampaignsList.length > 0 ? activeCampaignsList : rawCampaigns;
    if (!source || source.length === 0) return FALLBACK_SAMPLE_CAMPAIGNS;

    return source.slice(0, 3).map((camp, idx) => {
      const targetPhp = Number(
        camp.targetAmountPhp ||
          camp.target_amount_php ||
          Math.round((parseFloat(camp.targetAmount) || 0) * 170000) ||
          FALLBACK_SAMPLE_CAMPAIGNS[idx]?.targetPhp ||
          250000
      );
      const raisedPhp = Number(
        camp.currentAmountPhp ||
          Math.round((parseFloat(camp.currentAmount) || 0) * 170000) ||
          0
      );
      const pct = targetPhp > 0 ? Math.min(100, Math.round((raisedPhp / targetPhp) * 100)) : 0;
      const urgency = String(camp.audit?.urgency || camp.urgency || '').toUpperCase();
      return {
        id: camp.id || `camp-${idx}`,
        title: camp.title || FALLBACK_SAMPLE_CAMPAIGNS[idx]?.title || 'Disaster Relief Drive',
        location: camp.location || camp.province || 'Philippines',
        org: camp.orgName || camp.organization_name || 'Verified NGO',
        raisedPhp,
        targetPhp,
        pct,
        critical: urgency.includes('CRITICAL') || urgency.includes('URGENT'),
        imageUrl: camp.coverImage || camp.cover_image || (Array.isArray(camp.images) && camp.images[0]) || ''
      };
    });
  }, [activeCampaignsList, rawCampaigns]);

  if (!isOpen) return null;

  const languageLabels = {
    en: { name: 'English (Philippines)', short: 'EN' },
    fil: { name: 'Filipino / Tagalog', short: 'FIL' },
    ceb: { name: 'Cebuano / Bisaya', short: 'CEB' }
  };

  const themeLabelMap = {
    dark: 'Dark',
    light: 'Light',
    system: 'System Sync'
  };

  const textSizeLabelMap = {
    compact: 'Compact',
    comfortable: 'Standard',
    normal: 'Standard',
    large: 'Large'
  };

  const handleNext = () => {
    setSlideDirection('next');
    setMobileShowPreview(false);
    setStep((s) => Math.min(7, s + 1));
  };

  const handleBack = () => {
    setSlideDirection('prev');
    setMobileShowPreview(false);
    setStep((s) => Math.max(0, s - 1));
  };

  const handleFinish = async () => {
    if (saving) return;
    setSaving(true);
    setSaveError('');
    try {
      if (onComplete) {
        await onComplete(prefs);
      } else if (onClose) {
        onClose();
      }
    } catch (err) {
      setSaveError(err?.message || 'Failed to save workspace preferences.');
    } finally {
      setSaving(false);
    }
  };

  const handleOptionKeyDown = (e, action) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      action();
    }
  };

  const isOrgUser = user?.role === 'organization';
  const isPreviewMode = !user?.id && (user?.email === 'preview@bbdrts.org' || !user?.email);
  const activeComfortControls = [
    prefs.reducedMotion && 'Reduced Motion',
    prefs.highContrast && 'High Contrast',
    prefs.lowBandwidthMode && 'Data Saver'
  ].filter(Boolean);

  const emailHandle = (user?.email || '').split('@')[0];
  const displayName =
    (isOrgUser
      ? user?.org_name || user?.organization_name || user?.name || user?.display_name
      : user?.display_name || user?.name || user?.username || user?.Username) ||
    emailHandle ||
    (isOrgUser ? 'Relief Organization' : 'Valued Supporter');

  const userInitials =
    displayName
      .split(' ')
      .filter(Boolean)
      .map((n) => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase() || 'BB';

  // Faithful, real-time Live Preview synced 1:1 with workspaceTranslations.js and Simplified Mode
  const renderLivePreview = () => {
    const wt = getWorkspaceStrings(prefs.language || 'en');
    const isSimplified = prefs.experienceMode === 'simplified';
    const prefersDark =
      typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    const isLight =
      prefs.themePreference === 'light' || (prefs.themePreference === 'system' && !prefersDark);

    const leadCamp = previewSamples[0] || FALLBACK_SAMPLE_CAMPAIGNS[0];
    const secondaryCamps = previewSamples.slice(1, 3);

    const sidebarItems = isOrgUser
      ? [
          { icon: 'dashboard', label: wt.dashboardOverview, active: true },
          { icon: 'campaign', label: wt.myCampaigns },
          { icon: 'rocket_launch', label: wt.deployCampaign },
          { icon: 'receipt_long', label: wt.donationLedger },
          { icon: 'radar', label: wt.reliefRadar },
          { icon: 'public', label: wt.allOrgCampaigns },
          { icon: 'settings', label: wt.profileSettings }
        ]
      : [
          { icon: 'dashboard', label: wt.dashboardOverview, active: true },
          { icon: 'explore', label: wt.exploreCampaigns },
          { icon: 'radar', label: wt.reliefRadar },
          { icon: 'receipt_long', label: wt.myContributions },
          { icon: 'settings', label: wt.profileSettings }
        ];

    return (
      <div
        className={`onboarding-preview-window ${isLight ? 'light' : 'dark'} scale-${prefs.textSize} ${
          isSimplified ? 'mode-simplified' : 'mode-standard'
        } ${prefs.reducedMotion ? 'reduced-motion' : ''} ${
          prefs.highContrast ? 'high-contrast' : ''
        } ${prefs.lowBandwidthMode ? 'low-bandwidth' : ''}`}
        data-theme={isLight ? 'light' : 'dark'}
        data-interface-mode={prefs.experienceMode}
      >
        {/* Clean Browser Chrome + Active Settings Strip */}
        <div className="onboarding-window-chrome">
          <div className="onboarding-traffic-dots">
            <span className="onboarding-traffic-dot red" />
            <span className="onboarding-traffic-dot yellow" />
            <span className="onboarding-traffic-dot green" />
          </div>

          <div className="onboarding-preview-status-pills">
            <span className="onboarding-preview-pill is-mode">
              {isSimplified ? wt.modeSimplified : wt.modeStandard}
            </span>
            <span className="onboarding-preview-pill">
              {themeLabelMap[prefs.themePreference] || 'Dark'}
            </span>
            <span className="onboarding-preview-pill">
              {languageLabels[prefs.language]?.short || 'EN'}
            </span>
            <span className="onboarding-preview-pill">
              {textSizeLabelMap[prefs.textSize] || 'Standard'}
            </span>
            {prefs.highContrast && <span className="onboarding-preview-pill is-accent">2px Contrast</span>}
            {prefs.lowBandwidthMode && <span className="onboarding-preview-pill is-amber">Data Saver</span>}
            {prefs.reducedMotion && <span className="onboarding-preview-pill">Calm Motion</span>}
          </div>

          <div className="onboarding-live-badge">
            <span className="onboarding-live-dot" />
            <span>LIVE</span>
          </div>
        </div>

        {/* Viewport: Authentic Scaled Desktop Canvas */}
        <div className="preview-desktop-viewport">
          <div className="preview-desktop-canvas">
            {/* 1. Header */}
            <header className="preview-bbdrts-header">
              <div className="preview-header-left">
                <div className="preview-brand-link">
                  <BbdrtsLogo size={24} />
                  <div className="preview-brand-text">
                    <span className="preview-brand-wordmark">BBDRTS</span>
                    <span className="preview-brand-tagline">
                      Blockchain-Based Donation &amp; Relief Transparency System
                    </span>
                  </div>
                </div>
              </div>

              <div className="preview-header-right">
                <div className="preview-live-pill">
                  <span className="preview-live-beacon" />
                  <span>{wt.liveStatus}</span>
                </div>

                <span className="material-symbols-outlined preview-icon-btn">wifi_tethering</span>
                <span className="material-symbols-outlined preview-icon-btn">
                  {isLight ? 'dark_mode' : 'light_mode'}
                </span>

                <div className="preview-notif-wrap">
                  <span className="material-symbols-outlined preview-icon-btn">notifications</span>
                  <span className="preview-notif-badge">1</span>
                </div>

                <div className="preview-profile-chip">
                  <div className="preview-avatar-img">
                    <span className="preview-avatar-initials">{userInitials}</span>
                  </div>
                  <span className="preview-profile-name">{displayName}</span>
                  <span className="material-symbols-outlined" style={{ fontSize: '14px', color: '#71717a' }}>
                    expand_more
                  </span>
                </div>
              </div>
            </header>

            {/* 2. Body: Full Sidebar (ALL functions preserved in Simplified Mode!) + Main Content */}
            <div className="preview-app-body">
              <aside className="preview-app-sidebar">
                <div className="preview-sidebar-header-strip">
                  <div className="preview-sidebar-brand-group">
                    <span
                      className="material-symbols-outlined ref-portal-icon"
                      style={{ fontSize: '18px', color: isLight ? '#09090b' : '#ededed' }}
                    >
                      {isOrgUser ? 'corporate_fare' : 'volunteer_activism'}
                    </span>
                    <span className="preview-sidebar-portal-title">
                      {isOrgUser ? wt.orgPortal : wt.donorPortal}
                    </span>
                  </div>
                  <div className="preview-sidebar-collapse-toggle">
                    <SidebarToggleIcon />
                  </div>
                </div>

                <div className="preview-sidebar-menu">
                  {sidebarItems.map((item) => (
                    <div
                      key={item.icon}
                      className={`preview-nav-item ${item.active ? 'active' : ''}`}
                    >
                      <span className="material-symbols-outlined">{item.icon}</span>
                      <span>{item.label}</span>
                    </div>
                  ))}
                </div>

                <div className="preview-sidebar-footer">
                  <div className="preview-nav-item">
                    <span className="material-symbols-outlined">help</span>
                    <span>{wt.guidedTutorial}</span>
                  </div>
                </div>
              </aside>

              {/* Main Content Area */}
              <main className="preview-app-main">
                {/* Page Header */}
                <div className="preview-page-header">
                  <div className="preview-page-title-row">
                    <h2 className="preview-page-title">
                      <span className="material-symbols-outlined preview-page-icon">space_dashboard</span>
                      <span>{isOrgUser ? wt.orgOverviewTitle : wt.donorOverviewTitle}</span>
                    </h2>
                    {isSimplified && (
                      <span className="prv-simplified-pill">
                        <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>auto_awesome</span>
                        <span>{wt.modeSimplified}</span>
                      </span>
                    )}
                  </div>
                  <p className="preview-page-sub">
                    {isOrgUser
                      ? isSimplified
                        ? wt.orgOverviewSubSimple
                        : wt.orgOverviewSub
                      : isSimplified
                        ? wt.donorOverviewSubSimple
                        : wt.donorOverviewSub}
                  </p>
                </div>

                {/* Editorial Hero */}
                <div className="prv-geist-hero">
                  <div className="prv-geist-mesh" aria-hidden="true" />
                  <div className="prv-geist-hero-inner">
                    <div className="prv-geist-hero-top">
                      <div className="prv-geist-identity">
                        <div className="prv-geist-avatar">
                          <span>{userInitials}</span>
                        </div>
                        <div className="prv-geist-meta">
                          <div className="prv-geist-name-row">
                            <h3 className="prv-geist-name">{displayName}</h3>
                            <span className="material-symbols-outlined prv-geist-verified">
                              verified
                            </span>
                          </div>
                          <p className="prv-geist-sub">
                            {isOrgUser
                              ? isSimplified
                                ? wt.orgHeroSubSimple
                                : wt.orgHeroSub
                              : isSimplified
                                ? wt.donorHeroSubSimple
                                : wt.donorHeroSub}
                          </p>
                        </div>
                      </div>

                      {/* ALL actions kept intact in both Standard and Simplified — Simplified makes buttons clearer & friendlier */}
                      <div className="prv-geist-actions">
                        <button type="button" className={`prv-geist-btn primary ${isSimplified ? 'is-friendly' : ''}`}>
                          <span>
                            {isOrgUser
                              ? wt.deployCampaign
                              : isSimplified
                                ? wt.donateRelief
                                : wt.browseCampaigns}
                          </span>
                          <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>arrow_forward</span>
                        </button>

                        <button type="button" className="prv-geist-btn">
                          <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>
                            {isOrgUser ? 'analytics' : 'map'}
                          </span>
                          <span>{isOrgUser ? wt.analyticsLabel : wt.exploreMap}</span>
                        </button>

                        <span className={isSimplified ? 'prv-geist-btn' : 'prv-geist-ghost'}>
                          <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>receipt_long</span>
                          <span>{isSimplified ? wt.publicProof : wt.publicLedger}</span>
                          {!isSimplified && (
                            <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>north_east</span>
                          )}
                        </span>
                      </div>
                    </div>

                    {/* Full 4-Stat Strip kept in BOTH modes (Simplified uses plain-language labels & higher clarity) */}
                    <div className="prv-geist-stats cols-4">
                      <div className="prv-geist-stat">
                        <span className="prv-geist-stat-icon">
                          <span className="material-symbols-outlined">payments</span>
                        </span>
                        <div className="prv-geist-stat-text">
                          <span className="prv-geist-stat-val">₱12,500</span>
                          <span className="prv-geist-stat-lbl">
                            {isOrgUser ? wt.kpiTotalMobilized : wt.metricTotalContributed}
                          </span>
                        </div>
                      </div>

                      <div className="prv-geist-stat">
                        <span className="prv-geist-stat-icon">
                          <span className="material-symbols-outlined">campaign</span>
                        </span>
                        <div className="prv-geist-stat-text">
                          <span className="prv-geist-stat-val">{activeCampaignsCount}</span>
                          <span className="prv-geist-stat-lbl">
                            {isOrgUser ? wt.kpiReliefCampaigns : wt.metricLiveAppeals}
                          </span>
                        </div>
                      </div>

                      <div className="prv-geist-stat">
                        <span className="prv-geist-stat-icon">
                          <span className="material-symbols-outlined">groups</span>
                        </span>
                        <div className="prv-geist-stat-text">
                          <span className="prv-geist-stat-val">~18</span>
                          <span className="prv-geist-stat-lbl">
                            {isOrgUser
                              ? wt.kpiDonationsReceived
                              : isSimplified
                                ? wt.metricFamiliesReachedSimple
                                : wt.metricFamiliesReached}
                          </span>
                        </div>
                      </div>

                      <div className="prv-geist-stat">
                        <span className="prv-geist-stat-icon">
                          <span className="material-symbols-outlined">verified</span>
                        </span>
                        <div className="prv-geist-stat-text">
                          <span className="prv-geist-stat-val">
                            {isOrgUser ? wt.kpiAccredited : '4'}
                          </span>
                          <span className="prv-geist-stat-lbl">
                            {isOrgUser
                              ? wt.kpiSecStanding
                              : isSimplified
                                ? wt.metricVerifiedRecordsSimple
                                : wt.metricVerifiedRecords}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2-Column Workspace Split with Real Sample Cards (Campaign titles stay untranslated!) */}
                <div className="prv-geist-split">
                  {/* Left: Featured Campaigns */}
                  <div className="prv-geist-col">
                    <div className="prv-geist-sec-bar">
                      <div className="prv-geist-sec-left">
                        <span className="prv-geist-sec-title">
                          {isOrgUser ? wt.deployedOperations : wt.activeAppeals}
                        </span>
                        <span className="prv-geist-count-pill">{activeCampaignsCount}</span>
                      </div>
                      <span className="prv-geist-sec-link">
                        <span>{isOrgUser ? wt.manageAll : wt.viewAll} →</span>
                      </span>
                    </div>

                    {/* Lead Spotlight Card */}
                    <div className="prv-geist-spotlight">
                      <div
                        className="prv-geist-spot-media"
                        style={
                          !prefs.lowBandwidthMode && leadCamp.imageUrl
                            ? { backgroundImage: `url(${leadCamp.imageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
                            : undefined
                        }
                      >
                        {prefs.lowBandwidthMode ? (
                          <div className="prv-datasaver-box">
                            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>signal_cellular_alt</span>
                            <span className="prv-datasaver-title">{wt.dataSaverTitle}</span>
                            <span className="prv-datasaver-btn">{wt.loadPhoto}</span>
                          </div>
                        ) : (
                          !leadCamp.imageUrl && (
                            <div className="prv-media-fallback">
                              <span className="material-symbols-outlined">landscape</span>
                            </div>
                          )
                        )}
                      </div>

                      <div className="prv-geist-spot-body">
                        <div className="prv-spot-meta-row">
                          <span className="prv-geist-cat-chip">{wt.causeDR}</span>
                          {leadCamp.critical && (
                            <span className="prv-geist-cat-chip is-urgent">{wt.criticalBadge}</span>
                          )}
                          <span className="prv-loc-text">{leadCamp.location}</span>
                        </div>

                        {/* Campaign Title — intentionally untranslated */}
                        <div className="prv-camp-title">{leadCamp.title}</div>

                        <div className="prv-prog-group">
                          <div className="prv-geist-prog-track">
                            <div className="prv-geist-prog-fill" style={{ width: `${leadCamp.pct}%` }} />
                          </div>
                          <div className="prv-prog-labels">
                            <span>
                              <strong>₱{leadCamp.raisedPhp.toLocaleString('en-US')}</strong>{' '}
                              <span className="prv-muted">/ ₱{leadCamp.targetPhp.toLocaleString('en-US')}</span>
                            </span>
                            <span className="prv-geist-pct">{leadCamp.pct}% {wt.funded}</span>
                          </div>
                        </div>

                        <div className="prv-geist-spot-foot">
                          <span className="prv-org-name">{leadCamp.org}</span>
                          <div className="prv-geist-row-btns">
                            <span className={isSimplified ? 'prv-geist-labeled-btn' : 'prv-geist-icon-sm'}>
                              <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>
                                {isOrgUser ? 'receipt_long' : 'map'}
                              </span>
                              {isSimplified && <span>{isOrgUser ? wt.openLedger : wt.detailsMap}</span>}
                            </span>
                            <button type="button" className={`prv-geist-donate-sm ${isSimplified ? 'is-friendly' : ''}`}>
                              <span>{isOrgUser ? wt.manage : isSimplified ? wt.donateRelief : wt.donate}</span>
                              <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>arrow_forward</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Secondary 2-Col Cards */}
                    <div className="prv-geist-mini-grid">
                      {secondaryCamps.map((camp) => (
                        <div className="prv-geist-mini-card" key={camp.id}>
                          <div
                            className="prv-geist-mini-media"
                            style={
                              !prefs.lowBandwidthMode && camp.imageUrl
                                ? { backgroundImage: `url(${camp.imageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
                                : undefined
                            }
                          >
                            {prefs.lowBandwidthMode ? (
                              <span className="prv-datasaver-pill">{wt.loadPhoto}</span>
                            ) : (
                              <span className="prv-geist-mini-chip">{wt.causeDR}</span>
                            )}
                          </div>
                          <div className="prv-geist-mini-body">
                            <div className="prv-mini-camp-title">{camp.title}</div>
                            <div className="prv-prog-group">
                              <div className="prv-geist-prog-track">
                                <div className="prv-geist-prog-fill" style={{ width: `${camp.pct}%` }} />
                              </div>
                              <div className="prv-prog-labels">
                                <span><strong>₱{camp.raisedPhp.toLocaleString('en-US')}</strong></span>
                                <span className="prv-geist-pct">{camp.pct}%</span>
                              </div>
                            </div>
                            <div className="prv-geist-spot-foot">
                              <span className="prv-loc-text">{camp.location}</span>
                              <div className="prv-geist-row-btns">
                                <span className={isSimplified ? 'prv-geist-labeled-btn' : 'prv-geist-icon-sm'}>
                                  <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>
                                    {isOrgUser ? 'receipt_long' : 'map'}
                                  </span>
                                  {isSimplified && <span>{wt.detailsMap}</span>}
                                </span>
                                <button type="button" className={`prv-geist-donate-sm ${isSimplified ? 'is-friendly' : ''}`}>
                                  <span>{isOrgUser ? wt.manage : wt.donate}</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Right: Recent Activity Ledger */}
                  <div className="prv-geist-col">
                    <div className="prv-geist-sec-bar">
                      <div className="prv-geist-sec-left">
                        <span className="prv-geist-sec-title">
                          {isOrgUser ? wt.recentInboundAid : wt.recentContributions}
                        </span>
                        <span className="prv-geist-count-pill">4</span>
                      </div>
                      <span className="prv-geist-sec-link">
                        <span>{isOrgUser ? wt.openLedger : wt.viewReceipts} →</span>
                      </span>
                    </div>

                    <div className="prv-geist-ledger">
                      {[
                        { rail: 'GCASH', title: leadCamp.title, amount: '+₱5,000', hash: '0x94a1…3c8f' },
                        { rail: 'MAYA', title: secondaryCamps[0]?.title || FALLBACK_SAMPLE_CAMPAIGNS[1].title, amount: '+₱3,500', hash: '0x7b2e…81d0' },
                        { rail: 'BANK', title: secondaryCamps[1]?.title || FALLBACK_SAMPLE_CAMPAIGNS[2].title, amount: '+₱2,500', hash: '0x4f0c…a912' },
                        { rail: 'GCASH', title: leadCamp.title, amount: '+₱1,500', hash: '0x2d8a…5e44' }
                      ].map((row, idx) => (
                        <div className="prv-geist-ledger-row" key={idx}>
                          <div className="prv-geist-ledger-left">
                            <span className="prv-geist-rail-pill">{row.rail}</span>
                            <div className="prv-geist-ledger-lines">
                              <div className="prv-ledger-title">{row.title}</div>
                              <span className="prv-geist-onchain">
                                <span className="prv-geist-dot" />
                                <span>{isSimplified ? wt.verifiedStatus : wt.onChainStatus}</span>
                                {!isSimplified && <span className="prv-geist-hash">· {row.hash}</span>}
                              </span>
                            </div>
                          </div>
                          <span className="prv-geist-amt">{row.amount}</span>
                        </div>
                      ))}
                      <div className="prv-geist-ledger-foot">
                        <span>
                          {wt.viewAllReceiptsPrefix} 4{' '}
                          {isSimplified ? wt.verifiedReceiptsSuffix : wt.notarizedReceiptsSuffix}
                        </span>
                        <span>→</span>
                      </div>
                    </div>
                  </div>
                </div>
              </main>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="onboarding-backdrop" role="dialog" aria-modal="true" aria-labelledby="onboarding-title">
      <div className={`onboarding-card ${step >= 1 && step <= 6 ? 'is-side-by-side' : ''}`}>
        {/* Top Header */}
        <header className="onboarding-header">
          <div className="onboarding-header-brand">
            <div className="onboarding-brand-badge">
              <img src="/logo.png" alt="BBDRTS" style={{ width: '18px', height: '18px', objectFit: 'contain' }} />
            </div>
            <span className="onboarding-brand-title">BBDRTS Workspace Setup</span>
          </div>

          <div className="onboarding-header-actions">
            {step > 0 && step <= 5 && (
              <span className="onboarding-step-pill">STEP {step} OF 5</span>
            )}
            {step === 6 && <span className="onboarding-step-pill">REVIEW &amp; CONFIRM</span>}
            {step === 7 && <span className="onboarding-step-pill is-complete">SETUP COMPLETE</span>}
            {step < 7 && (
              <button
                type="button"
                className="onboarding-skip-btn"
                onClick={onClose}
                title="Skip personalization and use platform defaults"
              >
                Skip for now
              </button>
            )}
          </div>
        </header>

        {/* Segmented Progress Bar */}
        {step > 0 && step <= 6 && (
          <div
            className="onboarding-segmented-track"
            role="progressbar"
            aria-valuenow={step}
            aria-valuemin={1}
            aria-valuemax={5}
          >
            {[1, 2, 3, 4, 5].map((s) => {
              const isFilled = s < step || step === 6;
              const isActive = s === step && step <= 5;
              return (
                <div
                  key={s}
                  className={`onboarding-segment-step ${isFilled ? 'is-filled' : ''} ${isActive ? 'is-active' : ''}`}
                  title={`Step ${s} of 5`}
                />
              );
            })}
          </div>
        )}

        {/* Dynamic Body */}
        <main className="onboarding-body">
          {/* SCREEN 0: WELCOME */}
          {step === 0 && (
            <div className="onboarding-welcome-view">
              <div className="onboarding-welcome-emblem">
                <VercelIcon name={isPreviewMode ? 'tune' : 'verified'} size={26} color="#10b981" />
              </div>

              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '8px' }}>
                <span className="onboarding-section-tag" style={{ margin: 0 }}>
                  {isPreviewMode ? 'Interactive Preview' : 'Account Verified · Welcome'}
                </span>
              </div>
              <h2 className="onboarding-section-title" id="onboarding-title" style={{ fontSize: '1.7rem', marginBottom: '10px' }}>
                Personalize your workspace, {displayName}
              </h2>
              <p className="onboarding-welcome-desc">
                {isPreviewMode
                  ? 'Preview how your BBDRTS relief dashboard adapts in real time—every option here can be customized once signed in.'
                  : 'Set your preferred layout clarity, theme, language, and reading comfort in under a minute. Choices apply directly to your dashboard.'}
              </p>

              <div className="onboarding-welcome-features">
                <div className="onboarding-welcome-feature">
                  <div className="onboarding-welcome-feature-head">
                    <span className="onboarding-welcome-feature-icon">
                      <VercelIcon name="view_compact" size={15} color="#10b981" />
                    </span>
                    <strong className="onboarding-welcome-feature-title">Standard &amp; Simplified</strong>
                  </div>
                  <p className="onboarding-welcome-feature-desc">
                    Keep 100% of platform features while choosing full telemetry or a calmer, plain-language layout.
                  </p>
                </div>

                <div className="onboarding-welcome-feature">
                  <div className="onboarding-welcome-feature-head">
                    <span className="onboarding-welcome-feature-icon">
                      <VercelIcon name="translate" size={15} color="#10b981" />
                    </span>
                    <strong className="onboarding-welcome-feature-title">Theme &amp; Language</strong>
                  </div>
                  <p className="onboarding-welcome-feature-desc">
                    Choose Dark, Light, or System themes in English (PH), Filipino / Tagalog, or Bisaya / Cebuano.
                  </p>
                </div>

                <div className="onboarding-welcome-feature">
                  <div className="onboarding-welcome-feature-head">
                    <span className="onboarding-welcome-feature-icon is-amber">
                      <VercelIcon name="shield" size={15} color="#f59e0b" />
                    </span>
                    <strong className="onboarding-welcome-feature-title">Comfort &amp; Data Saver</strong>
                  </div>
                  <p className="onboarding-welcome-feature-desc">
                    Adjust text scaling, 2px high-contrast borders, reduced motion, and low-bandwidth media controls.
                  </p>
                </div>
              </div>

              <div className="onboarding-cta-stack">
                <button
                  type="button"
                  className="onboarding-btn onboarding-btn-primary"
                  onClick={handleNext}
                  style={{ minWidth: '220px', padding: '12px 26px' }}
                >
                  <span>Start Setup</span>
                  <VercelIcon name="arrow_forward" size={16} />
                </button>
                <span className="onboarding-cta-note">
                  {isPreviewMode ? 'Live sandbox · Does not affect signed-in users' : 'Takes under 1 minute · Editable anytime in Profile & Settings'}
                </span>
              </div>
            </div>
          )}

          {/* STEPS 1 TO 6: CLEAN SIDE-BY-SIDE LAYOUT WITH LIVE PREVIEW */}
          {step >= 1 && step <= 6 && (
            <div className="onboarding-step-view">
              <div className="onboarding-section-meta">
                <div key={`meta-${step}`} className={`onboarding-meta-inner anim-${slideDirection}`}>
                  {step === 1 && (
                    <>
                      <span className="onboarding-section-tag">
                        <VercelIcon name="tune" size={13} color="#10b981" />
                        Interface Mode
                      </span>
                      <h2 className="onboarding-section-title" id="onboarding-title">
                        Choose your interface clarity
                      </h2>
                      <p className="onboarding-section-desc">
                        Both modes keep every BBDRTS feature available—Simplified simply uses clearer labels, labeled buttons, and roomier spacing.
                      </p>
                    </>
                  )}

                  {step === 2 && (
                    <>
                      <span className="onboarding-section-tag">
                        <VercelIcon name="visibility" size={13} color="#10b981" />
                        Display Theme
                      </span>
                      <h2 className="onboarding-section-title" id="onboarding-title">
                        Select your display theme
                      </h2>
                      <p className="onboarding-section-desc">
                        Pick Dark, Light, or automatic System sync. You can also toggle anytime from the top header.
                      </p>
                    </>
                  )}

                  {step === 3 && (
                    <>
                      <span className="onboarding-section-tag">
                        <VercelIcon name="translate" size={13} color="#10b981" />
                        Platform Language
                      </span>
                      <h2 className="onboarding-section-title" id="onboarding-title">
                        Choose your platform language
                      </h2>
                      <p className="onboarding-section-desc">
                        Translates navigation, metrics, buttons, and status labels across your workspace. Campaign titles remain in their original language.
                      </p>
                    </>
                  )}

                  {step === 4 && (
                    <>
                      <span className="onboarding-section-tag">
                        <VercelIcon name="text_fields" size={13} color="#10b981" />
                        Typography Scale
                      </span>
                      <h2 className="onboarding-section-title" id="onboarding-title">
                        Adjust interface text size
                      </h2>
                      <p className="onboarding-section-desc">
                        Choose your comfortable baseline reading scale across dashboard cards, tables, and dialogs.
                      </p>
                    </>
                  )}

                  {step === 5 && (
                    <>
                      <span className="onboarding-section-tag">
                        <VercelIcon name="shield" size={13} color="#10b981" />
                        Comfort &amp; Data Controls
                      </span>
                      <h2 className="onboarding-section-title" id="onboarding-title">
                        Fine-tune accessibility &amp; bandwidth
                      </h2>
                      <p className="onboarding-section-desc">
                        Toggle reduced motion, 2px high-contrast borders, or Data Saver mode for low-signal disaster areas.
                      </p>
                    </>
                  )}

                  {step === 6 && (
                    <>
                      <span className="onboarding-section-tag">
                        <VercelIcon name="fact_check" size={13} color="#10b981" />
                        Review &amp; Confirm
                      </span>
                      <h2 className="onboarding-section-title" id="onboarding-title">
                        Review your workspace setup
                      </h2>
                      <p className="onboarding-section-desc">
                        Review your selections, jump back to edit any option, or confirm to apply immediately.
                      </p>
                    </>
                  )}
                </div>
              </div>

              {/* Mobile-only Segmented View Switcher (keeps mobile clean by default, Live Preview on-demand) */}
              <div className="onboarding-mobile-view-switch" role="tablist" aria-label="Setup view">
                <button
                  type="button"
                  role="tab"
                  aria-selected={!mobileShowPreview}
                  className={`onboarding-mobile-switch-btn ${!mobileShowPreview ? 'is-active' : ''}`}
                  onClick={() => setMobileShowPreview(false)}
                >
                  <span className="material-symbols-outlined">tune</span>
                  <span>Options</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mobileShowPreview}
                  className={`onboarding-mobile-switch-btn ${mobileShowPreview ? 'is-active' : ''}`}
                  onClick={() => setMobileShowPreview(true)}
                >
                  <span className="material-symbols-outlined">visibility</span>
                  <span>Live Preview</span>
                </button>
              </div>

              <div className={`onboarding-side-by-side ${mobileShowPreview ? 'is-mobile-preview' : ''}`}>
                {/* Left Column: Clean Option Cards */}
                <div className="onboarding-left-panel">
                  <div key={`panel-${step}`} className={`onboarding-panel-inner anim-${slideDirection}`}>
                    {step === 1 && (
                      <>
                        <div
                          className={`onboarding-card-select ${prefs.experienceMode === 'standard' ? 'is-selected' : ''}`}
                          onClick={() => setPrefs((prev) => ({ ...prev, experienceMode: 'standard' }))}
                          onKeyDown={(e) => handleOptionKeyDown(e, () => setPrefs((prev) => ({ ...prev, experienceMode: 'standard' })))}
                          role="radio"
                          aria-checked={prefs.experienceMode === 'standard'}
                          tabIndex={0}
                        >
                          <div className="onboarding-card-top">
                            <div className="onboarding-card-header-left">
                              <div className="onboarding-card-icon-wrap">
                                <span className="material-symbols-outlined">dashboard</span>
                              </div>
                              <h4 className="onboarding-card-title">Standard Mode</h4>
                              <span className="onboarding-card-badge">DEFAULT</span>
                            </div>
                            <div className="onboarding-radio-dot">
                              {prefs.experienceMode === 'standard' && <div className="onboarding-radio-inner-dot" />}
                            </div>
                          </div>
                          <p className="onboarding-card-desc">
                            Full operational density, technical audit hashes, compact icon actions, and 3-column campaign grids.
                          </p>
                        </div>

                        <div
                          className={`onboarding-card-select ${prefs.experienceMode === 'simplified' ? 'is-selected' : ''}`}
                          onClick={() => setPrefs((prev) => ({ ...prev, experienceMode: 'simplified' }))}
                          onKeyDown={(e) => handleOptionKeyDown(e, () => setPrefs((prev) => ({ ...prev, experienceMode: 'simplified' })))}
                          role="radio"
                          aria-checked={prefs.experienceMode === 'simplified'}
                          tabIndex={0}
                        >
                          <div className="onboarding-card-top">
                            <div className="onboarding-card-header-left">
                              <div className="onboarding-card-icon-wrap">
                                <span className="material-symbols-outlined">volunteer_activism</span>
                              </div>
                              <h4 className="onboarding-card-title">Simplified Mode</h4>
                              <span className="onboarding-card-badge neutral">USER-FRIENDLY</span>
                            </div>
                            <div className="onboarding-radio-dot">
                              {prefs.experienceMode === 'simplified' && <div className="onboarding-radio-inner-dot" />}
                            </div>
                          </div>
                          <p className="onboarding-card-desc">
                            Keeps every tool &amp; tab intact, with plain-language labels, clearly labeled buttons, and roomier spacing.
                          </p>
                        </div>

                        <div className="onboarding-mode-diff-box is-compact">
                          <div className="onboarding-diff-header">
                            <span>What changes in {prefs.experienceMode === 'standard' ? 'Standard Mode' : 'Simplified Mode'}</span>
                          </div>
                          <ul className="onboarding-diff-checklist">
                            {(prefs.experienceMode === 'standard'
                              ? [
                                  'Compact multi-column layout & technical audit hashes',
                                  'Compact icon shortcuts on featured campaign rows',
                                  'All navigation tabs, radar, and ledger tools visible'
                                ]
                              : [
                                  'All features kept—zero hidden tabs or removed actions',
                                  'Plain-language labels & full text on action buttons',
                                  'Roomier 2-column cards & calmer visual hierarchy'
                                ]
                            ).map((item) => (
                              <li key={item}>
                                <span className="material-symbols-outlined onboarding-diff-check">check</span>
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </>
                    )}

                    {step === 2 && (
                      <>
                        {[
                          {
                            id: 'dark',
                            icon: 'dark_mode',
                            title: 'Dark Theme',
                            badge: 'RECOMMENDED',
                            badgeClass: '',
                            desc: 'Deep obsidian surfaces with crisp contrast for low-glare reading.'
                          },
                          {
                            id: 'light',
                            icon: 'light_mode',
                            title: 'Light Theme',
                            badge: 'DAYTIME',
                            badgeClass: 'neutral',
                            desc: 'Clean bright canvas optimized for sunlit and office environments.'
                          },
                          {
                            id: 'system',
                            icon: 'desktop_windows',
                            title: 'System Preference',
                            badge: 'AUTOMATIC',
                            badgeClass: 'neutral',
                            desc: 'Automatically follows your Windows or macOS appearance setting.'
                          }
                        ].map((opt) => (
                          <div
                            key={opt.id}
                            className={`onboarding-card-select ${prefs.themePreference === opt.id ? 'is-selected' : ''}`}
                            onClick={() => setPrefs((prev) => ({ ...prev, themePreference: opt.id }))}
                            onKeyDown={(e) => handleOptionKeyDown(e, () => setPrefs((prev) => ({ ...prev, themePreference: opt.id })))}
                            role="radio"
                            aria-checked={prefs.themePreference === opt.id}
                            tabIndex={0}
                          >
                            <div className="onboarding-card-top">
                              <div className="onboarding-card-header-left">
                                <div className="onboarding-card-icon-wrap">
                                  <span className="material-symbols-outlined">{opt.icon}</span>
                                </div>
                                <h4 className="onboarding-card-title">{opt.title}</h4>
                                <span className={`onboarding-card-badge ${opt.badgeClass}`}>{opt.badge}</span>
                              </div>
                              <div className="onboarding-radio-dot">
                                {prefs.themePreference === opt.id && <div className="onboarding-radio-inner-dot" />}
                              </div>
                            </div>
                            <p className="onboarding-card-desc">{opt.desc}</p>
                          </div>
                        ))}
                      </>
                    )}

                    {step === 3 && (
                      <>
                        {[
                          {
                            id: 'en',
                            icon: 'language',
                            title: 'English (Philippines)',
                            badge: 'DEFAULT',
                            badgeClass: '',
                            desc: 'Standard Philippine relief navigation, metrics, and receipt labels.'
                          },
                          {
                            id: 'fil',
                            icon: 'translate',
                            title: 'Filipino / Tagalog',
                            badge: 'TAGALOG',
                            badgeClass: 'neutral',
                            desc: 'Localized Tagalog dashboard labels, filters, buttons, and guidance.'
                          },
                          {
                            id: 'ceb',
                            icon: 'g_translate',
                            title: 'Cebuano / Bisaya',
                            badge: 'BISAYA',
                            badgeClass: 'neutral',
                            desc: 'Localized Bisaya dashboard labels for Visayas and Mindanao users.'
                          }
                        ].map((opt) => (
                          <div
                            key={opt.id}
                            className={`onboarding-card-select ${prefs.language === opt.id ? 'is-selected' : ''}`}
                            onClick={() => setPrefs((prev) => ({ ...prev, language: opt.id }))}
                            onKeyDown={(e) => handleOptionKeyDown(e, () => setPrefs((prev) => ({ ...prev, language: opt.id })))}
                            role="radio"
                            aria-checked={prefs.language === opt.id}
                            tabIndex={0}
                          >
                            <div className="onboarding-card-top">
                              <div className="onboarding-card-header-left">
                                <div className="onboarding-card-icon-wrap">
                                  <span className="material-symbols-outlined">{opt.icon}</span>
                                </div>
                                <h4 className="onboarding-card-title">{opt.title}</h4>
                                <span className={`onboarding-card-badge ${opt.badgeClass}`}>{opt.badge}</span>
                              </div>
                              <div className="onboarding-radio-dot">
                                {prefs.language === opt.id && <div className="onboarding-radio-inner-dot" />}
                              </div>
                            </div>
                            <p className="onboarding-card-desc">{opt.desc}</p>
                          </div>
                        ))}
                        <div className="onboarding-inline-note">
                          <span className="material-symbols-outlined">info</span>
                          <span>Campaign titles, NGO names, and blockchain hashes stay in their original text.</span>
                        </div>
                      </>
                    )}

                    {step === 4 && (
                      <>
                        {[
                          {
                            id: 'compact',
                            icon: 'format_size',
                            title: 'Compact (14.5px)',
                            badge: 'COMPACT',
                            badgeClass: 'neutral',
                            desc: 'Fits more campaign rows and ledger entries on screen at once.'
                          },
                          {
                            id: 'comfortable',
                            icon: 'text_fields',
                            title: 'Standard (16px)',
                            badge: 'RECOMMENDED',
                            badgeClass: '',
                            desc: 'Balanced default reading scale across desktops, laptops, and tablets.'
                          },
                          {
                            id: 'large',
                            icon: 'zoom_in',
                            title: 'Large & Legible (17.5px)',
                            badge: 'LARGE',
                            badgeClass: 'neutral',
                            desc: 'Larger headings, prominent numbers, and easier everyday readability.'
                          }
                        ].map((opt) => (
                          <div
                            key={opt.id}
                            className={`onboarding-card-select ${prefs.textSize === opt.id ? 'is-selected' : ''}`}
                            onClick={() => setPrefs((prev) => ({ ...prev, textSize: opt.id }))}
                            onKeyDown={(e) => handleOptionKeyDown(e, () => setPrefs((prev) => ({ ...prev, textSize: opt.id })))}
                            role="radio"
                            aria-checked={prefs.textSize === opt.id}
                            tabIndex={0}
                          >
                            <div className="onboarding-card-top">
                              <div className="onboarding-card-header-left">
                                <div className="onboarding-card-icon-wrap">
                                  <span className="material-symbols-outlined">{opt.icon}</span>
                                </div>
                                <h4 className="onboarding-card-title">{opt.title}</h4>
                                <span className={`onboarding-card-badge ${opt.badgeClass}`}>{opt.badge}</span>
                              </div>
                              <div className="onboarding-radio-dot">
                                {prefs.textSize === opt.id && <div className="onboarding-radio-inner-dot" />}
                              </div>
                            </div>
                            <p className="onboarding-card-desc">{opt.desc}</p>
                          </div>
                        ))}
                      </>
                    )}

                    {step === 5 && (
                      <>
                        <div
                          className="onboarding-toggle-card"
                          onClick={() => setPrefs((p) => ({ ...p, reducedMotion: !p.reducedMotion }))}
                          onKeyDown={(e) => handleOptionKeyDown(e, () => setPrefs((p) => ({ ...p, reducedMotion: !p.reducedMotion })))}
                          role="switch"
                          aria-checked={prefs.reducedMotion}
                          tabIndex={0}
                        >
                          <div className="onboarding-toggle-info">
                            <div className="onboarding-toggle-icon">
                              <span className="material-symbols-outlined">motion_photos_off</span>
                            </div>
                            <div>
                              <h5 className="onboarding-toggle-title">Reduced Motion</h5>
                              <p className="onboarding-toggle-desc">
                                Minimizes hover transitions, map zoom motion, and pulsing beacons.
                              </p>
                            </div>
                          </div>
                          <div className={`onboarding-switch ${prefs.reducedMotion ? 'is-on' : ''}`}>
                            <div className="onboarding-switch-knob" />
                          </div>
                        </div>

                        <div
                          className="onboarding-toggle-card"
                          onClick={() => setPrefs((p) => ({ ...p, highContrast: !p.highContrast }))}
                          onKeyDown={(e) => handleOptionKeyDown(e, () => setPrefs((p) => ({ ...p, highContrast: !p.highContrast })))}
                          role="switch"
                          aria-checked={prefs.highContrast}
                          tabIndex={0}
                        >
                          <div className="onboarding-toggle-info">
                            <div className="onboarding-toggle-icon">
                              <span className="material-symbols-outlined">contrast</span>
                            </div>
                            <div>
                              <h5 className="onboarding-toggle-title">High Contrast</h5>
                              <p className="onboarding-toggle-desc">
                                Enforces crisp 2px borders and high-contrast edges across cards and panels.
                              </p>
                            </div>
                          </div>
                          <div className={`onboarding-switch ${prefs.highContrast ? 'is-on' : ''}`}>
                            <div className="onboarding-switch-knob" />
                          </div>
                        </div>

                        <div
                          className="onboarding-toggle-card"
                          onClick={() => setPrefs((p) => ({ ...p, lowBandwidthMode: !p.lowBandwidthMode }))}
                          onKeyDown={(e) => handleOptionKeyDown(e, () => setPrefs((p) => ({ ...p, lowBandwidthMode: !p.lowBandwidthMode })))}
                          role="switch"
                          aria-checked={prefs.lowBandwidthMode}
                          tabIndex={0}
                        >
                          <div className="onboarding-toggle-info">
                            <div className="onboarding-toggle-icon">
                              <span className="material-symbols-outlined">signal_cellular_alt</span>
                            </div>
                            <div>
                              <h5 className="onboarding-toggle-title">Data Saver</h5>
                              <p className="onboarding-toggle-desc">
                                Defers campaign photos until tapped and switches Relief Radar to lightweight vector mode.
                              </p>
                            </div>
                          </div>
                          <div className={`onboarding-switch ${prefs.lowBandwidthMode ? 'is-on' : ''}`}>
                            <div className="onboarding-switch-knob" />
                          </div>
                        </div>
                      </>
                    )}

                    {step === 6 && (
                      <div className="onboarding-summary-list">
                        {[
                          {
                            key: 'Interface Mode',
                            val: prefs.experienceMode === 'standard'
                              ? 'Standard (Full Telemetry)'
                              : 'Simplified (All Features · User-Friendly)',
                            target: 1
                          },
                          {
                            key: 'Display Theme',
                            val: themeLabelMap[prefs.themePreference] || 'Dark',
                            target: 2
                          },
                          {
                            key: 'Platform Language',
                            val: languageLabels[prefs.language]?.name || 'English (Philippines)',
                            target: 3
                          },
                          {
                            key: 'Typography Scale',
                            val: `${textSizeLabelMap[prefs.textSize] || 'Standard'} Scale`,
                            target: 4
                          },
                          {
                            key: 'Comfort & Data',
                            val: activeComfortControls.length > 0 ? activeComfortControls.join(' · ') : 'Default',
                            target: 5
                          }
                        ].map((row) => (
                          <div className="onboarding-summary-item" key={row.key}>
                            <div className="onboarding-summary-stack">
                              <span className="onboarding-summary-key">{row.key}</span>
                              <span className="onboarding-summary-val">{row.val}</span>
                            </div>
                            <button
                              type="button"
                              className="onboarding-summary-edit-btn"
                              onClick={() => {
                                setSlideDirection('prev');
                                setMobileShowPreview(false);
                                setStep(row.target);
                              }}
                            >
                              Edit
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Column: Live Interactive Preview */}
                <div className="onboarding-right-panel">
                  {renderLivePreview()}
                </div>
              </div>
            </div>
          )}

          {/* SCREEN 7: COMPLETION */}
          {step === 7 && (
            <div className="onboarding-complete-view">
              <div className="onboarding-complete-ring">
                <VercelIcon name="check" size={30} color="#10b981" />
              </div>

              <h2 className="onboarding-complete-title" id="onboarding-title">
                Your workspace is ready, {displayName}
              </h2>
              <p className="onboarding-complete-sub">
                {isPreviewMode
                  ? 'Your setup preview is complete. Jump back to adjust any option or close this preview.'
                  : 'Your workspace preferences are ready to apply. You can change any of these anytime under Profile & Settings.'}
              </p>

              <div className="onboarding-complete-summary">
                <div className="onboarding-complete-summary-grid">
                  <div className="onboarding-complete-cell">
                    <span className="onboarding-complete-cell-label">
                      <VercelIcon name="tune" size={13} color="#10b981" />
                      <span>Layout</span>
                    </span>
                    <span className="onboarding-complete-cell-val">
                      {prefs.experienceMode === 'standard' ? 'Standard Mode' : 'Simplified Mode'}
                    </span>
                  </div>

                  <div className="onboarding-complete-cell">
                    <span className="onboarding-complete-cell-label">
                      <VercelIcon name="visibility" size={13} color="#10b981" />
                      <span>Theme</span>
                    </span>
                    <span className="onboarding-complete-cell-val">
                      {themeLabelMap[prefs.themePreference] || 'Dark'}
                    </span>
                  </div>

                  <div className="onboarding-complete-cell">
                    <span className="onboarding-complete-cell-label">
                      <VercelIcon name="translate" size={13} color="#10b981" />
                      <span>Language</span>
                    </span>
                    <span className="onboarding-complete-cell-val">
                      {languageLabels[prefs.language]?.name || 'English (Philippines)'}
                    </span>
                  </div>

                  <div className="onboarding-complete-cell">
                    <span className="onboarding-complete-cell-label">
                      <VercelIcon name="text_fields" size={13} color="#10b981" />
                      <span>Text Size</span>
                    </span>
                    <span className="onboarding-complete-cell-val">
                      {textSizeLabelMap[prefs.textSize] || 'Standard'}
                    </span>
                  </div>
                </div>

                <div className="onboarding-complete-comfort-bar">
                  <span className="onboarding-complete-cell-label">
                    <VercelIcon
                      name="shield"
                      size={13}
                      color={activeComfortControls.length > 0 ? '#f59e0b' : '#10b981'}
                    />
                    <span>Comfort &amp; Data</span>
                  </span>
                  <span className="onboarding-complete-cell-val" style={{ fontSize: '0.8rem' }}>
                    {activeComfortControls.length > 0
                      ? activeComfortControls.join(' · ')
                      : 'Default motion, contrast & full media'}
                  </span>
                </div>
              </div>

              {saveError && (
                <div style={{ color: '#f87171', fontSize: '0.78rem', marginBottom: '12px' }}>
                  {saveError}
                </div>
              )}

              <div className="onboarding-complete-actions">
                <button
                  type="button"
                  className="onboarding-btn onboarding-btn-secondary"
                  onClick={() => {
                    setSlideDirection('prev');
                    setStep(6);
                  }}
                  disabled={saving}
                  style={{ padding: '11px 18px' }}
                >
                  <VercelIcon name="arrow_back" size={15} />
                  <span>Review Settings</span>
                </button>

                <button
                  type="button"
                  className="onboarding-btn onboarding-btn-primary"
                  onClick={handleFinish}
                  disabled={saving}
                  style={{ minWidth: '220px', padding: '11px 24px', opacity: saving ? 0.75 : 1 }}
                >
                  <span>
                    {saving
                      ? 'Saving Preferences...'
                      : isPreviewMode
                        ? 'Done Previewing'
                        : isOrgUser
                          ? 'Open NGO Dashboard'
                          : 'Open Donor Dashboard'}
                  </span>
                  <VercelIcon name="arrow_forward" size={16} />
                </button>
              </div>
            </div>
          )}
        </main>

        {/* Footer Navigation Bar */}
        {step > 0 && step < 7 && (
          <footer className="onboarding-footer">
            <button type="button" className="onboarding-btn onboarding-btn-secondary" onClick={handleBack}>
              <VercelIcon name="arrow_back" size={16} />
              <span>Back</span>
            </button>

            <div className="onboarding-footer-dots" aria-label="Setup progress">
              {[1, 2, 3, 4, 5].map((dot) => (
                <button
                  key={dot}
                  type="button"
                  className={`onboarding-footer-dot ${
                    dot === step ? 'is-active' : dot < step || step === 6 ? 'is-done' : ''
                  }`}
                  onClick={() => {
                    if (dot !== step) {
                      setSlideDirection(dot > step ? 'next' : 'prev');
                      setMobileShowPreview(false);
                      setStep(dot);
                    }
                  }}
                  title={`Go to step ${dot}`}
                  aria-label={`Step ${dot}`}
                />
              ))}
            </div>

            <button type="button" className="onboarding-btn onboarding-btn-primary" onClick={handleNext}>
              <span>{step === 6 ? 'Confirm & Finalize' : 'Continue'}</span>
              <VercelIcon name="arrow_forward" size={16} />
            </button>
          </footer>
        )}
      </div>
    </div>
  );
}
