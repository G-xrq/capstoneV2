import { useEffect } from 'react';

/**
 * Canonical list of full-screen modal & lightbox backdrops across BBDRTS.
 * Whenever any matching element (or any full-viewport fixed portal backdrop) is mounted
 * in the DOM, background page scrolling is locked on both <html> and <body>
 * with automatic scrollbar-width compensation to prevent horizontal layout shift.
 */
const MODAL_BACKDROP_SELECTOR = [
  '.modal-overlay',
  '.ledger-modal-backdrop',
  '.bbdrts-ngo-dir-overlay',
  '.presence-modal-backdrop',
  '.bbdrts-b-modal-overlay',
  '.bbdrts-details-backdrop',
  '.cdm-overlay',
  '.ddm-overlay',
  '.bbdrts-modal-overlay',
  '.bbdrts-modal-backdrop',
  '.bbdrts-settings-modal-overlay',
  '.bbdrts-maint-modal-overlay',
  '.bbdrts-disb-overlay',
  '.donor-upgrade-backdrop',
  '.donor-modal-backdrop',
  '.dic-backdrop',
  '.bbdrts-edit-camp-backdrop',
  '.bbdrts-edit-profile-backdrop',
  '.bbdrts-discard-backdrop',
  '.bbdrts-fbe-overlay',
  '.fem-backdrop',
  '.ftv-hotline-backdrop',
  '.bbdrts-welcome-backdrop',
  '.lbv-backdrop',
  '.ltm-backdrop',
  '.ngp-backdrop',
  '.bbdrts-notif-modal-backdrop',
  '.avm-backdrop',
  '.onboarding-backdrop',
  '.onboarding-overlay',
  '.ppm-overlay',
  '.vercel-modal-backdrop',
  '.vercel-legal-backdrop',
  '.modal-backdrop-auth',
  '.vs-modal-backdrop',
  '.adp-modal-backdrop',
  '.fdm-backdrop',
  '.sqm-backdrop',
  '.sim-phone-overlay',
  '.rcp-modal-backdrop',
  '.ngo-dossier-backdrop',
  '.disaster-lightbox-backdrop',
  '.evlb-backdrop',
  '.kb-shortcuts-backdrop',
  '.bbdrts-proof-zoom-overlay',
  '.bbdrts-disb-preview-overlay',
  '.bbdrts-cropper-overlay',
  '.bbdrts-cropper-backdrop',
  '.fdm-lightbox-backdrop'
].join(', ');

/**
 * Non-modal floating overlays that must NEVER lock background scrolling
 * (dropdown menus, tooltips, toasts, magnifiers, Driver.js guided tours).
 */
const IGNORED_OVERLAY_SELECTOR = [
  '#root',
  '.bbdrts-notif-dropdown-backdrop',
  '.gs-dd-popover',
  '.epm2-combo-menu',
  '.donor-badge-tooltip-overlay',
  '.ntb-popover',
  '.toast-container',
  '.bbdrts-toast-container',
  '.auth-floating-error',
  '.optical-magnifier-overlay',
  '.driver-overlay',
  '.driver-popover',
  '[data-scroll-lock-ignore]'
].join(', ');

function isElementRendered(el) {
  if (!el || el.nodeType !== 1) return false;
  if (el.hidden) return false;
  const style = window.getComputedStyle(el);
  // IMPORTANT: Do NOT reject opacity === '0' here — almost every modal mounts with a
  // CSS fade-in keyframe (`from { opacity: 0; } to { opacity: 1; }`), so at t=0ms its
  // computed opacity is 0 even though the modal is open and active.
  if (style.display === 'none' || style.visibility === 'hidden') {
    return false;
  }
  return true;
}

function isFullViewportFixedOverlay(el) {
  if (!el || el.nodeType !== 1) return false;
  if (el.hidden || el.matches(IGNORED_OVERLAY_SELECTOR)) return false;
  const style = window.getComputedStyle(el);
  if (style.position !== 'fixed') return false;
  if (style.display === 'none' || style.visibility === 'hidden') return false;
  if (style.pointerEvents === 'none') return false;
  const rect = el.getBoundingClientRect();
  return rect.width >= window.innerWidth * 0.85 && rect.height >= window.innerHeight * 0.85;
}

function findActiveModalBackdrops() {
  if (typeof document === 'undefined' || !document.body) return [];
  const active = [];

  // 1. Check all known modal backdrops anywhere in the document (portals + in-tree modals)
  const matched = document.querySelectorAll(MODAL_BACKDROP_SELECTOR);
  for (let i = 0; i < matched.length; i += 1) {
    if (isElementRendered(matched[i])) active.push(matched[i]);
  }

  // 2. Fallback: catch any inline-styled full-viewport fixed portal backdrop on document.body
  const bodyChildren = document.body.children;
  for (let i = 0; i < bodyChildren.length; i += 1) {
    const child = bodyChildren[i];
    if (!active.includes(child) && isFullViewportFixedOverlay(child)) {
      active.push(child);
    }
  }

  return active;
}

function hasScrollableAncestorBeforeBackdrop(target, backdrop) {
  let node = target;
  while (node && node !== backdrop && node !== document.body && node !== document.documentElement) {
    if (node.nodeType === 1) {
      const style = window.getComputedStyle(node);
      const oy = style.overflowY;
      const ox = style.overflowX;
      const canScrollY = (oy === 'auto' || oy === 'scroll' || oy === 'overlay') && node.scrollHeight > node.clientHeight + 1;
      const canScrollX = (ox === 'auto' || ox === 'scroll' || ox === 'overlay') && node.scrollWidth > node.clientWidth + 1;
      if (canScrollY || canScrollX) return true;
    }
    node = node.parentNode;
  }
  return false;
}

