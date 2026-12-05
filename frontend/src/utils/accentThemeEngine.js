import { useEffect } from 'react';

const STYLE_TAG_ID = 'bbdrts-accent-theme-override';
const ACTIVE_HTML_PREFIX = 'html[data-dashboard-active="true"]:not([data-accent-theme="emerald"])';

/**
 * Selectors excluded from automatic accent recoloring to preserve:
 * - Public Landing / Auth pages
 * - Leaflet map layers & disaster severity pins
 * - Payment rail brand colors (Maya green)
 * - Static swatch previews & dynamic vector logo (which reads CSS vars natively)
 */
const EXCLUDED_SELECTOR_RE =
  /(\.bbdrts-landing-|\.landing-|\.auth-|\.leaflet-|\.radar-severity-|\.maya-dot|\.rail-badge-maya|\.rail-maya|\.vs-accent-swatch|\.vs-accent-box|\.vs-accent-chip|\.bbdrts-brand-logo-svg|\.toast-|data-accent-static|:root)/i;

const EXCLUDED_DOM_ANCESTOR =
  '[data-accent-static], .vs-accent-box, .vs-accent-swatch, .bbdrts-brand-logo-svg, .toast-container, .leaflet-container, .maya-dot, .rail-badge-maya, .rail-maya, .bbdrts-landing-root';

