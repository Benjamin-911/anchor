/*
 * Anchor's service worker.
 *
 * The app is one document with hash routes, so there is no route-by-route HTML
 * to cache: cache the shell once, then let Next's immutable /_next/static files
 * fill in as the learner uses the app. After one visit, the whole loop — Today,
 * check-in, gaps, plan, recap, syllabus — works with the radio off.
 *
 * Bump VERSION whenever the shell changes; activate deletes older caches.
 */

const VERSION = "anchor-v1";
const CACHE = `${VERSION}-shell`;
const PRECACHE = [
  "/",
  "/manifest.webmanifest",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-512.png",
  "/apple-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // AI jobs must reach the network or fail honestly; never serve them stale.
  if (url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          if (response.ok) {
            const cache = await caches.open(CACHE);
            cache.put("/", response.clone());
          }
          return response;
        } catch {
          const cached = await caches.match("/");
          if (cached) return cached;
          return new Response(
            "<!doctype html><meta charset=\"utf-8\"><title>Anchor</title><body style=\"font-family:system-ui;padding:2rem;background:#FAF7F2;color:#1C1A17\"><h1>Anchor is offline</h1><p>Open Anchor once with a connection so it can save itself to this device.</p></body>",
            { status: 503, headers: { "content-type": "text/html; charset=utf-8" } },
          );
        }
      })(),
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cached = await caches.match(request);
      if (cached) return cached;

      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(CACHE);
          cache.put(request, response.clone());
        }
        return response;
      } catch {
        return new Response("", { status: 504, statusText: "Offline" });
      }
    })(),
  );
});
