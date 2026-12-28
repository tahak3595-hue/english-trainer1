import { t } from '../../i18n.js';
import { toast, icon } from '../../ui/components.js';
import { speak, stopSpeech } from '../../core/speech.js';
import { runQuiz } from '../../ui/quiz-view.js';
import { shuffle, esc, en } from '../../ui/text.js';
import { voiceBanner, checkVoice } from '../listening.js';
import { backLink } from '../speaking.js';

// Listening test built from the pairs: hear one word, pick which it was.
function makeQuestions(x) {
  return shuffle(x.pairs).map(p => {
    const pickA = Math.random() < 0.5;
    const target = pickA ? p.a : p.b, other = pickA ? p.b : p.a;
    const options = shuffle([p.a.w, p.b.w]);
    return { type: 'mcq', q: t('pairs.which'), speak: target.w, options, answer: options.indexOf(target.w),
      why: t('pairs.why', { w: target.w, ipa: target.ipa, o: other.w, oipa: other.ipa }) };
  });
}

export default function pairs(el, x, sub) {
  if (sub === 'test') {
    runQuiz(el, { questions: makeQuestions(x), mode: 'practice', backHref: '#/speaking/' + x.id });
    return () => stopSpeech();
  }
  el.innerHTML = `${backLink()}
    <div class="stack">
      <section class="word-hero"><div class="word-hero-top"><span class="lvl">${x.level}</span></div>
        <h1>${en(x.title)}</h1><p class="main-ar">${esc(x.titleAr)}</p></section>
      ${voiceBanner()}
      <section class="card"><div class="prose"><p dir="rtl" lang="ar">${esc(x.explainAr)}</p></div></section>
      <div class="list">${x.pairs.map((p, i) => `
        <div class="pair">${['a', 'b'].map(k => `
          <button type="button" class="pair-btn" data-i="${i}" data-k="${k}"><span class="w" dir="ltr" lang="en">${esc(p[k].w)}</span>
            <span class="ipa" dir="ltr">${esc(p[k].ipa)}</span>${icon('speaker', 16)}</button>`).join('')}</div>`).join('')}</div>
      <a class="btn linkbtn" href="#/speaking/${esc(x.id)}/test">${t('pairs.test')}</a>
    </div>`;
  checkVoice(el);
  el.addEventListener('click', async e => {
    const b = e.target.closest('.pair-btn'); if (!b) return;
    const r = await speak(x.pairs[Number(b.dataset.i)][b.dataset.k].w, 0.7);
    if (r === 'novoice') toast(t('speech.noVoice')); if (r === 'unsupported') toast(t('speech.unsupported'));
  });
  return () => stopSpeech();
}
