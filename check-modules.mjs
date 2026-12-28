// Static + load checks for the whole app. Run: node tests/check-modules.mjs
// 1) every import path exists and every named import is really exported
// 2) every JS module loads (catches top-level errors and circular-import mistakes)
// 3) the service worker precaches every file the app needs
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const jsFiles = walk(path.join(root, 'js'));
let problems = 0;
const fail = m => { problems++; console.log('✗', m); };

// ---- 1. imports / exports
const exportsOf = src => {
  const names = new Set();
  for (const m of src.matchAll(/export\s+(?:async\s+)?(?:function\*?|const|let|class)\s+([A-Za-z0-9_$]+)/g)) names.add(m[1]);
  for (const m of src.matchAll(/export\s*\{([^}]+)\}/g)) m[1].split(',').forEach(x => names.add(x.trim().split(/\s+as\s+/).pop()));
  if (/export\s+default/.test(src)) names.add('default');
  return names;
};
const cache = new Map(jsFiles.map(f => [f, exportsOf(fs.readFileSync(f, 'utf8'))]));
for (const f of jsFiles) {
  const src = fs.readFileSync(f, 'utf8');
  for (const m of src.matchAll(/import\s+(?:([A-Za-z0-9_$]+)\s*,?\s*)?(?:\{([^}]*)\}|\*\s+as\s+\w+)?\s*from\s+'([^']+)'/g)) {
    const target = path.resolve(path.dirname(f), m[3]);
    if (!fs.existsSync(target)) { fail(`${path.relative(root, f)}: missing file ${m[3]}`); continue; }
    const ex = cache.get(target); if (!ex) continue;
    if (m[1] && !ex.has('default')) fail(`${path.relative(root, f)}: ${m[3]} has no default export`);
    if (m[2]) for (const n of m[2].split(',').map(x => x.trim().split(/\s+as\s+/)[0]).filter(Boolean))
      if (!ex.has(n)) fail(`${path.relative(root, f)}: '${n}' is not exported by ${m[3]}`);
  }
}
console.log(`imports checked in ${jsFiles.length} files`);

// ---- 2. load every module with a minimal browser shim
globalThis.window = globalThis;
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.document = { documentElement: { dataset: {} }, querySelector: () => null, addEventListener() {}, getElementById: () => null, visibilityState: 'visible' };
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
globalThis.addEventListener = () => {};
for (const f of jsFiles.filter(f => !f.endsWith('app.js'))) {
  try { await import(pathToFileURL(f).href); } catch (e) { fail(`${path.relative(root, f)} failed to load: ${e.message}`); }
}
console.log('modules loaded');

// ---- 3. service worker precache coverage
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const listed = new Set([...sw.matchAll(/'\.\/([^']+)'/g)].map(m => m[1]));
for (const p of listed) if (!fs.existsSync(path.join(root, p))) fail(`sw.js lists a file that does not exist: ${p}`);
const needed = [...jsFiles.map(f => path.relative(root, f)), 'index.html', 'manifest.json', 'css/base.css', 'css/layout.css', 'css/components.css',
  ...walk(path.join(root, 'content')).map(f => path.relative(root, f)), ...walk(path.join(root, 'icons')).map(f => path.relative(root, f))];
for (const n of needed) if (!listed.has(n)) fail(`not precached by sw.js: ${n}`);
console.log('service worker coverage checked');

console.log(problems ? `\n${problems} problem(s)` : '\nAll module checks passed');
process.exit(problems ? 1 : 0);
