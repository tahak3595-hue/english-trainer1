# Phase 13 — Content expansion (batch 3)

This release expands the existing offline library without changing the database schema, content stores, progress repositories, or application architecture.

## Batch additions
- 200 vocabulary entries across A1–C1 (40 per level).
- 7 grammar lessons covering used to / be used to, second conditional, passive voice, defining relative clauses, third conditional, reported statements, and modal deductions about the past.
- 6 reading texts across A1–C1, each with aligned Arabic paragraph translations and three comprehension questions.
- 4 practical dialogues covering returns, hotel booking changes, project deadlines, and professional disagreement.

## Intended cumulative targets
- Vocabulary: 500 / 1,000.
- Grammar lessons: 25 / 50.
- Reading texts: 25 / 50.
- Listening dialogues: 25 / 30.

## Compatibility
- Existing database stores and progress IDs are unchanged.
- Content version and service-worker cache version are bumped.
- The importer validates all entries before replacing content stores; progress remains in separate stores.
- Phone-level visual, audio, and offline checks still need to be performed on the target device.

## Editorial note
Vocabulary IPA was generated with the installed eSpeak pronunciation engine and should be reviewed for accent preference and lexical edge cases. Arabic glosses and translations should receive a fluent editorial review before public release.
