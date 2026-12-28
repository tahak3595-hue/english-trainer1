import { t } from '../../i18n.js';
import { loadWords, gradeWord, saveQuiz } from '../../db/vocabRepo.js';
import { startTimer } from '../../core/timer.js';
import { matches, en, ar, esc, stale, backLink, shuffle } from './shared.js';

const QUESTIONS = 10;

export default function vocabTest(el) {
  const rid = el.dataset.rid;
  const timer = startTimer('vocab-test');
  run(el, rid).catch(() => { if (!stale(el, rid)) el.innerHTML = `${backLink()}<p class="empty">${t('msg.failed')}</p>`; });
  return () => timer.stop();
}

function build(pool, all) {
  return shuffle(pool).slice(0, QUESTIONS).map((w, n) => {
    const toAr = n % 2 === 0;                       // alternate English→Arabic and Arabic→English
    const text = x => (toAr ? x.ar : x.word);
    const seen = new Set([text(w)]);
    const wrong = [];
    for (const d of shuffle(all)) {
      if (wrong.length === 3) break;
      if (d.id === w.id || seen.has(text(d))) continue;
      seen.add(text(d)); wrong.push(d);
    }
    return { w, toAr, correct: text(w), options: shuffle([w, ...wrong]).map(text) };
  });
}

async function run(el, rid) {
  const all = await loadWords();
  if (stale(el, rid)) return;
  const pool = all.filter(matches);
  if (pool.length < 4 || all.length < 4) { el.innerHTML = `${backLink()}<p class="empty">${t('test.needMore')}</p>`; return; }

  const qs = build(pool, all);
  const results = [];
  let i = 0;

  function ask() {
    const q = qs[i];
    el.innerHTML = `${backLink()}
      <div class="pbar"><span style="width:${(i / qs.length) * 100}%"></span></div>
      <p class="count">${t('test.q', { n: i + 1, total: qs.length })}</p>
      <section class="quiz">
        <p class="prompt">${t(q.toAr ? 'test.question.en' : 'test.question.ar')}</p>
        <p class="big-word">${q.toAr ? en(q.w.word) : ar(q.w.ar)}</p>
        <div class="opts">${q.options.map(o => `<button type="button" class="opt" data-v="${esc(o)}">${q.toAr ? ar(o) : en(o)}</button>`).join('')}</div>
        <div id="fb"></div>
      </section>`;
    el.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      const ok = b.dataset.v === q.correct;
      results.push({ wordId: q.w.id, ok, picked: b.dataset.v });
      el.querySelectorAll('.opt').forEach(x => {
        x.disabled = true;
        if (x.dataset.v === q.correct) x.classList.add('ok');
      });
      if (!ok) b.classList.add('bad');
      const m = q.w.meanings[0];
      el.querySelector('#fb').innerHTML = `
        <p class="ex-en" dir="ltr" lang="en">${esc(m.example)}</p>
        <p class="ex-ar" dir="rtl" lang="ar">${esc(m.exampleAr)}</p>
        <button type="button" class="btn" id="next">${t(i + 1 < qs.length ? 'test.next' : 'test.finish')}</button>`;
      el.querySelector('#next').onclick = () => { i++; i < qs.length ? ask() : finish(); };
    });
  }

  async function finish() {
    const correct = results.filter(r => r.ok).length;
    try {
      await saveQuiz({ ts: Date.now(), type: 'vocab', total: results.length, correct, items: results.map(({ wordId, ok }) => ({ wordId, ok })) });
      for (const r of results.filter(r => !r.ok)) await gradeWord(r.wordId, 'again'); // missed words return sooner
    } catch { /* results still shown */ }
    const missed = qs.filter((q, n) => !results[n].ok);
    el.innerHTML = `${backLink()}
      <section class="stack">
        <div class="hero score"><div class="ring-label static">${correct}/${results.length}</div>
          <div class="hero-text"><span class="hello">${t('test.score')}: ${Math.round((correct / results.length) * 100)}%</span>
          <span class="sub">${t('test.correct')}: ${correct} · ${t('test.wrong')}: ${results.length - correct}</span></div></div>
        ${missed.length ? `<section class="card"><h2>${t('test.review')}</h2>
          <div class="review">${missed.map(q => `<div class="review-row"><span class="w">${en(q.w.word)}</span> ${ar(q.w.ar)}
            <p class="ex-en" dir="ltr" lang="en">${esc(q.w.meanings[0].example)}</p></div>`).join('')}</div>
          <p class="note">${t('test.wrongNote')}</p></section>` : ''}
        <button type="button" class="btn" id="again">${t('test.again')}</button>
      </section>`;
    el.querySelector('#again').onclick = () => run(el, el.dataset.rid).catch(() => {});
  }

  ask();
}
