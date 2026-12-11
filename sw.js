/* Lets the app open without internet. If you change files and don't see
   the change on your phone, bump the version number below. */
const CACHE = 'planner-v6';
const FILES = ['./', 'index.html', 'css/theme.css', 'css/components.css', 'css/app.css', 'css/views/note.css', 'js/storage.js', 'js/animations.js', 'js/app.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'images/scenes/valley.svg', 'images/scenes/willow.svg', 'images/scenes/meadow.svg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
/* Network first, so edits show up right away when online; cache when offline. */
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => {
    const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r;
  }).catch(() => caches.match(e.request)));
});
