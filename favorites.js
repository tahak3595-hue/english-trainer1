import { t } from '../../i18n.js';
import { loadWords, favoriteIds } from '../../db/vocabRepo.js';
import { wordRow, stale, backLink, bindSpeak } from './shared.js';

export default async function favorites(el) {
  const rid = el.dataset.rid;
  const [words, favs] = await Promise.all([loadWords(), favoriteIds()]);
  if (stale(el, rid)) return;
  const mine = words.filter(w => favs.has(w.id));
  el.innerHTML = `${backLink()}
    <div class="page-head"><h1>${t('vocab.favorites')}</h1></div>
    ${mine.length ? `<div class="list">${mine.map(w => wordRow(w, favs)).join('')}</div>` : `<p class="empty">${t('vocab.favEmpty')}</p>`}`;
  bindSpeak(el, words);
}
