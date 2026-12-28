import { t } from '../i18n.js';
import { listBookmarks } from '../db/bookmarkRepo.js';
import { loadWords } from '../db/vocabRepo.js';
import { loadLessons } from '../db/grammarRepo.js';
import { loadReadings } from '../db/contentRepo.js';
import { en, ar, stale } from '../ui/text.js';

export async function render(el) {
  const rid = el.dataset.rid;
  const [marks, words, lessons, readings] = await Promise.all([listBookmarks(), loadWords(), loadLessons(), loadReadings()]);
  if (stale(el, rid)) return;
  const ids = type => new Set(marks.filter(m => m.type === type).map(m => m.refId));
  const wSet = ids('word'), gSet = ids('grammar'), rSet = ids('reading');
  const rows = (items, href, label) => items.map(x => `<a class="lesson-row" href="${href(x)}"><span class="lvl">${x.level}</span>
    <span class="grow"><span class="w">${en(label(x))}</span><br><span class="tr">${ar(x.ar || x.titleAr)}</span></span></a>`).join('');
  const sections = [
    ['nav.vocab', rows(words.filter(w => wSet.has(w.id)), w => `#/vocab/word/${w.id}`, w => w.word)],
    ['nav.grammar', rows(lessons.filter(l => gSet.has(l.id)), l => `#/grammar/${l.id}`, l => l.title)],
    ['nav.reading', rows(readings.filter(r => rSet.has(r.id)), r => `#/reading/${r.id}`, r => r.title)]
  ].filter(([, html]) => html);
  el.innerHTML = `<div class="page-head"><h1>${t('bm.title')}</h1></div>
    ${sections.length ? `<div class="stack">${sections.map(([k, html]) => `<h2>${t(k)}</h2><div class="list">${html}</div>`).join('')}</div>` : `<p class="empty">${t('bm.empty')}</p>`}`;
}
