import { t } from '../i18n.js';
import { loadWords, getCards } from '../db/vocabRepo.js';
import { statusOf, DAY, MIN } from '../core/srs.js';
import { startTimer } from '../core/timer.js';
import { stale, esc } from '../ui/text.js';
import { cardSession } from './vocab/cardsession.js';
import { backLink } from './vocab/shared.js';

const SESSION = 20;
const when = ms => {
  if (ms < 60 * MIN) return t('rev.inMin', { n: Math.max(1, Math.round(ms / MIN)) });
  if (ms < DAY) return t('rev.inHours', { n: Math.round(ms / (60 * MIN)) });
  return t('rev.inDays', { n: Math.round(ms / DAY) });
};

export function render(el, parts) {
  const rid = el.dataset.rid;
  const mode = parts[0];
  const timer = mode ? startTimer('revision') : null;
  (mode ? session(el, rid, mode) : overview(el, rid)).catch(() => { if (!stale(el, rid)) el.innerHTML = `${backLink('#/revision')}<p class="empty">${t('msg.failed')}</p>`; });
  return () => timer?.stop();
}

async function overview(el, rid) {
  const [words, cards] = await Promise.all([loadWords(), getCards()]);
  if (stale(el, rid)) return;
  const now = Date.now();
  const list = [...cards.values()];
  const due = list.filter(c => c.due <= now);
  const count = f => list.filter(c => f(c.due - now)).length;
  const by = s => list.filter(c => statusOf(c) === s).length;
  const difficult = by('difficult');
  const next = list.filter(c => c.due > now).sort((a, b) => a.due - b.due)[0];

  el.innerHTML = `
    <div class="page-head"><h1>${t('rev.title')}</h1><p>${t('rev.sub')}</p></div>
    <div class="stack">
      <section class="hero"><div class="hero-text"><span class="hello">${t('rev.dueNow')}: ${due.length}</span>
        <span class="sub">${t('rev.next24')}: ${count(d => d > 0 && d <= DAY)} · ${t('rev.next7')}: ${count(d => d > 0 && d <= 7 * DAY)}</span></div></section>
      ${due.length ? `<a class="btn linkbtn" href="#/revision/due">${t('rev.start')}</a>`
        : `<p class="empty">${list.length ? t('rev.none', { when: next ? when(next.due - now) : '—' }) : t('rev.noneYet')}</p>`}
      ${difficult ? `<a class="btn secondary linkbtn" href="#/revision/difficult">${t('rev.difficult')} (${difficult})</a>` : ''}
      <section class="card"><h2>${t('rev.status')}</h2><dl class="facts">
        <dt>${t('status.new')}</dt><dd>${Math.max(0, words.length - list.length)}</dd>
        ${['learning', 'difficult', 'familiar', 'mastered'].map(s => `<dt>${t('status.' + s)}</dt><dd>${by(s)}</dd>`).join('')}</dl></section>
      <a class="btn secondary linkbtn" href="#/vocab/flash">${t('vocab.flash')}</a>
    </div>`;
}

async function session(el, rid, mode) {
  const [words, cards] = await Promise.all([loadWords(), getCards()]);
  if (stale(el, rid)) return;
  const now = Date.now();
  const byId = new Map(words.map(w => [w.id, w]));
  const pick = (mode === 'difficult'
    ? [...cards.values()].filter(c => statusOf(c) === 'difficult').sort((a, b) => a.due - b.due)
    : [...cards.values()].filter(c => c.due <= now).sort((a, b) => a.due - b.due)).slice(0, SESSION);
  const deck = pick.map(c => byId.get(c.wordId)).filter(Boolean);
  if (!deck.length) { el.innerHTML = `${backLink('#/revision')}<p class="empty">${t('flash.empty')}</p>`; return; }
  cardSession(el, deck, cards, { backHref: '#/revision', again: () => session(el, el.dataset.rid, mode).catch(() => {}) });
}
