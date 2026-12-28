import { t } from '../i18n.js';
import { loadLessons, getProgressMap, saveAttempt } from '../db/grammarRepo.js';
import { LEVELS } from '../core/categories.js';
import { startTimer } from '../core/timer.js';
import { runQuiz } from '../ui/quiz-view.js';
import { en, ar, stale } from '../ui/text.js';
import lesson from './grammar/lesson.js';

const view = { level: 'all' };

export function render(el, parts) {
  const [id, sub] = parts;
  if (!id) { list(el); return; }
  if (sub === 'practice' || sub === 'quiz') return session(el, id, sub);
  lesson(el, id);
}

async function list(el) {
  const rid = el.dataset.rid;
  const [lessons, prog] = await Promise.all([loadLessons(), getProgressMap()]);
  if (stale(el, rid)) return;

  const levels = LEVELS.filter(l => lessons.some(x => x.level === l));
  const shown = lessons.filter(l => view.level === 'all' || l.level === view.level);
  const chip = (v, label) => `<button type="button" class="chip-btn" data-level="${v}" aria-pressed="${view.level === v}">${label}</button>`;

  const status = l => {
    const p = prog.get(l.id);
    if (p?.completed) return `<span class="status done">✓ ${t('gram.completed')}</span>`;
    if (p) return `<span class="status">${t('gram.best', { n: p.best })}</span>`;
    return `<span class="status">${t('gram.notStarted')}</span>`;
  };

  el.innerHTML = `
    <div class="page-head"><h1>${t('gram.title')}</h1><p>${t('gram.count', { n: lessons.length })}</p></div>
    <div class="stack">
      <div class="chips" id="levels">${chip('all', t('vocab.all'))}${levels.map(l => chip(l, l)).join('')}</div>
      <div class="list">${shown.length ? shown.map(l => `
        <a class="lesson-row" href="#/grammar/${l.id}">
          <span class="lvl">${l.level}</span>
          <span class="grow"><span class="w">${en(l.title)}</span><br><span class="tr">${ar(l.titleAr)}</span><br>${status(l)}</span>
        </a>`).join('') : `<p class="empty">${t('gram.none')}</p>`}</div>
    </div>`;

  el.querySelector('#levels').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    view.level = b.dataset.level; list(el);
  });
}

function session(el, id, sub) {
  const rid = el.dataset.rid;
  const timer = startTimer('grammar');
  (async () => {
    const l = (await loadLessons()).find(x => x.id === id);
    if (stale(el, rid)) return;
    if (!l) { el.innerHTML = `<p class="empty">${t('gram.notFound')}</p>`; return; }
    const quiz = sub === 'quiz';
    runQuiz(el, {
      questions: quiz ? l.quiz : l.exercises,
      mode: quiz ? 'quiz' : 'practice',
      backHref: '#/grammar/' + id,
      onFinish: quiz ? async r => {
        const p = await saveAttempt(l.id, r.correct, r.total);
        return t(Math.round((r.correct / r.total) * 100) >= 70 ? 'gram.passed' : 'gram.notPassed') + (p.completed ? '' : ' ' + t('gram.passNote'));
      } : undefined
    });
  })().catch(() => { if (!stale(el, rid)) el.innerHTML = `<p class="empty">${t('msg.failed')}</p>`; });
  return () => timer.stop();
}
