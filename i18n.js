// Interface translations. Learning content is always English.
import { set } from './state.js';

const dicts = {};
let current = 'en';

export async function loadLang(lang) {
  if (!dicts[lang]) {
    const res = await fetch(`content/i18n/${lang}.json`);
    dicts[lang] = await res.json();
  }
  current = lang;
}

export function t(key, vars) {
  let s = dicts[current]?.[key] ?? dicts.en?.[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
  return s;
}

// Load the dictionary first, then switch, so the UI never shows missing text.
export async function changeLanguage(lang) {
  await loadLang(lang);
  set({ lang });
}
