// IndexedDB: kv store (cached in memory for sync reads) + append-only events log.
let db, cache = {};
const open = () => new Promise((res, rej) => {
  const r = indexedDB.open('azkari', 1);
  r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('kv'); d.createObjectStore('events', { autoIncrement: true }); };
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
});
export async function init() {
  try {
    db = await open();
    await new Promise((res) => {
      const tx = db.transaction('kv').objectStore('kv').openCursor();
      tx.onsuccess = () => { const c = tx.result; if (c) { cache[c.key] = c.value; c.continue(); } else res(); };
      tx.onerror = res;
    });
    navigator.storage?.persist?.();
  } catch (e) { console.warn('IndexedDB unavailable, memory only', e); }
}
export const get = (k, d) => (k in cache ? cache[k] : d);
export function set(k, v) { cache[k] = v; if (db) db.transaction('kv', 'readwrite').objectStore('kv').put(v, k); }
export function del(k) { delete cache[k]; if (db) db.transaction('kv', 'readwrite').objectStore('kv').delete(k); }
export function logEvent(type, data = {}) {
  const e = { ts: Date.now(), day: dayKey(), type, ...data };
  if (db) db.transaction('events', 'readwrite').objectStore('events').add(e);
  const l = cache['_ev'] || (cache['_ev'] = []); l.push(e);
}
export function allEvents() {
  return new Promise((res) => {
    if (!db) return res(cache['_ev'] || []);
    const r = db.transaction('events').objectStore('events').getAll();
    r.onsuccess = () => res(r.result); r.onerror = () => res([]);
  });
}
export const keys = () => Object.keys(cache).filter((k) => k[0] !== '_');
export async function exportAll() { return { app: 'azkari', version: 1, exportedAt: new Date().toISOString(), kv: Object.fromEntries(keys().map((k) => [k, cache[k]])), events: await allEvents() }; }
export async function importAll(o) {
  if (!o || o.app !== 'azkari' || typeof o.kv !== 'object') throw new Error('invalid');
  for (const [k, v] of Object.entries(o.kv)) set(k, v);
  if (db && Array.isArray(o.events)) { const s = db.transaction('events', 'readwrite').objectStore('events'); o.events.forEach((e) => s.add(e)); }
}
export function clearAll() {
  return new Promise((res) => {
    cache = {};
    if (!db) return res();
    const tx = db.transaction(['kv', 'events'], 'readwrite');
    tx.objectStore('kv').clear(); tx.objectStore('events').clear(); tx.oncomplete = res;
  });
}
export function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