// Full emerald / teal / green palette found across BBDRTS (hex + computed rgb/rgba)
const HAS_ACCENT_TOKEN_RE =
  /(?:#(?:10b981|34d399|059669|047857|065f46|22c55e|4ade80|16a34a|15803d|166534|14b8a6|0d9488|0f766e|2dd4bf|6ee7b7|a7f3d0|86efac|bbf7d0|d1fae5|dcfce7|ecfdf5|00d084|00d68f|00ffa3)\b|rgba?\(\s*(?:16\s*,\s*185\s*,\s*129|52\s*,\s*211\s*,\s*153|5\s*,\s*150\s*,\s*105|4\s*,\s*120\s*,\s*87|6\s*,\s*95\s*,\s*70|34\s*,\s*197\s*,\s*94|74\s*,\s*222\s*,\s*128|22\s*,\s*163\s*,\s*74|21\s*,\s*128\s*,\s*61|22\s*,\s*101\s*,\s*52|20\s*,\s*184\s*,\s*166|13\s*,\s*148\s*,\s*136|15\s*,\s*118\s*,\s*110|45\s*,\s*212\s*,\s*191|110\s*,\s*231\s*,\s*183|167\s*,\s*243\s*,\s*208|134\s*,\s*239\s*,\s*172|187\s*,\s*247\s*,\s*208|209\s*,\s*250\s*,\s*229|220\s*,\s*252\s*,\s*231|236\s*,\s*253\s*,\s*245|0\s*,\s*208\s*,\s*132|0\s*,\s*214\s*,\s*143|0\s*,\s*255\s*,\s*163)\b)/i;

function replaceAccentTokens(value) {
  let out = String(value || '');

  // rgba(...) with alpha -> rgba(var(--ui-accent-rgb), alpha)
  out = out.replace(
    /rgba\(\s*(?:16\s*,\s*185\s*,\s*129|52\s*,\s*211\s*,\s*153|5\s*,\s*150\s*,\s*105|4\s*,\s*120\s*,\s*87|6\s*,\s*95\s*,\s*70|34\s*,\s*197\s*,\s*94|74\s*,\s*222\s*,\s*128|22\s*,\s*163\s*,\s*74|21\s*,\s*128\s*,\s*61|20\s*,\s*184\s*,\s*166|13\s*,\s*148\s*,\s*136|15\s*,\s*118\s*,\s*110|45\s*,\s*212\s*,\s*191|110\s*,\s*231\s*,\s*183|167\s*,\s*243\s*,\s*208|134\s*,\s*239\s*,\s*172|0\s*,\s*208\s*,\s*132|0\s*,\s*214\s*,\s*143|0\s*,\s*255\s*,\s*163)\s*,\s*([^)]+)\)/gi,
    'rgba(var(--ui-accent-rgb), $1)'
  );

  // Ultra-pale background tints (light mode pill surfaces)
  out = out.replace(
    /rgb\(\s*(?:236\s*,\s*253\s*,\s*245|220\s*,\s*252\s*,\s*231|209\s*,\s*250\s*,\s*229)\s*\)/gi,
    'rgba(var(--ui-accent-rgb), 0.10)'
  );
  out = out.replace(/#(?:ecfdf5|dcfce7|d1fae5)\b/gi, 'rgba(var(--ui-accent-rgb), 0.10)');

  // Soft pastel highlights
  out = out.replace(
    /rgb\(\s*(?:167\s*,\s*243\s*,\s*208|187\s*,\s*247\s*,\s*208|134\s*,\s*239\s*,\s*172|110\s*,\s*231\s*,\s*183)\s*\)/gi,
    'var(--ui-accent-soft)'
  );
  out = out.replace(/#(?:a7f3d0|bbf7d0|86efac|6ee7b7)\b/gi, 'var(--ui-accent-soft)');

  // Bright dark-mode accent
  out = out.replace(
    /rgb\(\s*(?:52\s*,\s*211\s*,\s*153|74\s*,\s*222\s*,\s*128|45\s*,\s*212\s*,\s*191|0\s*,\s*255\s*,\s*163)\s*\)/gi,
    'var(--ui-accent-light)'
  );
  out = out.replace(/#(?:34d399|4ade80|2dd4bf|00ffa3)\b/gi, 'var(--ui-accent-light)');

  // Dark / hover accent
  out = out.replace(
    /rgb\(\s*(?:5\s*,\s*150\s*,\s*105|22\s*,\s*163\s*,\s*74|13\s*,\s*148\s*,\s*136|15\s*,\s*118\s*,\s*110)\s*\)/gi,
    'var(--ui-accent-dark)'
  );
  out = out.replace(/#(?:059669|16a34a|0d9488|0f766e)\b/gi, 'var(--ui-accent-dark)');

  // Deep high-contrast text accent
  out = out.replace(
    /rgb\(\s*(?:4\s*,\s*120\s*,\s*87|6\s*,\s*95\s*,\s*70|21\s*,\s*128\s*,\s*61|22\s*,\s*101\s*,\s*52)\s*\)/gi,
    'var(--ui-accent-deep)'
  );
  out = out.replace(/#(?:047857|065f46|15803d|166534)\b/gi, 'var(--ui-accent-deep)');

  // Primary accent
  out = out.replace(
    /rgb\(\s*(?:16\s*,\s*185\s*,\s*129|34\s*,\s*197\s*,\s*94|20\s*,\s*184\s*,\s*166|0\s*,\s*208\s*,\s*132|0\s*,\s*214\s*,\s*143)\s*\)/gi,
    'var(--ui-accent)'
  );
  out = out.replace(/#(?:10b981|22c55e|14b8a6|00d084|00d68f)\b/gi, 'var(--ui-accent)');

  return out;
}

function scopeSingleSelector(sel) {
  const s = sel.trim();
  if (!s || EXCLUDED_SELECTOR_RE.test(s)) return null;

  if (/^html(?=$|[\s.#:[])/i.test(s)) {
    return s.replace(/^html/i, ACTIVE_HTML_PREFIX);
  }
  if (/^\[data-theme=/i.test(s)) {
    return `${ACTIVE_HTML_PREFIX}${s}, ${ACTIVE_HTML_PREFIX} ${s}`;
  }
  if (/^body(?=$|[\s.#:[])/i.test(s)) {
    return `${ACTIVE_HTML_PREFIX} ${s}`;
  }
  return `${ACTIVE_HTML_PREFIX} ${s}`;
}

function scopeSelectorList(selectorText) {
  const parts = [];
  let buf = '';
  let depth = 0;
  for (let i = 0; i < selectorText.length; i += 1) {
    const ch = selectorText[i];
    if (ch === '(' || ch === '[') depth += 1;
    else if (ch === ')' || ch === ']') depth = Math.max(0, depth - 1);
    if (ch === ',' && depth === 0) {
      parts.push(buf);
      buf = '';
    } else {
      buf += ch;
    }
  }
  if (buf) parts.push(buf);

  const scoped = parts.map(scopeSingleSelector).filter(Boolean);
  return scoped.length > 0 ? scoped.join(', ') : null;
}

function collectRulesFromList(cssRules, outChunks) {
  for (let i = 0; i < cssRules.length; i += 1) {
    const rule = cssRules[i];
    if (!rule) continue;

    if (rule.type === 1 && rule.selectorText && rule.style) {
      const rawCss = rule.style.cssText;
      if (!rawCss || !HAS_ACCENT_TOKEN_RE.test(rawCss)) continue;

      const scopedSel = scopeSelectorList(rule.selectorText);
      if (!scopedSel) continue;

      const decls = [];
      for (let j = 0; j < rule.style.length; j += 1) {
        const prop = rule.style[j];
        const val = rule.style.getPropertyValue(prop);
        if (!val || !HAS_ACCENT_TOKEN_RE.test(val)) continue;
        const replaced = replaceAccentTokens(val);
        if (replaced !== val) {
          // Always emit !important on matched accent properties so higher-specificity base rules never block theme switches
          decls.push(`${prop}: ${replaced} !important;`);
        }
      }

      if (decls.length > 0) {
        outChunks.push(`${scopedSel} { ${decls.join(' ')} }`);
      }
    } else if (rule.type === 4 && rule.cssRules) {
      const inner = [];
      collectRulesFromList(rule.cssRules, inner);
      if (inner.length > 0) {
        outChunks.push(`@media ${rule.conditionText || rule.media?.mediaText || ''} {\n${inner.join('\n')}\n}`);
      }
    }
  }
}

let cachedOverrideCss = null;
let cachedSheetCount = 0;

function ensureAccentOverrideStylesheet() {
  if (typeof document === 'undefined') return;
  const sheets = document.styleSheets;
  const sheetCount = sheets ? sheets.length : 0;

  if (cachedOverrideCss && cachedSheetCount === sheetCount && document.getElementById(STYLE_TAG_ID)) {
    return;
  }

  const chunks = [];
  for (let i = 0; i < sheetCount; i += 1) {
    const sheet = sheets[i];
    if (!sheet || sheet.ownerNode?.id === STYLE_TAG_ID) continue;
    let rules;
    try {
      rules = sheet.cssRules;
    } catch (_) {
      continue;
    }
    if (rules && rules.length > 0) {
      collectRulesFromList(rules, chunks);
    }
  }

  cachedOverrideCss = chunks.join('\n');
  cachedSheetCount = sheetCount;

  let styleEl = document.getElementById(STYLE_TAG_ID);
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = STYLE_TAG_ID;
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = cachedOverrideCss;
}

// Track original inline styles & SVG presentation attrs so switching back to emerald restores cleanly
const originalInlineMap = new WeakMap();
const modifiedNodes = new Set();

function applyInlineAccentOverrides() {
  if (typeof document === 'undefined' || !document.body) return;
  const candidates = document.body.querySelectorAll('[style], svg [stroke], svg [fill], svg [stop-color]');

  for (let i = 0; i < candidates.length; i += 1) {
    const el = candidates[i];
    if (!el || el.nodeType !== 1) continue;
    if (el.closest(EXCLUDED_DOM_ANCESTOR)) continue;

    // 1. Inline style attribute
    const rawStyle = el.getAttribute('style');
    if (rawStyle && HAS_ACCENT_TOKEN_RE.test(rawStyle)) {
      const nextStyle = replaceAccentTokens(rawStyle);
      if (nextStyle !== rawStyle) {
        if (!originalInlineMap.has(el)) {
          originalInlineMap.set(el, {});
        }
        const saved = originalInlineMap.get(el);
        if (saved.style === undefined) saved.style = rawStyle;
        el.setAttribute('style', nextStyle);
        modifiedNodes.add(el);
      }
    }

    // 2. SVG stroke / fill / stop-color attributes (e.g. charts, sparklines, progress rings)
    for (const attr of ['stroke', 'fill', 'stop-color']) {
      const val = el.getAttribute(attr);
      if (val && HAS_ACCENT_TOKEN_RE.test(val)) {
        const nextVal = replaceAccentTokens(val);
        if (nextVal !== val) {
          if (!originalInlineMap.has(el)) {
            originalInlineMap.set(el, {});
          }
          const saved = originalInlineMap.get(el);
          if (saved[attr] === undefined) saved[attr] = val;
          el.setAttribute(attr, nextVal);
          modifiedNodes.add(el);
        }
      }
    }
  }
}

function restoreInlineAccentOverrides() {
  for (const el of modifiedNodes) {
    if (!el || !el.isConnected) continue;
    const saved = originalInlineMap.get(el);
    if (!saved) continue;
    if (saved.style !== undefined) el.setAttribute('style', saved.style);
    if (saved.stroke !== undefined) el.setAttribute('stroke', saved.stroke);
    if (saved.fill !== undefined) el.setAttribute('fill', saved.fill);
    if (saved['stop-color'] !== undefined) el.setAttribute('stop-color', saved['stop-color']);
    originalInlineMap.delete(el);
  }
  modifiedNodes.clear();
}

/**
 * Syncs the active dashboard Accent Color Theme onto <html>, injects the variable-backed
 * CSSOM override stylesheet, and dynamically recolors inline styles & SVG accents across
 * all authenticated views and portals (automatically restoring when back on Emerald or logged out).
 */
export function useAccentThemeEngine(accentTheme = 'emerald', isDashboardViewActive = false) {
  useEffect(() => {
    if (typeof document === 'undefined' || !document.body) return undefined;
    const root = document.documentElement;
    const activeAccent = isDashboardViewActive ? (accentTheme || 'emerald') : 'emerald';
    root.setAttribute('data-accent-theme', activeAccent);

    if (activeAccent === 'emerald') {
      restoreInlineAccentOverrides();
      return undefined;
    }

    ensureAccentOverrideStylesheet();
    applyInlineAccentOverrides();

    let rafId = null;
    const scheduleScan = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        ensureAccentOverrideStylesheet();
        applyInlineAccentOverrides();
      });
    };

    const observer = new MutationObserver(scheduleScan);
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    return () => {
      observer.disconnect();
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [accentTheme, isDashboardViewActive]);
}
