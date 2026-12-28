// Measures real study time (only while the page is visible) and records it as a session.
import { logSession } from '../db/activity.js';

const CAP_MS = 30 * 60000; // ignore idle time beyond 30 minutes per activity

export function startTimer(activity) {
  let acc = 0, last = document.visibilityState === 'visible' ? Date.now() : 0, stopped = false;
  const onVis = () => {
    if (document.visibilityState === 'visible') last = Date.now();
    else if (last) { acc += Date.now() - last; last = 0; }
  };
  document.addEventListener('visibilitychange', onVis);
  return {
    stop() {
      if (stopped) return;
      stopped = true;
      document.removeEventListener('visibilitychange', onVis);
      if (last) acc += Date.now() - last;
      const minutes = Math.round(Math.min(acc, CAP_MS) / 6000) / 10;
      if (minutes >= 0.1) logSession(activity, minutes).catch(() => {});
    }
  };
}