const LOCK_CLASS = 'bbdrts-modal-scroll-locked';

/**
 * Automatically locks background page scrolling whenever ANY modal or lightbox is open,
 * prevents wheel/touch scrolling on the backdrop outside modal cards, and restores
 * scrolling cleanly once the last modal closes.
 */
export function useGlobalModalScrollLock() {
  useEffect(() => {
    if (typeof document === 'undefined' || !document.body) return undefined;

    let isLocked = false;
    let rafId = null;

    const applyLockState = () => {
      rafId = null;
      const activeBackdrops = findActiveModalBackdrops();
      const shouldLock = activeBackdrops.length > 0;

      if (shouldLock && !isLocked) {
        const sbw = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
        if (sbw > 0 && sbw <= 32) {
          document.documentElement.style.setProperty('--bbdrts-scrollbar-comp', `${sbw}px`);
        } else {
          document.documentElement.style.removeProperty('--bbdrts-scrollbar-comp');
        }
        document.documentElement.classList.add(LOCK_CLASS);
        document.body.classList.add(LOCK_CLASS);
        isLocked = true;
      } else if (!shouldLock && isLocked) {
        document.documentElement.classList.remove(LOCK_CLASS);
        document.body.classList.remove(LOCK_CLASS);
        document.documentElement.style.removeProperty('--bbdrts-scrollbar-comp');
        isLocked = false;
      }
    };

    const scheduleCheck = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(applyLockState);
    };

    // Guard wheel & touchmove when cursor/finger is directly on the backdrop outside a scrollable card body
    const handleBackdropScrollAttempt = (e) => {
      if (!isLocked) return;
      const target = e.target;
      if (!target || target.nodeType !== 1) return;

      // Allow scrolling inside portaled dropdown popovers (e.g. GeistSelect, EditProfileModal comboboxes)
      if (target.closest('.gs-dd-popover, .epm2-combo-menu, [role="listbox"], .leaflet-container, [data-scroll-lock-ignore]')) return;

      const activeBackdrops = findActiveModalBackdrops();
      if (activeBackdrops.length === 0) return;

      // Find the backdrop containing this event target (if any)
      const containingBackdrop = activeBackdrops.find((b) => b === target || b.contains(target));

      // Handle modals whose dialog card is rendered as a sibling of its backdrop
      // (e.g. LiveTrackerModal: .ltm-root > .ltm-backdrop + .ltm-card[role="dialog"])
      if (!containingBackdrop) {
        const siblingDialog = target.closest('[role="dialog"], [role="alertdialog"], .ltm-card');
        if (siblingDialog) {
          if (e.type === 'touchmove') return;
          if (!hasScrollableAncestorBeforeBackdrop(target, siblingDialog)) {
            const dStyle = window.getComputedStyle(siblingDialog);
            const dialogScrollable =
              (dStyle.overflowY === 'auto' || dStyle.overflowY === 'scroll') &&
              siblingDialog.scrollHeight > siblingDialog.clientHeight + 2;
            if (!dialogScrollable) {
              e.preventDefault();
            }
          }
          return;
        }
        e.preventDefault();
        return;
      }

      if (target === containingBackdrop) {
        // Only allow backdrop itself to scroll if it is intentionally a scrollable outer wrapper AND taller than viewport
        const bStyle = window.getComputedStyle(containingBackdrop);
        const backdropScrollable =
          (bStyle.overflowY === 'auto' || bStyle.overflowY === 'scroll') &&
          containingBackdrop.scrollHeight > containingBackdrop.clientHeight + 2;
        if (!backdropScrollable) {
          e.preventDefault();
        }
        return;
      }

      // On touchscreens, never intercept touchmove inside modal cards (preserves sliders, croppers & drags)
      if (e.type === 'touchmove') return;

      // Cursor is on non-scrollable chrome inside the modal (e.g. modal header/footer):
      // prevent wheel from bubbling to background if no scrollable ancestor exists
      if (!hasScrollableAncestorBeforeBackdrop(target, containingBackdrop)) {
        const bStyle = window.getComputedStyle(containingBackdrop);
        const backdropScrollable =
          (bStyle.overflowY === 'auto' || bStyle.overflowY === 'scroll') &&
          containingBackdrop.scrollHeight > containingBackdrop.clientHeight + 2;
        if (!backdropScrollable) {
          e.preventDefault();
        }
      }
    };

    // Initial check in case a modal is already mounted on first render
    applyLockState();

    const observer = new MutationObserver(scheduleCheck);
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    window.addEventListener('resize', scheduleCheck, { passive: true });
    document.addEventListener('wheel', handleBackdropScrollAttempt, { passive: false, capture: true });
    document.addEventListener('touchmove', handleBackdropScrollAttempt, { passive: false, capture: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', scheduleCheck);
      document.removeEventListener('wheel', handleBackdropScrollAttempt, { capture: true });
      document.removeEventListener('touchmove', handleBackdropScrollAttempt, { capture: true });
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      document.documentElement.classList.remove(LOCK_CLASS);
      document.body.classList.remove(LOCK_CLASS);
      document.documentElement.style.removeProperty('--bbdrts-scrollbar-comp');
    };
  }, []);
}
