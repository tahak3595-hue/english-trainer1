// Service worker: precaches the app shell, then serves cache-first.
// Bump VERSION whenever any cached file changes so devices refresh.
const VERSION = 'english-trainer-v17';
const CACHE = 'et-shell-' + VERSION;
const SHELL = [
  './',
  './content/grammar/a1.json',
  './content/grammar/a2.json',
  './content/grammar/b1.json',
  './content/grammar/b2.json',
  './content/i18n/ar.json',
  './content/i18n/en.json',
  './content/listening/listening.json',
  './content/manifest.json',
  './content/reading/a1.json',
  './content/reading/a2.json',
  './content/reading/b1.json',
  './content/reading/b2.json',
  './content/reading/c1.json',
  './content/speaking/speaking.json',
  './content/vocab/a1.json',
  './content/vocab/a2.json',
  './content/vocab/b1.json',
  './content/vocab/b2.json',
  './content/vocab/c1.json',
  './content/writing/practice.json',
  './content/writing/tasks.json',
  './css/base.css',
  './css/components.css',
  './css/layout.css',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './index.html',
  './js/app.js',
  './js/core/categories.js',
  './js/core/dictionary.js',
  './js/core/diff.js',
  './js/core/entitlements.js',
  './js/core/levels.js',
  './js/core/placement.js',
  './js/core/recognition.js',
  './js/core/speech.js',
  './js/core/srs.js',
  './js/core/stats.js',
  './js/core/timer.js',
  './js/core/vocabQuiz.js',
  './js/db/activity.js',
  './js/db/backup.js',
  './js/db/bookmarkRepo.js',
  './js/db/contentRepo.js',
  './js/db/dailyRepo.js',
  './js/db/database.js',
  './js/db/grammarRepo.js',
  './js/db/importer.js',
  './js/db/progressRepo.js',
  './js/db/statsRepo.js',
  './js/db/vocabRepo.js',
  './js/i18n.js',
  './js/modules/bookmarks.js',
  './js/modules/daily.js',
  './js/modules/dashboard.js',
  './js/modules/grammar.js',
  './js/modules/grammar/lesson.js',
  './js/modules/listening.js',
  './js/modules/listening/dialogue.js',
  './js/modules/listening/dictation.js',
  './js/modules/onboarding.js',
  './js/modules/reading.js',
  './js/modules/reading/reader.js',
  './js/modules/revision.js',
  './js/modules/search.js',
  './js/modules/settings.js',
  './js/modules/skills.js',
  './js/modules/speaking.js',
  './js/modules/speaking/pairs.js',
  './js/modules/speaking/sound.js',
  './js/modules/stats.js',
  './js/modules/stats/levelcheck.js',
  './js/modules/stats/placement.js',
  './js/modules/vocab/cardsession.js',
  './js/modules/vocab/detail.js',
  './js/modules/vocab/favorites.js',
  './js/modules/vocab/flashcards.js',
  './js/modules/vocab/notebook.js',
  './js/modules/vocab/shared.js',
  './js/modules/vocab/test.js',
  './js/modules/vocabulary.js',
  './js/modules/writing.js',
  './js/modules/writing/editor.js',
  './js/router.js',
  './js/state.js',
  './js/ui/bookmark.js',
  './js/ui/charts.js',
  './js/ui/components.js',
  './js/ui/phrases.js',
  './js/ui/quiz-view.js',
  './js/ui/text.js',
  './manifest.json'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('et-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => req.mode === 'navigate' ? caches.match('./index.html') : Response.error()))
  );
});
