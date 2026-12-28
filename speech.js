// Text-to-speech and audio playback using the device's own voices and local files.
// Nothing here calls an online service.
export const speechSupported = () => 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

function allVoices() {
  return new Promise(resolve => {
    const now = speechSynthesis.getVoices();
    if (now.length) return resolve(now);
    const done = () => resolve(speechSynthesis.getVoices());
    speechSynthesis.addEventListener('voiceschanged', done, { once: true });
    setTimeout(done, 800);
  });
}

// English voices, best first: on-device en-US, other on-device English, then the rest.
export async function englishVoices() {
  if (!speechSupported()) return [];
  const en = (await allVoices()).filter(v => /^en/i.test(v.lang));
  const score = v => (v.localService ? 2 : 0) + (/^en[-_]US/i.test(v.lang) ? 1 : 0);
  return en.sort((a, b) => score(b) - score(a));
}
export async function hasEnglishVoice() { return (await englishVoices()).length > 0; }

// Resolves 'ok' | 'unsupported' | 'novoice' | 'canceled' | 'error' when speech ends.
export async function speakAsync(text, { rate = 0.9, pitch = 1, voice = null } = {}) {
  if (!speechSupported()) return 'unsupported';
  const v = voice || (await englishVoices())[0];
  if (!v) return 'novoice';
  return new Promise(resolve => {
    const u = new SpeechSynthesisUtterance(text);
    u.voice = v; u.lang = v.lang; u.rate = rate; u.pitch = pitch;
    u.onend = () => resolve('ok');
    u.onerror = e => resolve(e.error === 'canceled' || e.error === 'interrupted' ? 'canceled' : 'error');
    speechSynthesis.speak(u);
  });
}

export async function speak(text, rate = 0.9) {
  if (speechSupported()) speechSynthesis.cancel();
  const r = await speakAsync(text, { rate });
  return r === 'canceled' ? 'ok' : r;
}

export function stopSpeech() {
  if (speechSupported()) speechSynthesis.cancel();
  if (current) { current.pause(); current = null; }
}

// Plays a bundled audio file. Resolves 'ok' or 'error' (so callers can fall back to the voice).
let current = null;
export function playFile(path) {
  return new Promise(resolve => {
    const a = new Audio(path);
    current = a;
    a.onended = () => resolve('ok');
    a.onerror = () => resolve('error');
    a.play().catch(() => resolve('error'));
  });
}

// One line of a dialogue: local file if the line has one, otherwise the device voice.
export async function playLine(line, opts = {}) {
  if (line.audio) { const r = await playFile(line.audio); if (r === 'ok') return 'ok'; }
  return speakAsync(line.en, opts);
}
