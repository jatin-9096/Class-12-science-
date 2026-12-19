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
  "/assets/alerts-subscribe.js",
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

  // Never cache account/auth pages or API routes
  if (url.pathname === "/account.html" || url.pathname.startsWith("/api/")) return;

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

/* ============================================================
 * Self-Hosted Web Push Support (push + notificationclick)
 * ============================================================ */
self.addEventListener("push", (event) => {
  let payload = {
    title: "Shorveer Notes Update",
    body: "New Class 12 notes, PYQs, or exam updates are available.",
    icon: "/assets/icon-192.png",
    badge: "/assets/icon-192.png",
    url: "/index.html",
    tag: "shorveer-notes-alert"
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      if (parsed && typeof parsed === "object") {
        payload = {
          title: parsed.title || payload.title,
          body: parsed.body || payload.body,
          icon: parsed.icon || payload.icon,
          badge: parsed.badge || payload.badge,
          url: (parsed.data && parsed.data.url) || parsed.url || payload.url,
          tag: parsed.tag || payload.tag
        };
      }
    } catch {
      const txt = event.data.text();
      if (txt) payload.body = txt;
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: payload.icon,
      badge: payload.badge,
      tag: payload.tag,
      data: { url: payload.url }
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const rawUrl = (event.notification.data && event.notification.data.url) || "/index.html";
  let targetUrl = new URL("/index.html", self.location.origin).href;
  try {
    const parsed = new URL(rawUrl, self.location.origin);
    if (parsed.origin === self.location.origin) {
      targetUrl = parsed.href;
    }
  } catch {}

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url === targetUrl && "focus" in client) {
          return client.focus();
        }
      }
      for (const client of clientList) {
        if (client.url.startsWith(self.location.origin) && "navigate" in client && "focus" in client) {
          return client.navigate(targetUrl).then((c) => (c ? c.focus() : null));
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return null;
    })
  );
});
