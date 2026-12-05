import { useEffect } from 'react';

/**
 * Canonical list of full-screen modal & lightbox backdrops across BBDRTS.
 * Whenever any matching element (or any full-viewport fixed portal backdrop) is mounted
 * and visible in the DOM, background page scrolling is locked on both <html> and <body>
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
  '.ppm-overlay',
  '.vercel-modal-backdrop',
  '.vercel-legal-backdrop',
  '.modal-backdrop-auth',
  '.adp-modal-backdrop',
  '.fdm-backdrop',
  '.sqm-backdrop',
  '.sim-phone-overlay',
  '.rcp-modal-backdrop',
  '.ngo-dossier-backdrop',
  '.disaster-lightbox-backdrop',
  '.bbdrts-proof-zoom-overlay',
  '.bbdrts-disb-preview-overlay',
  '.bbdrts-cropper-overlay',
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

function isElementVisible(el) {
  if (!el || el.nodeType !== 1) return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
    return false;
  }
  return true;
}

function isFullViewportFixedOverlay(el) {
  if (!el || el.nodeType !== 1) return false;
  if (el.matches(IGNORED_OVERLAY_SELECTOR)) return false;
  const style = window.getComputedStyle(el);
  if (style.position !== 'fixed') return false;
  if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false;
  if (style.pointerEvents === 'none') return false;
  const rect = el.getBoundingClientRect();
  return rect.width >= window.innerWidth * 0.85 && rect.height >= window.innerHeight * 0.85;
}

function hasActiveModalInDom() {
  if (typeof document === 'undefined' || !document.body) return false;

  // 1. Check all known modal backdrops anywhere in the document (portals + in-tree modals)
  const matched = document.querySelectorAll(MODAL_BACKDROP_SELECTOR);
  for (let i = 0; i < matched.length; i += 1) {
    if (isElementVisible(matched[i])) return true;
  }

  // 2. Fallback: catch any inline-styled full-viewport fixed portal backdrop on document.body
  const bodyChildren = document.body.children;
  for (let i = 0; i < bodyChildren.length; i += 1) {
    const child = bodyChildren[i];
    if (isFullViewportFixedOverlay(child)) return true;
  }

  return false;
}

const LOCK_CLASS = 'bbdrts-modal-scroll-locked';

/**
 * Automatically locks background page scrolling whenever ANY modal or lightbox is open,
 * and restores scrolling cleanly once the last modal closes.
 */
export function useGlobalModalScrollLock() {
  useEffect(() => {
    if (typeof document === 'undefined' || !document.body) return undefined;

    let isLocked = false;
    let rafId = null;

    const applyLockState = () => {
      rafId = null;
      const shouldLock = hasActiveModalInDom();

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

    // Initial check in case a modal is already mounted on first render
    applyLockState();

    const observer = new MutationObserver(scheduleCheck);
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    window.addEventListener('resize', scheduleCheck, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', scheduleCheck);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      document.documentElement.classList.remove(LOCK_CLASS);
      document.body.classList.remove(LOCK_CLASS);
      document.documentElement.style.removeProperty('--bbdrts-scrollbar-comp');
    };
  }, []);
}
