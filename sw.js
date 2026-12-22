const CACHE = 'princess-12-22-2';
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
    const save = response => {
      if (response.ok || response.type === 'opaque') return cache.put(key, response.clone()).catch(() => {});
    };

    /* 12-21: 게임 화면은 저장해 둔 것을 바로 보여 주고(하얀 화면 없이),
       새 버전은 뒤에서 받아 두었다가 다음에 열 때 보여 준다 */
    if (request.mode === 'navigate') {
      const hit = await cached();
      const net = fetch(request, {cache: 'no-cache'}).then(async response => { await save(response); return response; });
      if (hit) {
        event.waitUntil(net.catch(() => {}));
        return hit;
      }
      try { return await net; } catch { return new Response('', {status: 504}); }
    }

    const hit = await cached();
    if (hit) return hit;
    let response;
    try {
      response = await fetch(request);
    } catch {
      return new Response('', {status: 504});
    }
    await save(response);
    return response;
  })());
});
