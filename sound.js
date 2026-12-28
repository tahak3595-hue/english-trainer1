import { t } from '../../i18n.js';
import { toast } from '../../ui/components.js';
import { icon } from '../../ui/components.js';
import { speak } from '../../core/speech.js';
import { esc, en } from '../../ui/text.js';
import { voiceBanner, checkVoice } from '../listening.js';
import { backLink } from '../speaking.js';

export default function sound(el, x) {
  el.innerHTML = `${backLink()}
    <div class="stack">
      <section class="word-hero"><div class="word-hero-top"><span class="lvl">${x.level}</span></div>
        <h1>${en(x.title)}</h1><p class="main-ar">${esc(x.titleAr)}</p></section>
      ${voiceBanner()}
      <section class="card"><h2>${t('gram.explainAr')}</h2><div class="prose"><p dir="rtl" lang="ar">${esc(x.explainAr)}</p></div></section>
      <section class="card"><h2>${t('speak.tips')}</h2><ul class="tips" dir="rtl" lang="ar">${x.tipsAr.map(p => `<li>${esc(p)}</li>`).join('')}</ul></section>
      <section class="card"><h2>${t('speak.practiceWords')}</h2><div class="list">${x.words.map((w, i) => `
        <div class="word-row"><span class="grow"><span class="w" dir="ltr" lang="en">${esc(w.w)}</span><span class="ipa" dir="ltr">${esc(w.ipa)}</span></span>
          <button type="button" class="icon-btn small" data-i="${i}" data-r="0.9" aria-label="${t('vocab.speak')}">${icon('speaker', 18)}</button>
          <button type="button" class="icon-btn small" data-i="${i}" data-r="0.6" aria-label="${t('phrase.slow')}">${icon('slow', 18)}</button></div>`).join('')}</div></section>
      ${x.mistakes?.length ? `<section class="card"><h2>${t('speak.mistakes')}</h2>${x.mistakes.map(m => `
        <div class="mistake"><p class="wrong" dir="ltr" lang="en">✗ ${esc(m.say)}</p><p class="right" dir="ltr" lang="en">✓ ${esc(m.meant)}</p>
        <p class="why" dir="rtl" lang="ar">${esc(m.noteAr)}</p></div>`).join('')}</section>` : ''}
    </div>`;
  checkVoice(el);
  el.addEventListener('click', async e => {
    const b = e.target.closest('[data-i]'); if (!b) return;
    const r = await speak(x.words[Number(b.dataset.i)].w, Number(b.dataset.r));
    if (r === 'novoice') toast(t('speech.noVoice')); if (r === 'unsupported') toast(t('speech.unsupported'));
  });
}
