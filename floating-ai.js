(function () {
  "use strict";

  function resolveRoot() {
    var scripts = document.querySelectorAll("script[src]");
    for (var i = scripts.length - 1; i >= 0; i--) {
      var src = scripts[i].getAttribute("src") || "";
      var m = src.match(/^((?:\.\.\/)+)floating-ai\.js/);
      if (m) return m[1];
      if (src.startsWith("floating-ai.js") || src.startsWith("/floating-ai.js")) return "";
    }
    return "";
  }

  var ROOT = resolveRoot();
  var AI_PAGE_URL = ROOT + "shorveer-ai.html";
  var CACHE_KEY = "shorveer_site_index_v1";
  var KNOWN_ROUTES = [
    "index.html",
    "about.html",
    "about-notes.html",
    "contact.html",
    "exam-info.html",
    "exam-updates.html",
    "faq.html",
    "notes.html",
    "pyq.html",
    "report-issue.html",
    "sitemap.html",
    "study-material.html",
    "suggest-feature.html",
    "terms.html"
  ];

  if (/shorveer-ai\.html$/i.test(location.pathname)) return;

  var style = document.createElement("style");
  style.textContent = [
    ".sn-fab{position:fixed;right:20px;bottom:20px;z-index:9998;display:inline-flex;align-items:center;gap:8px;padding:12px 18px;border-radius:999px;border:1.5px solid #ff4829;background:#171412;color:#f6f4f0;font:600 .85rem/1 'Figtree','Inter',system-ui,sans-serif;cursor:pointer;box-shadow:0 14px 32px rgba(23,20,18,.28);transition:transform .2s,background .2s,color .2s,bottom .25s}",
    ".sn-fab:hover{transform:translateY(-2px);background:#ff4829;color:#fff}",
    ".sn-fab-dot{width:8px;height:8px;border-radius:50%;background:#ff4829;box-shadow:0 0 8px rgba(255,72,41,.65)}",
    ".sn-fab:hover .sn-fab-dot{background:#fff}",
    "body.sn-cookie-open .sn-fab{bottom:205px}",
    "body.theme-dark .sn-fab{background:#f6f4f0;color:#171412}",
    "body.theme-dark .sn-fab:hover{background:#ff4829;color:#fff}",
    ".sn-float-win{position:fixed;right:20px;bottom:76px;z-index:10020;width:min(430px,calc(100vw - 24px));height:min(620px,calc(100dvh - 104px));display:none;flex-direction:column;background:#f6f4f0;border:1px solid rgba(23,20,18,.18);border-radius:16px;overflow:hidden;box-shadow:0 24px 70px rgba(23,20,18,.32);transition:width .2s ease,height .2s ease,inset .2s ease,border-radius .2s ease}",
    ".sn-float-win.open{display:flex}",
    ".sn-float-win.is-expanded{right:16px;bottom:16px;left:16px;top:16px;width:auto;height:auto;max-width:none;max-height:none;border-radius:16px}",
    "@media(max-width:640px){.sn-float-win{right:12px;left:12px;width:auto;bottom:72px;height:min(560px,calc(100dvh - 96px))}.sn-float-win.is-expanded{inset:0;border-radius:0}body.sn-cookie-open .sn-fab{bottom:215px}}",
    ".sn-float-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:11px 14px;background:#efe9df;border-bottom:1px solid rgba(23,20,18,.14);color:#171412;font:600 .75rem/1.2 'IBM Plex Mono',monospace}",
    "body.theme-dark .sn-float-win{background:#0e0d0c;border-color:rgba(245,242,238,.18)}",
    "body.theme-dark .sn-float-bar{background:#181614;border-bottom-color:rgba(245,242,238,.14);color:#f5f2ee}",
    ".sn-float-title{color:#ff4829;letter-spacing:.05em;text-transform:uppercase;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".sn-float-actions{display:flex;gap:6px;flex-shrink:0}",
    ".sn-float-btn{background:#fffefa;color:#171412;border:1px solid rgba(23,20,18,.2);border-radius:999px;padding:5px 11px;font:600 .7rem 'IBM Plex Mono',monospace;cursor:pointer;transition:border-color .2s,color .2s,background .2s}",
    ".sn-float-btn:hover{border-color:#ff4829;color:#ff4829}",
    "body.theme-dark .sn-float-btn{background:#131210;color:#f5f2ee;border-color:rgba(245,242,238,.2)}",
    ".sn-float-frame{flex:1;width:100%;height:100%;border:0;background:#0e0d0c}"
  ].join("");
  document.head.appendChild(style);

  var fab = document.createElement("button");
  fab.type = "button";
  fab.className = "sn-fab";
  fab.setAttribute("aria-label", "Open Shorveer AI");
  fab.innerHTML = '<span class="sn-fab-dot"></span><span>Shorveer AI</span>';

  var win = document.createElement("div");
  win.className = "sn-float-win";
  win.setAttribute("role", "dialog");
  win.setAttribute("aria-label", "Shorveer AI Floating Window");

  var bar = document.createElement("div");
  bar.className = "sn-float-bar";
  bar.innerHTML = [
    '<span class="sn-float-title" id="sn-ctx-label">Shorveer AI · Page Aware</span>',
    '<div class="sn-float-actions">',
    '<button type="button" class="sn-float-btn" id="sn-expand-btn" aria-label="Expand window">Expand ⤢</button>',
    '<button type="button" class="sn-float-btn" id="sn-close-btn" aria-label="Close">✕</button>',
    '</div>'
  ].join("");

  var iframe = document.createElement("iframe");
  iframe.className = "sn-float-frame";
  iframe.title = "Shorveer AI";

  win.appendChild(bar);
  win.appendChild(iframe);
  document.body.appendChild(fab);
  document.body.appendChild(win);

  var siteCache = null;
  try {
    var cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
    if (Array.isArray(cached) && cached.length) siteCache = cached;
  } catch (e) {}

  function getCurrentPageContext() {
    var clone = document.body.cloneNode(true);
    clone.querySelectorAll("script,style,noscript,svg,canvas,header,footer,.sn-fab,.sn-float-win").forEach(function (el) {
      el.remove();
    });
    var cleanText = (clone.innerText || "").replace(/\s+/g, " ").trim().slice(0, 3500);
    return {
      url: location.href,
      path: location.pathname,
      title: document.title,
      text: cleanText
    };
  }

  function scoreEntry(entry, tokens, rawQuery) {
    var title = (entry.title || "").toLowerCase();
    var snippet = (entry.snippet || "").toLowerCase();
    var url = (entry.url || "").toLowerCase();
    var score = 0;

    if (rawQuery && (title.indexOf(rawQuery) !== -1 || snippet.indexOf(rawQuery) !== -1)) {
      score += 12;
    }

    for (var i = 0; i < tokens.length; i++) {
      var t = tokens[i];
      if (title.indexOf(t) !== -1) score += 6;
      if (url.indexOf(t) !== -1) score += 3;
      var idx = snippet.indexOf(t);
      if (idx !== -1) {
        score += 2;
        if (snippet.indexOf(t, idx + t.length) !== -1) score += 1;
      }
    }
    return score;
  }

  function searchSite(query, limit) {
    var list = siteCache || [];
    var raw = String(query || "").toLowerCase().trim();
    var tokens = raw.match(/[a-z0-9]{2,}/g) || [];
    if (!tokens.length || !list.length) return [];

    return list
      .map(function (item) {
        return { item: item, score: scoreEntry(item, tokens, raw) };
      })
      .filter(function (x) { return x.score > 0; })
      .sort(function (a, b) { return b.score - a.score; })
      .slice(0, limit || 5)
      .map(function (x) { return x.item; });
  }

  window.shorveerSearch = searchSite;

  async function crawlSitePages() {
    var collected = [];
    var links = Array.from(document.querySelectorAll("a[href]"))
      .map(function (a) { return a.getAttribute("href"); })
      .filter(function (h) {
        return h && !h.startsWith("#") && !h.startsWith("mailto:") && !h.startsWith("http") && !h.startsWith("javascript:");
      });

    var candidates = Array.from(new Set(KNOWN_ROUTES.map(function (r) { return ROOT + r; }).concat(links))).slice(0, 14);

    for (var i = 0; i < candidates.length; i++) {
      try {
        var res = await fetch(candidates[i], { credentials: "same-origin" });
        if (!res.ok) continue;
        var html = await res.text();
        var parser = new DOMParser();
        var doc = parser.parseFromString(html, "text/html");
        doc.querySelectorAll("script,style,noscript,svg,header,footer").forEach(function (n) { n.remove(); });
        var title = (doc.title || candidates[i]).trim();
        var snippet = ((doc.body && doc.body.innerText) || "").replace(/\s+/g, " ").trim().slice(0, 900);
        if (snippet) {
          collected.push({
            url: new URL(candidates[i], location.origin).href,
            title: title,
            snippet: snippet
          });
        }
      } catch (e) {}
    }

    if (collected.length) {
      siteCache = collected;
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(collected));
      } catch (e) {}
    }
    return collected;
  }

  function syncContextToFrame() {
    if (!iframe.contentWindow) return;
    var pageCtx = getCurrentPageContext();
    var sitePages = siteCache || [];

    iframe.contentWindow.postMessage({
      type: "SHORVEER_PAGE_CONTEXT",
      page: pageCtx,
      sitePages: sitePages
    }, location.origin);

    crawlSitePages().then(function (pages) {
      if (pages.length && iframe.contentWindow) {
        iframe.contentWindow.postMessage({
          type: "SHORVEER_PAGE_CONTEXT",
          page: pageCtx,
          sitePages: pages
        }, location.origin);
      }
    });
  }

  function openWindow() {
    if (!iframe.getAttribute("src")) {
      iframe.setAttribute("src", AI_PAGE_URL + "?embed=1");
    }
    win.classList.add("open");
    var pageCtx = getCurrentPageContext();
    var lbl = document.getElementById("sn-ctx-label");
    if (lbl) lbl.textContent = "AI · " + (pageCtx.title || "Current Page");
    syncContextToFrame();
  }

  function closeWindow() {
    win.classList.remove("open");
    win.classList.remove("is-expanded");
    var expBtn = document.getElementById("sn-expand-btn");
    if (expBtn) expBtn.textContent = "Expand ⤢";
  }

  fab.addEventListener("click", function () {
    if (win.classList.contains("open")) closeWindow();
    else openWindow();
  });

  document.getElementById("sn-expand-btn").addEventListener("click", function () {
    var expanded = win.classList.toggle("is-expanded");
    this.textContent = expanded ? "Restore ⤡" : "Expand ⤢";
  });

  document.getElementById("sn-close-btn").addEventListener("click", closeWindow);

  iframe.addEventListener("load", function () {
    syncContextToFrame();
  });
})();
