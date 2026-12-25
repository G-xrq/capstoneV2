import { auditLabel, explorerLink } from '../utils/relayStatus';
import { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { API_URL } from '../config';
import { useRealtimeSync } from '../hooks/useRealtimeSync';
import EvidenceLightboxModal from './EvidenceLightboxModal';
import './DisbursementProofModal.css';


const CATEGORY_MAP = {
  OFFICIAL_RECEIPT: { label: 'Merchant Receipt', icon: 'receipt_long' },
  GROUND_PHOTO: { label: 'Handover Photo', icon: 'photo_camera' },
  LGU_CERTIFICATE: { label: 'LGU Turnover Cert', icon: 'verified_user' },
  BENEFICIARY_ROSTER: { label: 'Recipient Masterlist', icon: 'assignment_turned_in' },
  LOGISTICS_WAYBILL: { label: 'Logistics Waybill', icon: 'local_shipping' }
};

const AID_CATEGORY_MAP = {
  FOOD_WATER: { label: 'Food & Potable Water', icon: 'rice_bowl' },
  MEDICAL: { label: 'Medical & First Aid', icon: 'medical_services' },
  SHELTER: { label: 'Shelter & Tarpaulins', icon: 'roofing' },
  LOGISTICS: { label: 'Logistics & Transport', icon: 'local_shipping' },
  HYGIENE_CASH: { label: 'Hygiene & Community Aid', icon: 'volunteer_activism' }
};

function parseProofData(raw) {
  const empty = {
    proofs: [],
    expenseBreakdown: [],
    location: '',
    lguPartner: '',
    aidCategory: '',
    allocationMode: '',
    proofDigest: '',
    onChain: undefined,
    blockNumber: null,
    explorerUrl: ''
  };
  if (!raw) return empty;
  if (typeof raw === 'object') {
    return { ...empty, ...raw };
  }
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return { ...empty, proofs: parsed };
    }
    return {
      ...empty,
      proofs: parsed.proofs || (parsed.primaryUrl ? [{ id: 1, url: parsed.primaryUrl, caption: 'Ground Distribution Proof', category: 'OFFICIAL_RECEIPT' }] : []),
      expenseBreakdown: parsed.expenseBreakdown || [],
      location: parsed.location || '',
      lguPartner: parsed.lguPartner || '',
      aidCategory: parsed.aidCategory || '',
      allocationMode: parsed.allocationMode || '',
      proofDigest: parsed.proofDigest || '',
      relayState: parsed.relayState,
        onChain: typeof parsed.onChain === 'boolean' ? parsed.onChain : undefined,
      blockNumber: parsed.blockNumber || null,
      explorerUrl: parsed.explorerUrl || ''
    };
  } catch {
    return {
      ...empty,
      proofs: [{ id: 1, url: raw, caption: 'Ground Distribution Proof', category: 'OFFICIAL_RECEIPT' }]
    };
  }
}

function normalizeProofSrc(rawUrl) {
  const url = String(rawUrl || '').trim();
  if (!url) return '';
  if (url.startsWith('data:') || url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:') || url.startsWith('/api/')) {
    return url;
  }
  if (url.startsWith('/9j/')) return `data:image/jpeg;base64,${url}`;
  if (url.startsWith('iVBORw0')) return `data:image/png;base64,${url}`;
  if (url.startsWith('R0lGOD')) return `data:image/gif;base64,${url}`;
  if (url.startsWith('UklGR')) return `data:image/webp;base64,${url}`;
  return url;
}

