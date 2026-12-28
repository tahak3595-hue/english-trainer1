# Phase 12 — Content expansion (batch 2)

This release continues the existing offline content library. It does not change the database schema, app architecture, or progress repositories.

## Added in this batch
- 78 new vocabulary entries across B1, B2 and C1.
- 5 grammar lessons: present perfect continuous, third conditional, modals of deduction, defining relative clauses, and gerunds/infinitives.
- 5 reading texts across B1, B2 and C1, each with aligned Arabic translation and three comprehension questions.
- 5 practical listening dialogues with Arabic translations and comprehension checks.

## Verified content totals
- Vocabulary: 300 / 1,000
- Grammar lessons: 18 / 50
- Reading texts: 19 / 50
- Listening dialogues: 21 / 30

## Compatibility and data safety
- Existing database stores, IDs, and progress repositories are unchanged.
- Content manifest version and service-worker cache version are bumped.
- The importer validates all content before replacing content stores; progress remains in separate stores.
- Device-level layout, speech and offline testing still needs to be performed on the target phone.

## Remaining work
Continue with further vocabulary and lesson batches, especially A1/A2 coverage, then complete the reading and dialogue targets. Arabic explanations should receive a fluent editorial review before public release.
