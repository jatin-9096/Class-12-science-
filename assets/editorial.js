(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", function () {
    var menuBtn = document.getElementById("menuButton");
    var mobileMenu = document.getElementById("mobileMenu");
    if (menuBtn && mobileMenu) {
      menuBtn.addEventListener("click", function () {
        var open = mobileMenu.classList.toggle("is-open");
        menuBtn.setAttribute("aria-expanded", String(open));
      });
    }

    var cookieBox = document.getElementById("cookieBox");
    var acceptCookies = document.getElementById("acceptCookies");
    function syncCookieState() {
      var open = Boolean(cookieBox && !cookieBox.hidden);
      document.body.classList.toggle("sn-cookie-open", open);
    }
    try {
      if (localStorage.getItem("sn_cookie_ok") === "1" && cookieBox) {
        cookieBox.hidden = true;
      }
    } catch (e) {}
    syncCookieState();

    if (acceptCookies) {
      acceptCookies.addEventListener("click", function () {
        if (cookieBox) cookieBox.hidden = true;
        try { localStorage.setItem("sn_cookie_ok", "1"); } catch (e) {}
        syncCookieState();
      });
    }

    var mixColors = ["#ff4829", "#2563eb", "#059669", "#9333ea", "#d97706", "#e11d48"];
    var mixIndex = 0;
    var mixTimer = null;
    function stopMixColor() {
      if (mixTimer) { clearInterval(mixTimer); mixTimer = null; }
      document.documentElement.style.removeProperty("--accent");
    }
    function startMixColor() {
      stopMixColor();
      mixTimer = setInterval(function () {
        mixIndex = (mixIndex + 1) % mixColors.length;
        document.documentElement.style.setProperty("--accent", mixColors[mixIndex]);
      }, 1000);
    }

    var themeBtns = document.querySelectorAll("[data-theme-mode]");
    function applyThemeMode(mode) {
      themeBtns.forEach(function (b) {
        b.classList.toggle("active", b.getAttribute("data-theme-mode") === mode);
      });
      document.body.classList.remove("theme-dark", "theme-sepia");
      if (mode === "dark") { stopMixColor(); document.body.classList.add("theme-dark"); }
      else if (mode === "sepia") { stopMixColor(); document.body.classList.add("theme-sepia"); }
      else if (mode === "mix") { startMixColor(); }
      else { stopMixColor(); }
      try { localStorage.setItem("sn_theme_mode", mode); } catch (e) {}
    }

    themeBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyThemeMode(btn.getAttribute("data-theme-mode") || "cream");
      });
    });

    var fontBtns = document.querySelectorAll("[data-font-mode]");
    function applyFontMode(font) {
      fontBtns.forEach(function (b) {
        b.classList.toggle("active", b.getAttribute("data-font-mode") === font);
      });
      document.body.classList.remove("font-serif", "font-mono");
      if (font === "serif") document.body.classList.add("font-serif");
      if (font === "mono") document.body.classList.add("font-mono");
      try { localStorage.setItem("sn_font_mode", font); } catch (e) {}
    }

    fontBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyFontMode(btn.getAttribute("data-font-mode") || "sans");
      });
    });

    try {
      var savedTheme = localStorage.getItem("sn_theme_mode");
      if (savedTheme) applyThemeMode(savedTheme);
      var savedFont = localStorage.getItem("sn_font_mode");
      if (savedFont) applyFontMode(savedFont);
    } catch (e) {}

    // Anti-download & context-menu protection on diagrams and editorial images
    var protectedSel = ".sn-diagram-card, .hero-visual-frame, .subject-thumb, .workflow-frame";
    document.querySelectorAll(protectedSel + " img").forEach(function (img) {
      img.setAttribute("draggable", "false");
    });
    document.addEventListener("contextmenu", function (e) {
      if (e.target && (e.target.tagName === "IMG" || (e.target.closest && e.target.closest(protectedSel)))) {
        e.preventDefault();
      }
    });
    document.addEventListener("dragstart", function (e) {
      if (e.target && (e.target.tagName === "IMG" || (e.target.closest && e.target.closest(protectedSel)))) {
        e.preventDefault();
      }
    });

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.getRegistrations().then(function (regs) {
        regs.forEach(function (reg) { reg.unregister(); });
      });
    }

    var yearEl = document.getElementById("year");
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  });
})();
