import { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  buildExportFileStem,
  resolveDonationPhp,
  normalizePaymentRail,
  exportDonorReportExcel,
  exportDonorReportCsv,
  exportDonorPrintableReport,
  exportNgoLedgerExcel,
  exportNgoLedgerCsv,
  exportNgoAuditPdf,
  exportAdminFinancialLedgerExcel,
  exportAdminFinancialLedgerCsv,
  exportAdminFinancialLedgerPdf,
  exportAdminActivityLogsExcel,
  exportAdminActivityLogsCsv,
  exportAdminActivityLogsPdf
} from '../utils/reportExporter';
import GeistSelect from './GeistSelect';
import './FilterableExportModal.css';

const DATE_RANGES = [
  { id: 'all', label: 'All Time' },
  { id: 'today', label: 'Today' },
  { id: '7d', label: 'Last 7 Days' },
  { id: '30d', label: 'Last 30 Days' },
  { id: 'year', label: 'This Year' },
  { id: 'custom', label: 'Custom Range' }
];

const CHANNELS = [
  { id: 'ALL', label: 'All Channels', dot: null },
  { id: 'GCASH', label: 'GCash', dot: '#007dfe' },
  { id: 'MAYA', label: 'Maya', dot: '#00c896' },
  { id: 'BANK_CARD', label: 'Bank / Card', dot: '#818cf8' }
];

const CATEGORIES = [
  { id: 'ALL', label: 'All Categories', sub: 'Disaster relief & charitable drives', icon: 'apps' },
  { id: 'DR', label: 'Disaster Relief', sub: 'Typhoon, flood, fire & emergency aid', icon: 'flood' },
  { id: 'CD', label: 'Charitable Aid', sub: 'Community outreach, medical & welfare', icon: 'volunteer_activism' }
];

const STATUSES = [
  { id: 'ALL', label: 'All Statuses', sub: 'Include verified & pending records', icon: 'fact_check' },
  { id: 'VERIFIED', label: 'Verified Only', sub: 'Notarized & confirmed transactions', icon: 'verified' },
  { id: 'PENDING', label: 'Pending / Review', sub: 'Awaiting NGO or admin confirmation', icon: 'hourglass_top' }
];

const LOG_CATEGORIES = [
  { id: 'ALL', label: 'All Categories', icon: 'apps' },
  { id: 'AUTH', label: 'AUTH', icon: 'lock' },
  { id: 'CAMPAIGN', label: 'CAMPAIGN', icon: 'campaign' },
  { id: 'DONATION', label: 'DONATION', icon: 'payments' },
  { id: 'DISBURSEMENT', label: 'DISBURSEMENT', icon: 'local_shipping' },
  { id: 'KYC', label: 'KYC', icon: 'badge' },
  { id: 'ADMIN', label: 'ADMIN', icon: 'admin_panel_settings' },
  { id: 'SYSTEM', label: 'SYSTEM', icon: 'dns' }
];

const LOG_ROLES = [
  { id: 'ALL', label: 'All Roles', icon: 'groups' },
  { id: 'ADMIN', label: 'ADMIN', icon: 'shield_person' },
  { id: 'NGO', label: 'NGO', icon: 'domain' },
  { id: 'DONOR', label: 'DONOR', icon: 'person' },
  { id: 'SYSTEM', label: 'SYSTEM', icon: 'memory' }
];

function resolveRecordDate(item) {
  const raw = item?.createdAt || item?.Created_At || item?.timestamp || item?.Timestamp || item?.Payment_Date;
  if (!raw) return null;
  const d = new Date(raw);
  return isNaN(d.getTime()) ? null : d;
}

function inferCampaignCategory(item, campaigns = []) {
  const camp = (campaigns || []).find((c) => String(c.id) === String(item.campaignId || item.Campaign_ID));
  if (camp?.category === 'CD' || camp?.category === 'DR') return camp.category;
  const title = String(item.campaignTitle || item.Campaign_Title || camp?.title || '');
  return /charity|charitable|school|orphan|outreach|scholarship|feeding|community|blood|medical|livelihood/i.test(title)
    ? 'CD'
    : 'DR';
}

