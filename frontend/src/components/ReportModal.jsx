import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { API_URL } from '../config';
import { useToast } from '../context/ToastContext';
import './ReportModal.css';

const REASON_OPTIONS = {
  campaign: [
    { id: 'SUSPECTED_FRAUD', label: 'Suspected Fraud or Scam', desc: 'Deceptive fundraising, fake crisis, or fund diversion concern.' },
    { id: 'FAKE_DISASTER_MEDIA', label: 'Fake or Recycled Disaster Photos', desc: 'Images appear altered, AI-generated, or taken from unrelated events.' },
    { id: 'MISLEADING_BUDGET', label: 'Misleading Budget or Allocation', desc: 'Unrealistic target amount or unclear expense breakdown.' },
    { id: 'MISSING_DISBURSEMENT_PROOF', label: 'Missing Disbursement Proof', desc: 'Concluded campaign lacks transparent ground delivery documentation.' },
    { id: 'DUPLICATE_CAMPAIGN', label: 'Duplicate Campaign', desc: 'Appears to copy another active campaign on the platform.' },
    { id: 'INAPPROPRIATE_CONTENT', label: 'Inappropriate Content', desc: 'Offensive, harmful, or non-humanitarian campaign content.' }
  ],
  organization: [
    { id: 'IMPERSONATION', label: 'Impersonation', desc: 'Posing as a legitimate charity, government body, or another NGO.' },
    { id: 'QUESTIONABLE_CREDENTIALS', label: 'Questionable SEC/DSWD Credentials', desc: 'Registration details or permits appear invalid or expired.' },
    { id: 'SUSPICIOUS_PAYOUT_ACCOUNT', label: 'Suspicious Payout Account', desc: 'GCash, Maya, or bank account does not match the official NGO name.' },
    { id: 'UNFULFILLED_AID', label: 'Unfulfilled Relief Commitments', desc: 'Pattern of unverified or undelivered relief commitments.' },
    { id: 'UNETHICAL_CONDUCT', label: 'Unethical or Partisan Conduct', desc: 'Political conditioning, extortion, or discriminatory aid distribution.' }
  ],
  donor: [
    { id: 'OFFENSIVE_PROFILE', label: 'Offensive Name, Bio, or Avatar', desc: 'Contains hate speech, profanity, or inappropriate imagery.' },
    { id: 'SPAM_OR_MALICIOUS_LINKS', label: 'Spam or Malicious Social Links', desc: 'Profile links promote scams, phishing, or commercial spam.' },
    { id: 'IMPERSONATION', label: 'Impersonation', desc: 'Impersonating a public official, NGO representative, or another user.' },
    { id: 'HARASSMENT_OR_ABUSE', label: 'Harassment or Abusive Behavior', desc: 'Abusive or harmful profile messaging directed at the community.' }
  ]
};

const TARGET_TITLES = {
  campaign: 'Report Campaign',
  organization: 'Report Organization',
  donor: 'Report Donor Profile'
};

