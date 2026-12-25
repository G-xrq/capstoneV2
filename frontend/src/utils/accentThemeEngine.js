import { useLayoutEffect } from 'react';

const LEGACY_STYLE_TAG_ID = 'bbdrts-accent-theme-override';

/**
 * Selectors excluded from automatic accent recoloring to preserve:
 * - Public Landing / Auth pages
 * - Leaflet map layers & disaster severity pins
 * - Payment rail brand colors (Maya green)
 * - Semantic success toasts
 * - Static swatch previews & dynamic vector logo (which reads CSS vars natively)
 */
const EXCLUDED_SELECTOR_RE =
  /(\.bbdrts-landing-|\.landing-|\.auth-|\.leaflet-|\.radar-severity-|\.maya-dot|\.rail-badge-maya|\.rail-maya|\.vs-accent-swatch|\.vs-accent-box|\.vs-accent-chip|\.vs-accent-current|\.bbdrts-brand-logo-svg|\.toast-|data-accent-static|:root)/i;

const EXCLUDED_DOM_ANCESTOR =
  '[data-accent-static], .vs-accent-box, .vs-accent-swatch, .vs-accent-current-pill, .bbdrts-brand-logo-svg, .toast-container, .leaflet-container, .maya-dot, .rail-badge-maya, .rail-maya, .bbdrts-landing-root';

