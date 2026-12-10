/**
 * FlowSync White-Label PWA Service Worker (Sprint 0 Foundation)
 * Security rule (STF-001 Section 15.2):
 * NEVER cache /api/*, /admin/*, authenticated responses, or non-GET requests.
 */
const STATIC_CACHE = "flowsync-static-v1";
const STATIC_ASSETS = ["/icon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== STATIC_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Hard security boundary: never intercept or cache API, admin, or authenticated routes
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/admin") ||
    request.headers.has("authorization")
  ) {
    return;
  }

  // Only cache safe static public assets
  const isSafeStaticAsset =
    url.pathname.startsWith("/_next/static/") ||
    url.pathname === "/icon.svg" ||
    /\.(?:png|jpg|jpeg|webp|svg|ico|woff2)$/.test(url.pathname);

  if (!isSafeStaticAsset) return;

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (!response || response.status !== 200 || response.type !== "basic") {
          return response;
        }
        const clone = response.clone();
        caches.open(STATIC_CACHE).then((cache) => cache.put(request, clone));
        return response;
      });
    }),
  );
});
