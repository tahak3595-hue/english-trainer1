import { t } from '../i18n.js';
import { icon } from '../ui/components.js';
import { loadWords, favoriteIds } from '../db/vocabRepo.js';
import { CATEGORIES, LEVELS } from '../core/categories.js';
import { filters, matches, wordRow, stale, esc, bindSpeak } from './vocab/shared.js';
import detail from './vocab/detail.js';
import flashcards from './vocab/flashcards.js';
import vocabTest from './vocab/test.js';
import notebook from './vocab/notebook.js';
import favorites from './vocab/favorites.js';

export function render(el, parts) {
  switch (parts[0]) {
    case 'word': return detail(el, parts[1]);
    case 'flash': return flashcards(el);
    case 'test': return vocabTest(el);
    case 'notebook': return notebook(el);
    case 'favorites': return favorites(el);
    default: hub(el);
  }
}

async function hub(el) {
  const rid = el.dataset.rid;
  const [words, favs] = await Promise.all([loadWords(), favoriteIds()]);
  if (stale(el, rid)) return;

  const action = (href, ic, key) => `<a class="action" href="#/vocab/${href}">${icon(ic, 22)}<span>${t(key)}</span></a>`;
  const chip = (attr, val, label, on) => `<button type="button" class="chip-btn" ${attr}="${val}" aria-pressed="${on}">${label}</button>`;

  el.innerHTML = `
    <div class="page-head"><h1>${t('vocab.title')}</h1><p>${t('vocab.count', { n: words.length })}</p></div>
    <div class="stack">
      <div class="grid-2">
        ${action('flash', 'cards', 'vocab.flash')}<a class="action" href="#/revision">${icon('refresh', 22)}<span>${t('rev.title')}</span></a>${action('test', 'quiz', 'vocab.test')}
        ${action('notebook', 'pencil', 'vocab.notebook')}${action('favorites', 'star', 'vocab.favorites')}
      </div>
      <input class="search" type="search" id="q" placeholder="${t('vocab.search')}" value="${esc(filters.q)}" autocomplete="off" enterkeyhint="search">
      <div>
        <div class="chips" id="levels">${chip('data-level', 'all', t('vocab.all'), filters.level === 'all')}${LEVELS.map(l => chip('data-level', l, l, filters.level === l)).join('')}</div>
        <div class="chips" id="cats">${chip('data-cat', 'all', t('vocab.all'), filters.cat === 'all')}${CATEGORIES.map(c => chip('data-cat', c, t('cat.' + c), filters.cat === c)).join('')}</div>
      </div>
      <div id="list" class="list"></div>
    </div>`;

  const list = el.querySelector('#list');
  bindSpeak(list, words);
  function drawList() {
    const found = words.filter(matches);
    const slice = found.slice(0, filters.shown);
    list.innerHTML = found.length
      ? slice.map(w => wordRow(w, favs)).join('') +
        (found.length > slice.length ? `<button type="button" class="btn secondary" id="more">${t('vocab.more', { n: found.length - slice.length })}</button>` : '')
      : `<p class="empty">${t('vocab.none')}</p>`;
    list.querySelector('#more')?.addEventListener('click', () => { filters.shown += 40; drawList(); });
  }

  el.querySelector('#q').addEventListener('input', e => { filters.q = e.target.value; filters.shown = 40; drawList(); });
  const bind = (sel, attr, key) => el.querySelector(sel).addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    filters[key] = b.getAttribute(attr); filters.shown = 40;
    el.querySelectorAll(`${sel} button`).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    drawList();
  });
  bind('#levels', 'data-level', 'level');
  bind('#cats', 'data-cat', 'cat');
  drawList();
}
