// Service Worker: macht die App offline nutzbar.
// Wenn du Dateien änderst, erhöhe die Versionsnummer, damit das iPhone die neuen Dateien lädt.
const VERSION = 'komma-co-v1';
const DATEIEN = [
  './',
  './index.html',
  './css/style.css',
  './js/speicher.js',
  './js/app.js',
  './data/uebungen.json',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(DATEIEN)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  const istDaten = req.url.includes('/data/');
  if (istDaten) {
    // Übungen: erst aus dem Netz (damit neue Sätze ankommen), sonst aus dem Speicher.
    e.respondWith(
      fetch(req).then((res) => {
        const kopie = res.clone();
        caches.open(VERSION).then((c) => c.put(req, kopie));
        return res;
      }).catch(() => caches.match(req, { ignoreSearch: true }))
    );
    return;
  }
  // Alles andere: erst aus dem Speicher (schnell und offline), sonst aus dem Netz.
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((treffer) => treffer || fetch(req).then((res) => {
      if (res.ok) { const kopie = res.clone(); caches.open(VERSION).then((c) => c.put(req, kopie)); }
      return res;
    }).catch(() => caches.match('./index.html')))
  );
});
