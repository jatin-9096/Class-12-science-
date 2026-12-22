/* Shorveer Notes — Automatic Live Content Refresh & Update Sync */
(function () {
  "use strict";

  const VERSION_KEY = "shorveer-content-version";
  const RELOAD_GUARD_KEY = "shorveer-reloaded-version";
  const POLL_INTERVAL_MS = 5 * 60 * 1000;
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
      const dot = document.createElement("span");
      dot.className = "sn-offline-dot";
      dot.setAttribute("aria-hidden", "true");
      const msg = document.createElement("span");
      msg.textContent = "Offline — reconnect to load latest updates";
      offlinePill.append(dot, msg);
      document.body.appendChild(offlinePill);
    }
    if (offlinePill) offlinePill.classList.add("show");
  }

  async function clearAllCaches() {
    if ("caches" in window) {
      try {
        const keys = await caches.keys();
        await Promise.allSettled(keys.map((k) => caches.delete(k)));
      } catch {}
    }
  }

  function showUpdatingNotice() {
    if (!document.body || document.getElementById("snUpdateToast")) return;
    const toast = document.createElement("div");
    toast.id = "snUpdateToast";
    toast.className = "sn-update-toast show";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    const txt = document.createElement("div");
    txt.className = "sn-update-text";
    const strong = document.createElement("strong");
    strong.textContent = "New content available — refreshing…";
    txt.appendChild(strong);
    toast.appendChild(txt);
    document.body.appendChild(toast);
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

      const latest = String(data.version);
      const prev = getSavedVersion();

      if (!prev) {
        setSavedVersion(latest);
        return;
      }

      if (latest !== prev) {
        await clearAllCaches();
        setSavedVersion(latest);
        // Prevent any reload loop for the same version in this tab
        let alreadyReloaded = "";
        try { alreadyReloaded = sessionStorage.getItem(RELOAD_GUARD_KEY) || ""; } catch {}
        if (alreadyReloaded !== latest) {
          try { sessionStorage.setItem(RELOAD_GUARD_KEY, latest); } catch {}
          showUpdatingNotice();
          setTimeout(() => window.location.reload(), 650);
        }
      }
    } catch {
      // Offline or unreachable — stay silent
    } finally {
      syncInFlight = false;
    }
  }

  function unregisterServiceWorkers() {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.getRegistrations().then((regs) => {
      regs.forEach((reg) => reg.unregister().catch(() => {}));
    }).catch(() => {});
  }

  function initAutoSync() {
    updateOfflinePill();
    unregisterServiceWorkers();
    syncContentVersion();

    setInterval(syncContentVersion, POLL_INTERVAL_MS);
    window.addEventListener("offline", updateOfflinePill);
    window.addEventListener("online", () => {
      updateOfflinePill();
      syncContentVersion();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") syncContentVersion();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAutoSync);
  } else {
    initAutoSync();
  }
})();
