// Minimal service worker so the game can be installed. It never caches: the game is online-only and always loads fresh.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => { if (e.request.method === 'GET') e.respondWith(fetch(e.request).catch(() => new Response('You are offline. Connect to the internet to play Roll of Fate.', { status: 503, headers: { 'Content-Type': 'text/plain' } }))); });
