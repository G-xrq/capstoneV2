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
    } catch (_) {
      return false;
    }
  });

  const [dismissedIds, setDismissedIds] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem('bbdrts_dismissed_announcements') || '[]');
    } catch (_) {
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
    // Quiet 3-minute fallback poll alongside instant SSE push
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

  // Auto-rotate between multiple active announcements (pause on hover or while reader popover is open)
  useEffect(() => {
    if (visibleAnnouncements.length <= 1 || isPaused || isCollapsed || isReaderOpen) return;
    const rotateInterval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % visibleAnnouncements.length);
    }, 14000);
    return () => clearInterval(rotateInterval);
  }, [visibleAnnouncements.length, isPaused, isCollapsed, isReaderOpen]);

  // Close full-alert reader on outside click or Escape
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
        detail: {
          isCollapsed: false,
          activeAnnouncement: null,
          announcements: [],
          count: 0
        }
      }));
      return;
    }

    window.dispatchEvent(new CustomEvent('bbdrts_broadcast_status', {
      detail: {
        isCollapsed: Boolean(isCollapsed),
        activeAnnouncement: current,
        announcements: visibleAnnouncements,
        count: visibleAnnouncements.length
      }
    }));
  }, [isCollapsed, current, visibleAnnouncements]);

  // Synchronize broadcast status with Header
  useEffect(() => {
    emitBroadcastStatus();
  }, [emitBroadcastStatus]);

  // Global listeners so Header can request status, pin/collapse, or dismiss individual alerts
  useEffect(() => {
    const handleToggle = (e) => {
      const targetState = e?.detail?.collapsed !== undefined ? Boolean(e.detail.collapsed) : false;
      setIsCollapsed(targetState);
      if (targetState) setIsReaderOpen(false);
      try {
        sessionStorage.setItem('bbdrts_broadcast_collapsed', String(targetState));
      } catch (_) {}
    };

    const handleRemoteDismiss = (e) => {
      const id = e?.detail?.id;
      if (id === undefined || id === null) return;
      setDismissedIds((prev) => {
        if (prev.includes(id)) return prev;
        const updated = [...prev, id];
        try {
          sessionStorage.setItem('bbdrts_dismissed_announcements', JSON.stringify(updated));
        } catch (_) {}
        return updated;
      });
    };

    const handleRequestStatus = () => {
      emitBroadcastStatus();
    };

    window.addEventListener('bbdrts_toggle_broadcast', handleToggle);
    window.addEventListener('bbdrts_dismiss_broadcast', handleRemoteDismiss);
    window.addEventListener('bbdrts_request_broadcast_status', handleRequestStatus);
    return () => {
      window.removeEventListener('bbdrts_toggle_broadcast', handleToggle);
      window.removeEventListener('bbdrts_dismiss_broadcast', handleRemoteDismiss);
      window.removeEventListener('bbdrts_request_broadcast_status', handleRequestStatus);
    };
  }, [emitBroadcastStatus]);

  if (visibleAnnouncements.length === 0 || !current) return null;

  const toggleCollapse = (collapsed) => {
    setIsCollapsed(collapsed);
    if (collapsed) setIsReaderOpen(false);
    try {
      sessionStorage.setItem('bbdrts_broadcast_collapsed', String(collapsed));
    } catch (_) {}
  };

  const handleDismiss = (id) => {
    const updated = dismissedIds.includes(id) ? dismissedIds : [...dismissedIds, id];
    setDismissedIds(updated);
    try {
      sessionStorage.setItem('bbdrts_dismissed_announcements', JSON.stringify(updated));
    } catch (_) {}
    if (safeIndex >= visibleAnnouncements.length - 1) {
      setCurrentIndex(Math.max(0, visibleAnnouncements.length - 2));
    }
  };

  // When minimized, take strictly 0 vertical space above Header (Header renders compact icon trigger + popover)
  if (isCollapsed) {
    return null;
  }

  const getSeverityMeta = (sev) => {
    const upper = (sev || 'GENERAL').toUpperCase();
    if (upper === 'EMERGENCY') return { cls: 'emergency', label: 'Emergency', icon: 'warning' };
    if (upper === 'OPERATIONAL') return { cls: 'operational', label: 'Notice', icon: 'info' };
    return { cls: 'general', label: 'Advisory', icon: 'campaign' };
  };

  const meta = getSeverityMeta(current.severity);

  return (
    <div
      ref={bannerRef}
      className={`bbdrts-broadcast-banner severity-${meta.cls}`}
      role="alert"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="bbdrts-broadcast-inner">
        <button
          type="button"
          className="bbdrts-broadcast-left"
          onClick={() => setIsReaderOpen((prev) => !prev)}
          title="Click to read full announcement"
          aria-expanded={isReaderOpen}
        >
          <span className="bbdrts-broadcast-tag">
            <span className="bbdrts-broadcast-dot" />
            <span>{meta.label}</span>
          </span>

          <span className="bbdrts-broadcast-summary">
            <strong className="bbdrts-broadcast-title">{current.title}</strong>
            <span className="bbdrts-broadcast-divider" aria-hidden="true">·</span>
            <span className="bbdrts-broadcast-msg">{current.message}</span>
          </span>

          <span className="bbdrts-broadcast-read-cue" aria-hidden="true">
            <span className="material-symbols-outlined">
              {isReaderOpen ? 'expand_less' : 'expand_more'}
            </span>
          </span>
        </button>

        <div className="bbdrts-broadcast-right">
          {visibleAnnouncements.length > 1 && (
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
                {safeIndex + 1}/{visibleAnnouncements.length}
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
          )}

          {visibleAnnouncements.length > 1 && <span className="bbdrts-broadcast-sep" aria-hidden="true" />}

          {/* Minimize to Header compact icon */}
          <button
            type="button"
            className="bbdrts-broadcast-ctrl-btn"
            onClick={() => toggleCollapse(true)}
            title="Minimize to header"
            aria-label="Minimize announcement to header"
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

      {/* Expandable Full-Text Reader Popover (cleanly shows untruncated alerts on click) */}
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
              <span>Minimize to header</span>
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
                      <span>{itemMeta.label}</span>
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
