// A list of phrases the person can hear (and, optionally, say and check).
import { t } from '../i18n.js';
import { icon, toast } from './components.js';
import { esc } from './text.js';
import { speakAsync, stopSpeech, playLine } from '../core/speech.js';
import { listenOnce, recognitionStatus } from '../core/recognition.js';
import { compareWords } from '../core/diff.js';

export function phraseListHTML(items, { mic }) {
  return `<div class="list">${items.map((p, i) => `
    <div class="phrase" data-i="${i}">
      <div class="phrase-text"><span dir="ltr" lang="en" class="w">${esc(p.en)}</span><span dir="rtl" lang="ar" class="tr">${esc(p.ar)}</span></div>
      <div class="row">
        <button type="button" class="icon-btn small" data-act="play" aria-label="${t('vocab.speak')}">${icon('speaker', 18)}</button>
        <button type="button" class="icon-btn small" data-act="slow" aria-label="${t('phrase.slow')}">${icon('slow', 18)}</button>
        ${mic ? `<button type="button" class="icon-btn small" data-act="mic" aria-label="${t('phrase.say')}">${icon('mic', 18)}</button>` : ''}
      </div>
      <div class="phrase-result" hidden></div>
    </div>`).join('')}</div>`;
}

export function noticeFor(status) {
  if (status === 'unsupported') return t('sr.unsupported');
  if (status === 'needsOnline') return t('sr.needsOnline');
  return t('sr.note');
}

export function bindPhrases(container, items, { mic }) {
  container.addEventListener('click', async e => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const row = btn.closest('.phrase');
    const p = items[Number(row.dataset.i)];
    const act = btn.dataset.act;

    if (act === 'play' || act === 'slow') {
      stopSpeech();
      const r = await playLine(p, { rate: act === 'slow' ? 0.65 : 0.9 });
      if (r === 'novoice') toast(t('speech.noVoice'));
      if (r === 'unsupported') toast(t('speech.unsupported'));
      return;
    }
    if (act === 'mic' && mic) {
      const out = row.querySelector('.phrase-result');
      out.hidden = false; out.textContent = t('sr.listening');
      btn.disabled = true;
      try {
        stopSpeech();
        const { text } = await listenOnce();
        const cmp = compareWords(text, p.en);
        out.innerHTML = `<p class="note">${t('sr.heard')}: <span dir="ltr" lang="en">${esc(text)}</span></p>
          <p dir="ltr" lang="en" class="marks">${cmp.marks.map(m => `<span class="mk ${m.state}">${esc(m.w)}</span>`).join(' ')}</p>
          <p class="verdict ${cmp.ok ? 'ok' : 'bad'}">${cmp.ok ? t('sr.good') : t('sr.tryAgain', { n: cmp.accuracy })}</p>`;
      } catch (err) {
        out.textContent = t({ 'not-allowed': 'sr.denied', 'service-not-allowed': 'sr.denied', 'no-speech': 'sr.nospeech', needsOnline: 'sr.needsOnline', unsupported: 'sr.unsupported' }[err.message] || 'sr.failed');
      } finally { btn.disabled = false; }
    }
  });
}
