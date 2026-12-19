/* Codefield app shell.
   Static shell only. Navigation is network-first with an offline fallback;
   hashed build assets are cache-first; API and event-stream responses are
   never intercepted or stored. */
const CACHE = 'codefield-shell-v12';
const MAX_WARM_ASSETS = 64;
const WARM_CONCURRENCY = 4;
const MAX_HASHED_ASSETS = 256;
const OFFLINE_URL = './offline.html';
const RUNTIME_HOSTS = new Set(['cdn.jsdelivr.net']);
const RUNTIME_PREFIXES = ['/npm/@ruby/', '/pyodide/'];
const SHELL = [
  './',
  './index.html?source=pwa',
  './offline.html',
  './manifest.webmanifest',
  './pwa.js',
  './update-recovery.js',
  './offline-readiness.js',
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
  /(?:^|\/)route-chunk-[A-Z0-9]{8,}\.js$/i.test(pathname)
  || /\.[A-Z0-9]{8,}(?:\.bundle)?\.(?:js|css)$/i.test(pathname)
  || /^\/app\/route-asset-[A-Z0-9]+\.[A-Za-z0-9]+$/.test(pathname);

const isWorkspacePage = pathname =>
  pathname === '/app' || pathname === '/app/' || /^\/app\/[\w.-]+\.html$/i.test(pathname);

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

async function matchNavigation(cache, request) {
  const direct = await cache.match(request, {ignoreVary: true});
  if (direct) return direct;
  let url;
  try { url = new URL(request.url); } catch { return null; }
  const keys = await cache.keys();
  for (const key of keys) {
    try {
      const cachedUrl = new URL(key.url);
      if (cachedUrl.origin === url.origin && cachedUrl.pathname === url.pathname) {
        return await cache.match(key, {ignoreVary: true});
      }
    } catch {}
  }
  return null;
}

async function navigationResponse(request) {
  const cache = await caches.open(CACHE);
  try {
    return await store(cache, request, await fetch(request));
  } catch {
    return (await matchNavigation(cache, request))
      || (await cache.match(OFFLINE_URL, {ignoreVary: true}))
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

async function pruneHashedCache(cache) {
  const requests = await cache.keys();
  const hashed = requests.filter(request => {
    try { return isHashedAsset(new URL(request.url).pathname); } catch { return false; }
  });
  if (hashed.length <= MAX_HASHED_ASSETS) return;
  await Promise.all(hashed.slice(0, hashed.length - MAX_HASHED_ASSETS).map(request => cache.delete(request)));
}

async function cacheRouteAssets(urls) {
  const cache = await caches.open(CACHE);
  const requests = [];
  const seen = new Set();
  for (const value of urls.slice(0, MAX_WARM_ASSETS)) {
    let url;
    try {
      url = new URL(value, self.location.origin);
    } catch {
      continue;
    }
    const wanted = isHashedAsset(url.pathname) || isWorkspacePage(url.pathname);
    if (url.origin !== self.location.origin || !wanted || seen.has(url.href)) continue;
    seen.add(url.href);
    requests.push(new Request(url.href));
  }
  let cursor = 0;
  const worker = async () => {
    while (cursor < requests.length) {
      const request = requests[cursor++];
      if (await cache.match(request)) continue;
      try {
        const response = await fetch(request);
        if (cacheable(response)) await cache.put(request, response.clone());
      } catch {}
    }
  };
  await Promise.all(Array.from({ length: Math.min(WARM_CONCURRENCY, requests.length) }, worker));
  await pruneHashedCache(cache);
}

async function assetResponse(request, event) {
  const cache = await caches.open(CACHE);
  const path = new URL(request.url).pathname;
  // Server responses set Vary: Accept-Encoding. The Cache API matches Vary
  // against request headers that scripts cannot always copy, so static asset
  // lookups ignore Vary and reuse the stored decoded body.
  const matchStored = query => cache.match(query, {ignoreVary: true});
  if (isHashedAsset(path)) {
    const cached = await matchStored(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      const stored = await store(cache, request, response);
      pruneHashedCache(cache).catch(() => {});
      return stored;
    } catch {
      return new Response('', { status: 504, statusText: 'Offline' });
    }
  }
  if (isCapture(path) || isStaticImage(path)) {
    const cached = await matchStored(request);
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
  if (event.data?.type === 'CACHE_ROUTE_ASSETS' && Array.isArray(event.data.urls)) {
    const urls = event.data.urls.filter(value => typeof value === 'string').slice(0, MAX_WARM_ASSETS);
    event.waitUntil(cacheRouteAssets(urls));
  }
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
  if (request.headers.has('range')) return;
  if (isPrivate(url) || request.headers.get('accept')?.includes('text/event-stream')) return;
  event.respondWith(request.mode === 'navigate' ? navigationResponse(request) : assetResponse(request, event));
});
