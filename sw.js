const V = 'azkari-v125';
const SHELL = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/db.js', 'js/version.js', 'js/icons.js', 'js/navicons.js', 'js/native.js', 'js/health.js', 'js/quran.js', 'js/wird.js', 'js/ayatpool.js', 'js/info.js', 'js/prayer.js','js/vendor/leaflet/leaflet.js','js/vendor/leaflet/leaflet.css', 'js/notifpool.js', 'js/learn.js', 'js/account.js', 'js/fbconfig.js', 'data/learn.json', 'data/governorates.json', 'js/calendar.js', 'js/extras.js', 'js/vendor/adhan.js', 'data/quran.json', 'data/juz.json', 'data/pages.json', 'data/adhkar.json', 'manifest.webmanifest',
  'fonts/ibm-plex-sans-arabic-arabic-400-normal.woff2', 'fonts/ibm-plex-sans-arabic-arabic-600-normal.woff2', 'fonts/amiri-arabic-400-normal.woff2', 'fonts/amiri-arabic-700-normal.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png', 'icons/ic_stat.png'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(V).then((c) => Promise.all(SHELL.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => {}))))); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== V).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('message', (e) => { if (e.data === 'SKIP') self.skipWaiting(); });
// Big, rarely changing files: cache first. Everything else (HTML, JS, CSS, small data): network first, cache as offline fallback.
const STATIC = /\/(fonts|icons|sounds)\/|\/data\/(quran|quran_en|pages|juz|duas-quran|radio)\.json$/;
self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  const url = new URL(r.url); if (url.pathname.includes('/download/')) return;
  if (STATIC.test(url.pathname)) { e.respondWith(caches.match(r, { ignoreSearch: true }).then((hit) => hit || fetch(r).then((res) => { if (res.ok) { const cp = res.clone(); caches.open(V).then((c) => c.put(r, cp)); } return res; }))); return; }
  e.respondWith((async () => {
    try {
      const res = await Promise.race([fetch(r, { cache: 'no-cache' }), new Promise((_, rej) => setTimeout(() => rej(new Error('slow')), 6000))]);
      if (res.ok) { const cp = res.clone(); caches.open(V).then((c) => c.put(r, cp)); }
      return res;
    } catch {
      const hit = await caches.match(r, { ignoreSearch: true });
      return hit || (r.mode === 'navigate' ? caches.match('index.html') : Response.error());
    }
  })());
});
self.addEventListener('notificationclick', (e) => { e.notification.close(); const l = e.notification.data?.link || '/'; e.waitUntil(self.clients.matchAll({ type: 'window' }).then((cs) => { const c = cs[0]; if (c) { c.focus(); c.navigate(new URL('./#' + l, self.registration.scope).href); } else self.clients.openWindow('./#' + l); })); });
