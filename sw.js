/* Shorveer Notes — Offline-First Service Worker */
const SHELL_CACHE = "shorveer-shell-v2026-12-08-1";
const CONTENT_CACHE = "shorveer-content-v2026-12-08-1";

const PRECACHE_URLS = [
  "/",
  "/index.html",
  "/style.css",
  "/assets/app.js",
  "/assets/bg-engine.js",
  "/assets/offline-sync.js",
  "/assets/icon.svg",
  "/assets/icon-192.png",
  "/about.html",
  "/contact.html",
  "/ai-support.html",
  "/offline.html"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) =>
      Promise.allSettled(
        PRECACHE_URLS.map((url) =>
          cache.add(new Request(url, { cache: "reload" })).catch(() => null)
        )
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  const keep = new Set([SHELL_CACHE, CONTENT_CACHE]);
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => !keep.has(k)).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "SKIP_WAITING") {
    self.skipWaiting();
    return;
  }
  if (data.type === "REFRESH_PATHS" && Array.isArray(data.paths)) {
    event.waitUntil(
      Promise.all([caches.open(SHELL_CACHE), caches.open(CONTENT_CACHE)]).then(
        async ([shellCache, contentCache]) => {
          for (const rawPath of data.paths) {
            const url = rawPath.startsWith("/") ? rawPath : "/" + rawPath;
            await shellCache.delete(url).catch(() => {});
            await contentCache.delete(url).catch(() => {});
            try {
              const resp = await fetch(new Request(url, { cache: "no-store" }));
              if (resp && resp.ok) {
                const target = PRECACHE_URLS.includes(url) ? shellCache : contentCache;
                await target.put(url, resp.clone());
              }
            } catch {}
          }
        }
      )
    );
  }
});

function isCacheableAsset(url) {
  return (
    url.origin === self.location.origin &&
    /\.(?:html|css|js|json|svg|png|ico|webp|jpg|jpeg|webmanifest)$/i.test(url.pathname)
  );
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Always hit network for version checks
  if (url.pathname.endsWith("/content-version.json")) {
    event.respondWith(
      fetch(req, { cache: "no-store" }).catch(() => caches.match(req))
    );
    return;
  }

  // Navigation requests (HTML pages): Stale-While-Revalidate + /offline.html fallback
  if (req.mode === "navigate" || (req.headers.get("accept") || "").includes("text/html")) {
    event.respondWith(
      caches.match(req, { ignoreSearch: true }).then((cached) => {
        const networkPromise = fetch(req)
          .then((resp) => {
            if (resp && resp.ok) {
              const copy = resp.clone();
              caches.open(CONTENT_CACHE).then((c) => c.put(req, copy)).catch(() => {});
            }
            return resp;
          })
          .catch(() => null);

        if (cached) {
          event.waitUntil(networkPromise);
          return cached;
        }
        return networkPromise.then((resp) => resp || caches.match("/offline.html"));
      })
    );
    return;
  }

  // Static assets, CSS, JS, search-index.js, icons: Stale-While-Revalidate
  if (isCacheableAsset(url)) {
    event.respondWith(
      caches.match(req, { ignoreSearch: true }).then((cached) => {
        const networkPromise = fetch(req)
          .then((resp) => {
            if (resp && resp.ok) {
              const copy = resp.clone();
              const target = PRECACHE_URLS.includes(url.pathname) ? SHELL_CACHE : CONTENT_CACHE;
              caches.open(target).then((c) => c.put(req, copy)).catch(() => {});
            }
            return resp;
          })
          .catch(() => null);

        if (cached) {
          event.waitUntil(networkPromise);
          return cached;
        }
        return networkPromise;
      })
    );
  }
});