function classifyProofFile(proof) {
  const url = String(proof?.url || '').trim();
  const mime = String(proof?.mimeType || proof?.type || '').toLowerCase();
  const name = String(proof?.name || proof?.caption || '').toLowerCase();

  if (
    mime.startsWith('image/') ||
    url.startsWith('data:image/') ||
    url.startsWith('/9j/') ||
    url.startsWith('iVBORw0') ||
    url.startsWith('R0lGOD') ||
    url.startsWith('UklGR') ||
    /\.(png|jpe?g|webp|gif|bmp|avif)$/i.test(name) ||
    (/\.(png|jpe?g|webp|gif|bmp|avif)(\?|$)/i.test(url))
  ) {
    return 'image';
  }
  if (mime === 'application/pdf' || url.startsWith('data:application/pdf') || /\.pdf$/i.test(name) || /\.pdf(\?|$)/i.test(url)) {
    return 'pdf';
  }
  if (
    mime.includes('spreadsheet') ||
    mime.includes('excel') ||
    mime === 'text/csv' ||
    url.includes('spreadsheet') ||
    url.includes('excel') ||
    url.startsWith('data:text/csv') ||
    /\.(xlsx|xls|csv)$/i.test(name)
  ) {
    return 'spreadsheet';
  }
  // Ground photos & receipts without explicit extension default to image preview if URL looks like a hosted media/proof asset
  if (proof?.category === 'GROUND_PHOTO' && (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:'))) {
    return 'image';
  }
  return 'document';
}

function formatBatchDateTime(rawDate) {
  if (!rawDate) return { date: 'Verified Delivery', time: '' };
  const d = new Date(rawDate);
  if (Number.isNaN(d.getTime())) return { date: 'Verified Delivery', time: '' };
  return {
    date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    time: d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
  };
}

function formatShortDate(rawDate) {
  if (!rawDate) return 'Verified';
  const d = new Date(rawDate);
  if (Number.isNaN(d.getTime())) return 'Verified';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function DisbursementProofModal({ camp, isOpen, onClose, theme }) {
  const [disbursements, setDisbursements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activePreview, setActivePreview] = useState(null); // { items: [], index: number }
  const [, setZoomed] = useState(false);
  const [campaignDetails, setCampaignDetails] = useState(null);
  const [copiedKey, setCopiedKey] = useState(null);
  const [selectedBatchIdx, setSelectedBatchIdx] = useState(0);
  const [selectedMediaIdx, setSelectedMediaIdx] = useState(0);

  const campId = camp?.id || camp?.Campaign_ID || camp?.campaignId;

  const handleCopyValue = (key, text) => {
    if (!text) return;
    navigator.clipboard?.writeText(String(text)).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
  };

  // Reset selected batch & preview ONLY when the modal opens for a campaign (NOT when activePreview toggles!)
  useEffect(() => {
    if (isOpen) {
      setSelectedBatchIdx(0);
      setSelectedMediaIdx(0);
      setActivePreview(null);
      setZoomed(false);
    }
  }, [isOpen, campId]);

  useEffect(() => {
    setSelectedMediaIdx(0);
  }, [selectedBatchIdx]);

  // Keyboard navigation (Escape closes lightbox first, then modal; ArrowLeft/Right or Up/Down switches batches when lightbox closed)
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (activePreview) {
          setActivePreview(null);
          setZoomed(false);
        } else {
          onClose?.();
        }
      } else if (!activePreview && disbursements.length > 1) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          setSelectedBatchIdx((prev) => (prev + 1) % disbursements.length);
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          setSelectedBatchIdx((prev) => (prev - 1 + disbursements.length) % disbursements.length);
        }
      } else if (activePreview && activePreview.items.length > 1) {
        if (e.key === 'ArrowRight') {
          setZoomed(false);
          setActivePreview((prev) => prev ? { ...prev, index: (prev.index + 1) % prev.items.length } : null);
        } else if (e.key === 'ArrowLeft') {
          setZoomed(false);
          setActivePreview((prev) => prev ? { ...prev, index: (prev.index - 1 + prev.items.length) % prev.items.length } : null);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, activePreview, disbursements.length, onClose]);

  useEffect(() => {
    if (!isOpen || !campId) return;

    let isMounted = true;
    const fetchDisbursementsAndDetails = async () => {
      setLoading(true);
      try {
        const needsCampDetails =
          (!camp?.title && !camp?.Campaign_Title) ||
          (!camp?.orgName && !camp?.Org_Name);
        const fetchPromises = [fetch(`${API_URL}/api/campaigns/${campId}/disbursements`)];
        if (needsCampDetails) {
          fetchPromises.push(fetch(`${API_URL}/api/campaigns/${campId}`));
        }

        const [disbRes, campRes] = await Promise.all(fetchPromises);

        if (isMounted && disbRes && disbRes.ok) {
          const data = await disbRes.json();
          setDisbursements(Array.isArray(data) ? data : []);
        } else if (isMounted) {
          setDisbursements([]);
        }

        if (isMounted && campRes && campRes.ok) {
          const cData = await campRes.json();
          setCampaignDetails(cData);
        }
      } catch (err) {
        console.error('Failed to fetch disbursements:', err);
        if (isMounted) setDisbursements([]);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchDisbursementsAndDetails();
    return () => { isMounted = false; };
  }, [isOpen, campId]);

  useRealtimeSync(
    ['disbursements', 'campaigns'],
    async () => {
      if (!isOpen || !campId) return;
      try {
        const res = await fetch(`${API_URL}/api/campaigns/${campId}/disbursements?_t=${Date.now()}`, { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          setDisbursements(Array.isArray(data) ? data : []);
        }
      } catch {
          if (import.meta.env.DEV) console.debug('Optional operation failed in DisbursementProofModal.');
        }
    },
    { enabled: Boolean(isOpen && campId), debounceMs: 250 }
  );

  // Clamp selectedBatchIdx cleanly if disbursements array shrinks
  const safeBatchIdx = disbursements.length > 0 ? Math.min(selectedBatchIdx, disbursements.length - 1) : 0;

  // Display batches chronologically left-to-right: Batch #1, Batch #2, ...
  const parsedBatches = useMemo(() => {
    return [...disbursements].reverse().map((d, idx) => ({
      d,
      idx,
      batchNumber: idx + 1,
      proofData: { ...parseProofData(d.proofUrl), ...(d.relayState ? { relayState: d.relayState, onChain: d.relayState === 'confirmed' } : {}) }
    }));
  }, [disbursements]);

  if (!isOpen || !camp) return null;

  const displayTitle =
    campaignDetails?.title ||
    campaignDetails?.Campaign_Title ||
    camp.title ||
    camp.Campaign_Title ||
    'Relief Operation';
  const displayOrg =
    camp.orgName ||
    camp.Org_Name ||
    campaignDetails?.orgName ||
    campaignDetails?.Org_Name ||
    disbursements[0]?.orgName ||
    'Accredited Relief Org';

  const totalDisbursedPhp = disbursements.reduce((sum, d) => sum + parseFloat(d.amountPhp || 0), 0);
  const totalBeneficiaries = disbursements.reduce((sum, d) => sum + (parseInt(d.beneficiariesReached, 10) || 0), 0);
  const totalProofFiles = parsedBatches.reduce((sum, b) => sum + (b.proofData.proofs?.length || 0), 0);

  const activeBatch = parsedBatches[safeBatchIdx] || null;
  const currentTheme = theme || (typeof document !== 'undefined' ? document.documentElement.getAttribute('data-theme') : 'dark') || 'dark';
  const currentPreviewItem = activePreview ? activePreview.items[activePreview.index] : null;

  return createPortal(
    <>
      <div className="bbdrts-modal-overlay" onClick={onClose} role="dialog" aria-modal="true" data-theme={currentTheme}>
        <div
          className="dpm-modal"
          onClick={(e) => e.stopPropagation()}
          data-theme={currentTheme}
        >
          {/* ── 1. Clean Single-Row Executive Header ── */}
          <header className="dpm-header">
            <div className="dpm-header-left">
              <div className="dpm-header-icon" aria-hidden="true">
                <span className="material-symbols-outlined">verified</span>
              </div>
              <div className="dpm-header-copy">
                <h2 className="dpm-title" title={displayTitle}>{displayTitle}</h2>
                <div className="dpm-subtitle-row">
                  <span className="dpm-sub-org" title={displayOrg}>{displayOrg}</span>
                  {!loading && disbursements.length > 0 && (
                    <>
                      <span className="dpm-dot-sep">·</span>
                      <span className="dpm-sub-stat">
                        <strong className="is-accent">₱{totalDisbursedPhp.toLocaleString('en-US')}</strong> disbursed
                      </span>
                      {totalBeneficiaries > 0 && (
                        <>
                          <span className="dpm-dot-sep">·</span>
                          <span className="dpm-sub-stat">
                            <strong>{totalBeneficiaries.toLocaleString('en-US')}</strong> reached
                          </span>
                        </>
                      )}
                      {totalProofFiles > 0 && (
                        <>
                          <span className="dpm-dot-sep">·</span>
                          <span className="dpm-sub-stat">
                            {totalProofFiles} {totalProofFiles === 1 ? 'proof file' : 'proof files'}
                          </span>
                        </>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="bbdrts-modal-head-actions">
              <button type="button" className="bbdrts-kbd-btn" onClick={onClose} title="Press Esc to close">
                ESC
              </button>
              <button type="button" className="dpm-close-btn" onClick={onClose} aria-label="Close modal" title="Close (Esc)">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
          </header>

          {/* ── 2. Horizontal Batch Switcher Strip (only when 2+ batches exist) ── */}
          {!loading && parsedBatches.length > 1 && (
            <div className="dpm-batch-bar" role="tablist" aria-label="Disbursement batches">
              <div className="dpm-batch-tabs">
                {parsedBatches.map(({ d, idx, batchNumber, proofData }) => {
                  const isSelected = safeBatchIdx === idx;
                  const isLiveOnChain = proofData.onChain === true;
                  return (
                    <button
                      key={d.id || idx}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      className={`dpm-batch-tab${isSelected ? ' is-active' : ''}`}
                      onClick={() => setSelectedBatchIdx(idx)}
                    >
                      {isLiveOnChain && <span className="dpm-batch-dot" aria-hidden="true" />}
                      <span className="dpm-batch-tab-title">Batch #{batchNumber}</span>
                      <span className="dpm-batch-tab-amt">₱{parseFloat(d.amountPhp || 0).toLocaleString('en-US')}</span>
                      <span className="dpm-batch-tab-date">{formatShortDate(d.disbursedAt)}</span>
                    </button>
                  );
                })}
              </div>
              <span className="dpm-batch-counter">
                {safeBatchIdx + 1} / {parsedBatches.length}
              </span>
            </div>
          )}

          {/* ── 3. Main Content Area ── */}
          <div className="dpm-workspace">
            {loading ? (
              <div className="dpm-state-box">
                <div className="spinner-border text-primary" role="status" style={{ width: '1.6rem', height: '1.6rem' }} />
                <span>Fetching live cryptographic distribution records…</span>
              </div>
            ) : disbursements.length === 0 ? (
              <div className="dpm-state-box">
                <div className="dpm-empty-icon">
                  <span className="material-symbols-outlined">pending_actions</span>
                </div>
                <h3>No Disbursements Recorded Yet</h3>
                <p>
                  The NGO is currently procuring supplies and mobilizing logistics for this operation. Audited receipts and distribution photos will appear here automatically once aid is released.
                </p>
              </div>
            ) : activeBatch ? (() => {
              const { d, idx, batchNumber, proofData } = activeBatch;
              const proofsList = proofData.proofs || [];
              const expensesList = proofData.expenseBreakdown || [];
              const aidCat = proofData.aidCategory ? AID_CATEGORY_MAP[proofData.aidCategory] : null;
              const isLiveOnChain = proofData.onChain === true;
              const explorerHref = proofData.relayState === 'local' ? undefined : explorerLink(d.txHash);
              const dtParts = formatBatchDateTime(d.disbursedAt);

              const previewableItems = proofsList.map((proof, pIdx) => {
                const cat = CATEGORY_MAP[proof.category] || CATEGORY_MAP.OFFICIAL_RECEIPT;
                const fileKind = classifyProofFile(proof);
                const resolvedUrl = normalizeProofSrc(proof.url);
                const hostedUrl = d.id ? `${API_URL}/api/disbursements/${d.id}/proof/${pIdx}` : resolvedUrl;
                const downloadHref = d.id ? `${hostedUrl}?download=1` : resolvedUrl;
                const safeDownloadName = proof.name || `relief-proof-${d.id || idx}-${pIdx + 1}`;
                return {
                  pIdx,
                  proof,
                  cat,
                  fileKind,
                  url: resolvedUrl || hostedUrl,
                  hostedUrl,
                  downloadHref,
                  fileName: safeDownloadName,
                  title: proof.caption || proof.name || 'Verifiable Document',
                  category: cat.label
                };
              });

              const lightboxItems = previewableItems.filter((item) => item.fileKind === 'image' || item.fileKind === 'pdf');
              const safeMediaIdx = previewableItems.length > 0 ? Math.min(selectedMediaIdx, previewableItems.length - 1) : 0;
              const featuredItem = previewableItems[safeMediaIdx] || null;

              const openItemPreview = (item) => {
                if (!item) return;
                if (item.fileKind === 'spreadsheet' || item.fileKind === 'document') {
                  window.open(item.downloadHref, '_blank', 'noopener,noreferrer');
                  return;
                }
                const lbIdx = lightboxItems.findIndex((x) => x.pIdx === item.pIdx);
                setZoomed(false);
                setActivePreview({
                  items: lightboxItems,
                  index: lbIdx >= 0 ? lbIdx : 0
                });
              };

              const specRows = [
                ...(aidCat ? [{ icon: aidCat.icon, label: 'Aid Category', value: aidCat.label }] : []),
                ...(d.beneficiariesReached > 0
                  ? [{ icon: 'groups', label: 'Recipients', value: `${Number(d.beneficiariesReached).toLocaleString('en-US')} Families` }]
                  : []),
                ...(proofData.location ? [{ icon: 'location_on', label: 'Distribution Site', value: proofData.location }] : []),
                ...(proofData.lguPartner ? [{ icon: 'handshake', label: 'LGU / Partner', value: proofData.lguPartner }] : [])
              ];

              return (
                <div className={`dpm-split-body${featuredItem ? '' : ' is-no-media'}`} key={d.id || idx}>
                  {/* ── LEFT PANE: Visual Evidence Stage (Hero First) ── */}
                  {featuredItem && (
                    <section className="dpm-media-pane" aria-label="Verified evidence gallery">
                      <div className="dpm-pane-eyebrow">
                        <span className="dpm-pane-label">
                          <span className="material-symbols-outlined">collections</span>
                          <span>
                            Verified Evidence
                            {previewableItems.length > 1 ? ` · ${safeMediaIdx + 1} of ${previewableItems.length}` : ''}
                          </span>
                        </span>
                        <span className="dpm-privacy-tag">
                          <span className="material-symbols-outlined">shield_person</span>
                          <span>RA 10173 Privacy-Protected</span>
                        </span>
                      </div>

                      <div
                        className="dpm-hero-frame"
                        role="button"
                        tabIndex={0}
                        onClick={() => openItemPreview(featuredItem)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            openItemPreview(featuredItem);
                          }
                        }}
                      >
                        {featuredItem.fileKind === 'image' ? (
                          <>
                            <img
                              src={featuredItem.url}
                              alt={featuredItem.title}
                              className="dpm-hero-img"
                              onError={(e) => {
                                if (featuredItem.hostedUrl && e.currentTarget.src !== featuredItem.hostedUrl) {
                                  e.currentTarget.src = featuredItem.hostedUrl;
                                }
                              }}
                            />
                            <div className="dpm-hero-hover-pill">
                              <span className="material-symbols-outlined">zoom_in</span>
                              <span>Inspect Fullscreen</span>
                            </div>
                          </>
                        ) : (
                          <div className={`dpm-hero-doc is-${featuredItem.fileKind}`}>
                            <span className="material-symbols-outlined dpm-hero-doc-ico">
                              {featuredItem.fileKind === 'pdf'
                                ? 'picture_as_pdf'
                                : featuredItem.fileKind === 'spreadsheet'
                                  ? 'table_view'
                                  : 'description'}
                            </span>
                            <span className="dpm-hero-doc-kind">
                              {featuredItem.fileKind === 'pdf'
                                ? 'PDF Document'
                                : featuredItem.fileKind === 'spreadsheet'
                                  ? 'Excel / CSV Masterlist'
                                  : 'Audit Document'}
                            </span>
                            {featuredItem.proof.fileSize && (
                              <span className="dpm-hero-doc-size">{featuredItem.proof.fileSize}</span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Clean Caption & File Action Bar */}
                      <div className="dpm-media-caption-bar">
                        <div className="dpm-media-caption-meta">
                          <span className="dpm-media-cat-chip">
                            <span className="material-symbols-outlined">{featuredItem.cat.icon}</span>
                            <span>{featuredItem.cat.label}</span>
                          </span>
                          <span className="dpm-media-title" title={featuredItem.title}>
                            {featuredItem.title}
                          </span>
                        </div>
                        <div className="dpm-media-actions">
                          <button
                            type="button"
                            className="dpm-inline-btn"
                            onClick={() => openItemPreview(featuredItem)}
                          >
                            <span className="material-symbols-outlined">
                              {featuredItem.fileKind === 'image' ? 'open_in_full' : featuredItem.fileKind === 'pdf' ? 'visibility' : 'open_in_new'}
                            </span>
                            <span>{featuredItem.fileKind === 'image' ? 'Inspect' : featuredItem.fileKind === 'pdf' ? 'Preview' : 'Open'}</span>
                          </button>
                          <a
                            href={featuredItem.downloadHref}
                            download={featuredItem.fileName}
                            target="_blank"
                            rel="noreferrer"
                            className="dpm-icon-btn"
                            title={`Download ${featuredItem.fileName}`}
                            aria-label={`Download ${featuredItem.fileName}`}
                          >
                            <span className="material-symbols-outlined">download</span>
                          </a>
                        </div>
                      </div>

                      {/* Multi-file Thumbnail Filmstrip (only when 2+ files in batch) */}
                      {previewableItems.length > 1 && (
                        <div className="dpm-thumb-strip" role="listbox" aria-label="Evidence files">
                          {previewableItems.map((item, mIdx) => (
                            <button
                              key={item.proof.id || item.pIdx}
                              type="button"
                              role="option"
                              aria-selected={mIdx === safeMediaIdx}
                              className={`dpm-thumb-btn${mIdx === safeMediaIdx ? ' is-active' : ''}`}
                              onClick={() => setSelectedMediaIdx(mIdx)}
                              title={item.title}
                            >
                              {item.fileKind === 'image' ? (
                                <img
                                  src={item.url}
                                  alt={item.title}
                                  loading="lazy"
                                  onError={(e) => {
                                    if (item.hostedUrl && e.currentTarget.src !== item.hostedUrl) {
                                      e.currentTarget.src = item.hostedUrl;
                                    }
                                  }}
                                />
                              ) : (
                                <span className="dpm-thumb-doc">
                                  <span className="material-symbols-outlined">
                                    {item.fileKind === 'pdf' ? 'picture_as_pdf' : 'description'}
                                  </span>
                                </span>
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                    </section>
                  )}

                  {/* ── RIGHT PANE: Structured Audit Dossier ── */}
                  <aside className="dpm-audit-pane" aria-label="Disbursement audit details">
                    {/* Release Amount & Verification Header */}
                    <div className="dpm-release-hero">
                      <div className="dpm-release-top">
                        <span className="dpm-release-label">Disbursement #{batchNumber}</span>
                        {isLiveOnChain ? (
                          <span className="dpm-status-pill">
                            <span className="dpm-status-dot" />
                            <span>On-Chain</span>
                          </span>
                        ) : proofData.onChain === false ? (
                          <span className="dpm-status-pill is-muted">
                            <span>{auditLabel(d.txHash, proofData.relayState || 'local')}</span>
                          </span>
                        ) : null}
                      </div>

                      <div className="dpm-release-amount">
                        ₱{parseFloat(d.amountPhp || 0).toLocaleString('en-US')}
                      </div>

                      <div className="dpm-release-time">
                        <span className="material-symbols-outlined">schedule</span>
                        <span>
                          {dtParts.date}
                          {dtParts.time ? ` · ${dtParts.time}` : ''}
                        </span>
                      </div>
                    </div>

                    {/* Clean Key-Value Spec Rows */}
                    {specRows.length > 0 && (
                      <div className="dpm-spec-list">
                        {specRows.map((row) => (
                          <div key={row.label} className="dpm-spec-row">
                            <span className="dpm-spec-key">
                              <span className="material-symbols-outlined">{row.icon}</span>
                              <span>{row.label}</span>
                            </span>
                            <span className="dpm-spec-val" title={row.value}>{row.value}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Relief Distribution Summary */}
                    {d.impactSummary && (
                      <div className="dpm-section">
                        <div className="dpm-section-title">Distribution Summary</div>
                        <p className="dpm-summary-text">{d.impactSummary}</p>
                      </div>
                    )}

                    {/* Itemized Expense Breakdown */}
                    {expensesList.length > 0 && (
                      <div className="dpm-section">
                        <div className="dpm-section-title">
                          Itemized Procurement ({expensesList.length})
                        </div>
                        <div className="dpm-expense-wrap">
                          <table className="dpm-expense-table">
                            <thead>
                              <tr>
                                <th>Item</th>
                                <th>Qty</th>
                                <th style={{ textAlign: 'right' }}>PHP</th>
                              </tr>
                            </thead>
                            <tbody>
                              {expensesList.map((exp, eIdx) => (
                                <tr key={eIdx}>
                                  <td>{exp.description || 'Relief Supplies'}</td>
                                  <td className="is-muted">{exp.quantity || '—'}</td>
                                  <td className="is-num">
                                    ₱{parseFloat(exp.costPhp || 0).toLocaleString('en-US')}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* Cryptographic Audit Proof */}
                    {(d.txHash || proofData.proofDigest) && (
                      <div className="dpm-section">
                        <div className="dpm-section-head">
                          <span className="dpm-section-title">Cryptographic Audit Proof</span>
                          {proofData.blockNumber && (
                            <span className="dpm-block-tag">
                              Block #{Number(proofData.blockNumber).toLocaleString()}
                            </span>
                          )}
                        </div>

                        {d.txHash && (
                          <div className="dpm-hash-row">
                            <code className="dpm-hash-code" title={d.txHash}>{d.txHash}</code>
                            <div className="dpm-hash-actions">
                              <button
                                type="button"
                                className="dpm-mini-btn"
                                onClick={() => handleCopyValue(`tx_${d.id || idx}`, d.txHash)}
                                title="Copy transaction hash"
                              >
                                <span className="material-symbols-outlined">
                                  {copiedKey === `tx_${d.id || idx}` ? 'check' : 'content_copy'}
                                </span>
                                <span>{copiedKey === `tx_${d.id || idx}` ? 'Copied' : 'Copy'}</span>
                              </button>
                              {explorerHref && (
                                <a
                                  href={explorerHref}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="dpm-mini-btn"
                                  title="Verify on Sepolia Etherscan"
                                >
                                  <span className="material-symbols-outlined">open_in_new</span>
                                  <span>Etherscan</span>
                                </a>
                              )}
                            </div>
                          </div>
                        )}

                        {proofData.proofDigest && (
                          <div className="dpm-digest-row">
                            <span className="dpm-digest-lbl">SHA-256</span>
                            <code className="dpm-digest-code" title={proofData.proofDigest}>
                              {proofData.proofDigest}
                            </code>
                            <button
                              type="button"
                              className="dpm-icon-btn is-sm"
                              onClick={() => handleCopyValue(`dig_${d.id || idx}`, proofData.proofDigest)}
                              title="Copy SHA-256 digest"
                            >
                              <span className="material-symbols-outlined">
                                {copiedKey === `dig_${d.id || idx}` ? 'check' : 'content_copy'}
                              </span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </aside>
                </div>
              );
            })() : null}
          </div>

          {/* ── 4. Minimal Footer ── */}
          <footer className="dpm-footer">
            <div className="dpm-footer-left">
              <span className="material-symbols-outlined">verified_user</span>
              <span>Synchronized with Ethereum Sepolia &amp; BBDRTS Audit Vault</span>
            </div>
            <button type="button" className="dpm-done-btn" onClick={onClose}>
              Done
            </button>
          </footer>
        </div>
      </div>

      {/* Cinema-Grade Lightbox for Image Proofs; Dedicated Frame Viewer for PDF Proofs */}
      {currentPreviewItem && currentPreviewItem.fileKind === 'image' && (() => {
        const imageItems = activePreview.items.filter((it) => it.fileKind === 'image');
        const activeImgIdx = Math.max(0, imageItems.findIndex((it) => it.pIdx === currentPreviewItem.pIdx));
        return (
          <EvidenceLightboxModal
            photos={imageItems.map((it) => it.url || it.hostedUrl)}
            activeIndex={activeImgIdx}
            isOpen={true}
            onClose={() => {
              setActivePreview(null);
              setZoomed(false);
            }}
            onChangeIndex={(nextImgIdx) => {
              const targetItem = imageItems[nextImgIdx];
              if (!targetItem) return;
              const fullIdx = activePreview.items.findIndex((it) => it.pIdx === targetItem.pIdx);
              if (fullIdx >= 0) {
                setActivePreview((prev) => (prev ? { ...prev, index: fullIdx } : null));
              }
            }}
            title={currentPreviewItem.title || displayTitle}
            subtitle={`${currentPreviewItem.category || 'Verified Evidence'} · RA 10173 Privacy-Protected`}
          />
        );
      })()}

      {currentPreviewItem && currentPreviewItem.fileKind === 'pdf' && (
        <div
          className="bbdrts-proof-zoom-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Evidence Preview"
          data-theme={currentTheme}
          onClick={() => {
            setActivePreview(null);
            setZoomed(false);
          }}
        >
          <div className="zoom-card" onClick={(e) => e.stopPropagation()}>
            <div className="zoom-header">
              <div className="zoom-header-meta">
                <div className="zoom-badge-row">
                  <span className="zoom-badge">{currentPreviewItem.category}</span>
                  {activePreview.items.length > 1 && (
                    <span className="zoom-counter">
                      {activePreview.index + 1} / {activePreview.items.length}
                    </span>
                  )}
                </div>
                <div className="zoom-title" title={currentPreviewItem.title}>{currentPreviewItem.title}</div>
              </div>
              <div className="zoom-actions">
                {currentPreviewItem.hostedUrl && (
                  <a
                    href={currentPreviewItem.hostedUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="zoom-action-btn"
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>open_in_new</span>
                    <span>Open Tab</span>
                  </a>
                )}
                <a
                  href={currentPreviewItem.downloadHref}
                  download={currentPreviewItem.fileName}
                  target="_blank"
                  rel="noreferrer"
                  className="zoom-action-btn"
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>download</span>
                  <span>Download</span>
                </a>
                <button
                  type="button"
                  className="bbdrts-kbd-btn"
                  onClick={() => {
                    setActivePreview(null);
                    setZoomed(false);
                  }}
                  title="Press Esc to close"
                >
                  ESC
                </button>
                <button
                  type="button"
                  className="zoom-close-inline-btn"
                  onClick={() => {
                    setActivePreview(null);
                    setZoomed(false);
                  }}
                  aria-label="Close preview"
                  title="Close (Esc)"
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>close</span>
                </button>
              </div>
            </div>

            <div className="zoom-img-container">
              <iframe
                src={currentPreviewItem.hostedUrl || currentPreviewItem.url}
                title={currentPreviewItem.title}
                className="zoom-pdf-frame"
              />
            </div>
          </div>
        </div>
      )}
    </>,
    document.body
  );
}
