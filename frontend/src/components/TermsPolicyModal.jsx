import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import './TermsPolicyModal.css';

const LEGAL_DOCUMENTS = [
  {
    id: 'agreement',
    name: 'User Agreement',
    shortName: 'User Agreement',
    icon: 'assignment',
    version: 'Version 2.4',
    effectiveDate: 'November 1, 2026',
    governingBody: 'National Privacy Commission & SEC',
    summary: 'Master operational agreement governing all users, donors, accredited NGOs, and humanitarian volunteers on BBDRTS.',
    clauses: [
      {
        id: 'agreement-1',
        num: '01',
        title: 'Preamble & Agreement to Terms',
        blocks: [
          {
            type: 'p',
            parts: [
              { text: 'Welcome to the ' },
              { text: 'Blockchain-Based Donation & Relief Transparency System (BBDRTS)', bold: true },
              { text: '. By accessing our application, creating an institutional or donor profile, contributing humanitarian funds via Philippine digital payment rails (GCash, Maya, Cards, and Bank Transfer), or publishing relief campaigns, you agree to enter into a legally binding contract governed by the laws of the Republic of the Philippines.' }
            ]
          },
          {
            type: 'p',
            parts: [
              { text: 'If you are registering on behalf of a Non-Governmental Organization (NGO), Foundation, or Humanitarian Unit, you represent and warrant that you possess the requisite corporate capacity, board resolution, and statutory authority under ' },
              { text: 'Republic Act No. 11232 (The Revised Corporation Code of the Philippines)', bold: true },
              { text: ' to bind your entity to these terms.' }
            ]
          }
        ]
      },
      {
        id: 'agreement-2',
        num: '02',
        title: 'Classification of Participants',
        blocks: [
          {
            type: 'participants',
            items: [
              {
                icon: 'volunteer_activism',
                tone: 'emerald',
                title: 'Verified Relief Donors',
                body: 'Individual and corporate benefactors contributing financial resources towards verified Philippine disaster campaigns. Donors receive cryptographic on-chain receipts, real-time milestone tracking, and immutable audit proof of all funds disbursed.'
              },
              {
                icon: 'domain',
                tone: 'sky',
                title: 'Accredited Humanitarian NGOs',
                body: 'Non-profit organizations possessing verified certificates from the Securities and Exchange Commission (SEC) and the Department of Social Welfare and Development (DSWD). Accredited NGOs undertake fiduciary custody of relief deployment on ground disaster sites.'
              }
            ]
          }
        ]
      },
      {
        id: 'agreement-3',
        num: '03',
        title: 'Code of Conduct & Humanitarian Standard',
        blocks: [
          {
            type: 'p',
            parts: [{ text: 'All participants within the BBDRTS ecosystem covenant and agree to uphold the following non-negotiable principles:' }]
          },
          {
            type: 'bullets',
            items: [
              {
                lead: 'Zero Aid Diversion:',
                text: '100% of collected campaign contributions must be allocated strictly towards emergency food supplies, clean potable water, temporary shelter materials, medical first aid, and community rehabilitation as detailed in the published campaign allocation breakdown.'
              },
              {
                lead: 'Photographic Ground Verification:',
                text: 'NGOs must upload GPS-stamped, unedited ground photographic evidence documenting disaster impact and emergency relief distribution before, during, and after aid dispatch.'
              },
              {
                lead: 'Transparent Expenditure Records:',
                text: 'All fiat withdrawals and smart contract fund disbursements must be backed by verified commercial receipts, beneficiary acknowledgment manifests, and logistical haul bills.'
              },
              {
                lead: 'Prohibition of Extortion or Political Favor:',
                text: 'Relief distributions must be delivered on a strictly humanitarian, non-sectarian, and non-partisan basis without regard to race, creed, or political affiliation.'
              }
            ]
          }
        ]
      },
      {
        id: 'agreement-4',
        num: '04',
        title: 'Limitation of Platform Liability',
        blocks: [
          {
            type: 'p',
            parts: [
              { text: 'BBDRTS operates as a decentralized coordination protocol and public transparency registry. While BBDRTS enforces algorithmic receipt verification, automated QR OCR checking, and SEC/DSWD registry vetting, the actual execution of physical disaster field operations is carried out by the accredited NGO. BBDRTS shall not be held liable for losses resulting from natural force majeure, regional power blackouts, telecommunication fiber cuts during severe tropical typhoons, or unauthorized local administrative delays.' }
            ]
          }
        ]
      },
      {
        id: 'agreement-5',
        num: '05',
        title: 'Dispute Resolution & Arbitration',
        blocks: [
          {
            type: 'p',
            parts: [
              { text: 'Any dispute, controversy, or claim arising out of or relating to this Agreement shall be referred to and finally resolved by arbitration administered by the ' },
              { text: 'Philippine Dispute Resolution Center, Inc. (PDRCI)', bold: true },
              { text: ' in accordance with the Arbitration Rules of the PDRCI for the time being in force. The seat of arbitration shall be Metro Manila, Philippines.' }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'terms',
    name: 'Terms of Service',
    shortName: 'Terms of Service',
    icon: 'gavel',
    version: 'Version 2.4',
    effectiveDate: 'November 1, 2026',
    governingBody: 'National Privacy Commission & SEC',
    summary: 'Gasless Sepolia audit architecture, Philippine PHP multi-rail payment processing, record finality, and platform code of conduct.',
    clauses: [
      {
        id: 'terms-1',
        num: '01',
        title: 'Gasless Blockchain Audit Architecture',
        blocks: [
          {
            type: 'p',
            parts: [
              { text: 'BBDRTS uses immutable Ethereum smart contracts (deployed on Sepolia EVM) strictly as a ' },
              { text: 'public, tamper-proof transparency ledger', bold: true },
              { text: '. All donations are processed in Philippine Pesos (PHP) — users are never required to purchase cryptocurrency, manage private keys, or install MetaMask.' }
            ]
          },
          {
            type: 'callout',
            tone: 'emerald',
            icon: 'lock',
            lead: 'Zero-Wallet Gasless Relayer:',
            text: 'Our platform relayer automatically covers blockchain gas fees and anchors verified PHP donation receipts and NGO disbursement proofs onto Ethereum Sepolia for public verification.'
          }
        ]
      },
      {
        id: 'terms-2',
        num: '02',
        title: 'Immutable Audit Record Finality',
        blocks: [
          {
            type: 'p',
            parts: [
              { text: 'Once a verified donation or NGO disbursement milestone is notarized onto the Ethereum Sepolia ledger, its cryptographic audit hash is permanent and cannot be silently altered or deleted by any administrator or organization.' }
            ]
          }
        ]
      },
      {
        id: 'terms-3',
        num: '03',
        title: 'Philippine Multi-Rail Payment Processing',
        blocks: [
          {
            type: 'p',
            parts: [
              { text: 'To ensure 100% financial inclusion across the Philippine archipelago, BBDRTS operates natively in Philippine Pesos across GCash, Maya, Bank Transfer, and Card rails:' }
            ]
          },
          {
            type: 'bullets',
            items: [
              {
                lead: 'Direct Recipient Routing:',
                text: 'Donations made via QR Ph (Xendit), GCash, Maya, credit/debit card, or direct Philippine bank transfer settle to the verified NGO with 0% BBDRTS platform commission (standard third-party Xendit or bank/e-wallet processing fees may apply).'
              },
              {
                lead: 'Receipt Reference Deduplication:',
                text: 'Every uploaded payment slip is parsed by our automated AI Vision OCR engine. Bank and e-wallet reference numbers are cryptographically hashed and deduplicated to prevent counterfeit or recycled slips.'
              },
              {
                lead: 'Public On-Chain Reconciliation:',
                text: 'Every verified donation and NGO field disbursement is anchored onto Sepolia with a public Etherscan verification link.'
              }
            ]
          }
        ]
      },
      {
        id: 'terms-4',
        num: '04',
        title: 'Prohibited Activities',
        blocks: [
          {
            type: 'p',
            parts: [{ text: 'Users and organizations agree that they shall NOT:' }]
          },
          {
            type: 'bullets',
            items: [
              { text: 'Upload falsified, AI-generated, or edited disaster impact photos to inflate calamity severity.' },
              { text: 'Submit counterfeit, forged, or altered bank deposit slips or GCash/Maya transfer receipts.' },
              { text: 'Use the platform for money laundering, structured deposits, or financing of terrorist activities under the Philippine Anti-Money Laundering Act (AMLA / RA 9160).' },
              { text: 'Attempt to exploit smart contract reentrancy, deploy flash loans against campaign balances, or inject malicious scripts into public verification uploads.' },
              { text: 'Harvest or scrape personal contact details, mobile numbers, or identities of relief donors or disaster victims.' }
            ]
          }
        ]
      },
      {
        id: 'terms-5',
        num: '05',
        title: 'Service Availability & Emergency SLA',
        blocks: [
          {
            type: 'p',
            parts: [
              { text: 'While BBDRTS maintains distributed multi-region cloud infrastructure designed for 99.9% uptime during severe natural disasters, we do not warrant uninterrupted operation during severe international subsea fiber cuts, grid collapse, or widespread regional catastrophe. In such events, local cached data and immutable on-chain records remain queryable directly through public EVM RPC endpoints.' }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'privacy',
    name: 'Privacy Policy (RA 10173)',
    shortName: 'Privacy Policy',
    icon: 'verified_user',
    version: 'Version 2.4',
    effectiveDate: 'November 1, 2026',
    governingBody: 'National Privacy Commission (NPC)',
    summary: 'Compliance with the Philippine Data Privacy Act of 2012 (RA 10173), personal data handling, encryption, and statutory donor rights.',
    clauses: [
      {
        id: 'privacy-0',
        num: '00',
        title: 'Compliance with Republic Act No. 10173',
        blocks: [
          {
            type: 'statute',
            title: 'Data Privacy Act of 2012 (Republic Act No. 10173)',
            subtitle: 'National Privacy Commission (NPC) Implementing Rules & Regulations'
          },
          {
            type: 'p',
            parts: [
              { text: 'The ' },
              { text: 'Blockchain-Based Donation & Relief Transparency System (BBDRTS)', bold: true },
              { text: ' is committed to safeguarding the privacy and data rights of our users, donors, humanitarian volunteers, and accredited non-profit entities. This Privacy Policy details our operational protocols for the collection, processing, protection, and retention of personal and sensitive personal data.' }
            ]
          }
        ]
      },
      {
        id: 'privacy-1',
        num: '01',
        title: 'Personal Data We Collect',
        blocks: [
          {
            type: 'p',
            parts: [{ text: 'We collect and process only the minimal data strictly necessary to fulfill humanitarian aid verification:' }]
          },
          {
            type: 'table',
            headers: ['Data Category', 'Specific Data Elements', 'Purpose of Processing'],
            rows: [
              ['Identity Data', 'Public Display Name, User Role, Profile Avatar', 'Public donor ledger attribution and verified receipt generation.'],
              ['Contact Data', 'Mobile Contact Number (Philippine +63 format), Verified Email Address', 'Two-factor SMS OTP authentication, disaster alert notifications, and receipt confirmation.'],
              ['Location Data', 'Region, Province, City/Municipality, Barangay (PSGC Standard)', 'Geographic matching of relief donors to nearby regional calamity zones.'],
              ['Financial & Audit Data', 'GCash/Maya/Bank Reference #, Receipt Image, Sepolia Audit Transaction Hash', 'AI receipt verification and immutable gasless on-chain audit reconciliation.'],
              ['Institutional Data', 'SEC Certificate, DSWD Permit #, Official NGO Name, Representative Name', 'Accreditation verification and anti-fraud institutional compliance.']
            ]
          }
        ]
      },
      {
        id: 'privacy-2',
        num: '02',
        title: 'Lawful Basis for Processing',
        blocks: [
          {
            type: 'p',
            parts: [{ text: 'We process personal data under the following legal bases recognized by the Data Privacy Act of 2012:' }]
          },
          {
            type: 'bullets',
            items: [
              {
                lead: 'Explicit Consent (Section 12.a):',
                text: 'Freely given, specific, and informed consent indicated when creating an account or submitting a donation.'
              },
              {
                lead: 'Contractual Necessity (Section 12.b):',
                text: 'Necessary for the fulfillment of the user agreement and execution of relief contribution contracts.'
              },
              {
                lead: 'Legitimate Humanitarian Interest (Section 12.f):',
                text: 'Vital public interest in ensuring disaster relief transparently reaches calamity-stricken communities during declared States of Calamity.'
              }
            ]
          }
        ]
      },
      {
        id: 'privacy-3',
        num: '03',
        title: 'Data Protection & Cryptographic Security',
        blocks: [
          {
            type: 'p',
            parts: [{ text: 'BBDRTS enforces bank-grade organizational, physical, and technical safeguards:' }]
          },
          {
            type: 'bullets',
            items: [
              {
                lead: 'Encryption at Rest & in Transit:',
                text: 'All database records are encrypted with AES-256; web traffic is secured exclusively via TLS 1.3 with strict HSTS headers.'
              },
              {
                lead: 'Cryptographic Salting:',
                text: 'Passwords, OTP pins, and confidential references are hashed using industry-standard bcrypt with high cost factors.'
              },
              {
                lead: 'Privacy-Preserving Public Ledger:',
                text: 'On-chain audit events record only anonymized campaign and donation hashes. Personal identifiers like full names, emails, or phone numbers are never published on the public blockchain.'
              },
              {
                lead: 'Zero Data Selling:',
                text: 'We NEVER sell, lease, monetize, or disclose donor or user records to commercial advertising networks or third-party marketing entities.'
              }
            ]
          }
        ]
      },
      {
        id: 'privacy-4',
        num: '04',
        title: 'Rights of the Data Subject (RA 10173)',
        blocks: [
          {
            type: 'p',
            parts: [{ text: 'As a data subject registered on BBDRTS, you are entitled to the full protection of your statutory rights:' }]
          },
          {
            type: 'rights',
            items: [
              { title: 'Right to be Informed', body: 'You have the right to know whether your personal data shall be, are being, or have been processed.' },
              { title: 'Right of Access', body: 'You may request reasonable access to your personal information and audit logs stored on our systems.' },
              { title: 'Right to Rectification', body: 'You can dispute inaccuracies and modify your profile details anytime via your Account Settings.' },
              { title: 'Right to Erasure / Blocking', body: 'You may request account deletion, subject to statutory 5-year disaster accounting retention rules.' }
            ]
          }
        ]
      },
      {
        id: 'privacy-5',
        num: '05',
        title: 'Data Retention & Disposal',
        blocks: [
          {
            type: 'p',
            parts: [
              { text: 'Personal data is retained only for as long as necessary to achieve humanitarian auditing purposes. Under applicable Philippine disaster risk accounting standards and Commission on Audit (COA) guidelines, disaster contribution records and allocation receipts are retained for a statutory period of ' },
              { text: 'five (5) years following campaign completion', bold: true },
              { text: ', after which records are anonymized or cryptographically shredded.' }
            ]
          }
        ]
      },
      {
        id: 'privacy-6',
        num: '06',
        title: 'Contact our Data Protection Officer (DPO)',
        blocks: [
          {
            type: 'p',
            parts: [{ text: 'For inquiries, complaints, or exercising your data rights under RA 10173, you may contact our designated Data Protection Officer:' }]
          },
          {
            type: 'contact',
            tone: 'emerald',
            icon: 'mail',
            title: 'BBDRTS Data Protection Office',
            lines: [
              { label: 'Email', value: 'privacy@bbdrts.ph', href: 'mailto:privacy@bbdrts.ph' },
              { label: 'Address', value: '37 EDSA cor. Boni Ave, Mandaluyong City, Metro Manila, Philippines' }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'integrity',
    name: 'Aid Integrity & Anti-Fraud',
    shortName: 'Aid Integrity',
    icon: 'shield',
    version: 'Version 2.4',
    effectiveDate: 'November 1, 2026',
    governingBody: 'NDRRMC, PNP-ACG & NBI Liaison',
    summary: 'Zero-tolerance verification standards, AI OCR receipt validation, milestone disbursements, and sanctions against fraudulent campaigns.',
    clauses: [
      {
        id: 'integrity-1',
        num: '01',
        title: 'Four-Pillar Aid Integrity Framework',
        blocks: [
          {
            type: 'p',
            parts: [
              { text: 'BBDRTS operates under an uncompromising ' },
              { text: 'Zero-Tolerance Anti-Fraud Policy', bold: true },
              { text: '. Every disaster relief campaign must strictly pass four independent verification pillars before funds can be withdrawn or disbursed:' }
            ]
          },
          {
            type: 'pillars',
            items: [
              { num: '01', title: 'Statutory Accreditation Vetting', body: 'Mandatory cross-verification of SEC Non-Profit Registration and DSWD Authority to Solicit licenses.' },
              { num: '02', title: 'Ground Photographic & GPS Evidence', body: 'Mandatory minimum of ground disaster aftermath photos verified against PAGASA and NDRRMC calamity telemetry.' },
              { num: '03', title: 'AI OCR Receipt & Duplicate Reference Inspection', body: 'Every commercial invoice and fiat slip is scanned to ensure reference IDs and vendor TINs are authentic.' },
              { num: '04', title: 'Milestone-Based Smart Contract Release', body: 'Campaign funds are released in stepped tranches matching operational logistics milestones.' }
            ]
          }
        ]
      },
      {
        id: 'integrity-2',
        num: '02',
        title: 'Sanctions for Fraudulent Relief Campaigns',
        blocks: [
          {
            type: 'p',
            parts: [{ text: 'Any organization, representative, or individual found attempting to siphon relief aid, upload forged receipts, misrepresent disaster severity, or duplicate transaction claims shall face immediate and irreversible sanctions:' }]
          },
          {
            type: 'bullets',
            items: [
              {
                lead: 'Immediate Account Freezing & Blacklisting:',
                text: 'Permanent deactivation of organizational profile and smart contract addresses across the entire BBDRTS network.'
              },
              {
                lead: 'Forfeiture of Calamity Reserve:',
                text: 'Immediate transfer of remaining campaign funds to the National Disaster Risk Reduction & Management Council (NDRRMC) emergency reserve pool.'
              },
              {
                lead: 'Statutory Criminal Referral:',
                text: 'Formal referral to the Philippine National Police Anti-Cybercrime Group (PNP-ACG) and National Bureau of Investigation (NBI) Cybercrime Division for prosecution under RA 10175 (Cybercrime Prevention Act) and Article 315 of the Revised Penal Code (Swindling / Estafa).'
              }
            ]
          }
        ]
      },
      {
        id: 'integrity-3',
        num: '03',
        title: 'Whistleblower & Fraud Reporting Desk',
        blocks: [
          {
            type: 'p',
            parts: [{ text: 'If you observe discrepancies in relief distribution, missing field photo evidence, or suspect fraudulent activity on any active relief campaign, please report it immediately to our 24/7 Aid Integrity Desk:' }]
          },
          {
            type: 'contact',
            tone: 'danger',
            icon: 'security',
            title: 'BBDRTS Humanitarian Aid Integrity Desk',
            lines: [
              { label: 'Hotline', value: '(02) 8911-5061 (NDRRMC Liaison) / 911' },
              { label: 'Confidential Email', value: 'integrity@bbdrts.ph', href: 'mailto:integrity@bbdrts.ph' }
            ]
          }
        ]
      }
    ]
  }
];

const QUICK_SEARCH_SUGGESTIONS = ['RA 10173', 'Sepolia', 'GCash', 'Anti-Fraud', 'Retention'];

function extractClausePlainText(clause) {
  const parts = [clause.title || ''];
  (clause.blocks || []).forEach((b) => {
    if (b.type === 'p') {
      (b.parts || []).forEach((p) => parts.push(p.text || ''));
    } else if (b.type === 'bullets') {
      (b.items || []).forEach((i) => parts.push(`${i.lead || ''} ${i.text || ''}`));
    } else if (b.type === 'participants' || b.type === 'rights' || b.type === 'pillars') {
      (b.items || []).forEach((i) => parts.push(`${i.title || ''} ${i.body || ''}`));
    } else if (b.type === 'callout') {
      parts.push(`${b.lead || ''} ${b.text || ''}`);
    } else if (b.type === 'statute') {
      parts.push(`${b.title || ''} ${b.subtitle || ''}`);
    } else if (b.type === 'table') {
      (b.headers || []).forEach((h) => parts.push(h));
      (b.rows || []).forEach((row) => row.forEach((cell) => parts.push(cell)));
    } else if (b.type === 'contact') {
      parts.push(b.title || '');
      (b.lines || []).forEach((l) => parts.push(`${l.label || ''} ${l.value || ''}`));
    }
  });
  return parts.join(' ').toLowerCase();
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function HighlightText({ text, query }) {
  const clean = String(text || '');
  const q = String(query || '').trim();
  if (!q) return clean;
  try {
    const regex = new RegExp(`(${escapeRegExp(q)})`, 'gi');
    const tokens = clean.split(regex);
    if (tokens.length === 1) return clean;
    const lowerQ = q.toLowerCase();
    return tokens.map((tok, i) =>
      tok.toLowerCase() === lowerQ ? (
        <mark key={i} className="vl-mark">{tok}</mark>
      ) : (
        <React.Fragment key={i}>{tok}</React.Fragment>
      )
    );
  } catch (_) {
    return clean;
  }
}

export default function TermsPolicyModal({ isOpen, onClose, initialTab = 'agreement', theme }) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeClauseId, setActiveClauseId] = useState('');
  const [scrollProgress, setScrollProgress] = useState(0);
  const [hasScrolledToBottom, setHasScrolledToBottom] = useState(false);

  const bodyRef = useRef(null);
  const searchInputRef = useRef(null);

  const currentDoc = useMemo(
    () => LEGAL_DOCUMENTS.find((d) => d.id === activeTab) || LEGAL_DOCUMENTS[0],
    [activeTab]
  );

  // Sync initial tab when opening
  useEffect(() => {
    if (isOpen) {
      const validTab = LEGAL_DOCUMENTS.some((d) => d.id === initialTab) ? initialTab : 'agreement';
      setActiveTab(validTab);
      setSearchQuery('');
      setHasScrolledToBottom(false);
      setScrollProgress(0);
    }
  }, [isOpen, initialTab]);

  // Reset scroll & active clause when switching document tabs
  useEffect(() => {
    if (!isOpen) return;
    if (bodyRef.current) {
      bodyRef.current.scrollTop = 0;
    }
    setActiveClauseId(currentDoc.clauses[0]?.id || '');
    setScrollProgress(0);
    setHasScrolledToBottom(false);
  }, [activeTab, isOpen, currentDoc]);

  // Keyboard shortcuts: ESC to close (or clear search first), '/' or Ctrl+K to focus search
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (document.activeElement === searchInputRef.current && searchQuery) {
          e.preventDefault();
          setSearchQuery('');
          return;
        }
        onClose?.();
      } else if (
        (e.key === '/' && document.activeElement !== searchInputRef.current) ||
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, searchQuery]);

  // Lock background scroll
  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

  // Compute match counts per document tab for live cross-document search
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const matchCountsByDoc = useMemo(() => {
    const counts = {};
    if (!normalizedQuery) return counts;
    LEGAL_DOCUMENTS.forEach((doc) => {
      counts[doc.id] = doc.clauses.filter((c) => extractClausePlainText(c).includes(normalizedQuery)).length;
    });
    return counts;
  }, [normalizedQuery]);

  const visibleClauses = useMemo(() => {
    if (!normalizedQuery) return currentDoc.clauses;
    return currentDoc.clauses.filter((c) => extractClausePlainText(c).includes(normalizedQuery));
  }, [currentDoc, normalizedQuery]);

  const otherDocsWithMatches = useMemo(() => {
    if (!normalizedQuery) return [];
    return LEGAL_DOCUMENTS.filter((d) => d.id !== activeTab && (matchCountsByDoc[d.id] || 0) > 0);
  }, [normalizedQuery, activeTab, matchCountsByDoc]);

  const handleScroll = useCallback((e) => {
    const el = e.currentTarget;
    const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
    if (maxScroll <= 12) {
      setScrollProgress(100);
      setHasScrolledToBottom(true);
    } else {
      const pct = Math.min(100, Math.round((el.scrollTop / maxScroll) * 100));
      setScrollProgress(pct);
      if (el.scrollHeight - el.scrollTop - el.clientHeight < 48) {
        setHasScrolledToBottom(true);
      }
    }

    // Update active TOC clause via scroll spy
    const containerTop = el.getBoundingClientRect().top;
    let currentId = visibleClauses[0]?.id || '';
    for (const c of visibleClauses) {
      const node = el.querySelector(`[data-clause-id="${c.id}"]`);
      if (node) {
        const offset = node.getBoundingClientRect().top - containerTop;
        if (offset <= 88) {
          currentId = c.id;
        }
      }
    }
    if (currentId) setActiveClauseId(currentId);
  }, [visibleClauses]);

  const handleJumpToClause = (clauseId) => {
    if (!bodyRef.current) return;
    const target = bodyRef.current.querySelector(`[data-clause-id="${clauseId}"]`);
    if (target) {
      const containerTop = bodyRef.current.getBoundingClientRect().top;
      const targetTop = target.getBoundingClientRect().top;
      bodyRef.current.scrollTo({
        top: Math.max(0, bodyRef.current.scrollTop + (targetTop - containerTop) - 24),
        behavior: 'smooth'
      });
      setActiveClauseId(clauseId);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const effectiveTheme =
    theme ||
    (typeof document !== 'undefined' ? document.documentElement.getAttribute('data-theme') || 'dark' : 'dark');

  if (!isOpen) return null;

  return createPortal(
    <div
      className="vl-backdrop"
      data-theme={effectiveTheme}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="vl-modal-title"
    >
      <div className="vl-modal" onClick={(e) => e.stopPropagation()}>
        {/* ── 1. Slim Top Utility Bar (Exact Geist V4 Parity) ── */}
        <header className="vl-topbar">
          <div className="vl-topbar-left">
            <span className="vl-brand-chip">
              <span className="material-symbols-outlined">gavel</span>
              <span>BBDRTS Compliance</span>
            </span>
            <span className="vl-sep">/</span>
            <span className="vl-crumb-current" id="vl-modal-title">
              {currentDoc.name}
            </span>
            <span className="vl-jurisdiction-pill">
              <span className="material-symbols-outlined">public</span>
              <span>Republic of the Philippines</span>
            </span>
          </div>

          <div className="vl-topbar-right">
            <button
              type="button"
              className="vl-print-btn"
              onClick={handlePrint}
              title="Print or save statutory document as PDF"
            >
              <span className="material-symbols-outlined">print</span>
              <span>Print / PDF</span>
            </button>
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
              className="vl-close-btn"
              onClick={onClose}
              aria-label="Close legal compliance modal"
              title="Close (Esc)"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
        </header>

        {/* ── 2. Navigation Subbar: Document Tabs + Live Clause Search ── */}
        <div className="vl-subbar">
          <nav className="vl-tabs" role="tablist" aria-label="Legal documents">
            {LEGAL_DOCUMENTS.map((doc) => {
              const isActive = activeTab === doc.id;
              const matchCount = normalizedQuery ? matchCountsByDoc[doc.id] || 0 : 0;
              return (
                <button
                  key={doc.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`vl-tab${isActive ? ' is-active' : ''}`}
                  onClick={() => setActiveTab(doc.id)}
                >
                  <span className="material-symbols-outlined vl-tab-ico">{doc.icon}</span>
                  <span>{doc.name}</span>
                  {normalizedQuery && (
                    <span className={`vl-tab-match${matchCount > 0 ? ' has-hits' : ''}`}>
                      {matchCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="vl-search-wrap">
            <span className="material-symbols-outlined vl-search-ico">search</span>
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search clauses (e.g. RA 10173, Sepolia)..."
              className="vl-search-input"
              aria-label="Search legal clauses"
            />
            {searchQuery ? (
              <button
                type="button"
                className="vl-search-clear"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            ) : (
              <span className="vl-search-kbd">/</span>
            )}
          </div>
        </div>

        {/* Live Reading Progress Hairline */}
        <div className="vl-progress-track" aria-hidden="true">
          <div className="vl-progress-fill" style={{ width: `${scrollProgress}%` }} />
        </div>

        {/* ── 3. Main 2-Pane Reader: Left Outline Rail + Right Editorial Canvas ── */}
        <div className="vl-split">
          {/* Left Sticky Table of Contents Rail */}
          <aside className="vl-toc-rail" aria-label="Document clauses">
            <div className="vl-toc-section">
              <div className="vl-toc-kicker">On this document</div>
              <div className="vl-toc-list">
                {visibleClauses.map((clause) => {
                  const isCurrent = activeClauseId === clause.id;
                  return (
                    <button
                      key={clause.id}
                      type="button"
                      className={`vl-toc-item${isCurrent ? ' is-active' : ''}`}
                      onClick={() => handleJumpToClause(clause.id)}
                    >
                      <span className="vl-toc-num">{clause.num}</span>
                      <span className="vl-toc-label">{clause.title}</span>
                    </button>
                  );
                })}
                {visibleClauses.length === 0 && (
                  <div className="vl-toc-empty">No matching clauses in this tab.</div>
                )}
              </div>
            </div>

            <div className="vl-toc-meta">
              <div className="vl-toc-kicker">Document Record</div>
              <dl className="vl-meta-kv">
                <div className="vl-meta-kv-row">
                  <dt>Revision</dt>
                  <dd className="vl-mono">{currentDoc.version}</dd>
                </div>
                <div className="vl-meta-kv-row">
                  <dt>Effective</dt>
                  <dd>{currentDoc.effectiveDate}</dd>
                </div>
                <div className="vl-meta-kv-row">
                  <dt>Jurisdiction</dt>
                  <dd>Philippines</dd>
                </div>
                <div className="vl-meta-kv-row">
                  <dt>Oversight</dt>
                  <dd>{currentDoc.governingBody}</dd>
                </div>
              </dl>
            </div>
          </aside>

          {/* Right Editorial Document Reading Pane */}
          <div className="vl-body" ref={bodyRef} onScroll={handleScroll}>
            <div className="vl-doc">
              {/* Clean Document Header */}
              <div className="vl-doc-head">
                <div className="vl-doc-eyebrow">
                  <span className="material-symbols-outlined">verified</span>
                  <span>Official Statutory Document · {currentDoc.version}</span>
                </div>
                <h1 className="vl-doc-title">{currentDoc.name}</h1>
                <p className="vl-doc-summary">{currentDoc.summary}</p>
                <div className="vl-doc-meta-inline">
                  <span>Effective <strong>{currentDoc.effectiveDate}</strong></span>
                  <span className="vl-dot">·</span>
                  <span>Jurisdiction: <strong>Republic of the Philippines</strong></span>
                  <span className="vl-dot">·</span>
                  <span>Oversight: <strong>{currentDoc.governingBody}</strong></span>
                </div>
              </div>

              {/* Search Status Banner */}
              {normalizedQuery && visibleClauses.length > 0 && (
                <div className="vl-search-banner">
                  <span>
                    Showing <strong>{visibleClauses.length}</strong> matching{' '}
                    {visibleClauses.length === 1 ? 'clause' : 'clauses'} for{' '}
                    <strong>&ldquo;{searchQuery.trim()}&rdquo;</strong>
                  </span>
                  <button
                    type="button"
                    className="vl-inline-link"
                    onClick={() => setSearchQuery('')}
                  >
                    Clear filter
                  </button>
                </div>
              )}

              {/* Empty Search Result State */}
              {normalizedQuery && visibleClauses.length === 0 ? (
                <div className="vl-empty-search">
                  <span className="material-symbols-outlined vl-empty-ico">search_off</span>
                  <h3>No matches in {currentDoc.shortName}</h3>
                  <p>
                    No clauses in this document mention <strong>&ldquo;{searchQuery.trim()}&rdquo;</strong>.
                  </p>
                  {otherDocsWithMatches.length > 0 ? (
                    <div className="vl-cross-matches">
                      <span className="vl-cross-lbl">Found in other documents:</span>
                      <div className="vl-cross-chips">
                        {otherDocsWithMatches.map((d) => (
                          <button
                            key={d.id}
                            type="button"
                            className="vl-cross-chip"
                            onClick={() => setActiveTab(d.id)}
                          >
                            <span>{d.shortName}</span>
                            <span className="vl-cross-count">{matchCountsByDoc[d.id]}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="vl-cross-matches">
                      <span className="vl-cross-lbl">Try searching for:</span>
                      <div className="vl-cross-chips">
                        {QUICK_SEARCH_SUGGESTIONS.map((term) => (
                          <button
                            key={term}
                            type="button"
                            className="vl-cross-chip"
                            onClick={() => setSearchQuery(term)}
                          >
                            {term}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <button
                    type="button"
                    className="vl-btn-secondary"
                    onClick={() => setSearchQuery('')}
                  >
                    Reset Search
                  </button>
                </div>
              ) : (
                /* Structured Legal Clauses */
                <div className="vl-prose">
                  {visibleClauses.map((clause) => (
                    <section
                      key={clause.id}
                      data-clause-id={clause.id}
                      className="vl-clause"
                    >
                      <div className="vl-clause-head">
                        <span className="vl-clause-num">{clause.num}</span>
                        <h3>
                          <HighlightText text={clause.title} query={searchQuery} />
                        </h3>
                      </div>

                      <div className="vl-clause-body">
                        {clause.blocks.map((block, bIdx) => {
                          if (block.type === 'p') {
                            return (
                              <p key={bIdx} className="vl-p">
                                {block.parts.map((part, pIdx) =>
                                  part.bold ? (
                                    <strong key={pIdx}>
                                      <HighlightText text={part.text} query={searchQuery} />
                                    </strong>
                                  ) : (
                                    <React.Fragment key={pIdx}>
                                      <HighlightText text={part.text} query={searchQuery} />
                                    </React.Fragment>
                                  )
                                )}
                              </p>
                            );
                          }

                          if (block.type === 'bullets') {
                            return (
                              <ul key={bIdx} className="vl-bullets">
                                {block.items.map((item, iIdx) => (
                                  <li key={iIdx}>
                                    {item.lead && (
                                      <>
                                        <strong>
                                          <HighlightText text={item.lead} query={searchQuery} />
                                        </strong>{' '}
                                      </>
                                    )}
                                    <HighlightText text={item.text} query={searchQuery} />
                                  </li>
                                ))}
                              </ul>
                            );
                          }

                          if (block.type === 'participants') {
                            return (
                              <div key={bIdx} className="vl-grid-2">
                                {block.items.map((item, iIdx) => (
                                  <div key={iIdx} className="vl-card">
                                    <div className="vl-card-head">
                                      <span className={`vl-card-icon is-${item.tone}`}>
                                        <span className="material-symbols-outlined">{item.icon}</span>
                                      </span>
                                      <h4>
                                        <HighlightText text={item.title} query={searchQuery} />
                                      </h4>
                                    </div>
                                    <p>
                                      <HighlightText text={item.body} query={searchQuery} />
                                    </p>
                                  </div>
                                ))}
                              </div>
                            );
                          }

                          if (block.type === 'callout') {
                            return (
                              <div key={bIdx} className={`vl-callout is-${block.tone || 'emerald'}`}>
                                <span className="material-symbols-outlined vl-callout-ico">{block.icon}</span>
                                <div className="vl-callout-text">
                                  <strong>
                                    <HighlightText text={block.lead} query={searchQuery} />
                                  </strong>{' '}
                                  <span>
                                    <HighlightText text={block.text} query={searchQuery} />
                                  </span>
                                </div>
                              </div>
                            );
                          }

                          if (block.type === 'statute') {
                            return (
                              <div key={bIdx} className="vl-statute-card">
                                <span className="vl-statute-ico">
                                  <span className="material-symbols-outlined">verified_user</span>
                                </span>
                                <div>
                                  <div className="vl-statute-title">
                                    <HighlightText text={block.title} query={searchQuery} />
                                  </div>
                                  <div className="vl-statute-sub">
                                    <HighlightText text={block.subtitle} query={searchQuery} />
                                  </div>
                                </div>
                              </div>
                            );
                          }

                          if (block.type === 'table') {
                            return (
                              <div key={bIdx} className="vl-table-wrap">
                                <table className="vl-table">
                                  <thead>
                                    <tr>
                                      {block.headers.map((h, hIdx) => (
                                        <th key={hIdx}>{h}</th>
                                      ))}
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {block.rows.map((row, rIdx) => (
                                      <tr key={rIdx}>
                                        {row.map((cell, cIdx) => (
                                          <td key={cIdx}>
                                            {cIdx === 0 ? (
                                              <strong>
                                                <HighlightText text={cell} query={searchQuery} />
                                              </strong>
                                            ) : (
                                              <HighlightText text={cell} query={searchQuery} />
                                            )}
                                          </td>
                                        ))}
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            );
                          }

                          if (block.type === 'rights') {
                            return (
                              <div key={bIdx} className="vl-grid-2">
                                {block.items.map((item, iIdx) => (
                                  <div key={iIdx} className="vl-right-card">
                                    <div className="vl-right-title">
                                      <HighlightText text={item.title} query={searchQuery} />
                                    </div>
                                    <p>
                                      <HighlightText text={item.body} query={searchQuery} />
                                    </p>
                                  </div>
                                ))}
                              </div>
                            );
                          }

                          if (block.type === 'pillars') {
                            return (
                              <div key={bIdx} className="vl-pillars">
                                {block.items.map((item, iIdx) => (
                                  <div key={iIdx} className="vl-pillar-row">
                                    <span className="vl-pillar-num">{item.num}</span>
                                    <div className="vl-pillar-body">
                                      <strong>
                                        <HighlightText text={item.title} query={searchQuery} />
                                      </strong>
                                      <p>
                                        <HighlightText text={item.body} query={searchQuery} />
                                      </p>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            );
                          }

                          if (block.type === 'contact') {
                            return (
                              <div key={bIdx} className={`vl-contact-card is-${block.tone || 'emerald'}`}>
                                <span className="vl-contact-ico">
                                  <span className="material-symbols-outlined">{block.icon}</span>
                                </span>
                                <div className="vl-contact-body">
                                  <div className="vl-contact-title">
                                    <HighlightText text={block.title} query={searchQuery} />
                                  </div>
                                  <dl className="vl-contact-lines">
                                    {block.lines.map((line, lIdx) => (
                                      <div key={lIdx} className="vl-contact-line">
                                        <dt>{line.label}</dt>
                                        <dd>
                                          {line.href ? (
                                            <a href={line.href} className="vl-link">
                                              <HighlightText text={line.value} query={searchQuery} />
                                            </a>
                                          ) : (
                                            <HighlightText text={line.value} query={searchQuery} />
                                          )}
                                        </dd>
                                      </div>
                                    ))}
                                  </dl>
                                </div>
                              </div>
                            );
                          }

                          return null;
                        })}
                      </div>
                    </section>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── 4. Modal Footer ── */}
        <footer className="vl-footer">
          <div className="vl-footer-left">
            <span className={`material-symbols-outlined vl-footer-ico${hasScrolledToBottom ? ' is-done' : ''}`}>
              {hasScrolledToBottom ? 'check_circle' : 'info'}
            </span>
            <span className="vl-footer-hint">
              {hasScrolledToBottom
                ? 'Complete statutory disclosure reviewed.'
                : 'Scroll through the disclosure to review all statutory requirements.'}
            </span>
          </div>

          <div className="vl-footer-right">
            <button
              type="button"
              className="vl-btn-secondary"
              onClick={onClose}
            >
              Close
            </button>
            <button
              type="button"
              className="vl-btn-primary"
              onClick={onClose}
            >
              <span className="material-symbols-outlined">check</span>
              <span>I Understand &amp; Agree</span>
            </button>
          </div>
        </footer>
      </div>
    </div>,
    document.body
  );
}
