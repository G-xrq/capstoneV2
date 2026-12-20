import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { contractAddress } from '../contractConfig';
import './GovernanceModal.css';

const SEPOLIA_ADDRESS_EXPLORER = 'https://sepolia.etherscan.io/address/';

const GOVERNANCE_TABS = [
  {
    id: 'governance',
    num: '01',
    label: 'Platform Charter',
    icon: 'gavel',
    eyebrow: 'Operational Mandate',
    title: 'Humanitarian Transparency Charter',
    summary: 'Core operating principles, PHP monetary-only scope, and strict role separation governing every participant on BBDRTS.'
  },
  {
    id: 'accreditation',
    num: '02',
    label: 'NGO Accreditation',
    icon: 'verified',
    eyebrow: 'RA 10121 Vetting Protocol',
    title: 'NGO Accreditation & Vetting Standards',
    summary: 'Four-stage institutional screening every non-profit must complete before publishing disaster relief campaigns.'
  },
  {
    id: 'allocation',
    num: '03',
    label: 'Fund Allocation',
    icon: 'pie_chart',
    eyebrow: 'Budget & Disbursement Rules',
    title: 'Fund Allocation & Goal Policies',
    summary: 'How campaign budgets, funding targets, partial-target drives, and post-campaign field disbursements are governed.'
  },
  {
    id: 'security',
    num: '04',
    label: 'Security & Audit',
    icon: 'shield',
    eyebrow: 'Cryptographic Verification',
    title: 'Security Architecture & On-Chain Audit',
    summary: 'Gasless Ethereum Sepolia notarization, AI Vision OCR receipt checks, and verified smart contract credentials.'
  },
  {
    id: 'academic',
    num: '05',
    label: 'Institutional Origin',
    icon: 'school',
    eyebrow: 'Capstone Research Attribution',
    title: 'Institutional & Academic Attribution',
    summary: 'Academic research foundation behind the Blockchain-Based Donation & Relief Transparency System.'
  }
];

