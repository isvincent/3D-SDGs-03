const scope = new URL(self.registration.scope);
const cachePrefix = `sdgs-city:${scope.href}:`;
const cacheName = `${cachePrefix}v1`;
const home = new URL('index.html', scope).href;
const files = new Set([
  'index.html',
  'manifest.webmanifest',
  'assets/css/tailwind.css',
  'assets/css/city.css',
  'assets/js/city.js',
  'assets/js/pwa.js',
  'assets/vendor/three.min.js',
  'assets/vendor/OrbitControls.js',
  'assets/vendor/gsap.min.js',
  'assets/vendor/Tone.js',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/icon-maskable-512.png',
  'assets/icons/apple-touch-icon.png'
].map(path => new URL(path, scope).href));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    // 全部資源備齊後才啟用，以免離線時缺少 3D 場景或互動資源。
    await cache.addAll([...files].map(url => new Request(url, { cache: 'reload' })));
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter(name => name.startsWith(cachePrefix) && name !== cacheName)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  url.search = '';
  const key = request.mode === 'navigate' && url.href === scope.href ? home : url.href;
  if (!files.has(key)) return;

  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const response = await cache.match(key);
    return response || fetch(request);
  })());
});
