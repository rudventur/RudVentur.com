/* RUDVENTUR service worker. Bump VERSION when changing the precache list. */
'use strict';
const PREFIX = 'rudventur-pwa-';
const VERSION = 'v3';
const PRECACHE = PREFIX + VERSION + '-precache';
const RUNTIME = PREFIX + VERSION + '-runtime';
const ROOT = new URL(self.registration.scope);
const abs = (path) => new URL(path, ROOT).href;

const CORE = [
  './',
  'manifest.webmanifest',
  'embed/icon-192.png',
  'embed/icon-512.png',
  'embed/icon-maskable-512.png'
];
// Scripts and styles the home page loads, so the first visit also works offline.
const HOME_ASSETS = [
  'pwa-install.js',
  'pwa-notch.js',
  'embed/rvView.js',
  'embed/panel-toggle.js',
  'embed/rvPanels.js',
  'scroll-adverts.js',
  'embed/useRbox.js',
  'embed/rvDesk.js?v=20261229-1',
  'embed/popcornWindow.js',
  'embed/popcornMovie.js',
  'embed/rxplanation.js',
  'embed/real-popcoin.js',
  'embed/useRbox.css',
  'embed/popcoin-shop-items.json',
  'favicon.ico',
  'embed/favicon-32.png'
];
const STATIC = /\.(?:css|js|mjs|png|jpe?g|gif|svg|webp|avif|ico|woff2?|ttf|otf|webmanifest|json)$/i;
const MAX_RUNTIME = 250;

function inScope(value) {
  try {
    const u = new URL(value);
    return u.origin === self.location.origin && u.href.startsWith(ROOT.href);
  } catch (e) { return false; }
}

function cacheable(response) {
  if (!response || response.status !== 200 || response.type !== 'basic') return false;
  if (response.url && !inScope(response.url)) return false;
  const control = response.headers.get('Cache-Control') || '';
  return !/(?:no-store|private)/i.test(control);
}

async function put(name, key, response) {
  try {
    const cache = await caches.open(name);
    await cache.put(key, response);
    if (name === RUNTIME) {
      const keys = await cache.keys();
      for (let i = 0; i < keys.length - MAX_RUNTIME; i++) await cache.delete(keys[i]);
    }
  } catch (e) { /* Storage may be full or unavailable; the network response still works. */ }
}

async function match(key) {
  const runtime = await caches.open(RUNTIME);
  const hit = await runtime.match(key);
  if (hit) return hit;
  const core = await caches.open(PRECACHE);
  return core.match(key);
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(PRECACHE);
    await cache.addAll(CORE.map((path) => new Request(abs(path), { cache: 'reload' })));
    await Promise.all(HOME_ASSETS.map(async (path) => {
      try {
        const response = await fetch(new Request(abs(path), { cache: 'reload' }));
        if (cacheable(response)) await cache.put(abs(path), response);
      } catch (e) { /* Optional assets are cached later on demand. */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter((name) => name.startsWith(PREFIX) && name !== PRECACHE && name !== RUNTIME)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

// A redirected cached response cannot be served for a navigation request.
async function forNavigation(response) {
  if (!response || !response.redirected) return response;
  return new Response(await response.blob(), {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers
  });
}

async function offlinePage(url) {
  const exact = await match(url.href);
  if (exact) return forNavigation(exact);
  const plain = new URL(url.href);
  plain.search = '';
  plain.hash = '';
  const candidates = [plain.href];
  if (plain.href === ROOT.href || plain.href === abs('index.html')) {
    candidates.push(ROOT.href, abs('index.html'));
  } else if (plain.pathname.endsWith('/')) {
    candidates.push(plain.href + 'index.html');
  }
  for (const candidate of candidates) {
    const hit = await match(candidate);
    if (hit) return forNavigation(hit);
  }
  return null;
}

async function networkFirst(request, url) {
  try {
    const response = await fetch(request, { cache: 'no-cache' });
    if (cacheable(response)) await put(RUNTIME, url.href, response.clone());
    if (response.status >= 500) {
      const cached = await offlinePage(url);
      if (cached) return cached;
    }
    return response;
  } catch (error) {
    const cached = await offlinePage(url);
    if (cached) return cached;
    throw error;
  }
}

async function staleWhileRevalidate(request, url) {
  const cached = await match(url.href);
  const update = fetch(request, { cache: 'no-cache' }).then(async (response) => {
    if (cacheable(response)) {
      await put(RUNTIME, url.href, response.clone());
    } else if (response.status === 404 || response.status === 410) {
      try {
        const runtime = await caches.open(RUNTIME);
        const core = await caches.open(PRECACHE);
        await Promise.all([runtime.delete(url.href), core.delete(url.href)]);
      } catch (e) { /* ignore cache failures */ }
    }
    return response;
  });
  if (cached) return { response: cached, update: update.catch(() => undefined) };
  return { response: await update, update: Promise.resolve() };
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // Never intercept or cache other origins.
  if (url.origin !== self.location.origin || !inScope(url.href)) return;
  if (request.headers.has('range') || request.headers.has('authorization')) return;
  if (request.cache === 'no-store') return;
  if (url.href === abs('sw.js')) return;

  const accept = request.headers.get('accept') || '';
  if (request.mode === 'navigate' ||
      (request.destination === '' && accept.includes('text/html')) ||
      (request.destination === '' && /(?:\.html|\/)$/.test(url.pathname))) {
    const result = networkFirst(request, url);
    event.respondWith(result);
    event.waitUntil(result.catch(() => undefined));
    return;
  }

  if (STATIC.test(url.pathname)) {
    let done;
    event.waitUntil(new Promise((resolve) => { done = resolve; }));
    const result = staleWhileRevalidate(request, url);
    event.respondWith(result.then((r) => r.response));
    result.then((r) => r.update, () => undefined).then(done, done);
  }
});

// Cache same-origin assets that the page loaded before this worker took control.
self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || data.type !== 'rudventur-cache-loaded' || !Array.isArray(data.urls)) return;
  event.waitUntil((async () => {
    const urls = Array.from(new Set(data.urls)).slice(0, 100);
    await Promise.all(urls.map(async (value) => {
      if (typeof value !== 'string' || !inScope(value)) return;
      const url = new URL(value);
      if (!STATIC.test(url.pathname) || url.href === abs('sw.js')) return;
      try {
        if (await match(url.href)) return;
        const response = await fetch(url.href);
        if (cacheable(response)) await put(RUNTIME, url.href, response);
      } catch (e) { /* offline or unavailable */ }
    }));
  })());
});
