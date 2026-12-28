import { t } from '../i18n.js';
import { loadExercises } from '../db/contentRepo.js';
import { getProgressMap, saveAttempt } from '../db/progressRepo.js';
import { startTimer } from '../core/timer.js';
import { runQuiz } from '../ui/quiz-view.js';
import { en, ar, stale } from '../ui/text.js';
import editor from './writing/editor.js';

const SETS = ['ordering', 'construction', 'missing', 'correction'];

export function render(el, parts) {
  const [id] = parts;
  if (!id) { list(el); return; }
  return open(el, id);
}

async function list(el) {
  const rid = el.dataset.rid;
  const [items, prog] = await Promise.all([loadExercises(), getProgressMap('writing')]);
  if (stale(el, rid)) return;
  const status = x => {
    const p = prog.get(x.id);
    if (p?.completed) return `<span class="status done">✓ ${t('write.completed')}</span>`;
    if (p?.text) return `<span class="status">${t('write.saved')}</span>`;
    if (p?.best) return `<span class="status">${t('gram.best', { n: p.best })}</span>`;
    return `<span class="status">${t('gram.notStarted')}</span>`;
  };
  const row = x => `<a class="lesson-row" href="#/writing/${x.id}"><span class="lvl">${x.level}</span>
    <span class="grow"><span class="w">${en(x.title)}</span><br><span class="tr">${ar(x.titleAr)}</span><br>
    <span class="status">${t('wtype.' + x.type)} · </span>${status(x)}</span></a>`;
  const sets = items.filter(x => SETS.includes(x.type)), tasks = items.filter(x => !SETS.includes(x.type));
  el.innerHTML = `
    <div class="page-head"><h1>${t('write.title')}</h1><p>${t('write.sub')}</p></div>
    <div class="stack">
      <h2>${t('write.sets')}</h2><div class="list">${sets.map(row).join('')}</div>
      <h2>${t('write.tasks')}</h2><div class="list">${tasks.map(row).join('')}</div>
    </div>`;
}

function open(el, id) {
  const rid = el.dataset.rid;
  const timer = startTimer('writing');
  let flush = null;
  (async () => {
    const x = (await loadExercises()).find(e => e.id === id);
    if (stale(el, rid)) return;
    if (!x) { el.innerHTML = `<p class="empty">${t('gram.notFound')}</p>`; return; }
    if (SETS.includes(x.type)) {
      runQuiz(el, {
        questions: x.questions, mode: 'practice', backHref: '#/writing',
        onFinish: async r => {
          const p = await saveAttempt('writing', x.id, r.correct, r.total);
          return t(p.last >= 70 ? 'write.setPassed' : 'write.setNotPassed');
        }
      });
    } else {
      flush = await editor(el, x, rid);
    }
  })().catch(() => { if (!stale(el, rid)) el.innerHTML = `<p class="empty">${t('msg.failed')}</p>`; });
  return () => { timer.stop(); flush?.(); };
}
