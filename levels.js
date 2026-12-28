// Estimated CEFR level from real assessment answers. Lessons completed never raise the level.
//
// Rule: a level is "reached" when the person answered at least MIN_QUESTIONS questions at that
// level with at least PASS_RATE correct. The estimate is the highest reached level, unless a lower
// level with enough evidence (WEAK_MIN questions) was answered below WEAK_RATE, which blocks it.
export const LEVEL_ORDER = ['A1', 'A2', 'B1', 'B2', 'C1'];
export const MIN_QUESTIONS = 20;
export const PASS_RATE = 0.7;
export const WEAK_MIN = 10;
export const WEAK_RATE = 0.6;

// evidence: { A1: { total, correct }, ... }
export function estimateLevel(evidence) {
  const rows = LEVEL_ORDER.map(level => {
    const e = evidence[level] || { total: 0, correct: 0 };
    const acc = e.total ? e.correct / e.total : 0;
    let state = 'none';
    if (e.total >= MIN_QUESTIONS) state = acc >= PASS_RATE ? 'reached' : 'below';
    else if (e.total > 0) state = 'more';
    return { level, total: e.total, correct: e.correct, acc: Math.round(acc * 100), state, needed: Math.max(0, MIN_QUESTIONS - e.total) };
  });

  let estimate = null;
  rows.forEach((r, i) => {
    if (r.state !== 'reached') return;
    const blocked = rows.slice(0, i).some(l => l.total >= WEAK_MIN && l.correct / l.total < WEAK_RATE);
    if (!blocked) estimate = r.level;
  });
  return { estimate, rows };
}
