import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  getModKeyLabel,
  getNavigationChordsForRole,
  normalizePortalRole
} from '../utils/keyboardShortcuts';
import './KeyboardShortcutsModal.css';

export default function KeyboardShortcutsModal({ isOpen, onClose, userRole = 'donor', isLoggedIn = true }) {
  const [filter, setFilter] = useState('');
  const searchRef = useRef(null);
  const mod = getModKeyLabel();
  const roleKey = normalizePortalRole(userRole);

  useEffect(() => {
    if (!isOpen) return;
    setFilter('');
    const timer = setTimeout(() => {
      searchRef.current?.focus();
    }, 40);

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose?.();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [isOpen, onClose]);

  const sections = useMemo(() => {
    const navItems = isLoggedIn
      ? getNavigationChordsForRole(roleKey).map((item) => ({
          label: item.label,
          keys: ['G', item.key.toUpperCase()],
          chord: true
        }))
      : [];

    const globalItems = [
      { label: 'Open keyboard shortcuts', keys: ['?'] },
      { label: 'Focus active search bar', keys: [mod, 'K'], altKeys: ['/'] },
      ...(isLoggedIn
        ? [
            { label: 'Toggle sidebar', keys: ['['], altKeys: [mod, 'B'] },
            { label: 'Toggle notifications', keys: ['Alt', 'N'] },
            { label: 'Toggle ReliefAI assistant', keys: ['Alt', 'A'] },
            { label: 'Switch Dark / Light theme', keys: ['Alt', 'T'] }
          ]
        : [{ label: 'Switch Dark / Light theme', keys: ['Alt', 'T'] }])
    ];

    const modalItems = [
      { label: 'Close active modal, drawer, or menu', keys: ['ESC'] },
      { label: 'Blur focused search input', keys: ['ESC'] },
      { label: 'Submit active modal form', keys: [mod, 'Enter'] },
      { label: 'Navigate lightbox photos & gallery', keys: ['←', '→'] }
    ];

    const list = [
      { id: 'global', title: 'Global Controls', icon: 'public', items: globalItems },
      ...(navItems.length > 0
        ? [
            {
              id: 'navigation',
              title: `Quick Navigation (${roleKey === 'admin' ? 'Admin' : roleKey === 'organization' ? 'NGO' : 'Donor'})`,
              icon: 'explore',
              items: navItems
            }
          ]
        : []),
      { id: 'modals', title: 'Modals, Forms & Media', icon: 'layers', items: modalItems }
    ];

    const q = filter.trim().toLowerCase();
    if (!q) return list;
    return list
      .map((sec) => ({
        ...sec,
        items: sec.items.filter(
          (item) =>
            item.label.toLowerCase().includes(q) ||
            item.keys.join(' ').toLowerCase().includes(q) ||
            (item.altKeys && item.altKeys.join(' ').toLowerCase().includes(q))
        )
      }))
      .filter((sec) => sec.items.length > 0);
  }, [filter, isLoggedIn, mod, roleKey]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="kb-shortcuts-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard Shortcuts"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="kb-shortcuts-modal" onClick={(e) => e.stopPropagation()}>
        <div className="kb-shortcuts-head">
          <div className="kb-shortcuts-head-left">
            <span className="kb-shortcuts-icon">
              <span className="material-symbols-outlined">keyboard</span>
            </span>
            <div>
              <h3 className="kb-shortcuts-title">Keyboard Shortcuts</h3>
              <p className="kb-shortcuts-sub">
                Navigate faster across portals, search bars, and dialogs.
              </p>
            </div>
          </div>

          <div className="bbdrts-modal-head-actions">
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
              className="kb-shortcuts-close"
              onClick={onClose}
              aria-label="Close keyboard shortcuts"
              title="Close (Esc)"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
        </div>

        <div className="kb-shortcuts-search-wrap">
          <span className="material-symbols-outlined kb-shortcuts-search-icon">search</span>
          <input
            ref={searchRef}
            type="text"
            className="kb-shortcuts-search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter shortcuts by action or key..."
            aria-label="Filter shortcuts"
          />
          {filter && (
            <button
              type="button"
              className="kb-shortcuts-clear"
              onClick={() => setFilter('')}
              aria-label="Clear filter"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          )}
        </div>

        <div className="kb-shortcuts-body">
          {sections.length === 0 ? (
            <div className="kb-shortcuts-empty">No matching shortcuts for "{filter}".</div>
          ) : (
            sections.map((section) => (
              <div key={section.id} className="kb-shortcuts-section">
                <div className="kb-shortcuts-sec-title">
                  <span className="material-symbols-outlined">{section.icon}</span>
                  <span>{section.title}</span>
                </div>
                <div className="kb-shortcuts-list">
                  {section.items.map((item, idx) => (
                    <div key={`${section.id}-${idx}`} className="kb-shortcuts-row">
                      <span className="kb-shortcuts-label">{item.label}</span>
                      <span className="kb-shortcuts-keys">
                        {item.keys.map((k, kIdx) => (
                          <React.Fragment key={kIdx}>
                            {kIdx > 0 && (
                              <span className="kb-shortcuts-sep">{item.chord ? 'then' : '+'}</span>
                            )}
                            <kbd className="bbdrts-kbd">{k}</kbd>
                          </React.Fragment>
                        ))}
                        {item.altKeys && (
                          <>
                            <span className="kb-shortcuts-sep">or</span>
                            {item.altKeys.map((k, kIdx) => (
                              <React.Fragment key={`alt-${kIdx}`}>
                                {kIdx > 0 && <span className="kb-shortcuts-sep">+</span>}
                                <kbd className="bbdrts-kbd">{k}</kbd>
                              </React.Fragment>
                            ))}
                          </>
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="kb-shortcuts-foot">
          <span className="kb-shortcuts-foot-hint">
            Shortcuts automatically pause while typing in text fields.
          </span>
          <span className="kb-shortcuts-foot-tip">
            Press <kbd className="bbdrts-kbd">?</kbd> anytime to toggle
          </span>
        </div>
      </div>
    </div>,
    document.body
  );
}
