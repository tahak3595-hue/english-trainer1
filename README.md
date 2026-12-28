# English Trainer

Offline-first English learning app for Arabic speakers (A1–C1). Vanilla HTML/CSS/JavaScript, IndexedDB,
LocalStorage, a service worker and JSON content. No backend, no account, no libraries.

## Run it
- **SPCK Editor (Android):** open this folder, tap Preview. Use the localhost address, not `file://`
  (service workers do not run from `file://`).
- **Install as an app / true offline:** host the folder over HTTPS (for example GitHub Pages), open it once
  online, then use "Add to Home screen".
- After the first load the app works with no connection.

## Folder map
| Path | What it holds |
|---|---|
| `index.html`, `manifest.json`, `sw.js` | shell, PWA manifest, offline cache |
| `css/` | `base.css` (themes), `layout.css`, `components.css` |
| `js/app.js`, `router.js`, `state.js`, `i18n.js` | start-up, hash router, settings, translations |
| `js/db/` | IndexedDB (`database.js`), content importer, repositories, backup |
| `js/core/` | SM-2 (`srs.js`), speech, recognition, word diff, level estimate, statistics, entitlements |
| `js/ui/` | shared widgets: quiz runner, charts, phrase lists, bookmarks |
| `js/modules/` | one file (or folder) per screen: vocabulary, grammar, reading, writing, listening, speaking, daily, revision, stats, settings … |
| `content/` | all educational data (JSON) and the interface translations (`i18n/`) |
| `tests/` | Node tests (not part of the app, not cached) |
| `docs/CONTENT-GUIDE.md` | how to add vocabulary, lessons, texts and more |

## Updating
1. Edit or add JSON in `content/` and list new files in `content/manifest.json`.
2. Change `contentVersion` in `content/manifest.json` (the importer reloads content; user progress is kept).
3. Change `VERSION` in `sw.js` (devices download the new files). Add any new file to the `SHELL` list in `sw.js`.
4. Run the tests (below). The app shows "A new version was installed" after an update; reload to use it.

## Tests (need Node 18+, run on a computer)
```
node tests/check-modules.mjs   # imports, exports, module loading, service-worker coverage
node tests/unit.mjs            # SM-2, word comparison, level estimate, content and translation checks
node tests/integration.mjs     # importer, progress, daily challenge, stats, backup/restore on an in-memory IndexedDB
```

## Data and privacy
Everything stays on the device (IndexedDB + LocalStorage). Export a backup from Settings → Your data before
clearing browser data or changing phones. Speech recognition is optional and only uses an online service if
the person switches that on in Settings.

## Monetisation
Nothing is sold or advertised. `js/core/entitlements.js` explains how content packs, premium access and ad
slots would plug in later without changing the learning code.

## Latest release
See `docs/PHASE-12-ROADMAP.md` for the latest content expansion and remaining targets.


## Phase 13
See `docs/PHASE-14-ROADMAP.md` for this release's content additions and cumulative targets.


## Phase 14
See `docs/PHASE-14-ROADMAP.md` for this release's content additions and cumulative targets.


## Phase 15
See `docs/PHASE-15-ROADMAP.md` for this release.


## Phase 16
Vocabulary now contains 700 unique entries; grammar contains 40 lessons and reading contains 40 texts. See `docs/PHASE-16-ROADMAP.md`.


## Phase 17
Added a 40-question preliminary CEFR placement diagnostic across A1–C1. See `docs/PHASE-17-ROADMAP.md` for scoring rules and limitations.
