import { useEffect } from 'react';

const STYLE_TAG_ID = 'bbdrts-accent-theme-override';
const ACTIVE_HTML_PREFIX = 'html[data-dashboard-active="true"]:not([data-accent-theme="emerald"])';

/**
 * Selectors excluded from automatic accent recoloring to preserve:
 * - Public Landing / Auth pages
 * - Leaflet map layers & disaster severity pins
 * - Payment rail brand colors (Maya green)
 * - Static swatch previews in Settings
 */
const EXCLUDED_SELECTOR_RE =
  /(\.bbdrts-landing-|\.landing-|\.auth-|\.leaflet-|\.radar-severity-|\.maya-dot|\.rail-badge-maya|\.rail-maya|\.vs-accent-swatch|\.vs-accent-tile|data-accent-static|:root)/i;

// Matches emerald / teal brand color tokens in both hex and computed rgb()/rgba() CSSOM formats
const HAS_ACCENT_TOKEN_RE =
  /(?:#10b981|#34d399|#059669|#047857|#065f46|#22c55e|#4ade80|#16a34a|#14b8a6|#0d9488|#2dd4bf|#00d084|rgba?\(\s*(?:16\s*,\s*185\s*,\s*129|52\s*,\s*211\s*,\s*153|5\s*,\s*150\s*,\s*105|4\s*,\s*120\s*,\s*87|34\s*,\s*197\s*,\s*94|74\s*,\s*222\s*,\s*128|22\s*,\s*163\s*,\s*74|20\s*,\s*184\s*,\s*166|13\s*,\s*148\s*,\s*136|45\s*,\s*212\s*,\s*191|0\s*,\s*208\s*,\s*132)\b)/i;

function replaceAccentTokens(value) {
  let out = String(value || '');

  // rgba(...) with alpha -> rgba(var(--ui-accent-rgb), alpha)
  out = out.replace(
    /rgba\(\s*(?:16\s*,\s*185\s*,\s*129|52\s*,\s*211\s*,\s*153|5\s*,\s*150\s*,\s*105|4\s*,\s*120\s*,\s*87|34\s*,\s*197\s*,\s*94|74\s*,\s*222\s*,\s*128|22\s*,\s*163\s*,\s*74|20\s*,\s*184\s*,\s*166|13\s*,\s*148\s*,\s*136|45\s*,\s*212\s*,\s*191|0\s*,\s*208\s*,\s*132)\s*,\s*([^)]+)\)/gi,
    'rgba(var(--ui-accent-rgb), $1)'
  );

  // Solid rgb(...) variants
  out = out.replace(/rgb\(\s*(?:52\s*,\s*211\s*,\s*153|74\s*,\s*222\s*,\s*128|45\s*,\s*212\s*,\s*191)\s*\)/gi, 'var(--ui-accent-light)');
  out = out.replace(/rgb\(\s*(?:5\s*,\s*150\s*,\s*105|22\s*,\s*163\s*,\s*74|13\s*,\s*148\s*,\s*136)\s*\)/gi, 'var(--ui-accent-dark)');
  out = out.replace(/rgb\(\s*(?:4\s*,\s*120\s*,\s*87|6\s*,\s*95\s*,\s*70)\s*\)/gi, 'var(--ui-accent-deep)');
  out = out.replace(/rgb\(\s*(?:16\s*,\s*185\s*,\s*129|34\s*,\s*197\s*,\s*94|20\s*,\s*184\s*,\s*166|0\s*,\s*208\s*,\s*132)\s*\)/gi, 'var(--ui-accent)');

  // Hex variants
  out = out.replace(/#(?:34d399|4ade80|2dd4bf)/gi, 'var(--ui-accent-light)');
  out = out.replace(/#(?:059669|16a34a|0d9488)/gi, 'var(--ui-accent-dark)');
  out = out.replace(/#(?:047857|065f46)/gi, 'var(--ui-accent-deep)');
  out = out.replace(/#(?:10b981|22c55e|14b8a6|00d084)/gi, 'var(--ui-accent)');

  return out;
}

function scopeSingleSelector(sel) {
  const s = sel.trim();
  if (!s || EXCLUDED_SELECTOR_RE.test(s)) return null;

  // Already anchored on html
  if (/^html(?=$|[\s.#:[])/i.test(s)) {
    return s.replace(/^html/i, ACTIVE_HTML_PREFIX);
  }

  // Starts with [data-theme=...] (which can sit on <html>, .app, or a portal modal)
  if (/^\[data-theme=/i.test(s)) {
    return `${ACTIVE_HTML_PREFIX}${s}, ${ACTIVE_HTML_PREFIX} ${s}`;
  }

  // Starts with body
  if (/^body(?=$|[\s.#:[])/i.test(s)) {
    return `${ACTIVE_HTML_PREFIX} ${s}`;
  }

  return `${ACTIVE_HTML_PREFIX} ${s}`;
}

function scopeSelectorList(selectorText) {
  // Split top-level commas (avoid splitting commas inside :is(...), :not(...), :has(...))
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

    // Style rule (type 1)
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
        const priority = rule.style.getPropertyPriority(prop);
        const replaced = replaceAccentTokens(val);
        if (replaced !== val) {
          decls.push(`${prop}: ${replaced}${priority ? ' !important' : ''};`);
        }
      }

      if (decls.length > 0) {
        outChunks.push(`${scopedSel} { ${decls.join(' ')} }`);
      }
    } else if (rule.type === 4 && rule.cssRules) {
      // @media rule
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
      // Cross-origin stylesheet (e.g., external CDN font) — safely skip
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

/**
 * Syncs the active dashboard Accent Color Theme onto <html> and lazily injects
 * the variable-backed override stylesheet so all icons, badges, tabs, focus rings,
 * toggles, and accents adapt immediately without touching Landing/Auth views.
 */
export function useAccentThemeEngine(accentTheme = 'emerald', isDashboardViewActive = false) {
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const activeAccent = isDashboardViewActive ? (accentTheme || 'emerald') : 'emerald';
    root.setAttribute('data-accent-theme', activeAccent);

    if (activeAccent !== 'emerald') {
      ensureAccentOverrideStylesheet();
    }
  }, [accentTheme, isDashboardViewActive]);
}
