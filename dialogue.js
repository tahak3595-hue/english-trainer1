import { t } from '../../i18n.js';
import { icon, toast } from '../../ui/components.js';
import { runQuiz } from '../../ui/quiz-view.js';
import { saveAttempt } from '../../db/progressRepo.js';
import { englishVoices, playLine, stopSpeech } from '../../core/speech.js';
import { esc, en, stale } from '../../ui/text.js';
import { voiceBanner, checkVoice } from '../listening.js';

export default async function dialogue(el, x, rid, opts = {}) {
  const voices = await englishVoices();
  if (stale(el, rid)) return;
  // Two speakers: two different voices if the device has them, otherwise one voice with different pitch.
  const styleFor = who => {
    const second = who !== x.lines[0].who;
    return { voice: voices.length > 1 && second ? voices[1] : voices[0] || null, pitch: voices.length > 1 ? 1 : second ? 1.25 : 0.9 };
  };
  let rate = 0.9, token = 0;

  el.innerHTML = `
    <a class="back" href="${opts.backHref || '#/listening'}"><span class="flip">${icon('back', 20)}</span>${t('vocab.back')}</a>
    <div class="stack">
      <div class="page-head"><h1>${en(x.title)}</h1><p>${esc(x.titleAr)}</p></div>
      ${voiceBanner()}
      <p class="note">${t('listen.how')}</p>
      <div class="row wrap">
        <button type="button" class="btn" id="play">${icon('play', 20)} <span>${t('listen.play')}</span></button>
        <button type="button" class="btn secondary" id="speed" aria-pressed="false">${t('listen.slow')}</button>
        <button type="button" class="btn secondary" id="script">${t('listen.showScript')}</button>
      </div>
      <section class="card" id="lines" hidden>${x.lines.map((l, i) => `
        <div class="dline" data-i="${i}" role="button" tabindex="0"><b>${esc(l.who)}</b>
          <span dir="ltr" lang="en">${esc(l.en)}</span><span class="tr" dir="rtl" lang="ar">${esc(l.ar)}</span></div>`).join('')}</section>
      <a class="btn linkbtn" href="${opts.quizHref || '#/listening/' + esc(x.id) + '/quiz'}" id="qbtn">${t('read.questions')}</a>
    </div>`;
  checkVoice(el);

  const lines = [...el.querySelectorAll('.dline')];
  const play = el.querySelector('#play'), playLabel = play.querySelector('span');
  const setPlaying = on => { playLabel.textContent = t(on ? 'listen.stop' : 'listen.play'); };
  const mark = i => lines.forEach((d, n) => d.classList.toggle('on', n === i));

  async function run(from = 0) {
    const my = ++token;
    stopSpeech();
    setPlaying(true);
    for (let i = from; i < x.lines.length; i++) {
      if (my !== token) return;
      mark(i);
      const r = await playLine(x.lines[i], { rate, ...styleFor(x.lines[i].who) });
      if (my !== token || r === 'canceled') return;
      if (r === 'novoice' || r === 'unsupported') { toast(t(r === 'novoice' ? 'speech.noVoice' : 'speech.unsupported')); break; }
    }
    if (my === token) { mark(-1); setPlaying(false); }
  }
  play.onclick = () => { if (playLabel.textContent === t('listen.stop')) { token++; stopSpeech(); mark(-1); setPlaying(false); } else run(0); };

  const speed = el.querySelector('#speed');
  speed.onclick = () => { const slow = speed.getAttribute('aria-pressed') !== 'true'; speed.setAttribute('aria-pressed', String(slow)); rate = slow ? 0.65 : 0.9; };

  const linesBox = el.querySelector('#lines'), script = el.querySelector('#script');
  script.onclick = () => { linesBox.hidden = !linesBox.hidden; script.textContent = t(linesBox.hidden ? 'listen.showScript' : 'listen.hideScript'); };
  linesBox.addEventListener('click', e => { const d = e.target.closest('.dline'); if (d) run(Number(d.dataset.i)); });

  return () => { token++; stopSpeech(); };
}

// Comprehension questions for a dialogue (called by the listening router for #/listening/<id>/quiz).
export function questions(el, x, opts = {}) {
  runQuiz(el, {
    questions: x.questions, mode: 'practice', backHref: opts.backHref || '#/listening/' + x.id,
    onFinish: async r => {
      const p = await saveAttempt('listening', x.id, r.correct, r.total);
      await opts.onFinish?.(r);
      return t(p.last >= 70 ? 'listen.passed' : 'listen.notPassed');
    }
  });
}
