/* AgnyRon service worker: caches the app shell only. API calls (other origin) are never touched. */
const CACHE = 'agnyron-v6';
const SHELL = ['/', '/style.css', '/app.js', '/manifest.json', '/assets/aistudio/file_00000000c3808211a1bb1123510e704a_aa039c52.png', '/img/i192.png', '/img/i512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== self.location.origin || u.pathname.startsWith('/api/')) return;
  e.respondWith(fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); } return res; })
    .catch(() => caches.match(r).then(m => m || caches.match('/'))));
});