export default function ReportModal({
  isOpen,
  targetType = 'campaign',
  targetId = null,
  targetLabel = '',
  currentUser = null,
  onRequireLogin,
  onClose,
  theme
}) {
  const { showSuccess, showError } = useToast();
  const options = REASON_OPTIONS[targetType] || REASON_OPTIONS.campaign;
  const [category, setCategory] = useState(() => options[0]?.id || '');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedTicket, setSubmittedTicket] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose?.();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen || !targetId) return null;

  const isAuthenticated = Boolean(
    currentUser ||
    (typeof window !== 'undefined' && (localStorage.getItem('bbdrts_token') || localStorage.getItem('token')))
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!category) {
      setError('Please select a reason for this report.');
      return;
    }
    if (details.trim().length < 15) {
      setError('Please provide at least 15 characters describing your concern.');
      return;
    }

    const token = localStorage.getItem('bbdrts_token') || localStorage.getItem('token');
    if (!token) {
      setError('Please sign in to submit a safety report.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/api/reports`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          targetType,
          targetId,
          category,
          details: details.trim()
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit safety report.');
      }
      setSubmittedTicket(data.report?.ticketCode || 'SUBMITTED');
      showSuccess(data.message || 'Safety report submitted to platform administrators.');
    } catch (err) {
      const msg = err.message || 'Unable to submit report right now.';
      setError(msg);
      showError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const effectiveTheme =
    theme ||
    (typeof document !== 'undefined' ? document.documentElement.getAttribute('data-theme') || 'dark' : 'dark');

  return createPortal(
    <div
      className="rpm-backdrop"
      data-theme={effectiveTheme}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="rpm-modal-title"
    >
      <div className="rpm-modal" onClick={(e) => e.stopPropagation()}>
        <header className="rpm-topbar">
          <div className="rpm-topbar-left">
            <span className="rpm-brand-chip">
              <span className="material-symbols-outlined">flag</span>
              <span>Aid Integrity</span>
            </span>
            <span className="rpm-sep">/</span>
            <span className="rpm-crumb-current" id="rpm-modal-title">
              {TARGET_TITLES[targetType] || 'Submit Report'}
            </span>
          </div>

          <div className="rpm-topbar-right">
            <button type="button" className="bbdrts-kbd-btn" onClick={onClose} title="Press Esc to close">
              ESC
            </button>
            <button
              type="button"
              className="rpm-close-btn"
              onClick={onClose}
              aria-label="Close report modal"
              title="Close (Esc)"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
        </header>

        <div className="rpm-body">
          {submittedTicket ? (
            <div className="rpm-success-state">
              <div className="rpm-success-ico">
                <span className="material-symbols-outlined">check_circle</span>
              </div>
              <h3>Report Submitted for Review</h3>
              <p>
                Thank you for helping protect the integrity of Philippine disaster relief on BBDRTS. Administrators
                have been notified and will review this privately.
              </p>
              <div className="rpm-ticket-pill">
                <span>Reference Ticket</span>
                <code>{submittedTicket}</code>
              </div>
              <button type="button" className="rpm-btn-primary" onClick={onClose}>
                Done
              </button>
            </div>
          ) : !isAuthenticated ? (
            <div className="rpm-auth-gate">
              <div className="rpm-gate-ico">
                <span className="material-symbols-outlined">lock</span>
              </div>
              <h3>Sign In Required</h3>
              <p>
                To prevent spam and allow administrators to notify you when your report is reviewed, please sign in
                before flagging a campaign, NGO, or donor profile.
              </p>
              <div className="rpm-gate-actions">
                {typeof onRequireLogin === 'function' && (
                  <button
                    type="button"
                    className="rpm-btn-primary"
                    onClick={() => {
                      onClose?.();
                      onRequireLogin();
                    }}
                  >
                    Sign In to Report
                  </button>
                )}
                <button type="button" className="rpm-btn-secondary" onClick={onClose}>
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <form className="rpm-form" onSubmit={handleSubmit}>
              {targetLabel && (
                <div className="rpm-target-banner">
                  <span className="rpm-target-kicker">
                    {targetType === 'organization'
                      ? 'Organization'
                      : targetType === 'donor'
                        ? 'Donor Profile'
                        : 'Campaign'}
                  </span>
                  <strong className="rpm-target-name" data-no-translate="true">
                    {targetLabel}
                  </strong>
                </div>
              )}

              {targetType === 'campaign' && (
                <div className="rpm-note-box">
                  <span className="material-symbols-outlined">info</span>
                  <span>
                    Have an uncredited GCash, Maya, or bank transfer? Use <strong>My Donations -&gt; File Dispute</strong>{' '}
                    instead so both the NGO and Admin can reconcile your payment receipt.
                  </span>
                </div>
              )}

              <div className="rpm-field">
                <label className="rpm-label">Reason for Report</label>
                <div className="rpm-reason-list" role="radiogroup" aria-label="Report reason">
                  {options.map((opt) => {
                    const selected = category === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        className={`rpm-reason-item${selected ? ' is-selected' : ''}`}
                        onClick={() => setCategory(opt.id)}
                      >
                        <span className="rpm-radio-dot" aria-hidden="true" />
                        <span className="rpm-reason-text">
                          <strong>{opt.label}</strong>
                          <span>{opt.desc}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rpm-field">
                <div className="rpm-label-row">
                  <label htmlFor="rpm-details-input" className="rpm-label">
                    Supporting Details
                  </label>
                  <span className="rpm-char-count">{details.trim().length} / 1,500</span>
                </div>
                <textarea
                  id="rpm-details-input"
                  className="rpm-textarea"
                  rows={4}
                  maxLength={1500}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Describe what appears suspicious, inaccurate, or harmful (minimum 15 characters)..."
                />
              </div>

              {error && (
                <div className="rpm-error-banner" role="alert">
                  <span className="material-symbols-outlined">error_outline</span>
                  <span>{error}</span>
                </div>
              )}

              <div className="rpm-privacy-footnote">
                Reports are reviewed privately by platform administrators. Submitting a report does not automatically
                suspend a campaign or account without verification.
              </div>

              <div className="rpm-footer">
                <button type="button" className="rpm-btn-secondary" onClick={onClose} disabled={submitting}>
                  Cancel
                </button>
                <button type="submit" className="rpm-btn-danger" disabled={submitting}>
                  <span className="material-symbols-outlined">flag</span>
                  <span>{submitting ? 'Submitting...' : 'Submit Report'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
