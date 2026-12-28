// Hash router. Modules register themselves; navigation and tiles are built from the registry,
// so a section only appears once it really exists.
const routes = new Map();
let viewEl = null;
let cleanup = null;
let rid = 0;

export function register(route) { routes.set(route.path, route); }
export function has(path) { return routes.has(path); }
export function route(path) { return routes.get(path); }
export function all() { return [...routes.values()]; }
export function current() {
  const p = location.hash.replace(/^#\/?/, '').split('/')[0] || 'home';
  return routes.has(p) ? p : 'home';
}
export function parts() { return location.hash.replace(/^#\/?/, '').split('/').slice(1); }

export function refresh(animate = false) {
  if (!viewEl) return;
  const route = routes.get(current());
  if (typeof cleanup === 'function') cleanup();   // lets a screen stop its timer when we leave
  cleanup = null;
  viewEl.innerHTML = '';
  viewEl.dataset.route = current();
  viewEl.dataset.rid = String(++rid);              // async screens compare this to detect stale renders
  const out = route.render(viewEl, parts());
  if (typeof out === 'function') cleanup = out;
  if (animate) {
    viewEl.classList.remove('enter'); void viewEl.offsetWidth; viewEl.classList.add('enter');
    window.scrollTo(0, 0);
    viewEl.focus({ preventScroll: true });
  }
}

export function start(el, onRoute) {
  viewEl = el;
  const go = () => { refresh(true); onRoute?.(current()); };
  addEventListener('hashchange', go);
  go();
}
