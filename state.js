// Lightweight settings (LocalStorage) + document theme/direction.
// Learning data lives in IndexedDB (js/db/).
const KEY = 'et.settings';
const DEFAULTS = { lang: 'en', theme: 'system', level: 'A1', goal: 10, autoSpeak: false, onlineSR: false, onboarded: false };

function load() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; }
  catch { return { ...DEFAULTS }; }
}

export const settings = load();
const listeners = new Set();

export function set(patch) {
  Object.assign(settings, patch);
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* storage full or blocked */ }
  applyDocument();
  listeners.forEach(fn => fn(settings));
}

export function onChange(fn) { listeners.add(fn); }

export function applyDocument() {
  const root = document.documentElement;
  root.lang = settings.lang;
  root.dir = settings.lang === 'ar' ? 'rtl' : 'ltr';
  const dark = settings.theme === 'dark' ||
    (settings.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  root.dataset.theme = dark ? 'dark' : 'light';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = dark ? '#08122A' : '#F3F6FC';
}
