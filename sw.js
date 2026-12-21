/* Botinavision: primero la red (así llega cada versión nueva), y sin conexión, la última copia guardada. */
const CACHE = 'botinavision-v2';
const CORE = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png', 'version.json'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(
    /* la página y version.json siempre se revalidan con el servidor: así una versión nueva llega al abrir la app, sin esperar la caché del navegador */
    (r.mode === 'navigate' || /\/(index\.html|version\.json)?$/.test(new URL(r.url).pathname) ? fetch(r.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(r)).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); }
      return res;
    }).catch(() => caches.match(r).then(m => m || (r.mode === 'navigate' ? caches.match('index.html') : undefined)))
  );
});
