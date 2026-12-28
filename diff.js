// Word-level comparison for dictation and spoken answers.
export const tokens = s => String(s).toLowerCase().replace(/[’‘]/g, "'").match(/[a-z0-9]+(?:'[a-z]+)?/g) || [];

// Aligns the person's words with the target (longest common subsequence).
// marks: [{ w, state: 'ok' | 'extra' | 'missing' }] in reading order.
export function compareWords(user, target) {
  const a = tokens(user), b = tokens(target);
  const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--)
    dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const marks = [];
  let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { marks.push({ w: a[i], state: 'ok' }); i++; j++; }
    else if (j < b.length && (i === a.length || dp[i][j + 1] >= dp[i + 1][j])) { marks.push({ w: b[j], state: 'missing' }); j++; }
    else { marks.push({ w: a[i], state: 'extra' }); i++; }
  }
  const ok = marks.every(m => m.state === 'ok');
  const accuracy = b.length ? Math.round((dp[0][0] / Math.max(a.length, b.length)) * 100) : 0;
  return { ok, accuracy, marks };
}
