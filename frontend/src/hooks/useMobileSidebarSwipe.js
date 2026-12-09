import { useEffect, useRef } from 'react';

const MOBILE_MAX_WIDTH = 768;
const EDGE_ONLY_ZONE_PX = 26;
const OPEN_START_MAX_RATIO = 0.75;
const LOCK_THRESHOLD_PX = 12;
const OPEN_COMMIT_PX = 54;
const CLOSE_COMMIT_PX = 46;
const FLICK_MIN_PX = 28;
const FLICK_VELOCITY = 0.35; // px per ms

const INTERACTIVE_BLOCK_SELECTOR = [
  'input',
  'textarea',
  'select',
  '[contenteditable="true"]',
  '[role="slider"]',
  '[role="dialog"]',
  '[aria-modal="true"]',
  '.modal-overlay',
  '.modal-backdrop',
  '.campaign-modal',
  '.relief-ai-panel',
  '.driver-popover',
  '.driver-overlay'
].join(', ');

function hasHorizontalScrollAncestor(target) {
  let el = target instanceof Element ? target : null;
  while (el && el !== document.body && el !== document.documentElement) {
    if (el.scrollWidth > el.clientWidth + 4) {
      const style = window.getComputedStyle(el);
      const ox = style.overflowX;
      if (ox === 'auto' || ox === 'scroll') {
        return true;
      }
    }
    el = el.parentElement;
  }
  return false;
}

/**
 * Enables native-feeling mobile edge/horizontal swipe gestures to open (left -> right)
 * and close (right -> left) the portal off-canvas `.ref-sidebar` drawer.
 */
export function useMobileSidebarSwipe(isOpen, setIsOpen) {
  const isOpenRef = useRef(isOpen);
  const setIsOpenRef = useRef(setIsOpen);

  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  useEffect(() => {
    setIsOpenRef.current = setIsOpen;
  }, [setIsOpen]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    let tracking = false;
    let lockedHorizontal = false;
    let mode = 'open'; // 'open' | 'close'
    let startX = 0;
    let startY = 0;
    let startTime = 0;
    let lastDx = 0;
    let drawerWidth = 264;
    let sidebarEl = null;
    let backdropEl = null;

    const clearInlineDragStyles = () => {
      if (sidebarEl) {
        sidebarEl.style.transition = '';
        sidebarEl.style.transform = '';
        sidebarEl.style.visibility = '';
      }
      if (backdropEl) {
        backdropEl.classList.remove('is-swiping');
        backdropEl.style.opacity = '';
        backdropEl.style.transition = '';
      }
    };

    const resetGesture = () => {
      clearInlineDragStyles();
      tracking = false;
      lockedHorizontal = false;
      lastDx = 0;
      sidebarEl = null;
      backdropEl = null;
    };

    const onTouchStart = (e) => {
      if (window.innerWidth > MOBILE_MAX_WIDTH) return;
      if (!e.touches || e.touches.length !== 1) {
        if (tracking) resetGesture();
        return;
      }

      const touch = e.touches[0];
      const target = e.target instanceof Element ? e.target : null;
      const openNow = Boolean(isOpenRef.current);

      // Ignore swipes starting inside the top 60px navbar
      if (touch.clientY < 60) return;

      // Ignore if guided tour is actively controlling mobile sidebar
      if (document.body.classList.contains('tour-mobile-sidebar-active')) return;

      sidebarEl = document.querySelector('.ref-sidebar');
      backdropEl = document.querySelector('.ref-sidebar-backdrop');
      if (!sidebarEl) return;

      if (!openNow) {
        // When opening, avoid conflicts with modals, inputs, sliders, maps (except bezel edge), and horizontal scrollers
        if (target && target.closest(INTERACTIVE_BLOCK_SELECTOR)) return;

        const inLeafletMap = Boolean(target && target.closest('.leaflet-container'));
        if (inLeafletMap) {
          // Inside Relief Radar map, only allow bezel-edge swipe so normal map dragging is never hijacked
          if (touch.clientX > EDGE_ONLY_ZONE_PX) return;
        } else {
          if (touch.clientX > window.innerWidth * OPEN_START_MAX_RATIO) return;
          if (target && hasHorizontalScrollAncestor(target)) return;
        }
        mode = 'open';
      } else {
        // When open, allow swiping right -> left anywhere on the sidebar or dimmed backdrop to close
        if (target && target.closest('input, textarea, select')) return;
        mode = 'close';
      }

      tracking = true;
      lockedHorizontal = false;
      startX = touch.clientX;
      startY = touch.clientY;
      startTime = performance.now();
      lastDx = 0;
      drawerWidth = Math.max(180, sidebarEl.offsetWidth || 264);
    };

    const onTouchMove = (e) => {
      if (!tracking || !e.touches || e.touches.length !== 1) return;
      const touch = e.touches[0];
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);

      if (!lockedHorizontal) {
        if (absDx < LOCK_THRESHOLD_PX && absDy < LOCK_THRESHOLD_PX) return;

        // Abort immediately if the user intends vertical scrolling or opposite-direction swipe
        if (absDy * 1.15 > absDx) {
          resetGesture();
          return;
        }
        if (mode === 'open' && dx <= 0) {
          resetGesture();
          return;
        }
        if (mode === 'close' && dx >= 0) {
          resetGesture();
          return;
        }
        if (absDx < absDy * 1.3) {
          resetGesture();
          return;
        }

        lockedHorizontal = true;
        if (sidebarEl) {
          sidebarEl.style.transition = 'none';
          sidebarEl.style.visibility = 'visible';
        }
        if (backdropEl) {
          backdropEl.classList.add('is-swiping');
          backdropEl.style.transition = 'none';
        }
      }

      lastDx = dx;
      if (mode === 'open') {
        const clamped = Math.max(0, Math.min(drawerWidth, dx));
        const progress = clamped / drawerWidth;
        if (sidebarEl) {
          sidebarEl.style.transform = `translateX(${clamped - drawerWidth}px)`;
        }
        if (backdropEl) {
          backdropEl.style.opacity = String(progress.toFixed(3));
        }
      } else {
        const clamped = Math.max(-drawerWidth, Math.min(0, dx));
        const progress = 1 + clamped / drawerWidth;
        if (sidebarEl) {
          sidebarEl.style.transform = `translateX(${clamped}px)`;
        }
        if (backdropEl) {
          backdropEl.style.opacity = String(Math.max(0, progress).toFixed(3));
        }
      }
    };

    const onTouchEnd = () => {
      if (!tracking) return;
      const wasLocked = lockedHorizontal;
      const dx = lastDx;
      const elapsed = Math.max(1, performance.now() - startTime);
      const velocity = Math.abs(dx) / elapsed;
      const gestureMode = mode;

      resetGesture();

      if (!wasLocked) return;

      if (gestureMode === 'open') {
        if (dx >= OPEN_COMMIT_PX || (dx >= FLICK_MIN_PX && velocity >= FLICK_VELOCITY)) {
          setIsOpenRef.current(true);
        }
      } else if (gestureMode === 'close') {
        if (dx <= -CLOSE_COMMIT_PX || (dx <= -FLICK_MIN_PX && velocity >= FLICK_VELOCITY)) {
          setIsOpenRef.current(false);
        }
      }
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', resetGesture, { passive: true });

    return () => {
      resetGesture();
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', resetGesture);
    };
  }, []);
}
