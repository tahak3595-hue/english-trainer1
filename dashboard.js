import { settings } from '../state.js';
import { getSummary } from '../db/activity.js';
import { todayStatus } from '../db/dailyRepo.js';
import { t } from '../i18n.js';
import { all } from '../router.js';
import { icon } from '../ui/components.js';
import { weeklyChart } from '../ui/charts.js';

const EMPTY = { wordsLearned: 0, lessonsDone: 0, streak: 0, todayMinutes: 0, dueWords: 0, week: [0, 0, 0, 0, 0, 0, 0] };

export async function render(el) {
  const [s, day] = await Promise.all([getSummary().catch(() => EMPTY), todayStatus().catch(() => ({ done: 0, total: 6, completed: false }))]);
  if (el.dataset.route !== 'home') return; // person navigated away while loading
  const goal = settings.goal;
  const pct = Math.min(100, Math.round((s.todayMinutes / goal) * 100));
  const C = 2 * Math.PI * 44;
  const rtl = settings.lang === 'ar';

  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    days.push(new Intl.DateTimeFormat(settings.lang, { weekday: 'short' }).format(d));
  }
  const weekTotal = s.week.reduce((a, b) => a + b, 0);

  const tiles = all().filter(r => r.tile).map(r =>
    `<a class="tile" href="#/${r.path}">${icon(r.tile.icon)}<span>${t(r.tile.labelKey)}</span></a>`).join('');

  const stat = (ic, num, key) =>
    `<div class="card stat">${icon(ic, 22)}<span class="num">${num}</span><span class="lbl">${t(key)}</span></div>`;

  el.innerHTML = `
    <div class="stack">
      <section class="hero" aria-label="${t('home.goal')}">
        <div class="ring">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle class="track" cx="50" cy="50" r="44" fill="none" stroke-width="9"/>
            <circle class="bar" cx="50" cy="50" r="44" fill="none" stroke-width="9" stroke-linecap="round"
              stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct / 100)}"/>
          </svg>
          <div class="ring-label">${pct}%</div>
        </div>
        <div class="hero-text">
          <span class="hello">${t('home.welcome')}</span>
          <span class="chip">${t('home.level')}: ${settings.level} · ${t('level.' + settings.level + '.name')}</span>
          <span class="sub">${t('home.minToday', { done: s.todayMinutes, goal })}</span>
        </div>
      </section>

      <p class="empty" style="margin:-4px 2px 0">${t('home.levelNote')}</p>

      <section class="grid-2">
        ${stat('book', s.wordsLearned, 'stat.words')}
        ${stat('check', s.lessonsDone, 'stat.lessons')}
        ${stat('flame', s.streak, 'stat.streak')}
        ${stat('refresh', s.dueWords, 'stat.revise')}
      </section>

      <section class="list">
        <a class="skill-card" href="#/daily">${icon('calendar', 26)}<span class="grow"><span class="w">${t('daily.title')}</span><br>
          <span class="tr">${day.completed ? t('daily.completedToday') : t('daily.steps', { n: day.done, total: day.total })}</span>
          <span class="pbar slim"><span style="width:${(day.done / day.total) * 100}%"></span></span></span></a>
        <a class="skill-card" href="#/revision">${icon('refresh', 26)}<span class="grow"><span class="w">${t('rev.title')}</span><br>
          <span class="tr">${t('dash.revise', { n: s.dueWords })}</span></span></a>
      </section>

      ${tiles ? `<section><h2 style="margin-bottom:10px">${t('home.explore')}</h2><div class="tiles">${tiles}</div></section>` : ''}

      <section class="card">
        <h2>${t('home.week')} <a class="more" href="#/stats">${t('stats.title')} ›</a></h2>
        ${weeklyChart(s.week, days, goal, rtl)}
        ${weekTotal === 0 ? `<p class="empty">${t('home.weekEmpty')}</p>` : ''}
      </section>
    </div>`;
}
