/* LinguaCore Lightweight App-Shell Service Worker
 * Security rule: NEVER cache authenticated HTML pages, /api/*, /auth/*, or Supabase requests.
 * Only caches immutable static UI shell assets (/_next/static/*, /icons/*, fonts).
 */

const CACHE_NAME = 'linguacore-static-shell-v1';

const STATIC_SHELL_URLS = ['/icons/icon-192.svg', '/icons/icon-512.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_SHELL_URLS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((staleKey) => caches.delete(staleKey))
        )
      )
      .then(() => self.clients.claim())
  );
});

function isSafeStaticAsset(url) {
  if (url.origin !== self.location.origin) return false;
  const pathname = url.pathname;

  // Hard blocklist for API, auth, and Supabase endpoints
  if (
    pathname.startsWith('/api/') ||
    pathname.startsWith('/auth/') ||
    pathname.includes('supabase')
  ) {
    return false;
  }

  return (
    pathname.startsWith('/_next/static/') ||
    pathname.startsWith('/icons/') ||
    /\.(?:woff2|woff|ttf|svg|png|webp|ico)$/i.test(pathname)
  );
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  // Never intercept document navigations (may carry authenticated user state)
  if (request.mode === 'navigate') return;

  const url = new URL(request.url);
  if (!isSafeStaticAsset(url)) return;

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((networkRes) => {
        if (networkRes && networkRes.status === 200 && networkRes.type === 'basic') {
          const clone = networkRes.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return networkRes;
      });
    })
  );
});
