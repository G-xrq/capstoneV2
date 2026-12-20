import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { contractAddress } from '../contractConfig';
import { useToast } from '../context/ToastContext';
import './SmartContractModal.css';

const SEPOLIA_ADDR_URL = 'https://sepolia.etherscan.io/address/';

export default function SmartContractModal({ isOpen, onClose, theme }) {
  const { showSuccess } = useToast();
  const [copied, setCopied] = useState(false);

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

  if (!isOpen) return null;

  const handleCopy = () => {
    if (!contractAddress) return;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(contractAddress).catch(() => {});
    }
    setCopied(true);
    showSuccess('Smart contract address copied to clipboard!');
    setTimeout(() => setCopied(false), 2200);
  };

  const effectiveTheme =
    theme ||
    (typeof document !== 'undefined' ? document.documentElement.getAttribute('data-theme') || 'dark' : 'dark');

  return createPortal(
    <div
      className="scm-backdrop"
      data-theme={effectiveTheme}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="scm-modal-title"
    >
      <div className="scm-modal" onClick={(e) => e.stopPropagation()}>
        {/* ── 1. Slim Top Utility Bar (Geist V4 Parity) ── */}
        <header className="scm-topbar">
          <div className="scm-topbar-left">
            <span className="scm-brand-chip">
              <span className="material-symbols-outlined">verified</span>
              <span>BBDRTS On-Chain</span>
            </span>
            <span className="scm-sep">/</span>
            <span className="scm-crumb-current" id="scm-modal-title">
              Smart Contract Verification
            </span>
            <span className="scm-live-chip">
              <span className="scm-dot" />
              <span>LIVE EVM</span>
            </span>
          </div>

          <div className="scm-topbar-right">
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
              className="scm-close-btn"
              onClick={onClose}
              aria-label="Close smart contract verification modal"
              title="Close (Esc)"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
        </header>

        {/* ── 2. Scrollable Body ── */}
        <div className="scm-body">
          <div className="scm-intro">
            <h2 className="scm-title">Smart Contract Specifications</h2>
            <p className="scm-sub">
              Cryptographic audit parameters and gasless Ethereum Sepolia relayer verification details.
            </p>
          </div>

          {/* 3-Column Hairline Spec Strip */}
          <div className="scm-spec-strip">
            <div className="scm-spec-cell">
              <span className="scm-spec-lbl">Contract Source</span>
              <span className="scm-spec-val scm-mono">DonationRelief.sol</span>
            </div>
            <div className="scm-spec-cell">
              <span className="scm-spec-lbl">Network &amp; Chain ID</span>
              <span className="scm-spec-val is-emerald">Ethereum Sepolia (11155111)</span>
            </div>
            <div className="scm-spec-cell">
              <span className="scm-spec-lbl">Compiler &amp; License</span>
              <span className="scm-spec-val scm-mono">Solidity ^0.8.20 (MIT)</span>
            </div>
          </div>

          {/* Deployed Contract Address Box */}
          <div className="scm-addr-section">
            <div className="scm-section-kicker">Deployed Contract Address</div>
            <div className="scm-addr-row">
              <span className="material-symbols-outlined scm-addr-ico">tag</span>
              <code className="scm-addr-code" title={contractAddress}>
                {contractAddress}
              </code>
              <button
                type="button"
                className={`scm-copy-btn${copied ? ' is-copied' : ''}`}
                onClick={handleCopy}
              >
                <span className="material-symbols-outlined">
                  {copied ? 'check' : 'content_copy'}
                </span>
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          {/* Institutional Blockchain Guarantees */}
          <div className="scm-guarantees-section">
            <div className="scm-section-kicker">Institutional Blockchain Guarantees</div>
            <div className="scm-guarantees-list">
              <div className="scm-guarantee-item">
                <span className="scm-g-ico is-emerald">
                  <span className="material-symbols-outlined">account_balance</span>
                </span>
                <div className="scm-g-body">
                  <strong>0% BBDRTS Commission &amp; Gasless Notarization</strong>
                  <p>
                    BBDRTS charges 0% platform commission and sponsors all Ethereum Sepolia gas fees through the
                    platform relayer. Standard third-party processing fees from Xendit (Instant QR Ph) or your
                    bank/e-wallet may apply.
                  </p>
                </div>
              </div>

              <div className="scm-guarantee-item">
                <span className="scm-g-ico is-sky">
                  <span className="material-symbols-outlined">hub</span>
                </span>
                <div className="scm-g-body">
                  <strong>Immutable Event Logs</strong>
                  <p>
                    Every verified PHP donation and NGO disbursement proof emits permanent, indexed EVM audit logs on
                    Sepolia—preventing silent retroactive modification or deletion.
                  </p>
                </div>
              </div>

              <div className="scm-guarantee-item">
                <span className="scm-g-ico is-amber">
                  <span className="material-symbols-outlined">gavel</span>
                </span>
                <div className="scm-g-body">
                  <strong>Open Public Auditability</strong>
                  <p>
                    Donors, disaster response agencies, and independent auditors can verify notarized transaction
                    hashes directly on Sepolia Etherscan without platform permission or a crypto wallet.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── 3. Footer ── */}
        <footer className="scm-footer">
          <a
            href={`${SEPOLIA_ADDR_URL}${contractAddress}`}
            target="_blank"
            rel="noopener noreferrer"
            className="scm-btn-primary"
          >
            <span className="material-symbols-outlined">open_in_new</span>
            <span>Inspect on Sepolia Etherscan</span>
          </a>

          <button type="button" className="scm-btn-secondary" onClick={onClose}>
            Close
          </button>
        </footer>
      </div>
    </div>,
    document.body
  );
}
