import { t } from '../i18n.js';
import { settings } from '../state.js';
import { icon } from '../ui/components.js';
import { runQuiz } from '../ui/quiz-view.js';
import { esc, stale, shuffle } from '../ui/text.js';
import { startTimer } from '../core/timer.js';
import { vocabQuestion } from '../core/vocabQuiz.js';
import { loadWords, getCards, gradeWord, saveQuiz } from '../db/vocabRepo.js';
import { loadLessons } from '../db/grammarRepo.js';
import { loadReadings, loadListening } from '../db/contentRepo.js';
import { getProgressMap, saveAttempt } from '../db/progressRepo.js';
import { getSummary } from '../db/activity.js';
import * as repo from '../db/dailyRepo.js';
import { cardSession } from './vocab/cardsession.js';
import reader from './reading/reader.js';
import dialogue, { questions as dialogueQuestions } from './listening/dialogue.js';

const HUB = '#/daily';
const META = {
  words: ['cards', 'daily.step.words', 'daily.desc.words', 'words'],
  review: ['refresh', 'daily.step.review', 'daily.desc.review', 'review'],
  grammar: ['grammar', 'daily.step.grammar', 'daily.desc.grammar', 'grammar'],
  reading: ['read', 'daily.step.reading', 'daily.desc.reading', 'read'],
  listening: ['listen', 'daily.step.listening', 'daily.desc.listening', 'listen'],
  final: ['quiz', 'daily.step.final', 'daily.desc.final', 'final']
};

export function render(el, parts) {
  const [step] = parts;
  if (!step) { hub(el); return; }
  const rid = el.dataset.rid;
  const timer = startTimer('daily');
  let cleanup = null;
  run(el, step, rid).then(c => { cleanup = c; }).catch(() => { if (!stale(el, rid)) el.innerHTML = `<a class="back" href="${HUB}">${t('daily.back')}</a><p class="empty">${t('msg.failed')}</p>`; });
  return () => { timer.stop(); if (typeof cleanup === 'function') cleanup(); };
}

async function hub(el) {
  const rid = el.dataset.rid;
  const [rec, sum] = await Promise.all([repo.getToday(), getSummary()]);
  if (stale(el, rid)) return;
  const steps = rec?.steps || {};
  const done = repo.STEPS.filter(s => steps[s]).length;
  const next = repo.STEPS.find(s => !steps[s]);
  el.innerHTML = `
    <div class="page-head"><h1>${t('daily.title')}</h1><p>${t('daily.sub')}</p></div>
    <div class="stack">
      <section class="hero"><div class="hero-text">
        <span class="hello">${t('daily.steps', { n: done, total: repo.STEPS.length })}</span>
        <span class="sub">${t('daily.goalToday', { done: sum.todayMinutes, goal: settings.goal })}</span>
        <span class="sub">${t('daily.streak', { n: sum.streak })} · ${t('daily.days', { n: sum.completedDays })}</span></div></section>
      ${rec?.completed ? `<div class="card verdict-card">${t('daily.completedToday')}</div>` : ''}
      <div class="list">${repo.STEPS.map(s => {
        const [ic, name, desc, path] = META[s];
        return `<a class="skill-card ${steps[s] ? 'is-done' : ''}" href="#/daily/${path}">${icon(steps[s] ? 'check' : ic, 26)}
          <span class="grow"><span class="w">${t(name)}</span><br><span class="tr">${t(desc)}</span></span>
          <span class="status ${steps[s] ? 'done' : ''}">${steps[s] ? t('daily.done') : (s === next ? t('daily.start') : '')}</span></a>`;
      }).join('')}</div>
    </div>`;
}

const back = href => `<a class="back" href="${href}"><span class="flip">${icon('back', 20)}</span>${t('daily.back')}</a>`;
const note = (el, msg) => { el.innerHTML = `${back(HUB)}<p class="empty">${msg}</p>`; };

