const CACHE = 'princess-12-15-quit';
const SCOPE = new URL(self.registration.scope);
const CORE = ['./', './index.html', './en.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key.startsWith('princess-') && key !== CACHE).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const inScope = url.origin === SCOPE.origin && url.pathname.startsWith(SCOPE.pathname);
  const font = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!inScope && !font) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = url.pathname === SCOPE.pathname && inScope ? new URL('index.html', SCOPE).href : request;
    const cached = () => cache.match(key, {ignoreSearch: true});
    if (request.mode !== 'navigate') {
      const hit = await cached();
      if (hit) return hit;
    }

    let response;
    try {
      response = await fetch(request, request.mode === 'navigate' ? {cache: 'no-cache'} : undefined);
    } catch {
      return (await cached()) || new Response('', {status: 504});
    }
    if (response.ok || response.type === 'opaque') {
      try { await cache.put(key, response.clone()); } catch { /* The response is still usable. */ }
    }
    return response;
  })());
});
