/*
 * Tunofy website: lets the installed Home Screen app open without internet (owner,
 * 2026-12-17). Only Tunofy's own files are cached. Station streams and the station
 * directory are never cached or touched here (they are other websites).
 *
 * - Pages: network first, so a new release is picked up on the next open; the last copy
 *   is used only when offline.
 * - App files under /_expo/static, /assets and /icons carry a content hash or never change:
 *   cache first.
 */
const CACHE = 'tunofy-shell-v1';
const SHELL = '/';
const IMMUTABLE = ['/_expo/static/', '/assets/', '/icons/'];
const BUNDLES = '/_expo/static/js/';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.add(new Request(SHELL, { cache: 'reload' })))
      .catch(() => undefined),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

const isImmutable = (url) => IMMUTABLE.some((prefix) => url.pathname.startsWith(prefix));

/** Stores a response; a new app bundle replaces the older ones so the cache stays small. */
async function store(request, response) {
  if (!response || !response.ok || response.type !== 'basic') return;
  const cache = await caches.open(CACHE);
  const url = new URL(request.url);
  if (url.pathname.startsWith(BUNDLES)) {
    const keys = await cache.keys();
    await Promise.all(
      keys
        .filter((key) => {
          const old = new URL(key.url);
          return old.pathname.startsWith(BUNDLES) && old.pathname !== url.pathname;
        })
        .map((key) => cache.delete(key)),
    );
  }
  await cache.put(request, response);
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          event.waitUntil(store(new Request(SHELL), copy));
          return response;
        })
        .catch(() => caches.match(SHELL).then((cached) => cached || Response.error())),
    );
    return;
  }

  if (isImmutable(url)) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            event.waitUntil(store(request, response.clone()));
            return response;
          }),
      ),
    );
  }
});

/** The page sends the app files it loaded before this worker was in charge. */
self.addEventListener('message', (event) => {
  if (!event.data || event.data.type !== 'precache' || !Array.isArray(event.data.urls)) return;
  const urls = event.data.urls.filter((href) => {
    try {
      const url = new URL(href);
      return url.origin === self.location.origin && isImmutable(url);
    } catch {
      return false;
    }
  });
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        Promise.all(
          urls.map((href) =>
            cache
              .match(href)
              .then((hit) =>
                hit
                  ? undefined
                  : fetch(href).then((response) => store(new Request(href), response)),
              ),
          ),
        ),
      )
      .catch(() => undefined),
  );
});
