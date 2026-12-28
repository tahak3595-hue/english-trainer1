import { t } from '../../i18n.js';
import { icon, toast } from '../../ui/components.js';
import { speak } from '../../core/speech.js';
import { esc, en, ar, stale, shuffle } from '../../ui/text.js';
export { esc, en, ar, stale, shuffle };


// Lowercase, drop Arabic diacritics/tatweel, unify alef forms.
export const norm = s => String(s || '').toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').trim();

// Filters survive navigating to a word and back (module-level, cleared on app reload).
export const filters = { q: '', level: 'all', cat: 'all', shown: 40 };

export function matches(w) {
  if (filters.level !== 'all' && w.level !== filters.level) return false;
  if (filters.cat !== 'all' && w.category !== filters.cat) return false;
  const q = norm(filters.q);
  if (!q) return true;
  if (!w._s) w._s = norm([w.word, w.ar, ...w.meanings.map(m => m.ar), ...(w.synonyms || [])].join(' | '));
  return w._s.includes(q);
}

export function wordRow(w, favs) {
  return `<div class="word-row">
    <a class="grow" href="#/vocab/word/${esc(w.id)}"><span class="w">${en(w.word)}</span><span class="ipa">${en(w.ipa)}</span><br><span class="tr">${ar(w.ar)}</span></a>
    ${favs?.has(w.id) ? `<span class="fav-mark">${icon('star', 18)}</span>` : ''}
    <span class="lvl">${w.level}</span>
    <button type="button" class="icon-btn small" data-say-id="${esc(w.id)}" aria-label="${t('vocab.speak')}">${icon('speaker', 18)}</button></div>`;
}

// One delegated listener per list: tapping a speaker plays that word.
export function bindSpeak(container, words) {
  container.addEventListener('click', e => {
    const b = e.target.closest('[data-say-id]');
    if (b) { const w = words.find(x => x.id === b.dataset.sayId); if (w) sayWord(w); }
  });
}

// Uses a bundled audio file when the word has an "audio" path, otherwise the device voice.
export async function sayWord(w) {
  if (w.audio) {
    try { await new Audio(w.audio).play(); return; } catch { /* fall back to the device voice */ }
  }
  await say(w.word);
}

export const backLink = (href = '#/vocab', label = t('vocab.back')) =>
  `<a class="back" href="${href}"><span class="flip">${icon('back', 20)}</span>${label}</a>`;

export async function say(text) {
  const r = await speak(text);
  if (r === 'unsupported') toast(t('speech.unsupported'));
  if (r === 'novoice') toast(t('speech.noVoice'));
}

