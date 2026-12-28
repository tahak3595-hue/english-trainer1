import { settings, set } from '../state.js';
import { t, changeLanguage } from '../i18n.js';
import { segmented, toast, confirmDialog } from '../ui/components.js';
import { count } from '../db/database.js';
import { downloadBackup, copyBackup, restoreBackup, resetProgress } from '../db/backup.js';
import { refresh } from '../router.js';

async function offlineStatus() {
  if (!('serviceWorker' in navigator)) return t('offline.unsupported');
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const cached = await caches.match('./index.html');
    return reg && reg.active && cached ? t('offline.ready') : t('offline.notReady');
  } catch { return t('offline.notReady'); }
}

function section(titleKey, control, noteKey) {
  const s = document.createElement('section');
  s.className = 'card setting';
  s.innerHTML = `<h2>${t(titleKey)}</h2>`;
  s.append(control);
  if (noteKey) { const n = document.createElement('p'); n.className = 'note'; n.textContent = t(noteKey); s.append(n); }
  return s;
}

function dataSection() {
  const s = document.createElement('section');
  s.className = 'card setting';
  s.innerHTML = `<h2>${t('settings.data')}</h2><p class="note">${t('data.note')}</p><dl class="facts"></dl>
    <div class="btn-col">
      <button class="btn secondary" data-a="export">${t('data.export')}</button>
      <button class="btn secondary" data-a="copy">${t('data.copy')}</button>
      <button class="btn secondary" data-a="import">${t('data.import')}</button>
      <button class="btn danger" data-a="reset">${t('data.reset')}</button>
    </div>
    <input type="file" accept="application/json,.json" hidden>`;

  const facts = s.querySelector('.facts');
  const rows = [['words', 'data.words'], ['grammar', 'data.grammar'], ['readings', 'data.readings'],
    ['exercises', 'data.exercises'], ['dialogues', 'data.dialogues'], ['speaking', 'data.speaking'], ['sessions', 'data.sessions']];
  Promise.all(rows.map(([store]) => count(store))).then(nums => {
    facts.innerHTML = rows.map(([, key], i) => `<dt>${t(key)}</dt><dd>${nums[i]}</dd>`).join('');
  }).catch(() => { facts.remove(); });

  const file = s.querySelector('input');
  const run = async (fn, okMsg) => {
    try { await fn(); if (okMsg) toast(t(okMsg)); } catch { toast(t('msg.failed')); }
  };

  s.querySelector('[data-a="export"]').onclick = () => run(downloadBackup, 'msg.exported');
  s.querySelector('[data-a="copy"]').onclick = async () => {
    try { await copyBackup(); toast(t('msg.copied')); } catch { toast(t('msg.copyFailed')); }
  };
  s.querySelector('[data-a="import"]').onclick = () => file.click();
  file.onchange = async () => {
    const f = file.files[0]; file.value = '';
    if (!f) return;
    if (!(await confirmDialog(t('confirm.import'), t('confirm.ok'), t('confirm.cancel')))) return;
    try {
      await restoreBackup(await f.text());
      await changeLanguage(settings.lang);
      toast(t('msg.imported'));
    } catch { toast(t('msg.importFailed')); }
  };
  s.querySelector('[data-a="reset"]').onclick = async () => {
    if (!(await confirmDialog(t('confirm.reset'), t('confirm.delete'), t('confirm.cancel'), true))) return;
    await run(resetProgress, 'msg.resetDone');
    refresh();
  };
  return s;
}

export function render(el) {
  const head = document.createElement('div');
  head.className = 'page-head';
  head.innerHTML = `<h1>${t('settings.title')}</h1>`;

  const lang = segmented([{ value: 'en', label: 'English' }, { value: 'ar', label: 'العربية' }],
    settings.lang, v => changeLanguage(v));
  const theme = segmented(['system', 'light', 'dark'].map(v => ({ value: v, label: t('theme.' + v) })),
    settings.theme, v => set({ theme: v }));
  const level = segmented(['A1', 'A2', 'B1', 'B2', 'C1'].map(v => ({ value: v, label: v })),
    settings.level, v => set({ level: v }));
  const goal = segmented([10, 20, 30].map(v => ({ value: v, label: t('goal.min', { n: v }) })),
    settings.goal, v => set({ goal: v }));

  const speak = segmented([{ value: true, label: t('common.on') }, { value: false, label: t('common.off') }],
    settings.autoSpeak, v => set({ autoSpeak: v }));

  const sr = segmented([{ value: true, label: t('common.on') }, { value: false, label: t('common.off') }],
    settings.onlineSR, v => set({ onlineSR: v }));

  const status = document.createElement('p');
  status.textContent = '…';
  offlineStatus().then(txt => { status.textContent = txt; });
  const offline = document.createElement('section');
  offline.className = 'card setting';
  offline.innerHTML = `<h2>${t('settings.offline')}</h2>`;
  offline.append(status);

  const stack = document.createElement('div');
  stack.className = 'stack';
  stack.append(
    section('settings.language', lang, 'settings.languageNote'),
    section('settings.theme', theme),
    section('settings.level', level, 'home.levelNote'),
    section('settings.goal', goal),
    section('settings.speak', speak, 'settings.speakNote'),
    section('settings.sr', sr, 'settings.srNote'),
    dataSection(),
    offline
  );
  el.append(head, stack);
}
