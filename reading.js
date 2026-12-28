import { t } from '../i18n.js';
import { loadReadings } from '../db/contentRepo.js';
import { getProgressMap, saveAttempt } from '../db/progressRepo.js';
import { LEVELS } from '../core/categories.js';
import { startTimer } from '../core/timer.js';
import { runQuiz } from '../ui/quiz-view.js';
import { en, ar, stale } from '../ui/text.js';
import reader from './reading/reader.js';

const view = { level: 'all' };

export function render(el, parts) {
  const [id, sub] = parts;
  if (!id) { list(el); return; }
  if (sub === 'quiz') return quiz(el, id);
  return reader(el, id);
}

async function list(el) {
  const rid = el.dataset.rid;
  const [texts, prog] = await Promise.all([loadReadings(), getProgressMap('reading')]);
  if (stale(el, rid)) return;
  const levels = LEVELS.filter(l => texts.some(x => x.level === l));
  const shown = texts.filter(x => view.level === 'all' || x.level === view.level);
  const chip = (v, label) => `<button type="button" class="chip-btn" data-level="${v}" aria-pressed="${view.level === v}">${label}</button>`;
  const status = x => {
    const p = prog.get(x.id);
    if (p?.completed) return `<span class="status done">✓ ${t('read.done')}</span>`;
    if (p) return `<span class="status">${t('gram.best', { n: p.best })}</span>`;
    return `<span class="status">${t('gram.notStarted')}</span>`;
  };
  el.innerHTML = `
    <div class="page-head"><h1>${t('read.title')}</h1><p>${t('read.count', { n: texts.length })}</p></div>
    <div class="stack">
      <div class="chips" id="levels">${chip('all', t('vocab.all'))}${levels.map(l => chip(l, l)).join('')}</div>
      <div class="list">${shown.length ? shown.map(x => `
        <a class="lesson-row" href="#/reading/${x.id}"><span class="lvl">${x.level}</span>
          <span class="grow"><span class="w">${en(x.title)}</span><br><span class="tr">${ar(x.titleAr)}</span><br>
          <span class="status">${t('read.min', { n: x.minutes })} · </span>${status(x)}</span></a>`).join('') : `<p class="empty">${t('gram.none')}</p>`}</div>
    </div>`;
  el.querySelector('#levels').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    view.level = b.dataset.level; list(el);
  });
}

function quiz(el, id) {
  const rid = el.dataset.rid;
  const timer = startTimer('reading');
  (async () => {
    const x = (await loadReadings()).find(r => r.id === id);
    if (stale(el, rid)) return;
    if (!x) { el.innerHTML = `<p class="empty">${t('read.notFound')}</p>`; return; }
    runQuiz(el, {
      questions: x.questions, mode: 'practice', backHref: '#/reading/' + id,
      onFinish: async r => {
        const p = await saveAttempt('reading', x.id, r.correct, r.total);
        return t(p.last >= 70 ? 'read.passed' : 'read.notPassed') + (p.completed ? '' : ' ' + t('read.passNote'));
      }
    });
  })().catch(() => { if (!stale(el, rid)) el.innerHTML = `<p class="empty">${t('msg.failed')}</p>`; });
  return () => timer.stop();
}
