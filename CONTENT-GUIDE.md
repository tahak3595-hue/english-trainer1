# Content guide

All lessons live in `content/` as JSON. The importer (`js/db/importer.js`) **rejects** incomplete items and
tells you which file and id is wrong, so mistakes show up on first launch (and in `node tests/unit.mjs`).
Rules for every item: real information only, no duplicates, no placeholder text, ids unique across the app.

After any change: list new files in `content/manifest.json`, bump `contentVersion`, bump `VERSION` in `sw.js`.

## Vocabulary — `content/vocab/<level>.json`, store `words`
```json
{ "id": "b1-charge", "word": "charge", "level": "B1", "difficulty": 3, "category": "economics",
  "pos": "verb", "ipa": "/tʃɑːrdʒ/", "ar": "يتقاضى رسوماً",
  "meanings": [
    { "ar": "يتقاضى رسوماً", "pos": "verb", "example": "The hotel charges $100 per night.", "exampleAr": "يتقاضى الفندق 100 دولار في الليلة." }
  ],
  "synonyms": [], "antonyms": [], "audio": "audio/charge.mp3" }
```
- One entry per word. Put every important meaning in `meanings`, each with its own example and Arabic translation.
- `category`: daily-life, work-business, education, travel, food, health, technology, society, emotions,
  communication, politics, economics, nature, relationships.
- `audio` is optional: a bundled file is played first, otherwise the device voice. Add the file to `SHELL` in `sw.js`.

## Grammar — `content/grammar/<level>.json`, store `grammar`
Needs: `title`, `titleAr`, `explainAr`, `explainEn`, `formula[]` (`kind`: positive / negative / question / rule),
`examples.positive|negative|question[]` (`en`, `ar`), `mistakes[]` (`wrong`, `right`, `noteAr`),
`exercises[]` and `quiz[]` (at least 3 each), optional `table`.

Question types (used everywhere):
```json
{ "type": "mcq",   "q": "She ___ to school.", "options": ["go","goes","going","is go"], "answer": 1, "why": "شرح بالعربية" }
{ "type": "order", "words": ["We","go","to","school"], "hintAr": "نذهب إلى المدرسة", "why": "شرح بالعربية" }
```
Optional on `mcq`: `prompt`, `qLang` / `optLang` (`"ar"`), `speak` (text played aloud for listening questions).

## Reading — `content/reading/<level>.json`, store `readings`
`text[]` paragraphs and `translation[]` (same count), `vocab[]` (`w`, `ar`, optional `forms[]`), `questions[]` (3+).

## Writing — `content/writing/*.json`, store `exercises`
- Sets (`type`: ordering, construction, missing, correction): `questions[]`.
- Tasks (`type`: paragraph, email, description, opinion): `prompt`, `promptAr`, `minWords`, `checklist[]`,
  `model` (a sample answer at least `minWords` long) and `modelNoteAr`. Open writing is never auto-graded.

## Listening — `content/listening/*.json`, store `dialogues`
`kind`: `dialogue` (`lines[]` with `who`, `en`, `ar`, optional `audio`; `questions[]`), `expressions` (`items[]`),
`dictation` (`sentences[]`).

## Speaking — `content/speaking/*.json`, store `speaking`
`kind`: `sound` (`explainAr`, `tipsAr[]`, `words[]` with IPA, optional `mistakes[]`), `pairs` (`pairs[]` of `a`/`b`
with IPA), `expressions` (`items[]`).

## Interface text — `content/i18n/en.json` and `ar.json`
Every key must exist in both files with the same `{placeholders}`.

## Content packs (future)
Add `"pack": "my-pack"` to a manifest file entry. It is imported only after `grantPack("my-pack")`
(see `js/core/entitlements.js`).
