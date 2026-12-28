import { t } from '../../i18n.js';
import { icon } from '../../ui/components.js';
import { loadLessons, getProgressMap } from '../../db/grammarRepo.js';
import { esc, en, stale } from '../../ui/text.js';
import { bookmarkButton, bindBookmark } from '../../ui/bookmark.js';
import { startTimer } from '../../core/timer.js';

const back = () => `<a class="back" href="#/grammar"><span class="flip">${icon('back', 20)}</span>${t('vocab.back')}</a>`;

const paras = (s, dir, lang) => String(s).split('\n').map(p => `<p dir="${dir}" lang="${lang}">${esc(p)}</p>`).join('');
const example = x => `<li><span class="ex-en" dir="ltr" lang="en">${esc(x.en)}</span><span class="ex-ar" dir="rtl" lang="ar">${esc(x.ar)}</span></li>`;

export default function lesson(el, id) {
  const rid = el.dataset.rid;
  const timer = startTimer('grammar');
  show(el, id, rid).catch(() => { if (!stale(el, rid)) el.innerHTML = `${back()}<p class="empty">${t('msg.failed')}</p>`; });
  return () => timer.stop();   // router calls this when the person leaves
}

async function show(el, id, rid) {
  const [lessons, prog] = await Promise.all([loadLessons(), getProgressMap()]);
  if (stale(el, rid)) return;
  const l = lessons.find(x => x.id === id);
  if (!l) { el.innerHTML = `${back()}<p class="empty">${t('gram.notFound')}</p>`; return; }
  const p = prog.get(id);

  const table = l.table ? `<div class="card scroll"><table class="gt" dir="ltr" lang="en"><thead><tr>${l.table.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>
    <tbody>${l.table.rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '';

  el.innerHTML = `${back()}
    <div class="stack">
      <section class="word-hero">
        <div class="word-hero-top"><span class="lvl">${l.level}</span>${p?.completed ? `<span class="status done">✓ ${t('gram.completed')}</span>` : ''}${bookmarkButton()}</div>
        <h1>${en(l.title)}</h1><p class="main-ar">${esc(l.titleAr)}</p>
        ${p ? `<p class="meta">${t('gram.best', { n: p.best })}</p>` : ''}
      </section>

      <section class="card"><h2>${t('gram.explainAr')}</h2><div class="prose">${paras(l.explainAr, 'rtl', 'ar')}</div></section>
      <section class="card"><h2>${t('gram.explainEn')}</h2><div class="prose">${paras(l.explainEn, 'ltr', 'en')}</div></section>
      ${table}

      <section class="card"><h2>${t('gram.formula')}</h2>
        ${l.formula.map(f => `<div class="formula"><small>${t('gram.' + f.kind)}</small><code dir="ltr" lang="en">${esc(f.text)}</code></div>`).join('')}</section>

      <section class="card"><h2>${t('gram.examples')}</h2>
        ${['positive', 'negative', 'question'].map(k => `<h3 class="sub-h">${t('gram.' + k)}</h3><ul class="examples">${l.examples[k].map(example).join('')}</ul>`).join('')}</section>

      <section class="card"><h2>${t('gram.mistakes')}</h2>
        ${l.mistakes.map(m => `<div class="mistake"><p class="wrong" dir="ltr" lang="en">✗ ${esc(m.wrong)}</p><p class="right" dir="ltr" lang="en">✓ ${esc(m.right)}</p>
          <p class="why" dir="rtl" lang="ar">${esc(m.noteAr)}</p></div>`).join('')}</section>

      <div class="btn-col">
        <a class="btn secondary linkbtn" href="#/grammar/${esc(l.id)}/practice">${t('gram.practice')}</a>
        <a class="btn linkbtn" href="#/grammar/${esc(l.id)}/quiz">${t('gram.quiz')}</a>
        <p class="note">${t('gram.passNote')}</p>
      </div>
    </div>`;

  bindBookmark(el, 'grammar', l.id);
}
