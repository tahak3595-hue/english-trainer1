import { t } from '../../i18n.js';
import { toast, confirmDialog } from '../../ui/components.js';
import { icon } from '../../ui/components.js';
import { notebookAll, saveNote, deleteNote } from '../../db/vocabRepo.js';
import { esc, en, ar, stale, backLink } from './shared.js';

export default async function notebook(el) {
  const rid = el.dataset.rid;
  let editing = null;

  async function draw() {
    const items = (await notebookAll()).sort((a, b) => b.createdAt - a.createdAt);
    if (stale(el, rid)) return;
    const e = editing && items.find(x => x.id === editing);
    el.innerHTML = `${backLink()}
      <div class="page-head"><h1>${t('nb.title')}</h1><p>${t('nb.sub')}</p></div>
      <div class="stack">
        <form class="card form" id="f" novalidate>
          <label>${t('nb.word')}<input name="word" dir="ltr" lang="en" required autocomplete="off" value="${esc(e?.word)}"></label>
          <label>${t('nb.meaning')}<input name="ar" dir="rtl" lang="ar" required autocomplete="off" value="${esc(e?.ar)}"></label>
          <label>${t('nb.example')}<input name="example" dir="ltr" lang="en" autocomplete="off" value="${esc(e?.example)}"></label>
          <div class="row"><button class="btn" type="submit">${t(e ? 'nb.save' : 'nb.add')}</button>
          ${e ? `<button class="btn ghost" type="button" id="cancel">${t('confirm.cancel')}</button>` : ''}</div>
        </form>
        ${items.length ? `<div class="list">${items.map(n => `
          <article class="note-card">
            <p><span class="w">${en(n.word)}</span> ${ar(n.ar)}</p>
            ${n.example ? `<p class="ex-en" dir="ltr" lang="en">${esc(n.example)}</p>` : ''}
            <div class="row">
              <button type="button" class="icon-btn" data-edit="${n.id}" aria-label="${t('nb.edit')}">${icon('pencil', 20)}</button>
              <button type="button" class="icon-btn" data-del="${n.id}" aria-label="${t('nb.delete')}">${icon('trash', 20)}</button>
            </div></article>`).join('')}</div>` : `<p class="empty">${t('nb.empty')}</p>`}
      </div>`;

    el.querySelector('#f').onsubmit = async ev => {
      ev.preventDefault();
      const f = new FormData(ev.target);
      const word = String(f.get('word')).trim(), arabic = String(f.get('ar')).trim();
      if (!word || !arabic) { toast(t('nb.required')); return; }
      await saveNote({ ...(e || {}), word, ar: arabic, example: String(f.get('example')).trim() });
      editing = null; draw();
    };
    el.querySelector('#cancel')?.addEventListener('click', () => { editing = null; draw(); });
    el.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => { editing = Number(b.dataset.edit); draw(); window.scrollTo(0, 0); });
    el.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
      if (!(await confirmDialog(t('nb.confirmDelete'), t('confirm.delete'), t('confirm.cancel'), true))) return;
      await deleteNote(Number(b.dataset.del)); draw();
    });
  }
  draw();
}
