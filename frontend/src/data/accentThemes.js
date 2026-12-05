/**
 * Curated institutional Accent Color Themes for BBDRTS.
 * Applies across authenticated dashboard icons, active states, pills, borders,
 * focus rings, toggles, progress highlights, and modals in both Dark & Light modes.
 */
export const ACCENT_THEMES = [
  {
    id: 'emerald',
    name: 'Emerald Teal',
    desc: 'Default relief teal',
    primary: '#10b981',
    light: '#34d399',
    dark: '#059669',
    deep: '#047857',
    rgb: '16, 185, 129'
  },
  {
    id: 'blue',
    name: 'Ocean Blue',
    desc: 'Institutional blue',
    primary: '#3b82f6',
    light: '#60a5fa',
    dark: '#2563eb',
    deep: '#1d4ed8',
    rgb: '59, 130, 246'
  },
  {
    id: 'violet',
    name: 'Royal Violet',
    desc: 'Modern studio purple',
    primary: '#8b5cf6',
    light: '#a78bfa',
    dark: '#7c3aed',
    deep: '#6d28d9',
    rgb: '139, 92, 246'
  },
  {
    id: 'cyan',
    name: 'Sky Cyan',
    desc: 'Crisp arctic cyan',
    primary: '#06b6d4',
    light: '#22d3ee',
    dark: '#0891b2',
    deep: '#0e7490',
    rgb: '6, 182, 212'
  },
  {
    id: 'amber',
    name: 'Amber Gold',
    desc: 'Warm civic gold',
    primary: '#f59e0b',
    light: '#fbbf24',
    dark: '#d97706',
    deep: '#b45309',
    rgb: '245, 158, 11'
  },
  {
    id: 'rose',
    name: 'Crimson Rose',
    desc: 'High-visibility rose',
    primary: '#f43f5e',
    light: '#fb7185',
    dark: '#e11d48',
    deep: '#be123c',
    rgb: '244, 63, 94'
  }
];

export const VALID_ACCENT_THEME_IDS = ACCENT_THEMES.map((t) => t.id);

export function normalizeAccentTheme(raw) {
  const clean = String(raw || '').trim().toLowerCase();
  return VALID_ACCENT_THEME_IDS.includes(clean) ? clean : 'emerald';
}

export function getAccentThemeMeta(id) {
  return ACCENT_THEMES.find((t) => t.id === id) || ACCENT_THEMES[0];
}