export default function FilterableExportModal(props) {
  if (!props.isOpen) return null;
  return <FilterableExportModalInner {...props} />;
}

function FilterableExportModalInner({
  onClose,
  role = 'donor', // 'donor' | 'ngo' | 'admin_ledger' | 'admin_logs'
  title = 'Export Report',
  subtitle = 'Filter records and choose your preferred output format',
  records = [],
  campaigns = [],
  meta = {},
  initialFilters = {},
  onExported
}) {
  const [openedAt] = useState(() => Date.now());
  const [dateRange, setDateRange] = useState(initialFilters.dateRange || 'all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [channel, setChannel] = useState(initialFilters.channel || 'ALL');
  const [category, setCategory] = useState(initialFilters.category || 'ALL');
  const [campaignId, setCampaignId] = useState(initialFilters.campaignId || 'ALL');
  const [statusFilter, setStatusFilter] = useState(initialFilters.status || 'ALL');
  const [logCategory, setLogCategory] = useState(initialFilters.logCategory || 'ALL');
  const [logRole, setLogRole] = useState(initialFilters.logRole || 'ALL');
  const [search, setSearch] = useState(initialFilters.search || '');
  const [selectedFormat, setSelectedFormat] = useState('xlsx');

  // Escape key & scroll lock
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const isLogs = role === 'admin_logs';
  const totalCount = (records || []).length;

  // Unique campaign options present in the dataset
  const campaignOptions = useMemo(() => {
    if (isLogs) return [];
    const map = new Map();
    (campaigns || []).forEach((c) => {
      if (!c?.id) return;
      const org = c.orgName || c.org_name || '';
      const loc = c.locationMunicipality || c.locationCity || c.locationProvince || '';
      const subParts = [`#${c.id}`, org, loc].filter(Boolean);
      const badge = c.isActive === false ? 'Closed' : (c.category === 'CD' ? 'Charity' : 'Relief');
      map.set(String(c.id), {
        id: String(c.id),
        label: c.title || `Campaign #${c.id}`,
        sub: subParts.join(' · '),
        badge,
        icon: c.category === 'CD' ? 'volunteer_activism' : 'campaign'
      });
    });
    (records || []).forEach((r) => {
      const cid = r.campaignId || r.Campaign_ID;
      const ctitle = r.campaignTitle || r.Campaign_Title;
      if (cid && !map.has(String(cid))) {
        map.set(String(cid), {
          id: String(cid),
          label: ctitle || `Campaign #${cid}`,
          sub: `#${cid}${r.orgName ? ` · ${r.orgName}` : ''}`,
          icon: 'campaign'
        });
      } else if (!cid && ctitle && !map.has(ctitle)) {
        map.set(ctitle, {
          id: ctitle,
          label: ctitle,
          sub: r.orgName || '',
          icon: 'campaign'
        });
      }
    });
    return Array.from(map.values());
  }, [isLogs, campaigns, records]);

  const campaignSelectOptions = useMemo(() => ([
    {
      id: 'ALL',
      label: `All Campaigns (${campaignOptions.length})`,
      sub: 'Include records across every campaign',
      icon: 'apps'
    },
    ...campaignOptions
  ]), [campaignOptions]);

  // Live filtered dataset
  const filteredRecords = useMemo(() => {
    const now = openedAt;
    const startOfToday = new Date(openedAt);
    startOfToday.setHours(0, 0, 0, 0);
    const startOfYear = new Date(new Date(openedAt).getFullYear(), 0, 1).getTime();
    const fromMs = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null;
    const toMs = dateTo ? new Date(`${dateTo}T23:59:59.999`).getTime() : null;
    const q = search.trim().toLowerCase();

    return (records || []).filter((item) => {
      if (dateRange !== 'all') {
        const dt = resolveRecordDate(item);
        if (!dt) return false;
        const ts = dt.getTime();
        if (dateRange === 'today' && ts < startOfToday.getTime()) return false;
        if (dateRange === '7d' && now - ts > 7 * 24 * 60 * 60 * 1000) return false;
        if (dateRange === '30d' && now - ts > 30 * 24 * 60 * 60 * 1000) return false;
        if (dateRange === 'year' && ts < startOfYear) return false;
        if (dateRange === 'custom') {
          if (fromMs && ts < fromMs) return false;
          if (toMs && ts > toMs) return false;
        }
      }

      if (isLogs) {
        if (logCategory !== 'ALL' && String(item.category || '').toUpperCase() !== logCategory) return false;
        if (logRole !== 'ALL' && String(item.role || '').toUpperCase() !== logRole) return false;
        if (q) {
          const hay = [
            item.activity,
            item.action,
            item.userName,
            item.actor,
            item.userEmail,
            item.target,
            item.category,
            item.role
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      }

      if (channel !== 'ALL') {
        const rail = normalizePaymentRail(item.rail || item.paymentMethod || item.Payment_Method).toUpperCase();
        if (channel === 'GCASH' && !rail.includes('GCASH')) return false;
        if (channel === 'MAYA' && !rail.includes('MAYA')) return false;
        if (channel === 'BANK_CARD' && !rail.includes('BANK') && !rail.includes('CARD')) return false;
      }

      if (category !== 'ALL') {
        if (inferCampaignCategory(item, campaigns) !== category) return false;
      }

      if (campaignId !== 'ALL') {
        const cid = String(item.campaignId || item.Campaign_ID || item.Campaign_Title || item.campaignTitle || '');
        const ctitle = String(item.Campaign_Title || item.campaignTitle || '');
        if (cid !== campaignId && ctitle !== campaignId) return false;
      }

      if (role === 'admin_ledger' && statusFilter !== 'ALL') {
        const st = String(item.status || '').toLowerCase();
        const isVer = st.includes('verified') || st.includes('approved') || item.isNotarized;
        if (statusFilter === 'VERIFIED' && !isVer) return false;
        if (statusFilter === 'PENDING' && isVer) return false;
      }

      if (q) {
        const campObj = (campaigns || []).find((c) => String(c.id) === String(item.campaignId || item.Campaign_ID));
        const hay = [
          item.campaignTitle,
          item.Campaign_Title,
          campObj?.title,
          item.orgName,
          campObj?.orgName,
          item.donorName,
          item.Donor_Name,
          item.donorEmail,
          item.Donor_Email,
          item.txHash,
          item.refCode,
          item.paymentMethod,
          item.rail
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [records, campaigns, isLogs, role, openedAt, dateRange, dateFrom, dateTo, channel, category, campaignId, statusFilter, logCategory, logRole, search]);

  const totalPhp = useMemo(() => {
    if (isLogs) return 0;
    return filteredRecords.reduce((sum, r) => sum + resolveDonationPhp(r), 0);
  }, [filteredRecords, isLogs]);

  const activeFilterCount = useMemo(() => {
    let n = 0;
    if (dateRange !== 'all') n += 1;
    if (isLogs) {
      if (logCategory !== 'ALL') n += 1;
      if (logRole !== 'ALL') n += 1;
    } else {
      if (channel !== 'ALL') n += 1;
      if (category !== 'ALL') n += 1;
      if (campaignId !== 'ALL') n += 1;
      if (role === 'admin_ledger' && statusFilter !== 'ALL') n += 1;
    }
    if (search.trim()) n += 1;
    return n;
  }, [dateRange, isLogs, logCategory, logRole, channel, category, campaignId, role, statusFilter, search]);

  const filterSummary = useMemo(() => {
    const parts = [];
    const drObj = DATE_RANGES.find((d) => d.id === dateRange);
    if (dateRange === 'custom' && (dateFrom || dateTo)) {
      parts.push(`${dateFrom || 'Start'} to ${dateTo || 'Now'}`);
    } else if (drObj) {
      parts.push(drObj.label);
    }
    if (isLogs) {
      if (logCategory !== 'ALL') parts.push(`Category: ${logCategory}`);
      if (logRole !== 'ALL') parts.push(`Role: ${logRole}`);
    } else {
      if (channel !== 'ALL') {
        const ch = CHANNELS.find((c) => c.id === channel);
        if (ch) parts.push(`Channel: ${ch.label}`);
      }
      if (category !== 'ALL') {
        parts.push(category === 'CD' ? 'Charitable Aid' : 'Disaster Relief');
      }
      if (campaignId !== 'ALL') {
        const co = campaignOptions.find((c) => c.id === campaignId);
        if (co) parts.push(`Campaign: ${co.label.slice(0, 32)}`);
      }
      if (role === 'admin_ledger' && statusFilter !== 'ALL') {
        parts.push(`Status: ${statusFilter}`);
      }
    }
    if (search.trim()) parts.push(`Search: "${search.trim()}"`);
    return parts.join(' · ') || 'All Records';
  }, [dateRange, dateFrom, dateTo, isLogs, logCategory, logRole, channel, category, campaignId, campaignOptions, role, statusFilter, search]);

  const fileStem = useMemo(() => buildExportFileStem(
    role === 'donor'
      ? ['Donor', 'Receipts', meta.donorName && meta.donorName !== 'Verified Donor' ? meta.donorName : '']
      : role === 'ngo'
        ? ['NGO', 'Ledger', meta.orgName || 'NGO']
        : role === 'admin_ledger'
          ? ['Admin', 'Financial', 'Ledger']
          : ['Activity', 'Logs'],
    filterSummary
  ), [role, meta.donorName, meta.orgName, filterSummary]);

  const coveragePct = totalCount > 0 ? Math.round((filteredRecords.length / totalCount) * 100) : 0;
  const isEmpty = filteredRecords.length === 0;

  const formatOptions = useMemo(() => ([
    {
      id: 'xlsx',
      ext: '.xlsx',
      name: 'Excel Workbook',
      desc: isLogs ? 'Summary + Activity Logs (2 sheets)' : 'Summary, Ledger & Campaigns (3 sheets)',
      icon: 'table_view',
      tone: 'xlsx',
      cta: 'Export Excel (.xlsx)',
      ctaIcon: 'download'
    },
    {
      id: 'csv',
      ext: '.csv',
      name: 'CSV Spreadsheet',
      desc: 'Clean, column-aligned UTF-8 table',
      icon: 'description',
      tone: 'csv',
      cta: 'Export CSV (.csv)',
      ctaIcon: 'download'
    },
    {
      id: 'pdf',
      ext: '.pdf',
      name: 'Printable PDF',
      desc: 'Formatted A4 executive statement',
      icon: 'picture_as_pdf',
      tone: 'pdf',
      cta: 'Open Printable PDF',
      ctaIcon: 'print'
    }
  ]), [isLogs]);

  const activeFormatObj = formatOptions.find((f) => f.id === selectedFormat) || formatOptions[0];

  const handleReset = () => {
    setDateRange('all');
    setDateFrom('');
    setDateTo('');
    setChannel('ALL');
    setCategory('ALL');
    setCampaignId('ALL');
    setStatusFilter('ALL');
    setLogCategory('ALL');
    setLogRole('ALL');
    setSearch('');
  };

  const runExport = (format = selectedFormat) => {
    if (filteredRecords.length === 0) return;
    if (role === 'donor') {
      const payload = {
        donorName: meta.donorName || 'Verified Donor',
        donorEmail: meta.donorEmail || '',
        donations: filteredRecords,
        campaigns,
        filterSummary
      };
      if (format === 'xlsx') {
        const f = exportDonorReportExcel(payload);
        onExported?.(`Exported ${filteredRecords.length} receipt(s) to "${f}".`, 'Excel Report Ready');
      } else if (format === 'csv') {
        const f = exportDonorReportCsv(payload);
        onExported?.(`Exported ${filteredRecords.length} receipt(s) to "${f}".`, 'CSV Report Ready');
      } else {
        exportDonorPrintableReport(payload);
        onExported?.(`Opened clean A4 PDF report (${filteredRecords.length} receipt(s)).`, 'PDF Report Ready');
      }
    } else if (role === 'ngo') {
      const payload = {
        orgName: meta.orgName || 'Verified NGO',
        donations: filteredRecords,
        campaigns,
        filterSummary
      };
      if (format === 'xlsx') {
        const f = exportNgoLedgerExcel(payload);
        onExported?.(`Exported ${filteredRecords.length} ledger record(s) to "${f}".`, 'Excel Report Ready');
      } else if (format === 'csv') {
        const f = exportNgoLedgerCsv(payload);
        onExported?.(`Exported ${filteredRecords.length} ledger record(s) to "${f}".`, 'CSV Report Ready');
      } else {
        exportNgoAuditPdf(payload);
        onExported?.(`Opened clean A4 NGO Audit PDF (${filteredRecords.length} record(s)).`, 'Audit PDF Ready');
      }
    } else if (role === 'admin_ledger') {
      if (format === 'xlsx') {
        const f = exportAdminFinancialLedgerExcel(filteredRecords, filterSummary);
        onExported?.(`Exported ${filteredRecords.length} ledger record(s) to "${f}".`, 'Excel Report Ready');
      } else if (format === 'csv') {
        const f = exportAdminFinancialLedgerCsv(filteredRecords, filterSummary);
        onExported?.(`Exported ${filteredRecords.length} ledger record(s) to "${f}".`, 'CSV Report Ready');
      } else {
        exportAdminFinancialLedgerPdf(filteredRecords, filterSummary);
        onExported?.(`Opened clean A4 Admin Financial Ledger PDF (${filteredRecords.length} record(s)).`, 'PDF Report Ready');
      }
    } else if (role === 'admin_logs') {
      if (format === 'xlsx') {
        const f = exportAdminActivityLogsExcel(filteredRecords, filterSummary);
        onExported?.(`Exported ${filteredRecords.length} activity log(s) to "${f}".`, 'Excel Audit Ready');
      } else if (format === 'csv') {
        const f = exportAdminActivityLogsCsv(filteredRecords, filterSummary);
        onExported?.(`Exported ${filteredRecords.length} activity log(s) to "${f}".`, 'CSV Audit Ready');
      } else {
        exportAdminActivityLogsPdf(filteredRecords, filterSummary);
        onExported?.(`Opened clean A4 Activity Logs PDF (${filteredRecords.length} log(s)).`, 'Audit PDF Ready');
      }
    }
    onClose?.();
  };

  return createPortal(
    <div className="fem-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div className="fem-dialog fade-in" onClick={(e) => e.stopPropagation()}>
        {/* Fixed Slim Top Utility Header */}
        <div className="fem-head">
          <div className="fem-head-left">
            <div className="fem-icon-badge" aria-hidden="true">
              <span className="material-symbols-outlined">tune</span>
            </div>
            <div className="fem-title-group">
              <h3 className="fem-title">{title}</h3>
              <div className="fem-sub">{subtitle}</div>
            </div>
          </div>
          <div className="fem-head-right">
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
              className="fem-close"
              onClick={onClose}
              aria-label="Close export modal"
              title="Close (Esc)"
            >
              <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>close</span>
            </button>
          </div>
        </div>

        {/* 2-Pane Split Body */}
        <div className="fem-split">
          {/* Left Pane: Filters */}
          <div className="fem-filters-pane">
            {/* Reporting Period */}
            <div className="fem-field-group">
              <div className="fem-field-head">
                <span className="fem-field-label">Reporting period</span>
                {activeFilterCount > 0 && (
                  <button type="button" className="fem-reset-link" onClick={handleReset}>
                    Reset filters ({activeFilterCount})
                  </button>
                )}
              </div>
              <div className="fem-period-grid">
                {DATE_RANGES.map((dr) => (
                  <button
                    key={dr.id}
                    type="button"
                    className={`fem-seg-btn ${dateRange === dr.id ? 'active' : ''}`}
                    onClick={() => setDateRange(dr.id)}
                  >
                    {dr.label}
                  </button>
                ))}
              </div>
              {dateRange === 'custom' && (
                <div className="fem-grid-2 fem-date-row">
                  <div>
                    <span className="fem-micro-label">From Date</span>
                    <input
                      type="date"
                      className="fem-input"
                      value={dateFrom}
                      onChange={(e) => setDateFrom(e.target.value)}
                    />
                  </div>
                  <div>
                    <span className="fem-micro-label">To Date</span>
                    <input
                      type="date"
                      className="fem-input"
                      value={dateTo}
                      onChange={(e) => setDateTo(e.target.value)}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Role-Specific Filters */}
            {!isLogs ? (
              <>
                <div className="fem-field-group">
                  <div className="fem-field-head">
                    <span className="fem-field-label">Payment channel</span>
                  </div>
                  <div className="fem-channel-bar">
                    {CHANNELS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        className={`fem-seg-btn ${channel === c.id ? 'active' : ''}`}
                        onClick={() => setChannel(c.id)}
                      >
                        {c.dot && (
                          <span
                            className="fem-channel-dot"
                            style={{ backgroundColor: c.dot }}
                            aria-hidden="true"
                          />
                        )}
                        <span>{c.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="fem-grid-2">
                  <div className="fem-field-group">
                    <div className="fem-field-head">
                      <span className="fem-field-label">Campaign category</span>
                    </div>
                    <GeistSelect
                      value={category}
                      onChange={setCategory}
                      options={CATEGORIES}
                      activeHighlight={category !== 'ALL'}
                    />
                  </div>

                  {role === 'admin_ledger' ? (
                    <div className="fem-field-group">
                      <div className="fem-field-head">
                        <span className="fem-field-label">Verification Status</span>
                      </div>
                      <GeistSelect
                        value={statusFilter}
                        onChange={setStatusFilter}
                        options={STATUSES}
                        activeHighlight={statusFilter !== 'ALL'}
                        alignRight
                      />
                    </div>
                  ) : (
                    <div className="fem-field-group">
                      <div className="fem-field-head">
                        <span className="fem-field-label">Campaign</span>
                      </div>
                      <GeistSelect
                        value={campaignId}
                        onChange={setCampaignId}
                        options={campaignSelectOptions}
                        searchable={campaignOptions.length > 5}
                        searchPlaceholder="Search campaigns by title, ID, or NGO..."
                        emptyText="No campaigns match your search"
                        activeHighlight={campaignId !== 'ALL'}
                        alignRight
                      />
                    </div>
                  )}
                </div>

                {role === 'admin_ledger' && campaignOptions.length > 0 && (
                  <div className="fem-field-group">
                    <div className="fem-field-head">
                      <span className="fem-field-label">Campaign</span>
                    </div>
                    <GeistSelect
                      value={campaignId}
                      onChange={setCampaignId}
                      options={campaignSelectOptions}
                      searchable={campaignOptions.length > 5}
                      searchPlaceholder="Search campaigns by title, ID, or NGO..."
                      emptyText="No campaigns match your search"
                      activeHighlight={campaignId !== 'ALL'}
                    />
                  </div>
                )}
              </>
            ) : (
              <div className="fem-grid-2">
                <div className="fem-field-group">
                  <div className="fem-field-head">
                    <span className="fem-field-label">Event Category</span>
                  </div>
                  <GeistSelect
                    value={logCategory}
                    onChange={setLogCategory}
                    options={LOG_CATEGORIES}
                    activeHighlight={logCategory !== 'ALL'}
                  />
                </div>
                <div className="fem-field-group">
                  <div className="fem-field-head">
                    <span className="fem-field-label">Actor Role</span>
                  </div>
                  <GeistSelect
                    value={logRole}
                    onChange={setLogRole}
                    options={LOG_ROLES}
                    activeHighlight={logRole !== 'ALL'}
                    alignRight
                  />
                </div>
              </div>
            )}

            {/* Keyword / Search Filter */}
            <div className="fem-field-group">
              <div className="fem-field-head">
                <span className="fem-field-label">{isLogs ? 'Keyword filter' : 'Search filter'}</span>
                <span className="fem-optional-tag">Optional</span>
              </div>
              <div className="fem-search-box">
                <span className="material-symbols-outlined fem-search-ico" aria-hidden="true">search</span>
                <input
                  type="text"
                  className="fem-search-input"
                  placeholder={isLogs ? 'Filter by actor, email, activity, or target...' : 'Filter by campaign, donor, NGO, or hash...'}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                {search && (
                  <button
                    type="button"
                    className="fem-search-clear"
                    onClick={() => setSearch('')}
                    aria-label="Clear search"
                  >
                    <span className="material-symbols-outlined">close</span>
                  </button>
                )}
              </div>
            </div>

            {/* Active Scope Footer inside Left Pane */}
            <div className="fem-scope-strip">
              <span className="fem-scope-k">Scope</span>
              <span className="fem-scope-v" title={filterSummary}>{filterSummary}</span>
            </div>
          </div>

          {/* Right Pane: Recessed Export Summary & Format Rail */}
          <div className="fem-summary-pane">
            <div className="fem-summary-top">
              <div className="fem-summary-head">
                <span className="fem-eyebrow">EXPORT PREVIEW</span>
                <span className={`fem-match-pill ${isEmpty ? 'is-empty' : ''}`}>
                  <span className="fem-match-dot" aria-hidden="true" />
                  {filteredRecords.length} matched
                </span>
              </div>

              {/* Hero Live Preview Card */}
              <div className={`fem-hero-card ${isEmpty ? 'is-empty' : ''}`}>
                <span className="fem-hero-label">
                  {isLogs ? 'Matched audit events' : 'Filtered total volume'}
                </span>
                {isLogs ? (
                  <div className="fem-hero-val">
                    <span>{filteredRecords.length.toLocaleString('en-US')}</span>
                    <span className="fem-hero-unit">of {totalCount.toLocaleString('en-US')} events</span>
                  </div>
                ) : (
                  <div className="fem-hero-val">
                    <span>₱{Math.round(totalPhp).toLocaleString('en-US')}</span>
                    <span className="fem-hero-unit">PHP</span>
                  </div>
                )}

                <div className="fem-hero-meta">
                  <span>
                    {filteredRecords.length} of {totalCount} record{totalCount === 1 ? '' : 's'}
                    {totalCount > 0 ? ` · ${coveragePct}%` : ''}
                  </span>
                  {isEmpty && activeFilterCount > 0 && (
                    <button type="button" className="fem-hero-reset" onClick={handleReset}>
                      Reset filters
                    </button>
                  )}
                </div>

                <div className="fem-coverage-track" aria-hidden="true">
                  <div
                    className="fem-coverage-fill"
                    style={{ width: `${Math.min(100, Math.max(0, coveragePct))}%` }}
                  />
                </div>
              </div>

              {/* Selectable Export Format Stack */}
              <div className="fem-format-section">
                <span className="fem-eyebrow">OUTPUT FORMAT</span>
                <div className="fem-format-stack" role="radiogroup" aria-label="Export format">
                  {formatOptions.map((fmt) => {
                    const active = selectedFormat === fmt.id;
                    return (
                      <button
                        key={fmt.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        className={`fem-format-row ${active ? 'active' : ''}`}
                        onClick={() => setSelectedFormat(fmt.id)}
                        onDoubleClick={() => {
                          setSelectedFormat(fmt.id);
                          runExport(fmt.id);
                        }}
                      >
                        <span className={`fem-format-ico is-${fmt.tone}`} aria-hidden="true">
                          <span className="material-symbols-outlined">{fmt.icon}</span>
                        </span>
                        <span className="fem-format-info">
                          <span className="fem-format-name-row">
                            <span className="fem-format-name">{fmt.name}</span>
                            <span className="fem-format-ext">{fmt.ext}</span>
                          </span>
                          <span className="fem-format-desc">{fmt.desc}</span>
                        </span>
                        <span className="fem-format-radio" aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Bottom Dock: Live Filename Preview + Unclipped Actions */}
            <div className="fem-action-dock">
              <div className="fem-file-preview" title={`${fileStem}${activeFormatObj.ext}`}>
                <span className="material-symbols-outlined fem-file-ico" aria-hidden="true">draft</span>
                <span className="fem-file-name">{fileStem}{activeFormatObj.ext}</span>
              </div>

              <div className="fem-action-row">
                <button type="button" className="fem-btn-cancel" onClick={onClose}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="fem-btn-export"
                  disabled={isEmpty}
                  onClick={() => runExport(selectedFormat)}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>
                    {isEmpty ? 'block' : activeFormatObj.ctaIcon}
                  </span>
                  <span>{isEmpty ? 'No matching records' : activeFormatObj.cta}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
