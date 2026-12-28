// Optional speech recognition. It is only used when the person asks for it.
// On-device recognition is requested first. Some browsers cannot do that and send audio to an
// online service instead, so that path is used ONLY if the person turned on "online recognition".
import { settings } from '../state.js';

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
export const recognitionSupported = () => !!SR;

// 'ready' | 'unsupported' | 'needsOnline'
export function recognitionStatus() {
  if (!SR) return 'unsupported';
  let canLocal = false;
  try { canLocal = 'processLocally' in new SR(); } catch { /* ignore */ }
  return canLocal || settings.onlineSR ? 'ready' : 'needsOnline';
}

function attempt(local) {
  return new Promise((resolve, reject) => {
    const r = new SR();
    r.lang = 'en-US'; r.interimResults = false; r.maxAlternatives = 1; r.continuous = false;
    if ('processLocally' in r) r.processLocally = local;
    let got = false;
    r.onresult = e => { got = true; resolve({ text: e.results[0][0].transcript, confidence: e.results[0][0].confidence }); };
    r.onerror = e => { if (!got) reject(new Error(e.error)); };
    r.onend = () => { if (!got) reject(new Error('no-speech')); };
    try { r.start(); } catch (err) { reject(new Error('start-failed')); }
  });
}

// Resolves { text, confidence } or rejects with Error(code).
export async function listenOnce() {
  const status = recognitionStatus();
  if (status === 'unsupported') throw new Error('unsupported');
  if (status === 'needsOnline') throw new Error('needsOnline');
  let canLocal = false;
  try { canLocal = 'processLocally' in new SR(); } catch { /* ignore */ }
  if (canLocal) {
    try { return await attempt(true); }
    catch (e) {
      if (e.message !== 'language-not-supported') throw e;
      if (!settings.onlineSR) throw new Error('needsOnline');
    }
  }
  return attempt(false);
}
