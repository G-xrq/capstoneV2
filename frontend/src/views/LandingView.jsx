import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import CampaignCard, {
  getCampaignCoverData,
  getCampaignCategoryInfo,
  getCampaignAuditDetails,
  getCampaignTags,
  formatCampaignTitle,
  getOrgDisplayName,
  progressPct
} from '../components/CampaignCard';
import CampaignSkeletonCard from '../components/CampaignSkeletonCard';
import LiveCounter from '../components/LiveCounter';
import DisasterRadarHeatmap from '../components/DisasterRadarHeatmap';
import { contractAddress } from '../contractConfig';
import { API_URL } from '../config';
import { useRealtimeSync } from '../hooks/useRealtimeSync';
import { getPaginationItems } from '../utils/pagination';
import { getSearchShortcutLabel } from '../utils/keyboardShortcuts';
import GeistSelect, { GeistMultiSelect } from '../components/GeistSelect';
import './DashboardOverview.css';
import './LandingView.css';

// ── Curated Fallback Slides Matching Live BBDRTS Database Campaigns ──
const HERO_FALLBACK_CAMPAIGNS = [
  {
    id: 1,
    title: 'Typhoon Kristine Emergency Relief & Food Packs',
    orgName: 'Philippine Red Cross - Southern Leyte',
    category: 'TYPHOON',
    locationRegion: 'Magsaysay Avenue, Naga City, Camarines Sur, Philippines',
    description: 'Immediate emergency financial assistance and clean drinking water distribution for typhoon victims in Leyte & Bicol.',
    currentAmountPhp: 399517,
    targetAmountPhp: 2550000,
    disbursementStatus: 'FUNDRAISING'
  },
  {
    id: 6,
    title: 'Tagnipa Flood Relief & Community Recovery Campaign',
    orgName: 'Philippine Red Cross',
    category: 'DR',
    locationRegion: 'C. Laraga Street, Tagnipa, Maasin City, Southern Leyte, Philippines',
    description: 'Emergency disaster response, relief distribution, and rehabilitation operation.',
    currentAmountPhp: 201500,
    targetAmountPhp: 340000,
    disbursementStatus: 'FUNDRAISING'
  },
  {
    id: 2,
    title: 'Flash Flood Rescue & Medical Aid Ops',
    orgName: 'Caritas Philippines (NASSA)',
    category: 'FLOOD',
    locationRegion: 'Southern Leyte Coastal Municipalities',
    description: 'Providing direct medical assistance, sanitation kits, and emergency shelter kits for flooded barangays.',
    currentAmountPhp: 204000,
    targetAmountPhp: 1700000,
    disbursementStatus: 'FUNDRAISING'
  },
  {
    id: 9,
    title: 'Sogod Community Emergency Relief Campaign',
    orgName: 'ReliefLink PH',
    category: 'DR',
    locationRegion: 'Maharlika Highway, Sogod, Southern Leyte, Philippines',
    description: 'Emergency disaster response, relief distribution, and rehabilitation operation.',
    currentAmountPhp: 168830,
    targetAmountPhp: 306000,
    disbursementStatus: 'FUNDRAISING'
  },
  {
    id: 90009,
    title: 'Yolanda (Haiyan) Emergency Relief and Recovery – Tacloban',
    orgName: 'ReliefLink PH',
    category: 'DR',
    locationRegion: 'Magsaysay Boulevard, Tacloban City, Leyte, Philippines',
    description: 'Emergency food distribution, clean drinking water, medical aid, and temporary shelter for affected families.',
    currentAmountPhp: 9000,
    targetAmountPhp: 4999700,
    disbursementStatus: 'FUNDRAISING'
  }
];

const formatShortLocation = (rawLoc) => {
  if (!rawLoc || typeof rawLoc !== 'string') return 'Southern Leyte, PH';
  const cleaned = rawLoc
    .replace(/\([^)]*\)/g, '')
    .replace(/,\s*\d{4}/g, '')
    .replace(/,\s*Philippines/i, '')
    .split(',')
    .map(p => p.trim())
    .filter(Boolean);
  if (cleaned.length >= 2) return cleaned.slice(-2).join(', ');
  return cleaned[0] || 'Southern Leyte, PH';
};

const FLOW_STEPS = ['donate', 'verify', 'record', 'track'];
const SIM_PAYMENT_RAILS = [
  { id: 'gcash', label: 'GCash', code: 'GC', refNo: 'GC-94821', accent: '#38bdf8' },
  { id: 'maya', label: 'Maya', code: 'MY', refNo: 'MY-58204', accent: '#34d399' },
  { id: 'bank', label: 'Bank', code: 'BK', refNo: 'BK-71409', accent: '#a78bfa' },
  { id: 'card', label: 'Card', code: 'CD', refNo: 'CD-39162', accent: '#fbbf24' }
];
// Adjacent-only 3-stop glide paths so the rail glider & SVG carousel slide smoothly slot-by-slot (never teleporting)
const SIM_RAIL_GLIDE_PATHS = [
  [2, 1, 0], // Bank -> Maya -> GCash
  [3, 2, 1], // Card -> Bank -> Maya
  [0, 1, 2], // GCash -> Maya -> Bank
  [1, 2, 3]  // Maya -> Bank -> Card
];
const SIM_DONATION_PHP = 5000;
const SIM_STAGE_MS = 3800;
const SIM_TOTAL_MS = SIM_STAGE_MS * FLOW_STEPS.length;

const easeInOutCubic = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

const SIM_STAGE_HEADLINES = {
  donate: 'STEP 1 OF 4 · MULTI-RAIL PHP DONATION',
  verify: 'STEP 2 OF 4 · AI OCR & NGO CHECK',
  record: 'STEP 3 OF 4 · GASLESS SEPOLIA PROOF',
  track: 'STEP 4 OF 4 · LIVE PUBLIC AUDIT'
};

const SIM_STEP_STORY = {
  donate: 'Give in Pesos via GCash, Maya, Bank, or Card—no wallet needed.',
  verify: 'AI OCR checks your receipt reference & SEC-accredited NGO.',
  record: 'Gasless relayer anchors an immutable proof on Sepolia.',
  track: 'Totals update live with GPS & face-blurred delivery proof.'
};

const makeRandomShortHash = () => {
  const hex = '0123456789abcdef';
  let a = '';
  let b = '';
  for (let i = 0; i < 4; i++) {
    a += hex[Math.floor(Math.random() * 16)];
    b += hex[Math.floor(Math.random() * 16)];
  }
  return `0x${a}...${b}`;
};

const getHeroStepDetails = (step, camp, raisedPhp, targetPhp, pct, simCtx = null) => {
  const orgName = getOrgDisplayName(camp?.orgAddress, camp?.orgName, camp?.id);
  const shortLoc = formatShortLocation(camp?.locationRegion || camp?.location_region);
  const isSimLive = Boolean(simCtx && simCtx.isActive);
  const isPending = Boolean(isSimLive && !simCtx.subDone);

  switch (step) {
    case 'donate': {
      const railLabel = simCtx?.rail?.label || 'GCash';
      const railLocked = Boolean(simCtx?.railLocked);
      return {
        title: 'Multi-Rail Donation',
        stage: 'Step 1',
        status: isSimLive
          ? (isPending ? (railLocked ? `Sending via ${railLabel}...` : 'Choosing Rail...') : `${railLabel} Received`)
          : 'Received',
        isPending,
        field1Label: 'Payment Rails',
        field1Value: 'GCash · Maya · Bank · Card',
        field2Label: 'Recipient NGO',
        field2Value: orgName,
        isLedgerLink: false
      };
    }
    case 'verify':
      return {
        title: 'AI Receipt Check',
        stage: 'Step 2',
        status: isSimLive ? (isPending ? 'Scanning OCR...' : '99.8% Verified') : 'Verified',
        isPending,
        field1Label: 'Verification',
        field1Value: 'AI OCR Receipt & Ref No.',
        field2Label: 'Escrow Rule',
        field2Value: 'Checked Before Release',
        isLedgerLink: false
      };
    case 'track':
      return {
        title: 'Relief Progress',
        stage: 'Step 4',
        status: isSimLive
          ? (isPending ? 'Syncing Proof...' : 'Audited Live')
          : ((camp?.disbursementStatus === 'DISBURSED' || camp?.disbursementStatus === 'COMPLETED')
              ? 'Disbursed'
              : (camp?.disbursementStatus === 'PARTIALLY_DISBURSED' ? 'Partially Disbursed' : 'Live')),
        isPending,
        field1Label: 'Location',
        field1Value: shortLoc,
        field2Label: 'Raised so far',
        field2Value: `₱${raisedPhp.toLocaleString()} (${pct}%)`,
        isLedgerLink: false
      };
    case 'record':
    default:
      return {
        title: 'Blockchain Record',
        stage: 'Step 3',
        status: isSimLive ? (isPending ? 'Anchoring...' : 'Confirmed') : 'Confirmed',
        isPending,
        field1Label: 'Transaction Hash',
        field1Value: isSimLive && isPending && simCtx.scrambleHash ? simCtx.scrambleHash : '0x8f32...c41e',
        field2Label: 'Network Ledger',
        field2Value: 'Sepolia Public Ledger',
        isLedgerLink: !(isSimLive && isPending)
      };
  }
};

const HERO_SLIDE_INTERVAL_MS = 6500;
const HERO_SLIDE_ANIM_MS = 420;

const getValidHeroPool = (rawList) => {
  const filtered = Array.isArray(rawList)
    ? rawList.filter((c) => {
        if (!c || !c.title) return false;
        if (/testing/i.test(c.title)) return false;
        const tgtPhp =
          parseFloat(c.targetAmountPhp || c.target_amount_php || 0) ||
          parseFloat(c.targetAmount || 0) * 170000;
        return tgtPhp >= 1000;
      })
    : [];
  return filtered.length > 0 ? filtered : HERO_FALLBACK_CAMPAIGNS;
};

const shuffleCampaigns = (pool, avoidFirstId = null) => {
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  if (avoidFirstId != null && copy.length > 1 && Number(copy[0]?.id) === Number(avoidFirstId)) {
    const swapIdx = 1 + Math.floor(Math.random() * (copy.length - 1));
    [copy[0], copy[swapIdx]] = [copy[swapIdx], copy[0]];
  }
  return copy;
};

const computeNextHeroState = (prev, dir, pool) => {
  if (!pool || pool.length <= 1) return prev;
  const curr = prev.queue[prev.cursor] || pool[0];
  const exiting = curr ? { camp: curr, seq: prev.seq, direction: dir } : null;

  if (dir === 'prev') {
    if (prev.cursor > 0) {
      return {
        ...prev,
        cursor: prev.cursor - 1,
        direction: 'prev',
        seq: prev.seq + 1,
        exiting
      };
    }
    const candidates = pool.filter((c) => Number(c.id) !== Number(curr?.id));
    const randomPrev =
      shuffleCampaigns(candidates.length > 0 ? candidates : pool)[0] || curr;
    return {
      queue: [randomPrev, ...prev.queue].slice(0, 45),
      cursor: 0,
      direction: 'prev',
      seq: prev.seq + 1,
      exiting
    };
  }

  if (prev.cursor + 1 < prev.queue.length) {
    return {
      ...prev,
      cursor: prev.cursor + 1,
      direction: 'next',
      seq: prev.seq + 1,
      exiting
    };
  }

  const keepBack = prev.queue.slice(Math.max(0, prev.cursor - 15), prev.cursor + 1);
  const nextBatch = shuffleCampaigns(pool, curr?.id);
  return {
    queue: [...keepBack, ...nextBatch],
    cursor: keepBack.length,
    direction: 'next',
    seq: prev.seq + 1,
    exiting
  };
};

const computeHeroCampaignDisplay = (camp) => {
  const cover = getCampaignCoverData(camp);
  const rawImg = cover?.imageUrl || '/hero_relief_command.jpg';
  const imageUrl = rawImg.startsWith('/uploads') ? `${API_URL}${rawImg}` : rawImg;
  const cat = getCampaignCategoryInfo(camp);
  const orgName = getOrgDisplayName(camp?.orgAddress, camp?.orgName, camp?.id);

  const rb = camp?.railBreakdown;
  const rbPhp = rb
    ? Math.round((rb.gcash?.php || 0) + (rb.maya?.php || 0) + (rb.bank?.php || 0) + (rb.eth?.php || 0))
    : 0;
  const raisedPhp = Math.round(
    rbPhp > 0
      ? rbPhp
      : parseFloat(camp?.currentAmountPhp || camp?.current_amount_php || 0) ||
          Math.round(parseFloat(camp?.currentAmount || 0) * 170000)
  );
  const targetPhp = Math.round(
    parseFloat(camp?.targetAmountPhp || camp?.target_amount_php || 0) ||
      Math.round(parseFloat(camp?.targetAmount || 0) * 170000)
  );
  const pct =
    targetPhp > 0 && raisedPhp > 0
      ? raisedPhp >= targetPhp
        ? '100'
        : progressPct(raisedPhp, targetPhp)
      : progressPct(camp?.currentAmount || raisedPhp, camp?.targetAmount || targetPhp);

  return {
    imageUrl,
    categoryLabel: cat.label,
    orgName,
    raisedPhp,
    targetPhp,
    pct
  };
};

function HeroCampaignTextPane({ camp, categoryLabel, orgName, ngoState = 'idle' }) {
  return (
    <>
      <div className="bdr-campaign-badge-row">
        <span className="bdr-campaign-pill">{categoryLabel}</span>
        <span
          className={`bdr-campaign-network-tag ${ngoState !== 'idle' ? `is-ngo-${ngoState}` : ''}`}
          title={orgName}
        >
          {ngoState === 'checking' && <span className="bdr-ngo-scan-dot" aria-hidden="true" />}
          {ngoState === 'verified' && (
            <svg width="10" height="10" viewBox="0 0 16 16" fill="none" className="bdr-ngo-check-svg" aria-hidden="true">
              <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.6" />
              <path d="M5 8.2L7 10.2L11.2 5.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
          <span className="bdr-campaign-network-name">{orgName}</span>
        </span>
      </div>
      <h3 className="bdr-campaign-title" title={camp?.title}>{camp?.title}</h3>
      <p className="bdr-campaign-desc">{camp?.description || 'Verified disaster response and community relief operation.'}</p>
    </>
  );
}

function HeroMetricRow({ metrics, simBonusPhp = 0 }) {
  return (
    <>
      <span className={`bdr-campaign-amount ${simBonusPhp > 0 ? 'is-amount-boosted' : ''}`}>
        ₱{metrics.raisedPhp.toLocaleString()}{' '}
        <span className="bdr-campaign-target">/ ₱{metrics.targetPhp.toLocaleString()}</span>
        {simBonusPhp > 0 && (
          <span className="bdr-campaign-sim-delta">+₱{simBonusPhp.toLocaleString()}</span>
        )}
      </span>
      <span className={`bdr-campaign-pct ${simBonusPhp > 0 ? 'is-sim-boosted' : ''}`}>{metrics.pct}%</span>
    </>
  );
}

function useSmoothCounter(targetValue, durationMs = 950) {
  const safeTarget = Number.isFinite(Number(targetValue)) ? Math.round(Number(targetValue)) : 0;
  const [displayValue, setDisplayValue] = useState(safeTarget);
  const [isBumping, setIsBumping] = useState(false);
  const prevTargetRef = useRef(safeTarget);
  const displayRef = useRef(safeTarget);

  useEffect(() => {
    const startVal = displayRef.current;
    const endVal = safeTarget;
    if (startVal === endVal) return;

    const didIncrease = endVal > prevTargetRef.current && prevTargetRef.current > 0;
    prevTargetRef.current = endVal;
    if (didIncrease) setIsBumping(true);

    let rafId = null;
    const startTime = performance.now();
    const tick = (now) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextVal = Math.round(startVal + (endVal - startVal) * eased);
      displayRef.current = nextVal;
      setDisplayValue(nextVal);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        displayRef.current = endVal;
        setDisplayValue(endVal);
      }
    };
    rafId = requestAnimationFrame(tick);

    const bumpTimer = didIncrease ? setTimeout(() => setIsBumping(false), 1200) : null;
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (bumpTimer) clearTimeout(bumpTimer);
    };
  }, [safeTarget, durationMs]);

  return { value: displayValue, isBumping };
}

