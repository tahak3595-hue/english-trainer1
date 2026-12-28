import { t } from '../../i18n.js';
import { icon } from '../../ui/components.js';
import { loadWords, favoriteIds, toggleFavorite, getCard } from '../../db/vocabRepo.js';
import { statusOf } from '../../core/srs.js';
import { en, ar, esc, stale, backLink, say, sayWord } from './shared.js';

export default async function detail(el, id) {
  const rid = el.dataset.rid;
  const [words, favs, card] = await Promise.all([loadWords(), favoriteIds(), getCard(id)]);
  if (stale(el, rid)) return;
  const w = words.find(x => x.id === id);
  if (!w) { el.innerHTML = `${backLink()}<p class="empty">${t('vocab.none')}</p>`; return; }

  const pos = p => (p ? t('pos.' + p) : '');
  const chips = (title, list) => list?.length
    ? `<div class="card"><h2>${title}</h2><div class="tags">${list.map(x => `<span class="tag">${en(x)}</span>`).join('')}</div></div>` : '';

  el.innerHTML = `
    ${backLink()}
    <div class="stack">
      <section class="word-hero">
        <div class="word-hero-top">
          <span class="lvl">${w.level}</span>
          <button type="button" class="icon-btn fav" id="fav" aria-pressed="${favs.has(w.id)}" aria-label="${t('vocab.fav.add')}">${icon('star', 24)}</button>
        </div>
        <h1 class="big-word">${en(w.word)}</h1>
        <div class="ipa-line">${en(w.ipa)}
          <button type="button" class="icon-btn" id="say" aria-label="${t('vocab.speak')}">${icon('speaker', 22)}</button></div>
        <p class="main-ar">${ar(w.ar)}</p>
        <p class="meta">${pos(w.pos)} · ${t('cat.' + w.category)} · ${t('vocab.status')}: ${t('status.' + statusOf(card))}</p>
      </section>

      <section class="stack" aria-label="${t('vocab.meanings')}">
        <h2>${t('vocab.meanings')}</h2>
        ${w.meanings.map(m => `
          <article class="meaning">
            <p class="m-ar">${ar(m.ar)} <span class="pos">${pos(m.pos || w.pos)}</span></p>
            <p class="ex-en" dir="ltr" lang="en">${esc(m.example)}
              <button type="button" class="icon-btn small" data-say="${esc(m.example)}" aria-label="${t('vocab.speak')}">${icon('speaker', 18)}</button></p>
            <p class="ex-ar" dir="rtl" lang="ar">${esc(m.exampleAr)}</p>
          </article>`).join('')}
      </section>
      ${chips(t('vocab.synonyms'), w.synonyms)}
      ${chips(t('vocab.antonyms'), w.antonyms)}
    </div>`;

  const favBtn = el.querySelector('#fav');
  const label = on => favBtn.setAttribute('aria-label', t(on ? 'vocab.fav.remove' : 'vocab.fav.add'));
  label(favs.has(w.id));
  favBtn.onclick = async () => { const on = await toggleFavorite(w.id); favBtn.setAttribute('aria-pressed', String(on)); label(on); };
  el.querySelector('#say').onclick = () => sayWord(w);
  el.querySelectorAll('[data-say]').forEach(b => b.onclick = () => say(b.dataset.say));
}
