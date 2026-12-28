import { t } from '../../i18n.js';
import { icon, toast } from '../../ui/components.js';
import { saveAttempt } from '../../db/progressRepo.js';
import { playLine, stopSpeech } from '../../core/speech.js';
import { compareWords } from '../../core/diff.js';
import { esc, en, stale } from '../../ui/text.js';
import { voiceBanner, checkVoice } from '../listening.js';

export default async function dictation(el, x, rid) {
  let i = 0, correct = 0, checked = false;
  const results = [];

  const back = `<a class="back" href="#/listening"><span class="flip">${icon('back', 20)}</span>${t('vocab.back')}</a>`;
  const say = async slow => {
    stopSpeech();
    const r = await playLine(x.sentences[i], { rate: slow ? 0.6 : 0.9 });
    if (r === 'novoice') toast(t('speech.noVoice'));
    if (r === 'unsupported') toast(t('speech.unsupported'));
  };

  function draw() {
    const s = x.sentences[i];
    checked = false;
    el.innerHTML = `${back}
      <div class="pbar"><span style="width:${(i / x.sentences.length) * 100}%"></span></div>
      <p class="count">${t('test.q', { n: i + 1, total: x.sentences.length })}</p>
      <section class="quiz">${voiceBanner()}
        <p class="prompt">${t('dict.how')}</p>
        <div class="row wrap">
          <button type="button" class="btn" id="p1">${icon('speaker', 20)} <span>${t('vocab.speak')}</span></button>
          <button type="button" class="btn secondary" id="p2">${icon('slow', 20)} <span>${t('dict.slow')}</span></button>
        </div>
        <textarea id="ans" dir="ltr" lang="en" rows="3" autocapitalize="none" autocomplete="off" spellcheck="false" placeholder="${t('dict.placeholder')}"></textarea>
        <div id="fb"></div><div id="ctl"><button type="button" class="btn" id="check">${t('quiz.check')}</button></div>
      </section>`;
    checkVoice(el);
    el.querySelector('#p1').onclick = () => say(false);
    el.querySelector('#p2').onclick = () => say(true);
    el.querySelector('#check').onclick = check;
    say(false);   // play once automatically
  }

  function check() {
    if (checked) return;
    const box = el.querySelector('#ans');
    const s = x.sentences[i];
    const cmp = compareWords(box.value, s.en);
    checked = true;
    box.readOnly = true;
    if (cmp.ok) correct++;
    results.push(cmp.ok);
    el.querySelector('#fb').innerHTML = `
      <p class="verdict ${cmp.ok ? 'ok' : 'bad'}">${t(cmp.ok ? 'quiz.correct' : 'quiz.incorrect')}</p>
      <p dir="ltr" lang="en" class="marks">${cmp.marks.map(m => `<span class="mk ${m.state}">${esc(m.w)}</span>`).join(' ')}</p>
      <p class="note">${t('dict.legend')}</p>
      <p class="answer-line" dir="ltr" lang="en"><b>${t('quiz.answerIs')}:</b> ${esc(s.en)}</p>
      <p class="why" dir="rtl" lang="ar">${esc(s.ar)}</p>`;
    const ctl = el.querySelector('#ctl');
    ctl.innerHTML = `<button type="button" class="btn" id="next">${t(i + 1 < x.sentences.length ? 'test.next' : 'test.finish')}</button>`;
    ctl.querySelector('#next').onclick = () => { i++; i < x.sentences.length ? draw() : finish(); };
  }

  async function finish() {
    stopSpeech();
    let msg = '';
    try {
      const p = await saveAttempt('listening', x.id, correct, x.sentences.length);
      msg = t(p.last >= 70 ? 'listen.passed' : 'listen.notPassed');
    } catch { /* score still shown */ }
    if (stale(el, rid)) return;
    el.innerHTML = `${back}<section class="stack">
      <div class="hero score"><div class="ring-label static">${correct}/${x.sentences.length}</div>
        <div class="hero-text"><span class="hello">${t('test.score')}: ${Math.round((correct / x.sentences.length) * 100)}%</span></div></div>
      ${msg ? `<div class="card verdict-card">${esc(msg)}</div>` : ''}
      <button type="button" class="btn" id="again">${t('quiz.retry')}</button></section>`;
    el.querySelector('#again').onclick = () => { i = 0; correct = 0; results.length = 0; draw(); };
  }

  draw();
  return () => stopSpeech();
}
