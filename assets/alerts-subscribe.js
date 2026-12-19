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

  function ensureHeaderAccountButton() {
    if (document.getElementById("snHeaderAccountBtn")) return;
    if (/account\.html$/i.test(window.location.pathname)) return;
    const s = document.querySelector('script[src*="assets/alerts-subscribe.js"]');
    const src = s ? (s.getAttribute("src") || "") : "";
    const idx = src.indexOf("assets/alerts-subscribe.js");
    const rootPrefix = idx >= 0 ? src.slice(0, idx) : "";
    const href = rootPrefix + "account.html";

    const navActions = document.querySelector(".nav-actions");
    if (navActions) {
      const wrap = document.createElement("div");
      wrap.id = "snHeaderAccountBtn";
      wrap.style.cssText = "display:inline-flex;align-items:center;gap:6px;";

      const loginLink = document.createElement("a");
      loginLink.href = href + "?mode=signin";
      loginLink.textContent = "Sign in";
      loginLink.className = "nav-contact-pill";
      loginLink.setAttribute("aria-label", "Sign in to Shorveer Notes");

      const signupLink = document.createElement("a");
      signupLink.href = href;
      signupLink.textContent = "Sign up";
      signupLink.className = "nav-contact-pill";
      signupLink.setAttribute("aria-label", "Create Shorveer Notes account");
      signupLink.style.cssText = "background:#047857;color:#fff;border-color:#047857;";

      wrap.appendChild(loginLink);
      wrap.appendChild(signupLink);

      const menuBtn = navActions.querySelector("#menuButton, .menu-toggle");
      if (menuBtn) navActions.insertBefore(wrap, menuBtn);
      else navActions.appendChild(wrap);
    }

    const mobileMenu = document.getElementById("mobileMenu");
    if (mobileMenu && !mobileMenu.querySelector('a[href$="account.html"]')) {
      const ma = document.createElement("a");
      ma.href = href;
      ma.textContent = "Sign In / Account (2FA)";
      mobileMenu.insertBefore(ma, mobileMenu.firstChild);
    }
  }

  function initAlertsBar() {
    ensureHeaderAccountButton();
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
        parts.push("Browser study alerts are enabled on this device.");
      }
      if (parts.length) {
        setStatus(parts.join(" · "), "ok");
      }
    }

    syncUiFromPrefs();

    if (form && emailInput) {
      const rootPrefix = (function () {
        const s = document.querySelector('script[src*="assets/alerts-subscribe.js"]');
        if (!s) return "";
        const src = s.getAttribute("src") || "";
        const idx = src.indexOf("assets/alerts-subscribe.js");
        return idx >= 0 ? src.slice(0, idx) : "";
      })();
      if (subBtn) {
        subBtn.textContent = "Verify & Subscribe →";
      }
      emailInput.placeholder = "Verified sign-in required (Google / Email + 2FA)";
      emailInput.readOnly = true;
      emailInput.style.cursor = "pointer";
      emailInput.addEventListener("click", () => {
        window.location.href = rootPrefix + "account.html";
      });
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        window.location.href = rootPrefix + "account.html";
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
            setStatus("Browser study alerts are enabled on this device.", "ok");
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
              ? "Browser study alerts are enabled on this device."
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
