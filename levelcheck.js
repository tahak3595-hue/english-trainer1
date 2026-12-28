// A level check: mixed questions at ONE level. The answers become evidence for the level estimate.
import { t } from '../../i18n.js';
import { icon } from '../../ui/components.js';
import { runQuiz } from '../../ui/quiz-view.js';
import { shuffle, stale } from '../../ui/text.js';
import { startTimer } from '../../core/timer.js';
import { vocabQuestion } from '../../core/vocabQuiz.js';
import { LEVEL_ORDER } from '../../core/levels.js';
import { loadWords, saveQuiz } from '../../db/vocabRepo.js';
import { loadLessons } from '../../db/grammarRepo.js';
import { loadReadings } from '../../db/contentRepo.js';

const SIZE = 20, MIN = 10;
const back = href => `<a class="back" href="${href}"><span class="flip">${icon('back', 20)}</span>${t('vocab.back')}</a>`;

// Collect the questions available at a level: vocabulary + grammar quiz + reading comprehension.
async function buildQuestions(level) {
  const [words, lessons, readings] = await Promise.all([loadWords(), loadLessons(), loadReadings()]);
  const vocab = shuffle(words.filter(w => w.level === level)).slice(0, 10).map((w, i) => vocabQuestion(w, words, i % 2 === 0));
  const grammar = shuffle(lessons.filter(l => l.level === level).flatMap(l => l.quiz)).slice(0, 6);
  const read = shuffle(readings.filter(r => r.level === level).flatMap(r => r.questions)).slice(0, 6);
  return [...vocab, ...grammar, ...read].map(q => ({ ...q, level })).slice(0, SIZE);
}

export default function levelCheck(el, level) {
  const rid = el.dataset.rid;
  const timer = startTimer('levelcheck');
  (level ? start(el, rid, level) : pick(el, rid)).catch(() => { if (!stale(el, rid)) el.innerHTML = `${back('#/stats')}<p class="empty">${t('msg.failed')}</p>`; });
  return () => timer.stop();
}

async function pick(el, rid) {
  const counts = await Promise.all(LEVEL_ORDER.map(async l => (await buildQuestions(l)).length));
  if (stale(el, rid)) return;
  el.innerHTML = `${back('#/stats')}
    <div class="page-head"><h1>${t('stats.check')}</h1><p>${t('check.sub')}</p></div>
    <div class="list">${LEVEL_ORDER.map((l, i) => counts[i] >= MIN
      ? `<a class="lesson-row" href="#/stats/check/${l}"><span class="lvl">${l}</span><span class="grow"><span class="w">${t('level.' + l + '.name')}</span><br><span class="status">${t('check.questions', { n: counts[i] })}</span></span></a>`
      : `<div class="lesson-row is-off"><span class="lvl">${l}</span><span class="grow"><span class="w">${t('level.' + l + '.name')}</span><br><span class="status">${t('check.notEnough')}</span></span></div>`).join('')}</div>
    <p class="note">${t('check.note')}</p>`;
}

async function start(el, rid, level) {
  const qs = await buildQuestions(level);
  if (stale(el, rid)) return;
  if (qs.length < MIN) { el.innerHTML = `${back('#/stats/check')}<p class="empty">${t('check.notEnough')}</p>`; return; }
  runQuiz(el, {
    questions: shuffle(qs), mode: 'quiz', backHref: '#/stats/check',
    onFinish: async r => {
      await saveQuiz({ ts: Date.now(), type: 'levelcheck', level, total: r.total, correct: r.correct,
        items: r.items.map(x => ({ level, ok: x.ok, ...(x.q.wordId ? { wordId: x.q.wordId } : {}) })) });
      return t('check.saved');
    }
  });
}
