/* Codefield app shell.
   Static shell only. Navigation is network-first with an offline fallback;
   hashed build assets are cache-first; API and event-stream responses are
   never intercepted or stored. */
const CACHE = 'codefield-shell-v8';
const OFFLINE_URL = './offline.html';
const RUNTIME_HOSTS = new Set(['cdn.jsdelivr.net']);
const RUNTIME_PREFIXES = ['/npm/@ruby/', '/pyodide/'];
const SHELL = [
  './',
  './index.html?source=pwa',
  './offline.html',
  './manifest.webmanifest',
  './pwa.js',
  './workspace-palette.js',
  './javascript-worker.js',
  './ruby-worker.js',
  './ruby-value-history.js',
  './python-worker.js',
  './favicon.svg',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
];

const isPrivate = url =>
  url.pathname.startsWith('/api/')
  || url.pathname === '/api'
  || url.pathname === '/events'
  || url.pathname.endsWith('/events');

const isHashedAsset = pathname =>
  /\.[A-Z0-9]{8,}(?:\.bundle)?\.(?:js|css)$/i.test(pathname)
  || /^\/app\/route-asset-[A-Z0-9]+\.[A-Za-z0-9]+$/.test(pathname);

const isCapture = pathname =>
  /^\/app\/ui-history\/\d{4}-\d{2}-\d{2}\/[^/]+\.(?:png|webp)$/.test(pathname);

const isStaticImage = pathname => /\.(?:png|svg|webp|ico|woff2?)$/i.test(pathname);

const cacheable = response =>
  response.ok
  && (response.type === 'basic' || response.type === 'cors')
  && !/no-store/i.test(response.headers.get('cache-control') || '');

const isRuntimeAsset = url =>
  RUNTIME_HOSTS.has(url.hostname)
  && RUNTIME_PREFIXES.some(prefix => url.pathname.startsWith(prefix));

async function store(cache, request, response) {
  if (cacheable(response)) await cache.put(request, response.clone());
  return response;
}

async function navigationResponse(request) {
  const cache = await caches.open(CACHE);
  try {
    return await store(cache, request, await fetch(request));
  } catch {
    return (await cache.match(request))
      || (await cache.match(OFFLINE_URL))
      || new Response('Codefield is offline.', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
  }
}

async function runtimeResponse(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request, {ignoreVary: true});
  if (cached) return cached;
  try {
    return await store(cache, request, await fetch(request));
  } catch {
    return new Response('Codefield runtime is not cached yet. Connect once to download it.', {
      status: 504,
      statusText: 'Offline runtime',
      headers: {'Content-Type': 'text/plain; charset=utf-8'},
    });
  }
}

async function assetResponse(request, event) {
  const cache = await caches.open(CACHE);
  const path = new URL(request.url).pathname;
  if (isHashedAsset(path)) {
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      return await store(cache, request, await fetch(request));
    } catch {
      return new Response('', { status: 504, statusText: 'Offline' });
    }
  }
  if (isCapture(path) || isStaticImage(path)) {
    const cached = await cache.match(request);
    const refresh = fetch(request)
      .then(response => store(cache, request, response))
      .catch(() => null);
    if (cached) {
      event.waitUntil(refresh);
      return cached;
    }
    return (await refresh) || new Response('', { status: 504, statusText: 'Offline' });
  }
  try {
    return await store(cache, request, await fetch(request));
  } catch {
    return (await cache.match(request))
      || new Response('', { status: 504, statusText: 'Offline' });
  }
}

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(SHELL)),
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(key => key.startsWith('codefield-') && key !== CACHE)
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

// New workers wait until the learner chooses "Update ready — Reload".
self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // Ruby and Pyodide load small glue files and large WASM from jsDelivr. Cache
  // only those runtime paths, never arbitrary third-party requests.
  if (isRuntimeAsset(url)) {
    event.respondWith(runtimeResponse(request));
    return;
  }
  if (url.origin !== self.location.origin || url.pathname.endsWith('/sw.js')) return;
  if (isPrivate(url) || request.headers.get('accept')?.includes('text/event-stream')) return;
  event.respondWith(request.mode === 'navigate' ? navigationResponse(request) : assetResponse(request, event));
});
