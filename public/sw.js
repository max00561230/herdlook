/* HerdLook Service Worker — stale-while-revalidate for static, network-first for nav */

// Bump this version with each deployment to force cache invalidation.
// Internal cache revision — does NOT change the visible app version (HLv1.13.5).
const CACHE_VERSION = "herdlook-v1-13-5-inventory-fix-2026-12-07";
const STATIC_CACHE = "herdlook-static-v5";
const NAV_CACHE = "herdlook-nav-v2";

const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./offline.html",
];

// Install: pre-cache static shell + offline page
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
  );
});

// Activate: clean ALL old caches (any cache not in the allowed list)
self.addEventListener("activate", (event) => {
  const allowed = [CACHE_VERSION, STATIC_CACHE, NAV_CACHE];
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => !allowed.includes(k)).map((k) => caches.delete(k))
        )
      )
      // Also clean old entries within STATIC_CACHE that may be stale
      .then(() => self.clients.claim())
  );
});

// Fetch strategy
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Only handle same-origin requests
  if (url.origin !== self.location.origin) return;

  // Navigation requests: network-first, fallback to cache then offline page
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // Cache a copy for next time
          const clone = response.clone();
          caches.open(NAV_CACHE).then((cache) => cache.put(request, clone));
          return response;
        })
        .catch(() =>
          caches.match(request).then((cached) => cached || caches.match("./offline.html"))
        )
    );
    return;
  }

  // Static assets (JS, CSS, etc.): stale-while-revalidate
  // This serves cached content immediately BUT also fetches the new version
  // in the background and updates the cache. On next load, the new version is served.
  if (
    url.pathname.match(/\.(css|js|mjs|woff2?|png|jpg|jpeg|svg|gif|ico|webp)$/) ||
    url.pathname.endsWith("/manifest.webmanifest")
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        // Always fetch from network in the background to update cache
        const fetchPromise = fetch(request)
          .then((response) => {
            if (response.ok) {
              const clone = response.clone();
              caches.open(STATIC_CACHE).then((cache) => cache.put(request, clone));
            }
            return response;
          })
          .catch(() => cached); // If network fails, fall back to cached

        // Return cached immediately if available, otherwise wait for network
        return cached || fetchPromise;
      })
    );
    return;
  }

  // Everything else: network-first
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const clone = response.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(request, clone));
        }
        return response;
      })
      .catch(() => caches.match(request))
  );
});

// Listen for messages from the page (e.g., "skipWaiting" requests)
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});
