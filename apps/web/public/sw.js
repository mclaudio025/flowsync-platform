/**
 * FlowSync White-Label PWA Service Worker
 * Security & freshness rules (STF-001 Section 15.2):
 * - NEVER cache /api/*, /admin/*, authenticated responses, or non-GET requests.
 * - NEVER intercept /_next/* JS/CSS bundles (Next.js manages immutable hashes natively;
 *   intercepting /_next/static causes stale-chunk hydration errors).
 */
const STATIC_CACHE = "flowsync-static-v3";
const STATIC_ASSETS = ["/icon.svg", "/icon-192.png", "/icon-512.png"];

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

  // Hard boundary: never intercept API, admin, Next.js bundles, or authenticated routes
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/admin") ||
    url.pathname.startsWith("/_next/") ||
    request.headers.has("authorization")
  ) {
    return;
  }

  // Only cache safe, stable public brand/media assets
  const isSafeStaticAsset =
    url.pathname === "/icon.svg" ||
    /\.(?:png|jpg|jpeg|webp|svg|ico|woff2)$/.test(url.pathname);

  if (!isSafeStaticAsset) return;

  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response && response.status === 200 && response.type === "basic") {
            const clone = response.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkFetch;
    }),
  );
});
