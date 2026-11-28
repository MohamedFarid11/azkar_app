// IndexedDB: kv store (cached in memory for sync reads) + append-only events log.
let db, cache = {};
export let persisted = false;
const mirror = (k, v) => { try { localStorage.setItem('az:' + k, JSON.stringify(v)); } catch {} };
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
  } catch (e) { console.warn('IndexedDB unavailable, using localStorage only', e); db = null; }
  // second copy in localStorage: recovers values if IndexedDB is unavailable or was emptied by the browser
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('az:')) { const kk = k.slice(3); if (!(kk in cache)) { cache[kk] = JSON.parse(localStorage.getItem(k)); if (db) db.transaction('kv', 'readwrite').objectStore('kv').put(cache[kk], kk); } } } } catch {}
  try { persisted = (await navigator.storage?.persisted?.()) || (await navigator.storage?.persist?.()) || false; } catch {}
}
export const get = (k, d) => (k in cache ? cache[k] : d);
let hook = null; export const setHook = (f) => { hook = f; };
export function set(k, v) { cache[k] = v; try { hook?.(k, false); } catch {} if (k[0] !== '_') mirror(k, v); try { if (db) db.transaction('kv', 'readwrite').objectStore('kv').put(v, k); } catch (e) { console.warn('save failed', e); } }
export function del(k) { delete cache[k]; try { hook?.(k, true); } catch {} try { localStorage.removeItem('az:' + k); } catch {} try { if (db) db.transaction('kv', 'readwrite').objectStore('kv').delete(k); } catch {} }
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
    cache = {}; try { Object.keys(localStorage).filter((k) => k.startsWith('az:')).forEach((k) => localStorage.removeItem(k)); } catch {}
    if (!db) return res();
    const tx = db.transaction(['kv', 'events'], 'readwrite');
    tx.objectStore('kv').clear(); tx.objectStore('events').clear(); tx.oncomplete = res;
  });
}
export function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
