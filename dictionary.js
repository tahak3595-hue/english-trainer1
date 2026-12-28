// Offline word lookup for the reader: text glossary first, then the vocabulary database.
import { loadWords } from '../db/vocabRepo.js';

let index = null;
async function build() {
  index = new Map();
  for (const w of await loadWords()) index.set(w.word.toLowerCase(), w);
}

function candidates(t) {
  const c = [t];
  if (t.endsWith('ies')) c.push(t.slice(0, -3) + 'y');
  if (t.endsWith('es')) c.push(t.slice(0, -2));
  if (t.endsWith('s')) c.push(t.slice(0, -1));
  if (t.endsWith('ed')) { c.push(t.slice(0, -2), t.slice(0, -1)); if (/(.)\1ed$/.test(t)) c.push(t.slice(0, -3)); if (t.endsWith('ied')) c.push(t.slice(0, -3) + 'y'); }
  if (t.endsWith('ing')) { c.push(t.slice(0, -3), t.slice(0, -3) + 'e'); if (/(.)\1ing$/.test(t)) c.push(t.slice(0, -4)); }
  if (t.endsWith('er')) c.push(t.slice(0, -2), t.slice(0, -1));
  if (t.endsWith('ly')) c.push(t.slice(0, -2));
  return c;
}

// local: Map(lowercase token -> { word, ar }) built from the text's own glossary.
export async function lookup(token, local) {
  const t = token.toLowerCase();
  if (local?.has(t)) return local.get(t);
  if (!index) await build();
  for (const c of candidates(t)) {
    const w = index.get(c);
    if (w) return { word: w.word, ar: w.ar, ipa: w.ipa };
  }
  return null;
}

export function glossaryMap(vocab) {
  const m = new Map();
  for (const v of vocab || []) for (const k of [v.w, ...(v.forms || [])]) m.set(k.toLowerCase(), { word: v.w, ar: v.ar });
  return m;
}
