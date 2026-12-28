# Phase 14 — Content expansion (batch 4)

This release adds another curated batch of learning material while preserving the existing IndexedDB schema and progress repositories.

## Added in this batch
- 49 new vocabulary entries across A1–C1 (duplicates were excluded across the entire library). Each entry includes an Arabic gloss, an example and its Arabic translation, and an IPA field generated with eSpeak. IPA should receive editorial review for accent consistency.
- 5 B1 grammar lessons: present perfect vs past simple, gerunds and infinitives, defining relative clauses, obligation/prohibition/advice, and the first conditional. Each lesson includes explanations, examples, common mistakes, exercises and a quiz.
- 5 reading texts: one at each CEFR level, with paragraph-aligned Arabic translations and three comprehension questions each.
- Existing 30 listening dialogues are retained; no additional dialogue batch was needed in this release.

## Cumulative content counts
- Vocabulary: 549 / 1,000.
- Grammar lessons: 30 / 50.
- Reading texts: 30 / 50.
- Listening dialogue items: 30 / 30 (target reached).

- Grammar question bank: 221 questions across the 30 lessons.

## Compatibility and testing
- No database schema or progress-store changes.
- The content manifest and service-worker cache version are updated.
- The importer validates all content before replacing content stores; progress remains in separate stores.
- Run the three Node test commands in README.md.
- Phone-level visual, audio and airplane-mode checks remain necessary.

## Editorial note
Arabic translations and eSpeak-generated IPA should be reviewed by fluent editors before public release.
