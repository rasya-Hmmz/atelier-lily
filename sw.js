/**
 * Atelier Lily Pink — Production Offline-First Service Worker
 * Strategy:
 * - Same-origin static assets (3D GLB models, photos, vendor Three.js): Cache-First with background fill
 * - Same-origin app shell (HTML, CSS, JS): Network-First with graceful offline cache fallback
 * - Cross-origin requests (Spotify, Google Fonts) & /api/*: Pass through untouched
 */
const CACHE_NAME = "atelier-lily-pro-v101";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./assets/app-icon.svg",
  "./assets/apple-touch-icon.png",
  "./assets/icon-512.png",
  "./assets/hero-lily-4k.jpg",
  "./assets/yuwi-center.jpg",
  "./assets/polaroid-left.jpg",
  "./assets/polaroid-right.jpg",
  "./assets/stargazer-sprite.png",
  "./assets/gold-lily-sprite.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Never intercept cross-origin requests, API routes, Range requests, or audio streams (keeps HTTP 206 seeking smooth on Safari/Chrome)
  if (
    url.origin !== self.location.origin ||
    url.pathname.startsWith("/api/") ||
    req.headers.has("range") ||
    /\.(mp3|m4a|wav|ogg|aac)$/i.test(url.pathname)
  ) {
    return;
  }

  const isHeavyStatic =
    url.pathname.includes("/assets/") || url.pathname.includes("/vendor/");

  if (isHeavyStatic) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return res;
        });
      })
    );
    return;
  }

  // Network-first for HTML/CSS/JS so updates appear immediately when online, with offline fallback
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((c) => c || caches.match("./index.html")))
  );
});
