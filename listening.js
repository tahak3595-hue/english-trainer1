import { t } from '../i18n.js';
import { loadListening } from '../db/contentRepo.js';
import { getProgressMap } from '../db/progressRepo.js';
import { en, ar, stale, esc } from '../ui/text.js';
import { icon } from '../ui/components.js';
import { hasEnglishVoice } from '../core/speech.js';
import { startTimer } from '../core/timer.js';
import { phraseListHTML, bindPhrases } from '../ui/phrases.js';
import dialogue, { questions } from './listening/dialogue.js';
import dictation from './listening/dictation.js';

export function voiceBanner() {
  return `<div class="card notice" id="voicebanner" hidden><p>${t('speech.noVoiceLong')}</p></div>`;
}
export async function checkVoice(el) {
  if (!(await hasEnglishVoice())) { const b = el.querySelector('#voicebanner'); if (b) b.hidden = false; }
}

export function render(el, parts) {
  const [id, sub] = parts;
  if (!id) { list(el); return; }
  return open(el, id, sub);
}

const KINDS = [['dialogue', 'listen.dialogues'], ['expressions', 'listen.expressions'], ['dictation', 'listen.dictation']];

async function list(el) {
  const rid = el.dataset.rid;
  const [items, prog] = await Promise.all([loadListening(), getProgressMap('listening')]);
  if (stale(el, rid)) return;
  const status = x => {
    const p = prog.get(x.id);
    if (p?.completed) return `<span class="status done">✓ ${t('write.completed')}</span>`;
    if (p) return `<span class="status">${t('gram.best', { n: p.best })}</span>`;
    return x.kind === 'expressions' ? '' : `<span class="status">${t('gram.notStarted')}</span>`;
  };
  el.innerHTML = `
    <div class="page-head"><h1>${t('listen.title')}</h1><p>${t('listen.sub')}</p></div>
    <div class="stack">${voiceBanner()}
      ${KINDS.map(([kind, key]) => `<h2>${t(key)}</h2><div class="list">${items.filter(x => x.kind === kind).map(x => `
        <a class="lesson-row" href="#/listening/${x.id}"><span class="lvl">${x.level}</span>
          <span class="grow"><span class="w">${en(x.title)}</span><br><span class="tr">${ar(x.titleAr)}</span><br>${status(x)}</span></a>`).join('')}</div>`).join('')}
    </div>`;
  checkVoice(el);
}

function open(el, id, sub) {
  const rid = el.dataset.rid;
  const timer = startTimer('listening');
  let cleanup = null;
  (async () => {
    const x = (await loadListening()).find(e => e.id === id);
    if (stale(el, rid)) return;
    if (!x) { el.innerHTML = `<p class="empty">${t('gram.notFound')}</p>`; return; }
    if (x.kind === 'dialogue' && sub === 'quiz') questions(el, x);
    else if (x.kind === 'dialogue') cleanup = await dialogue(el, x, rid);
    else if (x.kind === 'dictation') cleanup = await dictation(el, x, rid);
    else {
      el.innerHTML = `<a class="back" href="#/listening"><span class="flip">${icon('back', 20)}</span>${t('vocab.back')}</a>
        <div class="page-head"><h1>${en(x.title)}</h1><p>${esc(x.titleAr)}</p></div>${voiceBanner()}${phraseListHTML(x.items, { mic: false })}`;
      bindPhrases(el, x.items, { mic: false });
      checkVoice(el);
    }
  })().catch(() => { if (!stale(el, rid)) el.innerHTML = `<p class="empty">${t('msg.failed')}</p>`; });
  return () => { timer.stop(); cleanup?.(); };
}
