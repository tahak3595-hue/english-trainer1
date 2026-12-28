import { t } from '../i18n.js';
import { icon } from './components.js';
import { isBookmarked, toggleBookmark } from '../db/bookmarkRepo.js';

export const bookmarkButton = () => `<button type="button" class="icon-btn fav" id="bm" aria-pressed="false" aria-label="${t('bm.add')}">${icon('star', 24)}</button>`;

// Wires the #bm button inside `el` to bookmark an item of the given type.
export async function bindBookmark(el, type, id) {
  const b = el.querySelector('#bm');
  if (!b) return;
  const paint = on => { b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', t(on ? 'bm.remove' : 'bm.add')); };
  paint(await isBookmarked(type, id));
  b.onclick = async () => paint(await toggleBookmark(type, id));
}
