import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import '../styles/FileDisputeModal.css';

function compressEvidenceImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const maxSide = 1280;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          const ratio = Math.min(maxSide / width, maxSide / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

const ORG_VERDICT_META = {
  UPHELD_NGO_FAULT: { label: 'Upheld · NGO Discrepancy', cls: 'is-upheld', trustNote: '-8 pts on NGO Trust Level (Upheld Fault)' },
  DISMISSED_DONOR_ERROR: { label: 'Dismissed · Credit Verified', cls: 'is-dismissed', trustNote: 'No penalty to NGO Trust Level' },
  MUTUAL_ADJUSTMENT: { label: 'Mutual Audit Adjustment', cls: 'is-adjusted', trustNote: 'No trust penalty · reconciled by Admin' }
};

const NGO_RESPONSE_PRESETS = [
  'Our incoming GCash/Bank history confirms only the credited amount was received for this reference.',
  'The credited amount reflects a clerical entry error; we acknowledge the discrepancy for admin adjustment.',
  'Attached is our official incoming transaction history screenshot matching this reference number.'
];

export default function OrgDisputesPanel({
  disputes = [],
  apiUrl,
  onRefresh,
  onToast,
  onInspectDisputeReceipt
}) {
  const [activeDispute, setActiveDispute] = useState(null);
  const [evidenceData, setEvidenceData] = useState(null);
  const [loadingEvidence, setLoadingEvidence] = useState(false);
  const [responseText, setResponseText] = useState('');
  const [proofBase64, setProofBase64] = useState(null);
  const [proofFileName, setProofFileName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [zoomImage, setZoomImage] = useState(null);
  const [showHistory, setShowHistory] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!activeDispute && !zoomImage) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (zoomImage) setZoomImage(null);
        else if (!submitting) setActiveDispute(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeDispute, zoomImage, submitting]);

  if (!Array.isArray(disputes) || disputes.length === 0) return null;

  const openRespondModal = async (dp) => {
    setActiveDispute(dp);
    setResponseText(dp.ngoResponse || '');
    setProofBase64(null);
    setProofFileName('');
    setError('');
    setEvidenceData(null);
    setLoadingEvidence(true);

    try {
      const token = localStorage.getItem('bbdrts_token') || sessionStorage.getItem('bbdrts_token');
      const res = await fetch(`${apiUrl}/api/disputes/${dp.id}/evidence`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setEvidenceData(data);
        if (data.ngoEvidenceBase64) {
          setProofBase64(data.ngoEvidenceBase64);
          setProofFileName('Previously submitted counter-proof');
        }
      }
    } catch (_) {
      // ignore
    } finally {
      setLoadingEvidence(false);
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please upload a valid PNG, JPG, or WebP screenshot.');
      return;
    }
    try {
      setError('');
      const compressed = await compressEvidenceImage(file);
      setProofBase64(compressed);
      setProofFileName(file.name);
    } catch (err) {
      setError(err.message || 'Could not process image.');
    }
  };

  const handleSubmitCounterProof = async (e) => {
    e.preventDefault();
    if (!activeDispute) return;
    setError('');
    const clean = responseText.trim();
    if (clean.length < 5) {
      setError('Please enter your explanation (at least 5 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const token = localStorage.getItem('bbdrts_token') || sessionStorage.getItem('bbdrts_token');
      const res = await fetch(`${apiUrl}/api/org/disputes/${activeDispute.id}/respond`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          responseText: clean,
          evidenceBase64: proofBase64
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to submit counter-evidence.');
        setSubmitting(false);
        return;
      }
      if (onToast) onToast(data.message || 'Counter-evidence submitted to Administrators.');
      setActiveDispute(null);
      if (onRefresh) onRefresh({ silent: true });
    } catch (err) {
      setError(err.message || 'Network error while submitting response.');
    } finally {
      setSubmitting(false);
    }
  };

  const openDisputes = disputes.filter((d) => d.status === 'OPEN' || d.status === 'UNDER_REVIEW');
  const closedDisputes = disputes.filter((d) => d.status === 'RESOLVED' || d.status === 'DISMISSED');
  const openCount = openDisputes.length;
  const closedCount = closedDisputes.length;
  const isSettled = openCount === 0;
  const visibleDisputes = isSettled
    ? (showHistory ? disputes : [])
    : (showHistory ? disputes : openDisputes);

  return (
    <div className={`odp-section${isSettled ? ' is-settled' : ''}`}>
      <div className="odp-head">
        <div className="odp-title-row">
          <span
            className="material-symbols-outlined"
            style={{ fontSize: '19px', color: isSettled ? '#10b981' : '#ef4444' }}
          >
            {isSettled ? 'verified_user' : 'gavel'}
          </span>
          <div>
            <h3 className="odp-title">
              {isSettled
                ? `Audit Dispute History · 0 Active · ${closedCount} Settled`
                : `Donor Audit Disputes (${openCount} Active · ${disputes.length} Total)`}
            </h3>
            {!isSettled && (
              <p className="odp-sub">
                Submit your incoming GCash, Maya, or Bank transaction history screenshot so Administrators can verify the exact received amount.
              </p>
            )}
          </div>
        </div>

        {closedCount > 0 && (
          <button
            type="button"
            className={`odp-toggle-btn${showHistory ? ' is-open' : ''}`}
            onClick={() => setShowHistory((prev) => !prev)}
            aria-expanded={showHistory}
          >
            <span>
              {showHistory
                ? 'Hide History'
                : isSettled
                  ? `View History (${closedCount})`
                  : `Show ${closedCount} Settled`}
            </span>
            <span className="material-symbols-outlined odp-toggle-caret">expand_more</span>
          </button>
        )}
      </div>

      {visibleDisputes.length > 0 && (
      <div className="odp-list">
        {visibleDisputes.map((dp) => {
          const isClosed = dp.status === 'RESOLVED' || dp.status === 'DISMISSED';
          const isAdj = Boolean(Number(dp.adjustmentApplied || 0));
          const hasResponded = Boolean(dp.ngoResponse || Number(dp.hasNgoEvidence));
          const varNum = Number(dp.variancePhp || 0);
          const adjDelta = Number(dp.adjustmentDeltaPhp || 0);
          return (
            <div key={dp.id} className="odp-item">
              <div className="odp-item-main">
                <div className="odp-item-top">
                  <span className="odp-ticket">#{dp.ticketCode}</span>
                  <span className={`fdm-status-badge ${dp.status === 'RESOLVED' ? 'resolved' : dp.status === 'UNDER_REVIEW' ? 'review' : dp.status === 'DISMISSED' ? 'dismissed' : 'open'}`}>
                    {dp.status === 'UNDER_REVIEW' ? 'Under Review' : dp.status}
                  </span>
                  {dp.adminVerdict && ORG_VERDICT_META[dp.adminVerdict] && (
                    <span className={`fdm-verdict-pill ${ORG_VERDICT_META[dp.adminVerdict].cls}`}>
                      {ORG_VERDICT_META[dp.adminVerdict].label}
                    </span>
                  )}
                  {isAdj ? (
                    <span className="fdm-verdict-pill is-adjusted">
                      Reconciled: ₱{Number(dp.creditedPhp || 0).toLocaleString()} → ₱{Number(dp.adjustedPhp || 0).toLocaleString()} ({adjDelta >= 0 ? '+' : '-'}₱{Math.abs(adjDelta).toLocaleString()})
                    </span>
                  ) : (
                    <span style={{ fontSize: '0.76rem', fontWeight: 700, color: varNum < 0 ? '#ef4444' : '#f59e0b' }}>
                      Declared ₱{Number(dp.declaredPhp || 0).toLocaleString()} → Credited ₱{Number(dp.creditedPhp || 0).toLocaleString()} ({varNum < 0 ? '-' : '+'}₱{Math.abs(varNum).toLocaleString()})
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  <strong>{dp.campaignTitle}</strong> · Donor: {dp.donorName || 'Verified Donor'}
                  {dp.referenceNumber ? ` · Ref ${dp.referenceNumber}` : ''}
                </div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  Claim: {dp.reason}
                </div>
              </div>

              <div className="odp-item-actions" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                {typeof onInspectDisputeReceipt === 'function' && (
                  <button
                    type="button"
                    className="fdm-btn-sec"
                    onClick={() => onInspectDisputeReceipt(dp)}
                    title="Filter Donation Ledger to this disputed entry"
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>receipt_long</span>
                    <span>View in Ledger</span>
                  </button>
                )}
                <button
                  type="button"
                  className={isClosed ? 'fdm-btn-sec' : 'fdm-btn-danger'}
                  style={hasResponded && !isClosed ? { background: '#f59e0b', color: '#0b0b0b' } : undefined}
                  onClick={() => openRespondModal(dp)}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>
                    {isClosed ? 'visibility' : hasResponded ? 'edit_document' : 'upload_file'}
                  </span>
                  <span>
                    {isClosed ? 'View Ruling' : hasResponded ? 'Update Counter-Proof' : 'Submit Counter-Proof'}
                  </span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
      )}

      {/* NGO Counter-Proof Modal */}
      {activeDispute &&
        createPortal(
          <div
            className="fdm-backdrop"
            onClick={(e) => {
              if (e.target === e.currentTarget && !submitting) setActiveDispute(null);
            }}
          >
            <div className="fdm-modal is-wide" role="dialog" aria-modal="true" aria-labelledby="odp-modal-title">
              <div className="fdm-header">
                <div className="fdm-title-wrap">
                  <div className={`fdm-icon-box ${(activeDispute.status === 'RESOLVED' || activeDispute.status === 'DISMISSED') ? 'ok' : 'warn'}`}>
                    <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>
                      {(activeDispute.status === 'RESOLVED' || activeDispute.status === 'DISMISSED') ? 'task_alt' : 'gavel'}
                    </span>
                  </div>
                  <div>
                    <h3 id="odp-modal-title" className="fdm-title">
                      {(activeDispute.status === 'RESOLVED' || activeDispute.status === 'DISMISSED')
                        ? `Audit Ruling Record · #${activeDispute.ticketCode}`
                        : `Dispute Response · #${activeDispute.ticketCode}`}
                    </h3>
                    <p className="fdm-sub">
                      {(activeDispute.status === 'RESOLVED' || activeDispute.status === 'DISMISSED')
                        ? `Final governance adjudication and ledger record for Ref ${activeDispute.referenceNumber || 'N/A'}.`
                        : `Provide your incoming GCash/Maya/Bank history screenshot for Ref ${activeDispute.referenceNumber || 'N/A'} to assist Admin verification.`}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="fdm-close"
                  onClick={() => !submitting && setActiveDispute(null)}
                  aria-label="Close modal"
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '19px' }}>close</span>
                </button>
              </div>

              <form onSubmit={handleSubmitCounterProof} style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', flex: 1, minHeight: 0 }}>
                <div className="fdm-body">
                  {(() => {
                    const isAdj = Boolean(Number(activeDispute.adjustmentApplied || 0) || evidenceData?.adjustmentApplied);
                    const finalCredPhp = isAdj
                      ? Number(activeDispute.adjustedPhp ?? evidenceData?.adjustedPhp ?? activeDispute.creditedPhp ?? 0)
                      : Number(activeDispute.creditedPhp || 0);
                    const adjDelta = Number(activeDispute.adjustmentDeltaPhp ?? evidenceData?.adjustmentDeltaPhp ?? 0);
                    return (
                      <div className="fdm-summary-grid">
                        <div className="fdm-stat">
                          <div className="fdm-stat-lbl">Donor Declared</div>
                          <div className="fdm-stat-val">₱{Number(activeDispute.declaredPhp || 0).toLocaleString()}</div>
                        </div>
                        <div className="fdm-stat">
                          <div className="fdm-stat-lbl">{isAdj ? 'Final Credited (Adjusted)' : 'Your Credited Amount'}</div>
                          <div className="fdm-stat-val" style={isAdj ? { color: '#10b981' } : undefined}>
                            ₱{finalCredPhp.toLocaleString()}
                          </div>
                        </div>
                        <div className="fdm-stat">
                          <div className="fdm-stat-lbl">{isAdj ? 'Ledger Adjustment' : 'Variance'}</div>
                          {isAdj ? (
                            <div className="fdm-stat-val" style={{ color: '#10b981' }}>
                              {adjDelta >= 0 ? '+' : '-'}₱{Math.abs(adjDelta).toLocaleString()} Reconciled
                            </div>
                          ) : (
                            <div className={`fdm-stat-val ${Number(activeDispute.variancePhp || 0) < 0 ? 'danger' : 'warn'}`}>
                              {Number(activeDispute.variancePhp || 0) < 0 ? '-' : '+'}₱{Math.abs(Number(activeDispute.variancePhp || 0)).toLocaleString()}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()}

                  <div className="fdm-evidence-grid">
                    {/* Left: Donor Claim & Original Slip */}
                    <div className="fdm-evidence-col">
                      <div className="fdm-col-head">
                        <span className="fdm-col-title">Donor&apos;s Submitted Claim &amp; Slip</span>
                      </div>
                      <div className="fdm-note-box">
                        <div className="fdm-note-lbl">Donor Statement</div>
                        <div>{activeDispute.reason}</div>
                      </div>
                      {loadingEvidence ? (
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', padding: '14px', textAlign: 'center' }}>
                          Loading original payment slip...
                        </div>
                      ) : evidenceData?.originalReceiptBase64 ? (
                        <div className="fdm-proof-card">
                          <div className="fdm-note-lbl">Donor&apos;s Original Payment Slip</div>
                          <button
                            type="button"
                            className="fdm-proof-thumb-btn"
                            onClick={() => setZoomImage({ src: evidenceData.originalReceiptBase64, label: 'Donor Original Slip' })}
                          >
                            <img src={evidenceData.originalReceiptBase64} alt="Donor original slip" />
                            <span className="fdm-proof-zoom-tag">
                              <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>zoom_in</span>
                              <span>Zoom</span>
                            </span>
                          </button>
                        </div>
                      ) : (
                        <div className="fdm-awaiting-box" style={{ padding: '14px' }}>
                          No original slip image available.
                        </div>
                      )}
                    </div>

                    {/* Right: NGO Counter-Proof Upload */}
                    <div className="fdm-evidence-col">
                      <div className="fdm-col-head">
                        <span className="fdm-col-title">Your Incoming Wallet / Bank Proof</span>
                      </div>

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/*"
                        onChange={handleFileChange}
                        style={{ display: 'none' }}
                      />

                      {proofBase64 ? (
                        <div className="fdm-proof-card">
                          <button
                            type="button"
                            className="fdm-proof-thumb-btn"
                            onClick={() => setZoomImage({ src: proofBase64, label: 'NGO Incoming Transaction Proof' })}
                          >
                            <img src={proofBase64} alt="NGO counter proof" />
                            <span className="fdm-proof-zoom-tag">
                              <span className="material-symbols-outlined" style={{ fontSize: '13px' }}>zoom_in</span>
                              <span>Zoom</span>
                            </span>
                          </button>
                          {!(activeDispute.status === 'RESOLVED' || activeDispute.status === 'DISMISSED') && (
                            <div style={{ display: 'flex', gap: '6px' }}>
                              <button
                                type="button"
                                className="fdm-btn-sec"
                                style={{ flex: 1, height: '30px', fontSize: '0.73rem' }}
                                onClick={() => fileInputRef.current?.click()}
                              >
                                Replace Screenshot
                              </button>
                              <button
                                type="button"
                                className="fdm-btn-sec"
                                style={{ height: '30px', fontSize: '0.73rem' }}
                                onClick={() => {
                                  setProofBase64(null);
                                  setProofFileName('');
                                }}
                              >
                                Remove
                              </button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div
                          className="fdm-upload-zone"
                          style={{ padding: '18px 14px', flexDirection: 'column', textAlign: 'center' }}
                          onClick={() => !(activeDispute.status === 'RESOLVED' || activeDispute.status === 'DISMISSED') && fileInputRef.current?.click()}
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: '26px', color: '#f59e0b' }}>
                            upload_file
                          </span>
                          <div style={{ fontSize: '0.79rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                            Upload Incoming GCash / Maya / Bank History
                          </div>
                          <div style={{ fontSize: '0.71rem', color: 'var(--text-muted)' }}>
                            Show the exact received amount for Ref {activeDispute.referenceNumber || 'N/A'}
                          </div>
                        </div>
                      )}

                      <div className="fdm-field">
                        <label className="fdm-label">NGO Audit Explanation</label>
                        {!(activeDispute.status === 'RESOLVED' || activeDispute.status === 'DISMISSED') && (
                          <div className="fdm-chips">
                            {NGO_RESPONSE_PRESETS.map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                className={`fdm-chip ${responseText === preset ? 'active' : ''}`}
                                onClick={() => setResponseText(preset)}
                              >
                                {preset.slice(0, 42)}…
                              </button>
                            ))}
                          </div>
                        )}
                        <textarea
                          className="fdm-textarea"
                          placeholder="Explain what landed in your receiving account for this reference number..."
                          value={responseText}
                          onChange={(e) => setResponseText(e.target.value)}
                          disabled={activeDispute.status === 'RESOLVED' || activeDispute.status === 'DISMISSED'}
                        />
                      </div>
                    </div>
                  </div>

                  {(activeDispute.adminNotes || activeDispute.adminVerdict || Number(activeDispute.adjustmentApplied || 0) === 1) && (() => {
                    const vKey = activeDispute.adminVerdict || evidenceData?.adminVerdict || '';
                    const vMeta = ORG_VERDICT_META[vKey] || null;
                    const isAdj = Boolean(Number(activeDispute.adjustmentApplied || 0) || evidenceData?.adjustmentApplied);
                    const adjPhp = activeDispute.adjustedPhp ?? evidenceData?.adjustedPhp;
                    const adjDelta = Number(activeDispute.adjustmentDeltaPhp ?? evidenceData?.adjustmentDeltaPhp ?? 0);
                    const adjHash = activeDispute.adjustmentTxHash || evidenceData?.adjustmentTxHash || '';
                    const isUpheld = vKey === 'UPHELD_NGO_FAULT';
                    return (
                      <div
                        className="fdm-note-box"
                        style={{
                          borderColor: isUpheld ? 'rgba(244, 63, 94, 0.38)' : 'rgba(16, 185, 129, 0.35)'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                          <div className="fdm-note-lbl" style={{ margin: 0, color: isUpheld ? '#fb7185' : '#10b981' }}>
                            Administrator Ruling &amp; Enforcement
                          </div>
                          {vMeta && (
                            <span className={`fdm-verdict-pill ${vMeta.cls}`}>{vMeta.label}</span>
                          )}
                        </div>
                        {activeDispute.adminNotes && (
                          <div style={{ color: 'var(--text-primary)' }}>{activeDispute.adminNotes}</div>
                        )}
                        <div className="fdm-ruling-meta">
                          <div className="fdm-ruling-kv">
                            <span><strong>Ledger Action:</strong></span>
                            {isAdj ? (
                              <span style={{ color: '#10b981', fontWeight: 650 }}>
                                Credited amount corrected ₱{Number(activeDispute.creditedPhp || 0).toLocaleString()} → ₱{Number(adjPhp || 0).toLocaleString()} ({adjDelta >= 0 ? '+' : '-'}₱{Math.abs(adjDelta).toLocaleString()})
                              </span>
                            ) : (
                              <span>
                                {isUpheld
                                  ? 'No automated ledger adjustment applied yet (Admin can apply credit adjustment in Finance -> Disputes).'
                                  : 'Original credited amount retained on ledger.'}
                              </span>
                            )}
                          </div>
                          {isAdj && adjHash && (
                            <div className="fdm-ruling-kv">
                              <span><strong>Audit Adjustment Ref:</strong></span>
                              {adjHash.startsWith('0x') ? (
                                <a
                                  href={`https://sepolia.etherscan.io/tx/${adjHash}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{ fontFamily: 'monospace', color: '#38bdf8' }}
                                >
                                  {adjHash.slice(0, 14)}…{adjHash.slice(-8)}
                                </a>
                              ) : (
                                <span style={{ fontFamily: 'monospace' }}>{adjHash}</span>
                              )}
                            </div>
                          )}
                          {vMeta && (
                            <div className="fdm-ruling-kv">
                              <span><strong>Governance Impact:</strong></span>
                              <span style={{ color: isUpheld ? '#fb7185' : 'var(--text-secondary)', fontWeight: isUpheld ? 650 : 500 }}>
                                {vMeta.trustNote}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()}

                  {error && (
                    <div className="fdm-error">
                      <span className="material-symbols-outlined" style={{ fontSize: '17px' }}>error</span>
                      <span>{error}</span>
                    </div>
                  )}
                </div>

                <div className="fdm-footer">
                  <button
                    type="button"
                    className="fdm-btn-sec"
                    onClick={() => setActiveDispute(null)}
                    disabled={submitting}
                  >
                    Close
                  </button>
                  {!(activeDispute.status === 'RESOLVED' || activeDispute.status === 'DISMISSED') && (
                    <button
                      type="submit"
                      className="fdm-btn-ok"
                      disabled={submitting}
                    >
                      {submitting ? 'Submitting...' : 'Submit Counter-Proof to Admin'}
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {zoomImage &&
        createPortal(
          <div className="fdm-lightbox-backdrop" onClick={() => setZoomImage(null)}>
            <div className="fdm-lightbox-bar" onClick={(e) => e.stopPropagation()}>
              <span>{zoomImage.label}</span>
              <button type="button" className="fdm-btn-sec" onClick={() => setZoomImage(null)}>
                Close
              </button>
            </div>
            <img
              src={zoomImage.src}
              alt={zoomImage.label}
              className="fdm-lightbox-img"
              onClick={(e) => e.stopPropagation()}
            />
          </div>,
          document.body
        )}
    </div>
  );
}
