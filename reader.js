import { t } from '../../i18n.js';
import { icon, toast } from '../../ui/components.js';
import { loadReadings } from '../../db/contentRepo.js';
import { getProgress } from '../../db/progressRepo.js';
import { saveNote } from '../../db/vocabRepo.js';
import { lookup, glossaryMap } from '../../core/dictionary.js';
import { speak } from '../../core/speech.js';
import { startTimer } from '../../core/timer.js';
import { esc, en, ar, stale } from '../../ui/text.js';
import { bookmarkButton, bindBookmark } from '../../ui/bookmark.js';

const back = (href = '#/reading') => `<a class="back" href="${href}"><span class="flip">${icon('back', 20)}</span>${t('vocab.back')}</a>`;

export default function reader(el, id, opts = {}) {
  const rid = el.dataset.rid;
  const timer = startTimer('reading');
  show(el, id, rid, opts).catch(() => { if (!stale(el, rid)) el.innerHTML = `${back(opts.backHref)}<p class="empty">${t('msg.failed')}</p>`; });
  return () => { timer.stop(); if ('speechSynthesis' in window) speechSynthesis.cancel(); };
}

// Wrap each English word in a tappable span (tokenise the raw text first, then escape).
function tokenise(paragraph, glossary) {
  return paragraph.split(/([A-Za-z]+(?:'[A-Za-z]+)?)/).map((part, i) => {
    if (i % 2 === 0) return esc(part);
    const hl = glossary.has(part.toLowerCase()) ? ' hl' : '';
    return `<span class="tw${hl}" data-w="${esc(part)}" role="button" tabindex="0">${esc(part)}</span>`;
  }).join('');
}

async function show(el, id, rid, opts) {
  const [texts, prog] = await Promise.all([loadReadings(), getProgress('reading', id)]);
  if (stale(el, rid)) return;
  const x = texts.find(r => r.id === id);
  if (!x) { el.innerHTML = `${back(opts.backHref)}<p class="empty">${t('read.notFound')}</p>`; return; }
  const glossary = glossaryMap(x.vocab);

  el.innerHTML = `${back(opts.backHref)}
    <div class="stack">
      <section class="word-hero">
        <div class="word-hero-top"><span class="lvl">${x.level}</span>${prog?.completed ? `<span class="status done">✓ ${t('read.done')}</span>` : ''}${bookmarkButton()}</div>
        <h1>${en(x.title)}</h1><p class="main-ar">${esc(x.titleAr)}</p>
      </section>
      <div class="row wrap">
        <button type="button" class="btn secondary" id="listen">${icon('speaker', 20)} <span>${t('read.listen')}</span></button>
        <button type="button" class="btn secondary" id="tr">${t('read.translation')}</button>
      </div>
      <p class="note">${t('read.tapHint')}</p>
      <article class="card reading-text" dir="ltr" lang="en">${x.text.map(p => `<p>${tokenise(p, glossary)}</p>`).join('')}</article>
      <article class="card prose" id="trbox" dir="rtl" lang="ar" hidden>${x.translation.map(p => `<p>${esc(p)}</p>`).join('')}</article>
      <a class="btn linkbtn" href="${opts.quizHref || '#/reading/' + esc(x.id) + '/quiz'}">${t('read.questions')}</a>
      <p class="note">${t('read.passNote')}</p>
    </div>
    <div class="popup" id="popup" hidden></div>`;

  bindBookmark(el, 'reading', x.id);

  // Translation toggle
  const trBox = el.querySelector('#trbox'), trBtn = el.querySelector('#tr');
  trBtn.onclick = () => { trBox.hidden = !trBox.hidden; trBtn.textContent = t(trBox.hidden ? 'read.translation' : 'read.hide'); };

  // Listen to the whole text with the device voice
  const listen = el.querySelector('#listen');
  listen.onclick = async () => {
    if ('speechSynthesis' in window && speechSynthesis.speaking) { speechSynthesis.cancel(); return; }
    const r = await speak(x.text.join(' '), 0.85);
    if (r === 'unsupported') toast(t('speech.unsupported'));
    if (r === 'novoice') toast(t('speech.noVoice'));
  };

  // Tap a word -> meaning popup
  const popup = el.querySelector('#popup');
  const open = async span => {
    const token = span.dataset.w;
    el.querySelectorAll('.tw.sel').forEach(s => s.classList.remove('sel'));
    span.classList.add('sel');
    const hit = await lookup(token, glossary);
    if (stale(el, rid)) return;
    popup.hidden = false;
    popup.innerHTML = hit ? `
      <div class="popup-main"><span class="w big" dir="ltr" lang="en">${esc(token)}</span>
        ${hit.word.toLowerCase() !== token.toLowerCase() ? `<span class="ipa" dir="ltr">(${esc(hit.word)})</span>` : ''}
        ${hit.ipa ? `<span class="ipa" dir="ltr">${esc(hit.ipa)}</span>` : ''}
        <p class="main-ar" dir="rtl" lang="ar">${esc(hit.ar)}</p></div>
      <div class="row"><button type="button" class="icon-btn" id="pSay" aria-label="${t('vocab.speak')}">${icon('speaker', 22)}</button>
        <button type="button" class="btn secondary" id="pAdd">${t('nb.addFromText')}</button>
        <button type="button" class="btn ghost" id="pClose">${t('popup.close')}</button></div>`
      : `<p>${t('read.noEntry')}</p><div class="row"><button type="button" class="btn ghost" id="pClose">${t('popup.close')}</button></div>`;
    popup.querySelector('#pClose').onclick = () => { popup.hidden = true; span.classList.remove('sel'); };
    popup.querySelector('#pSay')?.addEventListener('click', () => speak(token).then(r => { if (r === 'novoice') toast(t('speech.noVoice')); }));
    popup.querySelector('#pAdd')?.addEventListener('click', async () => {
      await saveNote({ word: hit.word, ar: hit.ar, example: '' });
      toast(t('nb.added'));
    });
  };
  el.querySelector('.reading-text').addEventListener('click', e => { const s = e.target.closest('.tw'); if (s) open(s); });
  el.querySelector('.reading-text').addEventListener('keydown', e => { if (e.key === 'Enter') { const s = e.target.closest('.tw'); if (s) open(s); } });
}
