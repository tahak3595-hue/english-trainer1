import { t } from '../../i18n.js';
import { loadWords, getCards } from '../../db/vocabRepo.js';
import { startTimer } from '../../core/timer.js';
import { matches, stale, backLink } from './shared.js';
import { cardSession } from './cardsession.js';

const SESSION_SIZE = 20;

export default function flashcards(el) {
  const rid = el.dataset.rid;
  const timer = startTimer('flashcards');
  run(el, rid).catch(() => { if (!stale(el, rid)) el.innerHTML = `${backLink()}<p class="empty">${t('msg.failed')}</p>`; });
  return () => timer.stop();
}

async function run(el, rid) {
  const [words, cards] = await Promise.all([loadWords(), getCards()]);
  if (stale(el, rid)) return;

  // Deck: due reviews first (most overdue first), then new words, limited to the current filters.
  const now = Date.now();
  const pool = words.filter(matches);
  const due = pool.filter(w => cards.has(w.id) && cards.get(w.id).due <= now).sort((a, b) => cards.get(a.id).due - cards.get(b.id).due);
  const fresh = pool.filter(w => !cards.has(w.id));
  const deck = [...due, ...fresh].slice(0, SESSION_SIZE);

  if (!deck.length) { el.innerHTML = `${backLink()}<p class="empty">${t('flash.empty')}</p>`; return; }
  cardSession(el, deck, cards, { backHref: '#/vocab', again: () => run(el, el.dataset.rid).catch(() => {}) });
}
