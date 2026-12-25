import { useState, useEffect, useRef, useCallback } from 'react';
import { API_URL } from '../config';
import { useRealtimeSync } from '../hooks/useRealtimeSync';
import './GlobalBroadcastBanner.css';

function formatRelativeTime(dateInput) {
  if (!dateInput) return '';
  const ts = new Date(dateInput).getTime();
  if (Number.isNaN(ts)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

export default function GlobalBroadcastBanner({ userRole = 'donor' }) {
  const [announcements, setAnnouncements] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isReaderOpen, setIsReaderOpen] = useState(false);
  const bannerRef = useRef(null);

  const [isCollapsed, setIsCollapsed] = useState(() => {
    try {
      return sessionStorage.getItem('bbdrts_broadcast_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const [dismissedIds, setDismissedIds] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem('bbdrts_dismissed_announcements') || '[]');
    } catch {
      return [];
    }
  });

  const fetchActiveAnnouncements = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/announcements/active?role=${userRole || 'ALL'}`);
      if (res.ok) {
        const data = await res.json();
        setAnnouncements(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.warn('Could not load broadcast announcements:', err.message);
    }
  }, [userRole]);

  useEffect(() => {
    fetchActiveAnnouncements();
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      fetchActiveAnnouncements();
    }, 180000);
    return () => clearInterval(timer);
  }, [fetchActiveAnnouncements]);

  useRealtimeSync(
    ['announcements'],
    () => fetchActiveAnnouncements(),
    { debounceMs: 180 }
  );

  // Active visible announcements (excluding dismissed)
  const visibleAnnouncements = announcements.filter((a) => !dismissedIds.includes(a.id));
  const safeIndex = visibleAnnouncements.length > 0 ? Math.min(currentIndex, visibleAnnouncements.length - 1) : 0;
  const current = visibleAnnouncements[safeIndex] || null;

  // Auto-rotate between multiple active announcements (pauses on hover, while collapsed, or when reader is open)
  useEffect(() => {
    if (visibleAnnouncements.length <= 1 || isPaused || isCollapsed || isReaderOpen) return;
    const rotateInterval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % visibleAnnouncements.length);
    }, 24000);
    return () => clearInterval(rotateInterval);
  }, [visibleAnnouncements.length, isPaused, isCollapsed, isReaderOpen]);

  // Close optional full-alert reader on outside click or Escape
  useEffect(() => {
    if (!isReaderOpen) return;
    const handleOutside = (e) => {
      if (bannerRef.current && !bannerRef.current.contains(e.target)) {
        setIsReaderOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setIsReaderOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isReaderOpen]);

  const emitBroadcastStatus = useCallback(() => {
    if (visibleAnnouncements.length === 0 || !current) {
      window.dispatchEvent(new CustomEvent('bbdrts_broadcast_status', {
        detail: { isCollapsed: false, activeAnnouncement: null, count: 0 }
      }));
      return;
    }

    window.dispatchEvent(new CustomEvent('bbdrts_broadcast_status', {
      detail: {
        isCollapsed: Boolean(isCollapsed),
        activeAnnouncement: current,
        count: visibleAnnouncements.length
      }
    }));
  }, [isCollapsed, current, visibleAnnouncements.length]);

  useEffect(() => {
    emitBroadcastStatus();
  }, [emitBroadcastStatus]);

  // Listen for Header pill toggle or initial status request
  useEffect(() => {
    const handleToggle = (e) => {
      const targetState = e?.detail?.collapsed !== undefined ? Boolean(e.detail.collapsed) : false;
      setIsCollapsed(targetState);
      if (targetState) setIsReaderOpen(false);
      try {
        sessionStorage.setItem('bbdrts_broadcast_collapsed', String(targetState));
      } catch { /* Storage can be unavailable in private browsing. */ }
    };
    const handleRequestStatus = () => emitBroadcastStatus();

    window.addEventListener('bbdrts_toggle_broadcast', handleToggle);
    window.addEventListener('bbdrts_request_broadcast_status', handleRequestStatus);
    return () => {
      window.removeEventListener('bbdrts_toggle_broadcast', handleToggle);
      window.removeEventListener('bbdrts_request_broadcast_status', handleRequestStatus);
    };
  }, [emitBroadcastStatus]);

  if (visibleAnnouncements.length === 0 || !current) return null;

  const toggleCollapse = (collapsed) => {
    setIsCollapsed(collapsed);
    if (collapsed) setIsReaderOpen(false);
    try {
      sessionStorage.setItem('bbdrts_broadcast_collapsed', String(collapsed));
    } catch { /* Storage can be unavailable in private browsing. */ }
  };

  const handleDismiss = (id) => {
    const updated = dismissedIds.includes(id) ? dismissedIds : [...dismissedIds, id];
    setDismissedIds(updated);
    try {
      sessionStorage.setItem('bbdrts_dismissed_announcements', JSON.stringify(updated));
    } catch { /* Storage can be unavailable in private browsing. */ }
    if (safeIndex >= visibleAnnouncements.length - 1) {
      setCurrentIndex(Math.max(0, visibleAnnouncements.length - 2));
    }
  };

  // When hidden, take 0 vertical space above Header (Header displays clean monochrome twin pill beside Live)
  if (isCollapsed) {
    return null;
  }

  const getSeverityMeta = (sev) => {
    const upper = (sev || 'GENERAL').toUpperCase();
    if (upper === 'EMERGENCY') {
      return { cls: 'emergency', label: 'EMERGENCY ALERT', shortLabel: 'Emergency Alert' };
    }
    if (upper === 'OPERATIONAL') {
      return { cls: 'operational', label: 'OPERATIONAL NOTICE', shortLabel: 'Operational Notice' };
    }
    return { cls: 'general', label: 'PLATFORM ADVISORY', shortLabel: 'Platform Advisory' };
  };

  const meta = getSeverityMeta(current.severity);

  // Smooth, readable marquee duration scaled proportionally to headline length
  const headlineChars = (current.title?.length || 0) + (current.message?.length || 0);
  const tickerDurationSec = Math.max(24, Math.min(60, Math.round(headlineChars * 0.26)));

  return (
    <div
      ref={bannerRef}
      className={`bbdrts-broadcast-banner severity-${meta.cls}`}
      role="alert"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="bbdrts-broadcast-inner">
        <div className="bbdrts-broadcast-left">
          <span className="bbdrts-broadcast-tag">
            <span className="bbdrts-broadcast-dot" />
            <span>{meta.label}</span>
          </span>

          <div
            className={`bbdrts-broadcast-ticker-viewport${isPaused ? ' is-paused' : ''}`}
            onClick={() => setIsReaderOpen((prev) => !prev)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setIsReaderOpen((prev) => !prev);
              }
            }}
            title="Hover to pause · Click to view full alert"
            aria-expanded={isReaderOpen}
          >
            <div
              key={`${current.id}-${safeIndex}`}
              className="bbdrts-broadcast-ticker-track"
              style={{ animationDuration: `${tickerDurationSec}s` }}
            >
              <div className="bbdrts-ticker-item">
                <strong className="bbdrts-broadcast-title">{current.title}</strong>
                <span className="bbdrts-broadcast-divider" aria-hidden="true">•</span>
                <span className="bbdrts-broadcast-msg">{current.message}</span>
              </div>
              <div className="bbdrts-ticker-item" aria-hidden="true">
                <strong className="bbdrts-broadcast-title">{current.title}</strong>
                <span className="bbdrts-broadcast-divider" aria-hidden="true">•</span>
                <span className="bbdrts-broadcast-msg">{current.message}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="bbdrts-broadcast-right">
          {visibleAnnouncements.length > 1 && (
            <>
              <div className="bbdrts-broadcast-pagination">
                <button
                  type="button"
                  className="bbdrts-broadcast-ctrl-btn"
                  onClick={() => setCurrentIndex((prev) => (prev - 1 + visibleAnnouncements.length) % visibleAnnouncements.length)}
                  aria-label="Previous announcement"
                  title="Previous alert"
                >
                  <span className="material-symbols-outlined">chevron_left</span>
                </button>
                <span className="bbdrts-broadcast-page-indicator">
                  {safeIndex + 1} / {visibleAnnouncements.length}
                </span>
                <button
                  type="button"
                  className="bbdrts-broadcast-ctrl-btn"
                  onClick={() => setCurrentIndex((prev) => (prev + 1) % visibleAnnouncements.length)}
                  aria-label="Next announcement"
                  title="Next alert"
                >
                  <span className="material-symbols-outlined">chevron_right</span>
                </button>
              </div>
              <span className="bbdrts-broadcast-sep" aria-hidden="true" />
            </>
          )}

          {/* Minimize banner to header pill */}
          <button
            type="button"
            className="bbdrts-broadcast-ctrl-btn"
            onClick={() => toggleCollapse(true)}
            title="Minimize banner"
            aria-label="Minimize announcement banner"
          >
            <span className="material-symbols-outlined">keyboard_arrow_up</span>
          </button>

          {/* Dismiss current alert from session */}
          <button
            type="button"
            className="bbdrts-broadcast-ctrl-btn"
            onClick={() => handleDismiss(current.id)}
            title="Dismiss alert"
            aria-label="Dismiss announcement"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
      </div>

      {/* Optional Click-to-Read Full Alert Popover */}
      {isReaderOpen && (
        <div className="bbdrts-broadcast-reader" role="region" aria-label="Active announcements">
          <div className="bbdrts-broadcast-reader-head">
            <span className="bbdrts-broadcast-reader-heading">
              Active Broadcasts
              <span className="bbdrts-broadcast-reader-count">{visibleAnnouncements.length}</span>
            </span>
            <button
              type="button"
              className="bbdrts-broadcast-reader-action"
              onClick={() => toggleCollapse(true)}
            >
              <span className="material-symbols-outlined">keyboard_arrow_up</span>
              <span>Minimize</span>
            </button>
          </div>
          <div className="bbdrts-broadcast-reader-list">
            {visibleAnnouncements.map((item, idx) => {
              const itemMeta = getSeverityMeta(item.severity);
              const relTime = formatRelativeTime(item.createdAt);
              return (
                <div
                  key={item.id}
                  className={`bbdrts-broadcast-reader-item severity-${itemMeta.cls}${idx === safeIndex ? ' is-current' : ''}`}
                  onClick={() => setCurrentIndex(idx)}
                >
                  <div className="bbdrts-broadcast-reader-item-top">
                    <span className={`bbdrts-broadcast-reader-pill severity-${itemMeta.cls}`}>
                      <span className="bbdrts-broadcast-dot" />
                      <span>{itemMeta.shortLabel}</span>
                    </span>
                    <div className="bbdrts-broadcast-reader-item-meta">
                      {relTime && <span className="bbdrts-broadcast-reader-time">{relTime}</span>}
                      <button
                        type="button"
                        className="bbdrts-broadcast-reader-dismiss"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDismiss(item.id);
                        }}
                        title="Dismiss"
                        aria-label={`Dismiss ${item.title}`}
                      >
                        <span className="material-symbols-outlined">close</span>
                      </button>
                    </div>
                  </div>
                  <div className="bbdrts-broadcast-reader-title">{item.title}</div>
                  <p className="bbdrts-broadcast-reader-msg">{item.message}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
