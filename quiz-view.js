// Reusable quiz runner. Question types:
//   { type:'mcq',   q, options:[...], answer:index, why }
//   { type:'order', words:[correct order], why }
// mode 'practice': instant feedback after every question.
// mode 'quiz': no feedback until the results screen.
import { t } from '../i18n.js';
import { icon } from './components.js';
import { esc, shuffle } from './text.js';
import { speak } from '../core/speech.js';

const back = href => `<a class="back" href="${href}"><span class="flip">${icon('back', 20)}</span>${t('vocab.back')}</a>`;
const correctText = q => (q.type === 'order' ? q.words.join(' ') : q.options[q.answer]);

export function runQuiz(el, { questions, mode, backHref, onFinish }) {
  const instant = mode === 'practice';
  let i = 0;
  let rec = [];
  const rid = el.dataset.rid;
  const alive = () => el.dataset.rid === rid;

  function start() { i = 0; rec = []; draw(); }

  function draw() {
    const q = questions[i];
    el.innerHTML = `${back(backHref)}
      <div class="pbar"><span style="width:${(i / questions.length) * 100}%"></span></div>
      <p class="count">${t('test.q', { n: i + 1, total: questions.length })}</p>
      <section class="quiz"><div id="body"></div><div id="fb"></div><div id="ctl"></div></section>`;
    q.type === 'order' ? drawOrder(q) : drawMcq(q);
  }

  const nextLabel = () => t(i + 1 < questions.length ? 'test.next' : 'test.finish');
  function advance() { i++; i < questions.length ? draw() : finish(); }

  function feedback(q, ok) {
    const fb = el.querySelector('#fb');
    fb.innerHTML = `<p class="verdict ${ok ? 'ok' : 'bad'}">${t(ok ? 'quiz.correct' : 'quiz.incorrect')}</p>
      ${ok ? '' : `<p class="answer-line" dir="ltr" lang="en"><b>${t('quiz.answerIs')}:</b> ${esc(correctText(q))}</p>`}
      <p class="why" dir="rtl" lang="ar">${esc(q.why)}</p>`;
    const ctl = el.querySelector('#ctl');
    ctl.innerHTML = `<button type="button" class="btn" id="next">${nextLabel()}</button>`;
    ctl.querySelector('#next').onclick = advance;
  }

  function drawMcq(q) {
    const text = esc(q.q).replace('___', '<span class="blank"></span>');
    const qAr = q.qLang === 'ar', oAr = q.optLang === 'ar';
    const audio = q.speak ? `<button type="button" class="btn secondary" id="hear">${icon('speaker', 20)} <span>${t('vocab.speak')}</span></button>` : '';
    el.querySelector('#body').innerHTML = `${q.prompt ? `<p class="prompt">${esc(q.prompt)}</p>` : ''}
      <p class="q-text" dir="${qAr ? 'rtl' : 'ltr'}" lang="${qAr ? 'ar' : 'en'}">${text}</p>${audio}
      <div class="opts">${q.options.map((o, n) => `<button type="button" class="opt" dir="${oAr ? 'rtl' : 'ltr'}" lang="${oAr ? 'ar' : 'en'}" data-n="${n}">${esc(o)}</button>`).join('')}</div>`;
    if (q.speak) {
      const play = () => speak(q.speak, 0.8).then(r => { if (r === 'novoice' || r === 'unsupported') el.querySelector('#fb').innerHTML = `<p class="note">${t('speech.noVoice')}</p>`; });
      el.querySelector('#hear').onclick = play;
      play();
    }
    const btns = [...el.querySelectorAll('.opt')];
    const ctl = el.querySelector('#ctl');
    btns.forEach(b => b.onclick = () => {
      const n = Number(b.dataset.n);
      const ok = n === q.answer;
      if (instant) {
        btns.forEach(x => { x.disabled = true; });
        btns[q.answer].classList.add('ok');
        if (!ok) b.classList.add('bad');
        rec[i] = { ok, picked: q.options[n] };
        feedback(q, ok);
        return;
      }
      btns.forEach(x => x.classList.toggle('sel', x === b));
      ctl.innerHTML = `<button type="button" class="btn" id="next">${nextLabel()}</button>`;
      ctl.querySelector('#next').onclick = () => { rec[i] = { ok, picked: q.options[n] }; advance(); };
    });
  }

  function drawOrder(q) {
    let tokens = q.words.map((w, id) => ({ id, w }));
    do { tokens = shuffle(tokens); } while (tokens.map(x => x.w).join(' ') === q.words.join(' '));
    const placed = [];
    el.querySelector('#body').innerHTML = `<p class="prompt">${t('quiz.order')}</p>
      ${q.hintAr ? `<p class="hint" dir="rtl" lang="ar">${esc(q.hintAr)}</p>` : ''}
      <div class="order-area" id="area" dir="ltr" lang="en"></div>
      <div class="order-bank" id="bank" dir="ltr" lang="en"></div>`;
    const area = el.querySelector('#area'), bank = el.querySelector('#bank'), ctl = el.querySelector('#ctl');
    let locked = false;

    function paint() {
      const tok = id => tokens.find(x => x.id === id);
      area.innerHTML = placed.map(id => `<button type="button" class="token" data-id="${id}">${esc(tok(id).w)}</button>`).join('');
      bank.innerHTML = tokens.filter(x => !placed.includes(x.id)).map(x => `<button type="button" class="token" data-id="${x.id}">${esc(x.w)}</button>`).join('');
      if (!locked) {
        area.querySelectorAll('.token').forEach(b => b.onclick = () => { placed.splice(placed.indexOf(Number(b.dataset.id)), 1); paint(); });
        bank.querySelectorAll('.token').forEach(b => b.onclick = () => { placed.push(Number(b.dataset.id)); paint(); });
        const full = placed.length === tokens.length;
        ctl.innerHTML = full ? `<button type="button" class="btn" id="go">${instant ? t('quiz.check') : nextLabel()}</button>` : '';
        if (full) ctl.querySelector('#go').onclick = submit;
      }
    }

    function submit() {
      const answer = placed.map(id => tokens.find(x => x.id === id).w).join(' ');
      const ok = answer === q.words.join(' ');
      rec[i] = { ok, picked: answer };
      if (!instant) return advance();
      locked = true;
      area.classList.add(ok ? 'ok' : 'bad');
      paint();
      feedback(q, ok);
    }
    paint();
  }

  async function finish() {
    const correct = rec.filter(r => r.ok).length;
    const total = questions.length;
    const items = questions.map((q, n) => ({ q, ...rec[n] }));
    let msg = '';
    try { msg = (await onFinish?.({ correct, total, items })) || ''; } catch { /* results still shown */ }
    if (!alive()) return;
    const wrong = items.filter(x => !x.ok);
    el.innerHTML = `${back(backHref)}
      <section class="stack">
        <div class="hero score"><div class="ring-label static">${correct}/${total}</div>
          <div class="hero-text"><span class="hello">${t('test.score')}: ${Math.round((correct / total) * 100)}%</span>
          <span class="sub">${t('test.correct')}: ${correct} · ${t('test.wrong')}: ${total - correct}</span></div></div>
        ${msg ? `<div class="card verdict-card">${esc(msg)}</div>` : ''}
        ${wrong.length ? `<section class="card"><h2>${t('test.review')}</h2><div class="review">
          ${wrong.map(x => `<div class="review-row">
            <p dir="ltr" lang="en"><b>${esc(x.q.type === 'order' ? t('quiz.order') : x.q.q)}</b></p>
            <p dir="ltr" lang="en" class="bad-text">${t('quiz.yours')}: ${esc(x.picked)}</p>
            <p dir="ltr" lang="en" class="ok-text">${t('quiz.answerIs')}: ${esc(correctText(x.q))}</p>
            <p class="why" dir="rtl" lang="ar">${esc(x.q.why)}</p></div>`).join('')}</div></section>`
          : `<p class="empty">${t('quiz.perfect')}</p>`}
        <button type="button" class="btn" id="retry">${t('quiz.retry')}</button>
      </section>`;
    el.querySelector('#retry').onclick = start;
  }

  start();
}
