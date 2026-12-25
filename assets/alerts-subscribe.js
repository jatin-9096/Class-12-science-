/* Shorveer Notes — Auth-Synced Header, User Panel Drawer & Study Alerts */
(function () {
  "use strict";

  const USER_CFG = (typeof window !== "undefined" && window.SHORVEER_ALERTS_CONFIG) || {};
  const CONFIG = {
    VAPID_PUBLIC_KEY: String(USER_CFG.VAPID_PUBLIC_KEY || "").trim(),
    SUBSCRIBE_ENDPOINT: String(USER_CFG.SUBSCRIBE_ENDPOINT || "").trim()
  };

  const CLERK_SRC = "https://picked-amoeba-8340.clerk.accounts.dev/npm/@clerk/clerk-js@6.50.6/dist/clerk.browser.js";
  const CLERK_PK = "pk_test_cGlja2VkLWFtb2ViYS04MzQwLmNsZXJrLmFjY291bnRzLmRldiQ";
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
    for (let i = 0; i < rawData.length; i++) outputArray[i] = rawData.charCodeAt(i);
    return outputArray;
  }

  async function postToEndpoint(payload) {
    if (!CONFIG.SUBSCRIBE_ENDPOINT) return { ok: false, skipped: true };
    const resp = await fetch(CONFIG.SUBSCRIBE_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!resp.ok) throw new Error("HTTP " + resp.status);
    return { ok: true, skipped: false };
  }

  function getRootPrefix() {
    const s = document.querySelector('script[src*="assets/alerts-subscribe.js"]');
    const src = s ? (s.getAttribute("src") || "") : "";
    const idx = src.indexOf("assets/alerts-subscribe.js");
    return idx >= 0 ? src.slice(0, idx) : "";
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

  let drawerRefs = null;
  let headerWrap = null;
  let footerRefs = null;

  function safeBookmarkUrl(raw) {
    try {
      const u = new URL(String(raw || ""), window.location.origin);
      if ((u.protocol === "https:" || u.protocol === "http:") && u.origin === window.location.origin) {
        return u.pathname + u.search;
      }
    } catch {}
    return null;
  }

  function getBookmarks() {
    try { return JSON.parse(localStorage.getItem("sn_bookmarks_v1") || "[]"); } catch { return []; }
  }
  function saveBookmarks(list) {
    try { localStorage.setItem("sn_bookmarks_v1", JSON.stringify(list.slice(0, 60))); } catch {}
  }

  function renderHeaderAuthState(rootPrefix, accountHref, user) {
    if (!headerWrap) return;
    headerWrap.replaceChildren();

    if (user) {
      const email = user.primaryEmailAddress?.emailAddress || "";
      const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ") || email.split("@")[0] || "Student";
      const initials = fullName.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "SN";

      const quizLink = document.createElement("a");
      quizLink.href = rootPrefix + "quiz.html";
      quizLink.textContent = "Quiz Arena";
      quizLink.className = "nav-contact-pill";
      quizLink.style.cssText = "background:#ecfdf5;color:#065f46;border-color:#a7f3d0;font-weight:700;";

      const profLink = document.createElement("a");
      profLink.href = accountHref;
      profLink.className = "nav-contact-pill";
      profLink.style.cssText = "display:inline-flex;align-items:center;gap:7px;padding:4px 11px 4px 5px;";
      profLink.setAttribute("aria-label", "Open Student Dashboard");

      const dot = document.createElement("span");
      dot.style.cssText = "width:22px;height:22px;border-radius:999px;background:#047857;color:#fff;font-size:10.5px;font-weight:800;display:grid;place-items:center;overflow:hidden;";
      if (typeof user.imageUrl === "string" && user.imageUrl.startsWith("https://")) {
        const img = document.createElement("img");
        img.src = user.imageUrl;
        img.alt = "";
        img.style.cssText = "width:100%;height:100%;object-fit:cover;";
        dot.appendChild(img);
      } else {
        dot.textContent = initials;
      }
      const lbl = document.createElement("span");
      lbl.textContent = fullName.split(" ")[0];
      profLink.append(dot, lbl);

      headerWrap.append(quizLink, profLink);
    } else {
      const loginLink = document.createElement("a");
      loginLink.href = accountHref + "?mode=signin";
      loginLink.textContent = "Sign in";
      loginLink.className = "nav-contact-pill";

      const signupLink = document.createElement("a");
      signupLink.href = accountHref;
      signupLink.textContent = "Sign up";
      signupLink.className = "nav-contact-pill";
      signupLink.style.cssText = "background:#047857;color:#fff;border-color:#047857;";

      headerWrap.append(loginLink, signupLink);
    }
  }

  function renderDrawerAccountCard(rootPrefix, accountHref, user) {
    if (!drawerRefs) return;
    const { accountBox, fabIco, fabLabel } = drawerRefs;
    accountBox.replaceChildren();

    if (user) {
      const email = user.primaryEmailAddress?.emailAddress || "";
      const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ") || email.split("@")[0] || "Student";
      const initials = fullName.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "SN";

      fabLabel.textContent = fullName.split(" ")[0];
      fabIco.textContent = "";
      if (typeof user.imageUrl === "string" && user.imageUrl.startsWith("https://")) {
        const img = document.createElement("img");
        img.src = user.imageUrl;
        img.alt = "";
        img.style.cssText = "width:100%;height:100%;object-fit:cover;border-radius:999px;";
        fabIco.appendChild(img);
      } else {
        fabIco.textContent = initials;
      }

      const top = document.createElement("div");
      top.style.cssText = "display:flex;align-items:center;gap:11px;margin-bottom:12px;";

      const av = document.createElement("div");
      av.style.cssText = "width:42px;height:42px;border-radius:999px;background:linear-gradient(135deg,#10b981,#047857);color:#fff;font-weight:800;font-size:15px;display:grid;place-items:center;overflow:hidden;flex-shrink:0;";
      if (typeof user.imageUrl === "string" && user.imageUrl.startsWith("https://")) {
        const img = document.createElement("img");
        img.src = user.imageUrl;
        img.alt = "";
        img.style.cssText = "width:100%;height:100%;object-fit:cover;";
        av.appendChild(img);
      } else {
        av.textContent = initials;
      }

      const info = document.createElement("div");
      info.style.cssText = "min-width:0;";
      const nameEl = document.createElement("div");
      nameEl.style.cssText = "font-size:14.5px;font-weight:800;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;";
      nameEl.textContent = fullName;
      const emailEl = document.createElement("div");
      emailEl.style.cssText = "font-size:12px;color:#64748b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;";
      emailEl.textContent = email || "Verified Account";
      info.append(nameEl, emailEl);
      top.append(av, info);

      const grid = document.createElement("div");
      grid.style.cssText = "display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;";

      const dashBtn = document.createElement("a");
      dashBtn.className = "sn-ud-btn";
      dashBtn.href = accountHref;
      dashBtn.textContent = "Dashboard";

      const quizBtn = document.createElement("a");
      quizBtn.className = "sn-ud-btn sec";
      quizBtn.href = rootPrefix + "quiz.html";
      quizBtn.textContent = "Quiz Arena";

      grid.append(dashBtn, quizBtn);

      const signOutBtn = document.createElement("button");
      signOutBtn.type = "button";
      signOutBtn.className = "sn-ud-btn sec";
      signOutBtn.style.cssText = "font-size:12.5px;padding:7px 12px;color:#64748b;";
      signOutBtn.textContent = "Sign out";
      signOutBtn.addEventListener("click", async () => {
        try {
          ["sn_bookmarks_v1", "sn_saved_ai_v1", "shorveer_ai_history_v1", "shorveer-sub-pref", "shorveer_ai_abuse_v1", "shorveer_site_index_v1"].forEach((k) => {
            localStorage.removeItem(k);
          });
          const sec = location.protocol === "https:" ? "; Secure" : "";
          document.cookie = "sn_sub_pref=; path=/; max-age=0; SameSite=Lax" + sec;
        } catch {}
        if (window.Clerk) await window.Clerk.signOut();
        window.location.reload();
      });

      accountBox.append(top, grid, signOutBtn);
    } else {
      fabLabel.textContent = "User Panel";
      fabIco.className = "sn-user-fab-ico";
      fabIco.textContent = "👤";

      const badge = document.createElement("div");
      badge.style.cssText = "font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#047857;";
      badge.textContent = "Student Access";

      const desc = document.createElement("p");
      desc.style.cssText = "font-size:13px;color:#475569;margin:6px 0 12px;line-height:1.45;";
      desc.textContent = "Sign in with Google to open your Student Dashboard, unlock level avatars & earn official Quiz XP.";

      const row = document.createElement("div");
      row.style.cssText = "display:flex;flex-direction:column;gap:8px;";

      const siBtn = document.createElement("a");
      siBtn.className = "sn-ud-btn";
      siBtn.href = accountHref;
      siBtn.textContent = "Sign In / Sign Up with Google →";

      const qzBtn = document.createElement("a");
      qzBtn.className = "sn-ud-btn sec";
      qzBtn.href = rootPrefix + "quiz.html";
      qzBtn.textContent = "Quiz Arena";

      const aiBtn = document.createElement("a");
      aiBtn.className = "sn-ud-btn sec";
      aiBtn.href = rootPrefix + "shorveer-ai.html";
      aiBtn.textContent = "Shorveer AI Assistant";

      row.append(siBtn, qzBtn, aiBtn);
      accountBox.append(badge, desc, row);
    }
  }

  function initLeftUserPanel(rootPrefix, accountHref) {
    if (document.getElementById("snUserFab")) return;
    const style = document.createElement("style");
    style.textContent = [
      ".sn-user-fab{position:fixed;left:18px;bottom:20px;z-index:9997;display:inline-flex;align-items:center;gap:8px;padding:8px 14px 8px 8px;border-radius:999px;border:1px solid rgba(15,23,42,.15);background:#ffffff;color:#0f172a;font:700 13px/1 'Inter','Figtree',system-ui,sans-serif;cursor:pointer;box-shadow:0 12px 28px rgba(15,23,42,.16);transition:transform .16s,border-color .16s}",
      ".sn-user-fab:hover{transform:translateY(-2px);border-color:#047857}",
      ".sn-user-fab-ico{width:26px;height:26px;border-radius:50%;background:#047857;color:#fff;display:grid;place-items:center;font-size:12px;font-weight:800;overflow:hidden}",
      ".sn-user-fab-ico.gold{box-shadow:0 0 0 2px #d8a441,0 0 10px rgba(216,164,65,.6)}",
      ".sn-gold-name{background:linear-gradient(90deg,#b8860b,#d8a441,#b8860b);-webkit-background-clip:text;background-clip:text;color:transparent;font-weight:800}",
      ".sn-user-drawer{position:fixed;top:0;left:0;bottom:0;width:min(360px,92vw);z-index:10030;background:#f8fafc;color:#0f172a;border-right:1px solid #e2e8f0;box-shadow:20px 0 50px rgba(15,23,42,.22);transform:translateX(-105%);transition:transform .24s cubic-bezier(.22,1,.36,1);display:flex;flex-direction:column;font-family:'Inter','Figtree',system-ui,sans-serif}",
      ".sn-user-drawer.open{transform:translateX(0)}",
      ".sn-ud-head{padding:16px 18px;background:#0f172a;color:#fff;display:flex;align-items:center;justify-content:space-between}",
      ".sn-ud-body{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:14px}",
      ".sn-ud-card{border:1px solid #e2e8f0;border-radius:16px;padding:14px;background:#ffffff;box-shadow:0 4px 12px -6px rgba(15,23,42,.06)}",
      ".sn-ud-btn{width:100%;padding:9px 12px;border-radius:10px;border:0;background:#047857;color:#fff;font:700 13px 'Inter',system-ui,sans-serif;cursor:pointer;text-align:center;display:inline-block;text-decoration:none}",
      ".sn-ud-btn.sec{background:#f8fafc;color:#0f172a;border:1px solid #cbd5e1}",
      ".sn-ud-list{display:flex;flex-direction:column;gap:6px;margin-top:8px}",
      ".sn-ud-item{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;font-size:12.5px}",
      ".sn-ud-item a{color:#047857;font-weight:600;text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"
    ].join("");
    document.head.appendChild(style);

    const fab = document.createElement("button");
    fab.type = "button";
    fab.id = "snUserFab";
    fab.className = "sn-user-fab";
    fab.setAttribute("aria-label", "Open User Control Panel");
    const fabIco = document.createElement("span");
    fabIco.className = "sn-user-fab-ico";
    fabIco.setAttribute("aria-hidden", "true");
    fabIco.textContent = "👤";
    const fabLabel = document.createElement("span");
    fabLabel.textContent = "User Panel";
    fab.append(fabIco, fabLabel);

    const drawer = document.createElement("aside");
    drawer.id = "snUserDrawer";
    drawer.className = "sn-user-drawer";
    drawer.setAttribute("aria-label", "User Control Panel");
    drawer.innerHTML = [
      '<div class="sn-ud-head">',
      '  <div style="display:flex;align-items:center;gap:10px;"><span style="width:28px;height:28px;border-radius:9px;background:#10b981;color:#022c22;display:grid;place-items:center;font-weight:900;font-size:13px;">SN</span><strong style="font-size:15px;">Student Panel</strong></div>',
      '  <button type="button" id="snUdClose" style="background:none;border:0;font-size:18px;cursor:pointer;color:#cbd5e1;" aria-label="Close panel">✕</button>',
      '</div>',
      '<div class="sn-ud-body">',
      '  <div class="sn-ud-card" id="snUdAccountCard"></div>',
      '  <div class="sn-ud-card">',
      '    <div style="display:flex;align-items:center;justify-content:space-between;">',
      '      <strong style="font-size:13.5px;">Page Bookmarks</strong>',
      '      <button type="button" id="snUdBookmarkBtn" style="border:0;background:#047857;color:#fff;border-radius:8px;padding:5px 10px;font-size:12px;font-weight:700;cursor:pointer;">+ Bookmark Page</button>',
      '    </div>',
      '    <div id="snUdBookmarks" class="sn-ud-list"></div>',
      '  </div>',
      '  <div class="sn-ud-card">',
      '    <strong style="font-size:13.5px;">Quick Navigation</strong>',
      '    <div class="sn-ud-list">',
      '      <div class="sn-ud-item"><a href="' + rootPrefix + 'quiz.html">Class 12 Quiz Arena &amp; Leaderboard</a></div>',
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

    drawerRefs = {
      accountBox: drawer.querySelector("#snUdAccountCard"),
      fabIco,
      fabLabel
    };
    renderDrawerAccountCard(rootPrefix, accountHref, null);

    function isSignedInStudent() {
      try {
        return Boolean(window.Clerk && window.Clerk.user);
      } catch {
        return false;
      }
    }

    function captureExactBookmarkSpot() {
      const scrollY = Math.max(0, Math.round(window.scrollY || window.pageYOffset || 0));
      const docH = Math.max(1, (document.documentElement.scrollHeight || 1) - (window.innerHeight || 0));
      const scrollPct = Math.max(0, Math.min(100, Math.round((scrollY / docH) * 100)));
      const candidates = Array.from(document.querySelectorAll("main h1, main h2, main h3, main h4, h1, h2, h3"));
      let bestHeading = null;
      for (const el of candidates) {
        const txt = String(el.textContent || "").trim();
        if (!txt) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= 160) bestHeading = el;
      }
      const sectionTitle = bestHeading
        ? String(bestHeading.textContent || "").replace(/\s+/g, " ").trim().slice(0, 52)
        : "";
      const hash = bestHeading && bestHeading.id ? String(bestHeading.id).replace(/[^a-zA-Z0-9_-]/g, "") : "";
      const baseTitle = (document.title || window.location.pathname).split("|")[0].trim();
      const label = sectionTitle ? `${baseTitle} — ${sectionTitle} (${scrollPct}%)` : `${baseTitle} (${scrollPct}%)`;
      const path = window.location.pathname;
      const exactUrl = `${path}?sn_bm=${scrollY}${hash ? "#" + hash : ""}`;
      return { url: exactUrl, basePath: path, scrollY, scrollPct, sectionTitle, title: label, savedAt: new Date().toISOString() };
    }

    function showBmToast(msg) {
      let t = document.getElementById("snBmToast");
      if (!t) {
        t = document.createElement("div");
        t.id = "snBmToast";
        t.style.cssText = "position:fixed;bottom:76px;left:18px;z-index:10050;background:#191917;color:#fff;padding:10px 14px;border-radius:10px;font:600 12px system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.28);max-width:300px;transition:opacity .2s;";
        document.body.appendChild(t);
      }
      t.textContent = msg;
      t.style.opacity = "1";
      clearTimeout(t._timer);
      t._timer = setTimeout(() => { t.style.opacity = "0"; }, 2600);
    }

    function saveCurrentSpotBookmark() {
      if (!isSignedInStudent()) {
        showBmToast("Sign in with Google on your Account page to save exact-spot bookmarks.");
        setTimeout(() => { window.location.href = accountHref; }, 900);
        return;
      }
      const spot = captureExactBookmarkSpot();
      const cur = getBookmarks().filter((b) => b.url !== spot.url);
      cur.unshift(spot);
      saveBookmarks(cur);
      renderBookmarks();
      showBmToast(`Bookmarked spot: ${spot.sectionTitle || spot.title} (${spot.scrollPct}%)`);
    }

    function renderBookmarks() {
      const box = drawer.querySelector("#snUdBookmarks");
      box.replaceChildren();
      if (!isSignedInStudent()) {
        const empty = document.createElement("span");
        empty.style.cssText = "font-size:12.5px;color:#64748b;";
        empty.textContent = "Sign in with Google to save & jump to exact study spots.";
        box.appendChild(empty);
        return;
      }
      const list = getBookmarks().filter((b) => safeBookmarkUrl(b.url));
      if (!list.length) {
        const empty = document.createElement("span");
        empty.style.cssText = "font-size:12.5px;color:#64748b;";
        empty.textContent = 'No bookmarks yet. Click "+ Bookmark Spot" at any section.';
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

    // Update drawer button label to reflect exact-spot bookmarking
    const bmBtn = drawer.querySelector("#snUdBookmarkBtn");
    if (bmBtn) {
      bmBtn.textContent = "+ Bookmark Spot";
      bmBtn.addEventListener("click", saveCurrentSpotBookmark);
    }

    // Quick floating 1-click exact-spot Bookmark button (does not overlap account FAB)
    if (!document.getElementById("snBmQuickFab") && !/\/account\.html$/i.test(window.location.pathname)) {
      const qFab = document.createElement("button");
      qFab.id = "snBmQuickFab";
      qFab.type = "button";
      qFab.title = "Bookmark exact study spot (signed-in students)";
      qFab.setAttribute("aria-label", "Bookmark exact study spot");
      qFab.textContent = "🔖";
      qFab.style.cssText = "position:fixed;bottom:18px;left:18px;z-index:9990;width:44px;height:44px;border-radius:50%;border:1px solid rgba(216,164,65,.55);background:#191917;color:#ffe2a0;font-size:18px;display:grid;place-items:center;cursor:pointer;box-shadow:0 8px 22px rgba(0,0,0,.28);";
      qFab.addEventListener("click", saveCurrentSpotBookmark);
      document.body.appendChild(qFab);
    }

    // Restore exact saved scroll position when opening a ?sn_bm=<scrollY> link
    try {
      const params = new URLSearchParams(window.location.search);
      const bmRaw = params.get("sn_bm");
      if (bmRaw !== null && /^\d{1,6}$/.test(bmRaw)) {
        const targetY = Math.min(200000, Math.max(0, parseInt(bmRaw, 10)));
        setTimeout(() => {
          window.scrollTo({ top: targetY, behavior: "smooth" });
          showBmToast("Jumped to your bookmarked spot.");
        }, 280);
      }
    } catch {}

    fab.addEventListener("click", () => {
      renderBookmarks();
      drawer.classList.toggle("open");
    });
    drawer.querySelector("#snUdClose").addEventListener("click", () => drawer.classList.remove("open"));
  }

  function ensureHeaderAccountButton() {
    if (document.getElementById("snHeaderAccountBtn")) return;
    if (/account\.html$/i.test(window.location.pathname)) return;
    const rootPrefix = getRootPrefix();
    const href = rootPrefix + "account.html";

    const navActions = document.querySelector(".nav-actions");
    if (navActions) {
      const wrap = document.createElement("div");
      wrap.id = "snHeaderAccountBtn";
      wrap.style.cssText = "display:inline-flex;align-items:center;gap:6px;";
      headerWrap = wrap;
      renderHeaderAuthState(rootPrefix, href, null);

      const menuBtn = navActions.querySelector("#menuButton, .menu-toggle");
      if (menuBtn) navActions.insertBefore(wrap, menuBtn);
      else navActions.appendChild(wrap);
    }

    const mobileMenu = document.getElementById("mobileMenu");
    if (mobileMenu && !mobileMenu.querySelector('a[href$="account.html"]')) {
      const ma = document.createElement("a");
      ma.href = href;
      ma.textContent = "Student Account";
      mobileMenu.insertBefore(ma, mobileMenu.firstChild);
    }

    initLeftUserPanel(rootPrefix, href);
  }

  function syncGlobalClerkAuth(rootPrefix, accountHref) {
    if (/account\.html$/i.test(window.location.pathname)) return;

    async function applyUser() {
      const user = window.Clerk?.user || null;
      renderHeaderAuthState(rootPrefix, accountHref, user);
      renderDrawerAccountCard(rootPrefix, accountHref, user);
      if (!user) {
        try {
          ["sn_bookmarks_v1", "sn_saved_ai_v1", "shorveer_ai_history_v1", "shorveer-sub-pref", "shorveer_ai_abuse_v1", "shorveer_site_index_v1"].forEach((k) => {
            localStorage.removeItem(k);
          });
          const sec = location.protocol === "https:" ? "; Secure" : "";
          document.cookie = "sn_sub_pref=; path=/; max-age=0; SameSite=Lax" + sec;
        } catch {}
        return;
      }
      if (user && footerRefs) {
        const email = user.primaryEmailAddress?.emailAddress || "";
        if (footerRefs.emailInput && email) footerRefs.emailInput.value = email;
        if (footerRefs.subBtn) footerRefs.subBtn.textContent = "Manage Alerts →";
      }
      if (user && window.Clerk?.session && drawerRefs) {
        try {
          const token = await window.Clerk.session.getToken();
          if (token) {
            const res = await fetch("https://shorveernotes.website/api/quiz/profile", {
              headers: { "Authorization": "Bearer " + token }
            });
            if (res.ok) {
              const p = await res.json();
              const isGold = Boolean(p.isGoldElite);
              const lvl = p.levelInfo || { level: 1, title: "Scholar" };
              const st = p.stats || {};
              const avObj = (p.avatars || []).find((a) => a.id === st.avatar_id);
              drawerRefs.fabIco.classList.toggle("gold", isGold);
              if (typeof st.custom_avatar_data === "string" && /^data:image\/(png|jpeg|webp);base64,/.test(st.custom_avatar_data)) {
                drawerRefs.fabIco.textContent = "";
                const im = document.createElement("img");
                im.src = st.custom_avatar_data;
                im.alt = "";
                im.style.cssText = "width:100%;height:100%;object-fit:cover;border-radius:999px;";
                drawerRefs.fabIco.appendChild(im);
              } else if (avObj?.icon) {
                drawerRefs.fabIco.textContent = avObj.icon;
              }
              drawerRefs.fabLabel.classList.toggle("sn-gold-name", isGold);
              drawerRefs.fabLabel.textContent = `Lvl ${lvl.level}${isGold ? " ★" : ""}`;
            }
          }
        } catch {}
      }
    }

    async function waitAndLoad() {
      if (!window.Clerk) return false;
      try {
        await window.Clerk.load();
        applyUser();
        return true;
      } catch {
        return false;
      }
    }

    if (window.Clerk) {
      waitAndLoad();
      return;
    }

    if (!document.querySelector('script[data-clerk-publishable-key]')) {
      const s = document.createElement("script");
      s.async = true;
      s.crossOrigin = "anonymous";
      s.setAttribute("data-clerk-publishable-key", CLERK_PK);
      s.src = CLERK_SRC;
      document.head.appendChild(s);
    }

    let tries = 0;
    const poll = setInterval(async () => {
      if (window.Clerk) {
        clearInterval(poll);
        await waitAndLoad();
      } else if (++tries > 40) {
        clearInterval(poll);
      }
    }, 150);
  }

  function initAlertsBar() {
    ensureHeaderAccountButton();
    const rootPrefix = getRootPrefix();
    const accountHref = rootPrefix + "account.html";
    const bar = ensureBarElement();

    if (bar) {
      const form = bar.querySelector("#snAlertForm");
      const emailInput = bar.querySelector("#snAlertEmail");
      const subBtn = bar.querySelector("#snAlertSubBtn");
      const pushBtn = bar.querySelector("#snPushBtn");
      const statusEl = bar.querySelector("#snAlertStatus");
      footerRefs = { emailInput, subBtn };

      function setStatus(msg, tone) {
        if (!statusEl) return;
        statusEl.textContent = msg || "";
        statusEl.className = "sn-alerts-status" + (tone ? " is-" + tone : "");
      }

      function syncUiFromPrefs() {
        const prefs = loadPrefs();
        if (emailInput && prefs.email) emailInput.value = prefs.email;
        if (subBtn && prefs.emailSubscribed) subBtn.textContent = "Subscribed ✓";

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
        if (prefs.emailSubscribed && prefs.email) parts.push(`Updates saved for ${prefs.email}`);
        if (prefs.pushStatus === "subscribed") parts.push("Browser push alerts active");
        else if (prefs.pushStatus === "permission_granted_no_vapid") parts.push("Browser study alerts are enabled on this device.");
        if (parts.length) setStatus(parts.join(" · "), "ok");
      }

      syncUiFromPrefs();

      if (form && emailInput) {
        if (subBtn) subBtn.textContent = "Verify & Subscribe →";
        emailInput.placeholder = "Verified sign-in required (Google / Email + 2FA)";
        emailInput.readOnly = true;
        emailInput.style.cursor = "pointer";
        emailInput.addEventListener("click", () => { window.location.href = accountHref; });
        form.addEventListener("submit", (e) => {
          e.preventDefault();
          window.location.href = accountHref;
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
            const permission = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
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
            setStatus(res.skipped ? "Browser study alerts are enabled on this device." : "Browser push alerts enabled!", "ok");
          } catch (err) {
            setStatus(`Could not enable push alerts (${err.message}).`, "warn");
          } finally {
            pushBtn.disabled = false;
          }
        });
      }
    }

    syncGlobalClerkAuth(rootPrefix, accountHref);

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
