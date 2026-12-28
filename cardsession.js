// Runs one flashcard session over a deck. Used by Flashcards, Revision and the Daily challenge.
// opts: { backHref, onDone(tally), again() , nextHref, nextLabel }
import { t } from '../../i18n.js';
import { settings } from '../../state.js';
import { icon } from '../../ui/components.js';
import { gradeWord } from '../../db/vocabRepo.js';
import { newCard, grade, ANSWERS, DAY, MIN } from '../../core/srs.js';
import { en, ar, esc, backLink, sayWord } from './shared.js';

const interval = ms => ms < DAY ? t('srs.min', { n: Math.max(1, Math.round(ms / MIN)) }) : t('srs.day', { n: Math.round(ms / DAY) });

export function cardSession(el, deck, cards, opts = {}) {
  const back = () => backLink(opts.backHref || '#/vocab');
  let i = 0;
  const tally = { again: 0, hard: 0, good: 0, easy: 0 };

  const top = () => `${back()}
    <div class="pbar" role="progressbar" aria-valuemin="0" aria-valuemax="${deck.length}" aria-valuenow="${i}"><span style="width:${(i / deck.length) * 100}%"></span></div>
    <p class="count">${t('flash.progress', { n: i + 1, total: deck.length })}</p>`;

  function front() {
    const w = deck[i];
    el.innerHTML = `${top()}
      <section class="flash">
        <h1 class="big-word">${en(w.word)}</h1>
        <div class="ipa-line">${en(w.ipa)}<button type="button" class="icon-btn" id="say" aria-label="${t('vocab.speak')}">${icon('speaker', 22)}</button></div>
        <button type="button" class="btn" id="show">${t('flash.show')}</button>
      </section>`;
    el.querySelector('#say').onclick = () => sayWord(w);
    if (settings.autoSpeak) sayWord(w);
    el.querySelector('#show').onclick = reveal;
  }

  function reveal() {
    const w = deck[i];
    const card = cards.get(w.id) || newCard(w.id);
    const t0 = Date.now();
    el.innerHTML = `${top()}
      <section class="flash answered">
        <h1 class="big-word">${en(w.word)}</h1>
        <p class="main-ar">${ar(w.ar)}</p>
        <div class="flash-meanings">${w.meanings.map(m => `
          <p class="m-ar">${ar(m.ar)}</p>
          <p class="ex-en" dir="ltr" lang="en">${esc(m.example)}</p>
          <p class="ex-ar" dir="rtl" lang="ar">${esc(m.exampleAr)}</p>`).join('')}</div>
      </section>
      <div class="answers">${ANSWERS.map(a => `
        <button type="button" class="ans ans-${a}" data-a="${a}"><span>${t('flash.' + a)}</span><small>${interval(grade(card, a, t0).due - t0)}</small></button>`).join('')}
      </div>`;
    el.querySelectorAll('.ans').forEach(b => b.onclick = async () => {
      el.querySelectorAll('.ans').forEach(x => { x.disabled = true; });
      const a = b.dataset.a;
      try { cards.set(w.id, await gradeWord(w.id, a)); } catch { /* keep going; this answer just isn't saved */ }
      tally[a]++; i++;
      i < deck.length ? front() : finish();
    });
  }

  async function finish() {
    let extra = '';
    try { extra = (await opts.onDone?.(tally)) || ''; } catch { /* summary still shown */ }
    el.innerHTML = `${back()}
      <section class="stack">
        <div class="page-head"><h1>${t('flash.done')}</h1><p>${t('flash.summary', { n: deck.length })}</p></div>
        <div class="card"><dl class="facts">${ANSWERS.map(a => `<dt>${t('flash.' + a)}</dt><dd>${tally[a]}</dd>`).join('')}</dl></div>
        ${extra ? `<div class="card verdict-card">${esc(extra)}</div>` : ''}
        ${opts.nextHref ? `<a class="btn linkbtn" href="${opts.nextHref}">${opts.nextLabel}</a>` : ''}
        ${opts.again ? `<button type="button" class="btn secondary" id="more">${t('flash.restart')}</button>` : ''}
      </section>`;
    el.querySelector('#more')?.addEventListener('click', opts.again);
  }

  front();
}
