// A short, balanced diagnostic across A1-C1. This is a preliminary estimate,
// not a formal CEFR certificate; the longer per-level check remains available.
import { t } from '../../i18n.js';
import { icon } from '../../ui/components.js';
import { runQuiz } from '../../ui/quiz-view.js';
import { shuffle, stale } from '../../ui/text.js';
import { startTimer } from '../../core/timer.js';
import { vocabQuestion } from '../../core/vocabQuiz.js';
import { PLACEMENT_LEVELS, estimatePlacement } from '../../core/placement.js';
import { loadWords, saveQuiz } from '../../db/vocabRepo.js';
import { loadLessons } from '../../db/grammarRepo.js';
import { loadReadings } from '../../db/contentRepo.js';

const BACK = '#/stats';
const back = () => `<a class="back" href="${BACK}"><span class="flip">${icon('back', 20)}</span>${t('vocab.back')}</a>`;

async function collect() {
  const [words, lessons, readings] = await Promise.all([loadWords(), loadLessons(), loadReadings()]);
  const questions = [];
  for (const level of PLACEMENT_LEVELS) {
    const vocab = shuffle(words.filter(w => w.level === level)).slice(0, 3)
      .map((w, i) => ({ ...vocabQuestion(w, words, i % 2 === 0), level }));
    const grammarPool = shuffle(lessons.filter(x => x.level === level).flatMap(x => x.quiz));
    const readPool = shuffle(readings.filter(x => x.level === level).flatMap(x => x.questions));
    const grammar = grammarPool.slice(0, 3).map(q => ({ ...q, level }));
    const reading = readPool.slice(0, 5).map(q => ({ ...q, level }));
    // Keep eight questions per band. C1 currently has no dedicated grammar file,
    // so its remaining questions come from C1 reading comprehension.
    const band = [...vocab, ...grammar, ...reading].slice(0, 8);
    if (band.length < 8) throw new Error(`Not enough placement questions for ${level}`);
    questions.push(...band);
  }
  return shuffle(questions);
}

export default function placement(el) {
  const rid = el.dataset.rid;
  const timer = startTimer('levelcheck');
  collect().then(questions => {
    if (stale(el, rid)) return;
    runQuiz(el, {
      questions, mode: 'quiz', backHref: BACK,
      onFinish: async result => {
        const scores = Object.fromEntries(PLACEMENT_LEVELS.map(level => {
          const band = result.items.filter(x => x.q.level === level);
          return [level, { total: band.length, correct: band.filter(x => x.ok).length }];
        }));
        const estimate = estimatePlacement(scores);
        await saveQuiz({
          ts: Date.now(), type: 'levelcheck', level: estimate.estimate || 'A1',
          total: result.total, correct: result.correct,
          items: result.items.map(x => ({ level: x.q.level, ok: x.ok, ...(x.q.wordId ? { wordId: x.q.wordId } : {}) }))
        });
        const detail = estimate.rows.map(x => `${x.level}: ${x.correct}/${x.total} (${x.accuracy}%)`).join(' · ');
        return `${t('placement.result', { level: estimate.estimate || t('placement.below'), threshold: estimate.threshold })}\n${detail}\n${t('placement.caveat')}`;
      }
    });
  }).catch(() => { if (!stale(el, rid)) el.innerHTML = `${back()}<p class="empty">${t('msg.failed')}</p>`; });
  return () => timer.stop();
}
