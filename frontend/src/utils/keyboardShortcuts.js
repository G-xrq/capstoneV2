/**
 * Centralized keyboard shortcut utilities & role-aware shortcut registry.
 * Single source of truth shared by App.jsx, Header.jsx, KeyboardShortcutsModal.jsx,
 * and search / modal components across Donor, Organization, and Admin portals.
 */

export const isMacPlatform = () => {
  if (typeof navigator === 'undefined') return false;
  const platform = navigator.userAgentData?.platform || navigator.platform || navigator.userAgent || '';
  return /mac|iphone|ipad|ipod/i.test(platform);
};

export const getModKeyLabel = () => (isMacPlatform() ? '⌘' : 'Ctrl');

export const getSearchShortcutLabel = () => (isMacPlatform() ? '⌘K' : 'Ctrl K');

export const isEditableTarget = (target) => {
  if (!target || typeof target !== 'object') return false;
  const tag = (target.tagName || '').toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  if (typeof target.closest === 'function') {
    return Boolean(target.closest('input, textarea, select, [contenteditable="true"], .ProseMirror'));
  }
  return false;
};

const OPEN_OVERLAY_SELECTORS = [
  '.vs-modal-backdrop',
  '.bbdrts-edit-profile-backdrop',
  '.bbdrts-cropper-backdrop',
  '.kb-shortcuts-backdrop',
  '.onboarding-overlay',
  '.bbdrts-modal-overlay',
  '.modal-overlay',
  '.vercel-ngo-modal',
  '.confirm-modal-backdrop',
  '.fdm-overlay',
  '.fem-backdrop',
  '.dpm-overlay',
  '.oav-backdrop',
  '.ltm-overlay',
  '.gt-overlay',
  '[role="dialog"][aria-modal="true"]'
].join(', ');

export const hasOpenModalOverlay = () => {
  if (typeof document === 'undefined') return false;
  const nodes = document.querySelectorAll(OPEN_OVERLAY_SELECTORS);
  for (const el of nodes) {
    if (el && el.offsetParent !== null) return true;
    if (el && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden') {
      return true;
    }
  }
  return false;
};

/**
 * Finds and focuses the best visible search input on the active screen.
 * Returns true if a search input was focused.
 */
export const focusActiveSearchInput = () => {
  if (typeof document === 'undefined') return false;

  const isVisible = (el) => {
    if (!el || el.disabled || el.readOnly) return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 10 && rect.height > 10;
  };

  // Priority 1: Explicitly tagged search bars on the active view
  const tagged = Array.from(document.querySelectorAll('input[data-shortcut-search="true"]')).filter(isVisible);
  // Priority 2: Standard search inputs inside main content
  const searchCandidates = tagged.length
    ? tagged
    : Array.from(
        document.querySelectorAll(
          'main input[type="search"], main input[placeholder*="Search" i], main input[placeholder*="Filter" i], .admin-main input[type="text"], .donor-main input[type="text"], .org-main input[type="text"], input[type="search"]'
        )
      ).filter(isVisible);

  const target = searchCandidates[0];
  if (!target) return false;

  target.scrollIntoView({ behavior: 'smooth', block: 'center' });
  target.focus({ preventScroll: true });
  if (typeof target.select === 'function') {
    target.select();
  }
  return true;
};

export const normalizePortalRole = (role) => {
  const raw = String(role || 'donor').toLowerCase();
  if (raw === 'admin' || raw === 'super_admin' || raw === 'superadmin') return 'admin';
  if (raw === 'organization' || raw === 'ngo' || raw === 'org') return 'organization';
  return 'donor';
};

/**
 * Role-specific `G` + <key> navigation chords.
 * Each item maps directly to `bbdrts_navigate_tab` targets supported by the role's view.
 */
export const getNavigationChordsForRole = (role) => {
  const norm = normalizePortalRole(role);

  if (norm === 'admin') {
    return [
      { key: 'h', label: 'Dashboard Overview', tab: 'dashboard' },
      { key: 'a', label: 'Analytics & Reports', tab: 'analytics' },
      { key: 'c', label: 'Campaigns Registry', tab: 'campaigns' },
      { key: 'r', label: 'Relief Radar', tab: 'radar' },
      { key: 'o', label: 'NGO Governance & Approvals', tab: 'ngo-governance' },
      { key: 'u', label: 'Donor Accounts', tab: 'donors' },
      { key: 'f', label: 'Financial Ledger', tab: 'finance' },
      { key: 'm', label: 'Live Users & Audit Logs', tab: 'monitoring' },
      { key: 's', label: 'Profile & Settings', tab: 'settings' }
    ];
  }

  if (norm === 'organization') {
    return [
      { key: 'h', label: 'Dashboard Overview', tab: 'dashboard' },
      { key: 'c', label: 'My Campaigns', tab: 'my-campaigns' },
      { key: 'n', label: 'Deploy New Campaign', tab: 'create' },
      { key: 'l', label: 'Donation Ledger', tab: 'ledger' },
      { key: 'e', label: 'Explore All Campaigns', tab: 'all-campaigns' },
      { key: 'r', label: 'Relief Radar', tab: 'radar-heatmap' },
      { key: 'k', label: 'SEC Accreditation', tab: 'sec-kyc' },
      { key: 's', label: 'Profile & Settings', tab: 'settings' }
    ];
  }

  // Donor
  return [
    { key: 'h', label: 'Dashboard Overview', tab: 'dashboard' },
    { key: 'e', label: 'Explore Campaigns', tab: 'campaigns' },
    { key: 'r', label: 'Relief Radar', tab: 'radar-heatmap' },
    { key: 'd', label: 'My Donations & Receipts', tab: 'my-donations' },
    { key: 's', label: 'Profile & Settings', tab: 'settings' }
  ];
};
