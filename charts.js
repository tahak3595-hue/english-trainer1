// Weekly activity bar chart (SVG, no libraries).
// minutes: 7 numbers, oldest first. labels: 7 day names. todayIndex: 6.
export function weeklyChart(minutes, labels, goal, rtl) {
  const W = 300, H = 140, base = 112, top = 10, bw = 26;
  const max = Math.max(goal, ...minutes, 1);
  const order = minutes.map((_, i) => i);
  if (rtl) order.reverse();           // newest day on the left in Arabic
  const step = W / 7;
  const goalY = base - ((goal / max) * (base - top));
  let out = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${labels.map((l, i) => `${l}: ${minutes[i]}`).join(', ')}">`;
  out += `<line class="goal" x1="0" x2="${W}" y1="${goalY}" y2="${goalY}"/>`;
  order.forEach((idx, pos) => {
    const m = minutes[idx];
    const h = m > 0 ? Math.max(4, (m / max) * (base - top)) : 3;
    const x = pos * step + (step - bw) / 2;
    const cls = m === 0 ? 'bar zero' : idx === minutes.length - 1 ? 'bar today' : 'bar';
    out += `<rect class="${cls}" x="${x}" y="${base - h}" width="${bw}" height="${h}" rx="6"/>`;
    out += `<text x="${x + bw / 2}" y="${H - 8}">${labels[idx]}</text>`;
  });
  return out + '</svg>';
}

// Generic bar chart. values: numbers oldest-first. labels: same length ('' for none).
export function barChart(values, labels, { goal = 0, rtl = false, desc = '' } = {}) {
  const n = values.length, W = 300, H = 140, base = 112, top = 10;
  const step = W / n, bw = Math.min(26, step * 0.7);
  const max = Math.max(goal, ...values, 1);
  const order = values.map((_, i) => i);
  if (rtl) order.reverse();
  let out = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${desc}">`;
  if (goal) { const gy = base - (goal / max) * (base - top); out += `<line class="goal" x1="0" x2="${W}" y1="${gy}" y2="${gy}"/>`; }
  order.forEach((idx, pos) => {
    const v = values[idx];
    const h = v > 0 ? Math.max(3, (v / max) * (base - top)) : 2;
    const x = pos * step + (step - bw) / 2;
    const cls = v === 0 ? 'bar zero' : idx === n - 1 ? 'bar today' : 'bar';
    out += `<rect class="${cls}" x="${x}" y="${base - h}" width="${bw}" height="${h}" rx="${Math.min(6, bw / 3)}"/>`;
    if (labels[idx]) out += `<text x="${x + bw / 2}" y="${H - 8}">${labels[idx]}</text>`;
  });
  return out + '</svg>';
}
