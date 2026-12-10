import React, { useEffect, useRef, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import './EvidenceLightboxModal.css';

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.5;

export default function EvidenceLightboxModal({
  photos = [],
  activeIndex = 0,
  isOpen = false,
  onClose,
  onChangeIndex,
  title = 'Field Evidence Photo',
  subtitle = 'Disaster Impact & Aftermath Evidence · Ground Photographic Verification'
}) {
  const safePhotos = Array.isArray(photos) ? photos.filter(Boolean) : [];
  const total = safePhotos.length;
  const clampedIdx = total > 0 ? Math.max(0, Math.min(total - 1, activeIndex)) : 0;
  const currentSrc = safePhotos[clampedIdx] || '';

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [imgMeta, setImgMeta] = useState({ w: 0, h: 0 });

  const dragStartRef = useRef(null);
  const movedDuringDragRef = useRef(false);
  const touchStartRef = useRef(null);
  const stageRef = useRef(null);

  const resetTransform = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setIsDragging(false);
  }, []);

  // Reset zoom/pan whenever active photo or open state changes
  useEffect(() => {
    resetTransform();
    setImgMeta({ w: 0, h: 0 });
  }, [clampedIdx, isOpen, resetTransform]);

  const goPrev = useCallback(() => {
    if (total <= 1 || !onChangeIndex) return;
    onChangeIndex(clampedIdx > 0 ? clampedIdx - 1 : total - 1);
  }, [clampedIdx, total, onChangeIndex]);

  const goNext = useCallback(() => {
    if (total <= 1 || !onChangeIndex) return;
    onChangeIndex(clampedIdx < total - 1 ? clampedIdx + 1 : 0);
  }, [clampedIdx, total, onChangeIndex]);

  const handleZoomIn = useCallback(() => {
    setZoom((z) => {
      const next = Math.min(MAX_ZOOM, +(z + ZOOM_STEP).toFixed(2));
      return next;
    });
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoom((z) => {
      const next = Math.max(MIN_ZOOM, +(z - ZOOM_STEP).toFixed(2));
      if (next <= 1) setPan({ x: 0, y: 0 });
      return next;
    });
  }, []);

  const handleDownload = useCallback(() => {
    if (!currentSrc) return;
    const link = document.createElement('a');
    link.href = currentSrc;
    link.download = `BBDRTS-Field-Evidence-${clampedIdx + 1}.jpg`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [currentSrc, clampedIdx]);

  // Keyboard navigation (capture phase so Escape closes ONLY the lightbox, not parent modals)
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose?.();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
        goPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        goNext();
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        handleZoomIn();
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        handleZoomOut();
      } else if (e.key === '0') {
        e.preventDefault();
        resetTransform();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isOpen, onClose, goPrev, goNext, handleZoomIn, handleZoomOut, resetTransform]);

  // Smooth wheel zoom on the central stage
  useEffect(() => {
    const el = stageRef.current;
    if (!isOpen || !el) return;
    const onWheel = (e) => {
      e.preventDefault();
      e.stopPropagation();
      const delta = e.deltaY < 0 ? 0.3 : -0.3;
      setZoom((prev) => {
        const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, +(prev + delta).toFixed(2)));
        if (next <= 1) setPan({ x: 0, y: 0 });
        return next;
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [isOpen]);

  // Pointer drag-to-pan when zoomed in
  const handlePointerDown = (e) => {
    if (zoom <= 1) return;
    if (e.button !== 0) return;
    e.preventDefault();
    movedDuringDragRef.current = false;
    setIsDragging(true);
    dragStartRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y
    };
  };

  const handlePointerMove = (e) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.startX;
    const dy = e.clientY - dragStartRef.current.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      movedDuringDragRef.current = true;
    }
    const maxPanX = 520 * (zoom - 1);
    const maxPanY = 380 * (zoom - 1);
    setPan({
      x: Math.max(-maxPanX, Math.min(maxPanX, dragStartRef.current.originX + dx)),
      y: Math.max(-maxPanY, Math.min(maxPanY, dragStartRef.current.originY + dy))
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleImageClick = (e) => {
    e.stopPropagation();
    if (movedDuringDragRef.current) {
      movedDuringDragRef.current = false;
      return;
    }
    if (zoom > 1) {
      resetTransform();
    } else {
      setZoom(2);
    }
  };

  // Touch horizontal swipe to switch photos on mobile
  const handleTouchStart = (e) => {
    if (zoom > 1 || e.touches.length !== 1) return;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY
    };
  };

  const handleTouchEnd = (e) => {
    if (!touchStartRef.current || zoom > 1 || total <= 1) {
      touchStartRef.current = null;
      return;
    }
    const touch = e.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      if (dx > 0) goPrev();
      else goNext();
    }
  };

  if (!isOpen || !currentSrc || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="evlb-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Field evidence photo viewer"
      onClick={() => onClose?.()}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {/* Ultra-subtle ambient color bleed from active photo */}
      <div
        className="evlb-ambient"
        aria-hidden="true"
        style={{ backgroundImage: `url("${currentSrc}")` }}
      />

      <div className="evlb-shell" onClick={(e) => e.stopPropagation()}>
        {/* ── 1. Sleek Translucent Top Bar ── */}
        <header className="evlb-topbar">
          <div className="evlb-top-left">
            <span className="evlb-counter-pill">
              <span className="material-symbols-outlined">verified</span>
              <span>
                {clampedIdx + 1} / {total}
              </span>
            </span>
            <div className="evlb-title-stack">
              <span className="evlb-title">{title || 'Field Evidence Photo'}</span>
              <span className="evlb-sub">
                {subtitle}
                {imgMeta.w > 0 && imgMeta.h > 0 ? ` · ${imgMeta.w} × ${imgMeta.h}` : ''}
              </span>
            </div>
          </div>

          <div className="evlb-top-right">
            <div className="evlb-zoom-group" role="group" aria-label="Zoom controls">
              <button
                type="button"
                className="evlb-tool-btn"
                onClick={handleZoomOut}
                disabled={zoom <= MIN_ZOOM}
                title="Zoom Out (-)"
                aria-label="Zoom out"
              >
                <span className="material-symbols-outlined">remove</span>
              </button>
              <button
                type="button"
                className="evlb-zoom-readout"
                onClick={resetTransform}
                title="Reset Zoom (0)"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                className="evlb-tool-btn"
                onClick={handleZoomIn}
                disabled={zoom >= MAX_ZOOM}
                title="Zoom In (+)"
                aria-label="Zoom in"
              >
                <span className="material-symbols-outlined">add</span>
              </button>
            </div>

            <button
              type="button"
              className="evlb-tool-btn is-standalone"
              onClick={handleDownload}
              title="Download Photo"
              aria-label="Download photo"
            >
              <span className="material-symbols-outlined">download</span>
            </button>

            <div className="bbdrts-modal-head-actions">
              <button
                type="button"
                className="bbdrts-kbd-btn"
                onClick={() => onClose?.()}
                title="Press Esc to close"
              >
                ESC
              </button>
              <button
                type="button"
                className="evlb-close-btn"
                onClick={() => onClose?.()}
                title="Close Preview (Esc)"
                aria-label="Close preview"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
          </div>
        </header>

        {/* ── 2. Borderless, Aspect-Ratio-Hugging Media Stage ── */}
        <div
          ref={stageRef}
          className={`evlb-stage${zoom > 1 ? ' is-zoomed' : ''}${isDragging ? ' is-dragging' : ''}`}
          data-scroll-lock-ignore="true"
          onClick={() => {
            if (zoom === 1) onClose?.();
          }}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {total > 1 && (
            <button
              type="button"
              className="evlb-nav-btn prev"
              onClick={(e) => {
                e.stopPropagation();
                goPrev();
              }}
              title="Previous Photo (Left Arrow)"
              aria-label="Previous photo"
            >
              <span className="material-symbols-outlined">chevron_left</span>
            </button>
          )}

          <div
            className="evlb-media-wrap"
            onClick={handleImageClick}
            onPointerDown={handlePointerDown}
            style={{
              transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`
            }}
          >
            <img
              key={currentSrc}
              src={currentSrc}
              alt={`Field Evidence #${clampedIdx + 1}`}
              className="evlb-img"
              draggable={false}
              onLoad={(e) => {
                setImgMeta({
                  w: e.currentTarget.naturalWidth || 0,
                  h: e.currentTarget.naturalHeight || 0
                });
              }}
            />
          </div>

          {total > 1 && (
            <button
              type="button"
              className="evlb-nav-btn next"
              onClick={(e) => {
                e.stopPropagation();
                goNext();
              }}
              title="Next Photo (Right Arrow)"
              aria-label="Next photo"
            >
              <span className="material-symbols-outlined">chevron_right</span>
            </button>
          )}
        </div>

        {/* ── 3. Sleek Bottom Filmstrip Dock & Controls Hint ── */}
        <footer className="evlb-footer">
          {total > 1 && (
            <div className="evlb-filmstrip" role="listbox" aria-label="Evidence thumbnails">
              {safePhotos.map((thumbUrl, idx) => (
                <button
                  key={`${idx}-${thumbUrl.slice(0, 24)}`}
                  type="button"
                  role="option"
                  aria-selected={idx === clampedIdx}
                  className={`evlb-thumb${idx === clampedIdx ? ' is-active' : ''}`}
                  onClick={() => onChangeIndex?.(idx)}
                  title={`Photo ${idx + 1} of ${total}`}
                >
                  <img src={thumbUrl} alt={`Thumbnail ${idx + 1}`} draggable={false} />
                </button>
              ))}
            </div>
          )}

          <div className="evlb-hints">
            <span>Click or scroll to zoom</span>
            {total > 1 && (
              <>
                <span className="evlb-hint-dot">·</span>
                <span>
                  <kbd className="bbdrts-kbd">←</kbd> <kbd className="bbdrts-kbd">→</kbd> Navigate
                </span>
              </>
            )}
            <span className="evlb-hint-dot">·</span>
            <span>
              <kbd className="bbdrts-kbd">+</kbd> <kbd className="bbdrts-kbd">-</kbd> Zoom
            </span>
          </div>
        </footer>
      </div>
    </div>,
    document.body
  );
}
