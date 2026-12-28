# Phase 11 — Content expansion (batch 1)

This release expands the existing offline content without changing the application architecture or database schema.

## Added in this batch
- 44 new vocabulary entries were accepted after removing words already present in the original library.
- 5 grammar lessons: future forms, present perfect, first conditional, passive voice and reported speech.
- 5 reading texts across A2, B1, B2 and C1.
- 36 additional practice questions, plus 50 questions across the new grammar lessons.
- 10 practical listening dialogues, from hotel check-in and transport to workplace feedback and negotiation.

## Verified totals after the update
- Vocabulary: 222 / 1,000
- Grammar lessons: 13 / 50
- Reading texts: 14 / 50
- Grammar exercises and quizzes: 114 questions
- Writing/practice sets: 14 content items containing 58 questions
- Listening dialogues: 16 / 30 (the listening library also contains 2 expression sets and 3 dictation sets)

## Compatibility and data safety
- Existing stores, IDs and progress repositories are unchanged.
- The content version and service-worker cache version are bumped so the updated content is imported.
- The importer replaces content stores only; user progress remains in its separate stores.
- The integration test confirms that a content update re-imports lessons while preserving user progress.
- All three Node test commands pass in this build.

## Remaining work
Continue expanding vocabulary, grammar, reading and dialogue content in validated batches. Review Arabic explanations and translations with a fluent editor before public release. Device testing remains necessary for layout, speech and offline behavior.