export default function LandingView({
  onConnect,
  onSignIn,
  onSignUp,
  contract,
  onOpenNgoProfile,
  onOpenNgoDirectory,
  theme
}) {
  const [activeFlowStep, setActiveFlowStep] = useState('record');
  const [simState, setSimState] = useState('idle'); // 'idle' | 'playing' | 'paused' | 'complete'
  const [simStepIdx, setSimStepIdx] = useState(0);
  const [simMicroPhase, setSimMicroPhase] = useState(0); // 0: in-flight | 1: processing | 2: verified/locked
  const [simCredited, setSimCredited] = useState(false);
  const [simCreditAmount, setSimCreditAmount] = useState(0);
  const [simScrambleHash, setSimScrambleHash] = useState('0x8f32...c41e');
  const [simRunId, setSimRunId] = useState(0);
  const [simRailIdx, setSimRailIdx] = useState(0);
  const [simRailCursorIdx, setSimRailCursorIdx] = useState(0);
  const [simRailLocked, setSimRailLocked] = useState(false);
  const [simRailCollapsed, setSimRailCollapsed] = useState(false);
  const [simExiting, setSimExiting] = useState(false);

  // Unified 60fps requestAnimationFrame SVG Path Physics Refs (zero SMIL clock bugs; freezes accurately mid-flight on pause)
  const simClockMsRef = useRef(0);
  const simLastStageRef = useRef(-1);
  const simLastMicroRef = useRef(-1);
  const simCreditedRef = useRef(false);
  const simRailIdxRef = useRef(0);
  const simRailRunSeqRef = useRef(0);
  const simRailLockedRef = useRef(false);
  const simRailCollapsedRef = useRef(false);
  const simRailLastStepRef = useRef(-1);
  const pathDonateRef = useRef(null);
  const pathH1Ref = useRef(null);
  const pathH2Ref = useRef(null);
  const pathRecordRef = useRef(null);
  const pathRecordDropRef = useRef(null);
  const pathH3Ref = useRef(null);
  const pathTrackRef = useRef(null);
  const trailDonateRef = useRef(null);
  const trailH1Ref = useRef(null);
  const trailH2Ref = useRef(null);
  const trailRecordRef = useRef(null);
  const trailRecordDropRef = useRef(null);
  const trailH3Ref = useRef(null);
  const trailTrackRef = useRef(null);
  const packetGroupRef = useRef(null);
  const payloadPillRef = useRef(null);
  const payloadPillTextRef = useRef(null);
  const tileBarRefs = useRef([null, null, null, null]);
  const tiltStageRef = useRef(null);
  const visualizerRef = useRef(null);
  const tiltStateRef = useRef({
    currX: 0,
    currY: 0,
    targetX: 0,
    targetY: 0,
    active: false,
    rafId: null
  });

  const [currentPage, setCurrentPage] = useState(1);
  const runTiltLoop = useCallback(function runTiltLoop() {
    const el = visualizerRef.current;
    const st = tiltStateRef.current;
    if (!el) {
      st.rafId = null;
      return;
    }

    const ease = st.active ? 0.16 : 0.22;
    st.currX += (st.targetX - st.currX) * ease;
    st.currY += (st.targetY - st.currY) * ease;

    if (!st.active && Math.abs(st.currX) < 0.02 && Math.abs(st.currY) < 0.02) {
      st.currX = 0;
      st.currY = 0;
      st.rafId = null;
      el.style.transform = 'rotateX(0deg) rotateY(0deg)';
      el.style.setProperty('--pointer-x', '50%');
      el.style.setProperty('--pointer-y', '50%');
      return;
    }

    el.style.transform = `rotateX(${st.currX.toFixed(3)}deg) rotateY(${st.currY.toFixed(3)}deg)`;
    st.rafId = requestAnimationFrame(runTiltLoop);
  }, []);

  const handleVisualizerMouseMove = useCallback(
    (e) => {
      const stage = tiltStageRef.current;
      const el = visualizerRef.current;
      if (!stage || !el) return;

      // Measure the static non-tilted wrapper so 3D rotation never causes bounding-box jitter
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const xRatio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const yRatio = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      const st = tiltStateRef.current;
      st.targetY = (xRatio - 0.5) * 10;
      st.targetX = (0.5 - yRatio) * 8;
      st.active = true;

      el.style.setProperty('--pointer-x', `${(xRatio * 100).toFixed(1)}%`);
      el.style.setProperty('--pointer-y', `${(yRatio * 100).toFixed(1)}%`);

      if (!st.rafId) {
        st.rafId = requestAnimationFrame(runTiltLoop);
      }
    },
    [runTiltLoop]
  );

  const handleVisualizerMouseLeave = useCallback(() => {
    const st = tiltStateRef.current;
    st.targetX = 0;
    st.targetY = 0;
    st.active = false;
    if (!st.rafId && (Math.abs(st.currX) >= 0.02 || Math.abs(st.currY) >= 0.02)) {
      st.rafId = requestAnimationFrame(runTiltLoop);
    }
  }, [runTiltLoop]);

  useEffect(() => {
    return () => {
      if (tiltStateRef.current.rafId) {
        cancelAnimationFrame(tiltStateRef.current.rafId);
      }
    };
  }, []);

  const [stats, setStats] = useState(() => {
    try {
      const cached = localStorage.getItem('bbdrts_cached_stats_v1');
      if (cached) {
        const p = JSON.parse(cached);
        if (p && typeof p.totalPhp === 'number') return p;
      }
    } catch { /* Storage can be unavailable in private browsing. */ }
    return {
      donors: 0,
      orgs: 0,
      campaigns: 0,
      totalEthRaised: '0.0000',
      totalPhp: 0,
      totalPhpEstimated: '0'
    };
  });

  const animatedPhp = useSmoothCounter(stats.totalPhp, 1050);
  const animatedDonors = useSmoothCounter(stats.donors, 850);
  const animatedOrgs = useSmoothCounter(stats.orgs, 750);

  const [campaigns, setCampaigns] = useState(() => {
    try {
      const cached = localStorage.getItem('bbdrts_cached_campaigns_v2');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch { /* Storage can be unavailable in private browsing. */ }
    return [];
  });

  const validHeroPool = useMemo(() => getValidHeroPool(campaigns), [campaigns]);

  const [heroSlider, setHeroSlider] = useState(() => {
    const initialPool = getValidHeroPool(campaigns);
    return {
      queue: shuffleCampaigns(initialPool),
      cursor: 0,
      direction: 'next',
      seq: 0,
      exiting: null
    };
  });
  const [isHeroCardHovered, setIsHeroCardHovered] = useState(false);
  const heroAutoTimerRef = useRef(null);
  const heroHoveredRef = useRef(false);

  const clearAutoAdvanceTimer = useCallback(() => {
    if (heroAutoTimerRef.current) {
      clearTimeout(heroAutoTimerRef.current);
      heroAutoTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearAutoAdvanceTimer, [clearAutoAdvanceTimer]);

  // Clear exiting transition layer deterministically after animation completes
  useEffect(() => {
    if (!heroSlider.exiting) return;
    const exitTargetSeq = heroSlider.seq;
    const timer = setTimeout(() => {
      setHeroSlider((prev) =>
        prev.seq === exitTargetSeq && prev.exiting ? { ...prev, exiting: null } : prev
      );
    }, HERO_SLIDE_ANIM_MS);
    return () => clearTimeout(timer);
  }, [heroSlider.seq, heroSlider.exiting]);

  // Expand / refresh the randomized slide queue whenever live campaigns arrive or update
  useEffect(() => {
    if (!validHeroPool.length) return;
    const byId = new Map(validHeroPool.map((c) => [Number(c.id), c]));

    setHeroSlider((prev) => {
      const visitedPrefix = prev.queue
        .slice(0, prev.cursor + 1)
        .map((c) => byId.get(Number(c?.id)) || c)
        .filter(Boolean);

      const anchor = visitedPrefix[visitedPrefix.length - 1] || validHeroPool[0];
      const visitedIds = new Set(visitedPrefix.map((c) => Number(c.id)));
      const unseen = validHeroPool.filter((c) => !visitedIds.has(Number(c.id)));
      const remainingPool =
        unseen.length > 0
          ? unseen
          : validHeroPool.filter((c) => Number(c.id) !== Number(anchor?.id));

      const nextQueueTail = shuffleCampaigns(
        remainingPool.length > 0 ? remainingPool : validHeroPool,
        anchor?.id
      );

      return {
        ...prev,
        queue: [...visitedPrefix, ...nextQueueTail],
        cursor: Math.max(0, visitedPrefix.length - 1)
      };
    });
  }, [validHeroPool]);

  const activeHeroCampaign =
    heroSlider.queue[heroSlider.cursor] || validHeroPool[0] || HERO_FALLBACK_CAMPAIGNS[0];
  const exitingHeroSlide = heroSlider.exiting;

  const setSvgTrailProgress = useCallback((trailEl, frac) => {
    if (!trailEl) return;
    const clamped = Math.max(0, Math.min(1, frac));
    if (clamped <= 0.001) {
      trailEl.style.opacity = '0';
      return;
    }
    const len = typeof trailEl.getTotalLength === 'function' ? trailEl.getTotalLength() : 200;
    trailEl.style.opacity = '1';
    trailEl.style.strokeDasharray = `${len}`;
    trailEl.style.strokeDashoffset = `${(1 - clamped) * len}`;
  }, []);

  const hidePacketVisuals = useCallback(() => {
    if (packetGroupRef.current) {
      packetGroupRef.current.style.opacity = '0';
    }
    if (payloadPillRef.current) {
      payloadPillRef.current.style.opacity = '0';
    }
  }, []);

  const positionPacketOnPath = useCallback((pathEl, frac, label, opts = null) => {
    if (!pathEl || typeof pathEl.getTotalLength !== 'function') {
      hidePacketVisuals();
      return;
    }
    const len = pathEl.getTotalLength();
    const u = easeInOutCubic(Math.max(0, Math.min(1, frac)));
    const pt = pathEl.getPointAtLength(u * len);
    const orbScale = opts && typeof opts.scale === 'number' ? opts.scale : 1;
    const orbOpacity = opts && typeof opts.opacity === 'number' ? opts.opacity : 1;
    const pillOpacity = opts && typeof opts.pillOpacity === 'number' ? opts.pillOpacity : 1;

    if (packetGroupRef.current) {
      packetGroupRef.current.style.opacity = `${orbOpacity.toFixed(3)}`;
      packetGroupRef.current.setAttribute(
        'transform',
        `translate(${pt.x.toFixed(2)}, ${pt.y.toFixed(2)}) scale(${orbScale.toFixed(3)})`
      );
    }
    if (payloadPillRef.current && label && pillOpacity > 0.01) {
      payloadPillRef.current.style.opacity = `${pillOpacity.toFixed(3)}`;
      payloadPillRef.current.style.left = `${((pt.x / 480) * 100).toFixed(2)}%`;
      payloadPillRef.current.style.top = `${((pt.y / 380) * 100).toFixed(2)}%`;
      if (payloadPillTextRef.current && payloadPillTextRef.current.textContent !== label) {
        payloadPillTextRef.current.textContent = label;
      }
    } else if (payloadPillRef.current) {
      payloadPillRef.current.style.opacity = '0';
    }
  }, [hidePacketVisuals]);

  const paintSimAtClock = useCallback((clockMs, mode = 'playing') => {
    const isReset = mode === 'idle';
    const isComplete = mode === 'complete' || clockMs >= SIM_TOTAL_MS;

    if (isReset) {
      setSvgTrailProgress(trailDonateRef.current, 0);
      setSvgTrailProgress(trailH1Ref.current, 0);
      setSvgTrailProgress(trailH2Ref.current, 0);
      setSvgTrailProgress(trailRecordRef.current, 0);
      setSvgTrailProgress(trailRecordDropRef.current, 0);
      setSvgTrailProgress(trailH3Ref.current, 0);
      setSvgTrailProgress(trailTrackRef.current, 0);
      hidePacketVisuals();
      tileBarRefs.current.forEach((el) => { if (el) el.style.width = '0%'; });
      return;
    }

    if (isComplete) {
      setSvgTrailProgress(trailDonateRef.current, 1);
      setSvgTrailProgress(trailH1Ref.current, 1);
      setSvgTrailProgress(trailH2Ref.current, 1);
      setSvgTrailProgress(trailRecordRef.current, 1);
      setSvgTrailProgress(trailRecordDropRef.current, 0);
      setSvgTrailProgress(trailH3Ref.current, 1);
      setSvgTrailProgress(trailTrackRef.current, 1);
      hidePacketVisuals();
      tileBarRefs.current.forEach((el) => { if (el) el.style.width = '0%'; });
      return;
    }

    const stageIdx = Math.min(3, Math.floor(clockMs / SIM_STAGE_MS));
    const p = Math.max(0, Math.min(1, (clockMs - stageIdx * SIM_STAGE_MS) / SIM_STAGE_MS));
    // Strict sequence per stage:
    //  Stage 0 (Donate): 0.00..0.24 incoming ₱5,000 arrives -> 0.24..0.82 bar fills 0..100% -> 0.82..1.00 <Rail> ✓ departs
    //  Stage 1 (Verify): 0.00..0.82 bar fills 0..100% -> 0.82..1.00 OCR 99.8% departs
    //  Stage 2 (Record): 0.00..0.36 cube lid opens & SHA-256 travels to port -> 0.36..0.56 orb dives INSIDE open cube -> 0.56..0.82 lid slams shut & seals -> 0.82..1.00 0x8f32 ✓ departs
    //  Stage 3 (Track):  0.00..0.62 bar fills 0..100% -> 0.62..0.90 +₱5,000 returns to top campaign card
    let workFrac;
    if (stageIdx === 0) {
      workFrac = p <= 0.24 ? 0 : Math.min(1, (p - 0.24) / 0.58);
    } else if (stageIdx === 1) {
      workFrac = Math.min(1, p / 0.82);
    } else if (stageIdx === 2) {
      workFrac = Math.min(1, p / 0.82);
    } else {
      workFrac = Math.min(1, p / 0.62);
    }

    // Update active tile bottom hairline at true 60fps
    for (let i = 0; i < 4; i++) {
      const tbar = tileBarRefs.current[i];
      if (tbar) {
        tbar.style.width = i === stageIdx ? `${(workFrac * 100).toFixed(2)}%` : '0%';
      }
    }

    // Paint synchronized emerald laser trails + glowing comet packet along exact SVG paths
    if (stageIdx === 0) {
      const donateFrac = Math.min(1, p / 0.24);
      setSvgTrailProgress(trailDonateRef.current, easeInOutCubic(donateFrac));
      const h1Frac = p > 0.82 ? (p - 0.82) / 0.18 : 0;
      setSvgTrailProgress(trailH1Ref.current, easeInOutCubic(h1Frac));
      setSvgTrailProgress(trailH2Ref.current, 0);
      setSvgTrailProgress(trailRecordRef.current, 0);
      setSvgTrailProgress(trailRecordDropRef.current, 0);
      setSvgTrailProgress(trailH3Ref.current, 0);
      setSvgTrailProgress(trailTrackRef.current, 0);

      if (p <= 0.24) {
        positionPacketOnPath(pathDonateRef.current, donateFrac, '₱5,000');
      } else if (p >= 0.82) {
        const chosenRail = SIM_PAYMENT_RAILS[simRailIdxRef.current] || SIM_PAYMENT_RAILS[0];
        positionPacketOnPath(pathH1Ref.current, h1Frac, `${chosenRail.label} ✓`);
      } else {
        hidePacketVisuals();
      }
    } else if (stageIdx === 1) {
      setSvgTrailProgress(trailDonateRef.current, 1);
      setSvgTrailProgress(trailH1Ref.current, 1);
      const h2Frac = p > 0.82 ? (p - 0.82) / 0.18 : 0;
      setSvgTrailProgress(trailH2Ref.current, easeInOutCubic(h2Frac));
      setSvgTrailProgress(trailRecordRef.current, 0);
      setSvgTrailProgress(trailRecordDropRef.current, 0);
      setSvgTrailProgress(trailH3Ref.current, 0);
      setSvgTrailProgress(trailTrackRef.current, 0);

      if (p >= 0.82) {
        positionPacketOnPath(pathH2Ref.current, h2Frac, 'OCR 99.8%');
      } else {
        hidePacketVisuals();
      }
    } else if (stageIdx === 2) {
      setSvgTrailProgress(trailDonateRef.current, 1);
      setSvgTrailProgress(trailH1Ref.current, 1);
      setSvgTrailProgress(trailH2Ref.current, 1);
      // 0.00..0.36: SHA-256 glides to port (51,268) right above the open cube
      const recFrac = Math.min(1, p / 0.36);
      setSvgTrailProgress(trailRecordRef.current, easeInOutCubic(recFrac));
      // 0.36..0.56: Glowing circle dives vertically INSIDE the open 3D cube cavity (51,268 -> 49,322)
      const dropFrac = p > 0.36 && p < 0.56 ? (p - 0.36) / 0.20 : 0;
      setSvgTrailProgress(trailRecordDropRef.current, p > 0.36 && p < 0.60 ? easeInOutCubic(Math.min(1, (p - 0.36) / 0.18)) : 0);
      if (trailRecordDropRef.current && p >= 0.54 && p < 0.66) {
        trailRecordDropRef.current.style.opacity = `${Math.max(0, 1 - (p - 0.54) / 0.12).toFixed(3)}`;
      }
      // 0.82..1.00: After lid slams shut & bar hits 100%, 0x8f32 ✓ departs to Track
      const h3Frac = p > 0.82 ? (p - 0.82) / 0.18 : 0;
      setSvgTrailProgress(trailH3Ref.current, easeInOutCubic(h3Frac));
      setSvgTrailProgress(trailTrackRef.current, 0);

      if (p <= 0.36) {
        positionPacketOnPath(pathRecordRef.current, recFrac, 'SHA-256');
      } else if (p < 0.56) {
        const orbScale = dropFrac < 0.72 ? 1 - dropFrac * 0.18 : Math.max(0.42, 0.87 - ((dropFrac - 0.72) / 0.28) * 0.45);
        const orbOpacity = dropFrac < 0.78 ? 1 : Math.max(0, 1 - (dropFrac - 0.78) / 0.22);
        const pillOpacity = Math.max(0, 1 - dropFrac * 3.2);
        positionPacketOnPath(pathRecordDropRef.current, dropFrac, 'SHA-256', {
          scale: orbScale,
          opacity: orbOpacity,
          pillOpacity
        });
      } else if (p >= 0.82) {
        positionPacketOnPath(pathH3Ref.current, h3Frac, '0x8f32 ✓');
      } else {
        hidePacketVisuals();
      }
    } else {
      setSvgTrailProgress(trailDonateRef.current, 1);
      setSvgTrailProgress(trailH1Ref.current, 1);
      setSvgTrailProgress(trailH2Ref.current, 1);
      setSvgTrailProgress(trailRecordRef.current, 1);
      setSvgTrailProgress(trailRecordDropRef.current, 0);
      setSvgTrailProgress(trailH3Ref.current, 1);
      // Return beacon ONLY leaves Track AFTER Track's process bar hits 100% (p >= 0.62)
      const trackFrac = p > 0.62 ? Math.min(1, (p - 0.62) / 0.28) : 0;
      setSvgTrailProgress(trailTrackRef.current, easeInOutCubic(trackFrac));

      if (p >= 0.62 && p <= 0.90) {
        positionPacketOnPath(pathTrackRef.current, trackFrac, '+₱5,000');
      } else {
        hidePacketVisuals();
      }
    }
  }, [setSvgTrailProgress, positionPacketOnPath, hidePacketVisuals]);

  const advanceHeroSlide = useCallback(
    (dir = 'next') => {
      clearAutoAdvanceTimer();
      simCreditedRef.current = false;
      setSimCredited(false);
      setSimCreditAmount(0);
      setSimState((prev) => {
        if (prev === 'complete') {
          simClockMsRef.current = 0;
          paintSimAtClock(0, 'idle');
          return 'idle';
        }
        return prev;
      });
      setHeroSlider((prev) => computeNextHeroState(prev, dir, validHeroPool));
    },
    [clearAutoAdvanceTimer, validHeroPool, paintSimAtClock]
  );

  // Interactive Live Donation Lifecycle Simulation Orchestrator (Single 60fps Clock)
  const startFlowSimulation = useCallback((startIndex = 0, explicitRailIdx = null) => {
    const safeIdx = Math.max(0, Math.min(FLOW_STEPS.length - 1, startIndex));
    clearAutoAdvanceTimer();
    const startMs = safeIdx * SIM_STAGE_MS;
    simClockMsRef.current = startMs;
    simLastStageRef.current = safeIdx;
    simLastMicroRef.current = 0;
    simCreditedRef.current = false;

    let nextRailIdx = simRailIdxRef.current;
    if (typeof explicitRailIdx === 'number' && explicitRailIdx >= 0 && explicitRailIdx < SIM_PAYMENT_RAILS.length) {
      nextRailIdx = explicitRailIdx;
    } else if (safeIdx === 0) {
      // Automatically cycle across GCash -> Maya -> Bank -> Card on each run so every rail gets showcased
      nextRailIdx = simRailRunSeqRef.current % SIM_PAYMENT_RAILS.length;
      simRailRunSeqRef.current += 1;
    }
    simRailIdxRef.current = nextRailIdx;
    const isAlreadyLocked = safeIdx > 0 || explicitRailIdx !== null;
    const glidePath = SIM_RAIL_GLIDE_PATHS[nextRailIdx] || [0, 1, nextRailIdx];
    const startCursor = isAlreadyLocked ? nextRailIdx : glidePath[0];
    simRailLockedRef.current = isAlreadyLocked;
    simRailCollapsedRef.current = safeIdx > 0;
    simRailLastStepRef.current = isAlreadyLocked ? 2 : 0;
    setSimRailIdx(nextRailIdx);
    setSimRailCursorIdx(startCursor);
    setSimRailLocked(isAlreadyLocked);
    setSimRailCollapsed(safeIdx > 0);

    setSimStepIdx(safeIdx);
    setActiveFlowStep(FLOW_STEPS[safeIdx]);
    setSimMicroPhase(0);
    setSimExiting(false);
    setSimCredited(false);
    setSimCreditAmount(0);
    setSimScrambleHash(makeRandomShortHash());
    setSimRunId((prev) => prev + 1);
    setSimState('playing');
    paintSimAtClock(startMs, 'playing');
  }, [clearAutoAdvanceTimer, paintSimAtClock]);

  const toggleFlowSimulation = useCallback(() => {
    if (simState === 'playing') {
      setSimState('paused');
    } else if (simState === 'paused') {
      setSimState('playing');
    } else {
      startFlowSimulation(0);
    }
  }, [simState, startFlowSimulation]);

  const resetFlowSimulation = useCallback(() => {
    simClockMsRef.current = 0;
    simLastStageRef.current = -1;
    simLastMicroRef.current = -1;
    simCreditedRef.current = false;
    setSimExiting(false);
    setSimState('idle');
    setSimStepIdx(0);
    setSimMicroPhase(0);
    setSimCredited(false);
    setSimCreditAmount(0);
    setActiveFlowStep('record');
    paintSimAtClock(0, 'idle');
  }, [paintSimAtClock]);

  // Smooth 5-second post-completion hold -> 650ms gentle cross-fade -> return to calm default state
  useEffect(() => {
    if (simState !== 'complete') {
      setSimExiting(false);
      return undefined;
    }
    const fadeTimer = window.setTimeout(() => {
      setSimExiting(true);
    }, 4350);
    const resetTimer = window.setTimeout(() => {
      resetFlowSimulation();
    }, 5000);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(resetTimer);
    };
  }, [simState, simRunId, resetFlowSimulation]);

  const handleSelectFlowStep = useCallback((stepKey) => {
    const idx = FLOW_STEPS.indexOf(stepKey);
    setActiveFlowStep(stepKey);
    if (simState === 'playing' || simState === 'paused') {
      if (idx >= 0) {
        startFlowSimulation(idx);
      }
    } else if (simState === 'complete') {
      simClockMsRef.current = 0;
      simCreditedRef.current = false;
      setSimState('idle');
      setSimCredited(false);
      setSimCreditAmount(0);
      paintSimAtClock(0, 'idle');
    }
  }, [simState, startFlowSimulation, paintSimAtClock]);

  // Master 60fps Animation Engine (drives wires, orb, payload badge, timeline, milestones & hash scramble)
  useEffect(() => {
    if (simState !== 'playing') {
      paintSimAtClock(simClockMsRef.current, simState);
      return undefined;
    }

    let rafId = null;
    let lastTs = performance.now();
    let lastScrambleTs = 0;

    const frame = (now) => {
      const dt = Math.min(50, Math.max(0, now - lastTs));
      lastTs = now;
      simClockMsRef.current = Math.min(SIM_TOTAL_MS, simClockMsRef.current + dt);
      const clockMs = simClockMsRef.current;

      if (clockMs >= SIM_TOTAL_MS) {
        paintSimAtClock(SIM_TOTAL_MS, 'complete');
        setSimMicroPhase(3);
        setSimState('complete');
        return;
      }

      paintSimAtClock(clockMs, 'playing');

      const stageIdx = Math.min(3, Math.floor(clockMs / SIM_STAGE_MS));
      const p = (clockMs - stageIdx * SIM_STAGE_MS) / SIM_STAGE_MS;
      // 4-phase choreography locked to each stage's exact bar-fill & beacon-departure milestones:
      // 0=Act A, 1=Act B, 2=Confirmed/Sealed, 3=Bar 100% Full & Beacon Handoff
      let micro;
      if (stageIdx === 0) {
        micro = p < 0.24 ? 0 : p < 0.62 ? 1 : p < 0.82 ? 2 : 3;
      } else if (stageIdx === 1) {
        micro = p < 0.30 ? 0 : p < 0.60 ? 1 : p < 0.82 ? 2 : 3;
      } else if (stageIdx === 2) {
        micro = p < 0.36 ? 0 : p < 0.56 ? 1 : p < 0.82 ? 2 : 3;
      } else {
        micro = p < 0.22 ? 0 : p < 0.44 ? 1 : p < 0.62 ? 2 : 3;
      }

      // Silky adjacent-step Payment Rail Glider (0.00..0.24 glides slot-by-slot -> 0.24 locks -> 0.40 Dynamic Island morph)
      if (stageIdx === 0) {
        if (!simRailLockedRef.current) {
          const path = SIM_RAIL_GLIDE_PATHS[simRailIdxRef.current] || [0, 1, simRailIdxRef.current];
          if (p < 0.24) {
            const stepIdx = p < 0.08 ? 0 : p < 0.16 ? 1 : 2;
            if (stepIdx !== simRailLastStepRef.current) {
              simRailLastStepRef.current = stepIdx;
              setSimRailCursorIdx(path[stepIdx]);
            }
          } else {
            simRailLockedRef.current = true;
            simRailLastStepRef.current = 2;
            setSimRailCursorIdx(simRailIdxRef.current);
            setSimRailLocked(true);
          }
        }
        if (!simRailCollapsedRef.current && p >= 0.40) {
          simRailCollapsedRef.current = true;
          setSimRailCollapsed(true);
        }
      }

      if (stageIdx !== simLastStageRef.current) {
        simLastStageRef.current = stageIdx;
        simLastMicroRef.current = micro;
        setSimStepIdx(stageIdx);
        setActiveFlowStep(FLOW_STEPS[stageIdx]);
        setSimMicroPhase(micro);
      } else if (micro !== simLastMicroRef.current) {
        simLastMicroRef.current = micro;
        setSimMicroPhase(micro);
        if (stageIdx === 2 && micro >= 2) {
          setSimScrambleHash('0x8f32...c41e');
        }
      }

      // Live cryptographic hex scramble during Record assembling/sealing phases
      if (stageIdx === 2 && micro < 2 && now - lastScrambleTs >= 72) {
        lastScrambleTs = now;
        setSimScrambleHash(makeRandomShortHash());
      }

      // Exact payoff trigger when Step 4 orb arrives at Top Campaign right port (480, 63) at p >= 0.90
      if (stageIdx === 3 && p >= 0.90 && !simCreditedRef.current) {
        simCreditedRef.current = true;
        setSimCredited(true);
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [simState, simRunId, paintSimAtClock]);

  // Smoothly roll the donation credit up on the Top Campaign Card when Step 4 impacts (480, 63)
  useEffect(() => {
    if (!simCredited) {
      setSimCreditAmount(0);
      return undefined;
    }
    let rafId = null;
    const durationMs = 760;
    const startTs = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - startTs) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setSimCreditAmount(Math.round(SIM_DONATION_PHP * eased));
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setSimCreditAmount(SIM_DONATION_PHP);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [simCredited]);

  // Auto-advance to another randomized campaign only when unhovered, not simulating, and strictly matching current seq
  useEffect(() => {
    clearAutoAdvanceTimer();
    if (isHeroCardHovered || simState !== 'idle' || validHeroPool.length <= 1) return;

    const scheduledSeq = heroSlider.seq;
    heroAutoTimerRef.current = setTimeout(() => {
      heroAutoTimerRef.current = null;
      if (heroHoveredRef.current) return;
      setHeroSlider((prev) => {
        if (prev.seq !== scheduledSeq) return prev;
        return computeNextHeroState(prev, 'next', validHeroPool);
      });
    }, HERO_SLIDE_INTERVAL_MS);

    return clearAutoAdvanceTimer;
  }, [heroSlider.seq, isHeroCardHovered, simState, validHeroPool, clearAutoAdvanceTimer]);

  const baseActiveMetrics = useMemo(
    () => computeHeroCampaignDisplay(activeHeroCampaign),
    [activeHeroCampaign]
  );
  const activeMetrics = useMemo(() => {
    if (!simCredited || simCreditAmount <= 0) return baseActiveMetrics;
    const boostedRaised = baseActiveMetrics.raisedPhp + simCreditAmount;
    const tgt = baseActiveMetrics.targetPhp;
    const boostedPct =
      tgt > 0
        ? boostedRaised >= tgt
          ? '100'
          : progressPct(boostedRaised, tgt)
        : baseActiveMetrics.pct;
    return {
      ...baseActiveMetrics,
      raisedPhp: boostedRaised,
      pct: boostedPct
    };
  }, [baseActiveMetrics, simCredited, simCreditAmount]);
  const exitingMetrics = useMemo(
    () => (exitingHeroSlide?.camp ? computeHeroCampaignDisplay(exitingHeroSlide.camp) : null),
    [exitingHeroSlide]
  );
  const isSimVisualActive = simState === 'playing' || simState === 'paused' || simState === 'complete';
  const simSubDone = simState === 'complete' || simMicroPhase >= 2;
  const campNgoState = !isSimVisualActive
    ? 'idle'
    : (activeFlowStep === 'verify' && simMicroPhase < 2)
      ? 'checking'
      : ((activeFlowStep === 'verify' && simMicroPhase >= 2) || simStepIdx >= 2 || simState === 'complete')
        ? 'verified'
        : 'idle';
  const isCampProofSealed =
    isSimVisualActive &&
    ((activeFlowStep === 'record' && simMicroPhase >= 2) || simStepIdx >= 3 || simState === 'complete');
  const activeSimRail = SIM_PAYMENT_RAILS[simRailIdx] || SIM_PAYMENT_RAILS[0];
  const displayRailIdx =
    isSimVisualActive && activeFlowStep === 'donate' && !simRailLocked
      ? simRailCursorIdx
      : simRailIdx;
  const displaySimRail = SIM_PAYMENT_RAILS[displayRailIdx] || activeSimRail;
  const completedStepCount =
    simState === 'complete'
      ? FLOW_STEPS.length
      : (simState === 'playing' || simState === 'paused')
        ? simStepIdx + (simMicroPhase >= 3 ? 1 : 0)
        : 0;
  const stepDetails = getHeroStepDetails(
    activeFlowStep,
    activeHeroCampaign,
    activeMetrics.raisedPhp,
    activeMetrics.targetPhp,
    activeMetrics.pct,
    isSimVisualActive
      ? {
          isActive: true,
          subDone: simSubDone,
          credited: simCredited,
          scrambleHash: simScrambleHash,
          rail: activeSimRail,
          railLocked: simRailLocked
        }
      : null
  );

  const [loadingCampaigns, setLoadingCampaigns] = useState(() => {
    try {
      const cached = localStorage.getItem('bbdrts_cached_campaigns_v2');
      if (cached && JSON.parse(cached).length > 0) return false;
    } catch { /* Storage can be unavailable in private browsing. */ }
    return true;
  });

  const [statusFilter, setStatusFilter] = useState('ACTIVE'); // 'ACTIVE' | 'CLOSED' | 'ALL'
  const [activeCategory, setActiveCategory] = useState('ALL'); // 'ALL' | 'DR' | 'CD'
  const [urgencyFilter, setUrgencyFilter] = useState('ALL'); // 'ALL' | 'HIGH' | 'MEDIUM' | 'STABLE'
  const [selectedTags, setSelectedTags] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('NEWEST'); // 'NEWEST' | 'URGENCY' | 'MOST_FUNDED' | 'GOAL_HIGH' | 'GOAL_LOW'
  const [viewMode, setViewMode] = useState(() => {
    try {
      const saved = localStorage.getItem('bbdrts_campaign_view_mode');
      if (saved === 'grid' || saved === 'grid-3' || saved === 'grid-2') return 'grid';
      return 'list';
    } catch {
      return 'list';
    }
  });
  const [syncingCampaigns, setSyncingCampaigns] = useState(false);
  const [contractCopied, setContractCopied] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState(null);
  const campaignSearchRef = useRef(null);

  const handleViewModeChange = (mode) => {
    setViewMode(mode);
    try {
      localStorage.setItem('bbdrts_campaign_view_mode', mode);
    } catch { /* Storage can be unavailable in private browsing. */ }
  };

  const toggleTag = (tag) => {
    setSelectedTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  const resetCampaignFilters = () => {
    setActiveCategory('ALL');
    setUrgencyFilter('ALL');
    setSelectedTags([]);
    setSearchQuery('');
    setStatusFilter('ACTIVE');
    setSortBy('NEWEST');
  };

  const handleManualSyncCampaigns = async () => {
    if (syncingCampaigns) return;
    setSyncingCampaigns(true);
    try {
      window.dispatchEvent(new CustomEvent('bbdrts_landing_realtime_refresh'));
      await new Promise((r) => setTimeout(r, 450));
    } finally {
      setSyncingCampaigns(false);
    }
  };

  // Cmd+K / Ctrl+K focuses the campaigns search input smoothly
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        if (campaignSearchRef.current) {
          e.preventDefault();
          campaignSearchRef.current.focus({ preventScroll: false });
          document.getElementById('campaigns')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Deep Link URL Target Campaign Detection (?campaign=14)
  const [targetCampaignId] = useState(() => {
    if (typeof window === 'undefined') return null;
    return new URLSearchParams(window.location.search).get('campaign');
  });
  const targetScrolledRef = useRef(false);

  const handleCopyContract = () => {
    if (!contractAddress) return;
    navigator.clipboard.writeText(contractAddress);
    setContractCopied(true);
    setTimeout(() => setContractCopied(false), 2200);
  };

  const toggleFaq = (index) => {
    setOpenFaqIndex(prev => prev === index ? null : index);
  };

  useEffect(() => {
    if (!targetCampaignId && !window.location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, [targetCampaignId]);

  useEffect(() => {
    let isMounted = true;
    const fetchLandingData = async () => {
      try {
        const apiUrl = API_URL;

        // Fetch real database counts and live campaigns in parallel
        const statsPromise = fetch(`${apiUrl}/api/public-stats?_t=${Date.now()}`, { cache: 'no-store' })
          .then(async (r) => {
            if (!r || !r.ok) return null;
            const d = await r.json().catch(() => null);
            if (d && typeof d === 'object') {
              const phpVal = d.totalPhp !== undefined ? Math.round(Number(d.totalPhp) || 0) : 0;
              const ethVal = d.totalEth !== undefined ? Number(d.totalEth) || 0 : 0;
              const immediateStats = {
                donors: Number(d.donors ?? 0),
                orgs: Number(d.orgs ?? 0),
                campaigns: Number(d.campaigns ?? 0),
                totalEthRaised: ethVal > 0 ? ethVal.toFixed(4) : '0.0000',
                totalPhp: phpVal,
                totalPhpEstimated: phpVal.toLocaleString()
              };
              try {
                localStorage.setItem('bbdrts_cached_stats_v1', JSON.stringify(immediateStats));
              } catch { /* Storage can be unavailable in private browsing. */ }
              if (isMounted) setStats((prev) => ({ ...prev, ...immediateStats }));
            }
            return d;
          })
          .catch(() => null);

        const [realDbStatsRaw, campsRes] = await Promise.all([
          statsPromise,
          fetch(`${apiUrl}/api/campaigns`).catch(() => null)
        ]);

        const realDbStats = realDbStatsRaw || { donors: 0, orgs: 0, campaigns: 0 };

        if (campsRes && campsRes.ok) {
          const data = await campsRes.json();
          const validList = Array.isArray(data) ? data.filter(c => c && (c.title || c.id)) : [];
          if (isMounted) {
            setCampaigns(validList);
            try {
              localStorage.setItem('bbdrts_cached_campaigns_v2', JSON.stringify(validList));
            } catch { /* Storage can be unavailable in private browsing. */ }

            const ethSum = (realDbStats && realDbStats.totalEth !== undefined && realDbStats.totalEth > 0)
              ? parseFloat(realDbStats.totalEth)
              : validList.reduce((sum, c) => sum + parseFloat(c.currentAmount || 0), 0);
            const phpEst = (realDbStats && realDbStats.totalPhp !== undefined && realDbStats.totalPhp > 0)
              ? Math.round(realDbStats.totalPhp)
              : Math.round(ethSum * 170000);

            const nextStats = {
              donors: realDbStats.donors || 0,
              orgs: realDbStats.orgs || 0,
              campaigns: (realDbStats && realDbStats.campaigns !== undefined && realDbStats.campaigns !== null)
                ? realDbStats.campaigns
                : (validList.length || 0),
              totalEthRaised: ethSum > 0 ? ethSum.toFixed(4) : '0.0000',
              totalPhp: phpEst > 0 ? phpEst : 0,
              totalPhpEstimated: phpEst > 0 ? phpEst.toLocaleString() : '0'
            };
            setStats(nextStats);
            try {
              localStorage.setItem('bbdrts_cached_stats_v1', JSON.stringify(nextStats));
            } catch { /* Storage can be unavailable in private browsing. */ }
          }
        }
      } catch (err) {
        console.error('Failed to fetch public campaigns for landing page:', err);
      } finally {
        if (isMounted) setLoadingCampaigns(false);
      }
    };

    const pollLiveStats = async () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      try {
        const res = await fetch(`${API_URL}/api/public-stats?_t=${Date.now()}`);
        if (!res.ok || !isMounted) return;
        const d = await res.json();
        const nextPhp = d && d.totalPhp !== undefined ? Math.round(Number(d.totalPhp) || 0) : 0;
        const nextEth = d && d.totalEth !== undefined ? Number(d.totalEth) || 0 : 0;
        setStats((prev) => {
          const updated = {
            donors: d.donors ?? prev.donors,
            orgs: d.orgs ?? prev.orgs,
            campaigns: d.campaigns ?? prev.campaigns,
            totalEthRaised: nextEth > 0 ? nextEth.toFixed(4) : prev.totalEthRaised,
            totalPhp: nextPhp > 0 ? nextPhp : prev.totalPhp,
            totalPhpEstimated: (nextPhp > 0 ? nextPhp : prev.totalPhp).toLocaleString()
          };
          try {
            localStorage.setItem('bbdrts_cached_stats_v1', JSON.stringify(updated));
          } catch { /* Storage can be unavailable in private browsing. */ }
          return updated;
        });
      } catch { /* Storage can be unavailable in private browsing. */ }
    };

    fetchLandingData();
    const liveTimer = window.setInterval(pollLiveStats, 20000);
    const onRealtimeLanding = () => fetchLandingData();
    window.addEventListener('bbdrts_landing_realtime_refresh', onRealtimeLanding);
    return () => {
      isMounted = false;
      window.clearInterval(liveTimer);
      window.removeEventListener('bbdrts_landing_realtime_refresh', onRealtimeLanding);
    };
  }, []);

  useRealtimeSync(
    ['campaigns', 'donations', 'manual_donations', 'disbursements', 'organizations', 'donors', 'public_stats'],
    () => window.dispatchEvent(new CustomEvent('bbdrts_landing_realtime_refresh')),
    { debounceMs: 250 }
  );

  // Global Navigation Listener for Landing View
  useEffect(() => {
    const handleRadarNav = () => {
      setTimeout(() => {
        const el = document.getElementById('radar-heatmap');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 50);
    };
    const handleCampaignsNav = () => {
      setTimeout(() => {
        const el = document.getElementById('campaigns');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 50);
    };

    const handleCategoryNav = (e) => {
      const rawCat = String(e.detail?.category || 'ALL').toUpperCase();
      if (rawCat === 'ALL' || rawCat === 'DR' || rawCat === 'CD') {
        setActiveCategory(rawCat);
        setSelectedTags([]);
      } else {
        setActiveCategory('ALL');
        setSearchQuery(rawCat.toLowerCase());
      }
      setStatusFilter('ACTIVE');
      setCurrentPage(1);
      setTimeout(() => {
        const el = document.getElementById('campaigns');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    };

    window.addEventListener('bbdrts_navigate_radar', handleRadarNav);
    window.addEventListener('bbdrts_navigate_campaigns', handleCampaignsNav);
    window.addEventListener('bbdrts_filter_category', handleCategoryNav);
    return () => {
      window.removeEventListener('bbdrts_navigate_radar', handleRadarNav);
      window.removeEventListener('bbdrts_navigate_campaigns', handleCampaignsNav);
      window.removeEventListener('bbdrts_filter_category', handleCategoryNav);
    };
  }, []);

  // Dynamically extract available campaign tags and counts (mirrors Donor Portal Explore Campaigns)
  const { availableTags, tagCounts } = useMemo(() => {
    const counts = {};
    if (Array.isArray(campaigns)) {
      campaigns.forEach((c) => {
        const tags = getCampaignTags(c);
        if (Array.isArray(tags)) {
          tags.forEach((t) => {
            if (t && typeof t === 'string' && t.trim()) {
              const clean = t.trim();
              counts[clean] = (counts[clean] || 0) + 1;
            }
          });
        }
      });
    }
    const tagsSorted = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
    return { availableTags: tagsSorted, tagCounts: counts };
  }, [campaigns]);

  // Dynamic Pagination (4 for list, 6 for grid — exact parity with Donor Portal)
  const CAMPAIGNS_PER_PAGE = viewMode === 'list' ? 4 : 6;

  // Multi-dimensional Filter & Sort matching Donor Portal Explore Campaigns
  const processedCampaigns = useMemo(() => {
    let list = (campaigns || []).filter((c) => {
      // 1. Status Filter (Active / Concluded / All)
      if (statusFilter !== 'ALL') {
        const isActive = c.isActive !== undefined ? Boolean(c.isActive) && !c.isClosed : !c.isClosed;
        if (statusFilter === 'ACTIVE' && !isActive) return false;
        if (statusFilter === 'CLOSED' && isActive) return false;
      }

      // 2. Category Filter (DR / CD / ALL)
      if (activeCategory !== 'ALL') {
        const catInfo = getCampaignCategoryInfo(c);
        if (activeCategory !== catInfo.prefix && activeCategory !== catInfo.code) return false;
      }

      // 3. Priority / Urgency Filter
      if (urgencyFilter !== 'ALL') {
        const audit = getCampaignAuditDetails(c.id, c.title, c);
        const urg = (c.urgency || audit.urgency || '').toUpperCase();
        if (urgencyFilter === 'HIGH' && !urg.includes('HIGH') && !urg.includes('CRITICAL') && !urg.includes('EMERGENCY')) return false;
        if (urgencyFilter === 'MEDIUM' && !urg.includes('MEDIUM') && !urg.includes('URGENT') && !urg.includes('REHAB')) return false;
        if (urgencyFilter === 'STABLE' && !urg.includes('STABLE') && !urg.includes('STANDARD') && !urg.includes('CHARITABLE')) return false;
      }

      // 4. Tag Multi-Select Filter
      if (selectedTags.length > 0) {
        const tags = getCampaignTags(c);
        if (!Array.isArray(tags) || !selectedTags.some((t) => tags.includes(t))) return false;
      }

      // 5. Search Query Filter (title, description, org, location, tags, ID)
      const q = searchQuery.trim().toLowerCase();
      if (q) {
        const displayTitle = formatCampaignTitle(c.title, c.id).toLowerCase();
        const rawTitle = (c.title || '').toLowerCase();
        const desc = (c.description || '').toLowerCase();
        const orgMatch = (c.orgAddress || '').toLowerCase().includes(q) || (c.orgName || '').toLowerCase().includes(q);
        const locMatch = (c.locationRegion || c.location_region || '').toLowerCase().includes(q);
        const tags = getCampaignTags(c);
        const tagMatch = Array.isArray(tags) && tags.some((t) => t.toLowerCase().includes(q));
        const idMatch = String(c.id).includes(q);
        if (!(displayTitle.includes(q) || rawTitle.includes(q) || desc.includes(q) || orgMatch || locMatch || tagMatch || idMatch)) {
          return false;
        }
      }

      return true;
    });

    if (sortBy === 'NEWEST') {
      list.sort((a, b) => Number(b.id || 0) - Number(a.id || 0));
    } else if (sortBy === 'URGENCY') {
      list.sort((a, b) => {
        const diffA = parseFloat(a.targetAmount || 0) - parseFloat(a.currentAmount || 0);
        const diffB = parseFloat(b.targetAmount || 0) - parseFloat(b.currentAmount || 0);
        return diffB - diffA;
      });
    } else if (sortBy === 'MOST_FUNDED') {
      list.sort((a, b) => {
        const pctA = parseFloat(progressPct(a.currentAmount, a.targetAmount)) || 0;
        const pctB = parseFloat(progressPct(b.currentAmount, b.targetAmount)) || 0;
        return pctB - pctA;
      });
    } else if (sortBy === 'GOAL_HIGH') {
      list.sort((a, b) => parseFloat(b.targetAmount || 0) - parseFloat(a.targetAmount || 0));
    } else if (sortBy === 'GOAL_LOW') {
      list.sort((a, b) => parseFloat(a.targetAmount || 0) - parseFloat(b.targetAmount || 0));
    }

    return list;
  }, [campaigns, statusFilter, activeCategory, urgencyFilter, selectedTags, searchQuery, sortBy]);

  // Reset to page 1 whenever user changes filter or search query
  const isInitialFilterMount = useRef(true);
  useEffect(() => {
    if (isInitialFilterMount.current) {
      isInitialFilterMount.current = false;
      return;
    }
    if (!targetCampaignId || targetScrolledRef.current) {
      setCurrentPage(1);
    }
  }, [statusFilter, activeCategory, urgencyFilter, selectedTags, searchQuery, targetCampaignId, sortBy, viewMode]);

  const totalPages = Math.ceil(((processedCampaigns || []).length) / CAMPAIGNS_PER_PAGE) || 1;

  const paginatedCampaigns = useMemo(() => {
    const start = (currentPage - 1) * CAMPAIGNS_PER_PAGE;
    return (processedCampaigns || []).slice(start, start + CAMPAIGNS_PER_PAGE);
  }, [processedCampaigns, currentPage, CAMPAIGNS_PER_PAGE]);

  // ── 1. Bottom Scroll Progress Line (1-2px fixed at bottom) & Back-to-Top ──
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showBackToTop, setShowBackToTop] = useState(false);

  useEffect(() => {
    const handleScrollProgress = () => {
      setShowBackToTop(window.scrollY > 420);
      const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (scrollHeight > 0) {
        const progress = Math.min(100, Math.max(0, (window.scrollY / scrollHeight) * 100));
        setScrollProgress(progress);
      } else {
        setScrollProgress(0);
      }
    };

    window.addEventListener('scroll', handleScrollProgress, { passive: true });
    window.addEventListener('resize', handleScrollProgress, { passive: true });
    handleScrollProgress();

    return () => {
      window.removeEventListener('scroll', handleScrollProgress);
      window.removeEventListener('resize', handleScrollProgress);
    };
  }, []);

  // ── 2. Smooth Scroll Entrance Animations (Once per visit, never replay when scrolling up) ──
  useEffect(() => {
    const sections = document.querySelectorAll('.bbdrts-scroll-section');
    if (!sections.length) return;

    if (!('IntersectionObserver' in window)) {
      sections.forEach(s => s.classList.add('is-revealed'));
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          // Only animate once per page visit; unobserve so scrolling back up never replays
          observer.unobserve(entry.target);
        }
      });
    }, {
      root: null,
      rootMargin: '0px 0px -50px 0px',
      threshold: 0.08
    });

    sections.forEach(section => observer.observe(section));

    return () => {
      observer.disconnect();
    };
  }, []);

  // Deep Link Auto-Navigation
  useEffect(() => {
    if (!targetCampaignId || !(campaigns && campaigns.length > 0) || targetScrolledRef.current) return;

    const idx = campaigns.findIndex(c => String(c.id) === String(targetCampaignId));
    if (idx !== -1) {
      targetScrolledRef.current = true;
      setActiveCategory('ALL');
      setSearchQuery('');

      const targetPage = Math.floor(idx / CAMPAIGNS_PER_PAGE) + 1;
      setCurrentPage(targetPage);

      let attempts = 0;
      const scrollTimer = setInterval(() => {
        attempts++;
        const el = document.getElementById(`campaign-${targetCampaignId}`);
        if (el) {
          clearInterval(scrollTimer);
          const rect = el.getBoundingClientRect();
          const targetY = window.pageYOffset + rect.top - 85;
          window.scrollTo({ top: Math.max(0, targetY), behavior: 'smooth' });
        } else if (attempts >= 30) {
          clearInterval(scrollTimer);
        }
      }, 80);

      return () => clearInterval(scrollTimer);
    }
  }, [targetCampaignId, campaigns, CAMPAIGNS_PER_PAGE]);

  return (
    <div className="bbdrts-landing-root" id="top" data-theme={theme || (typeof document !== 'undefined' ? document.documentElement.getAttribute('data-theme') : undefined)}>

      {/* ── Fixed Bottom Scroll Progress Line (1-2px, High-Contrast Theme Line) ── */}
      <div className="bbdrts-scroll-progress-track" aria-hidden="true">
        <div
          className="bbdrts-scroll-progress-fill"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      {/* ── 1. Hero Command Deck (Two-Column Vercel Layout) ── */}
      <section className="bbdrts-hero-section bbdrts-scroll-section">
        <div className="bbdrts-ambient-spotlight" aria-hidden="true" />
        <div className="bbdrts-hero-grid-bg" aria-hidden="true" />

        <div className="container">
          <div className="bbdrts-hero-split-grid">

            {/* ── LEFT COLUMN: Headline, Narrative, CTAs & Statistics ── */}
            <div className="bbdrts-hero-left">
              {/* Protocol Status Ribbon (Strict Vercel Monochrome) */}
              <div className="bbdrts-hero-badge">
                <span className="bbdrts-pulse-beacon" />
                <span className="bbdrts-badge-title">Public Ledger</span>
                <span className="bbdrts-badge-divider" aria-hidden="true">/</span>
                <span>Track Every Donation Live</span>
              </div>

              {/* Monumental Headline */}
              <h1 className="bbdrts-hero-title">
                Relief donations &amp; distribution <br className="bbdrts-br-desktop" />
                <span className="bbdrts-title-gradient">you can actually trace.</span>
              </h1>

              {/* Lead Narrative */}
              <p className="bbdrts-hero-lead">
                Support relief and charity campaigns across 82 Philippine provinces via GCash, Maya, bank transfer, or card. Every verified peso is logged gaslessly on Ethereum Sepolia, and payouts require itemized receipts and delivery photos.
              </p>

              {/* Primary Action Buttons */}
              <div className="bbdrts-hero-actions">
                <a href="#campaigns" className="bbdrts-btn-primary">
                  <span>Browse Campaigns</span>
                  <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>arrow_downward</span>
                </a>
                <a href="#radar-heatmap" className="bbdrts-btn-secondary">
                  <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>map</span>
                  <span>Live Operations Map</span>
                </a>
                <button
                  type="button"
                  className="bbdrts-btn-ghost"
                  onClick={() => (onSignIn ? onSignIn('donor') : (onConnect && onConnect('donor', 'login')))}
                >
                  <span>Open Portal</span>
                  <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>north_east</span>
                </button>
              </div>

              {/* ── Clean Vercel Hairline Stat Strip (Strict Monochrome) ── */}
              <div className="bbdrts-hero-stats-strip">
                <div className="bbdrts-hero-stat-item">
                  <div className="bbdrts-hero-stat-val">82</div>
                  <div className="bbdrts-hero-stat-lbl">Provinces Covered</div>
                </div>
                <div className="bbdrts-hero-stat-sep" />
                <div className="bbdrts-hero-stat-item">
                  <div className={`bbdrts-hero-stat-val ${animatedPhp.isBumping ? 'is-live-bump' : ''}`}>
                    ₱{animatedPhp.value.toLocaleString()}
                  </div>
                  <div className="bbdrts-hero-stat-lbl">Total Raised</div>
                </div>
                <div className="bbdrts-hero-stat-sep" />
                <div className="bbdrts-hero-stat-item">
                  <div className={`bbdrts-hero-stat-val ${animatedDonors.isBumping ? 'is-live-bump' : ''}`}>
                    {animatedDonors.value.toLocaleString()}
                  </div>
                  <div className="bbdrts-hero-stat-lbl">Total Donors</div>
                </div>
                <div className="bbdrts-hero-stat-sep" />
                <div
                  className="bbdrts-hero-stat-item clickable"
                  onClick={() => (onOpenNgoDirectory ? onOpenNgoDirectory() : (onOpenNgoProfile && onOpenNgoProfile(3)))}
                  title="Click to browse all verified & accredited NGOs"
                >
                  <div className={`bbdrts-hero-stat-val ${animatedOrgs.isBumping ? 'is-live-bump' : ''}`}>
                    <span>{animatedOrgs.value} Verified</span>
                    <span className="material-symbols-outlined" style={{ fontSize: '12px' }}>open_in_new</span>
                  </div>
                  <div className="bbdrts-hero-stat-lbl">Accredited NGOs</div>
                </div>
                <div className="bbdrts-hero-stat-sep" />
                <div className="bbdrts-hero-stat-item">
                  <div className="bbdrts-hero-stat-val">100%</div>
                  <div className="bbdrts-hero-stat-lbl">On-Chain Audited</div>
                </div>
              </div>
            </div>

            {/* ── RIGHT COLUMN: Interactive 3D Vercel UI Blockchain Donation Process Visualizer ── */}
            <div className="bbdrts-hero-right">
              {/* Top Floating Walkthrough Control Header (Zero Card Bloat, Immediately Above the Fold) */}
              <div className={`bdr-sim-topbar ${isSimVisualActive ? 'is-live' : ''} ${simExiting ? 'is-sim-exiting' : ''}`}>
                <div className="bdr-sim-topbar-status">
                  <span className={`bdr-sim-topbar-dot ${simState === 'playing' ? 'is-pulsing' : simState === 'complete' ? 'is-done' : ''}`} />
                  <span key={`head-${simState}-${activeFlowStep}`} className="bdr-sim-topbar-label">
                    {simState === 'complete'
                      ? 'FULL CYCLE VERIFIED · 100% ON-CHAIN'
                      : isSimVisualActive
                        ? SIM_STAGE_HEADLINES[activeFlowStep]
                        : 'INTERACTIVE PROOF PIPELINE'}
                  </span>
                </div>

                <div className="bdr-sim-topbar-actions">
                  {(simState === 'playing' || simState === 'paused') && (
                    <button
                      type="button"
                      className="bdr-sim-icon-reset"
                      onClick={resetFlowSimulation}
                      title="Reset walkthrough"
                      aria-label="Reset walkthrough"
                    >
                      <svg width="11" height="11" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                        <path d="M3 8A5 5 0 1 1 4.46 11.54M3 12V8.5H6.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                  )}
                  <button
                    type="button"
                    className={`bdr-sim-play-btn ${simState === 'playing' ? 'is-playing' : simState === 'idle' ? 'is-idle-cta' : ''}`}
                    onClick={toggleFlowSimulation}
                  >
                    {simState === 'playing' ? (
                      <>
                        <svg width="10" height="10" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                          <rect x="3" y="2.5" width="3.5" height="11" rx="1" />
                          <rect x="9.5" y="2.5" width="3.5" height="11" rx="1" />
                        </svg>
                        <span>Pause</span>
                      </>
                    ) : simState === 'paused' ? (
                      <>
                        <svg width="10" height="10" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                          <path d="M4 2.75L13 8L4 13.25V2.75Z" />
                        </svg>
                        <span>Resume</span>
                      </>
                    ) : simState === 'complete' ? (
                      <>
                        <svg width="11" height="11" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                          <path d="M3 8A5 5 0 1 1 4.46 11.54M3 12V8.5H6.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <span>Replay Flow</span>
                      </>
                    ) : (
                      <>
                        <svg width="10" height="10" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                          <path d="M4 2.75L13 8L4 13.25V2.75Z" />
                        </svg>
                        <span>Watch How It Works</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div
                ref={tiltStageRef}
                className="bdr-tilt-stage"
                onMouseMove={handleVisualizerMouseMove}
                onMouseLeave={handleVisualizerMouseLeave}
              >
                <div
                  className={`bdr-process-visualizer ${isSimVisualActive ? `is-simulating sim-step-${activeFlowStep}` : ''} ${simState === 'playing' || simState === 'paused' ? 'is-spotlight-mode' : ''} ${simState === 'paused' ? 'is-sim-paused' : ''} ${simState === 'complete' ? 'is-sim-complete' : ''} ${simExiting ? 'is-sim-exiting' : ''}`}
                  ref={visualizerRef}
                >
                  {/* Bounded Architectural Dot-Matrix Backdrop (Strict Vercel Geist Monochrome) */}
                  <div className="bdr-process-backdrop" aria-hidden="true" />
                  {/* Reactive Stage-Tracking Emerald Energy Field during Live Simulation */}
                  {isSimVisualActive && (
                    <div
                      className={`bdr-sim-ambient-field stage-${simState === 'complete' ? 'complete' : activeFlowStep}`}
                      aria-hidden="true"
                    />
                  )}
                  {/* Subtle Interactive Monochrome Cursor Sheen */}
                  <div className="bdr-tilt-glare" aria-hidden="true" />

                  {/* 60fps Traveling Payload Capsule (Positioned directly by rAF engine; freezes accurately mid-flight on Pause) */}
                  <div ref={payloadPillRef} className="bdr-sim-payload-pill" style={{ opacity: 0 }} aria-hidden="true">
                    <span className="bdr-sim-payload-dot" />
                    <span ref={payloadPillTextRef}>₱5,000</span>
                  </div>

                  {/* SVG Base Architectural Connecting Pipeline Bus (Height 126 + 28 + 86 + 28 + 112 = 380) */}
                  <svg className="bdr-flow-svg" viewBox="0 0 480 380" preserveAspectRatio="none" fill="none" aria-hidden="true">
                    {/* Base Structural Circuit Rails (Always Crisp Monochrome) */}
                    <path
                      ref={pathDonateRef}
                      d="M 0 63 H -10 A 10 10 0 0 0 -20 73 V 187 A 10 10 0 0 0 -10 197 H 0"
                      className={!isSimVisualActive && activeFlowStep === 'donate' ? 'bdr-wire-active' : 'bdr-wire-inflow'}
                    />
                    <path
                      ref={pathH1Ref}
                      d="M 102 197 H 126"
                      className="bdr-wire-idle"
                      opacity={isSimVisualActive ? 0.55 : 0}
                    />
                    <path
                      ref={pathH2Ref}
                      d="M 228 197 H 252"
                      className="bdr-wire-idle"
                      opacity={isSimVisualActive ? 0.55 : 0}
                    />
                    <path
                      ref={pathRecordRef}
                      d="M 303 240 V 244 A 10 10 0 0 1 293 254 H 61 A 10 10 0 0 0 51 264 V 268"
                      className={!isSimVisualActive && activeFlowStep === 'record' ? 'bdr-wire-active' : 'bdr-wire-inflow'}
                    />
                    {/* Active-Step Precision Drop Bus linking Donate / Verify / Track cleanly down to Bottom Detail Card (51,268) */}
                    {activeFlowStep === 'donate' && (
                      <path
                        d="M 51 240 V 268"
                        className={isSimVisualActive ? 'bdr-wire-sim-subbus' : 'bdr-wire-active'}
                      />
                    )}
                    {activeFlowStep === 'verify' && (
                      <path
                        d="M 177 240 V 244 A 10 10 0 0 1 167 254 H 61 A 10 10 0 0 0 51 264 V 268"
                        className={isSimVisualActive ? 'bdr-wire-sim-subbus' : 'bdr-wire-active'}
                      />
                    )}
                    {activeFlowStep === 'track' && (
                      <path
                        d={
                          isSimVisualActive
                            ? 'M 429 240 V 244 A 10 10 0 0 1 419 254 H 293'
                            : 'M 429 240 V 244 A 10 10 0 0 1 419 254 H 61 A 10 10 0 0 0 51 264 V 268'
                        }
                        className={isSimVisualActive ? 'bdr-wire-sim-subbus' : 'bdr-wire-active'}
                      />
                    )}
                    <path
                      ref={pathH3Ref}
                      d="M 354 197 H 378"
                      className="bdr-wire-idle"
                      opacity={isSimVisualActive ? 0.55 : 0}
                    />
                    <path
                      ref={pathTrackRef}
                      d="M 480 197 H 490 A 10 10 0 0 0 500 187 V 73 A 10 10 0 0 0 490 63 H 480"
                      className={!isSimVisualActive && activeFlowStep === 'track' ? 'bdr-wire-active' : 'bdr-wire-inflow'}
                    />

                    {/* Ambient Idle Wire Pulses (Visible ONLY when idle so live rAF laser trails own the stage during playback) */}
                    {!isSimVisualActive && (
                      <>
                        <path
                          d="M 0 63 H -10 A 10 10 0 0 0 -20 73 V 187 A 10 10 0 0 0 -10 197 H 0"
                          className="bdr-wire-active bdr-wire-pulse"
                        />
                        <path
                          d={
                            activeFlowStep === 'donate'
                              ? 'M 51 240 V 268'
                              : activeFlowStep === 'verify'
                                ? 'M 177 240 V 244 A 10 10 0 0 1 167 254 H 61 A 10 10 0 0 0 51 264 V 268'
                                : activeFlowStep === 'track'
                                  ? 'M 429 240 V 244 A 10 10 0 0 1 419 254 H 61 A 10 10 0 0 0 51 264 V 268'
                                  : 'M 303 240 V 244 A 10 10 0 0 1 293 254 H 61 A 10 10 0 0 0 51 264 V 268'
                          }
                          className="bdr-wire-active bdr-wire-pulse wire-delay-1"
                        />
                        <path
                          d="M 480 197 H 490 A 10 10 0 0 0 500 187 V 73 A 10 10 0 0 0 490 63 H 480"
                          className="bdr-wire-active bdr-wire-pulse wire-delay-2"
                        />
                      </>
                    )}

                    {/* Synchronized 60fps Emerald Laser Trails (Drawn in 1:1 lockstep right behind the comet orb) */}
                    <path
                      ref={trailDonateRef}
                      d="M 0 63 H -10 A 10 10 0 0 0 -20 73 V 187 A 10 10 0 0 0 -10 197 H 0"
                      className="bdr-wire-sim-laser"
                      style={{ opacity: 0 }}
                    />
                    <path
                      ref={trailH1Ref}
                      d="M 102 197 H 126"
                      className="bdr-wire-sim-laser"
                      style={{ opacity: 0 }}
                    />
                    <path
                      ref={trailH2Ref}
                      d="M 228 197 H 252"
                      className="bdr-wire-sim-laser"
                      style={{ opacity: 0 }}
                    />
                    <path
                      ref={trailRecordRef}
                      d="M 303 240 V 244 A 10 10 0 0 1 293 254 H 61 A 10 10 0 0 0 51 264 V 268"
                      className="bdr-wire-sim-laser"
                      style={{ opacity: 0 }}
                    />
                    <path
                      ref={trailH3Ref}
                      d="M 354 197 H 378"
                      className="bdr-wire-sim-laser"
                      style={{ opacity: 0 }}
                    />
                    <path
                      ref={trailTrackRef}
                      d="M 480 197 H 490 A 10 10 0 0 0 500 187 V 73 A 10 10 0 0 0 490 63 H 480"
                      className="bdr-wire-sim-laser"
                      style={{ opacity: 0 }}
                    />
                  </svg>

                  {/* Top Z-Index SVG Overlay: Unclipped Hardware Ports, Arrival Impact Ripples & 60fps Comet Orb */}
                  <svg className="bdr-flow-svg bdr-flow-svg-overlay" viewBox="0 0 480 380" preserveAspectRatio="none" fill="none" aria-hidden="true">
                    <defs>
                      <filter id="bdrPacketGlow" x="-120%" y="-120%" width="340%" height="340%">
                        <feGaussianBlur stdDeviation="3.2" result="blur" />
                        <feMerge>
                          <feMergeNode in="blur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                    </defs>

                    {/* Helper path + intake laser beam dropping vertically from port (51,268) right INSIDE the open 3D cube (49,322) */}
                    <path
                      ref={pathRecordDropRef}
                      d="M 51 268 C 51 286 49 302 49 322"
                      fill="none"
                      stroke="none"
                    />
                    <path
                      ref={trailRecordDropRef}
                      d="M 51 268 C 51 286 49 302 49 322"
                      className="bdr-wire-sim-drop-beam"
                      style={{ opacity: 0 }}
                    />

                    {/* Arrival Impact Shockwave Rings on Every Major Handoff Port */}
                    {isSimVisualActive && activeFlowStep === 'donate' && simMicroPhase >= 1 && (
                      <circle key={`shock-don-${simRunId}`} cx="0" cy="197" r="3.2" className="bdr-sim-shockwave-ring soft" />
                    )}
                    {isSimVisualActive && activeFlowStep === 'verify' && (
                      <circle key={`shock-ver-${simRunId}`} cx="126" cy="197" r="3.2" className="bdr-sim-shockwave-ring soft" />
                    )}
                    {isSimVisualActive && activeFlowStep === 'record' && (
                      <circle key={`shock-rec-in-${simRunId}`} cx="252" cy="197" r="3.2" className="bdr-sim-shockwave-ring soft" />
                    )}
                    {isSimVisualActive && activeFlowStep === 'record' && simMicroPhase >= 1 && (
                      <circle key={`shock-rec-${simRunId}`} cx="51" cy="268" r="3.2" className="bdr-sim-shockwave-ring soft" />
                    )}
                    {isSimVisualActive && activeFlowStep === 'record' && simMicroPhase >= 2 && (
                      <circle key={`shock-rec-seal-${simRunId}`} cx="49" cy="322" r="4" className="bdr-sim-shockwave-ring" />
                    )}
                    {isSimVisualActive && activeFlowStep === 'track' && (
                      <circle key={`shock-trk-in-${simRunId}`} cx="378" cy="197" r="3.2" className="bdr-sim-shockwave-ring soft" />
                    )}
                    {simCredited && (
                      <circle key={`shock-top-${simRunId}`} cx="480" cy="63" r="4" className="bdr-sim-shockwave-ring" />
                    )}

                    {/* Hardware Port Nodes (Top card edge ports hide cleanly on hover so < and > arrows are never overlaid) */}
                    <circle
                      cx="0"
                      cy="63"
                      r="2.75"
                      className={`bdr-port-node active ${isSimVisualActive ? 'is-sim-lit' : ''} ${isHeroCardHovered ? 'is-hidden-for-nav' : ''}`}
                    />
                    <circle cx="0" cy="197" r="2.75" className={`bdr-port-node active ${isSimVisualActive && (simStepIdx > 0 || simMicroPhase >= 1 || simState === 'complete') ? 'is-sim-lit' : ''}`} />
                    {activeFlowStep === 'donate' && (
                      <circle cx="51" cy="240" r="2.6" className={`bdr-port-node active ${isSimVisualActive ? 'is-sim-lit' : ''}`} />
                    )}
                    {activeFlowStep === 'verify' && (
                      <circle cx="177" cy="240" r="2.6" className={`bdr-port-node active ${isSimVisualActive ? 'is-sim-lit' : ''}`} />
                    )}
                    <circle
                      cx="303"
                      cy="240"
                      r="2.75"
                      className={`bdr-port-node ${activeFlowStep === 'record' ? 'active' : ''} ${isSimVisualActive && (simStepIdx >= 2 || simState === 'complete') ? 'is-sim-lit' : ''}`}
                    />
                    {activeFlowStep === 'track' && (
                      <circle cx="429" cy="240" r="2.6" className={`bdr-port-node active ${isSimVisualActive ? 'is-sim-lit' : ''}`} />
                    )}
                    <circle
                      cx="51"
                      cy="268"
                      r="2.75"
                      className={`bdr-port-node active ${isSimVisualActive ? 'is-sim-lit' : ''}`}
                    />
                    <circle cx="480" cy="197" r="2.75" className={`bdr-port-node ${activeFlowStep === 'track' ? 'active' : ''} ${isSimVisualActive && (simStepIdx >= 3 || simState === 'complete') ? 'is-sim-lit' : ''}`} />
                    <circle
                      cx="480"
                      cy="63"
                      r="2.75"
                      className={`bdr-port-node ${activeFlowStep === 'track' ? 'active' : ''} ${simCredited ? 'is-sim-lit' : ''} ${isHeroCardHovered ? 'is-hidden-for-nav' : ''}`}
                    />

                    {/* True 60fps Traveling Energy Comet Orb (Unclipped Above Cards & Arrows) */}
                    <g ref={packetGroupRef} style={{ opacity: 0 }}>
                      <circle r="11" className="bdr-sim-packet-halo" />
                      <circle r="4.8" className="bdr-sim-packet-orb" filter="url(#bdrPacketGlow)" />
                      <circle r="2" className="bdr-sim-packet-core" />
                    </g>
                  </svg>

                  {/* 1. Top Card: Randomized Live Relief Campaign Showcase */}
                  <div
                    className={`bdr-campaign-card ${isSimVisualActive ? 'is-sim-active' : ''} ${simCredited ? 'is-sim-credited' : ''} ${isSimVisualActive && activeFlowStep === 'donate' ? 'is-sim-sending' : ''} ${isSimVisualActive && activeFlowStep === 'verify' ? 'is-sim-verifying' : ''} ${isCampProofSealed ? 'is-sim-sealed' : ''}`}
                    onMouseEnter={() => {
                      heroHoveredRef.current = true;
                      clearAutoAdvanceTimer();
                      setIsHeroCardHovered(true);
                    }}
                    onMouseLeave={() => {
                      heroHoveredRef.current = false;
                      setIsHeroCardHovered(false);
                    }}
                  >
                    {/* Clipped inner light-sweep layer (preserves overflow:visible for arrows) */}
                    <div className="bdr-campaign-fx-layer" aria-hidden="true">
                      {isSimVisualActive && activeFlowStep === 'donate' && (
                        <span key={`camp-dispatch-${simRunId}`} className="bdr-campaign-sweep is-dispatch" />
                      )}
                      {simCredited && (
                        <span key={`camp-credit-wave-${simRunId}`} className="bdr-campaign-sweep is-credit-wave" />
                      )}
                    </div>
                    <button
                      type="button"
                      className="bdr-campaign-nav-btn prev"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        heroHoveredRef.current = true;
                        clearAutoAdvanceTimer();
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        e.currentTarget.blur();
                        advanceHeroSlide('prev');
                      }}
                      aria-label="Previous campaign"
                      title="Previous campaign"
                    >
                      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                        <path d="M10 3.5L5.5 8L10 12.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>

                    {/* Fixed Thumbnail Container with smooth cross-dissolve & live stage overlays */}
                    <div className={`bdr-campaign-thumb-wrap ${isSimVisualActive ? 'is-sim-thumb' : ''} ${simCredited ? 'is-credited-thumb' : ''}`}>
                      <img
                        key={`thumb-${heroSlider.seq}`}
                        src={activeMetrics.imageUrl}
                        onError={(e) => { e.currentTarget.src = '/hero_relief_command.jpg'; }}
                        alt={activeHeroCampaign?.title || 'Relief campaign'}
                        className={`bdr-campaign-thumb ${heroSlider.seq > 0 ? 'is-entering' : ''}`}
                      />
                      {exitingHeroSlide && exitingMetrics && (
                        <img
                          key={`thumb-exit-${exitingHeroSlide.seq}`}
                          src={exitingMetrics.imageUrl}
                          onError={(e) => { e.currentTarget.src = '/hero_relief_command.jpg'; }}
                          alt=""
                          aria-hidden="true"
                          className="bdr-campaign-thumb is-exiting"
                        />
                      )}
                      {isSimVisualActive && (
                        <span className="bdr-campaign-thumb-live" aria-hidden="true">
                          <span className="bdr-thumb-live-dot" />
                          <span>LIVE</span>
                        </span>
                      )}
                      {isCampProofSealed && (
                        <span key={`thumb-proof-${simRunId}`} className="bdr-campaign-thumb-proof" aria-hidden="true">
                          0x8f32…c41e
                        </span>
                      )}
                    </div>

                    <div className="bdr-campaign-info">
                      {/* Clean text slide transition zone */}
                      <div className="bdr-campaign-text-stage">
                        <div
                          key={`text-${heroSlider.seq}`}
                          className={`bdr-campaign-text-pane ${heroSlider.seq > 0 ? `is-entering dir-${heroSlider.direction}` : ''}`}
                        >
                          <HeroCampaignTextPane
                            camp={activeHeroCampaign}
                            categoryLabel={activeMetrics.categoryLabel}
                            orgName={activeMetrics.orgName}
                            ngoState={campNgoState}
                          />
                        </div>
                        {exitingHeroSlide && exitingMetrics && (
                          <div
                            key={`text-exit-${exitingHeroSlide.seq}`}
                            className={`bdr-campaign-text-pane is-exiting dir-${exitingHeroSlide.direction}`}
                            aria-hidden="true"
                          >
                            <HeroCampaignTextPane
                              camp={exitingHeroSlide.camp}
                              categoryLabel={exitingMetrics.categoryLabel}
                              orgName={exitingMetrics.orgName}
                            />
                          </div>
                        )}
                      </div>

                      {/* Stationary Progress Track: ONLY the inner fill animates width up/down */}
                      <div className="bdr-campaign-progress-wrap">
                        <div className="bdr-campaign-progress-bar">
                          <div
                            className={`bdr-campaign-progress-fill ${simCredited ? 'is-sim-boosted' : ''}`}
                            style={{ width: `${Math.min(100, Math.max(0, Number(activeMetrics.pct) || 0))}%` }}
                          />
                        </div>
                        <div className="bdr-campaign-metric-stage">
                          <div
                            key={`metric-${heroSlider.seq}`}
                            className={`bdr-campaign-metric-row ${heroSlider.seq > 0 ? 'is-entering' : ''}`}
                          >
                            <HeroMetricRow metrics={activeMetrics} simBonusPhp={simCredited ? SIM_DONATION_PHP : 0} />
                          </div>
                          {exitingHeroSlide && exitingMetrics && (
                            <div
                              key={`metric-exit-${exitingHeroSlide.seq}`}
                              className="bdr-campaign-metric-row is-exiting"
                              aria-hidden="true"
                            >
                              <HeroMetricRow metrics={exitingMetrics} />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="bdr-campaign-nav-btn next"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        heroHoveredRef.current = true;
                        clearAutoAdvanceTimer();
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        e.currentTarget.blur();
                        advanceHeroSlide('next');
                      }}
                      aria-label="Next campaign"
                      title="Next campaign"
                    >
                      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                        <path d="M6 3.5L10.5 8L6 12.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                  </div>

                  {/* 2. Middle Row: 4-Stage Transaction Flow Steps */}
                  <div className="bdr-flow-steps-row">
                    {/* Step 1: Donate */}
                    <button
                      type="button"
                      className={`bdr-flow-step-btn ${activeFlowStep === 'donate' ? 'active' : ''} ${isSimVisualActive && activeFlowStep === 'donate' && simState !== 'complete' ? `is-sim-focus is-donating tile-phase-${simMicroPhase}` : ''} ${completedStepCount >= 1 ? 'is-sim-done' : ''}`}
                      onClick={() => handleSelectFlowStep('donate')}
                      title="Step 1: Send donation"
                    >
                      {completedStepCount >= 1 && (
                        <span className="bdr-step-done-dot" aria-hidden="true">
                          <svg width="8" height="8" viewBox="0 0 12 12" fill="none">
                            <path d="M2.5 6.3L4.8 8.6L9.5 3.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="bdr-done-check-stroke" />
                          </svg>
                        </span>
                      )}
                      <div className="bdr-step-icon-box">
                        <svg width="26" height="22" viewBox="0 0 26 22" fill="none" className="bdr-tile-card-svg">
                          {/* Contactless NFC arcs + rising transfer spark above card */}
                          <path d="M16.5 4.2A4.2 4.2 0 0 1 20.6 6.2" className="bdr-tile-nfc n1" />
                          <path d="M18 2A6.6 6.6 0 0 1 22.8 5" className="bdr-tile-nfc n2" />
                          <circle cx="13" cy="6.5" r="2.2" className="bdr-tile-coin-spark" />
                          <g className="bdr-tile-card-body">
                            <rect x="3" y="6.5" width="20" height="14" rx="2.6" stroke="currentColor" strokeWidth="1.5" />
                            <line x1="3.2" y1="11" x2="22.8" y2="11" stroke="currentColor" strokeWidth="1.5" />
                            <rect x="6" y="14.6" width="4.8" height="2.2" rx="0.6" fill="currentColor" className="bdr-tile-card-chip" />
                            <circle cx="18.6" cy="15.7" r="1.4" fill="currentColor" className="bdr-tile-card-led" />
                          </g>
                        </svg>
                      </div>
                      <span className="bdr-step-label">Donate</span>
                      <span
                        ref={(el) => { tileBarRefs.current[0] = el; }}
                        className="bdr-step-tile-bar"
                        aria-hidden="true"
                      />
                    </button>

                    <div className={`bdr-step-arrow ${activeFlowStep === 'verify' ? 'lit' : ''} ${isSimVisualActive && completedStepCount >= 1 ? 'is-sim-lit' : ''}`} aria-hidden="true">
                      <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                        <path d="M3.5 8H12.5M12.5 8L8.5 4M12.5 8L8.5 12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>

                    {/* Step 2: Verify */}
                    <button
                      type="button"
                      className={`bdr-flow-step-btn ${activeFlowStep === 'verify' ? 'active' : ''} ${isSimVisualActive && activeFlowStep === 'verify' && simState !== 'complete' ? `is-sim-focus is-scanning tile-phase-${simMicroPhase}` : ''} ${completedStepCount >= 2 ? 'is-sim-done' : ''}`}
                      onClick={() => handleSelectFlowStep('verify')}
                      title="Step 2: Receipt & NGO check"
                    >
                      {completedStepCount >= 2 && (
                        <span className="bdr-step-done-dot" aria-hidden="true">
                          <svg width="8" height="8" viewBox="0 0 12 12" fill="none">
                            <path d="M2.5 6.3L4.8 8.6L9.5 3.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="bdr-done-check-stroke" />
                          </svg>
                        </span>
                      )}
                      <div className="bdr-step-icon-box">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="bdr-tile-shield-svg">
                          {/* Micro targeting reticle corners scoped neatly around shield */}
                          <path d="M3 7V4H6M18 4H21V7M21 17V20H18M6 20H3V17" className="bdr-tile-reticle" />
                          <g className="bdr-tile-shield-body">
                            <path d="M12 2.75L4.75 6.25V11.75C4.75 16.25 7.85 20.25 12 21.75C16.15 20.25 19.25 16.25 19.25 11.75V6.25L12 2.75Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" className="bdr-tile-shield-shell" />
                            <path d="M8.75 12.25L11 14.5L15.5 9.75" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="bdr-tile-shield-check" />
                          </g>
                          {/* Icon-scoped laser beam (never crosses over the Verify text) */}
                          <line x1="4" y1="6" x2="20" y2="6" className="bdr-tile-shield-laser" />
                        </svg>
                      </div>
                      <span className="bdr-step-label">Verify</span>
                      <span
                        ref={(el) => { tileBarRefs.current[1] = el; }}
                        className="bdr-step-tile-bar"
                        aria-hidden="true"
                      />
                    </button>

                    <div className={`bdr-step-arrow ${activeFlowStep === 'record' ? 'lit' : ''} ${isSimVisualActive && completedStepCount >= 2 ? 'is-sim-lit' : ''}`} aria-hidden="true">
                      <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                        <path d="M3.5 8H12.5M12.5 8L8.5 4M12.5 8L8.5 12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>

                    {/* Step 3: Record on Blockchain (Primary Default Active) */}
                    <button
                      type="button"
                      className={`bdr-flow-step-btn ${activeFlowStep === 'record' ? 'active' : ''} ${isSimVisualActive && activeFlowStep === 'record' && simState !== 'complete' ? `is-sim-focus is-sealing tile-phase-${simMicroPhase}` : ''} ${completedStepCount >= 3 ? 'is-sim-done' : ''}`}
                      onClick={() => handleSelectFlowStep('record')}
                      title="Step 3: Save permanent public record"
                    >
                      {completedStepCount >= 3 && (
                        <span className="bdr-step-done-dot" aria-hidden="true">
                          <svg width="8" height="8" viewBox="0 0 12 12" fill="none">
                            <path d="M2.5 6.3L4.8 8.6L9.5 3.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="bdr-done-check-stroke" />
                          </svg>
                        </span>
                      )}
                      <div className="bdr-step-icon-box">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="bdr-tile-cube-svg">
                          {/* Hexagonal lock perimeter pulse scoped cleanly around cube */}
                          <polygon points="12,1.5 21.2,6.7 21.2,17.3 12,22.5 2.8,17.3 2.8,6.7" className="bdr-tile-hex-lock" />
                          <polygon points="12,3.25 19.75,7.5 12,11.75 4.25,7.5" className="bdr-cube-face-top bdr-tile-face-top" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                          <polygon points="4.25,7.5 12,11.75 12,20.5 4.25,16.25" className="bdr-cube-face-left bdr-tile-face-left" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                          <polygon points="12,11.75 19.75,7.5 19.75,16.25 12,20.5" className="bdr-cube-face-right bdr-tile-face-right" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                          <circle cx="12" cy="11.75" r="1.5" className="bdr-tile-cube-core" />
                        </svg>
                      </div>
                      <span className="bdr-step-label">Record</span>
                      <span
                        ref={(el) => { tileBarRefs.current[2] = el; }}
                        className="bdr-step-tile-bar"
                        aria-hidden="true"
                      />
                    </button>

                    <div className={`bdr-step-arrow ${activeFlowStep === 'track' ? 'lit' : ''} ${isSimVisualActive && completedStepCount >= 3 ? 'is-sim-lit' : ''}`} aria-hidden="true">
                      <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                        <path d="M3.5 8H12.5M12.5 8L8.5 4M12.5 8L8.5 12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>

                    {/* Step 4: Track */}
                    <button
                      type="button"
                      className={`bdr-flow-step-btn ${activeFlowStep === 'track' ? 'active' : ''} ${isSimVisualActive && activeFlowStep === 'track' && simState !== 'complete' ? `is-sim-focus is-tracking tile-phase-${simMicroPhase}` : ''} ${completedStepCount >= 4 ? 'is-sim-done' : ''}`}
                      onClick={() => handleSelectFlowStep('track')}
                      title="Step 4: Track aid delivery"
                    >
                      {completedStepCount >= 4 && (
                        <span className="bdr-step-done-dot" aria-hidden="true">
                          <svg width="8" height="8" viewBox="0 0 12 12" fill="none">
                            <path d="M2.5 6.3L4.8 8.6L9.5 3.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="bdr-done-check-stroke" />
                          </svg>
                        </span>
                      )}
                      <div className="bdr-step-icon-box">
                        <svg width="24" height="22" viewBox="0 0 24 22" fill="none" className="bdr-track-bars-svg">
                          {/* Rising trendline + live beacon dot above the 3 bars */}
                          <path d="M4.5 12.2L11.5 8.2L18.5 3.6" className="bdr-tile-trend-line" />
                          <circle cx="18.5" cy="3.6" r="2" className="bdr-tile-live-dot" />
                          <rect x="3" y="13.5" width="3.8" height="6.5" rx="0.9" fill="currentColor" opacity="0.65" className="bdr-bar-1" />
                          <rect x="10" y="9.8" width="3.8" height="10.2" rx="0.9" fill="currentColor" opacity="0.85" className="bdr-bar-2" />
                          <rect x="17" y="6.2" width="3.8" height="13.8" rx="0.9" fill="currentColor" className="bdr-bar-3" />
                        </svg>
                      </div>
                      <span className="bdr-step-label">Track</span>
                      <span
                        ref={(el) => { tileBarRefs.current[3] = el; }}
                        className="bdr-step-tile-bar"
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  {/* 3. Bottom Card: Idle Detail Readout -> Live Cinematic Storyboard Panel (Exact 112px Lock) */}
                  <div className={`bdr-record-card ${isSimVisualActive ? `is-sim-live sim-mode-${activeFlowStep}` : ''} ${isSimVisualActive && !stepDetails.isPending ? 'is-step-confirmed' : ''}`}>
                    {/* Left: Stage-Specific Phase-Choreographed Mini-Film */}
                    <div
                      className={`bdr-record-cube-col is-stage-${activeFlowStep} ${isSimVisualActive ? `is-sim-stage sim-phase-${simState === 'complete' ? 3 : simMicroPhase}` : ''} ${simState === 'complete' ? 'is-sim-complete' : ''} ${isSimVisualActive && activeFlowStep === 'verify' && stepDetails.isPending ? 'is-ocr-scanning' : ''} ${isSimVisualActive && activeFlowStep === 'record' ? 'is-block-sealing' : ''} ${isSimVisualActive && !stepDetails.isPending ? 'is-stage-locked' : ''}`}
                    >
                      {activeFlowStep === 'donate' ? (
                        <svg key={`stage-donate-${simRunId}`} className="bdr-stage-svg bdr-stage-donate-svg" viewBox="0 0 66 66" fill="none" aria-hidden="true">
                          <defs>
                            <clipPath id="bdrDonateRailClip">
                              <rect x="6" y="34" width="54" height="28" rx="4" />
                            </clipPath>
                          </defs>
                          {/* Top Campaign Escrow Vault Slot */}
                          <rect x="16" y="7" width="34" height="10" rx="3" className="bdr-vault-slot" />
                          <line x1="22" y1="12" x2="44" y2="12" className="bdr-vault-slit" />
                          {/* Deposit Ripples expanding from Vault */}
                          <circle cx="33" cy="14" r="7" className="bdr-pay-ripple r1" />
                          <circle cx="33" cy="14" r="11" className="bdr-pay-ripple r2" />
                          {/* Upward Animated Transfer Beam */}
                          <line x1="33" y1="36" x2="33" y2="16" className="bdr-pay-stream" />
                          {/* Dual Staggered Rising PHP Coins flowing from chosen payment rail into Escrow Vault */}
                          <g className="bdr-pay-coin-main c1">
                            <circle cx="33" cy="31" r="7.5" className="bdr-pay-coin-bg" />
                            <text x="33" y="34.5" textAnchor="middle" className="bdr-pay-coin-glyph">₱</text>
                          </g>
                          <g className="bdr-pay-coin-main c2">
                            <circle cx="33" cy="31" r="6" className="bdr-pay-coin-bg" />
                            <text x="33" y="34" textAnchor="middle" className="bdr-pay-coin-glyph small">₱</text>
                          </g>
                          <circle cx="24" cy="34" r="2.1" className="bdr-pay-spark p1" />
                          <circle cx="42" cy="34" r="2.1" className="bdr-pay-spark p2" />
                          {/* Contactless NFC Waves above chosen payment method */}
                          <path d="M27 36.5A8 8 0 0 1 39 36.5" className="bdr-nfc-arc a1" />
                          <path d="M23.5 34.2A12 12 0 0 1 42.5 34.2" className="bdr-nfc-arc a2" />

                          {/* 4-Method Smooth Sliding Payment Rail Carousel (1:1 synced with segmented glider) */}
                          <g clipPath="url(#bdrDonateRailClip)">
                            <g className="bdr-donate-card-group">
                              <g
                                className="bdr-donate-rail-track"
                                style={{ transform: `translateX(${-displayRailIdx * 54}px)` }}
                              >
                                {/* Slot 0: GCash Smartphone E-Wallet */}
                                <g transform="translate(0, 0)">
                                  <rect x="20.5" y="36.5" width="25" height="23.5" rx="4" className="bdr-rail-obj-shell rail-gcash" />
                                  <rect x="23" y="39" width="20" height="16.5" rx="2" className="bdr-rail-phone-screen" />
                                  <circle cx="33" cy="47.2" r="5.6" className="bdr-rail-emblem-ring rail-gcash" />
                                  <text x="33" y="50.4" textAnchor="middle" className="bdr-rail-emblem-glyph rail-gcash">G</text>
                                  <line x1="29.5" y1="57.8" x2="36.5" y2="57.8" className="bdr-rail-phone-bar" />
                                </g>

                                {/* Slot 1: Maya Digital Wallet Card */}
                                <g transform="translate(54, 0)">
                                  <rect x="12" y="38.5" width="42" height="21" rx="4.5" className="bdr-rail-obj-shell rail-maya" />
                                  <rect x="15.5" y="42" width="14" height="14" rx="3" className="bdr-rail-emblem-box rail-maya" />
                                  <text x="22.5" y="52" textAnchor="middle" className="bdr-rail-emblem-glyph rail-maya">m</text>
                                  <line x1="33.5" y1="45.5" x2="49.5" y2="45.5" className="bdr-rail-detail-line" />
                                  <line x1="33.5" y1="50" x2="44.5" y2="50" className="bdr-rail-detail-line dim" />
                                  <circle cx="48.5" cy="54" r="2.2" className="bdr-stage-card-dot" />
                                </g>

                                {/* Slot 2: Bank Building (InstaPay / PESONet) */}
                                <g transform="translate(108, 0)">
                                  <polygon points="33,36.8 50,43.2 16,43.2" className="bdr-rail-bank-roof" />
                                  <line x1="18" y1="43.5" x2="48" y2="43.5" className="bdr-rail-bank-beam" />
                                  <rect x="20.5" y="45" width="3.6" height="10" rx="0.8" className="bdr-rail-bank-pillar" />
                                  <rect x="27.6" y="45" width="3.6" height="10" rx="0.8" className="bdr-rail-bank-pillar" />
                                  <rect x="34.8" y="45" width="3.6" height="10" rx="0.8" className="bdr-rail-bank-pillar" />
                                  <rect x="41.9" y="45" width="3.6" height="10" rx="0.8" className="bdr-rail-bank-pillar" />
                                  <rect x="15.5" y="55.8" width="35" height="3.6" rx="1.4" className="bdr-rail-bank-base" />
                                </g>

                                {/* Slot 3: EMV Chip Credit / Debit Card */}
                                <g transform="translate(162, 0)">
                                  <rect x="12" y="38.5" width="42" height="21" rx="4" className="bdr-rail-obj-shell rail-card" />
                                  <line x1="12" y1="44.8" x2="54" y2="44.8" className="bdr-stage-card-stripe" />
                                  <rect x="16.5" y="48.2" width="9.5" height="7" rx="1.6" className="bdr-rail-emv-chip" />
                                  <line x1="16.5" y1="51.7" x2="26" y2="51.7" className="bdr-rail-emv-cut" />
                                  <line x1="21.2" y1="48.2" x2="21.2" y2="55.2" className="bdr-rail-emv-cut" />
                                  <circle cx="43.5" cy="52" r="3" className="bdr-rail-card-mc left" />
                                  <circle cx="47.3" cy="52" r="3" className="bdr-rail-card-mc right" />
                                </g>
                              </g>
                            </g>
                          </g>

                          {/* Vault Lock Checkmark Badge (pops & draws check in Phase 2+) */}
                          <g className="bdr-vault-check">
                            <circle cx="49" cy="12" r="6.5" className="bdr-ocr-seal-bg" />
                            <path d="M46.3 12.2L48.1 14L51.8 10.2" className="bdr-vault-check-path" />
                          </g>
                        </svg>
                      ) : activeFlowStep === 'verify' ? (
                        <svg key={`stage-verify-${simRunId}`} className="bdr-stage-svg bdr-stage-verify-svg" viewBox="0 0 66 66" fill="none" aria-hidden="true">
                          <defs>
                            <linearGradient id="bdrOcrCone" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#34d399" stopOpacity="0" />
                              <stop offset="100%" stopColor="#34d399" stopOpacity="0.36" />
                            </linearGradient>
                          </defs>
                          {/* AI Targeting Corner Brackets (snap inward to lock onto receipt) */}
                          <path d="M11 16V10H17M49 10H55V16M55 50V56H49M17 56H11V50" className="bdr-ocr-brackets" />
                          {/* Receipt Document */}
                          <g className="bdr-ocr-doc-group">
                            <path d="M17 13H41L49 21V53H17V13Z" className="bdr-ocr-doc" />
                            <path d="M41 13V21H49" className="bdr-ocr-fold" />
                            {/* Muted base receipt text lines */}
                            <line x1="22" y1="25" x2="36" y2="25" className="bdr-ocr-line-base" />
                            <line x1="22" y1="32" x2="43" y2="32" className="bdr-ocr-line-base" />
                            <line x1="22" y1="39" x2="39" y2="39" className="bdr-ocr-line-base" />
                            <line x1="22" y1="46" x2="34" y2="46" className="bdr-ocr-line-base" />
                            {/* Emerald OCR-extracted overlay lines drawing left-to-right sequentially */}
                            <line x1="22" y1="25" x2="36" y2="25" className="bdr-ocr-line-draw l1" />
                            <line x1="22" y1="32" x2="43" y2="32" className="bdr-ocr-line-draw l2" />
                            <line x1="22" y1="39" x2="39" y2="39" className="bdr-ocr-line-draw l3" />
                            <line x1="22" y1="46" x2="34" y2="46" className="bdr-ocr-line-draw l4" />
                          </g>
                          {/* Sweeping Laser + Soft Glow Cone (Sweeps full receipt height during Phase 0-1) */}
                          <g className="bdr-ocr-laser-group">
                            <rect x="14" y="0" width="38" height="12" fill="url(#bdrOcrCone)" />
                            <line x1="13" y1="12" x2="53" y2="12" className="bdr-ocr-laser-bar" />
                          </g>
                          {/* Verified Shield Stamp (Hidden in Phase 0-1, stamps & draws check in Phase 2+) */}
                          <g className="bdr-ocr-seal">
                            <circle cx="45" cy="45" r="10" className="bdr-ocr-seal-bg" />
                            <path d="M40.8 45.2L43.6 48L49.4 42.1" className="bdr-ocr-seal-check" />
                          </g>
                        </svg>
                      ) : activeFlowStep === 'track' ? (
                        <svg key={`stage-track-${simRunId}`} className="bdr-stage-svg bdr-stage-track-svg" viewBox="0 0 66 66" fill="none" aria-hidden="true">
                          <defs>
                            <linearGradient id="bdrRadarSweepGrad" x1="0" y1="0" x2="1" y2="1">
                              <stop offset="0%" stopColor="#34d399" stopOpacity="0.48" />
                              <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
                            </linearGradient>
                          </defs>
                          {/* Radar Crosshair Grid */}
                          <line x1="8" y1="31" x2="58" y2="31" className="bdr-radar-axis" />
                          <line x1="33" y1="6" x2="33" y2="56" className="bdr-radar-axis" />
                          <circle cx="33" cy="31" r="24" className="bdr-radar-ring-outer" />
                          <circle cx="33" cy="31" r="14" className="bdr-radar-ring-mid" />
                          {/* 360-Degree Rotating Live Geospatial Radar Sweep Wedge (invisible r=24 bounds guarantee dead-center rotation) */}
                          <g className="bdr-radar-sweep">
                            <circle cx="33" cy="31" r="24" fill="none" stroke="none" />
                            <path d="M33 31 L33 7 A24 24 0 0 1 54 19 Z" fill="url(#bdrRadarSweepGrad)" />
                            <line x1="33" y1="31" x2="33" y2="7" className="bdr-radar-sweep-line" />
                          </g>
                          {/* Blinking Field Beneficiary Beacons */}
                          <circle cx="20" cy="24" r="2" className="bdr-radar-blip bp1" />
                          <circle cx="47" cy="22" r="2" className="bdr-radar-blip bp2" />
                          <circle cx="44" cy="37" r="1.8" className="bdr-radar-blip bp3" />
                          {/* Expanding Concentric GPS Pings (Fires when Pin Drops in Phase 1+) */}
                          <circle cx="33" cy="31" r="9" className="bdr-radar-ring r1" />
                          <circle cx="33" cy="31" r="17" className="bdr-radar-ring r2" />
                          {/* Relief GPS Pin (Drops from above with bounce in Phase 1+) */}
                          <g className="bdr-radar-pin-group">
                            <path d="M33 13C27.8 13 23.6 17.1 23.6 22.2C23.6 28.8 33 39.2 33 39.2C33 39.2 42.4 28.8 42.4 22.2C42.4 17.1 38.2 13 33 13Z" className="bdr-radar-pin" />
                            <circle cx="33" cy="22.2" r="3.4" className="bdr-radar-pin-core" />
                          </g>
                          {/* Staggered Surging Delivery Telemetry Bars (Surge up in Phase 2+) */}
                          <rect x="20" y="51" width="4.2" height="8" rx="1.1" className="bdr-mini-bar b1" />
                          <rect x="27.3" y="48" width="4.2" height="11" rx="1.1" className="bdr-mini-bar b2" />
                          <rect x="34.6" y="49.5" width="4.2" height="9.5" rx="1.1" className="bdr-mini-bar b3" />
                          <rect x="41.9" y="45.5" width="4.2" height="13.5" rx="1.1" className="bdr-mini-bar b4" />
                        </svg>
                      ) : (
                        <svg key={`stage-record-${simRunId}`} className="bdr-cube-svg bdr-stage-svg" viewBox="0 0 66 66" fill="none" aria-hidden="true">
                          {/* Counter-Rotating Cryptographic Orbital Rings */}
                          {isSimVisualActive && (
                            <>
                              <circle cx="33" cy="33" r="28" className="bdr-cube-orbit outer" />
                              <circle cx="33" cy="33" r="22.5" className="bdr-cube-orbit inner" />
                            </>
                          )}
                          {/* Orthogonal Projection Rays */}
                          <line x1="9" y1="45" x2="33" y2="33" className="bdr-cube-ray" strokeWidth="1.15" strokeDasharray="2.5 2.5" />
                          <line x1="57" y1="45" x2="33" y2="33" className="bdr-cube-ray" strokeWidth="1.15" strokeDasharray="2.5 2.5" />
                          <line x1="33" y1="53" x2="33" y2="60" className="bdr-cube-ray" strokeWidth="1.15" strokeDasharray="2.5 2.5" />
                          <circle cx="9" cy="45" r="2" className="bdr-cube-dot d1" />
                          <circle cx="57" cy="45" r="2" className="bdr-cube-dot d2" />
                          <circle cx="33" cy="60" r="2" className="bdr-cube-dot d3" />
                          {/* Glowing Cryptographic Data Packets streaming INWARD along all 3 rays */}
                          {isSimVisualActive && (
                            <>
                              <circle cx="9" cy="45" r="2.2" className="bdr-cube-pkt p1" />
                              <circle cx="57" cy="45" r="2.2" className="bdr-cube-pkt p2" />
                              <circle cx="33" cy="60" r="2.2" className="bdr-cube-pkt p3" />
                            </>
                          )}
                          {/* Outward Seal Shockwave Ring (Fires when Lid Slams Shut in Phase 2+) */}
                          <circle cx="33" cy="33" r="6" className="bdr-cube-seal-ring" />
                          {/* 3D Isometric Vault Box: Lid Opens First -> Moving Circle Drops Inside -> Lid Slams Shut */}
                          <g className="bdr-cube-body">
                            {/* Hollow Interior Cavity Back Walls & Inviting Glow (visible while lid is open) */}
                            <polygon points="33,12 52,22.5 33,33 14,22.5" className="bdr-cube-inner-cavity" />
                            <line x1="33" y1="12" x2="33" y2="33" className="bdr-cube-inner-seam" />
                            <ellipse cx="33" cy="24.5" rx="10.5" ry="4.8" className="bdr-cube-open-glow" />
                            {/* Captured Glowing Orb trapped inside the open box right before lid slams shut */}
                            <g className="bdr-cube-captured-orb">
                              <circle cx="33" cy="26.5" r="7" className="bdr-cube-orb-halo" />
                              <circle cx="33" cy="26.5" r="3.8" className="bdr-cube-orb-core" />
                              <circle cx="33" cy="26.5" r="1.5" className="bdr-cube-orb-spec" />
                            </g>
                            {/* Front Outer Walls (stay in front so the orb drops cleanly inside the chamber) */}
                            <polygon points="14,22.5 33,33 33,53 14,42.5" className="bdr-cube-face-left bdr-face-left-anim" strokeWidth="1.35" strokeLinejoin="round" />
                            <polygon points="33,33 52,22.5 52,42.5 33,53" className="bdr-cube-face-right bdr-face-right-anim" strokeWidth="1.35" strokeLinejoin="round" />
                            {/* Top Lid Face: Lifts Wide Open in Phase 0-1 -> Slams Tightly Shut Over Orb in Phase 2+ */}
                            <polygon points="33,12 52,22.5 33,33 14,22.5" className="bdr-cube-face-top bdr-face-top-anim" strokeWidth="1.35" strokeLinejoin="round" />
                            <circle cx="33" cy="33" r="2.6" className="bdr-cube-center-node" />
                          </g>
                        </svg>
                      )}
                    </div>

                    {/* Right Structured Readout */}
                    <div key={`rec-${activeFlowStep}`} className="bdr-record-content is-stage-enter">
                      <div className="bdr-record-header-row">
                        <div className="bdr-record-title-wrap">
                          {activeFlowStep === 'donate' && (
                            <svg width="15" height="12" viewBox="0 0 22 18" fill="none" style={{ flexShrink: 0 }}>
                              <rect x="1.25" y="1.75" width="19.5" height="14.5" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
                              <line x1="1.5" y1="6.25" x2="20.5" y2="6.25" stroke="currentColor" strokeWidth="1.6" />
                            </svg>
                          )}
                          {activeFlowStep === 'verify' && (
                            <svg width="14" height="15" viewBox="0 0 20 22" fill="none" style={{ flexShrink: 0 }}>
                              <path d="M10 1.75L2.75 5.25V10.75C2.75 15.25 5.85 19.25 10 20.75C14.15 19.25 17.25 15.25 17.25 10.75V5.25L10 1.75Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                              <path d="M6.75 11.25L9 13.5L13.5 8.75" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          )}
                          {activeFlowStep === 'record' && (
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
                              <polygon points="12,2.25 20.25,6.75 12,11.25 3.75,6.75" className="bdr-cube-face-top" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                              <polygon points="3.75,6.75 12,11.25 12,20.5 3.75,16" className="bdr-cube-face-left" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                              <polygon points="12,11.25 20.25,6.75 20.25,16 12,20.5" className="bdr-cube-face-right" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                            </svg>
                          )}
                          {activeFlowStep === 'track' && (
                            <svg width="14" height="14" viewBox="0 0 20 20" fill="none" style={{ flexShrink: 0 }}>
                              <rect x="2.75" y="11" width="3.5" height="6.5" rx="0.8" fill="currentColor" opacity="0.65" />
                              <rect x="8.25" y="7" width="3.5" height="10.5" rx="0.8" fill="currentColor" opacity="0.85" />
                              <rect x="13.75" y="3" width="3.5" height="14.5" rx="0.8" fill="currentColor" />
                            </svg>
                          )}
                          <span className="bdr-record-title">{stepDetails.title || 'Blockchain Record'}</span>
                          <span className="bdr-record-stage-tag">{stepDetails.stage}</span>
                        </div>
                        <span
                          key={`pill-${activeFlowStep}-${stepDetails.isPending ? 'p' : 'd'}`}
                          className={`bdr-record-verified-pill ${stepDetails.isPending ? 'is-pending' : isSimVisualActive ? 'is-locked-pop' : ''}`}
                        >
                          {stepDetails.isPending ? (
                            <span className="bdr-pill-spinner" aria-hidden="true" />
                          ) : (
                            <svg width="11" height="11" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                              <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.4" />
                              <path d="M5 8.2L7 10.2L11.2 5.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          )}
                          <span>{stepDetails.status || 'Verified'}</span>
                        </span>
                      </div>

                      {!isSimVisualActive ? (
                        <div className="bdr-record-meta-grid">
                          <div className="bdr-record-field">
                            <span className="bdr-field-label">{stepDetails.field1Label || 'Transaction Hash'}</span>
                            {stepDetails.isLedgerLink ? (
                              <a
                                href="https://sepolia.etherscan.io"
                                target="_blank"
                                rel="noreferrer"
                                className="bdr-field-val link"
                                title="View public record on Etherscan"
                              >
                                <span>{stepDetails.field1Value}</span>
                                <svg width="11" height="11" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                                  <path d="M5.5 3.5H12.5V10.5M12.25 3.75L4 12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                              </a>
                            ) : (
                              <span className="bdr-field-val">{stepDetails.field1Value}</span>
                            )}
                          </div>

                          <div className="bdr-record-field">
                            <span className="bdr-field-label">{stepDetails.field2Label || 'Network Ledger'}</span>
                            <span className="bdr-field-val">{stepDetails.field2Value}</span>
                          </div>
                        </div>
                      ) : (
                        <div className="bdr-story-body">
                          {/* Live Stage-Specific Telemetry Strip */}
                          {activeFlowStep === 'donate' && (
                            <div
                              className={`bdr-story-flow-strip bdr-rail-morph-row ${simRailLocked ? 'is-rail-locked' : ''} ${simRailCollapsed ? 'is-rail-collapsed' : ''}`}
                              style={{ '--rail-accent': displaySimRail.accent }}
                            >
                              <div className="bdr-rail-dock" role="group" aria-label="Payment rail selector">
                                <span
                                  className="bdr-rail-glider"
                                  style={{ transform: `translateX(${displayRailIdx * 100}%)` }}
                                  aria-hidden="true"
                                />
                                {SIM_PAYMENT_RAILS.map((rail, rIdx) => {
                                  const isActiveSlot = displayRailIdx === rIdx;
                                  const isChosen = simRailLocked && simRailIdx === rIdx;
                                  return (
                                    <button
                                      key={rail.id}
                                      type="button"
                                      className={`bdr-rail-seg-btn ${isActiveSlot ? 'is-active' : ''} ${isChosen ? 'is-chosen' : ''}`}
                                      onClick={() => startFlowSimulation(0, rIdx)}
                                      title={`Simulate donation via ${rail.label}`}
                                    >
                                      <span className="bdr-rail-dot" style={{ background: rail.accent }} aria-hidden="true" />
                                      <span className="bdr-rail-name">{rail.label}</span>
                                    </button>
                                  );
                                })}
                              </div>
                              <div className="bdr-rail-transfer-tail" aria-hidden={!simRailCollapsed}>
                                <span className="bdr-story-sep">→</span>
                                <span className={`bdr-story-chip mono ${simMicroPhase >= 2 ? 'is-done' : 'is-busy'}`}>₱5,000 PHP</span>
                                <span className="bdr-story-sep">→</span>
                                <span className={`bdr-story-chip ${simMicroPhase >= 2 ? 'is-done' : ''}`}>Escrow</span>
                              </div>
                            </div>
                          )}
                          {activeFlowStep === 'verify' && (
                            <div className="bdr-story-flow-strip">
                              <span className={`bdr-story-chip mono ${simMicroPhase >= 0 ? (simMicroPhase >= 1 ? 'is-done' : 'is-busy') : ''}`}>
                                {simMicroPhase >= 1 ? '✓ ' : ''}Ref #{activeSimRail.refNo}
                              </span>
                              <span className={`bdr-story-chip ${simMicroPhase >= 1 ? (simMicroPhase >= 2 ? 'is-done' : 'is-busy') : ''}`}>
                                {simMicroPhase >= 2 ? '✓ ' : ''}₱5,000 Match
                              </span>
                              <span className={`bdr-story-chip ${simMicroPhase >= 2 ? 'is-done' : ''}`}>
                                {simMicroPhase >= 2 ? '✓ ' : ''}SEC NGO
                              </span>
                            </div>
                          )}
                          {activeFlowStep === 'record' && (
                            <div className="bdr-story-flow-strip">
                              <span className={`bdr-story-chip mono ${simMicroPhase >= 2 ? 'is-done' : 'is-busy is-scrambling'}`}>
                                {stepDetails.field1Value}
                              </span>
                              <span className={`bdr-story-chip mono ${simMicroPhase >= 2 ? 'is-done' : ''}`}>
                                Block #7,841,902
                              </span>
                              <span className={`bdr-story-chip ${simMicroPhase >= 2 ? 'is-done' : ''}`}>
                                ₱0 Gas
                              </span>
                            </div>
                          )}
                          {activeFlowStep === 'track' && (
                            <div className="bdr-story-flow-strip">
                              <span className={`bdr-story-chip ${simMicroPhase >= 1 || simCredited ? 'is-done' : 'is-busy'}`}>
                                {simMicroPhase >= 1 || simCredited ? '✓ ' : ''}GPS Tagged
                              </span>
                              <span className={`bdr-story-chip ${simMicroPhase >= 2 || simCredited ? 'is-done' : simMicroPhase >= 1 ? 'is-busy' : ''}`}>
                                {simMicroPhase >= 2 || simCredited ? '✓ ' : ''}Photo Proof
                              </span>
                              <span className={`bdr-story-chip mono ${simCredited ? 'is-done' : simMicroPhase >= 2 ? 'is-busy' : ''}`}>
                                {simCredited ? '✓ ' : ''}+₱5,000 Live
                              </span>
                            </div>
                          )}
                          <p className="bdr-story-caption" aria-live="polite">
                            {simState === 'complete'
                              ? 'Verified by AI OCR, sealed on Sepolia, and publicly auditable.'
                              : SIM_STEP_STORY[activeFlowStep]}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                </div>
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* ── 2. Step-by-Step Proof vs. Regular Donations ── */}
      <section className="bbdrts-purpose-section bbdrts-scroll-section" id="purpose">
        <div className="container">
          <div className="bbdrts-section-header-centered">
            <div className="bbdrts-section-eyebrow">WHY IT MATTERS</div>
            <h2 className="bbdrts-section-title">Verified Proof vs. Traditional Donations</h2>
            <p className="bbdrts-section-desc">
              Whether helping disaster victims or local charities across the Philippines, traditional donations often leave donors guessing. BBDRTS checks NGOs, donation receipts, and spending proof in one open system.
            </p>
          </div>

          <div className="bbdrts-comparison-grid">
            {/* The Common Problems in Traditional Charity */}
            <div className="bbdrts-comparison-card flawed">
              <div className="bbdrts-comparison-header">
                <div className="bbdrts-comparison-tag danger">
                  <span className="material-symbols-outlined">cancel</span>
                  <span>Traditional Donations</span>
                </div>
                <h3 className="bbdrts-comparison-title">Hidden accounts with no proof of delivery</h3>
              </div>

              <ul className="bbdrts-comparison-list">
                <li>
                  <span className="material-symbols-outlined icon-danger">close</span>
                  <div>
                    <strong>Private Bank Accounts:</strong> Donors send money into private accounts with no way to see how it is budgeted or spent.
                  </div>
                </li>
                <li>
                  <span className="material-symbols-outlined icon-danger">close</span>
                  <div>
                    <strong>No Clear Spending Trail:</strong> Without public updates or matching totals, donors have no way to verify what funds actually bought.
                  </div>
                </li>
                <li>
                  <span className="material-symbols-outlined icon-danger">close</span>
                  <div>
                    <strong>No Store Receipts Shown:</strong> Official store receipts and bills are rarely shared with the people who gave.
                  </div>
                </li>
                <li>
                  <span className="material-symbols-outlined icon-danger">close</span>
                  <div>
                    <strong>Slow Paperwork:</strong> Manual paper reports slow down help from reaching families and communities in need.
                  </div>
                </li>
              </ul>
            </div>

            {/* How BBDRTS Solves It */}
            <div className="bbdrts-comparison-card standard">
              <div className="bbdrts-comparison-header">
                <div className="bbdrts-comparison-tag success">
                  <span className="material-symbols-outlined">verified_user</span>
                  <span>With BBDRTS</span>
                </div>
                <h3 className="bbdrts-comparison-title">Every peso backed by receipts &amp; field photos</h3>
              </div>

              <ul className="bbdrts-comparison-list">
                <li>
                  <span className="material-symbols-outlined icon-success">check_circle</span>
                  <div>
                    <strong>Checked NGOs &amp; Direct Aid:</strong> Verified organizations run approved drives with 0% BBDRTS commission and public spending limits tied to funds raised.
                  </div>
                </li>
                <li>
                  <span className="material-symbols-outlined icon-success">check_circle</span>
                  <div>
                    <strong>Everyday Filipino Payment Rails:</strong> Donate using GCash, Maya, cards, or Philippine bank transfer—automatically logged on-chain with zero crypto wallet required.
                  </div>
                </li>
                <li>
                  <span className="material-symbols-outlined icon-success">check_circle</span>
                  <div>
                    <strong>AI Receipt Checks:</strong> Uploaded payment slips are scanned right away for reference numbers, amounts, dates, and duplicates before approval.
                  </div>
                </li>
                <li>
                  <span className="material-symbols-outlined icon-success">check_circle</span>
                  <div>
                    <strong>Public Spending Proof:</strong> NGOs upload store receipts, handover photos, and barangay certificates for every expense and notify donors.
                  </div>
                </li>
              </ul>
            </div>
          </div>

        </div>
      </section>

      {/* ── 3. Live Map (Live Operations Map & Radar) ── */}
      <section className="bbdrts-radar-section" id="radar-heatmap">
        <div className="container">
          <div className="bbdrts-command-deck-header bbdrts-scroll-section">
            <div>
              <div className="bbdrts-section-eyebrow">LIVE MAP</div>
              <h2 className="bbdrts-section-title">Philippine Disaster &amp; Aid Map</h2>
              <p className="bbdrts-section-desc">
                See active disasters and ongoing charity campaigns across all 82 Philippine provinces.
              </p>
            </div>

            <div className="bbdrts-radar-legend-chips">
              <span className="bbdrts-legend-chip l1">L1 Advisory</span>
              <span className="bbdrts-legend-chip l2">L2 Low Alert</span>
              <span className="bbdrts-legend-chip l3">L3 Moderate</span>
              <span className="bbdrts-legend-chip l4">L4 Severe</span>
              <span className="bbdrts-legend-chip l5">L5 Critical</span>
            </div>
          </div>

          <div className="bbdrts-radar-frame">
            <DisasterRadarHeatmap
              campaigns={campaigns}
              theme={theme}
              defaultLayer="terrain"
              onSelectCampaign={(c) => {
                setActiveCategory('ALL');
                setSearchQuery(c.title || '');
                setCurrentPage(1);
                setTimeout(() => {
                  const el = document.getElementById(`campaign-${c.id}`) || document.getElementById('campaigns');
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 80);
              }}
            />
          </div>

          {/* Map Footer Helper */}
          <div className="bbdrts-radar-footer-bar">
            <div className="bbdrts-radar-footer-info">
              <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>my_location</span>
              <span><strong>Interactive Map:</strong> Click any highlighted province to see active campaigns, alert levels, and verified updates.</span>
            </div>
            <a href="#campaigns" className="bbdrts-link-action">
              <span>Browse All Campaigns</span>
              <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>east</span>
            </a>
          </div>

        </div>
      </section>

      {/* ── 4. Active Campaigns Explorer (Modern Vercel Geist Parity with Donor Portal) ── */}
      <section className="bbdrts-campaigns-section bbdrts-scroll-section" id="campaigns">
        <div className="container">
          {(() => {
            const raisedPhp = (campaigns || []).reduce((s, c) => s + (parseFloat(c.currentAmount) || 0), 0) * 170000;
            const activeDrivesCount = (campaigns || []).filter((c) => c.isActive !== false && !c.isClosed).length;
            const concludedDrivesCount = (campaigns || []).filter((c) => c.isActive === false || c.isClosed).length;
            const totalDrivesCount = (campaigns || []).length;
            const fundedCount = (campaigns || []).filter((c) => parseFloat(c.targetAmount) > 0 && parseFloat(c.currentAmount) >= parseFloat(c.targetAmount)).length;
            const hasRemovableChips = activeCategory !== 'ALL' || urgencyFilter !== 'ALL' || selectedTags.length > 0 || searchQuery.trim() !== '';
            const isGridView = viewMode === 'grid';

            return (
              <div className="ec-page bbdrts-ec-landing">
                {/* Header + Inline Live Registry Snapshot */}
                <div className="bbdrts-section-header bbdrts-campaigns-ec-header">
                  <div>
                    <div className="bbdrts-section-eyebrow">ONGOING CAMPAIGNS</div>
                    <h2 className="bbdrts-section-title">Verified Campaigns to Support</h2>
                    <p className="bbdrts-section-desc">
                      Support disaster response and charitable drives backed by AI-verified receipts and public delivery proof.
                    </p>
                  </div>

                  <div className="ec-head-stats">
                    <div className="ec-head-stat">
                      <span className="ec-head-stat-val">
                        <span className="ec-live-dot" />
                        <LiveCounter value={Math.round(stats.totalPhp > 0 ? stats.totalPhp : raisedPhp)} prefix="₱" duration={1050} />
                      </span>
                      <span className="ec-head-stat-lbl">Raised to Date</span>
                    </div>
                    <div className="ec-head-stat">
                      <LiveCounter value={activeDrivesCount} duration={800} className="ec-head-stat-val" />
                      <span className="ec-head-stat-lbl">Active Campaigns</span>
                    </div>
                    <div className="ec-head-stat">
                      <LiveCounter value={fundedCount} duration={800} className="ec-head-stat-val" />
                      <span className="ec-head-stat-lbl">Fully Funded</span>
                    </div>
                  </div>
                </div>

                {/* Unified Vercel Geist 2-Row Command & Filter Bar */}
                <div className="ec-toolbar-panel">
                  {/* Row 1: Segmented Status Switcher · Search w/ Ctrl K · Layout & Sync */}
                  <div className="ec-toolbar-row ec-toolbar-top">
                    <div className="ec-status-seg" role="tablist" aria-label="Campaign status">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={statusFilter === 'ACTIVE'}
                        onClick={() => setStatusFilter('ACTIVE')}
                        className={`ec-status-seg-btn ${statusFilter === 'ACTIVE' ? 'is-active' : ''}`}
                        title="Open campaigns accepting donations now"
                      >
                        <span className="ec-status-dot" aria-hidden="true" />
                        <span>Active</span>
                        <span className="ec-status-count">{activeDrivesCount}</span>
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={statusFilter === 'CLOSED'}
                        onClick={() => setStatusFilter('CLOSED')}
                        className={`ec-status-seg-btn ${statusFilter === 'CLOSED' ? 'is-active' : ''}`}
                        title="Completed campaigns & audited relief proofs"
                      >
                        <span>Concluded</span>
                        <span className="ec-status-count">{concludedDrivesCount}</span>
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={statusFilter === 'ALL'}
                        onClick={() => setStatusFilter('ALL')}
                        className={`ec-status-seg-btn ${statusFilter === 'ALL' ? 'is-active' : ''}`}
                        title="Active and concluded campaigns combined"
                      >
                        <span>All</span>
                        <span className="ec-status-count">{totalDrivesCount}</span>
                      </button>
                    </div>

                    {/* Search Input with Ctrl+K */}
                    <div className="ec-search-box">
                      <span className="material-symbols-outlined ec-search-icon">search</span>
                      <input
                        ref={campaignSearchRef}
                        type="text"
                        placeholder="Search campaigns, regions, NGOs, or #tags..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            e.target.blur();
                          }
                        }}
                        className="ec-search-input"
                        aria-label="Search relief campaigns"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          className="ec-search-clear"
                          title="Clear search"
                          aria-label="Clear search"
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>close</span>
                        </button>
                      )}
                      <kbd className="ec-search-kbd" title="Press Ctrl+K to focus search">{getSearchShortcutLabel()}</kbd>
                    </div>

                    {/* Layout & Sync Utilities */}
                    <div className="ec-toolbar-utils">
                      <div className="ec-view-seg" role="group" aria-label="Layout view mode">
                        <button
                          type="button"
                          onClick={() => handleViewModeChange('list')}
                          className={`ec-view-seg-btn ${!isGridView ? 'is-active' : ''}`}
                          title="List View"
                          aria-label="List View"
                        >
                          <span className="material-symbols-outlined">format_list_bulleted</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleViewModeChange('grid')}
                          className={`ec-view-seg-btn ${isGridView ? 'is-active' : ''}`}
                          title="Grid View"
                          aria-label="Grid View"
                        >
                          <span className="material-symbols-outlined">grid_view</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        className="ec-sync-icon-btn"
                        onClick={handleManualSyncCampaigns}
                        disabled={syncingCampaigns}
                        title={syncingCampaigns ? 'Syncing campaigns...' : 'Sync registry from ledger'}
                        aria-label="Sync registry from ledger"
                      >
                        <span className={`material-symbols-outlined ${syncingCampaigns ? 'spinning' : ''}`}>
                          sync
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Row 2: Category · Priority · Dynamic Tags · Sort · Inline Result Telemetry */}
                  <div className="ec-toolbar-bottom">
                    <div className="ec-filters-group">
                      <GeistSelect
                        compact
                        width="auto"
                        menuMinWidth={230}
                        activeHighlight={activeCategory !== 'ALL'}
                        value={activeCategory}
                        onChange={(val) => setActiveCategory(val)}
                        options={[
                          { id: 'ALL', label: 'All Campaigns', sub: 'Disaster relief & charitable drives', icon: 'public' },
                          { id: 'DR', label: 'Disaster Relief', sub: 'Typhoon, flood & emergency drives', icon: 'flood' },
                          { id: 'CD', label: 'Charitable Drives', sub: 'Community, medical & outreach drives', icon: 'volunteer_activism' }
                        ]}
                      />

                      <GeistSelect
                        compact
                        width="auto"
                        menuMinWidth={220}
                        activeHighlight={urgencyFilter !== 'ALL'}
                        value={urgencyFilter}
                        onChange={(val) => setUrgencyFilter(val)}
                        options={[
                          { id: 'ALL', label: 'All Priorities', icon: 'bolt' },
                          { id: 'HIGH', label: 'High Priority', icon: 'priority_high' },
                          { id: 'MEDIUM', label: 'Medium Priority', icon: 'bolt' },
                          { id: 'STABLE', label: 'Standard / Stable', icon: 'verified_user' }
                        ]}
                      />

                      <GeistMultiSelect
                        compact
                        width="auto"
                        menuMinWidth={260}
                        label="Tags"
                        allLabel="All Tags"
                        allCount={totalDrivesCount}
                        searchPlaceholder="Filter tags..."
                        selected={selectedTags}
                        onClear={() => setSelectedTags([])}
                        onToggle={(tag) => toggleTag(tag)}
                        options={availableTags.map((tag) => ({
                          id: tag,
                          label: `#${tag}`,
                          count: tagCounts[tag] || 0
                        }))}
                      />
                    </div>

                    <div className="ec-toolbar-meta-right">
                      <GeistSelect
                        compact
                        alignRight
                        width="auto"
                        menuMinWidth={210}
                        activeHighlight={sortBy !== 'NEWEST'}
                        value={sortBy}
                        onChange={(val) => setSortBy(val)}
                        options={[
                          { id: 'NEWEST', label: 'Newest First', icon: 'schedule' },
                          { id: 'URGENCY', label: 'Most Urgent Need', icon: 'priority_high' },
                          { id: 'MOST_FUNDED', label: 'Most Funded (%)', icon: 'trending_up' },
                          { id: 'GOAL_HIGH', label: 'Highest Goal', icon: 'arrow_upward' },
                          { id: 'GOAL_LOW', label: 'Lowest Goal', icon: 'arrow_downward' }
                        ]}
                      />

                      <span className="ec-toolbar-divider" aria-hidden="true" />

                      <div className="ec-result-count">
                        <span className="ec-live-dot" />
                        <span>
                          <strong>{processedCampaigns.length}</strong> of {totalDrivesCount}
                        </span>
                        {processedCampaigns.length > 0 && totalPages > 1 && (
                          <span className="ec-subbar-meta">
                            · Page {currentPage}/{Math.max(1, totalPages)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Conditional Row 3: Active Removable Filter Chips */}
                  {hasRemovableChips && (
                    <div className="ec-toolbar-subbar">
                      <div className="ec-active-chips">
                        {activeCategory !== 'ALL' && (
                          <span className="ec-active-chip">
                            <span>{activeCategory === 'DR' ? 'Disaster Relief' : 'Charitable Drives'}</span>
                            <button type="button" onClick={() => setActiveCategory('ALL')} aria-label="Remove category filter">
                              <span className="material-symbols-outlined">close</span>
                            </button>
                          </span>
                        )}

                        {urgencyFilter !== 'ALL' && (
                          <span className="ec-active-chip">
                            <span>{urgencyFilter === 'HIGH' ? 'High Priority' : urgencyFilter === 'MEDIUM' ? 'Medium Priority' : 'Standard / Stable'}</span>
                            <button type="button" onClick={() => setUrgencyFilter('ALL')} aria-label="Remove priority filter">
                              <span className="material-symbols-outlined">close</span>
                            </button>
                          </span>
                        )}

                        {selectedTags.map((tag) => (
                          <span key={tag} className="ec-active-chip">
                            <span>#{tag}</span>
                            <button type="button" onClick={() => toggleTag(tag)} aria-label={`Remove tag #${tag}`}>
                              <span className="material-symbols-outlined">close</span>
                            </button>
                          </span>
                        ))}

                        {searchQuery.trim() && (
                          <span className="ec-active-chip">
                            <span>"{searchQuery.trim()}"</span>
                            <button type="button" onClick={() => setSearchQuery('')} aria-label="Clear search query">
                              <span className="material-symbols-outlined">close</span>
                            </button>
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={resetCampaignFilters}
                          className="ec-clear-all-btn"
                          title="Reset all filters and search"
                        >
                          Clear all
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Campaign Directory Stage */}
                <div className="ec-campaigns-stage">
                  {loadingCampaigns && campaigns.length === 0 ? (
                    <div className={isGridView ? 'campaigns-grid' : 'campaigns-list'} aria-busy="true">
                      {Array.from({ length: CAMPAIGNS_PER_PAGE }, (_, i) => (
                        <CampaignSkeletonCard key={`landing-skel-${i}`} />
                      ))}
                    </div>
                  ) : processedCampaigns.length === 0 ? (
                    <div className="ec-empty-state">
                      <div className="ec-empty-icon">
                        <span className="material-symbols-outlined">search_off</span>
                      </div>
                      <h3 className="ec-empty-title">No matching campaigns found</h3>
                      <p className="ec-empty-desc">
                        Try switching status tabs, clearing your search keywords, or resetting the active filters.
                      </p>
                      <button
                        type="button"
                        className="dbo-cmd-btn dbo-cmd-btn--primary"
                        onClick={resetCampaignFilters}
                      >
                        <span>Reset All Filters</span>
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className={isGridView ? 'campaigns-grid' : 'campaigns-list'}>
                        {paginatedCampaigns.map((campaign) => (
                          <div
                            key={campaign.id}
                            id={`campaign-${campaign.id}`}
                            className={`bbdrts-campaign-item-wrapper ${String(campaign.id) === String(targetCampaignId) ? 'target-campaign-highlight' : ''}`}
                            style={{ scrollMarginTop: '90px' }}
                          >
                            <CampaignCard
                              id={`campaign-${campaign.id}`}
                              camp={campaign}
                              onDonate={() => onConnect && onConnect('donor', 'login')}
                              userRole="PUBLIC"
                              walletAddress=""
                              contract={contract}
                              onOpenNgoProfile={onOpenNgoProfile}
                            />
                          </div>
                        ))}
                      </div>

                      {/* Centered Modern Pagination Bar */}
                      {totalPages > 1 && (
                        <div className="ec-pagination-centered">
                          <button
                            type="button"
                            className="ec-pag-btn ec-pag-btn--icon"
                            disabled={currentPage === 1}
                            onClick={() => {
                              setCurrentPage((prev) => Math.max(1, prev - 1));
                              document.getElementById('campaigns')?.scrollIntoView({ behavior: 'smooth' });
                            }}
                            title="Previous Page"
                            aria-label="Previous Page"
                          >
                            <span className="material-symbols-outlined">chevron_left</span>
                          </button>

                          {getPaginationItems(currentPage, totalPages, 7).map((item, idx) => {
                            if (item === '...') {
                              return (
                                <span key={`ellipsis-landing-${idx}`} className="ec-pag-ellipsis">
                                  …
                                </span>
                              );
                            }
                            const pageNum = Number(item);
                            return (
                              <button
                                key={pageNum}
                                type="button"
                                className={`ec-pag-btn ${currentPage === pageNum ? 'is-active' : ''}`}
                                onClick={() => {
                                  setCurrentPage(pageNum);
                                  document.getElementById('campaigns')?.scrollIntoView({ behavior: 'smooth' });
                                }}
                              >
                                {pageNum}
                              </button>
                            );
                          })}

                          <button
                            type="button"
                            className="ec-pag-btn ec-pag-btn--icon"
                            disabled={currentPage === totalPages}
                            onClick={() => {
                              setCurrentPage((prev) => Math.min(totalPages, prev + 1));
                              document.getElementById('campaigns')?.scrollIntoView({ behavior: 'smooth' });
                            }}
                            title="Next Page"
                            aria-label="Next Page"
                          >
                            <span className="material-symbols-outlined">chevron_right</span>
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      </section>

      {/* ── 5. How It Works (4 Simple Steps) ── */}
      <section className="bbdrts-lifecycle-section bbdrts-scroll-section" id="how-it-works">
        <div className="container">

          <div className="bbdrts-lifecycle-header">
            <div className="bbdrts-section-eyebrow">HOW IT WORKS</div>
            <h2 className="bbdrts-section-title">From Donation to Verified Distribution</h2>
            <p className="bbdrts-section-desc">
              From the moment you give until help reaches people, every step is checked and saved publicly.
            </p>
          </div>

          <div className="bbdrts-lifecycle-grid">
            <div className="bbdrts-lifecycle-card">
              <div className="bbdrts-step-header">
                <span className="bbdrts-step-num">STEP 01</span>
                <span className="material-symbols-outlined bbdrts-step-icon">domain_verification</span>
              </div>
              <h3 className="bbdrts-step-title">NGOs Get Checked First</h3>
              <p className="bbdrts-step-desc">
                Only real groups with SEC or DSWD papers are allowed to start a relief or charity drive with clear goals.
              </p>
            </div>

            <div className="bbdrts-lifecycle-card">
              <div className="bbdrts-step-header">
                <span className="bbdrts-step-num">STEP 02</span>
                <span className="material-symbols-outlined bbdrts-step-icon">currency_exchange</span>
              </div>
              <h3 className="bbdrts-step-title">Pick How to Pay</h3>
              <p className="bbdrts-step-desc">
                Donate easily in Philippine Pesos using GCash (QR Ph), Maya, Credit/Debit Cards, or Bank Transfer with 0% BBDRTS commission (standard payment gateway fees may apply).
              </p>
            </div>

            <div className="bbdrts-lifecycle-card">
              <div className="bbdrts-step-header">
                <span className="bbdrts-step-num">STEP 03</span>
                <span className="material-symbols-outlined bbdrts-step-icon">document_scanner</span>
              </div>
              <h3 className="bbdrts-step-title">Receipts Checked &amp; Logged</h3>
              <p className="bbdrts-step-desc">
                Uploaded payment slips are checked by AI for duplicates and details, then donations are saved to the public record.
              </p>
            </div>

            <div className="bbdrts-lifecycle-card">
              <div className="bbdrts-step-header">
                <span className="bbdrts-step-num">STEP 04</span>
                <span className="material-symbols-outlined bbdrts-step-icon">verified</span>
              </div>
              <h3 className="bbdrts-step-title">Spending Proof Posted</h3>
              <p className="bbdrts-step-desc">
                As NGOs buy supplies, they post store receipts, delivery photos, and updates for donors—capped at total funds raised.
              </p>
            </div>
          </div>

        </div>
      </section>

      {/* ── 6. Payment Methods & Gasless Blockchain Audit ── */}
      <section className="bbdrts-rails-section bbdrts-scroll-section" id="payment-rails">
        <div className="container">
          <div className="bbdrts-section-header-centered">
            <div className="bbdrts-section-eyebrow">PAYMENT METHODS &amp; ON-CHAIN AUDIT</div>
            <h2 className="bbdrts-section-title">Donate Using Everyday Filipino Apps</h2>
            <p className="bbdrts-section-desc">
              Donate in Philippine Pesos using the apps and banks Filipinos use every day—while our gasless relayer anchors every verified record on Ethereum Sepolia.
            </p>
          </div>

          <div className="bbdrts-rails-grid">
            {/* GCash */}
            <div className="bbdrts-rail-card gcash">
              <div className="bbdrts-rail-top">
                <div className="bbdrts-rail-icon-box gcash">
                  <span className="material-symbols-outlined">qr_code_2</span>
                </div>
                <div className="bbdrts-rail-identity">
                  <div className="bbdrts-rail-name-row">
                    <span className="bbdrts-rail-name">GCash</span>
                    <span className="bbdrts-rail-tag gcash">QR Ph</span>
                  </div>
                  <span className="bbdrts-rail-network">Mobile E-Wallet</span>
                </div>
              </div>
              <h4 className="bbdrts-rail-title">Scan to Donate via QR Ph</h4>
              <p className="bbdrts-rail-desc">
                Send from your GCash app using Instant QR Ph (via Xendit) or Direct NGO QR with fast AI reference verification.
              </p>
              <div className="bbdrts-rail-features">
                <div className="bbdrts-rail-feature-item">
                  <span className="material-symbols-outlined check-icon">check_circle</span>
                  <span>0% BBDRTS markup</span>
                </div>
                <div className="bbdrts-rail-feature-item">
                  <span className="material-symbols-outlined check-icon">check_circle</span>
                  <span>AI receipt &amp; duplicate check</span>
                </div>
              </div>
            </div>

            {/* Maya */}
            <div className="bbdrts-rail-card maya">
              <div className="bbdrts-rail-top">
                <div className="bbdrts-rail-icon-box maya">
                  <span className="material-symbols-outlined">account_balance_wallet</span>
                </div>
                <div className="bbdrts-rail-identity">
                  <div className="bbdrts-rail-name-row">
                    <span className="bbdrts-rail-name">Maya</span>
                    <span className="bbdrts-rail-tag maya">QR Ph</span>
                  </div>
                  <span className="bbdrts-rail-network">Mobile E-Wallet</span>
                </div>
              </div>
              <h4 className="bbdrts-rail-title">Scan to Donate via Maya</h4>
              <p className="bbdrts-rail-desc">
                Send straight from your Maya app using QR Ph and upload your receipt for fast AI verification and logging.
              </p>
              <div className="bbdrts-rail-features">
                <div className="bbdrts-rail-feature-item">
                  <span className="material-symbols-outlined check-icon">check_circle</span>
                  <span>0% BBDRTS markup</span>
                </div>
                <div className="bbdrts-rail-feature-item">
                  <span className="material-symbols-outlined check-icon">check_circle</span>
                  <span>Automatic reference match</span>
                </div>
              </div>
            </div>

            {/* Bank & Credit Cards */}
            <div className="bbdrts-rail-card bank">
              <div className="bbdrts-rail-top">
                <div className="bbdrts-rail-icon-box bank">
                  <span className="material-symbols-outlined">account_balance</span>
                </div>
                <div className="bbdrts-rail-identity">
                  <div className="bbdrts-rail-name-row">
                    <span className="bbdrts-rail-name">Bank &amp; Cards</span>
                    <span className="bbdrts-rail-tag bank">InstaPay</span>
                  </div>
                  <span className="bbdrts-rail-network">Banks, Visa, Mastercard &amp; JCB</span>
                </div>
              </div>
              <h4 className="bbdrts-rail-title">Cards &amp; Philippine Banks</h4>
              <p className="bbdrts-rail-desc">
                Pay using Visa, Mastercard, JCB, or direct InstaPay bank transfer with public donation tracking.
              </p>
              <div className="bbdrts-rail-features">
                <div className="bbdrts-rail-feature-item">
                  <span className="material-symbols-outlined check-icon">check_circle</span>
                  <span>Cards &amp; InstaPay supported</span>
                </div>
                <div className="bbdrts-rail-feature-item">
                  <span className="material-symbols-outlined check-icon">check_circle</span>
                  <span>Public record logged</span>
                </div>
              </div>
            </div>

            {/* Gasless Blockchain Audit Layer */}
            <div className="bbdrts-rail-card crypto">
              <div className="bbdrts-rail-top">
                <div className="bbdrts-rail-icon-box crypto">
                  <span className="material-symbols-outlined">verified_user</span>
                </div>
                <div className="bbdrts-rail-identity">
                  <div className="bbdrts-rail-name-row">
                    <span className="bbdrts-rail-name">Sepolia EVM</span>
                    <span className="bbdrts-rail-tag crypto">Gasless Audit</span>
                  </div>
                  <span className="bbdrts-rail-network">Automated On-Chain Relayer</span>
                </div>
              </div>
              <h4 className="bbdrts-rail-title">Zero-Wallet Blockchain Proof</h4>
              <p className="bbdrts-rail-desc">
                No cryptocurrency or wallet needed. Our gasless relayer automatically anchors every verified PHP donation and payout proof onto Ethereum Sepolia.
              </p>
              <div className="bbdrts-rail-features">
                <div className="bbdrts-rail-feature-item">
                  <span className="material-symbols-outlined check-icon">check_circle</span>
                  <span>Zero gas fees for donors &amp; NGOs</span>
                </div>
                <div className="bbdrts-rail-feature-item">
                  <span className="material-symbols-outlined check-icon">check_circle</span>
                  <span>Publicly verifiable on Etherscan</span>
                </div>
              </div>
              <div className="bbdrts-rail-footer">
                <button
                  type="button"
                  className="bbdrts-copy-contract-btn"
                  onClick={handleCopyContract}
                  title="Copy Sepolia Smart Contract Address"
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>
                    {contractCopied ? 'check' : 'content_copy'}
                  </span>
                  <span>{contractCopied ? 'Contract Copied!' : `${contractAddress ? contractAddress.substring(0, 10) + '...' + contractAddress.substring(contractAddress.length - 6) : '0x34fE...91B2'}`}</span>
                </button>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ── 7. Stakeholder Alignment (Donors vs Organizations) ── */}
      <section className="bbdrts-personas-section bbdrts-scroll-section">
        <div className="container">
          <div className="bbdrts-personas-grid">

            {/* Persona A: For Donors */}
            <div className="bbdrts-persona-card donor">
              <div className="bbdrts-persona-badge donor">
                <span className="material-symbols-outlined">favorite</span>
                <span>For Donors</span>
              </div>
              <h3 className="bbdrts-persona-title">Give Knowing Where It Went</h3>
              <p className="bbdrts-persona-desc">
                See where every peso goes. Follow campaigns on the live map, view real store receipts and delivery photos, and check every update.
              </p>
              <div className="bbdrts-persona-actions">
                <button
                  type="button"
                  className="bbdrts-persona-btn-primary"
                  onClick={() => onSignUp ? onSignUp('donor') : (onSignIn && onSignIn('donor'))}
                >
                  <span>Sign Up as Donor</span>
                  <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>arrow_forward</span>
                </button>
                <a href="#campaigns" className="bbdrts-persona-btn-secondary">
                  <span>Browse Campaigns</span>
                  <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>arrow_downward</span>
                </a>
              </div>
            </div>

            {/* Persona B: For Verified NGOs */}
            <div className="bbdrts-persona-card ngo">
              <div className="bbdrts-persona-badge ngo">
                <span className="material-symbols-outlined">corporate_fare</span>
                <span>For Verified NGOs</span>
              </div>
              <h3 className="bbdrts-persona-title">Run Campaigns Without the Hassle</h3>
              <p className="bbdrts-persona-desc">
                Submit your organization&apos;s papers once, start relief or charity drives with 0% BBDRTS commission, and share clear proof with your donors.
              </p>
              <div className="bbdrts-persona-actions">
                <button
                  type="button"
                  className="bbdrts-persona-btn-primary"
                  onClick={() => onSignUp ? onSignUp('organization') : (onSignIn && onSignIn('organization'))}
                >
                  <span>Register Organization</span>
                  <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>verified</span>
                </button>
                <button
                  type="button"
                  className="bbdrts-persona-btn-secondary"
                  onClick={() => (onOpenNgoDirectory ? onOpenNgoDirectory() : (onOpenNgoProfile && onOpenNgoProfile(3)))}
                >
                  <span>Browse Verified NGOs ↗</span>
                </button>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ── 8. Frequently Asked Questions (Accordion) ── */}
      <section className="bbdrts-faq-section bbdrts-scroll-section" id="faq">
        <div className="container" style={{ maxWidth: '820px' }}>
          <div className="bbdrts-section-header-centered" style={{ marginBottom: '36px' }}>
            <div className="bbdrts-section-eyebrow">QUESTIONS &amp; ANSWERS</div>
            <h2 className="bbdrts-section-title">Frequently Asked Questions</h2>
            <p className="bbdrts-section-desc">
              Simple answers about how BBDRTS keeps donations safe, checks NGOs, and reviews proof.
            </p>
          </div>

          <div className="bbdrts-faq-list">
            <div className={`bbdrts-faq-item ${openFaqIndex === 0 ? 'open' : ''}`}>
              <button type="button" className="bbdrts-faq-question" onClick={() => toggleFaq(0)}>
                <span>How does BBDRTS keep donations safe from misuse?</span>
                <span className="material-symbols-outlined faq-icon">
                  {openFaqIndex === 0 ? 'remove' : 'add'}
                </span>
              </button>
              {openFaqIndex === 0 && (
                <div className="bbdrts-faq-answer">
                  <p>
                    Only checked NGOs with verified documents can launch campaigns, uploaded GCash and Maya receipts are scanned by AI for duplicates and details, and NGOs must log store receipts and handover photos capped at the funds actually raised.
                  </p>
                </div>
              )}
            </div>

            <div className={`bbdrts-faq-item ${openFaqIndex === 1 ? 'open' : ''}`}>
              <button type="button" className="bbdrts-faq-question" onClick={() => toggleFaq(1)}>
                <span>Do I need cryptocurrency or a digital wallet to donate?</span>
                <span className="material-symbols-outlined faq-icon">
                  {openFaqIndex === 1 ? 'remove' : 'add'}
                </span>
              </button>
              {openFaqIndex === 1 && (
                <div className="bbdrts-faq-answer">
                  <p>
                    <strong>No—100% of donations are in Philippine Pesos.</strong> You can donate using GCash (QR Ph), Maya, credit or debit cards, or Philippine bank transfers. Our gasless blockchain relayer automatically logs every verified donation onto Ethereum Sepolia for public auditing.
                  </p>
                </div>
              )}
            </div>

            <div className={`bbdrts-faq-item ${openFaqIndex === 2 ? 'open' : ''}`}>
              <button type="button" className="bbdrts-faq-question" onClick={() => toggleFaq(2)}>
                <span>How do you check if an NGO is real?</span>
                <span className="material-symbols-outlined faq-icon">
                  {openFaqIndex === 2 ? 'remove' : 'add'}
                </span>
              </button>
              {openFaqIndex === 2 && (
                <div className="bbdrts-faq-answer">
                  <p>
                    Before any group can post a campaign, admins check their official papers (such as SEC registration or DSWD permit) and contact details. Every approved NGO has a public profile you can view anytime.
                  </p>
                </div>
              )}
            </div>

            <div className={`bbdrts-faq-item ${openFaqIndex === 3 ? 'open' : ''}`}>
              <button type="button" className="bbdrts-faq-question" onClick={() => toggleFaq(3)}>
                <span>How do receipt checks work?</span>
                <span className="material-symbols-outlined faq-icon">
                  {openFaqIndex === 3 ? 'remove' : 'add'}
                </span>
              </button>
              {openFaqIndex === 3 && (
                <div className="bbdrts-faq-answer">
                  <p>
                    When donors upload a GCash or Maya receipt, AI reads the reference number, amount, recipient, and date to catch mistakes or reuse before approval. Later, when NGOs buy supplies, they upload official store receipts and delivery photos into public spending reports.
                  </p>
                </div>
              )}
            </div>

            <div className={`bbdrts-faq-item ${openFaqIndex === 4 ? 'open' : ''}`}>
              <button type="button" className="bbdrts-faq-question" onClick={() => toggleFaq(4)}>
                <span>Does BBDRTS charge any fees?</span>
                <span className="material-symbols-outlined faq-icon">
                  {openFaqIndex === 4 ? 'remove' : 'add'}
                </span>
              </button>
              {openFaqIndex === 4 && (
                <div className="bbdrts-faq-answer">
                  <p>
                    <strong>0% BBDRTS platform commission.</strong> BBDRTS is a capstone project built at Saint Joseph College, College of Computer Studies, and sponsors Ethereum Sepolia gas fees. Standard third-party processing fees from Xendit (for Instant QR Ph) or your bank/e-wallet may apply depending on the payment method.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── 9. Institutional Capstone & Terminal Call to Action ── */}
      <section className="bbdrts-cta-section bbdrts-scroll-section">
        <div className="container">
          <div className="bbdrts-cta-badge">
            <span className="bbdrts-pulse-beacon" />
            <span>SAINT JOSEPH COLLEGE · COLLEGE OF COMPUTER STUDIES</span>
          </div>
          <h2 className="bbdrts-cta-title">Bringing Transparent Relief Giving Across the Philippines</h2>
          <p className="bbdrts-cta-desc">
            Support disaster relief and local charity campaigns, check the live map, or sign in to manage your account.
          </p>
          <div className="bbdrts-cta-actions">
            <button
              type="button"
              className="bbdrts-btn-primary"
              onClick={() => (onSignIn ? onSignIn('donor') : (onConnect && onConnect('donor', 'login')))}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>login</span>
              <span>Open Portal</span>
            </button>
            <a href="#campaigns" className="bbdrts-btn-secondary">
              <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>search</span>
              <span>Browse Campaigns</span>
            </a>
            <a href="#radar-heatmap" className="bbdrts-btn-secondary">
              <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>map</span>
              <span>Live Operations Map</span>
            </a>
          </div>
        </div>
      </section>

      {/* ── Floating Back-to-Top Button (Pops up above ReliefAI when scrolled) ── */}
      <button
        type="button"
        className={`bbdrts-back-to-top${showBackToTop ? ' is-visible' : ''}`}
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label="Back to top"
        title="Back to top"
        tabIndex={showBackToTop ? 0 : -1}
      >
        <span className="material-symbols-outlined">arrow_upward</span>
      </button>

    </div>
  );
}