// Full emerald / teal / green palette found across BBDRTS (hex + computed rgb/rgba)
const HAS_ACCENT_TOKEN_RE =
  /(?:#(?:10b981|34d399|059669|047857|065f46|22c55e|4ade80|16a34a|15803d|166534|14b8a6|0d9488|0f766e|2dd4bf|6ee7b7|a7f3d0|86efac|bbf7d0|d1fae5|dcfce7|ecfdf5|00d084|00d68f|00ffa3)\b|rgba?\(\s*(?:16\s*,\s*185\s*,\s*129|52\s*,\s*211\s*,\s*153|5\s*,\s*150\s*,\s*105|4\s*,\s*120\s*,\s*87|6\s*,\s*95\s*,\s*70|34\s*,\s*197\s*,\s*94|74\s*,\s*222\s*,\s*128|22\s*,\s*163\s*,\s*74|21\s*,\s*128\s*,\s*61|22\s*,\s*101\s*,\s*52|20\s*,\s*184\s*,\s*166|13\s*,\s*148\s*,\s*136|15\s*,\s*118\s*,\s*110|45\s*,\s*212\s*,\s*191|110\s*,\s*231\s*,\s*183|167\s*,\s*243\s*,\s*208|134\s*,\s*239\s*,\s*172|187\s*,\s*247\s*,\s*208|209\s*,\s*250\s*,\s*229|220\s*,\s*252\s*,\s*231|236\s*,\s*253\s*,\s*245|0\s*,\s*208\s*,\s*132|0\s*,\s*214\s*,\s*143|0\s*,\s*255\s*,\s*163)\b)/i;

function replaceAccentTokens(value, propName = '') {
  let out = String(value || '');
  const isTextProp = propName === 'color' || propName === '-webkit-text-fill-color';

  // rgba(...) with alpha -> rgba(var(--ui-accent-rgb), alpha)
  out = out.replace(
    /rgba\(\s*(?:16\s*,\s*185\s*,\s*129|52\s*,\s*211\s*,\s*153|5\s*,\s*150\s*,\s*105|4\s*,\s*120\s*,\s*87|6\s*,\s*95\s*,\s*70|34\s*,\s*197\s*,\s*94|74\s*,\s*222\s*,\s*128|22\s*,\s*163\s*,\s*74|21\s*,\s*128\s*,\s*61|20\s*,\s*184\s*,\s*166|13\s*,\s*148\s*,\s*136|15\s*,\s*118\s*,\s*110|45\s*,\s*212\s*,\s*191|110\s*,\s*231\s*,\s*183|167\s*,\s*243\s*,\s*208|134\s*,\s*239\s*,\s*172|0\s*,\s*208\s*,\s*132|0\s*,\s*214\s*,\s*143|0\s*,\s*255\s*,\s*163)\s*,\s*([^)]+)\)/gi,
    'rgba(var(--ui-accent-rgb), $1)'
  );

  // Ultra-pale tints: bright readable tint for text `color`, soft 10% fill for `background`
  const paleReplacement = isTextProp ? 'var(--ui-accent-tint)' : 'rgba(var(--ui-accent-rgb), 0.10)';
  out = out.replace(
    /rgb\(\s*(?:236\s*,\s*253\s*,\s*245|220\s*,\s*252\s*,\s*231|209\s*,\s*250\s*,\s*229)\s*\)/gi,
    paleReplacement
  );
  out = out.replace(/#(?:ecfdf5|dcfce7|d1fae5)\b/gi, paleReplacement);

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

/**
 * Tokenize emerald/teal declarations IN PLACE inside existing CSSOM rules so:
 * 1. Exact CSS cascade order & specificity are 100% preserved (later neutral overrides
 *    in DashboardOverview.css are NEVER clobbered by earlier legacy rules in App.css!).
 * 2. Original !important priority is preserved verbatim (never inflated).
 * 3. Monochrome `var(--accent, #22c55e)` fallbacks are NEVER touched.
 * 4. On Emerald default / Landing / Auth, `--ui-accent*` resolves to the exact original
 *    Emerald Teal values, making it pixel-identical to the untouched stylesheet.
 */
const tokenizedSheets = new WeakSet();

function tokenizeRuleListInPlace(cssRules) {
  for (let i = 0; i < cssRules.length; i += 1) {
    const rule = cssRules[i];
    if (!rule) continue;

    if (rule.type === 1 && rule.selectorText && rule.style) {
      if (EXCLUDED_SELECTOR_RE.test(rule.selectorText)) continue;
      const rawCss = rule.style.cssText;
      if (!rawCss || !HAS_ACCENT_TOKEN_RE.test(rawCss)) continue;

      // Snapshot property names first because setProperty can shift indices
      const props = [];
      for (let j = 0; j < rule.style.length; j += 1) {
        props.push(rule.style[j]);
      }

      for (let j = 0; j < props.length; j += 1) {
        const prop = props[j];
        const val = rule.style.getPropertyValue(prop);
        if (!val || !HAS_ACCENT_TOKEN_RE.test(val)) continue;
        // Skip CSS custom property expressions like `var(--accent, #22c55e)` where the emerald hex is only an unused fallback
        if (/var\(\s*--(?!ui-accent|accent-green)/i.test(val)) continue;

        const replaced = replaceAccentTokens(val, prop);
        if (replaced !== val) {
          const priority = rule.style.getPropertyPriority(prop);
          try {
            rule.style.setProperty(prop, replaced, priority);
          } catch {
              if (import.meta.env.DEV) console.debug('Optional operation failed in accentThemeEngine.');
            }
        }
      }
    } else if (rule.type === 4 && rule.cssRules) {
      tokenizeRuleListInPlace(rule.cssRules);
    }
  }
}

function ensureStylesheetsTokenizedInPlace() {
  if (typeof document === 'undefined') return;

  // Clean up any legacy override tag from prior hot-reloads
  const legacy = document.getElementById(LEGACY_STYLE_TAG_ID);
  if (legacy) legacy.remove();

  const sheets = document.styleSheets;
  if (!sheets) return;

  for (let i = 0; i < sheets.length; i += 1) {
    const sheet = sheets[i];
    if (!sheet || tokenizedSheets.has(sheet)) continue;
    let rules;
    try {
      rules = sheet.cssRules;
    } catch {
      continue;
    }
    if (rules && rules.length > 0) {
      tokenizeRuleListInPlace(rules);
      tokenizedSheets.add(sheet);
    }
  }
}

// Track original inline styles & SVG presentation attrs so switching back to emerald restores cleanly
const originalInlineMap = new WeakMap();
const modifiedNodes = new Set();

function replaceInlineStyleDeclarations(rawStyle) {
  return rawStyle
    .split(';')
    .map((decl) => {
      const colonIdx = decl.indexOf(':');
      if (colonIdx === -1) return decl;
      const prop = decl.slice(0, colonIdx).trim().toLowerCase();
      const val = decl.slice(colonIdx + 1);
      if (!HAS_ACCENT_TOKEN_RE.test(val)) return decl;
      if (/var\(\s*--(?!ui-accent|accent-green)/i.test(val)) return decl;
      return `${decl.slice(0, colonIdx)}:${replaceAccentTokens(val, prop)}`;
    })
    .join(';');
}

function applyInlineAccentOverrides() {
  if (typeof document === 'undefined' || !document.body) return;
  const candidates = document.body.querySelectorAll('[style], svg [stroke], svg [fill], svg [stop-color]');

  for (let i = 0; i < candidates.length; i += 1) {
    const el = candidates[i];
    if (!el || el.nodeType !== 1) continue;
    if (el.closest(EXCLUDED_DOM_ANCESTOR)) continue;

    // 1. Inline style attribute (property-aware, skips var(--accent, ...) fallbacks)
    const rawStyle = el.getAttribute('style');
    if (rawStyle && HAS_ACCENT_TOKEN_RE.test(rawStyle)) {
      const nextStyle = replaceInlineStyleDeclarations(rawStyle);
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
      if (val && HAS_ACCENT_TOKEN_RE.test(val) && !/var\(\s*--/i.test(val)) {
        const nextVal = replaceAccentTokens(val, attr);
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
 * Synchronously applies the accent theme attribute, CSSOM tokenization, and inline/SVG
 * recoloring right now (used before dismissing the login loading overlay so zero default
 * accent frames ever flash).
 */
export function syncAccentThemeNow(accentTheme = 'emerald', isActive = true) {
  if (typeof document === 'undefined' || !document.body) return;
  const root = document.documentElement;
  const activeAccent = isActive ? (accentTheme || 'emerald') : 'emerald';
  root.setAttribute('data-accent-theme', activeAccent);
  if (activeAccent === 'emerald') {
    restoreInlineAccentOverrides();
    return;
  }
  ensureStylesheetsTokenizedInPlace();
  applyInlineAccentOverrides();
}

/**
 * Syncs the active dashboard Accent Color Theme onto <html>, tokenizes stylesheet accent
 * declarations in place (preserving exact CSS cascade order and specificity), and adapts
 * inline styles & SVG accents across authenticated views and portals.
 */
export function useAccentThemeEngine(accentTheme = 'emerald', isDashboardViewActive = false) {
  useLayoutEffect(() => {
    if (typeof document === 'undefined' || !document.body) return undefined;
    const root = document.documentElement;
    const activeAccent = isDashboardViewActive ? (accentTheme || 'emerald') : 'emerald';
    root.setAttribute('data-accent-theme', activeAccent);

    if (activeAccent === 'emerald') {
      restoreInlineAccentOverrides();
      return undefined;
    }

    ensureStylesheetsTokenizedInPlace();
    applyInlineAccentOverrides();

    let rafId = null;
    const scheduleScan = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        ensureStylesheetsTokenizedInPlace();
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
