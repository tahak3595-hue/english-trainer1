import { settings, onChange, applyDocument } from './state.js';
import { loadLang, t } from './i18n.js';
import { register, start, refresh, all, current, route } from './router.js';
import { icon, toast } from './ui/components.js';
import { openDB } from './db/database.js';
import { importContent } from './db/importer.js';
import * as dashboard from './modules/dashboard.js';
import * as settingsMod from './modules/settings.js';
import * as vocabulary from './modules/vocabulary.js';
import * as grammar from './modules/grammar.js';
import * as reading from './modules/reading.js';
import * as writing from './modules/writing.js';
import * as listening from './modules/listening.js';
import * as speaking from './modules/speaking.js';
import * as skills from './modules/skills.js';
import * as daily from './modules/daily.js';
import * as revision from './modules/revision.js';
import * as stats from './modules/stats.js';
import * as bookmarks from './modules/bookmarks.js';
import * as search from './modules/search.js';
import { startOnboarding, redrawOnboarding } from './modules/onboarding.js';

// Register sections. Later phases add more register() calls here.
register({ path: 'home', render: dashboard.render, nav: { icon: 'home', labelKey: 'nav.home', order: 1 } });
register({ path: 'daily', render: daily.render, nav: { icon: 'calendar', labelKey: 'nav.daily', order: 2 }, tile: { icon: 'calendar', labelKey: 'daily.title' } });
register({ path: 'revision', parent: 'vocab', render: revision.render, tile: { icon: 'refresh', labelKey: 'rev.title' } });
register({ path: 'vocab', render: vocabulary.render, nav: { icon: 'book', labelKey: 'nav.vocab', order: 3 }, tile: { icon: 'book', labelKey: 'nav.vocab' } });
register({ path: 'grammar', render: grammar.render, nav: { icon: 'grammar', labelKey: 'nav.grammar', order: 4 }, tile: { icon: 'grammar', labelKey: 'nav.grammar' } });
register({ path: 'skills', render: skills.render, nav: { icon: 'skills', labelKey: 'nav.skills', order: 5 } });
register({ path: 'reading', parent: 'skills', render: reading.render, tile: { icon: 'read', labelKey: 'nav.reading' } });
register({ path: 'writing', parent: 'skills', render: writing.render, tile: { icon: 'pencil', labelKey: 'nav.writing' } });
register({ path: 'listening', parent: 'skills', render: listening.render, tile: { icon: 'listen', labelKey: 'nav.listening' } });
register({ path: 'speaking', parent: 'skills', render: speaking.render, tile: { icon: 'mic', labelKey: 'nav.speaking' } });
register({ path: 'stats', render: stats.render, tile: { icon: 'chart', labelKey: 'stats.title' } });   // opened from the top bar and the dashboard
register({ path: 'bookmarks', render: bookmarks.render, tile: { icon: 'star', labelKey: 'bm.title' } });
register({ path: 'search', render: search.render, tile: { icon: 'search', labelKey: 'search.title' } });
register({ path: 'settings', render: settingsMod.render });   // opened from the gear in the top bar

const navEl = document.getElementById('nav');
const viewEl = document.getElementById('view');
const statusEl = document.getElementById('status');
const overlayEl = document.getElementById('overlay');

function buildNav() {
  const active = route(current())?.parent || current();
  navEl.innerHTML = all().filter(r => r.nav).sort((a, b) => a.nav.order - b.nav.order).map(r =>
    `<a class="nav-item" href="#/${r.path}" ${r.path === active ? 'aria-current="page"' : ''}>${icon(r.nav.icon)}<span>${t(r.nav.labelKey)}</span></a>`
  ).join('');
}

function updateGear() {
  const g = document.getElementById('gear');
  g.innerHTML = icon('settings', 22);
  g.setAttribute('aria-label', t('nav.settings'));
  const st = document.getElementById('stats-link');
  st.innerHTML = icon('chart', 22);
  st.setAttribute('aria-label', t('stats.title'));
}

function updateStatus() {
  const on = navigator.onLine;
  statusEl.textContent = t(on ? 'status.online' : 'status.offline');
  statusEl.classList.toggle('off', !on);
}

function afterOnboarding() { buildNav(); refresh(true); }

async function boot() {
  await loadLang('en');
  await loadLang(settings.lang);
  applyDocument();

  // Storage first: open the database and load lesson content before showing anything that reads it.
  try {
    await openDB();
    await importContent();
    navigator.storage?.persist?.();   // ask the browser not to evict our data
  } catch (err) {
    console.error(err);
    toast(t(err.message === 'IndexedDB unavailable' ? 'msg.dbFailed' : 'msg.contentFailed'));
  }

  buildNav();
  updateGear();
  updateStatus();
  start(viewEl, buildNav);

  // Any setting change redraws what depends on it.
  onChange(() => { buildNav(); updateGear(); updateStatus(); refresh(); redrawOnboarding(afterOnboarding); });
  addEventListener('online', updateStatus);
  addEventListener('offline', updateStatus);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyDocument);

  if (!settings.onboarded) startOnboarding(overlayEl, afterOnboarding);

  addEventListener('unhandledrejection', e => { console.error(e.reason); toast(t('msg.failed')); });

  if ('serviceWorker' in navigator) {
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) toast(t('msg.updated')); });
    navigator.serviceWorker.register('sw.js').catch(() => { /* needs localhost or HTTPS */ });
  }
}

boot();
