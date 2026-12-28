import { t } from '../i18n.js';
import { loadSpeaking } from '../db/contentRepo.js';
import { en, ar, stale, esc } from '../ui/text.js';
import { icon } from '../ui/components.js';
import { startTimer } from '../core/timer.js';
import { phraseListHTML, bindPhrases, noticeFor } from '../ui/phrases.js';
import { recognitionStatus } from '../core/recognition.js';
import { voiceBanner, checkVoice } from './listening.js';
import sound from './speaking/sound.js';
import pairs from './speaking/pairs.js';

const KINDS = [['sound', 'speak.sounds'], ['pairs', 'speak.pairs'], ['expressions', 'speak.expressions']];
export const backLink = () => `<a class="back" href="#/speaking"><span class="flip">${icon('back', 20)}</span>${t('vocab.back')}</a>`;

export function render(el, parts) {
  const [id, sub] = parts;
  if (!id) { list(el); return; }
  const rid = el.dataset.rid;
  const timer = startTimer('speaking');
  let cleanup = null;
  (async () => {
    const x = (await loadSpeaking()).find(e => e.id === id);
    if (stale(el, rid)) return;
    if (!x) { el.innerHTML = `<p class="empty">${t('gram.notFound')}</p>`; return; }
    if (x.kind === 'sound') sound(el, x);
    else if (x.kind === 'pairs') cleanup = pairs(el, x, sub);
    else {
      const status = recognitionStatus();
      const mic = status === 'ready';
      el.innerHTML = `${backLink()}<div class="page-head"><h1>${en(x.title)}</h1><p>${esc(x.titleAr)}</p></div>
        <div class="stack">${voiceBanner()}<p class="note">${t('speak.how')}</p><div class="card notice"><p>${noticeFor(status)}</p></div>
        ${phraseListHTML(x.items, { mic })}</div>`;
      bindPhrases(el, x.items, { mic });
      checkVoice(el);
    }
  })().catch(() => { if (!stale(el, rid)) el.innerHTML = `<p class="empty">${t('msg.failed')}</p>`; });
  return () => { timer.stop(); cleanup?.(); };
}

async function list(el) {
  const rid = el.dataset.rid;
  const items = await loadSpeaking();
  if (stale(el, rid)) return;
  el.innerHTML = `
    <div class="page-head"><h1>${t('speak.title')}</h1><p>${t('speak.sub')}</p></div>
    <div class="stack">${KINDS.map(([kind, key]) => `<h2>${t(key)}</h2><div class="list">${items.filter(x => x.kind === kind).map(x => `
      <a class="lesson-row" href="#/speaking/${x.id}"><span class="lvl">${x.level}</span>
        <span class="grow"><span class="w">${en(x.title)}</span><br><span class="tr">${ar(x.titleAr)}</span></span></a>`).join('')}</div>`).join('')}</div>`;
}
