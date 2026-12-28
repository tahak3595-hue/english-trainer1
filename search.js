import { t } from '../i18n.js';
import { loadWords } from '../db/vocabRepo.js';
import { loadLessons } from '../db/grammarRepo.js';
import { loadReadings, loadListening, loadSpeaking } from '../db/contentRepo.js';
import { en, ar, esc, stale } from '../ui/text.js';
import { norm } from './vocab/shared.js';

const LIMIT = 8;

export async function render(el) {
  const rid = el.dataset.rid;
  const [words, lessons, readings, listening, speaking] = await Promise.all([loadWords(), loadLessons(), loadReadings(), loadListening(), loadSpeaking()]);
  if (stale(el, rid)) return;
  const groups = [
    ['nav.vocab', words, w => [w.word, w.ar, ...w.meanings.map(m => m.ar), ...(w.synonyms || [])], w => `#/vocab/word/${w.id}`, w => w.word, w => w.ar],
    ['nav.grammar', lessons, l => [l.title, l.titleAr, l.topic], l => `#/grammar/${l.id}`, l => l.title, l => l.titleAr],
    ['nav.reading', readings, r => [r.title, r.titleAr], r => `#/reading/${r.id}`, r => r.title, r => r.titleAr],
    ['nav.listening', listening, x => [x.title, x.titleAr], x => `#/listening/${x.id}`, x => x.title, x => x.titleAr],
    ['nav.speaking', speaking, x => [x.title, x.titleAr], x => `#/speaking/${x.id}`, x => x.title, x => x.titleAr]
  ];
  el.innerHTML = `<div class="page-head"><h1>${t('search.title')}</h1></div>
    <div class="stack"><input class="search" type="search" id="q" placeholder="${t('search.placeholder')}" autocomplete="off" enterkeyhint="search"><div id="out"></div></div>`;
  const out = el.querySelector('#out');
  const run = () => {
    const q = norm(el.querySelector('#q').value);
    if (!q) { out.innerHTML = `<p class="empty">${t('search.hint')}</p>`; return; }
    const html = groups.map(([key, items, fields, href, label, sub]) => {
      const hits = items.filter(x => norm(fields(x).filter(Boolean).join(' | ')).includes(q)).slice(0, LIMIT);
      return hits.length ? `<h2>${t(key)}</h2><div class="list">${hits.map(x => `<a class="lesson-row" href="${href(x)}"><span class="lvl">${x.level}</span>
        <span class="grow"><span class="w">${en(label(x))}</span><br><span class="tr">${ar(sub(x))}</span></span></a>`).join('')}</div>` : '';
    }).join('');
    out.innerHTML = html || `<p class="empty">${t('search.none')}</p>`;
  };
  el.querySelector('#q').addEventListener('input', run);
  run();
}
