// SM-2 spaced repetition (pure functions, no storage, no UI).
// Answers: 'again' | 'hard' | 'good' | 'easy'. Quality mapping: 1 / 3 / 4 / 5.
export const DAY = 86400000;
export const MIN = 60000;
const QUALITY = { again: 1, hard: 3, good: 4, easy: 5 };
export const ANSWERS = Object.keys(QUALITY);

export function newCard(wordId, now = Date.now()) {
  return { wordId, ease: 2.5, interval: 0, reps: 0, lapses: 0, due: now, status: 'new', last: 0 };
}

// new | learning | difficult | familiar | mastered
export function statusOf(c) {
  if (!c || (c.reps === 0 && c.lapses === 0)) return 'new';
  if ((c.lapses >= 3 && c.interval < 21) || c.ease < 1.8) return 'difficult';
  if (c.interval >= 30) return 'mastered';
  if (c.interval >= 7) return 'familiar';
  return 'learning';
}

export function grade(card, answer, now = Date.now()) {
  const q = QUALITY[answer];
  if (q === undefined) throw new Error('Unknown answer: ' + answer);
  const c = { ...card };

  if (answer === 'again') {
    c.reps = 0;
    c.lapses += 1;
    c.interval = 0;
    c.ease = Math.max(1.3, c.ease - 0.2);
    c.due = now + 10 * MIN;                     // a missed word comes back in 10 minutes
  } else {
    c.reps += 1;
    if (c.reps === 1) c.interval = answer === 'easy' ? 3 : 1;
    else if (c.reps === 2) c.interval = answer === 'hard' ? 3 : answer === 'easy' ? 8 : 6;
    else {
      const mult = answer === 'hard' ? 1.2 : answer === 'good' ? c.ease : c.ease * 1.3;
      c.interval = Math.max(c.interval + 1, Math.round(c.interval * mult));
    }
    c.ease = Math.max(1.3, c.ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
    c.due = now + c.interval * DAY;
  }
  c.last = now;
  c.status = statusOf(c);
  return c;
}
