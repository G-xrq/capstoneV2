import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import './NgoTrustBadge.css';

function resolveTierClass(tier) {
  switch (String(tier || '').toUpperCase()) {
    case 'TOP_AUDITED': return 'tier-top';
    case 'HIGH_TRUST': return 'tier-high';
    case 'NEW_VERIFIED': return 'tier-new';
    case 'STANDARD': return 'tier-standard';
    case 'UNDER_REVIEW': return 'tier-review';
    default: return 'tier-standard';
  }
}

/**
 * Evidence-Based NGO Trust Level Badge with interactive 4-factor audit breakdown popover.
 */
export default function NgoTrustBadge({
  trustLevel,
  compact = false,
  glass = false,
  interactive = true
}) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });
  const btnRef = useRef(null);
  const popRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const updatePos = () => {
      if (!btnRef.current) return;
      const rect = btnRef.current.getBoundingClientRect();
      const popW = 316;
      const popH = 300;
      let left = rect.left;
      if (left + popW > window.innerWidth - 12) {
        left = Math.max(12, window.innerWidth - popW - 12);
      }
      let top = rect.bottom + 8;
      if (top + popH > window.innerHeight - 12 && rect.top > popH + 12) {
        top = rect.top - popH - 8;
      }
      setCoords({ top, left });
    };
    updatePos();

    const handleOutside = (e) => {
      if (
        btnRef.current?.contains(e.target) ||
        popRef.current?.contains(e.target)
      ) return;
      setOpen(false);
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    window.addEventListener('scroll', updatePos, true);
    window.addEventListener('resize', updatePos);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('scroll', updatePos, true);
      window.removeEventListener('resize', updatePos);
    };
  }, [open]);

  if (!trustLevel || !trustLevel.label) return null;

  const tierClass = resolveTierClass(trustLevel.tier);
  const hasScore = typeof trustLevel.score === 'number';
  const themeAttr = typeof document !== 'undefined'
    ? (document.documentElement.getAttribute('data-theme') || 'dark')
    : 'dark';

  const pillContent = (
    <>
      <span className="ntb-dot" aria-hidden="true" />
      <span>{trustLevel.label}</span>
      {hasScore && <span className="ntb-score">{trustLevel.score}</span>}
    </>
  );

  if (!interactive) {
    return (
      <span
        className={`ntb-trigger ${tierClass}${compact ? ' is-compact' : ''}${glass ? ' is-glass' : ''}`}
        title={hasScore ? `Trust Score: ${trustLevel.score}/100 (${trustLevel.label})` : trustLevel.label}
      >
        {pillContent}
      </span>
    );
  }

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        className={`ntb-trigger ${tierClass}${compact ? ' is-compact' : ''}${glass ? ' is-glass' : ''}`}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        title="Click to inspect evidence-based NGO trust breakdown"
        aria-expanded={open}
      >
        {pillContent}
      </button>

      {open && typeof document !== 'undefined' && createPortal(
        <div
          ref={popRef}
          className="ntb-popover"
          data-theme={themeAttr}
          style={{ top: `${coords.top}px`, left: `${coords.left}px` }}
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-label="NGO Trust Level Breakdown"
        >
          <div className="ntb-pop-head">
            <div>
              <div className="ntb-pop-title">NGO Trust Level · {trustLevel.label}</div>
              <div className="ntb-pop-sub">
                {trustLevel.isNew
                  ? 'Verified partner building initial disbursement record'
                  : 'Computed automatically from verified ledger & audit data'}
              </div>
            </div>
            <div className="ntb-pop-score-big">
              {hasScore ? (
                <>
                  {trustLevel.score}<span>/100</span>
                </>
              ) : (
                <span>NEW</span>
              )}
            </div>
          </div>

          <div className="ntb-factors">
            {(trustLevel.breakdown || []).map((f) => {
              const pts = typeof f.points === 'number' ? f.points : null;
              const ratio = pts !== null && f.max > 0 ? Math.min(100, Math.round((pts / f.max) * 100)) : 0;
              const barTone = pts === null ? '' : (ratio < 50 ? ' is-low' : ratio < 75 ? ' is-warn' : '');
              return (
                <div key={f.key} className="ntb-factor-row">
                  <div className="ntb-factor-top">
                    <span className="ntb-factor-lbl">{f.label}</span>
                    <span className="ntb-factor-pts">
                      {pts !== null ? `${pts}/${f.max}` : 'Pending activity'}
                    </span>
                  </div>
                  <div className="ntb-factor-track">
                    <div
                      className={`ntb-factor-fill${barTone}`}
                      style={{ width: `${pts !== null ? ratio : 0}%` }}
                    />
                  </div>
                  <div className="ntb-factor-detail">{f.detail}</div>
                </div>
              );
            })}
          </div>

          <div className="ntb-pop-foot">
            Objective score from SEC/DSWD status, Sepolia disbursement proofs, review timeliness, and upheld audit rulings.
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

/**
 * Private Reviewer-Only Donor Receipt Reliability Pill (NGO & Admin verification queues only).
 */
export function DonorReliabilityPill({ reliability }) {
  if (!reliability || !reliability.label) return null;
  const tier = String(reliability.tier || 'FIRST_TIME').toUpperCase();
  let cls = 'tier-first';
  let icon = 'person_add';
  if (tier === 'RELIABLE') {
    cls = 'tier-reliable';
    icon = 'verified_user';
  } else if (tier === 'VERIFIED') {
    cls = 'tier-verified';
    icon = 'check_circle';
  } else if (tier === 'WATCH') {
    cls = 'tier-watch';
    icon = 'info';
  } else if (tier === 'CAUTION') {
    cls = 'tier-caution';
    icon = 'warning';
  }

  return (
    <span
      className={`drp-pill ${cls}`}
      title={`Internal reviewer signal (private): ${reliability.summary || reliability.label}`}
    >
      <span className="material-symbols-outlined">{icon}</span>
      <span>{reliability.label}</span>
    </span>
  );
}