async function run(el, step, rid) {
  const rec = await repo.ensureToday();
  const [words, cards] = await Promise.all([loadWords(), getCards()]);
  if (stale(el, rid)) return null;
  const byId = new Map(words.map(w => [w.id, w]));
  const finishStep = async s => { await repo.markStep(s); return t('daily.stepDone'); };
  const continueLink = { nextHref: HUB, nextLabel: t('daily.back') };

  switch (step) {
    case 'words': {
      let ids = rec.picks.words;
      if (!ids) { ids = repo.pickNewWords(words, cards, settings.level); await repo.setPick('words', ids); }
      const deck = ids.map(id => byId.get(id)).filter(Boolean);
      if (!deck.length) { await repo.markStep('words'); return note(el, t('daily.noneNew')); }
      cardSession(el, deck, cards, { backHref: HUB, ...continueLink, onDone: () => finishStep('words') });
      return null;
    }
    case 'review': {
      let ids = rec.picks.review;
      if (!ids) { ids = repo.pickReview(words, cards); await repo.setPick('review', ids); }
      const deck = ids.map(id => byId.get(id)).filter(Boolean);
      if (!deck.length) { await repo.markStep('review'); return note(el, t('daily.noReview')); }
      cardSession(el, deck, cards, { backHref: HUB, ...continueLink, onDone: () => finishStep('review') });
      return null;
    }
    case 'grammar': {
      const lessons = await loadLessons();
      let id = rec.picks.grammar;
      if (!id) {
        const prog = await getProgressMap('grammar');
        id = repo.pickUnfinished(lessons, new Set([...prog].filter(([, p]) => p.completed).map(([k]) => k)), settings.level);
        if (id) await repo.setPick('grammar', id);
      }
      const l = lessons.find(x => x.id === id);
      if (!l) { await repo.markStep('grammar'); return note(el, t('daily.noContent')); }
      runQuiz(el, { questions: l.exercises, mode: 'practice', backHref: HUB, onFinish: () => finishStep('grammar') });
      return null;
    }
    case 'read':
    case 'readquiz': {
      const texts = await loadReadings();
      let id = rec.picks.reading;
      if (!id) {
        const prog = await getProgressMap('reading');
        id = repo.pickUnfinished(texts, new Set([...prog].filter(([, p]) => p.completed).map(([k]) => k)), settings.level);
        if (id) await repo.setPick('reading', id);
      }
      const x = texts.find(r => r.id === id);
      if (!x) { await repo.markStep('reading'); return note(el, t('daily.noContent')); }
      if (step === 'read') return reader(el, x.id, { backHref: HUB, quizHref: '#/daily/readquiz' });   // keeps the reader's cleanup
      runQuiz(el, { questions: x.questions, mode: 'practice', backHref: '#/daily/read',
        onFinish: async r => { await saveAttempt('reading', x.id, r.correct, r.total); return finishStep('reading'); } });
      return null;
    }
    case 'listen':
    case 'listenquiz': {
      const items = (await loadListening()).filter(x => x.kind === 'dialogue');
      let id = rec.picks.listening;
      if (!id) {
        const prog = await getProgressMap('listening');
        id = repo.pickUnfinished(items, new Set([...prog].filter(([, p]) => p.completed).map(([k]) => k)), settings.level);
        if (id) await repo.setPick('listening', id);
      }
      const x = items.find(d => d.id === id);
      if (!x) { await repo.markStep('listening'); return note(el, t('daily.noContent')); }
      if (step === 'listen') return dialogue(el, x, rid, { backHref: HUB, quizHref: '#/daily/listenquiz' });
      dialogueQuestions(el, x, { backHref: '#/daily/listen', onFinish: () => repo.markStep('listening') });
      return null;
    }
    case 'final': {
      const ids = [...(rec.picks.words || []), ...(rec.picks.review || [])];
      const studied = shuffle([...new Set(ids)]).map(id => byId.get(id)).filter(Boolean).slice(0, 8);
      const qs = studied.map((w, n) => vocabQuestion(w, words, n % 2 === 0));
      const lesson = (await loadLessons()).find(l => l.id === rec.picks.grammar);
      if (lesson) qs.push(...shuffle(lesson.quiz).slice(0, 2));
      if (!qs.length) { await repo.markStep('final'); return note(el, t('daily.noContent')); }
      runQuiz(el, { questions: shuffle(qs), mode: 'quiz', backHref: HUB,
        onFinish: async r => {
          await saveQuiz({ ts: Date.now(), type: 'daily', total: r.total, correct: r.correct, items: r.items.filter(x => x.q.wordId).map(x => ({ wordId: x.q.wordId, ok: x.ok })) });
          for (const x of r.items) if (x.q.wordId && !x.ok) await gradeWord(x.q.wordId, 'again');   // missed words return sooner
          const day = await repo.markStep('final');
          return t(day.completed ? 'daily.dayDone' : 'daily.stepDone');
        } });
      return null;
    }
    default: return note(el, t('daily.noContent'));
  }
}
