/* Shorveer Notes — Floating Shorveer AI Window (embed=1 + pageContext) */
(function () {
  "use strict";

  if (window.self !== window.top) return;
  if (/\/shorveer-ai\.html$/i.test(window.location.pathname)) return;

  function resolveRoot() {
    const scripts = document.querySelectorAll("script[src]");
    for (let i = scripts.length - 1; i >= 0; i--) {
      const src = scripts[i].getAttribute("src") || "";
      const m = src.match(/^((?:\.\.\/)+)assets\/(?:floating-ai|app)\.js/);
      if (m) return m[1];
      if (/^\/?assets\/(?:floating-ai|app)\.js/.test(src)) return "";
    }
    return "";
  }

  const ROOT = resolveRoot();
  function toUrl(rel) {
    return ROOT + String(rel || "").replace(/^\/+/, "");
  }

  function injectStyles() {
    if (document.getElementById("snFloatingAiCss")) return;
    const style = document.createElement("style");
    style.id = "snFloatingAiCss";
    style.textContent = `
      .sn-ai-fab {
        position: fixed;
        right: 20px;
        bottom: 22px;
        z-index: 4400;
        display: inline-flex;
        align-items: center;
        gap: 9px;
        height: 46px;
        padding: 0 18px 0 13px;
        border-radius: 999px;
        background: #050505;
        color: #EDEFF2;
        border: 1px solid rgba(198, 255, 61, 0.55);
        box-shadow: 0 12px 30px rgba(0, 0, 0, 0.48), 0 0 18px -4px rgba(198, 255, 61, 0.32);
        font: 600 13.5px/1 'Inter', system-ui, sans-serif;
        cursor: pointer;
        text-decoration: none;
        transition: transform .18s ease, border-color .18s ease, box-shadow .18s ease;
      }
      .sn-ai-fab:hover {
        transform: translateY(-2px);
        border-color: #C6FF3D;
        color: #C6FF3D;
      }
      .sn-ai-fab-dot {
        width: 9px;
        height: 9px;
        border-radius: 50%;
        background: #C6FF3D;
        box-shadow: 0 0 10px #C6FF3D;
        flex-shrink: 0;
      }
      .sn-ai-win {
        position: fixed;
        right: 20px;
        bottom: 78px;
        z-index: 4450;
        width: min(430px, calc(100vw - 24px));
        height: min(640px, calc(100dvh - 104px));
        background: #050505;
        border: 1px solid rgba(198, 255, 61, 0.35);
        border-radius: 16px;
        box-shadow: 0 24px 64px rgba(0, 0, 0, 0.72);
        display: none;
        flex-direction: column;
        overflow: hidden;
      }
      .sn-ai-win.open {
        display: flex;
      }
      .sn-ai-win-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 10px 14px;
        background: #0a0a0c;
        border-bottom: 1px solid rgba(237, 239, 242, 0.14);
        color: #EDEFF2;
      }
      .sn-ai-win-title {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font: 700 13px/1 'Syne', 'Inter', sans-serif;
        letter-spacing: 0.04em;
        text-transform: uppercase;
      }
      .sn-ai-win-actions {
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }
      .sn-ai-win-link,
      .sn-ai-win-close {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        height: 28px;
        padding: 0 10px;
        border-radius: 999px;
        border: 1px solid rgba(237, 239, 242, 0.18);
        background: #141517;
        color: #C9CDD2;
        font: 500 11px/1 'IBM Plex Mono', monospace;
        text-decoration: none;
        cursor: pointer;
      }
      .sn-ai-win-link:hover,
      .sn-ai-win-close:hover {
        border-color: #C6FF3D;
        color: #C6FF3D;
      }
      .sn-ai-win-frame {
        width: 100%;
        flex: 1;
        border: 0;
        background: #050505;
      }
      @media (max-width: 600px) {
        .sn-ai-win {
          right: 8px;
          left: 8px;
          bottom: 72px;
          width: auto;
          height: min(78dvh, calc(100dvh - 88px));
        }
      }
    `;
    document.head.appendChild(style);
  }

  function extractPageContext() {
    const root = document.querySelector("main") || document.body;
    if (!root) {
      return { title: document.title || "", url: window.location.pathname, text: "" };
    }
    const clone = root.cloneNode(true);
    clone.querySelectorAll(
      "script, style, noscript, svg, header, nav, footer, .site-header, .sn-clean-footer, .sn-alerts-bar, .cookie, .search-layer, .theme-pop, #snAiWindow, #snAiFab"
    ).forEach((el) => el.remove());

    const text = String(clone.innerText || clone.textContent || "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 2600);

    return {
      title: document.title || "",
      url: window.location.pathname || "/",
      text
    };
  }

  function initFloatingAi() {
    if (!document.body) return;
    injectStyles();

    const oldFab = document.getElementById("snAiFab");
    if (oldFab) oldFab.remove();

    const fab = document.createElement("button");
    fab.id = "snAiFab";
    fab.type = "button";
    fab.className = "sn-ai-fab";
    fab.setAttribute("aria-label", "Open Shorveer AI");
    fab.setAttribute("aria-expanded", "false");
    fab.innerHTML = '<span class="sn-ai-fab-dot" aria-hidden="true"></span><span>Shorveer AI</span>';
    document.body.appendChild(fab);

    let win = null;
    let frame = null;

    function postContext() {
      if (!frame || !frame.contentWindow) return;
      const targetOrigin = window.location.protocol === "file:" ? "*" : window.location.origin;
      frame.contentWindow.postMessage(
        { type: "SHORVEER_PAGE_CONTEXT", pageContext: extractPageContext() },
        targetOrigin
      );
    }

    function ensureWindow() {
      if (win) return win;
      win = document.createElement("section");
      win.id = "snAiWindow";
      win.className = "sn-ai-win";
      win.setAttribute("aria-label", "Shorveer AI Floating Window");
      win.innerHTML =
        '<div class="sn-ai-win-bar">' +
          '<span class="sn-ai-win-title"><span class="sn-ai-fab-dot" aria-hidden="true"></span>Shorveer AI</span>' +
          '<div class="sn-ai-win-actions">' +
            `<a class="sn-ai-win-link" href="${toUrl("shorveer-ai.html")}" target="_top">Full Page ↗</a>` +
            '<button type="button" class="sn-ai-win-close" aria-label="Close Shorveer AI">✕</button>' +
          '</div>' +
        '</div>' +
        `<iframe class="sn-ai-win-frame" id="snAiFrame" title="Shorveer AI Assistant" src="${toUrl("shorveer-ai.html?embed=1")}"></iframe>`;
      document.body.appendChild(win);

      frame = win.querySelector("#snAiFrame");
      frame.addEventListener("load", postContext);

      win.querySelector(".sn-ai-win-close").addEventListener("click", () => {
        win.classList.remove("open");
        fab.setAttribute("aria-expanded", "false");
      });
      return win;
    }

    fab.addEventListener("click", () => {
      const box = ensureWindow();
      const willOpen = !box.classList.contains("open");
      box.classList.toggle("open", willOpen);
      fab.setAttribute("aria-expanded", String(willOpen));
      if (willOpen) postContext();
    });

    window.addEventListener("message", (event) => {
      if (window.location.protocol !== "file:" && event.origin !== window.location.origin) return;
      if (event.data && event.data.type === "SHORVEER_REQUEST_CONTEXT") {
        postContext();
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initFloatingAi);
  } else {
    initFloatingAi();
  }
})();
