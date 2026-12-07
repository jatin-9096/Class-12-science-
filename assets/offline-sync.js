/* Shorveer Notes — Offline-First PWA & Auto-Update Sync */
(function () {
  "use strict";

  const VERSION_KEY = "shorveer-content-version";
  let syncInFlight = false;

  function resolveRoot() {
    const scripts = document.querySelectorAll("script[src]");
    for (let i = scripts.length - 1; i >= 0; i--) {
      const src = scripts[i].getAttribute("src") || "";
      const m = src.match(/^((?:\.\.\/)+)assets\/offline-sync\.js/);
      if (m) return m[1];
      if (src.startsWith("assets/offline-sync.js") || src.startsWith("/assets/offline-sync.js")) return "";
    }
    return "";
  }

  const ROOT = resolveRoot();
  function toUrl(rel) {
    return ROOT + String(rel || "").replace(/^\/+/, "");
  }

  function getSavedVersion() {
    try { return localStorage.getItem(VERSION_KEY) || ""; } catch { return ""; }
  }

  function setSavedVersion(v) {
    try { localStorage.setItem(VERSION_KEY, v); } catch {}
  }

  let offlinePill = null;
  function updateOfflinePill() {
    const isOffline = typeof navigator !== "undefined" && navigator.onLine === false;
    if (!isOffline) {
      if (offlinePill) offlinePill.classList.remove("show");
      return;
    }
    if (!offlinePill && document.body) {
      offlinePill = document.createElement("div");
      offlinePill.id = "snOfflinePill";
      offlinePill.className = "sn-offline-pill";
      offlinePill.setAttribute("role", "status");
      offlinePill.setAttribute("aria-live", "polite");
      offlinePill.innerHTML = '<span class="sn-offline-dot" aria-hidden="true"></span><span>Offline Mode — Saved Notes Ready</span>';
      document.body.appendChild(offlinePill);
    }
    if (offlinePill) offlinePill.classList.add("show");
  }

  function showUpdateToast(summary) {
    if (!document.body || document.getElementById("snUpdateToast")) return;
    const toast = document.createElement("div");
    toast.id = "snUpdateToast";
    toast.className = "sn-update-toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    toast.innerHTML =
      '<div class="sn-update-text">' +
        '<strong>New notes &amp; fixes downloaded — Reload to apply</strong>' +
        (summary ? `<small>${String(summary).replace(/[<>&"]/g, "")}</small>` : "") +
      '</div>' +
      '<div class="sn-update-actions">' +
        '<button type="button" class="sn-update-reload">Reload</button>' +
        '<button type="button" class="sn-update-close" aria-label="Dismiss update notice">✕</button>' +
      '</div>';
    document.body.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add("show"));

    toast.querySelector(".sn-update-reload").addEventListener("click", () => {
      window.location.reload();
    });
    toast.querySelector(".sn-update-close").addEventListener("click", () => {
      toast.classList.remove("show");
      setTimeout(() => toast.remove(), 250);
    });
  }

  async function refreshRevisedCaches(paths) {
    if (!Array.isArray(paths) || !paths.length) return;
    if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({ type: "REFRESH_PATHS", paths });
    }
    if ("caches" in window) {
      try {
        const keys = await caches.keys();
        for (const key of keys) {
          const cache = await caches.open(key);
          for (const rawPath of paths) {
            const norm = rawPath.startsWith("/") ? rawPath : "/" + rawPath;
            await cache.delete(norm, { ignoreSearch: true }).catch(() => {});
          }
        }
        await Promise.allSettled(
          paths.map((rawPath) => fetch(toUrl(rawPath), { cache: "no-store" }).catch(() => null))
        );
      } catch {}
    }
  }

  async function syncContentVersion() {
    if (syncInFlight) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;
    if (window.location.protocol === "file:") return;

    syncInFlight = true;
    try {
      const resp = await fetch(`${toUrl("content-version.json")}?t=${Date.now()}`, {
        cache: "no-store"
      });
      if (!resp.ok) return;
      const data = await resp.json();
      if (!data || !data.version) return;

      const prev = getSavedVersion();
      if (!prev) {
        setSavedVersion(data.version);
        return;
      }

      if (data.version !== prev) {
        await refreshRevisedCaches(data.revisedPaths || []);
        setSavedVersion(data.version);
        showUpdateToast(data.summary || "");
      }
    } catch {
      // Offline or unreachable — stay silent and let cached content work
    } finally {
      syncInFlight = false;
    }
  }

  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    if (window.location.protocol !== "https:" && window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1") {
      return;
    }
    navigator.serviceWorker
      .register(toUrl("sw.js"))
      .then((reg) => {
        if (reg && typeof reg.update === "function") {
          reg.update().catch(() => {});
        }
      })
      .catch(() => {});
  }

  function initOfflineSync() {
    updateOfflinePill();
    registerServiceWorker();
    syncContentVersion();

    window.addEventListener("offline", updateOfflinePill);
    window.addEventListener("online", () => {
      updateOfflinePill();
      syncContentVersion();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initOfflineSync);
  } else {
    initOfflineSync();
  }
})();
