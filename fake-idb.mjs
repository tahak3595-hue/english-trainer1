// A small in-memory IndexedDB, just big enough for this app's database layer.
const clone = v => (v === undefined ? v : structuredClone(v));
const dbs = new Map();

function request(compute) {
  const req = { result: undefined, error: null, onsuccess: null, onerror: null };
  queueMicrotask(() => { try { req.result = compute(); req.onsuccess?.({ target: req }); } catch (e) { req.error = e; req.onerror?.({ target: req }); } });
  return req;
}

class Store {
  constructor(name, opts) { this.name = name; this.keyPath = opts.keyPath; this.auto = !!opts.autoIncrement; this.rows = new Map(); this.counter = 0; this.indexes = new Map(); }
  createIndex(name, keyPath) { this.indexes.set(name, keyPath); return this; }
  _key(v) { const k = v[this.keyPath]; return k; }
  get(key) { return request(() => clone(this.rows.get(key))); }
  getAll() { return request(() => [...this.rows.values()].map(clone)); }
  count() { return request(() => this.rows.size); }
  put(v) {
    const val = clone(v);
    if (val[this.keyPath] === undefined && this.auto) val[this.keyPath] = ++this.counter;
    else if (this.auto && typeof val[this.keyPath] === 'number') this.counter = Math.max(this.counter, val[this.keyPath]);
    this.rows.set(val[this.keyPath], val);
    return request(() => val[this.keyPath]);
  }
  delete(key) { this.rows.delete(key); return request(() => undefined); }
  clear() { this.rows.clear(); return request(() => undefined); }
  index(name) {
    const kp = this.indexes.get(name);
    return { getAll: q => request(() => [...this.rows.values()].filter(r => q === undefined || r[kp] === q).map(clone)) };
  }
}

class DB {
  constructor(name) { this.name = name; this.version = 0; this.stores = new Map(); }
  get objectStoreNames() { return { contains: n => this.stores.has(n) }; }
  createObjectStore(name, opts = {}) { const s = new Store(name, opts); this.stores.set(name, s); return s; }
  transaction(names) {
    const list = [].concat(names);
    for (const n of list) if (!this.stores.has(n)) throw new Error('No such store: ' + n);
    const tx = { oncomplete: null, onerror: null, onabort: null, objectStore: n => { if (!list.includes(n)) throw new Error('Store not in transaction: ' + n); return this.stores.get(n); } };
    setTimeout(() => tx.oncomplete?.(), 0);
    return tx;
  }
}

export const indexedDB = {
  open(name, version) {
    const req = { result: null, error: null, onsuccess: null, onerror: null, onupgradeneeded: null, transaction: {} };
    setTimeout(() => {
      let db = dbs.get(name);
      const old = db ? db.version : 0;
      if (!db) { db = new DB(name); dbs.set(name, db); }
      req.result = db;
      if (old < version) { db.version = version; req.onupgradeneeded?.({ oldVersion: old }); }
      req.onsuccess?.({ target: req });
    }, 0);
    return req;
  },
  _reset() { dbs.clear(); }
};
