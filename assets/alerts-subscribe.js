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
      const sec = (typeof location !== "undefined" && location.protocol === "https:") ? "; Secure" : "";
      document.cookie = `${name}=${val}; path=/; max-age=31536000; SameSite=Lax${sec}`;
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

    initLeftUserPanel(rootPrefix, href);
  }

  function initLeftUserPanel(rootPrefix, accountHref) {
    if (document.getElementById("snUserFab")) return;
    const style = document.createElement("style");
    style.textContent = [
      ".sn-user-fab{position:fixed;left:18px;bottom:20px;z-index:9997;display:inline-flex;align-items:center;gap:8px;padding:10px 14px;border-radius:999px;border:1px solid rgba(15,23,42,.15);background:#ffffff;color:#0f172a;font:600 13px/1 'Inter','Figtree',system-ui,sans-serif;cursor:pointer;box-shadow:0 12px 28px rgba(15,23,42,.16);transition:transform .16s,border-color .16s}",
      ".sn-user-fab:hover{transform:translateY(-2px);border-color:#047857}",
      ".sn-user-fab-ico{width:24px;height:24px;border-radius:50%;background:#047857;color:#fff;display:grid;place-items:center;font-size:12px;font-weight:800}",
      ".sn-user-drawer{position:fixed;top:0;left:0;bottom:0;width:min(340px,90vw);z-index:10030;background:#ffffff;color:#0f172a;border-right:1px solid #e2e8f0;box-shadow:20px 0 50px rgba(15,23,42,.18);transform:translateX(-105%);transition:transform .24s cubic-bezier(.22,1,.36,1);display:flex;flex-direction:column;font-family:'Inter','Figtree',system-ui,sans-serif}",
      ".sn-user-drawer.open{transform:translateX(0)}",
      ".sn-ud-head{padding:16px 18px;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between}",
      ".sn-ud-body{flex:1;overflow-y:auto;padding:16px 18px;display:flex;flex-direction:column;gap:14px}",
      ".sn-ud-card{border:1px solid #e2e8f0;border-radius:12px;padding:12px 14px;background:#f8fafc}",
      ".sn-ud-btn{width:100%;padding:10px 14px;border-radius:10px;border:0;background:#047857;color:#fff;font:600 13px 'Inter',system-ui,sans-serif;cursor:pointer;text-align:center;display:inline-block;text-decoration:none}",
      ".sn-ud-btn.sec{background:#ffffff;color:#0f172a;border:1px solid #cbd5e1}",
      ".sn-ud-list{display:flex;flex-direction:column;gap:6px;margin-top:8px}",
      ".sn-ud-item{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:8px;background:#fff;border:1px solid #e2e8f0;font-size:12.5px}",
      ".sn-ud-item a{color:#047857;font-weight:600;text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"
    ].join("");
    document.head.appendChild(style);

    const fab = document.createElement("button");
    fab.type = "button";
    fab.id = "snUserFab";
    fab.className = "sn-user-fab";
    fab.setAttribute("aria-label", "Open User Control Panel");
    fab.innerHTML = '<span class="sn-user-fab-ico" aria-hidden="true">👤</span><span>User Panel</span>';

    const drawer = document.createElement("aside");
    drawer.id = "snUserDrawer";
    drawer.className = "sn-user-drawer";
    drawer.setAttribute("aria-label", "User Control Panel");
    drawer.innerHTML = [
      '<div class="sn-ud-head">',
      '  <div style="display:flex;align-items:center;gap:10px;"><span class="sn-user-fab-ico">👤</span><strong style="font-size:15px;">User Control Panel</strong></div>',
      '  <button type="button" id="snUdClose" style="background:none;border:0;font-size:18px;cursor:pointer;color:#475569;" aria-label="Close panel">✕</button>',
      '</div>',
      '<div class="sn-ud-body">',
      '  <div class="sn-ud-card">',
      '    <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#64748b;">Account &amp; Sync</div>',
      '    <p style="font-size:13px;color:#475569;margin:6px 0 10px;">Sign in to sync bookmarks, saved AI answers &amp; encrypted study alerts across devices.</p>',
      '    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">',
      '      <a class="sn-ud-btn sec" href="' + accountHref + '?mode=signin">Sign in</a>',
      '      <a class="sn-ud-btn" href="' + accountHref + '">Control Panel</a>',
      '    </div>',
      '  </div>',
      '  <div class="sn-ud-card">',
      '    <div style="display:flex;align-items:center;justify-content:space-between;">',
      '      <strong style="font-size:13.5px;">Page Bookmarks</strong>',
      '      <button type="button" id="snUdBookmarkBtn" style="border:0;background:#047857;color:#fff;border-radius:8px;padding:5px 10px;font-size:12px;font-weight:600;cursor:pointer;">+ Bookmark Page</button>',
      '    </div>',
      '    <div id="snUdBookmarks" class="sn-ud-list"></div>',
      '  </div>',
      '  <div class="sn-ud-card">',
      '    <strong style="font-size:13.5px;">Quick Navigation</strong>',
      '    <div class="sn-ud-list">',
      '      <div class="sn-ud-item"><a href="' + rootPrefix + 'physics/index.html">Physics (14 Chapters)</a></div>',
      '      <div class="sn-ud-item"><a href="' + rootPrefix + 'chemistry/index.html">Chemistry (10 Chapters)</a></div>',
      '      <div class="sn-ud-item"><a href="' + rootPrefix + 'mathematics/index.html">Mathematics (13 Chapters)</a></div>',
      '      <div class="sn-ud-item"><a href="' + rootPrefix + 'english/index.html">English Core</a></div>',
      '      <div class="sn-ud-item"><a href="' + rootPrefix + 'shorveer-ai.html">Shorveer AI Assistant</a></div>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join("");

    document.body.appendChild(fab);
    document.body.appendChild(drawer);

    const BKEY = "sn_bookmarks_v1";
    function getBookmarks() {
      try { return JSON.parse(localStorage.getItem(BKEY) || "[]"); } catch { return []; }
    }
    function saveBookmarks(list) {
      try { localStorage.setItem(BKEY, JSON.stringify(list.slice(0, 60))); } catch {}
    }
    function safeBookmarkUrl(raw) {
      try {
        const u = new URL(String(raw || ""), window.location.origin);
        if ((u.protocol === "https:" || u.protocol === "http:") && u.origin === window.location.origin) {
          return u.pathname + u.search;
        }
      } catch {}
      return null;
    }

    function renderBookmarks() {
      const box = drawer.querySelector("#snUdBookmarks");
      box.replaceChildren();
      const list = getBookmarks().filter((b) => safeBookmarkUrl(b.url));
      if (!list.length) {
        const empty = document.createElement("span");
        empty.style.cssText = "font-size:12.5px;color:#64748b;";
        empty.textContent = 'No bookmarks yet. Click "+ Bookmark Page" on any chapter.';
        box.appendChild(empty);
        return;
      }
      list.forEach((b) => {
        const href = safeBookmarkUrl(b.url);
        if (!href) return;
        const row = document.createElement("div");
        row.className = "sn-ud-item";
        const a = document.createElement("a");
        a.href = href;
        a.textContent = String(b.title || href);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.style.cssText = "border:0;background:none;color:#94a3b8;cursor:pointer;font-size:13px;";
        btn.setAttribute("aria-label", "Remove bookmark");
        btn.textContent = "✕";
        btn.addEventListener("click", () => {
          const cur = getBookmarks().filter((item) => item.url !== b.url);
          saveBookmarks(cur);
          renderBookmarks();
        });
        row.append(a, btn);
        box.appendChild(row);
      });
    }

    drawer.querySelector("#snUdBookmarkBtn").addEventListener("click", () => {
      const cur = getBookmarks();
      const url = window.location.pathname;
      const title = (document.title || url).split("|")[0].trim();
      if (!cur.some((b) => b.url === url)) {
        cur.unshift({ url, title, savedAt: new Date().toISOString() });
        saveBookmarks(cur);
      }
      renderBookmarks();
    });

    fab.addEventListener("click", () => {
      renderBookmarks();
      drawer.classList.toggle("open");
    });
    drawer.querySelector("#snUdClose").addEventListener("click", () => drawer.classList.remove("open"));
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