export default function GovernanceModal({ isOpen, onClose, initialTab = 'accreditation', theme }) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [copiedContract, setCopiedContract] = useState(false);
  const bodyRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      const valid = GOVERNANCE_TABS.some((t) => t.id === initialTab) ? initialTab : 'accreditation';
      setActiveTab(valid);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (isOpen && bodyRef.current) {
      bodyRef.current.scrollTop = 0;
    }
  }, [activeTab, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  const handleCopyContract = () => {
    if (!contractAddress) return;
    navigator.clipboard?.writeText(contractAddress).catch(() => {});
    setCopiedContract(true);
    setTimeout(() => setCopiedContract(false), 1800);
  };

  const handleOpenLegalFramework = () => {
    onClose?.();
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('bbdrts_open_legal', { detail: { tab: 'agreement' } }));
    }, 60);
  };

  if (!isOpen) return null;

  const currentTabMeta = GOVERNANCE_TABS.find((t) => t.id === activeTab) || GOVERNANCE_TABS[0];
  const effectiveTheme =
    theme ||
    (typeof document !== 'undefined' ? document.documentElement.getAttribute('data-theme') || 'dark' : 'dark');

  return createPortal(
    <div
      className="gov-backdrop"
      data-theme={effectiveTheme}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="gov-modal-title"
    >
      <div className="gov-modal" onClick={(e) => e.stopPropagation()}>
        {/* ── 1. Slim Top Utility Bar (Exact Geist V4 Parity) ── */}
        <header className="gov-topbar">
          <div className="gov-topbar-left">
            <span className="gov-brand-chip">
              <span className="material-symbols-outlined">policy</span>
              <span>BBDRTS Governance</span>
            </span>
            <span className="gov-sep">/</span>
            <span className="gov-crumb-current" id="gov-modal-title">
              {currentTabMeta.label}
            </span>
            <span className="gov-status-chip">
              <span className="gov-dot" />
              <span>Transparency Standards</span>
            </span>
          </div>

          <div className="gov-topbar-right">
            <button
              type="button"
              className="bbdrts-kbd-btn"
              onClick={onClose}
              title="Press Esc to close"
            >
              ESC
            </button>
            <button
              type="button"
              className="gov-close-btn"
              onClick={onClose}
              aria-label="Close platform policies modal"
              title="Close (Esc)"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
        </header>

        {/* Mobile Horizontal Section Switcher */}
        <nav className="gov-mobile-tabs" role="tablist" aria-label="Governance sections">
          {GOVERNANCE_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`gov-mobile-tab${activeTab === tab.id ? ' is-active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <span className="material-symbols-outlined">{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>

        {/* ── 2. 2-Pane Split: Left Navigation Rail + Right Editorial Canvas ── */}
        <div className="gov-split">
          <aside className="gov-nav-rail" aria-label="Governance sections">
            <div className="gov-rail-group">
              <div className="gov-rail-kicker">Policy Sections</div>
              <div className="gov-nav-list" role="tablist" aria-orientation="vertical">
                {GOVERNANCE_TABS.map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      className={`gov-nav-item${isActive ? ' is-active' : ''}`}
                      onClick={() => setActiveTab(tab.id)}
                    >
                      <span className="gov-nav-num">{tab.num}</span>
                      <span className="material-symbols-outlined gov-nav-ico">{tab.icon}</span>
                      <span className="gov-nav-label">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="gov-rail-spec">
              <div className="gov-rail-kicker">Standard Baseline</div>
              <dl className="gov-spec-kv">
                <div className="gov-spec-row">
                  <dt>Platform Fee</dt>
                  <dd className="is-emerald">0% Commission</dd>
                </div>
                <div className="gov-spec-row">
                  <dt>Accepted Aid</dt>
                  <dd>PHP Monetary Only</dd>
                </div>
                <div className="gov-spec-row">
                  <dt>Audit Network</dt>
                  <dd className="gov-mono">Ethereum Sepolia</dd>
                </div>
                <div className="gov-spec-row">
                  <dt>Legal Alignment</dt>
                  <dd>RA 10121 · RA 10173</dd>
                </div>
              </dl>
            </div>
          </aside>

          <div className="gov-body" ref={bodyRef}>
            <div className="gov-doc">
              {/* Section Header */}
              <div className="gov-doc-head">
                <div className="gov-doc-eyebrow">
                  <span className="material-symbols-outlined">{currentTabMeta.icon}</span>
                  <span>{currentTabMeta.eyebrow}</span>
                </div>
                <h2 className="gov-doc-title">{currentTabMeta.title}</h2>
                <p className="gov-doc-summary">{currentTabMeta.summary}</p>
              </div>

              {/* ── TAB 1: PLATFORM CHARTER ── */}
              {activeTab === 'governance' && (
                <div className="gov-prose">
                  <p className="gov-p">
                    The <strong>Blockchain-Based Donation &amp; Relief Transparency System (BBDRTS)</strong> connects
                    donors with vetted Philippine disaster-relief organizations. Contributions settle in Philippine
                    Pesos via <strong>Xendit QR Ph</strong> (standard third-party payment gateway fees apply) or{' '}
                    <strong>Direct NGO QR transfer</strong> with automated AI Vision OCR receipt checks. BBDRTS charges{' '}
                    <strong>0% platform commission</strong> and notarizes verified donation and disbursement records
                    gaslessly on Ethereum Sepolia.
                  </p>

                  <div className="gov-callout is-emerald">
                    <span className="material-symbols-outlined gov-callout-ico">payments</span>
                    <div className="gov-callout-text">
                      <strong>Monetary Relief Exclusivity:</strong>{' '}
                      <span>
                        BBDRTS exclusively processes Philippine Peso (PHP) monetary relief donations across GCash,
                        Maya, Bank/InstaPay, and Card channels. Physical in-kind goods collections are outside the
                        scope of the platform.
                      </span>
                    </div>
                  </div>

                  <div className="gov-block">
                    <div className="gov-block-head">
                      <span className="gov-num">01</span>
                      <h3>Role-Based Governance &amp; Separation of Duties</h3>
                    </div>
                    <div className="gov-roles-grid">
                      <div className="gov-card">
                        <div className="gov-card-head">
                          <span className="gov-card-ico is-emerald">
                            <span className="material-symbols-outlined">volunteer_activism</span>
                          </span>
                          <h4>Verified Donors</h4>
                        </div>
                        <p>
                          Contribute PHP aid, inspect public campaign ledgers, receive verifiable digital &amp; on-chain
                          audit receipts, control privacy settings, and file formal donation disputes.
                        </p>
                      </div>

                      <div className="gov-card">
                        <div className="gov-card-head">
                          <span className="gov-card-ico is-sky">
                            <span className="material-symbols-outlined">domain</span>
                          </span>
                          <h4>Accredited NGOs</h4>
                        </div>
                        <p>
                          Publish itemized disaster relief campaigns, verify direct QR transfers, execute ground aid
                          distribution, and upload documented field disbursement proofs.
                        </p>
                      </div>

                      <div className="gov-card">
                        <div className="gov-card-head">
                          <span className="gov-card-ico is-amber">
                            <span className="material-symbols-outlined">admin_panel_settings</span>
                          </span>
                          <h4>Platform Administrators</h4>
                        </div>
                        <p>
                          Review SEC/DSWD accreditation dossiers, adjudicate escalated donation disputes, oversee
                          system audit logs, and manage emergency campaign suspensions or maintenance windows.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ── TAB 2: NGO ACCREDITATION ── */}
              {activeTab === 'accreditation' && (
                <div className="gov-prose">
                  <p className="gov-p">
                    To protect relief donors from fraudulent fundraisers and ensure contributions reach legitimate
                    calamity responders, every organization must complete a four-tier verification protocol aligned
                    with <strong>Republic Act No. 10121</strong> (Philippine Disaster Risk Reduction and Management
                    Act of 2010):
                  </p>

                  <div className="gov-steps-list">
                    <div className="gov-step-card">
                      <span className="gov-step-num">01</span>
                      <div className="gov-step-body">
                        <strong>Securities and Exchange Commission (SEC) Registration</strong>
                        <p>
                          Submission and administrator verification of the organization&apos;s SEC Registration Number
                          and official SEC Certificate of Incorporation.
                        </p>
                      </div>
                    </div>

                    <div className="gov-step-card">
                      <span className="gov-step-num">02</span>
                      <div className="gov-step-body">
                        <strong>DSWD Accreditation &amp; Authority to Solicit</strong>
                        <p>
                          Cross-checking of Department of Social Welfare and Development (DSWD) accreditation records
                          authorizing public humanitarian relief drives.
                        </p>
                      </div>
                    </div>

                    <div className="gov-step-card">
                      <span className="gov-step-num">03</span>
                      <div className="gov-step-body">
                        <strong>Verified Authorized Signatory &amp; Official Payout Accounts</strong>
                        <p>
                          Identity verification of the authorized NGO representative and binding of official
                          institutional GCash, Maya, and bank accounts used to receive campaign funds.
                        </p>
                      </div>
                    </div>

                    <div className="gov-step-card">
                      <span className="gov-step-num">04</span>
                      <div className="gov-step-body">
                        <strong>Ongoing Field Disbursement Proof &amp; Public Trust Score</strong>
                        <p>
                          Continuous accountability through uploaded disbursement summaries, beneficiary reach counts,
                          receipts, and field photos—directly tracked in each NGO&apos;s public Trust Score.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ── TAB 3: FUND ALLOCATION POLICIES ── */}
              {activeTab === 'allocation' && (
                <div className="gov-prose">
                  <p className="gov-p">
                    Every relief campaign launched on BBDRTS includes an itemized fund allocation plan before going
                    live. The following operational rules govern campaign targets, deadlines, and field reporting:
                  </p>

                  <div className="gov-grid-2">
                    <div className="gov-card">
                      <div className="gov-card-head">
                        <span className="gov-card-ico is-emerald">
                          <span className="material-symbols-outlined">track_changes</span>
                        </span>
                        <h4>Goal Completion &amp; Auto-Close Policy</h4>
                      </div>
                      <p>
                        NGOs may configure campaigns to automatically close upon reaching 100% of their PHP target.
                        Where an emergency drive remains open to support expanding needs, all contributions beyond
                        target remain fully logged on the public ledger and require corresponding field disbursement
                        proof.
                      </p>
                    </div>

                    <div className="gov-card">
                      <div className="gov-card-head">
                        <span className="gov-card-ico is-sky">
                          <span className="material-symbols-outlined">priority_high</span>
                        </span>
                        <h4>Partial Target Priority Guidance</h4>
                      </div>
                      <p>
                        If a campaign reaches its fundraising deadline below 100% of its target, collected donations
                        are never frozen or forfeited. NGOs deploy available funds by survival priority: Food &amp;
                        Clean Water first, followed by Medical Aid, Shelter, and Recovery.
                      </p>
                    </div>
                  </div>

                  <div className="gov-block">
                    <div className="gov-block-head">
                      <span className="gov-num">02</span>
                      <h3>Distribution Phase &amp; Public Reconciliation</h3>
                    </div>
                    <ul className="gov-bullets">
                      <li>
                        <strong>Transparent Budget Breakdown:</strong> Campaign pages publish category allocations so
                        donors can inspect how funds are budgeted prior to contributing.
                      </li>
                      <li>
                        <strong>Open Disbursement Proofs:</strong> After fundraising concludes—or during active relief
                        waves—NGOs log disbursement tranches with PHP amounts, beneficiaries reached, proof documents,
                        and gasless Sepolia audit hashes.
                      </li>
                      <li>
                        <strong>Dispute Accountability:</strong> Donors can contest uncredited transfers or
                        discrepancies through the built-in Donor -&gt; NGO -&gt; Admin dispute resolution flow.
                      </li>
                    </ul>
                  </div>
                </div>
              )}

              {/* ── TAB 4: SECURITY & AUDIT ── */}
              {activeTab === 'security' && (
                <div className="gov-prose">
                  <p className="gov-p">
                    BBDRTS combines familiar Philippine payment channels with cryptographic public verification on
                    Ethereum Sepolia so any citizen, donor, or auditor can independently confirm relief records
                    without needing a crypto wallet.
                  </p>

                  <div className="gov-steps-list">
                    <div className="gov-step-card">
                      <span className="gov-step-num">01</span>
                      <div className="gov-step-body">
                        <strong>Xendit QR Ph &amp; Direct NGO Routing</strong>
                        <p>
                          Instant QR Ph donations settle via Xendit (standard third-party gateway fees apply) and
                          Direct QR transfers route straight to verified NGO accounts with 0% BBDRTS commission.
                        </p>
                      </div>
                    </div>

                    <div className="gov-step-card">
                      <span className="gov-step-num">02</span>
                      <div className="gov-step-body">
                        <strong>AI Vision OCR &amp; Reference Deduplication</strong>
                        <p>
                          Uploaded GCash, Maya, and bank receipts are scanned by automated Vision OCR and checked for
                          duplicate reference numbers before NGO confirmation and on-chain notarization.
                        </p>
                      </div>
                    </div>

                    <div className="gov-step-card">
                      <span className="gov-step-num">03</span>
                      <div className="gov-step-body">
                        <strong>Account &amp; Session Security</strong>
                        <p>
                          Protected with bcrypt password hashing, signed JWT sessions with active session/device
                          revocation, TOTP Authenticator App 2FA with recovery codes, and Email OTP verification.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Live Contract Verification Block */}
                  {contractAddress && (
                    <div className="gov-contract-card">
                      <div className="gov-contract-top">
                        <div>
                          <div className="gov-contract-kicker">Active Audit Smart Contract · Ethereum Sepolia</div>
                          <code className="gov-contract-addr">{contractAddress}</code>
                        </div>
                        <div className="gov-contract-actions">
                          <button
                            type="button"
                            className="gov-mini-btn"
                            onClick={handleCopyContract}
                          >
                            <span className="material-symbols-outlined">
                              {copiedContract ? 'check' : 'content_copy'}
                            </span>
                            <span>{copiedContract ? 'Copied' : 'Copy'}</span>
                          </button>
                          <a
                            href={`${SEPOLIA_ADDRESS_EXPLORER}${contractAddress}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="gov-mini-btn is-accent"
                          >
                            <span>Etherscan</span>
                            <span className="material-symbols-outlined">open_in_new</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ── TAB 5: INSTITUTIONAL ORIGIN ── */}
              {activeTab === 'academic' && (
                <div className="gov-prose">
                  <div className="gov-origin-card">
                    <span className="gov-origin-ico">
                      <span className="material-symbols-outlined">school</span>
                    </span>
                    <div className="gov-origin-body">
                      <div className="gov-origin-title">
                        College of Computer Studies · Saint Joseph College (SJC)
                      </div>
                      <div className="gov-origin-loc">Maasin City, Southern Leyte, Philippines</div>
                      <p className="gov-origin-desc">
                        Conceptualized, designed, and engineered as an undergraduate capstone research project
                        entitled{' '}
                        <em>
                          &ldquo;Blockchain-Based Donation &amp; Relief Transparency System for Disaster Calamity
                          Operations in the Philippines.&rdquo;
                        </em>
                      </p>
                    </div>
                  </div>

                  <p className="gov-p">
                    This research demonstrates how gasless Ethereum Sepolia audit anchoring, Philippine PHP digital
                    payment rails (Xendit QR Ph, GCash, Maya, and Bank transfers), AI Vision OCR receipt checks, and
                    real-time GIS hazard mapping (USGS, NASA EONET, and Open-Meteo) work together to strengthen
                    public trust and accountability during typhoons, earthquakes, volcanic unrest, and flooding.
                  </p>

                  <div className="gov-contact-inline">
                    <span className="material-symbols-outlined">mail</span>
                    <span>Official Governance &amp; Research Contact:</span>
                    <a href="mailto:bbdrts@gmail.com" className="gov-link">bbdrts@gmail.com</a>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── 3. Modal Footer ── */}
        <footer className="gov-footer">
          <button
            type="button"
            className="gov-legal-link-btn"
            onClick={handleOpenLegalFramework}
          >
            <span className="material-symbols-outlined">description</span>
            <span>Read Full Legal Disclosures &amp; Privacy Policy</span>
            <span className="material-symbols-outlined gov-arrow">arrow_forward</span>
          </button>

          <button type="button" className="gov-btn-primary" onClick={onClose}>
            Done
          </button>
        </footer>
      </div>
    </div>,
    document.body
  );
}
