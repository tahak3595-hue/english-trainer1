// Open-ended writing task: draft saved on this device, sample answer to compare with.
// The app does not grade the text, and says so.
import { t } from '../../i18n.js';
import { icon, toast } from '../../ui/components.js';
import { getProgress, saveWriting } from '../../db/progressRepo.js';
import { esc, en, stale } from '../../ui/text.js';

const countWords = s => (s.trim().match(/\S+/g) || []).length;

export default async function editor(el, x, rid) {
  const prog = await getProgress('writing', x.id);
  if (stale(el, rid)) return;
  let text = prog?.text || '';

  el.innerHTML = `
    <a class="back" href="#/writing"><span class="flip">${icon('back', 20)}</span>${t('vocab.back')}</a>
    <div class="stack">
      <section class="word-hero">
        <div class="word-hero-top"><span class="lvl">${x.level}</span><span class="status ${prog?.completed ? 'done' : ''}">${prog?.completed ? '✓ ' + t('write.completed') : t('wtype.' + x.type)}</span></div>
        <h1>${en(x.title)}</h1><p class="main-ar">${esc(x.titleAr)}</p></section>
      <section class="card"><h2>${t('write.prompt')}</h2>
        <p dir="ltr" lang="en">${esc(x.prompt)}</p><p class="why" dir="rtl" lang="ar">${esc(x.promptAr)}</p></section>
      <section class="card"><h2>${t('write.checklist')}</h2>
        <ul class="checklist" dir="ltr" lang="en">${x.checklist.map((c, i) => `<li><label><input type="checkbox" data-i="${i}"> <span>${esc(c)}</span></label></li>`).join('')}</ul></section>
      <section class="card form"><h2>${t('write.yourAnswer')}</h2>
        <textarea id="box" dir="ltr" lang="en" rows="10" spellcheck="true" autocapitalize="sentences">${esc(text)}</textarea>
        <p class="note" id="count"></p><p class="note" id="saved"></p>
        <button type="button" class="btn" id="done">${t('write.markDone')}</button></section>
      <p class="note">${t('write.selfCheck')}</p>
      <button type="button" class="btn secondary" id="toggle">${t('write.showModel')}</button>
      <section class="card" id="model" hidden><h2>${t('write.model')}</h2>
        <p class="model-text" dir="ltr" lang="en">${esc(x.model)}</p>
        <p class="why" dir="rtl" lang="ar">${esc(x.modelNoteAr)}</p></section>
    </div>`;

  const box = el.querySelector('#box'), count = el.querySelector('#count'), saved = el.querySelector('#saved');
  const refresh = () => { count.textContent = t('write.words', { n: countWords(box.value), min: x.minWords }); };
  refresh();

  let timer, dirty = false;
  const save = async (completed = false) => {
    dirty = false;
    await saveWriting(x.id, { text: box.value, completed });
    saved.textContent = t('write.saved');
  };
  box.addEventListener('input', () => { dirty = true; refresh(); saved.textContent = ''; clearTimeout(timer); timer = setTimeout(() => save().catch(() => {}), 700); });
  const flush = () => { clearTimeout(timer); if (dirty) save().catch(() => {}); };
  window.addEventListener('pagehide', flush);

  el.querySelector('#done').onclick = async () => {
    if (countWords(box.value) < x.minWords) { toast(t('write.tooShort', { min: x.minWords })); return; }
    clearTimeout(timer);
    await save(true);
    toast(t('write.doneMsg'));
  };

  const model = el.querySelector('#model'), toggle = el.querySelector('#toggle');
  toggle.onclick = () => { model.hidden = !model.hidden; toggle.textContent = t(model.hidden ? 'write.showModel' : 'write.hideModel'); };
  return () => { window.removeEventListener('pagehide', flush); flush(); };
}
