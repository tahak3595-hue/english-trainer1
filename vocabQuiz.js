// Builds multiple-choice questions (quiz-view format) from vocabulary entries.
import { t } from '../i18n.js';
import { shuffle } from '../ui/text.js';

export function vocabQuestion(w, all, toArabic) {
  const text = x => (toArabic ? x.ar : x.word);
  const seen = new Set([text(w)]);
  const wrong = [];
  for (const d of shuffle(all)) {
    if (wrong.length === 3) break;
    if (d.id === w.id || seen.has(text(d))) continue;
    seen.add(text(d)); wrong.push(d);
  }
  const options = shuffle([w, ...wrong]).map(text);
  const m = w.meanings[0];
  return {
    type: 'mcq', wordId: w.id,
    prompt: t(toArabic ? 'test.question.en' : 'test.question.ar'),
    q: toArabic ? w.word : w.ar, qLang: toArabic ? 'en' : 'ar', optLang: toArabic ? 'ar' : 'en',
    options, answer: options.indexOf(text(w)),
    why: `${w.word} = ${w.ar}. ${m.example} — ${m.exampleAr}`
  };
}
