import { t } from '../i18n.js';
import { settings } from '../state.js';
import { loadStats } from '../db/statsRepo.js';
import { getSummary } from '../db/activity.js';
import { barChart } from '../ui/charts.js';
import { icon } from '../ui/components.js';
import { stale, esc } from '../ui/text.js';
import { filters } from './vocab/shared.js';
import levelCheck from './stats/levelcheck.js';
import placement from './stats/placement.js';

const TYPES = ['vocab', 'grammar', 'reading', 'listening', 'writing', 'daily', 'levelcheck'];
const fmtDate = ts => new Intl.DateTimeFormat(settings.lang, { day: 'numeric', month: 'short' }).format(ts);
const minutes = m => t('stats.min', { n: m });

export function render(el, parts) {
  if (parts[0] === 'check') return levelCheck(el, parts[1]);
  if (parts[0] === 'placement') return placement(el);
  overview(el).catch(() => { el.innerHTML = `<p class="empty">${t('msg.failed')}</p>`; });
}

const bar = (done, total) => `<span class="pbar slim"><span style="width:${total ? Math.min(100, (done / total) * 100) : 0}%"></span></span>`;

async function overview(el) {
  const rid = el.dataset.rid;
  const [s, sum] = await Promise.all([loadStats(), getSummary()]);
  if (stale(el, rid)) return;
  const rtl = settings.lang === 'ar';
  const dayName = new Intl.DateTimeFormat(settings.lang, { weekday: 'short' });
  const weekLabels = s.week.map(d => dayName.format(d.date));
  const monthLabels = s.month.map((d, i) => (i % 7 === 0 || i === 29 ? String(d.date.getDate()) : ''));
  const L = s.level;
  const acc = e => (e && e.total ? Math.round((e.correct / e.total) * 100) + '%' : '—');

  const stat = (ic, num, key) => `<div class="card stat">${icon(ic, 22)}<span class="num">${num}</span><span class="lbl">${t(key)}</span></div>`;
  const skill = (key, done, total, extra = '') => `<div class="skill-row"><span>${t(key)}</span><span class="status">${done} / ${total}${extra}</span>${bar(done, total)}</div>`;
  const sk = s.skills;

  el.innerHTML = `
    <div class="page-head"><h1>${t('stats.title')}</h1><p>${t('stats.sub')}</p></div>
    <div class="stack">
      <section class="grid-2">
        ${stat('clock', minutes(s.totalMinutes), 'stats.totalTime')}
        ${stat('clock', minutes(s.weekMinutes), 'stats.weekTime')}
        ${stat('flame', sum.streak, 'stat.streak')}
        ${stat('calendar', sum.completedDays, 'stats.completedDays')}
      </section>

      <section class="card" id="level">
        <h2>${t('stats.level')}</h2>
        <p class="big-level">${L.estimate ? `${L.estimate} · ${t('level.' + L.estimate + '.name')}` : t('stats.levelNone')}</p>
        <p class="note">${t('stats.levelNote', { n: 20, p: 70 })}</p>
        <div class="scroll"><table class="gt" dir="ltr"><thead><tr><th>${t('stats.lvl')}</th><th>${t('stats.answered')}</th><th>${t('stats.accuracy')}</th><th></th></tr></thead><tbody>
          ${L.rows.map(r => `<tr><td><b>${r.level}</b></td><td>${r.total}</td><td>${r.total ? r.acc + '%' : '—'}</td>
            <td>${{ reached: '✓ ' + t('stats.reached'), below: t('stats.below'), more: t('stats.moreNeeded', { n: r.needed }), none: '' }[r.state]}</td></tr>`).join('')}
        </tbody></table></div>
        <a class="btn linkbtn" href="#/stats/placement">${t('placement.start')}</a>
        <a class="btn secondary linkbtn" href="#/stats/check">${t('stats.check')}</a>
      </section>

      <section class="card"><h2>${t('home.week')}</h2>${barChart(s.week.map(d => d.minutes), weekLabels, { goal: settings.goal, rtl, desc: t('home.week') })}
        ${s.weekMinutes === 0 ? `<p class="empty">${t('home.weekEmpty')}</p>` : ''}</section>
      <section class="card"><h2>${t('stats.month')}</h2>${barChart(s.month.map(d => d.minutes), monthLabels, { goal: settings.goal, rtl, desc: t('stats.month') })}</section>

      <section class="card"><h2>${t('stats.progress')}</h2>
        ${skill('nav.vocab', sk.words.learned, sk.words.total, ` · ${t('stats.studied', { n: sk.words.studied })}`)}
        ${skill('nav.grammar', sk.grammar.done, sk.grammar.total)}
        ${skill('nav.reading', sk.reading.done, sk.reading.total)}
        ${skill('nav.listening', sk.listening.done, sk.listening.total)}
        ${skill('nav.writing', sk.writing.done, sk.writing.total)}</section>

      <section class="card"><h2>${t('stats.quizAccuracy')}</h2>
        <dl class="facts"><dt><b>${t('stats.overall')}</b></dt><dd>${acc(s.overall)}</dd>
          ${TYPES.filter(k => s.typeAcc[k]).map(k => `<dt>${t('qtype.' + k)}</dt><dd>${acc(s.typeAcc[k])}</dd>`).join('')}</dl>
        ${s.overall.total ? '' : `<p class="empty">${t('stats.noQuiz')}</p>`}</section>

      <section class="card"><h2>${t('stats.weak')}</h2>
        ${s.categories.length ? `<div class="list">${s.categories.slice(0, 3).map(c => `
          <button type="button" class="weak-row" data-cat="${esc(c.cat)}"><span class="grow"><b>${t('cat.' + c.cat)}</b><br>
            <span class="status">${t('stats.catLine', { acc: c.acc, n: c.total })}${c.difficult ? ' · ' + t('stats.catDifficult', { n: c.difficult }) : ''}</span></span>
            <span class="lvl">${t('stats.practise')}</span></button>`).join('')}</div>`
          : `<p class="empty">${t('stats.weakNone')}</p>`}</section>

      ${s.byActivity.length ? `<section class="card"><h2>${t('stats.timeBy')}</h2><dl class="facts">
        ${s.byActivity.map(a => `<dt>${t('act.' + a.activity)}</dt><dd>${minutes(a.minutes)}</dd>`).join('')}</dl></section>` : ''}

      <section class="card"><h2>${t('stats.history')}</h2>
        ${s.recent.length ? `<dl class="facts">${s.recent.map(r => `<dt>${fmtDate(r.ts)} · ${t('qtype.' + r.type)}</dt><dd>${r.correct}/${r.total}</dd>`).join('')}</dl>`
          : `<p class="empty">${t('stats.noQuiz')}</p>`}</section>
    </div>`;

  // Practise a weak category: filter Words by it and open flashcards.
  el.querySelectorAll('.weak-row').forEach(b => b.onclick = () => {
    filters.cat = b.dataset.cat; filters.level = 'all'; filters.q = ''; filters.shown = 40;
    location.hash = '#/vocab/flash';
  });
}
