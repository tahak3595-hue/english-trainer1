// Text helpers shared by all modules.
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const en = s => `<span dir="ltr" lang="en">${esc(s)}</span>`;
export const ar = s => `<span dir="rtl" lang="ar">${esc(s)}</span>`;
export const stale = (el, rid) => el.dataset.rid !== rid;
export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
