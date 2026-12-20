import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import './TermsPolicyModal.css';

const LEGAL_DOCUMENTS = [
  {
    id: 'agreement',
    name: 'User Agreement',
    shortName: 'User Agreement',
    icon: 'assignment',
    version: 'Version 2.5',
    effectiveDate: 'December 2026',
    governingBody: 'Republic of the Philippines (SEC, DSWD & NPC)',
    summary: 'Master operational agreement governing donors, accredited humanitarian NGOs, and platform administrators on BBDRTS.',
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
              { text: '. By accessing this application, creating a donor or institutional account, contributing Philippine Peso (PHP) relief funds via supported digital payment rails (Xendit QR Ph, GCash, Maya, Cards, and Bank Transfer), or publishing disaster relief campaigns, you agree to be bound by this Agreement under the laws of the Republic of the Philippines.' }
            ]
          },
          {
            type: 'p',
            parts: [
              { text: 'If you register on behalf of a Non-Governmental Organization (NGO), Foundation, or Humanitarian Unit, you represent and warrant that your organization is duly constituted under ' },
              { text: 'Republic Act No. 11232 (Revised Corporation Code of the Philippines)', bold: true },
              { text: ' and that you hold authorized signatory capacity to submit accreditation documents and operate relief campaigns on its behalf.' }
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
                body: 'Registered individuals and guest supporters contributing PHP monetary aid to verified Philippine disaster campaigns. Registered donors receive verifiable on-chain audit receipts, Giving Circle recognition, privacy controls, and real-time disbursement tracking.'
              },
              {
                icon: 'domain',
                tone: 'sky',
                title: 'Accredited Humanitarian NGOs',
                body: 'Non-profit organizations vetted by platform administrators using Securities and Exchange Commission (SEC) registration documents, DSWD accreditation records, and verified official payout accounts. Accredited NGOs manage campaign execution and upload field disbursement proof.'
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
            parts: [{ text: 'All participants within the BBDRTS ecosystem agree to uphold the following core humanitarian obligations:' }]
          },
          {
            type: 'bullets',
            items: [
              {
                lead: 'Monetary-Only Relief Scope:',
                text: 'BBDRTS exclusively facilitates Philippine Peso (PHP) monetary contributions directed toward emergency food, potable water, shelter, medical aid, and community recovery as published in each campaign allocation breakdown. Physical in-kind collections are not coordinated through the platform.'
              },
              {
                lead: 'Zero Aid Diversion:',
                text: '100% of verified campaign contributions received by an accredited NGO must be utilized strictly for the declared disaster relief purpose and beneficiary communities.'
              },
              {
                lead: 'Documented Field Disbursement Proof:',
                text: 'Accredited NGOs are required to submit field disbursement records—including expenditure summaries, beneficiary counts, receipts, and photographic evidence—which are publicly displayed and anchored onto Ethereum Sepolia.'
              },
              {
                lead: 'Non-Partisan & Non-Sectarian Delivery:',
                text: 'Disaster assistance must be delivered purely on humanitarian need without discrimination based on political affiliation, religion, ethnicity, or social status.'
              }
            ]
          }
        ]
      },
      {
        id: 'agreement-4',
        num: '04',
        title: 'Platform Role & Limitation of Liability',
        blocks: [
          {
            type: 'p',
            parts: [
              { text: 'BBDRTS operates as a non-custodial transparency, verification, and public audit registry. While BBDRTS conducts SEC/DSWD document review, AI Vision OCR receipt inspection, duplicate reference checks, and gasless Sepolia audit anchoring, physical disaster relief logistics and direct fiduciary handling of funds are performed by the accredited NGO.' }
            ]
          },
          {
            type: 'p',
            parts: [
              { text: 'BBDRTS shall not be held liable for delays or service interruptions caused by force majeure, severe tropical cyclones, regional power outages, third-party payment gateway downtime, or telecommunications disruptions during active calamities.' }
            ]
          }
        ]
      },
      {
        id: 'agreement-5',
        num: '05',
        title: 'Dispute Resolution & Escalation',
        blocks: [
          {
            type: 'p',
            parts: [
              { text: 'BBDRTS provides an integrated, auditable ' },
              { text: 'In-Platform Donation Dispute Resolution Workflow', bold: true },
              { text: ' for uncredited transfers, receipt discrepancies, or suspected campaign irregularities:' }
            ]
          },
          {
            type: 'bullets',
            items: [
              {
                lead: 'Step 1 — Donor Filing:',
                text: 'Donors may submit a formal dispute directly from their receipt or donation record with supporting payment proof.'
              },
              {
                lead: 'Step 2 — NGO Response:',
                text: 'The receiving accredited NGO is notified in real time and required to submit reconciliation evidence or an official response.'
              },
              {
                lead: 'Step 3 — Administrator Review:',
                text: 'Platform administrators review all submitted evidence, issue a binding platform resolution, and record the outcome on the audit log.'
              }
            ]
          },
          {
            type: 'p',
            parts: [
              { text: 'Unresolved legal controversies beyond platform governance remain subject to applicable laws and courts of the Republic of the Philippines.' }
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
    version: 'Version 2.5',
    effectiveDate: 'December 2026',
    governingBody: 'Republic of the Philippines (SEC, DSWD & NPC)',
    summary: 'Gasless Sepolia audit notarization, PHP payment rail routing, immutable proof finality, and prohibited platform conduct.',
    clauses: [
      {
        id: 'terms-1',
        num: '01',
        title: 'Gasless Blockchain Audit Architecture',
        blocks: [
          {
            type: 'p',
            parts: [
              { text: 'BBDRTS uses an Ethereum smart contract deployed on the ' },
              { text: 'Ethereum Sepolia EVM network', bold: true },
              { text: ' strictly as a ' },
              { text: 'public, tamper-evident transparency and audit ledger', bold: true },
              { text: '. All contributions are made in Philippine Pesos (PHP)—donors and NGOs are never required to buy cryptocurrency, hold private keys, or install browser wallets.' }
            ]
          },
          {
            type: 'callout',
            tone: 'emerald',
            icon: 'lock',
            lead: 'Zero-Wallet Gasless Relayer:',
            text: 'The BBDRTS backend relayer automatically covers all Sepolia network gas fees and anchors verified PHP donation proofs and NGO field disbursement records on-chain for open public inspection.'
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
              { text: 'Once a verified PHP donation or NGO disbursement milestone is notarized onto the Ethereum Sepolia ledger, its transaction hash and cryptographic audit footprint are permanent and cannot be silently altered or erased by any administrator or organization.' }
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
              { text: 'To keep disaster giving accessible nationwide, BBDRTS supports Philippine Peso transfers across GCash, Maya, Bank Transfer, and Debit/Credit Cards through two verified flows:' }
            ]
          },
          {
            type: 'bullets',
            items: [
              {
                lead: 'Instant Checkout (Xendit QR Ph & Cards):',
                text: 'Automated payment confirmation settles via Xendit with 0% BBDRTS platform commission (standard third-party payment gateway processing fees may apply).'
              },
              {
                lead: 'Direct NGO QR Transfer with AI OCR Verification:',
                text: 'Donors may transfer directly to an accredited NGO’s official GCash, Maya, or Bank QR account and upload their receipt. Our automated AI Vision OCR extracts key receipt fields and checks for duplicate reference numbers prior to NGO confirmation and on-chain notarization.'
              },
              {
                lead: 'Public Etherscan Reconciliation:',
                text: 'Every confirmed donation and NGO field disbursement receives a verifiable Sepolia transaction hash accessible directly on Etherscan.'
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
            parts: [{ text: 'Users and accredited organizations agree that they shall NOT:' }]
          },
          {
            type: 'bullets',
            items: [
              { text: 'Upload fabricated, recycled, or edited disaster aftermath photos or disbursement proof images.' },
              { text: 'Submit counterfeit, altered, or previously used GCash, Maya, or bank transfer receipts to claim duplicate credits.' },
              { text: 'Misrepresent SEC registration, DSWD accreditation, authorized signatory identity, or official NGO payout accounts.' },
              { text: 'Use BBDRTS for money laundering, structured deposits, or illicit financing prohibited under the Philippine Anti-Money Laundering Act (RA 9160).' },
              { text: 'Attempt unauthorized access, credential stuffing, API abuse, automated scraping of user records, or injection of malicious payloads into uploads.' }
            ]
          }
        ]
      },
      {
        id: 'terms-5',
        num: '05',
        title: 'Service Availability & Maintenance Windows',
        blocks: [
          {
            type: 'p',
            parts: [
              { text: 'BBDRTS aims for continuous availability during disaster emergencies and provides advance notice for scheduled platform maintenance windows. In the event of temporary backend downtime, all previously notarized donation and disbursement proofs remain independently verifiable on the public Ethereum Sepolia explorer.' }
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
    version: 'Version 2.5',
    effectiveDate: 'December 2026',
    governingBody: 'National Privacy Commission (NPC)',
    summary: 'Compliance with the Philippine Data Privacy Act of 2012 (RA 10173), personal data handling, account security, and donor privacy controls.',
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
              { text: ' is committed to safeguarding the personal data of donors, accredited non-profit representatives, and platform users. This Privacy Policy describes what data we collect, how it is protected, and the built-in privacy controls available in your account.' }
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
            parts: [{ text: 'We collect only the data strictly required to authenticate accounts, verify donations, and vet accredited organizations:' }]
          },
          {
            type: 'table',
            headers: ['Data Category', 'Specific Data Elements', 'Purpose of Processing'],
            rows: [
              ['Identity & Profile Data', 'Display Name, Legal Name, Avatar, Bio, Optional Social Links', 'Public donor attribution (unless hidden via Anonymous Mode) and verified receipt generation.'],
              ['Contact & Security Data', 'Verified Email Address, Optional Philippine Mobile Number (+63), Active Session & Trusted Device Logs', 'Email OTP verification, optional SMS verification, TOTP 2FA protection, security alerts, and receipt delivery.'],
              ['Location Data', 'Region, Province, City/Municipality, Barangay (PSGC Standard)', 'Regional disaster context and optional profile location display.'],
              ['Donation & Audit Data', 'PHP Amount, Payment Channel (GCash/Maya/Bank/Card), Receipt Reference #, Uploaded Receipt Image, Sepolia Tx Hash', 'AI Vision OCR validation, duplicate reference prevention, NGO reconciliation, and gasless on-chain audit logging.'],
              ['Institutional KYC Data', 'SEC Registration #, SEC Certificate, DSWD Permit #, Authorized Representative & Official Payout Accounts', 'NGO legitimacy vetting, anti-fraud compliance, and transparent payout routing.']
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
            parts: [{ text: 'We process personal data under the legal bases recognized by the Data Privacy Act of 2012:' }]
          },
          {
            type: 'bullets',
            items: [
              {
                lead: 'Explicit Consent (Section 12.a):',
                text: 'Informed consent given when registering an account, submitting KYC accreditation documents, or completing a donation.'
              },
              {
                lead: 'Contractual Necessity (Section 12.b):',
                text: 'Required to verify payment receipts, issue auditable records, manage disputes, and deliver account security notifications.'
              },
              {
                lead: 'Legitimate Humanitarian Interest (Section 12.f):',
                text: 'Preventing charity fraud and preserving transparent public accounting during Philippine disaster relief operations.'
              }
            ]
          }
        ]
      },
      {
        id: 'privacy-3',
        num: '03',
        title: 'Account Security & Privacy Controls',
        blocks: [
          {
            type: 'p',
            parts: [{ text: 'BBDRTS implements layered technical safeguards alongside user-controlled privacy settings:' }]
          },
          {
            type: 'bullets',
            items: [
              {
                lead: 'Password Hashing & Session Protection:',
                text: 'Passwords are salted and hashed with bcrypt (cost factor 10). Authenticated sessions use signed JWT tokens with active session management, login alerts, and remote session revocation.'
              },
              {
                lead: 'Multi-Factor Verification:',
                text: 'Users can enable TOTP Authenticator App 2FA with single-use recovery codes, alongside Email OTP verification for registration, sensitive account changes, and account recovery.'
              },
              {
                lead: 'Anonymous Donor Mode & Badge Privacy:',
                text: 'Donors can enable Anonymous Donor Mode (which masks their name on public feeds and restricts public profile viewing), mark individual donations anonymous, or hide their Giving Circle badge at any time in Account Settings.'
              },
              {
                lead: 'Privacy-Preserving On-Chain Ledger:',
                text: 'Email addresses, phone numbers, and private credentials are never written to the public Ethereum Sepolia blockchain. We never sell or share personal data with third-party advertisers.'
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
            parts: [{ text: 'Registered users can exercise their statutory rights directly through Account Settings or by contacting our platform team:' }]
          },
          {
            type: 'rights',
            items: [
              { title: 'Right to be Informed', body: 'Clear disclosure of what personal data is collected, how receipts are verified, and what appears on public audit feeds.' },
              { title: 'Right of Access & Portability', body: 'Download a structured JSON export of your profile, donations, and activity history anytime from Account Settings.' },
              { title: 'Right to Rectification', body: 'Update your display name, bio, location, avatar, social links, and privacy preferences directly in your account.' },
              { title: 'Right to Erasure (30-Day Grace Period)', body: 'Schedule account deletion with a 30-day cancellation grace period; immutable on-chain audit hashes remain anonymized for public integrity.' }
            ]
          }
        ]
      },
      {
        id: 'privacy-5',
        num: '05',
        title: 'Data Retention & Account Deletion',
        blocks: [
          {
            type: 'p',
            parts: [
              { text: 'When you request account deletion, your account enters a ' },
              { text: '30-day grace period', bold: true },
              { text: ' during which you may cancel the request before permanent deactivation takes effect. Because verified disaster relief records are notarized on the public Ethereum Sepolia ledger and subject to Philippine humanitarian audit standards, anonymized transaction hashes and aggregate campaign totals remain preserved for public accountability.' }
            ]
          }
        ]
      },
      {
        id: 'privacy-6',
        num: '06',
        title: 'Data Protection & Governance Contact',
        blocks: [
          {
            type: 'p',
            parts: [{ text: 'For privacy inquiries, data correction requests, or concerns under RA 10173, contact the BBDRTS platform governance team:' }]
          },
          {
            type: 'contact',
            tone: 'emerald',
            icon: 'mail',
            title: 'BBDRTS Governance & Data Privacy Desk',
            lines: [
              { label: 'Official Email', value: 'bbdrts@gmail.com', href: 'mailto:bbdrts@gmail.com' },
              { label: 'Institution', value: 'College of Computer Studies, Saint Joseph College (SJC)' },
              { label: 'Location', value: 'Maasin City, Southern Leyte, Philippines' }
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
    version: 'Version 2.5',
    effectiveDate: 'December 2026',
    governingBody: 'BBDRTS Audit Governance · PNP-ACG & NBI Referral',
    summary: 'Zero-tolerance NGO accreditation, AI OCR receipt validation, live hazard radar context, and transparent disbursement accountability.',
    clauses: [
      {
        id: 'integrity-1',
        num: '01',
        title: 'Four-Pillar Aid Integrity Framework',
        blocks: [
          {
            type: 'p',
            parts: [
              { text: 'BBDRTS enforces a ' },
              { text: 'Zero-Tolerance Anti-Fraud Policy', bold: true },
              { text: ' anchored on four operational verification pillars across every campaign lifecycle:' }
            ]
          },
          {
            type: 'pillars',
            items: [
              {
                num: '01',
                title: 'SEC & DSWD Institutional Vetting',
                body: 'Organizations undergo administrator review of SEC Non-Profit Registration, DSWD accreditation records, authorized signatory details, and verified official payout accounts before publishing campaigns.'
              },
              {
                num: '02',
                title: 'GIS Hazard Context & Ground Evidence',
                body: 'Campaigns are mapped using Philippine PSGC location data alongside live USGS Earthquake, NASA EONET, and Open-Meteo weather/radar telemetry, backed by NGO-submitted disaster aftermath and field delivery photos.'
              },
              {
                num: '03',
                title: 'AI Vision OCR & Duplicate Reference Inspection',
                body: 'Uploaded GCash, Maya, and bank payment slips are scanned by automated Vision OCR and checked against recorded reference numbers to flag forged, mismatched, or recycled receipts.'
              },
              {
                num: '04',
                title: 'Gasless On-Chain Proof & NGO Trust Scoring',
                body: 'Confirmed donations and documented NGO field disbursements are notarized gaslessly on Ethereum Sepolia and reflected in each organization’s public Trust Score and audit trail.'
              }
            ]
          }
        ]
      },
      {
        id: 'integrity-2',
        num: '02',
        title: 'Sanctions for Fraudulent Activity',
        blocks: [
          {
            type: 'p',
            parts: [{ text: 'Any organization, representative, or user found fabricating receipts, misrepresenting disaster operations, or misappropriating relief contributions faces decisive platform sanctions:' }]
          },
          {
            type: 'bullets',
            items: [
              {
                lead: 'Immediate Campaign Deactivation & Account Suspension:',
                text: 'Administrators immediately halt affected campaigns, revoke NGO accreditation status, and suspend offending accounts across the platform.'
              },
              {
                lead: 'Public Audit Flagging & Dispute Adjudication:',
                text: 'Disputed transactions and governance actions are preserved in the platform audit trail so affected donors and oversight bodies have a complete evidentiary record.'
              },
              {
                lead: 'Law Enforcement & Regulatory Referral:',
                text: 'Documented fraud evidence may be referred to the Philippine National Police Anti-Cybercrime Group (PNP-ACG), the National Bureau of Investigation (NBI) Cybercrime Division, SEC, or DSWD for investigation under RA 10175 (Cybercrime Prevention Act) and Article 315 of the Revised Penal Code (Estafa).'
              }
            ]
          }
        ]
      },
      {
        id: 'integrity-3',
        num: '03',
        title: 'Reporting Suspicious Activity & Emergency Liaison',
        blocks: [
          {
            type: 'p',
            parts: [{ text: 'If you notice a receipt discrepancy, uncredited transfer, missing disbursement proof, or suspected fraudulent campaign, file a formal Donation Dispute directly from your receipt or contact our Aid Integrity Desk:' }]
          },
          {
            type: 'contact',
            tone: 'danger',
            icon: 'security',
            title: 'BBDRTS Aid Integrity & Reporting Desk',
            lines: [
              { label: 'In-Platform Action', value: 'File a Donation Dispute directly from any receipt in My Donations' },
              { label: 'Confidential Email', value: 'bbdrts@gmail.com', href: 'mailto:bbdrts@gmail.com' },
              { label: 'National Emergency', value: '911 · NDRRMC Operations Center (02) 8911-5061' }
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
