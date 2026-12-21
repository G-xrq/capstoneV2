import { useEffect } from 'react';
import { translateUiText } from '../data/uiPhraseDictionary';

// WeakMaps keep zero strong references to unmounted React DOM nodes (zero memory leaks)
const TEXT_NODE_CACHE = new WeakMap(); // Text -> { original: string, translated: string }
const ATTR_NODE_CACHE = new WeakMap(); // Element -> Map<attrName, { original: string, translated: string }>

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'SVG', 'CODE', 'PRE', 'TEXTAREA']);

// Strict exemption selectors: icons, campaign titles, org/user names, maps, and onboarding wizard controls
const EXEMPT_SELECTOR = [
  '.material-symbols-outlined',
  '[data-no-translate="true"]',
  '.onboarding-backdrop',
  '.campaign-title',
  '.dbo-spotlight-title',
  '.dbo-mini-title',
  '.dbo-feed-title',
  '.dbo-hero-name',
  '.bbdrts-profile-name',
  '.bbdrts-dropdown-name',
  '.cdm-editorial-title',
  '.cdm-editorial-org-link',
  '.rcp-camp-name',
  '.bbdrts-notif-campaign-title',
  '.dpm-title',
  '.dpm-crumb-current',
  '.dpm-op-title',
  '.dpm-tx-camp-btn',
  '.dpm-org-inline-btn',
  '.leaflet-tile-pane',
  '.leaflet-overlay-pane'
].join(',');

const TRANSLATABLE_ATTRS = ['placeholder', 'title', 'aria-label'];

function isElementExempt(el) {
  if (!el || el.nodeType !== 1) return true;
  if (SKIP_TAGS.has(el.tagName)) return true;
  if (el.closest && el.closest(EXEMPT_SELECTOR)) return true;
  return false;
}

function processTextNode(node, lang, active) {
  const parent = node.parentElement;
  if (!parent || isElementExempt(parent)) return;

  const currentVal = node.nodeValue;
  if (!currentVal || !currentVal.trim()) return;

  const cached = TEXT_NODE_CACHE.get(node);

  if (!active || lang === 'en') {
    if (cached && currentVal === cached.translated) {
      node.nodeValue = cached.original;
    }
    TEXT_NODE_CACHE.delete(node);
    return;
  }

  // If React updated this text node to a brand-new string, capture it as the new original source
  const sourceText = cached && currentVal === cached.translated ? cached.original : currentVal;
  const translated = translateUiText(sourceText, lang);

  if (translated !== sourceText) {
    if (currentVal !== translated) {
      node.nodeValue = translated;
    }
    TEXT_NODE_CACHE.set(node, { original: sourceText, translated });
  } else if (cached && currentVal === cached.translated) {
    node.nodeValue = cached.original;
    TEXT_NODE_CACHE.delete(node);
  }
}

function processElementAttrs(el, lang, active) {
  if (isElementExempt(el)) return;

  let attrMap = ATTR_NODE_CACHE.get(el);

  if (!active || lang === 'en') {
    if (!attrMap) return;
    for (const [attr, rec] of attrMap.entries()) {
      if (el.getAttribute(attr) === rec.translated) {
        el.setAttribute(attr, rec.original);
      }
    }
    ATTR_NODE_CACHE.delete(el);
    return;
  }

  for (const attr of TRANSLATABLE_ATTRS) {
    const val = el.getAttribute(attr);
    if (!val || !val.trim()) continue;
    const rec = attrMap?.get(attr);
    const source = rec && val === rec.translated ? rec.original : val;
    const translated = translateUiText(source, lang);
    if (translated !== source) {
      if (val !== translated) {
        el.setAttribute(attr, translated);
      }
      if (!attrMap) {
        attrMap = new Map();
        ATTR_NODE_CACHE.set(el, attrMap);
      }
      attrMap.set(attr, { original: source, translated });
    }
  }
}

function walkAndTranslate(root, lang, active) {
  if (!root || typeof document === 'undefined') return;

  if (root.nodeType === 3) {
    processTextNode(root, lang, active);
    return;
  }

  if (root.nodeType !== 1) return;
  if (isElementExempt(root)) return;

  processElementAttrs(root, lang, active);

  const walker = document.createTreeWalker(
    root,
    NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
    {
      acceptNode(node) {
        if (node.nodeType === 1) {
          if (SKIP_TAGS.has(node.tagName)) return NodeFilter.FILTER_REJECT;
          if (node.matches && node.matches(EXEMPT_SELECTOR)) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    }
  );

  let current = walker.nextNode();
  while (current) {
    if (current.nodeType === 3) {
      processTextNode(current, lang, active);
    } else if (current.nodeType === 1) {
      processElementAttrs(current, lang, active);
    }
    current = walker.nextNode();
  }
}

/**
 * React hook that keeps the entire authenticated DOM (including portals, modals,
 * notifications, dropdowns, and toasts) synchronized with the user's selected language
 * without touching campaign titles, proper names, or breaking React reconciliation.
 */
export function useWorkspaceDomTranslator(language = 'en', enabled = false) {
  useEffect(() => {
    if (typeof document === 'undefined') return undefined;

    const active = Boolean(enabled && language && language !== 'en');

    // Initial full pass (or clean restore back to English when disabled / switched to 'en')
    walkAndTranslate(document.body, language, active);

    if (!active) return undefined;

    let rafId = null;
    const pendingRoots = new Set();

    const flush = () => {
      rafId = null;
      observer.disconnect();
      try {
        for (const target of pendingRoots) {
          if (document.body.contains(target)) {
            walkAndTranslate(target, language, true);
          }
        }
        pendingRoots.clear();
      } finally {
        observer.observe(document.body, {
          childList: true,
          subtree: true,
          characterData: true,
          attributes: true,
          attributeFilter: TRANSLATABLE_ATTRS
        });
      }
    };

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === 'characterData' && m.target) {
          pendingRoots.add(m.target);
        } else if (m.type === 'attributes' && m.target) {
          pendingRoots.add(m.target);
        } else if (m.type === 'childList') {
          for (const added of m.addedNodes) {
            if (added.nodeType === 1 || added.nodeType === 3) {
              pendingRoots.add(added);
            }
          }
        }
      }
      if (pendingRoots.size > 0 && rafId === null) {
        rafId = window.requestAnimationFrame(flush);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: TRANSLATABLE_ATTRS
    });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [language, enabled]);
}
