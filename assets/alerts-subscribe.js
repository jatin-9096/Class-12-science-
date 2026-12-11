/* Shorveer Notes — Self-Hosted Subscribe & Web Push Alerts */
(function () {
  "use strict";

  const USER_CFG = (typeof window !== "undefined" && window.SHORVEER_ALERTS_CONFIG) || {};
  const CONFIG = {
    VAPID_PUBLIC_KEY: String(USER_CFG.VAPID_PUBLIC_KEY || "").trim(),
    SUBSCRIBE_ENDPOINT: String(USER_CFG.SUBSCRIBE_ENDPOINT || "").trim()
  };

  const COOKIE_NAME = "sn_sub_pref";
  const STORAGE_KEY = "shorveer-sub-pref";

  function readCookie(name) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const m = document.cookie.match(new RegExp("(?:^|;\\s*)" + escaped + "=([^;]+)"));
    if (!m) return null;
    try { return JSON.parse(decodeURIComponent(m[1])); } catch { return null; }
  }

  function writeCookie(name, obj) {
    try {
      const val = encodeURIComponent(JSON.stringify(obj));
      document.cookie = `${name}=${val}; path=/; max-age=31536000; SameSite=Lax`;
    } catch {}
  }

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
    return readCookie(COOKIE_NAME) || {};
  }

  function savePrefs(next) {
    const merged = Object.assign({}, loadPrefs(), next, { updatedAt: new Date().toISOString() });
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(merged)); } catch {}
    writeCookie(COOKIE_NAME, merged);
    return merged;
  }

  function urlBase64ToUint8Array(base64String) {
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; i++) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  async function postToEndpoint(payload) {
    if (!CONFIG.SUBSCRIBE_ENDPOINT) return { ok: false, skipped: true };
    const resp = await fetch(CONFIG.SUBSCRIBE_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!resp.ok) {
      throw new Error("HTTP " + resp.status);
    }
    return { ok: true, skipped: false };
  }

  function buildBarMarkup() {
    return (
      '<section class="sn-alerts-bar" id="snAlertsBar" aria-label="Study updates and browser push alerts">' +
        '<div class="container sn-alerts-inner">' +
          '<div class="sn-alerts-copy">' +
            '<span class="sn-alerts-badge">Study Alerts</span>' +
            '<h3>Get new Class 12 notes, PYQs &amp; exam updates</h3>' +
          '</div>' +
          '<form class="sn-alerts-form" id="snAlertForm" novalidate>' +
            '<label class="sr-only" for="snAlertEmail">Email address</label>' +
            '<input id="snAlertEmail" type="email" inputmode="email" autocomplete="email" placeholder="Enter your email for updates..." required>' +
            '<button type="submit" class="sn-alert-sub-btn" id="snAlertSubBtn">Subscribe</button>' +
            '<button type="button" class="sn-alert-push-btn" id="snPushBtn">Push Alerts</button>' +
          '</form>' +
        '</div>' +
        '<div class="container"><p class="sn-alerts-status" id="snAlertStatus" aria-live="polite"></p></div>' +
      '</section>'
    );
  }

  function ensureBarElement() {
    let bar = document.getElementById("snAlertsBar");
    if (bar) return bar;
    const footer = document.querySelector("footer.sn-clean-footer, footer");
    if (!footer || !footer.parentNode) return null;
    const wrap = document.createElement("div");
    wrap.innerHTML = buildBarMarkup();
    bar = wrap.firstElementChild;
    footer.parentNode.insertBefore(bar, footer);
    return bar;
  }

  function initAlertsBar() {
    const bar = ensureBarElement();
    if (!bar) return;

    const form = bar.querySelector("#snAlertForm");
    const emailInput = bar.querySelector("#snAlertEmail");
    const subBtn = bar.querySelector("#snAlertSubBtn");
    const pushBtn = bar.querySelector("#snPushBtn");
    const statusEl = bar.querySelector("#snAlertStatus");

    function setStatus(msg, tone) {
      if (!statusEl) return;
      statusEl.textContent = msg || "";
      statusEl.className = "sn-alerts-status" + (tone ? " is-" + tone : "");
    }

    function syncUiFromPrefs() {
      const prefs = loadPrefs();
      if (emailInput && prefs.email) {
        emailInput.value = prefs.email;
      }
      if (subBtn && prefs.emailSubscribed) {
        subBtn.textContent = "Subscribed ✓";
      }

      const perm = (typeof Notification !== "undefined") ? Notification.permission : "unsupported";
      if (pushBtn) {
        if (perm === "denied") {
          pushBtn.textContent = "Push Blocked";
        } else if (prefs.pushStatus === "subscribed") {
          pushBtn.textContent = "Push Active ✓";
          pushBtn.classList.add("is-active");
        } else if (perm === "granted") {
          pushBtn.textContent = "Push Ready";
          pushBtn.classList.add("is-active");
        } else {
          pushBtn.textContent = "Push Alerts";
          pushBtn.classList.remove("is-active");
        }
      }

      const parts = [];
      if (prefs.emailSubscribed && prefs.email) {
        parts.push(`Updates saved for ${prefs.email}`);
      }
      if (prefs.pushStatus === "subscribed") {
        parts.push("Browser push alerts active");
      } else if (prefs.pushStatus === "permission_granted_no_vapid") {
        parts.push("Notifications allowed (set VAPID_PUBLIC_KEY in assets/alerts-subscribe.js)");
      }
      if (parts.length) {
        setStatus(parts.join(" · "), "ok");
      }
    }

    syncUiFromPrefs();

    if (form && emailInput) {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const email = emailInput.value.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          setStatus("Please enter a valid email address.", "warn");
          emailInput.focus();
          return;
        }

        if (subBtn) subBtn.disabled = true;
        savePrefs({ email, emailSubscribed: true });

        try {
          const res = await postToEndpoint({
            type: "email",
            email,
            source: window.location.pathname,
            subscribedAt: new Date().toISOString()
          });
          syncUiFromPrefs();
          if (res.skipped) {
            setStatus(`Saved locally for ${email}. Connect SUBSCRIBE_ENDPOINT to sync to your Cloudflare Worker.`, "ok");
          } else {
            setStatus(`Subscribed ${email} successfully!`, "ok");
          }
        } catch (err) {
          syncUiFromPrefs();
          setStatus(`Saved locally for ${email}, but server sync failed (${err.message}).`, "warn");
        } finally {
          if (subBtn) subBtn.disabled = false;
        }
      });
    }

    if (pushBtn) {
      pushBtn.addEventListener("click", async () => {
        if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) {
          setStatus("Browser push notifications are not supported on this browser/context.", "warn");
          return;
        }

        pushBtn.disabled = true;
        try {
          const permission = Notification.permission === "granted"
            ? "granted"
            : await Notification.requestPermission();

          if (permission === "denied") {
            savePrefs({ pushStatus: "denied" });
            syncUiFromPrefs();
            setStatus("Notifications are blocked in browser settings. Allow notifications for this site to enable alerts.", "warn");
            return;
          }

          if (permission !== "granted") {
            setStatus("Notification permission dismissed.", "warn");
            return;
          }

          if (!CONFIG.VAPID_PUBLIC_KEY) {
            savePrefs({ pushStatus: "permission_granted_no_vapid" });
            syncUiFromPrefs();
            setStatus("Notifications allowed! Add VAPID_PUBLIC_KEY & SUBSCRIBE_ENDPOINT in assets/alerts-subscribe.js for server push.", "ok");
            return;
          }

          const reg = await navigator.serviceWorker.ready;
          let sub = await reg.pushManager.getSubscription();
          if (!sub) {
            sub = await reg.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: urlBase64ToUint8Array(CONFIG.VAPID_PUBLIC_KEY)
            });
          }

          savePrefs({ pushStatus: "subscribed" });
          const res = await postToEndpoint({
            type: "push",
            subscription: sub.toJSON(),
            source: window.location.pathname,
            subscribedAt: new Date().toISOString()
          });
          syncUiFromPrefs();
          setStatus(
            res.skipped
              ? "Push subscription created! Connect SUBSCRIBE_ENDPOINT to store it on your Cloudflare Worker."
              : "Browser push alerts enabled!",
            "ok"
          );
        } catch (err) {
          setStatus(`Could not enable push alerts (${err.message}).`, "warn");
        } finally {
          pushBtn.disabled = false;
        }
      });
    }

    window.ShorveerAlerts = {
      getPrefs: loadPrefs,
      config: CONFIG
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAlertsBar);
  } else {
    initAlertsBar();
  }
})();
