/* Botinavision: primero la red (así llega cada versión nueva), y sin conexión o si la red no responde, la última copia guardada. */
const CACHE = 'botinavision-v3';
const CORE = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png', 'version.json'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
/* si la red tarda más de unos segundos, se usa la copia guardada (la app nunca se queda en negro esperando) */
const timed = (p, ms) => new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('timeout')), ms); p.then(v => { clearTimeout(t); res(v) }, e => { clearTimeout(t); rej(e) }) });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  const page = r.mode === 'navigate' || /\/(index\.html)?$/.test(new URL(r.url).pathname);
  const fresh = page || /\/version\.json$/.test(new URL(r.url).pathname);
  const net = fresh ? fetch(r.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(r);
  e.respondWith(
    timed(net, page ? 6000 : 15000).then(async res => {
      if (res && res.ok && !res.redirected) {
        const copy = res.clone();
        /* la página solo se guarda si llegó completa */
        if (page) { const t = await copy.clone().text(); if (/<\/html>\s*$/.test(t)) caches.open(CACHE).then(c => c.put(r.mode === 'navigate' ? 'index.html' : r, copy)); }
        else caches.open(CACHE).then(c => c.put(r, copy));
      }
      if (res && res.redirected && page) return caches.match('index.html').then(m => m || fetch('index.html'));
      return res;
    }).catch(() => caches.match(r).then(m => m || (page ? caches.match('index.html') : undefined)).then(m => m || fetch(r)))
  );
});
