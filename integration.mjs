// End-to-end checks of the data layer against the REAL content files, using an in-memory IndexedDB.
// Run: node tests/integration.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { indexedDB } from './fake-idb.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const store = {};
globalThis.window = globalThis;
globalThis.indexedDB = indexedDB;
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } };
globalThis.document = { documentElement: { dataset: {} }, querySelector: () => null, addEventListener() {}, visibilityState: 'visible' };
globalThis.matchMedia = () => ({ matches: false });
globalThis.fetch = async p => { const f = path.join(root, p); if (!fs.existsSync(f)) return { ok: false, status: 404 }; return { ok: true, status: 200, json: async () => JSON.parse(fs.readFileSync(f, 'utf8')) }; };

let pass = 0, failed = 0;
const ok = (cond, msg) => { cond ? pass++ : (failed++, console.log('✗ FAIL:', msg)); if (cond) console.log('✓', msg); };

const J = p => import('../js/' + p);
const db = await J('db/database.js'), imp = await J('db/importer.js'), vrepo = await J('db/vocabRepo.js'),
  prog = await J('db/progressRepo.js'), daily = await J('db/dailyRepo.js'), act = await J('db/activity.js'),
  backup = await J('db/backup.js'), statsRepo = await J('db/statsRepo.js'), crepo = await J('db/contentRepo.js'),
  grepo = await J('db/grammarRepo.js'), state = await J('state.js');

// 1. import real content
const r1 = await imp.importContent();
ok(!r1.skipped && r1.counts.words >= 178, `first launch imports content (${JSON.stringify(r1.counts)})`);
ok((await imp.importContent()).skipped, 'second launch skips unchanged content');
ok((await vrepo.loadWords()).length === r1.counts.words, 'words load from the database');
ok((await crepo.loadReadings()).length === r1.counts.readings && (await crepo.loadListening()).length === r1.counts.dialogues && (await crepo.loadSpeaking()).length === r1.counts.speaking, 'readings, listening and speaking load');
ok((await grepo.loadLessons()).length === r1.counts.grammar, 'grammar lessons load');

// 2. spaced repetition persisted
const words = await vrepo.loadWords();
await vrepo.gradeWord(words[0].id, 'good'); await vrepo.gradeWord(words[1].id, 'again');
let cards = await vrepo.getCards();
ok(cards.get(words[0].id).interval === 1 && cards.get(words[1].id).due - Date.now() < 11 * 60000, 'Good → 1 day, Again → ~10 minutes');
ok((await act.getSummary()).dueWords === 0, 'nothing due immediately after grading');

// 3. progress and completion rules
const lesson = (await grepo.loadLessons())[0];
let p = await grepo.saveAttempt(lesson.id, 2, 4);
ok(!p.completed && p.best === 50, '50% does not complete a lesson');
p = await grepo.saveAttempt(lesson.id, 3, 4);
ok(p.completed && p.best === 75, '75% completes it');
p = await grepo.saveAttempt(lesson.id, 1, 4);
ok(p.completed && p.best === 75, 'a later bad attempt keeps completion and best score');
ok((await act.getSummary()).lessonsDone === 1, 'dashboard counts 1 completed lesson');

// 4. writing draft
await prog.saveWriting('w-family-a1', { text: 'My draft', completed: false });
ok((await prog.getProgress('writing', 'w-family-a1')).text === 'My draft', 'writing draft is saved');

// 5. daily challenge
const rec0 = await daily.ensureToday();
ok(Object.values(rec0.steps).every(v => v === false) && !rec0.completed, 'new day starts with 6 open steps');
let rec; for (const s of daily.STEPS) rec = await daily.markStep(s);
ok(rec.completed, 'completing all steps completes the day');
const sum = await act.getSummary();
ok(sum.streak === 1 && sum.completedDays === 1, `completed challenge counts for the streak (streak ${sum.streak})`);

// 6. study time → goal
await act.logSession('grammar', state.settings.goal);
ok((await act.getSummary()).todayMinutes === state.settings.goal, 'logged session appears in today\'s minutes');

// 7. stats
const check = (n, good) => db.put('quizResults', { ts: Date.now(), type: 'levelcheck', total: n, correct: good, items: Array.from({ length: n }, (_, i) => ({ level: 'A1', ok: i < good })) });
await check(20, 16);
let st = await statsRepo.loadStats();
// evidence so far = 12 grammar answers (6 correct) + 20 check answers (16 correct) = 22/32 = 69%, just under 70%
ok(st.level.estimate === null && st.level.rows[0].state === 'below', 'A1 at 69% (22/32) is NOT enough: estimate stays empty');
await check(20, 18);
st = await statsRepo.loadStats();
ok(st.level.estimate === 'A1', 'after a second good check (40/52 = 77%) the estimate is A1');
ok(st.skills.grammar.done === 1 && st.totalMinutes >= state.settings.goal, 'stats reflect lessons and minutes');

// 8. backup → reset → restore
const before = JSON.parse(await backup.buildBackup());
await backup.resetProgress();
ok((await act.getSummary()).lessonsDone === 0 && (await vrepo.getCards()).size === 0, 'reset clears progress');
ok((await db.count('words')) === r1.counts.words, 'reset keeps lesson content');
await backup.restoreBackup(JSON.stringify(before));
const after = JSON.parse(await backup.buildBackup());
ok(JSON.stringify(before.data) === JSON.stringify(after.data), 'restore returns exactly the same data');
let bad = false; try { await backup.restoreBackup('{"hello":1}'); } catch { bad = true; }
ok(bad, 'a non-backup file is rejected');

// 9. content update keeps user data
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'content/manifest.json')));
const realFetch = globalThis.fetch;
globalThis.fetch = async p => p === 'content/manifest.json' ? { ok: true, json: async () => ({ ...manifest, contentVersion: 'test-bump' }) } : realFetch(p);
const r2 = await imp.importContent();
ok(!r2.skipped && (await vrepo.getCards()).size === 2, 'new contentVersion re-imports content and keeps user progress');

console.log(`\n${pass} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
