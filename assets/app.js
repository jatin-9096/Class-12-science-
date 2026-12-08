/**
 * Shorveer Notes — Unified UI, Theme, Search, 3D Motion & MCQ Engine
 */
(function () {
  "use strict";

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch {} }
  };

  function resolveRootPrefix() {
    const htmlRoot = document.documentElement.dataset.root;
    if (htmlRoot !== undefined) return htmlRoot;
    const script = document.currentScript || document.querySelector('script[src*="assets/app.js"]');
    if (script) {
      const src = script.getAttribute("src") || "";
      const idx = src.indexOf("assets/app.js");
      if (idx >= 0) return src.slice(0, idx);
    }
    return "";
  }

  const ROOT = resolveRootPrefix();
  const toUrl = (rel) => {
    if (!rel) return ROOT + "index.html";
    if (/^(https?:|mailto:|#)/.test(rel)) return rel;
    return ROOT + rel.replace(/^\/+/, "");
  };

  function initApp() {
    // Dynamic copyright year
    document.querySelectorAll("#year, .sn-year").forEach((el) => {
      el.textContent = String(new Date().getFullYear());
    });

    // Ensure standardized footer fallback if any legacy page lacks support email
    const footerEl = document.querySelector("footer.sn-clean-footer");
    if (footerEl && !footerEl.innerHTML.includes("support.shorveernotes@gmail.com")) {
      const bottom = footerEl.querySelector(".sn-f-bottom");
      if (bottom) {
        const p = document.createElement("p");
        p.innerHTML = `<a class="sn-f-email" href="mailto:support.shorveernotes@gmail.com">support.shorveernotes@gmail.com</a> · <a href="${toUrl("contact.html")}">Contact</a> · <a href="${toUrl("privacy.html")}">Privacy Policy</a>`;
        bottom.appendChild(p);
      }
    }

    // ============ THEME ENGINE (All 9 Themes) ============
    const THEMES = {
      notebook: { hero: "https://images.unsplash.com/photo-1531346878377-a5be20888e57?auto=format&fit=crop&w=900&q=80", label: "the desk of a class 12 student" },
      chalkboard: { hero: "https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=900&q=80", label: "equations, one line at a time" },
      blueprint: { hero: "https://images.unsplash.com/photo-1581094271901-8022df4466f9?auto=format&fit=crop&w=900&q=80", label: "where the theory becomes engineering" },
      sunset: { hero: "https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=900&q=80", label: "late-night study, warm lamp" },
      emerald: { hero: "https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=900&q=80", label: "life sciences & the biology lab" },
      cyberpunk: { hero: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=900&q=80", label: "silicon, circuitry & quantum states" },
      minimal: { hero: "https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=900&q=80", label: "pure focus, zero noise" },
      dracula: { hero: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=900&q=80", label: "midnight coding & deep analysis" },
      solarized: { hero: "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=900&q=80", label: "pages turn, ideas stick" }
    };

    const html = document.documentElement;
    const themeButton = document.getElementById("themeButton");
    const themePop = document.getElementById("themePop");
    const heroImage = document.getElementById("heroImage");
    const heroCaption = document.querySelector(".polaroid-caption");
    const themeOpts = document.querySelectorAll(".theme-opt");

    function applyTheme(name) {
      if (!THEMES[name]) name = "notebook";
      html.setAttribute("data-theme", name);
      store.set("shorveer-theme-name", name);
      themeOpts.forEach((btn) => {
        btn.setAttribute("aria-pressed", String(btn.dataset.themeValue === name));
      });
      if (heroImage && !heroImage.dataset.fixedHero && THEMES[name]) {
        heroImage.classList.add("fading");
        setTimeout(() => {
          heroImage.src = THEMES[name].hero;
          if (heroCaption) heroCaption.textContent = THEMES[name].label;
          heroImage.classList.remove("fading");
        }, 220);
      }
      if (window.ShorveerBgEngine) window.ShorveerBgEngine.refreshPalette();
    }

    applyTheme(store.get("shorveer-theme-name") || "notebook");

    if (themeButton && themePop) {
      themeButton.addEventListener("click", (e) => {
        e.stopPropagation();
        const open = themePop.classList.toggle("open");
        themeButton.setAttribute("aria-expanded", String(open));
      });
      themeOpts.forEach((btn) => {
        btn.addEventListener("click", () => {
          applyTheme(btn.dataset.themeValue);
          themePop.classList.remove("open");
          themeButton.setAttribute("aria-expanded", "false");
        });
      });
      document.addEventListener("click", (e) => {
        if (!themePop.contains(e.target) && !themeButton.contains(e.target)) {
          themePop.classList.remove("open");
          themeButton.setAttribute("aria-expanded", "false");
        }
      });
    }

    // ============ 3D MOTION TOGGLE ============
    const motionToggle = document.getElementById("motionToggle");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function syncMotionUI(enabled) {
      const state = enabled && !reduceMotion ? "on" : "off";
      html.setAttribute("data-motion", state);
      if (motionToggle) {
        motionToggle.setAttribute("aria-pressed", String(state === "on"));
        motionToggle.title = state === "on" ? "3D Motion: ON (click to pause)" : "3D Motion: OFF (click to enable)";
        const label = motionToggle.querySelector(".motion-label");
        if (label) label.textContent = state === "on" ? "3D: ON" : "3D: OFF";
      }
    }

    const initialMotion = reduceMotion ? false : (store.get("shorveer-3d-motion") !== "off");
    syncMotionUI(initialMotion);

    if (motionToggle) {
      motionToggle.addEventListener("click", () => {
        const next = html.getAttribute("data-motion") !== "on";
        if (window.ShorveerBgEngine) {
          window.ShorveerBgEngine.setEnabled(next);
        } else {
          store.set("shorveer-3d-motion", next ? "on" : "off");
        }
        syncMotionUI(next);
      });
    }

    // ============ 3D TILT & PARALLAX ============
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const heroArt = document.getElementById("heroArt");
    const heroStage = document.getElementById("heroStage");

    if (heroArt && heroStage && finePointer && !reduceMotion) {
      heroArt.addEventListener("mousemove", (e) => {
        if (html.getAttribute("data-motion") === "off") return;
        const rect = heroArt.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        heroStage.style.transform = `perspective(1200px) rotateX(${-y * 12}deg) rotateY(${x * 12}deg) translateZ(8px)`;
      });
      heroArt.addEventListener("mouseleave", () => {
        heroStage.style.transform = "perspective(1200px) rotateX(0) rotateY(0) translateZ(0)";
      });
    }

    if (finePointer && !reduceMotion) {
      document.querySelectorAll("[data-tilt], .rl-card, .resource").forEach((el) => {
        el.addEventListener("mousemove", (e) => {
          if (html.getAttribute("data-motion") === "off") return;
          const r = el.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width - 0.5;
          const py = (e.clientY - r.top) / r.height - 0.5;
          el.style.transform = `perspective(900px) rotateX(${-py * 6}deg) rotateY(${px * 6}deg) translateY(-3px)`;
        });
        el.addEventListener("mouseleave", () => {
          el.style.transform = "";
        });
      });
    }

    // ============ FLIP CARDS ============
    const isTouch = window.matchMedia("(hover: none)").matches;
    document.querySelectorAll(".flip-card").forEach((card) => {
      if (isTouch) {
        card.addEventListener("click", (e) => {
          if (e.target.closest("a")) return;
          card.classList.toggle("flipped");
        });
      }
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          if (e.target.closest("a")) return;
          e.preventDefault();
          card.classList.toggle("flipped");
        }
      });
    });

    // ============ IN-PAGE CHAPTER FILTER ============
    const chapterSearchInput = document.getElementById("chapterSearch");
    if (chapterSearchInput) {
      const chapterItems = document.querySelectorAll(".chapter-item");
      chapterSearchInput.addEventListener("input", (e) => {
        const q = e.target.value.toLowerCase().trim();
        chapterItems.forEach((item) => {
          const text = item.innerText.toLowerCase();
          const keywords = (item.dataset.keywords || "").toLowerCase();
          item.style.display = (text.includes(q) || keywords.includes(q)) ? "" : "none";
        });
      });
    }

    // ============ GLOBAL FUZZY SEARCH ENGINE ============
    const FALLBACK_HUBS = [
      { title: "Physics Hub", subject: "Physics", chapter: "Physics Hub", resource_type: "Subject Hub", description: "Class 12 Physics — 14 chapters, derivations, numericals & MCQs", url: "physics/index.html", keywords: "physics, derivations, numericals, mcq" },
      { title: "Chemistry Hub", subject: "Chemistry", chapter: "Chemistry Hub", resource_type: "Subject Hub", description: "Class 12 Chemistry — 10 Physical, Inorganic & Organic chapters", url: "chemistry/index.html", keywords: "chemistry, organic, inorganic, physical" },
      { title: "Mathematics Hub", subject: "Mathematics", chapter: "Mathematics Hub", resource_type: "Subject Hub", description: "Class 12 Mathematics — 13 chapters, proofs, formulas & PYQs", url: "mathematics/index.html", keywords: "mathematics, calculus, matrices, vectors" },
      { title: "English Core Hub", subject: "English Core", chapter: "English Core Hub", resource_type: "Subject Hub", description: "Flamingo, Vistas, Reading Comprehension & Writing Skills", url: "english/index.html", keywords: "english, flamingo, vistas, poetry" }
    ];

    let searchEntries = [];
    let indexLoaded = false;
    let indexLoading = null;
    let activeResultIdx = -1;

    function normStr(s) {
      return String(s || "")
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    }

    function escHtml(s) {
      return String(s || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    }

    function editDistance(a, b, maxDist) {
      const la = a.length;
      const lb = b.length;
      if (Math.abs(la - lb) > maxDist) return maxDist + 1;
      const prev = new Array(lb + 1);
      const curr = new Array(lb + 1);
      for (let j = 0; j <= lb; j++) prev[j] = j;
      for (let i = 1; i <= la; i++) {
        curr[0] = i;
        let rowMin = curr[0];
        const ca = a.charCodeAt(i - 1);
        for (let j = 1; j <= lb; j++) {
          const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
          const v = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
          curr[j] = v;
          if (v < rowMin) rowMin = v;
        }
        if (rowMin > maxDist) return maxDist + 1;
        for (let j = 0; j <= lb; j++) prev[j] = curr[j];
      }
      return prev[lb];
    }

    function subjectLabel(s) {
      const map = {
        english: "English Core",
        physics: "Physics",
        chemistry: "Chemistry",
        mathematics: "Mathematics",
        site: "Site"
      };
      const k = String(s || "").toLowerCase();
      return map[k] || s || "";
    }

    function prepareEntries(rawList) {
      return rawList.map((item) => {
        const nTitle = normStr(item.title);
        const nChapter = normStr(item.chapter);
        const nSubject = normStr(item.subject);
        const nType = normStr(item.resource_type || item.pageType);
        const nHeadings = normStr(Array.isArray(item.headings) ? item.headings.join(" ") : "");
        const nEntities = normStr(Array.isArray(item.entities) ? item.entities.join(" ") : "");
        const nFormulas = normStr(Array.isArray(item.formulasAndTerms) ? item.formulasAndTerms.join(" ") : "");
        const nExcerpt = normStr(item.contentExcerpt || "");
        const nKeywords = normStr(item.keywords);
        const nDesc = normStr(item.description);
        const wordSet = new Set(
          `${nTitle} ${nChapter} ${nSubject} ${nType} ${nHeadings} ${nEntities} ${nFormulas} ${nKeywords}`
            .split(" ")
            .filter((w) => w.length >= 3)
        );
        return {
          ...item,
          nTitle,
          nChapter,
          nSubject,
          nType,
          nHeadings,
          nEntities,
          nFormulas,
          nExcerpt,
          nKeywords,
          nDesc,
          words: Array.from(wordSet),
          primaryWords: Array.from(new Set(`${nTitle} ${nChapter} ${nType} ${nEntities}`.split(" ").filter((w) => w.length >= 3)))
        };
      });
    }

    function loadSearchIndex() {
      const hasFull = typeof window !== "undefined" && Array.isArray(window.SHORVEER_SEARCH_INDEX) && window.SHORVEER_SEARCH_INDEX.length > 0;
      if (indexLoaded && searchEntries.length && (!hasFull || searchEntries.length >= window.SHORVEER_SEARCH_INDEX.length)) {
        return searchEntries;
      }
      const raw = hasFull ? window.SHORVEER_SEARCH_INDEX : FALLBACK_HUBS;
      searchEntries = prepareEntries(raw);
      indexLoaded = hasFull;
      return searchEntries;
    }

    function ensureSearchIndex() {
      if (typeof window !== "undefined" && Array.isArray(window.SHORVEER_SEARCH_INDEX) && window.SHORVEER_SEARCH_INDEX.length) {
        return Promise.resolve(loadSearchIndex());
      }
      if (indexLoading) return indexLoading;
      indexLoading = new Promise((resolve) => {
        const script = document.createElement("script");
        script.src = toUrl("assets/search-index.js");
        script.async = true;
        script.onload = () => resolve(loadSearchIndex());
        script.onerror = () => resolve(loadSearchIndex());
        (document.head || document.body || document.documentElement).appendChild(script);
      });
      return indexLoading;
    }

    function tokenVariants(t) {
      const vars = [t];
      if (t.endsWith("ies") && t.length > 4) vars.push(t.slice(0, -3) + "y");
      else if (t.endsWith("es") && t.length > 4) { vars.push(t.slice(0, -2)); vars.push(t.slice(0, -1)); }
      else if (t.endsWith("s") && t.length > 3) vars.push(t.slice(0, -1));
      else if (t.length >= 3) { vars.push(t + "s"); vars.push(t + "es"); }
      if (t === "matrix") vars.push("matrices");
      if (t === "matrices") vars.push("matrix");
      return vars;
    }

    const RESOURCE_PRIORITY = {
      "Subject Hub": 8,
      "Long Notes": 7,
      "Short Notes": 6,
      "Timed MCQs": 5,
      "Q&A / PYQs": 4,
      "Word Meanings": 3,
      "Numericals": 2,
      "Visual Maps": 1
    };

    const POPULAR_URLS = [
      "chemistry/solutions/long-notes.html",
      "chemistry/electrochemistry/long-notes.html",
      "english/the-last-lesson/long-notes.html",
      "english/the-tiger-king/long-notes.html",
      "mathematics/integrals/long-notes.html",
      "physics/chapter9.html"
    ];

    function scoreEntry(entry, nq, tokens) {
      let score = 0;
      if (entry.nChapter === nq || entry.nTitle === nq) score += 140;
      else if (entry.nChapter.startsWith(nq) || entry.nTitle.startsWith(nq)) score += 105;
      else if (entry.nChapter.includes(nq) || entry.nTitle.includes(nq)) score += 75;
      else if (entry.nEntities && entry.nEntities.includes(nq)) score += 95;
      else if (entry.nFormulas && entry.nFormulas.includes(nq)) score += 70;
      else if (entry.nHeadings && entry.nHeadings.includes(nq)) score += 65;
      else if (entry.nKeywords.includes(nq)) score += 45;
      else if (entry.nExcerpt && entry.nExcerpt.includes(nq)) score += 38;
      else if (entry.nDesc.includes(nq)) score += 25;

      let matchedTokens = 0;
      for (const rawTok of tokens) {
        const variants = tokenVariants(rawTok);
        let tokScore = 0;
        for (const t of variants) {
          let s = 0;
          const typeMatch = entry.nType.includes(t) || (t === "summary" && entry.nType === "long notes") || (t === "pyq" && entry.nType.includes("pyq")) || (t === "notes" && entry.nType.includes("notes"));
          if (typeMatch) s = 48;
          else if (entry.primaryWords.includes(t)) s = 42;
          else if (entry.nEntities && entry.nEntities.includes(t)) s = 38;
          else if (entry.primaryWords.some((w) => w.startsWith(t))) s = 30;
          else if (entry.nFormulas && entry.nFormulas.includes(t)) s = 28;
          else if (entry.nHeadings && entry.nHeadings.includes(t)) s = 26;
          else if (entry.nChapter.includes(t) || entry.nTitle.includes(t)) s = 24;
          else if (entry.nSubject.includes(t)) s = 20;
          else if (entry.words.includes(t)) s = 18;
          else if (entry.words.some((w) => w.startsWith(t)) || entry.nKeywords.includes(t)) s = 14;
          else if (entry.nExcerpt && entry.nExcerpt.includes(t)) s = 12;
          else if (entry.nDesc.includes(t)) s = 9;
          if (s > tokScore) tokScore = s;
        }
        if (tokScore === 0 && rawTok.length >= 4) {
          const maxD = rawTok.length >= 6 ? 2 : 1;
          let bestDist = maxD + 1;
          let inPrimary = false;
          for (const w of entry.primaryWords) {
            const d = editDistance(rawTok, w, maxD);
            if (d < bestDist) {
              bestDist = d;
              inPrimary = true;
            }
          }
          if (bestDist > 1) {
            for (const w of entry.words) {
              const d = editDistance(rawTok, w, maxD);
              if (d < bestDist) {
                bestDist = d;
                inPrimary = false;
              }
            }
          }
          if (bestDist <= maxD) {
            tokScore = (bestDist === 1 ? 22 : 14) + (inPrimary ? 10 : 0);
          }
        }
        if (tokScore > 0) {
          matchedTokens++;
          score += tokScore;
        }
      }

      if (tokens.length > 1) {
        if (matchedTokens === tokens.length) score += 60;
        else if (matchedTokens === 0) return 0;
        else score -= (tokens.length - matchedTokens) * 20;
      }

      if (score <= 0) return 0;
      return score + (RESOURCE_PRIORITY[entry.resource_type] || 0) * 0.5;
    }

    const searchButton = document.getElementById("searchButton");
    const searchLayer = document.getElementById("searchLayer");
    const searchClose = document.getElementById("searchClose");
    const searchInput = document.getElementById("searchInput");
    const searchResults = document.getElementById("searchResults");

    function updateActiveResult() {
      if (!searchResults) return;
      const items = searchResults.querySelectorAll(".result");
      items.forEach((el, idx) => {
        el.classList.toggle("active", idx === activeResultIdx);
      });
      if (activeResultIdx >= 0 && items[activeResultIdx]) {
        items[activeResultIdx].scrollIntoView({ block: "nearest" });
      }
    }

    function renderResults(query) {
      if (!searchResults) return;
      const list = loadSearchIndex();
      const nq = normStr(query);
      activeResultIdx = -1;

      let matches;
      if (!nq) {
        matches = POPULAR_URLS.map((u) => list.find((e) => e.url === u)).filter(Boolean);
        if (!matches.length) matches = list.slice(0, 6);
      } else {
        const tokens = nq.split(" ").filter(Boolean);
        matches = list
          .map((entry) => ({ entry, score: scoreEntry(entry, nq, tokens) }))
          .filter((x) => x.score > 0)
          .sort((a, b) => b.score - a.score)
          .slice(0, 16)
          .map((x) => x.entry);
      }

      if (!matches.length) {
        searchResults.innerHTML = '<div class="empty-result">No matching chapters found. Try searching a chapter name, topic, or subject like "Solutions" or "The Tiger King".</div>';
        return;
      }

      searchResults.innerHTML = matches.map((item) => `
        <a class="result" href="${toUrl(item.url)}">
          <div class="result-main">
            <div class="result-head">
              ${item.subject ? `<span class="sn-search-badge">${escHtml(subjectLabel(item.subject))}</span>` : ""}
              ${item.resource_type ? `<span class="sn-search-pill">${escHtml(item.resource_type)}</span>` : ""}
            </div>
            <strong>${escHtml(item.title)}</strong>
            <small>${escHtml(item.description || item.keywords || "")}</small>
          </div>
          <span class="go" aria-hidden="true">→</span>
        </a>
      `).join("");
    }

    function openSearch() {
      if (!searchLayer) return;
      searchLayer.classList.add("active");
      searchLayer.setAttribute("aria-hidden", "false");
      if (searchInput) setTimeout(() => searchInput.focus(), 50);
      renderResults(searchInput ? searchInput.value : "");
      if (!indexLoaded) {
        ensureSearchIndex().then(() => {
          if (searchLayer.classList.contains("active")) {
            renderResults(searchInput ? searchInput.value : "");
          }
        });
      }
    }

    function closeSearch() {
      if (!searchLayer) return;
      searchLayer.classList.remove("active");
      searchLayer.setAttribute("aria-hidden", "true");
      activeResultIdx = -1;
      if (searchInput) searchInput.value = "";
    }

    if (searchButton) searchButton.addEventListener("click", openSearch);
    if (searchClose) searchClose.addEventListener("click", closeSearch);
    if (searchLayer) searchLayer.addEventListener("click", (e) => { if (e.target === searchLayer) closeSearch(); });
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        const val = e.target.value;
        if (!indexLoaded) {
          ensureSearchIndex().then(() => renderResults(searchInput.value));
        }
        renderResults(val);
      });
      searchInput.addEventListener("keydown", (e) => {
        if (!searchResults) return;
        const items = searchResults.querySelectorAll(".result");
        if (!items.length) return;
        if (e.key === "ArrowDown") {
          e.preventDefault();
          activeResultIdx = (activeResultIdx + 1) % items.length;
          updateActiveResult();
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          activeResultIdx = activeResultIdx <= 0 ? items.length - 1 : activeResultIdx - 1;
          updateActiveResult();
        } else if (e.key === "Enter") {
          const target = activeResultIdx >= 0 ? items[activeResultIdx] : items[0];
          if (target) {
            e.preventDefault();
            window.location.href = target.getAttribute("href");
          }
        }
      });
    }

    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openSearch();
      }
    });

    // ============ MOBILE MENU ============
    const menuButton = document.getElementById("menuButton");
    const mobileMenu = document.getElementById("mobileMenu");
    function setMenu(open) {
      if (!mobileMenu || !menuButton) return;
      mobileMenu.classList.toggle("open", open);
      menuButton.setAttribute("aria-expanded", String(open));
      menuButton.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }
    if (menuButton && mobileMenu) {
      menuButton.addEventListener("click", () => setMenu(!mobileMenu.classList.contains("open")));
      mobileMenu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeSearch();
        setMenu(false);
        if (themePop) themePop.classList.remove("open");
        if (themeButton) themeButton.setAttribute("aria-expanded", "false");
        const mcqModal = document.getElementById("mcq-modal");
        if (mcqModal) mcqModal.classList.remove("open");
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openSearch();
      }
    });

    // ============ SCROLL REVEAL ============
    const reveals = document.querySelectorAll(".reveal, .topic-card, .mm-card, .flow-node");
    if ("IntersectionObserver" in window && !reduceMotion) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("visible");
            io.unobserve(en.target);
          }
        });
      }, { threshold: 0.08 });
      reveals.forEach((el) => io.observe(el));
    } else {
      reveals.forEach((el) => el.classList.add("visible"));
    }

    // ============ COOKIE CONSENT ============
    const COOKIE_KEY = "shorveer-cookie-consent";
    const cookieBox = document.getElementById("cookieBox");
    const acceptCookies = document.getElementById("acceptCookies");

    function getCookieConsent() {
      const fromStore = store.get(COOKIE_KEY);
      if (fromStore) return fromStore;
      try {
        const ss = sessionStorage.getItem(COOKIE_KEY);
        if (ss) return ss;
      } catch {}
      const match = document.cookie.match(/(?:^|;\s*)shorveer_cookie_consent=([^;]+)/);
      return match ? decodeURIComponent(match[1]) : null;
    }

    function saveCookieConsent(val) {
      store.set(COOKIE_KEY, val);
      try { sessionStorage.setItem(COOKIE_KEY, val); } catch {}
      try {
        document.cookie = `shorveer_cookie_consent=${encodeURIComponent(val)}; path=/; max-age=31536000; SameSite=Lax`;
      } catch {}
    }

    function hideCookieBox() {
      if (!cookieBox) return;
      cookieBox.classList.remove("show");
      cookieBox.setAttribute("aria-hidden", "true");
    }

    function showCookieBox() {
      if (!cookieBox) return;
      cookieBox.setAttribute("aria-hidden", "false");
      cookieBox.classList.add("show");
    }

    if (cookieBox) {
      const header = cookieBox.querySelector(".cookie-header");
      if (header && !cookieBox.querySelector(".cookie-close")) {
        const closeBtn = document.createElement("button");
        closeBtn.type = "button";
        closeBtn.className = "cookie-close";
        closeBtn.setAttribute("aria-label", "Dismiss cookie notice");
        closeBtn.textContent = "✕";
        closeBtn.addEventListener("click", () => {
          saveCookieConsent("dismissed");
          hideCookieBox();
        });
        header.appendChild(closeBtn);
      }

      if (!getCookieConsent()) {
        cookieBox.setAttribute("aria-hidden", "true");
        setTimeout(() => {
          if (!getCookieConsent()) showCookieBox();
        }, 1200);
      } else {
        hideCookieBox();
      }
    }

    if (acceptCookies && cookieBox) {
      acceptCookies.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        saveCookieConsent("accepted");
        hideCookieBox();
      });
    }

    window.ShorveerCookieConsent = {
      getStatus: getCookieConsent,
      accept: () => { saveCookieConsent("accepted"); hideCookieBox(); },
      open: showCookieBox,
      reset: () => {
        try { localStorage.removeItem(COOKIE_KEY); } catch {}
        try { sessionStorage.removeItem(COOKIE_KEY); } catch {}
        try { document.cookie = "shorveer_cookie_consent=; path=/; max-age=0; SameSite=Lax"; } catch {}
        showCookieBox();
      }
    };

    // ============ MOTIVATION ROTATOR (when present) ============
    const motEl = document.getElementById("motivationText");
    if (motEl && motEl.dataset.rotate !== "false") {
      const phrases = [
        "One chapter at a time.",
        "Understanding beats memorising.",
        "Small progress every day adds up.",
        "Read it once. Write it once. Learn it once.",
        "Every derivation earns its step marks.",
        "Your pace is the right pace."
      ];
      let idx = 0;
      setInterval(() => {
        motEl.classList.remove("show");
        setTimeout(() => {
          idx = (idx + 1) % phrases.length;
          motEl.textContent = phrases[idx];
          motEl.classList.add("show");
        }, 420);
      }, 6500);
    }

    // ============ INTERACTIVE TIMED MCQ ENGINE ============
    initMcqQuiz();
    initShorveerGuide(loadSearchIndex, ensureSearchIndex, scoreEntry, normStr, escHtml, toUrl, subjectLabel);

    // ============ INTERACTIVE LEARNING & PAGE TRANSITIONS ============
    initPageTransition(reduceMotion);
    initStepPlayers();
    initFormulaExplorers();
    initMindMapControls();
    injectSvgWatermarks();
    initGraphSimulators();
  }

  function initPageTransition() {
    if (document.documentElement.getAttribute('data-motion') === 'off') return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    var QUOTES = [
      "Small daily revisions build unstoppable board exam confidence.",
      "Master the concept once, and every numerical becomes predictable.",
      "Consistency beats last-minute cramming—every single time.",
      "Turn difficult derivations into your strongest scoring weapon.",
      "Discipline today is the freedom to score 95+ tomorrow.",
      "Every solved PYQ brings you one step closer to mastery.",
      "Focus on clarity over speed; speed follows naturally.",
      "Your future self will thank you for the focus you put in today.",
      "Great results are built in quiet, distraction-free study hours.",
      "Don't memorize blindly—visualize the formula and own it.",
      "One chapter deeply understood is worth ten rushed through.",
      "Stay curious, stay disciplined, and trust your preparation.",
      "Success in exams is simply daily effort compounded over time.",
      "Mistakes in practice are stepping stones to perfection in the exam hall.",
      "Keep your concepts sharp, your notes clean, and your mindset calm.",
      "A clear diagram and a logical proof win half the battle.",
      "Winners don't wait for motivation; they build a daily habit.",
      "Every page you turn today writes your success story tomorrow.",
      "Precision in basics creates excellence in advanced problems.",
      "Hard topics become easy the moment you refuse to quit on them.",
      "Study with purpose, revise with strategy, write with confidence.",
      "Even 45 minutes of deep focus beats 4 hours of distracted reading.",
      "Excellence is not an act—it is a daily revision ritual.",
      "Strong fundamentals turn tough board papers into familiar territory."
    ];

    function nextQuote() {
      var k = 'sn_clean_last_quote';
      var last = -1;
      try {
        var v = sessionStorage.getItem(k);
        if (v !== null) last = parseInt(v, 10);
      } catch (e) {}
      var idx = Math.floor(Math.random() * QUOTES.length);
      if (QUOTES.length > 1 && idx === last) {
        idx = (idx + 1 + Math.floor(Math.random() * (QUOTES.length - 1))) % QUOTES.length;
      }
      try { sessionStorage.setItem(k, String(idx)); } catch (e) {}
      return QUOTES[idx];
    }

    function computeBookScale() {
      var vw = window.innerWidth;
      var vh = window.innerHeight;
      var scaleByW = (vw * 0.86) / 1280;
      var scaleByH = (vh * 0.56) / 900;
      return Math.max(0.2, Math.min(scaleByW, scaleByH, 0.52));
    }

    function getDiagram(type) {
      if (type === 'calc') {
        return (
          '<svg class="sn-ov-pgsvg" viewBox="0 0 320 170" fill="none">' +
            '<line x1="28" y1="138" x2="296" y2="138" stroke="#6c5d3f" stroke-width="2.4"/>' +
            '<line x1="48" y1="20" x2="48" y2="152" stroke="#6c5d3f" stroke-width="2.4"/>' +
            '<path d="M104 138 L104 68 Q156 36 212 84 L212 138 Z" fill="rgba(184,140,46,0.22)"/>' +
            '<path d="M48 132 Q128 16 212 84 T292 28" stroke="#8f6614" stroke-width="3.2" fill="none"/>' +
            '<circle cx="158" cy="54" r="4.5" fill="#141519"/>' +
          '</svg>'
        );
      }
      return (
        '<svg class="sn-ov-pgsvg" viewBox="0 0 320 170" fill="none">' +
          '<polygon points="72,104 184,80 264,116 152,140" stroke="#8f6614" stroke-width="2.6" fill="rgba(184,140,46,0.18)"/>' +
          '<line x1="168" y1="108" x2="168" y2="24" stroke="#141519" stroke-width="3"/>' +
          '<polygon points="168,18 160,32 176,32" fill="#141519"/>' +
          '<line x1="168" y1="108" x2="248" y2="68" stroke="#0a2472" stroke-width="2.8"/>' +
          '<circle cx="168" cy="108" r="4.8" fill="#8f6614"/>' +
        '</svg>'
      );
    }

    function makeLeaf(i, t1, eq1, d1, t2, eq2, d2) {
      return (
        '<div class="sn-ov-leaf" style="--i:' + i + '">' +
          '<div class="sn-ov-face sn-ov-ruled">' +
            '<div class="sn-ov-pgtop"><span>' + t1 + '</span><span>0' + i + '</span></div>' +
            getDiagram(d1) +
            '<div class="sn-ov-pgeq">' + eq1 + '</div>' +
          '</div>' +
          '<div class="sn-ov-face sn-ov-leafback sn-ov-ruled">' +
            '<div class="sn-ov-pgtop"><span>' + t2 + '</span><span>0' + (i + 1) + '</span></div>' +
            getDiagram(d2) +
            '<div class="sn-ov-pgeq">' + eq2 + '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function buildCrestSVG() {
      return (
        '<svg viewBox="0 0 200 175" fill="none" xmlns="http://www.w3.org/2000/svg">' +
          '<defs>' +
            '<linearGradient id="snGoldProd" x1="0%" y1="0%" x2="100%" y2="100%">' +
              '<stop offset="0%" stop-color="#FFE699"/>' +
              '<stop offset="50%" stop-color="#D9A938"/>' +
              '<stop offset="100%" stop-color="#8F6614"/>' +
            '</linearGradient>' +
            '<linearGradient id="snNavyProd" x1="0%" y1="0%" x2="100%" y2="100%">' +
              '<stop offset="0%" stop-color="#173CA8"/>' +
              '<stop offset="100%" stop-color="#071952"/>' +
            '</linearGradient>' +
          '</defs>' +
          '<path d="M100 10 L117 17 V29 C117 39 109 47 100 51 C91 47 83 39 83 29 V17 L100 10 Z" fill="url(#snGoldProd)" stroke="#0A2472" stroke-width="2.5" stroke-linejoin="round"/>' +
          '<path d="M126 60 C126 46 112 41 98 41 C82 41 72 50 72 62 C72 76 86 81 102 86 C117 91 128 97 128 111 C128 125 115 134 98 134 C82 134 70 126 69 113" stroke="url(#snGoldProd)" stroke-width="18" stroke-linecap="round" fill="none"/>' +
          '<path d="M124 60 C124 48 111 43 98 43 C84 43 75 51 75 62 C75 74 88 79 102 84 C116 89 125 95 125 110 C125 123 113 131 98 131 C84 131 73 124 72 113" stroke="url(#snNavyProd)" stroke-width="11" stroke-linecap="round" fill="none"/>' +
          '<path d="M24 122 C51 114 78 118 100 132 C122 118 149 114 176 122 L172 155 C147 147 122 150 100 163 C78 150 53 147 28 155 Z" fill="#0A2472" stroke="#051138" stroke-width="2.5" stroke-linejoin="round"/>' +
          '<path d="M31 118 C55 111 80 115 100 128 C120 115 145 111 169 118 L166 148 C144 141 120 144 100 156 C80 144 56 141 34 148 Z" fill="#FFFDF6" stroke="url(#snGoldProd)" stroke-width="3" stroke-linejoin="round"/>' +
          '<line x1="100" y1="128" x2="100" y2="156" stroke="#D9A938" stroke-width="2.5" stroke-linecap="round"/>' +
        '</svg>'
      );
    }

    var seen = false;
    try {
      seen = sessionStorage.getItem('sn_clean_seen') === '1';
      sessionStorage.setItem('sn_clean_seen', '1');
    } catch (e) {}

    var k = seen ? 0.65 : 1;
    var quote = nextQuote();
    var bookScale = computeBookScale();
    var timers = [];
    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
    function clearAll() { timers.forEach(clearTimeout); timers = []; }

    var ov = document.createElement('div');
    ov.className = 'sn-ov';
    ov.style.setProperty('--sn-ov-k', k);
    ov.style.setProperty('--sn-ov-s', bookScale.toFixed(4));
    ov.setAttribute('role', 'status');
    ov.setAttribute('aria-label', 'Loading Shorveer Notes');

    ov.innerHTML =
      '<canvas id="sn-dust-canvas"></canvas>' +
      '<div class="sn-ov-top-bar"><span class="sn-ov-skip">Tap to skip</span></div>' +
      '<div class="sn-ov-stage">' +
        '<div class="sn-ov-rig">' +
          '<div class="sn-ov-lift">' +
            '<div class="sn-ov-shift">' +
              '<div class="sn-ov-book">' +
                '<div class="sn-ov-shadow"></div>' +
                '<div class="sn-ov-backboard"></div>' +
                '<div class="sn-ov-rightpage">' +
                  '<div class="sn-ov-ribbon"></div>' +
                  '<div class="sn-ov-pagemeta"><span>CBSE XII</span><span>EDITION 2026</span></div>' +
                  '<div class="sn-ov-stack">' +
                    '<div class="sn-ov-item sn-ov-crest">' + buildCrestSVG() + '</div>' +
                    '<div class="sn-ov-item sn-ov-lockup">' +
                      '<div class="sn-ov-squircle"><span class="sn-ov-sletter">S</span></div>' +
                      '<div class="sn-ov-wordmark">Shorveer<span>Notes</span></div>' +
                    '</div>' +
                    '<div class="sn-ov-item sn-ov-rule"></div>' +
                    '<div class="sn-ov-item sn-ov-meta">' +
                      'shorveernotes.website' +
                      '<strong>By Jatin Sandilya</strong>' +
                    '</div>' +
                  '</div>' +
                '</div>' +
                makeLeaf(3, 'Calculus', '&int; f(x)dx = F(b)&minus;F(a)', 'calc', 'Integrals', '&int; e<sup>x</sup>[f(x)+f&prime;(x)]dx', 'calc') +
                makeLeaf(2, 'Vectors 3D', '<strong>a</strong>&times;<strong>b</strong> = |a||b|sin&theta; n&#770;', 'vec', 'Geometry', 'd = |(a<sub>2</sub>&minus;a<sub>1</sub>)&middot;(b<sub>1</sub>&times;b<sub>2</sub>)|', 'vec') +
                makeLeaf(1, 'Relations', 'f: A &rarr; B (Bijective)', 'vec', 'Syllabus', 'Complete NCERT Master Notes', 'calc') +
                '<div class="sn-ov-cover">' +
                  '<div class="sn-ov-face sn-ov-coverfront">' +
                    '<div class="sn-ov-coverframe"></div>' +
                    '<div class="sn-ov-covers">S</div>' +
                    '<div class="sn-ov-covertitle">Shorveer Notes</div>' +
                    '<div class="sn-ov-coverauthor">By Jatin Sandilya</div>' +
                  '</div>' +
                  '<div class="sn-ov-face sn-ov-coverinside sn-ov-ruled">' +
                    '<div class="sn-ov-pgtop"><span>Ex Libris</span><span>CBSE XII</span></div>' +
                    getDiagram('calc') +
                    '<div class="sn-ov-pgeq">shorveernotes.website<br/>Concept &bull; Proof &bull; Mastery</div>' +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="sn-ov-bottom">' +
        '<div class="sn-ov-quotecard">' +
          '<p class="sn-ov-quotecopy">&ldquo;' + quote + '&rdquo;</p>' +
        '</div>' +
        '<span class="sn-ov-quotecredit">shorveernotes.website &bull; By Jatin Sandilya</span>' +
      '</div>';

    document.body.appendChild(ov);

    var canvas = ov.querySelector('#sn-dust-canvas');
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = window.innerWidth;
    var h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var particles = [];
    for (var i = 0; i < 45; i++) {
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.35,
        vy: -0.2 - Math.random() * 0.5,
        r: 1 + Math.random() * 1.8,
        a: 0.25 + Math.random() * 0.5,
        p: Math.random() * 6.28
      });
    }

    var running = true;
    var rafId = null;
    function tickDust() {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);
      for (var j = 0; j < particles.length; j++) {
        var pt = particles[j];
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.p += 0.05;
        if (pt.y < -10) pt.y = h + 10;
        if (pt.x < -10) pt.x = w + 10;
        if (pt.x > w + 10) pt.x = -10;
        var alpha = pt.a * (0.65 + 0.35 * Math.sin(pt.p));
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 232, 160, ' + alpha.toFixed(3) + ')';
        ctx.fill();
      }
      rafId = requestAnimationFrame(tickDust);
    }
    tickDust();

    void ov.offsetWidth;
    var T = function (ms) { return Math.round(ms * k); };

    requestAnimationFrame(function () { ov.classList.add('is-ready'); });
    later(function () { ov.classList.add('is-open'); }, T(550));
    later(function () { ov.classList.add('is-flip'); }, T(1450));
    later(function () { ov.classList.add('is-show-brand'); }, T(2150));
    later(function () { ov.classList.add('is-quote'); }, T(2550));

    later(function () {
      var rightPage = ov.querySelector('.sn-ov-rightpage');
      var rig = ov.querySelector('.sn-ov-rig');
      if (rightPage && rig) {
        var rect = rightPage.getBoundingClientRect();
        var vw = window.innerWidth;
        var vh = window.innerHeight;
        var zoomScale = Math.min((vw * 0.94) / rect.width, (vh * 0.92) / rect.height);
        var dx = (rect.left + rect.width / 2) - vw / 2;
        var dy = (rect.top + rect.height / 2) - vh / 2;
        rig.style.transform =
          'translate(' + (-dx * zoomScale).toFixed(2) + 'px, ' + (-dy * zoomScale).toFixed(2) + 'px) scale(' + zoomScale.toFixed(3) + ')';
      }
      ov.classList.add('is-zoom');
    }, T(4100));

    later(function () { finish('up'); }, T(5300));

    var done = false;
    function finish(mode) {
      if (done) return;
      done = true;
      clearAll();
      ov.classList.add(mode === 'up' ? 'is-exit-up' : 'is-exit-fade');
      setTimeout(function () {
        running = false;
        if (rafId) cancelAnimationFrame(rafId);
        if (ov.parentNode) ov.remove();
      }, 900);
    }

    ov.addEventListener('click', function () { finish('fade'); });
  }

  function initStepPlayers() {
    document.querySelectorAll("[data-step-player]").forEach((player) => {
      const steps = Array.from(player.querySelectorAll(".sp-step"));
      if (!steps.length) return;
      const title = player.dataset.title || "Interactive Step-by-Step Guide";
      let shown = 1;

      const head = document.createElement("div");
      head.className = "sp-head";
      head.innerHTML =
        `<span class="sp-title">${title}</span>` +
        `<div class="sp-controls">` +
          `<span class="sp-progress" aria-live="polite">Step 1 / ${steps.length}</span>` +
          `<button type="button" class="sp-btn sp-prev" disabled>← Prev</button>` +
          `<button type="button" class="sp-btn sp-primary sp-next">Next Step →</button>` +
          `<button type="button" class="sp-btn sp-all">Reveal All</button>` +
          `<button type="button" class="sp-btn sp-reset">Reset</button>` +
        `</div>`;

      const wrap = document.createElement("div");
      wrap.className = "sp-steps";
      steps.forEach((s) => wrap.appendChild(s));
      player.innerHTML = "";
      player.appendChild(head);
      player.appendChild(wrap);

      const prog = head.querySelector(".sp-progress");
      const prevBtn = head.querySelector(".sp-prev");
      const nextBtn = head.querySelector(".sp-next");
      const allBtn = head.querySelector(".sp-all");
      const resetBtn = head.querySelector(".sp-reset");

      function render() {
        steps.forEach((s, idx) => {
          s.classList.toggle("is-hidden", idx >= shown);
          s.classList.toggle("is-active", idx === shown - 1);
        });
        prog.textContent = `Step ${shown} / ${steps.length}`;
        prevBtn.disabled = shown <= 1;
        nextBtn.disabled = shown >= steps.length;
        if (window.MathJax && MathJax.typesetPromise) {
          MathJax.typesetPromise([wrap]).catch(() => {});
        }
      }

      prevBtn.addEventListener("click", () => { if (shown > 1) { shown--; render(); } });
      nextBtn.addEventListener("click", () => { if (shown < steps.length) { shown++; render(); } });
      allBtn.addEventListener("click", () => { shown = steps.length; render(); });
      resetBtn.addEventListener("click", () => { shown = 1; render(); });
      render();
    });
  }

  function initFormulaExplorers() {
    document.querySelectorAll("[data-formula-explorer]").forEach((box) => {
      const chips = Array.from(box.querySelectorAll(".fe-chip"));
      const readout = box.querySelector(".fe-readout");
      if (!chips.length || !readout) return;

      function select(chip) {
        chips.forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
        const vName = chip.dataset.var || chip.textContent;
        const meaning = chip.dataset.meaning || "";
        const unit = chip.dataset.unit || "Dimensionless";
        const unitLabel = chip.dataset.unitLabel || "SI Unit";
        const note = chip.dataset.note || "";
        readout.innerHTML =
          `<strong>${vName}:</strong> ${meaning} &nbsp;|&nbsp; <strong>${unitLabel}:</strong> ${unit}` +
          (note ? `<br><small>${note}</small>` : "");
        if (window.MathJax && MathJax.typesetPromise) {
          MathJax.typesetPromise([readout]).catch(() => {});
        }
      }

      chips.forEach((chip) => {
        chip.addEventListener("click", () => select(chip));
        chip.addEventListener("mouseenter", () => select(chip));
      });
      select(chips[0]);
    });
  }

  function initMindMapControls() {
    document.querySelectorAll("[data-mm-interactive]").forEach((wrap) => {
      const cards = Array.from(wrap.querySelectorAll(".mm-card"));
      if (!cards.length) return;

      const toolbar = document.createElement("div");
      toolbar.className = "mm-toolbar";
      toolbar.innerHTML =
        `<button type="button" class="sp-btn mm-expand-all">Expand All</button>` +
        `<button type="button" class="sp-btn mm-collapse-all">Collapse All</button>`;
      wrap.prepend(toolbar);

      cards.forEach((card) => {
        const h3 = card.querySelector("h3");
        if (!h3) return;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "mm-card-head";
        btn.setAttribute("aria-expanded", "true");
        const cloneH3 = h3.cloneNode(true);
        const badge = document.createElement("span");
        badge.className = "mm-toggle-badge";
        badge.textContent = "−";
        btn.appendChild(cloneH3);
        btn.appendChild(badge);
        h3.replaceWith(btn);

        btn.addEventListener("click", () => {
          const collapsed = card.classList.toggle("is-collapsed");
          btn.setAttribute("aria-expanded", String(!collapsed));
          badge.textContent = collapsed ? "+" : "−";
        });
      });

      toolbar.querySelector(".mm-expand-all").addEventListener("click", () => {
        cards.forEach((card) => {
          card.classList.remove("is-collapsed");
          const b = card.querySelector(".mm-card-head");
          const badge = card.querySelector(".mm-toggle-badge");
          if (b) b.setAttribute("aria-expanded", "true");
          if (badge) badge.textContent = "−";
        });
      });

      toolbar.querySelector(".mm-collapse-all").addEventListener("click", () => {
        cards.forEach((card) => {
          card.classList.add("is-collapsed");
          const b = card.querySelector(".mm-card-head");
          const badge = card.querySelector(".mm-toggle-badge");
          if (b) b.setAttribute("aria-expanded", "false");
          if (badge) badge.textContent = "+";
        });
      });
    });
  }

  function injectSvgWatermarks() {
    const NS = "http://www.w3.org/2000/svg";
    document.querySelectorAll(".sn-svg-card svg").forEach((svg) => {
      if (svg.querySelector(".sn-watermark")) return;
      const vb = (svg.getAttribute("viewBox") || "0 0 700 220").trim().split(/\s+/).map(Number);
      if (vb.length !== 4 || vb.some(Number.isNaN)) return;
      const [vx, vy, vw, vh] = vb;
      const txt = document.createElementNS(NS, "text");
      txt.setAttribute("x", String(vx + vw - 10));
      txt.setAttribute("y", String(vy + vh - 6));
      txt.setAttribute("text-anchor", "end");
      txt.setAttribute("class", "sn-watermark");
      txt.textContent = "shorveernotes.website";
      svg.appendChild(txt);
    });
  }

  function initGraphSimulators() {
    const NS = "http://www.w3.org/2000/svg";
    const containers = document.querySelectorAll(".sn-graph-sim[data-sim-type]");
    if (!containers.length) return;

    const svgEl = (tag, attrs = {}, text = "") => {
      const el = document.createElementNS(NS, tag);
      Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
      if (text) el.textContent = text;
      return el;
    };

    const makeGridSvg = (vx, vy, vw, vh, ox, oy, sx, sy, xMin, xMax, yMin, yMax, watermarkPos) => {
      const svg = svgEl("svg", { viewBox: `${vx} ${vy} ${vw} ${vh}`, role: "img" });
      for (let gx = Math.ceil(xMin); gx <= Math.floor(xMax); gx++) {
        const px = ox + gx * sx;
        svg.appendChild(svgEl("line", { x1: px, y1: 16, x2: px, y2: vh - 18, stroke: "var(--line-soft)", "stroke-width": gx === 0 ? 0 : 1 }));
        if (gx !== 0) svg.appendChild(svgEl("text", { x: px, y: oy + 14, "text-anchor": "middle", fill: "var(--muted)", "font-size": 10 }, String(gx)));
      }
      for (let gy = Math.ceil(yMin); gy <= Math.floor(yMax); gy++) {
        const py = oy - gy * sy;
        svg.appendChild(svgEl("line", { x1: 24, y1: py, x2: vw - 24, y2: py, stroke: "var(--line-soft)", "stroke-width": gy === 0 ? 0 : 1 }));
        if (gy !== 0) svg.appendChild(svgEl("text", { x: ox - 10, y: py + 3.5, "text-anchor": "end", fill: "var(--muted)", "font-size": 10 }, String(gy)));
      }
      // Axes
      svg.appendChild(svgEl("line", { x1: 24, y1: oy, x2: vw - 20, y2: oy, stroke: "var(--ink)", "stroke-width": 1.6 }));
      svg.appendChild(svgEl("line", { x1: ox, y1: 14, x2: ox, y2: vh - 16, stroke: "var(--ink)", "stroke-width": 1.6 }));
      svg.appendChild(svgEl("text", { x: vw - 14, y: oy + 4, fill: "var(--ink)", "font-size": 11, "font-weight": 700 }, "x"));
      svg.appendChild(svgEl("text", { x: ox + 8, y: 20, fill: "var(--ink)", "font-size": 11, "font-weight": 700 }, "y"));
      svg.appendChild(svgEl("text", { x: ox - 8, y: oy + 13, fill: "var(--muted)", "font-size": 10 }, "O"));
      svg.appendChild(svgEl("text", { x: watermarkPos[0], y: watermarkPos[1], "text-anchor": "end", class: "sn-watermark" }, "shorveernotes.website"));
      return svg;
    };

    const mountHorizontalLineSim = (box) => {
      let fnKey = "sq";
      let domainMode = "R";
      let codomainMode = "R";
      let cVal = 1.5;

      const FN_DEFS = {
        sq: { label: "f(x) = x²", evalFn: (x) => x * x, rangeLabel: "[0, ∞)", hits: (c, dom) => (c < 0 ? [] : c === 0 ? [0] : dom === "R+" ? [Math.sqrt(c)] : [-Math.sqrt(c), Math.sqrt(c)]), ontoR: false },
        cube: { label: "f(x) = x³", evalFn: (x) => x * x * x, rangeLabel: "ℝ (−∞, ∞)", hits: (c, dom) => (dom === "R+" && c < 0 ? [] : [Math.cbrt(c)]), ontoR: true },
        abs: { label: "f(x) = |x|", evalFn: (x) => Math.abs(x), rangeLabel: "[0, ∞)", hits: (c, dom) => (c < 0 ? [] : c === 0 ? [0] : dom === "R+" ? [c] : [-c, c]), ontoR: false },
        fracabs: { label: "f(x) = x / (1 + |x|)", evalFn: (x) => x / (1 + Math.abs(x)), rangeLabel: "(−1, 1)", hits: (c, dom) => (Math.abs(c) >= 1 ? [] : dom === "R+" && c < 0 ? [] : [c / (1 - Math.abs(c))]), ontoR: false }
      };

      box.innerHTML =
        `<div class="sim-head">` +
          `<span class="sim-title">Interactive Simulator: Horizontal Line Test &amp; Mapping Inspector</span>` +
          `<div class="sim-badges"><span class="sim-badge sim-inj">One-One?</span><span class="sim-badge sim-sur">Onto?</span><span class="sim-badge sim-bij">Bijective?</span></div>` +
        `</div>` +
        `<div class="sim-mode-bar">` +
          Object.entries(FN_DEFS).map(([k, v], i) => `<button type="button" class="sim-btn" data-fn="${k}" aria-pressed="${i === 0}">${v.label}</button>`).join("") +
        `</div>` +
        `<div class="sim-controls">` +
          `<div class="sim-slider-group"><div class="sim-slider-top"><span>Horizontal Line Test: <strong>y = c</strong></span><span class="sim-slider-val sim-c-val">1.5</span></div><input type="range" class="sim-c-range" min="-2.2" max="3.4" step="0.1" value="1.5"></div>` +
          `<div class="sim-slider-group"><div class="sim-slider-top"><span>Domain Restriction</span></div><div class="sim-mode-bar" style="margin:4px 0 0"><button type="button" class="sim-btn" data-dom="R" aria-pressed="true">Domain: ℝ</button><button type="button" class="sim-btn" data-dom="R+" aria-pressed="false">Domain: ℝ₊ [0, ∞)</button></div></div>` +
          `<div class="sim-slider-group"><div class="sim-slider-top"><span>Codomain Choice</span></div><div class="sim-mode-bar" style="margin:4px 0 0"><button type="button" class="sim-btn" data-cod="R" aria-pressed="true">Codomain: ℝ</button><button type="button" class="sim-btn" data-cod="Range" aria-pressed="false">Codomain: Exact Range</button></div></div>` +
        `</div>` +
        `<div class="sim-svg-stage"></div>` +
        `<div class="sim-readout" aria-live="polite"></div>`;

      const stage = box.querySelector(".sim-svg-stage");
      const readout = box.querySelector(".sim-readout");
      const injBadge = box.querySelector(".sim-inj");
      const surBadge = box.querySelector(".sim-sur");
      const bijBadge = box.querySelector(".sim-bij");
      const cRange = box.querySelector(".sim-c-range");
      const cValEl = box.querySelector(".sim-c-val");

      function render() {
        const def = FN_DEFS[fnKey];
        const vw = 680, vh = 300, ox = 340, oy = 185, sx = 82, sy = 40;
        const svg = makeGridSvg(0, 0, vw, vh, ox, oy, sx, sy, -3.5, 3.5, -2.5, 4.0, [670, 292]);

        const isInj = (fnKey === "cube" || fnKey === "fracabs" || domainMode === "R+");
        const effectiveRange = (domainMode === "R+" && fnKey === "cube") ? "[0, ∞)" : (domainMode === "R+" && fnKey === "fracabs") ? "[0, 1)" : def.rangeLabel;
        const isSur = (codomainMode === "Range") || (def.ontoR && domainMode === "R");
        const isBij = isInj && isSur;

        injBadge.textContent = isInj ? "One-One (Injective)" : "Many-One";
        injBadge.className = `sim-badge ${isInj ? "is-ok" : "is-warn"}`;
        surBadge.textContent = isSur ? "Onto (Surjective)" : "Into";
        surBadge.className = `sim-badge ${isSur ? "is-ok" : "is-warn"}`;
        bijBadge.textContent = isBij ? "Bijective" : "Not Bijective";
        bijBadge.className = `sim-badge ${isBij ? "is-ok" : "is-warn"}`;

        // Inactive left branch when Domain = R+
        const buildPts = (a, b) => {
          const pts = [];
          for (let i = 0; i <= 80; i++) {
            const x = a + (b - a) * (i / 80);
            const y = def.evalFn(x);
            const px = ox + x * sx;
            const py = oy - y * sy;
            if (py >= 8 && py <= vh - 8) pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
          }
          return pts.join(" ");
        };
        if (domainMode === "R+") {
          const ghost = buildPts(-3.2, 0);
          if (ghost) svg.appendChild(svgEl("polyline", { points: ghost, fill: "none", stroke: "var(--muted)", "stroke-width": 1.5, "stroke-dasharray": "4 4", opacity: 0.45 }));
          svg.appendChild(svgEl("polyline", { points: buildPts(0, 3.2), fill: "none", stroke: "var(--teal)", "stroke-width": 2.8 }));
        } else {
          svg.appendChild(svgEl("polyline", { points: buildPts(-3.2, 3.2), fill: "none", stroke: "var(--teal)", "stroke-width": 2.8 }));
        }

        // Asymptotes for fracabs y = ±1
        if (fnKey === "fracabs") {
          [1, -1].forEach((ay) => {
            const py = oy - ay * sy;
            svg.appendChild(svgEl("line", { x1: 24, y1: py, x2: vw - 24, y2: py, stroke: "var(--plum)", "stroke-width": 1.2, "stroke-dasharray": "4 4" }));
          });
        }

        // Live horizontal test line y = c
        const cy = oy - cVal * sy;
        if (cy >= 10 && cy <= vh - 10) {
          svg.appendChild(svgEl("line", { x1: 26, y1: cy, x2: vw - 26, y2: cy, stroke: "var(--rust)", "stroke-width": 1.9, "stroke-dasharray": "6 4" }));
          svg.appendChild(svgEl("text", { x: 30, y: Math.max(22, cy - 6), fill: "var(--rust)", "font-size": 11.5, "font-weight": 700 }, `y = ${cVal.toFixed(1)}`));
        }

        const roots = def.hits(cVal, domainMode).filter((x) => Math.abs(x) <= 3.5);
        roots.forEach((rx, idx) => {
          const px = ox + rx * sx;
          svg.appendChild(svgEl("line", { x1: px, y1: cy, x2: px, y2: oy, stroke: "var(--gold-dark)", "stroke-width": 1.2, "stroke-dasharray": "3 3" }));
          svg.appendChild(svgEl("circle", { cx: px, cy, r: 4.8, fill: "var(--rust)", stroke: "var(--card)", "stroke-width": 1.5 }));
          const lblY = cy > oy - 16 ? cy - 10 : cy + 16 + idx * 0;
          svg.appendChild(svgEl("text", { x: Math.min(vw - 68, Math.max(58, px)), y: lblY, "text-anchor": "middle", fill: "var(--ink)", "font-size": 10.5, "font-weight": 700 }, `(${rx.toFixed(2)}, ${cVal.toFixed(1)})`));
        });

        stage.innerHTML = "";
        stage.appendChild(svg);

        const domName = domainMode === "R" ? "ℝ" : "[0, ∞)";
        const codName = codomainMode === "R" ? "ℝ" : effectiveRange;
        const hitSummary = def.hits(cVal, domainMode).map((x) => `x = ${x.toFixed(3)}`).join(", ") || "No pre-image in selected domain";
        readout.innerHTML =
          `<strong>Active Map:</strong> <code>f : ${domName} → ${codName}</code> with <code>${def.label}</code> &nbsp;|&nbsp; <strong>Exact Range:</strong> <code>${effectiveRange}</code><br>` +
          `<strong>Horizontal Line y = ${cVal.toFixed(1)} Intersections (${def.hits(cVal, domainMode).length}):</strong> ${hitSummary}. ` +
          (def.hits(cVal, domainMode).length > 1
            ? "Multiple pre-images hit the same height → violates One–One!"
            : isSur
              ? "Every codomain value has a pre-image cleanly inside the domain."
              : "Values outside the active range miss the curve → Into unless codomain matches Range(f).");
      }

      box.querySelectorAll("[data-fn]").forEach((b) => {
        b.addEventListener("click", () => {
          fnKey = b.dataset.fn;
          box.querySelectorAll("[data-fn]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
          render();
        });
      });
      box.querySelectorAll("[data-dom]").forEach((b) => {
        b.addEventListener("click", () => {
          domainMode = b.dataset.dom;
          box.querySelectorAll("[data-dom]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
          render();
        });
      });
      box.querySelectorAll("[data-cod]").forEach((b) => {
        b.addEventListener("click", () => {
          codomainMode = b.dataset.cod;
          box.querySelectorAll("[data-cod]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
          render();
        });
      });
      cRange.addEventListener("input", () => {
        cVal = parseFloat(cRange.value);
        cValEl.textContent = cVal.toFixed(1);
        render();
      });
      render();
    };

    const mountBijectionExplorer = (box) => {
      let a = 1.0, h = 0.0, k = -1.0, c = 1.0;
      let restrictDom = true;
      let restrictCod = true;

      box.innerHTML =
        `<div class="sim-head">` +
          `<span class="sim-title">Interactive Shifted Quadratic Bijection Explorer: f(x) = a(x − h)² + k</span>` +
          `<div class="sim-badges"><span class="sim-badge sim-verdict">Bijective</span></div>` +
        `</div>` +
        `<div class="sim-controls">` +
          `<div class="sim-slider-group"><div class="sim-slider-top"><span>Stretch a</span><span class="sim-slider-val val-a">1.0</span></div><input type="range" class="rng-a" min="0.5" max="2.0" step="0.5" value="1.0"></div>` +
          `<div class="sim-slider-group"><div class="sim-slider-top"><span>Vertex Shift h</span><span class="sim-slider-val val-h">0.0</span></div><input type="range" class="rng-h" min="-1.5" max="1.5" step="0.5" value="0.0"></div>` +
          `<div class="sim-slider-group"><div class="sim-slider-top"><span>Minimum Value k</span><span class="sim-slider-val val-k">-1.0</span></div><input type="range" class="rng-k" min="-2.0" max="1.5" step="0.5" value="-1.0"></div>` +
          `<div class="sim-slider-group"><div class="sim-slider-top"><span>Test Line y = c</span><span class="sim-slider-val val-c">1.0</span></div><input type="range" class="rng-c" min="-2.0" max="3.5" step="0.1" value="1.0"></div>` +
        `</div>` +
        `<div class="sim-mode-bar">` +
          `<button type="button" class="sim-btn btn-dom" aria-pressed="true">Domain Cut: [h, ∞) ONLY</button>` +
          `<button type="button" class="sim-btn btn-cod" aria-pressed="true">Codomain Match: [k, ∞)</button>` +
        `</div>` +
        `<div class="sim-svg-stage"></div>` +
        `<div class="sim-readout" aria-live="polite"></div>`;

      const stage = box.querySelector(".sim-svg-stage");
      const readout = box.querySelector(".sim-readout");
      const verdict = box.querySelector(".sim-verdict");
      const btnDom = box.querySelector(".btn-dom");
      const btnCod = box.querySelector(".btn-cod");

      const bindSlider = (sel, lbl, cb) => {
        const inp = box.querySelector(sel);
        const out = box.querySelector(lbl);
        inp.addEventListener("input", () => {
          const val = parseFloat(inp.value);
          out.textContent = val.toFixed(1);
          cb(val);
          render();
        });
      };
      bindSlider(".rng-a", ".val-a", (v) => { a = v; });
      bindSlider(".rng-h", ".val-h", (v) => { h = v; });
      bindSlider(".rng-k", ".val-k", (v) => { k = v; });
      bindSlider(".rng-c", ".val-c", (v) => { c = v; });

      btnDom.addEventListener("click", () => {
        restrictDom = !restrictDom;
        btnDom.setAttribute("aria-pressed", String(restrictDom));
        btnDom.textContent = restrictDom ? "Domain Cut: [h, ∞) ONLY" : "Full Domain: ℝ";
        render();
      });
      btnCod.addEventListener("click", () => {
        restrictCod = !restrictCod;
        btnCod.setAttribute("aria-pressed", String(restrictCod));
        btnCod.textContent = restrictCod ? "Codomain Match: [k, ∞)" : "Full Codomain: ℝ";
        render();
      });

      function render() {
        const vw = 680, vh = 300, ox = 340, oy = 185, sx = 82, sy = 40;
        const svg = makeGridSvg(0, 0, vw, vh, ox, oy, sx, sy, -3.5, 3.5, -2.5, 4.0, [670, 292]);

        const isBij = restrictDom && restrictCod;
        verdict.textContent = isBij ? "Bijective (1-1 & Onto)" : (!restrictDom && !restrictCod) ? "Many-One & Into" : (!restrictDom ? "Many-One Onto" : "One-One Into");
        verdict.className = `sim-badge ${isBij ? "is-ok" : "is-warn"}`;

        const f = (x) => a * (x - h) * (x - h) + k;
        const ptsLeft = [], ptsRight = [];
        for (let i = 0; i <= 120; i++) {
          const x = -3.4 + 6.8 * (i / 120);
          const y = f(x);
          const px = ox + x * sx, py = oy - y * sy;
          if (py >= 8 && py <= vh - 8) {
            if (x < h) ptsLeft.push(`${px.toFixed(1)},${py.toFixed(1)}`);
            else ptsRight.push(`${px.toFixed(1)},${py.toFixed(1)}`);
          }
        }
        if (ptsLeft.length > 1) {
          svg.appendChild(svgEl("polyline", { points: ptsLeft.join(" "), fill: "none", stroke: restrictDom ? "var(--muted)" : "var(--teal)", "stroke-width": restrictDom ? 1.5 : 2.6, "stroke-dasharray": restrictDom ? "4 4" : "none", opacity: restrictDom ? 0.45 : 1 }));
        }
        if (ptsRight.length > 1) {
          svg.appendChild(svgEl("polyline", { points: ptsRight.join(" "), fill: "none", stroke: "var(--teal)", "stroke-width": 2.8 }));
        }
        // Vertex dot (h, k)
        const vxPx = ox + h * sx, vyPx = oy - k * sy;
        svg.appendChild(svgEl("circle", { cx: vxPx, cy: vyPx, r: 4.5, fill: "var(--plum)" }));
        svg.appendChild(svgEl("text", { x: vxPx + 8, y: Math.min(vh - 18, vyPx + 14), fill: "var(--plum)", "font-size": 10.5, "font-weight": 700 }, `Vertex (${h.toFixed(1)}, ${k.toFixed(1)})`));

        // Line y = c
        const cy = oy - c * sy;
        svg.appendChild(svgEl("line", { x1: 26, y1: cy, x2: vw - 26, y2: cy, stroke: "var(--rust)", "stroke-width": 1.8, "stroke-dasharray": "6 4" }));
        svg.appendChild(svgEl("text", { x: 30, y: Math.max(22, cy - 6), fill: "var(--rust)", "font-size": 11, "font-weight": 700 }, `y = ${c.toFixed(1)}`));

        const roots = [];
        if (c >= k) {
          const d = Math.sqrt((c - k) / a);
          if (d === 0) roots.push(h);
          else {
            if (!restrictDom) roots.push(h - d);
            roots.push(h + d);
          }
        }
        roots.filter((x) => Math.abs(x) <= 3.5).forEach((rx) => {
          const px = ox + rx * sx;
          svg.appendChild(svgEl("circle", { cx: px, cy, r: 4.6, fill: "var(--rust)", stroke: "var(--card)", "stroke-width": 1.5 }));
          svg.appendChild(svgEl("text", { x: px, y: Math.max(24, cy - 10), "text-anchor": "middle", fill: "var(--ink)", "font-size": 10.5, "font-weight": 700 }, `x=${rx.toFixed(2)}`));
        });

        stage.innerHTML = "";
        stage.appendChild(svg);
        const signH = h >= 0 ? `− ${h.toFixed(1)}` : `+ ${Math.abs(h).toFixed(1)}`;
        const signK = k >= 0 ? `+ ${k.toFixed(1)}` : `− ${Math.abs(k).toFixed(1)}`;
        readout.innerHTML =
          `<strong>Function:</strong> <code>f(x) = ${a.toFixed(1)}(x ${signH})² ${signK}</code> &nbsp;|&nbsp; ` +
          `<strong>Domain:</strong> <code>${restrictDom ? `[${h.toFixed(1)}, ∞)` : "ℝ"}</code> → <strong>Codomain:</strong> <code>${restrictCod ? `[${k.toFixed(1)}, ∞)` : "ℝ"}</code><br>` +
          `<strong>Unique Pre-image Formula when Cut:</strong> ${c >= k ? `<code>x = h + √((y − k)/a) = ${(h + Math.sqrt((c - k) / a)).toFixed(3)}</code>` : `<code>No real pre-image (y = ${c.toFixed(1)} &lt; k = ${k.toFixed(1)})</code>`}`;
      }
      render();
    };

    const mountInvTrigSim = (box) => {
      let fn = "asin";
      let xVal = 0.5;
      const FN = {
        asin: { name: "sin⁻¹(x)", dom: "[-1, 1]", rng: "[-π/2, π/2]", min: -1, max: 1, step: 0.05, eval: (x) => Math.asin(x), baseFn: Math.sin, xAxis: [-1.57, 1.57] },
        acos: { name: "cos⁻¹(x)", dom: "[-1, 1]", rng: "[0, π]", min: -1, max: 1, step: 0.05, eval: (x) => Math.acos(x), baseFn: Math.cos, xAxis: [0, 3.1416] },
        atan: { name: "tan⁻¹(x)", dom: "ℝ (-∞, ∞)", rng: "(-π/2, π/2)", min: -3.5, max: 3.5, step: 0.1, eval: (x) => Math.atan(x), baseFn: Math.tan, xAxis: [-1.45, 1.45] },
        acot: { name: "cot⁻¹(x)", dom: "ℝ (-∞, ∞)", rng: "(0, π)", min: -3.5, max: 3.5, step: 0.1, eval: (x) => Math.PI / 2 - Math.atan(x), baseFn: (t) => 1 / Math.tan(t), xAxis: [0.12, 3.02] },
        asec: { name: "sec⁻¹(x)", dom: "ℝ - (-1, 1)", rng: "[0, π] - {π/2}", min: -3.5, max: 3.5, step: 0.1, eval: (x) => (Math.abs(x) < 1 ? NaN : Math.acos(1 / x)), baseFn: (t) => 1 / Math.cos(t), xAxis: [0, 3.1416] },
        acsc: { name: "cosec⁻¹(x)", dom: "ℝ - (-1, 1)", rng: "[-π/2, π/2] - {0}", min: -3.5, max: 3.5, step: 0.1, eval: (x) => (Math.abs(x) < 1 ? NaN : Math.asin(1 / x)), baseFn: (t) => 1 / Math.sin(t), xAxis: [-1.57, 1.57] }
      };
      box.innerHTML =
        `<div class="sim-head"><span class="sim-title">Interactive Inverse Trig Principal Branch Explorer</span>` +
        `<div class="sim-badges"><span class="sim-badge is-ok sim-dom">Domain</span><span class="sim-badge is-ok sim-rng">Range</span></div></div>` +
        `<div class="sim-mode-bar">` + Object.entries(FN).map(([k, v], i) => `<button type="button" class="sim-btn" data-itf="${k}" aria-pressed="${i === 0}">${v.name}</button>`).join("") + `</div>` +
        `<div class="sim-controls"><div class="sim-slider-group"><div class="sim-slider-top"><span>Input value <strong>x</strong></span><span class="sim-slider-val sim-x-val">0.50</span></div><input type="range" class="sim-x-rng" min="-1" max="1" step="0.05" value="0.5"></div></div>` +
        `<div class="sim-svg-stage"></div><div class="sim-readout" aria-live="polite"></div>`;
      const stage = box.querySelector(".sim-svg-stage"), readout = box.querySelector(".sim-readout"), rng = box.querySelector(".sim-x-rng"), xOut = box.querySelector(".sim-x-val");
      const domB = box.querySelector(".sim-dom"), rngB = box.querySelector(".sim-rng");

      const fmtPi = (rad) => `${(rad / Math.PI).toFixed(3)}π (${(rad * 180 / Math.PI).toFixed(1)}°)`;
      function render() {
        const d = FN[fn];
        domB.textContent = `Dom: ${d.dom}`;
        rngB.textContent = `PVB: ${d.rng}`;
        const vw = 680, vh = 300, ox = 340, oy = 185, sx = 72, sy = 42;
        const svg = makeGridSvg(0, 0, vw, vh, ox, oy, sx, sy, -3.5, 3.5, -2.0, 3.6, [670, 292]);
        // Horizontal asymptotes / principal branch boundary lines
        [Math.PI, Math.PI / 2, -Math.PI / 2].forEach((pyVal) => {
          const py = oy - pyVal * sy;
          if (py > 16 && py < vh - 18) {
            svg.appendChild(svgEl("line", { x1: 24, y1: py, x2: vw - 24, y2: py, stroke: "var(--plum)", "stroke-width": 1.1, "stroke-dasharray": "4 4" }));
            const lbl = pyVal > 2.5 ? "π" : pyVal > 0 ? "π/2" : "-π/2";
            svg.appendChild(svgEl("text", { x: 28, y: py - 4, fill: "var(--plum)", "font-size": 10.5, "font-weight": 700 }, lbl));
          }
        });
        const segPts = (a, b) => {
          const arr = [];
          for (let i = 0; i <= 100; i++) {
            const x = a + (b - a) * (i / 100), y = d.eval(x);
            if (Number.isNaN(y)) continue;
            const px = ox + x * sx, py = oy - y * sy;
            if (py >= 8 && py <= vh - 8) arr.push(`${px.toFixed(1)},${py.toFixed(1)}`);
          }
          if (arr.length > 1) svg.appendChild(svgEl("polyline", { points: arr.join(" "), fill: "none", stroke: "var(--teal)", "stroke-width": 2.8 }));
        };
        if (fn === "asec" || fn === "acsc") { segPts(-3.6, -1.0); segPts(1.0, 3.6); }
        else segPts(d.min, d.max);

        const yVal = d.eval(xVal);
        if (!Number.isNaN(yVal)) {
          const px = ox + xVal * sx, py = oy - yVal * sy;
          svg.appendChild(svgEl("line", { x1: px, y1: oy, x2: px, y2: py, stroke: "var(--rust)", "stroke-width": 1.3, "stroke-dasharray": "3 3" }));
          svg.appendChild(svgEl("line", { x1: ox, y1: py, x2: px, y2: py, stroke: "var(--rust)", "stroke-width": 1.3, "stroke-dasharray": "3 3" }));
          svg.appendChild(svgEl("circle", { cx: px, cy: py, r: 5, fill: "var(--rust)", stroke: "var(--card)", "stroke-width": 1.6 }));
          svg.appendChild(svgEl("text", { x: Math.min(vw - 95, Math.max(70, px + 10)), y: Math.max(24, py - 8), fill: "var(--ink)", "font-size": 11, "font-weight": 700 }, `(${xVal.toFixed(2)}, ${yVal.toFixed(2)} rad)`));
          readout.innerHTML = `<strong>Evaluation:</strong> <code>${d.name.replace("x", xVal.toFixed(2))} = ${yVal.toFixed(4)} rad</code> &approx; <strong>${fmtPi(yVal)}</strong> &nbsp;|&nbsp; Strict bijection onto <strong>${d.rng}</strong>.`;
        } else {
          readout.innerHTML = `<strong>Domain Exclusion Alert:</strong> <code>x = ${xVal.toFixed(2)}</code> lies inside <code>(-1, 1)</code> where <strong>${d.name}</strong> is UNDEFINED! Slide <code>|x| ≥ 1</code>.`;
        }
        stage.innerHTML = "";
        stage.appendChild(svg);
      }
      box.querySelectorAll("[data-itf]").forEach((b) => b.addEventListener("click", () => {
        fn = b.dataset.itf;
        const d = FN[fn];
        rng.min = d.min; rng.max = d.max; rng.step = d.step;
        xVal = (fn === "asec" || fn === "acsc") ? 1.5 : 0.5;
        rng.value = xVal; xOut.textContent = xVal.toFixed(2);
        box.querySelectorAll("[data-itf]").forEach((k) => k.setAttribute("aria-pressed", String(k === b)));
        render();
      }));
      rng.addEventListener("input", () => { xVal = parseFloat(rng.value); xOut.textContent = xVal.toFixed(2); render(); });
      render();
    };

    const mountMatrixSim = (box) => {
      let a = 1.5, b = 0.5, c = 0.0, d = 1.0;
      box.innerHTML =
        `<div class="sim-head"><span class="sim-title">Interactive 2×2 Matrix Linear Transformation &amp; Inverse Simulator</span>` +
        `<div class="sim-badges"><span class="sim-badge is-ok sim-det">det = 1.50</span><span class="sim-badge is-ok sim-inv">Invertible</span></div></div>` +
        `<div class="sim-controls">` +
          `<div class="sim-slider-group"><div class="sim-slider-top"><span>a₁₁</span><span class="sim-slider-val va">1.5</span></div><input type="range" class="ra" min="-2" max="2" step="0.5" value="1.5"></div>` +
          `<div class="sim-slider-group"><div class="sim-slider-top"><span>a₁₂</span><span class="sim-slider-val vb">0.5</span></div><input type="range" class="rb" min="-2" max="2" step="0.5" value="0.5"></div>` +
          `<div class="sim-slider-group"><div class="sim-slider-top"><span>a₂₁</span><span class="sim-slider-val vc">0.0</span></div><input type="range" class="rc" min="-2" max="2" step="0.5" value="0.0"></div>` +
          `<div class="sim-slider-group"><div class="sim-slider-top"><span>a₂₂</span><span class="sim-slider-val vd">1.0</span></div><input type="range" class="rd" min="-2" max="2" step="0.5" value="1.0"></div>` +
        `</div><div class="sim-svg-stage"></div><div class="sim-readout" aria-live="polite"></div>`;
      const stage = box.querySelector(".sim-svg-stage"), readout = box.querySelector(".sim-readout"), detB = box.querySelector(".sim-det"), invB = box.querySelector(".sim-inv");
      const bind = (s, l, fn) => box.querySelector(s).addEventListener("input", (e) => { const v = parseFloat(e.target.value); box.querySelector(l).textContent = v.toFixed(1); fn(v); render(); });
      bind(".ra", ".va", (v) => { a = v; }); bind(".rb", ".vb", (v) => { b = v; }); bind(".rc", ".vc", (v) => { c = v; }); bind(".rd", ".vd", (v) => { d = v; });

      function render() {
        const vw = 680, vh = 300, ox = 340, oy = 155, sx = 72, sy = 56;
        const svg = makeGridSvg(0, 0, vw, vh, ox, oy, sx, sy, -3.5, 3.5, -2.5, 2.5, [670, 292]);
        const pt = (x, y) => [ox + x * sx, oy - y * sy];
        // Unit square dashed
        const uSq = [pt(0,0), pt(1,0), pt(1,1), pt(0,1)].map((p) => p.join(",")).join(" ");
        svg.appendChild(svgEl("polygon", { points: uSq, fill: "none", stroke: "var(--muted)", "stroke-width": 1.4, "stroke-dasharray": "4 3" }));
        // Transformed parallelogram: O, A(a,c), A+B(a+b,c+d), B(b,d)
        const tSq = [pt(0,0), pt(a,c), pt(a+b,c+d), pt(b,d)].map((p) => p.join(",")).join(" ");
        svg.appendChild(svgEl("polygon", { points: tSq, fill: "var(--teal)", "fill-opacity": 0.16, stroke: "var(--teal)", "stroke-width": 2.4 }));
        const pI = pt(a, c), pJ = pt(b, d);
        svg.appendChild(svgEl("line", { x1: ox, y1: oy, x2: pI[0], y2: pI[1], stroke: "var(--rust)", "stroke-width": 2.6 }));
        svg.appendChild(svgEl("line", { x1: ox, y1: oy, x2: pJ[0], y2: pJ[1], stroke: "var(--plum)", "stroke-width": 2.6 }));
        svg.appendChild(svgEl("circle", { cx: pI[0], cy: pI[1], r: 4, fill: "var(--rust)" }));
        svg.appendChild(svgEl("circle", { cx: pJ[0], cy: pJ[1], r: 4, fill: "var(--plum)" }));

        const det = a * d - b * c;
        detB.textContent = `det(A) = ${det.toFixed(2)}`;
        detB.className = `sim-badge ${Math.abs(det) > 0.001 ? "is-ok" : "is-warn"}`;
        invB.textContent = Math.abs(det) > 0.001 ? "Invertible (Non-Singular)" : "Singular (det = 0!)";
        invB.className = `sim-badge ${Math.abs(det) > 0.001 ? "is-ok" : "is-warn"}`;
        readout.innerHTML =
          `<strong>Matrix A =</strong> <code>[[${a.toFixed(1)}, ${b.toFixed(1)}], [${c.toFixed(1)}, ${d.toFixed(1)}]]</code> &nbsp;|&nbsp; <strong>Trace:</strong> ${(a + d).toFixed(1)} &nbsp;|&nbsp; <strong>Area Scale Factor:</strong> |det| = ${Math.abs(det).toFixed(2)}<br>` +
          (Math.abs(det) > 0.001
            ? `<strong>Inverse A⁻¹ =</strong> <code>(1/${det.toFixed(2)}) · [[${d.toFixed(1)}, ${(-b).toFixed(1)}], [${(-c).toFixed(1)}, ${a.toFixed(1)}]]</code>`
            : `<strong>Collapsed!</strong> Columns are collinear — 2D unit square flattens onto a 1D line/point so <code>A⁻¹</code> does NOT exist!`);
        stage.innerHTML = "";
        stage.appendChild(svg);
      }
      render();
    };

    const mountDetAreaSim = (box) => {
      let x1 = -1.5, y1 = 0.0, x2 = 2.0, y2 = 0.5, x3 = 0.5, y3 = 2.5;
      box.innerHTML =
        `<div class="sim-head"><span class="sim-title">Interactive Determinant Triangle Area &amp; Collinearity Simulator</span>` +
        `<div class="sim-badges"><span class="sim-badge is-ok sim-area">Area = 4.38</span></div></div>` +
        `<div class="sim-controls">` +
          `<div class="sim-slider-group"><div class="sim-slider-top"><span>A(x₁, 0.0) x₁</span><span class="sim-slider-val vx1">-1.5</span></div><input type="range" class="rx1" min="-3" max="3" step="0.5" value="-1.5"></div>` +
          `<div class="sim-slider-group"><div class="sim-slider-top"><span>B(x₂, 0.5) x₂</span><span class="sim-slider-val vx2">2.0</span></div><input type="range" class="rx2" min="-3" max="3" step="0.5" value="2.0"></div>` +
          `<div class="sim-slider-group"><div class="sim-slider-top"><span>C(0.5, y₃) y₃</span><span class="sim-slider-val vy3">2.5</span></div><input type="range" class="ry3" min="-2" max="2.5" step="0.5" value="2.5"></div>` +
        `</div><div class="sim-svg-stage"></div><div class="sim-readout" aria-live="polite"></div>`;
      const stage = box.querySelector(".sim-svg-stage"), readout = box.querySelector(".sim-readout"), areaB = box.querySelector(".sim-area");
      const bind = (s, l, cb) => box.querySelector(s).addEventListener("input", (e) => { const v = parseFloat(e.target.value); box.querySelector(l).textContent = v.toFixed(1); cb(v); render(); });
      bind(".rx1", ".vx1", (v) => { x1 = v; }); bind(".rx2", ".vx2", (v) => { x2 = v; }); bind(".ry3", ".vy3", (v) => { y3 = v; });
      function render() {
        const vw = 680, vh = 300, ox = 340, oy = 175, sx = 76, sy = 50;
        const svg = makeGridSvg(0, 0, vw, vh, ox, oy, sx, sy, -3.5, 3.5, -2.5, 3.0, [670, 292]);
        const pt = (x, y) => [ox + x * sx, oy - y * sy];
        const p1 = pt(x1, y1), p2 = pt(x2, y2), p3 = pt(x3, y3);
        svg.appendChild(svgEl("polygon", { points: [p1, p2, p3].map((p) => p.join(",")).join(" "), fill: "var(--gold)", "fill-opacity": 0.22, stroke: "var(--rust)", "stroke-width": 2.2 }));
        [[p1, `A(${x1},${y1})`], [p2, `B(${x2},${y2})`], [p3, `C(${x3},${y3})`]].forEach(([p, t]) => {
          svg.appendChild(svgEl("circle", { cx: p[0], cy: p[1], r: 4.5, fill: "var(--teal)" }));
          svg.appendChild(svgEl("text", { x: p[0] + 6, y: p[1] - 6, fill: "var(--ink)", "font-size": 10.5, "font-weight": 700 }, t));
        });
        const det = x1 * (y2 - y3) - y1 * (x2 - x3) + 1 * (x2 * y3 - x3 * y2);
        const area = 0.5 * Math.abs(det);
        areaB.textContent = area < 0.001 ? "Area = 0 (Collinear!)" : `Area = ${area.toFixed(2)} sq units`;
        areaB.className = `sim-badge ${area < 0.001 ? "is-warn" : "is-ok"}`;
        readout.innerHTML = `<strong>Signed Determinant Δ =</strong> <code>${det.toFixed(2)}</code> &nbsp;|&nbsp; <strong>Area = ½|Δ| = ${area.toFixed(2)} sq units</strong>` + (area < 0.001 ? " — <strong>Vertices are strictly collinear!</strong>" : "");
        stage.innerHTML = ""; stage.appendChild(svg);
      }
      render();
    };

    const mountContinuitySecantSim = (box) => {
      let mode = "secant";
      let hVal = 1.0, jump = 0.0;
      box.innerHTML =
        `<div class="sim-head"><span class="sim-title">Interactive Continuity Jump &amp; Derivative Secant Limit Explorer</span>` +
        `<div class="sim-badges"><span class="sim-badge is-ok sim-stat">m_sec = 3.00</span></div></div>` +
        `<div class="sim-mode-bar"><button type="button" class="sim-btn" data-cm="secant" aria-pressed="true">Secant → Tangent on f(x)=x² at x=1</button><button type="button" class="sim-btn" data-cm="jump" aria-pressed="false">LHL vs RHL Jump at x=1</button></div>` +
        `<div class="sim-controls"><div class="sim-slider-group"><div class="sim-slider-top"><span class="sim-p-lbl">Secant Step <strong>h</strong></span><span class="sim-slider-val sim-p-val">1.00</span></div><input type="range" class="sim-p-rng" min="-1.5" max="1.8" step="0.05" value="1.0"></div></div>` +
        `<div class="sim-svg-stage"></div><div class="sim-readout" aria-live="polite"></div>`;
      const stage = box.querySelector(".sim-svg-stage"), readout = box.querySelector(".sim-readout"), statB = box.querySelector(".sim-stat"), rng = box.querySelector(".sim-p-rng"), pLbl = box.querySelector(".sim-p-lbl"), pOut = box.querySelector(".sim-p-val");
      function render() {
        const vw = 680, vh = 300, ox = 240, oy = 215, sx = 82, sy = 40;
        const svg = makeGridSvg(0, 0, vw, vh, ox, oy, sx, sy, -2.2, 4.5, -1.2, 4.8, [670, 292]);
        const pt = (x, y) => [ox + x * sx, oy - y * sy];
        if (mode === "secant") {
          const pts = [];
          for (let i = 0; i <= 90; i++) { const x = -1.6 + 4.4 * (i / 90), [px, py] = pt(x, x * x); if (py >= 8 && py <= vh - 8) pts.push(`${px.toFixed(1)},${py.toFixed(1)}`); }
          svg.appendChild(svgEl("polyline", { points: pts.join(" "), fill: "none", stroke: "var(--teal)", "stroke-width": 2.6 }));
          const h = Math.abs(hVal) < 0.04 ? 0.01 : hVal;
          const x0 = 1, y0 = 1, x1 = 1 + h, y1 = x1 * x1, m = (y1 - y0) / (x1 - x0);
          // True tangent slope = 2 at (1,1)
          const tA = pt(-0.3, 1 + 2 * (-1.3)), tB = pt(2.6, 1 + 2 * 1.6);
          svg.appendChild(svgEl("line", { x1: tA[0], y1: tA[1], x2: tB[0], y2: tB[1], stroke: "var(--plum)", "stroke-width": 1.3, "stroke-dasharray": "4 4" }));
          const sA = pt(-0.3, 1 + m * (-1.3)), sB = pt(2.6, 1 + m * 1.6);
          svg.appendChild(svgEl("line", { x1: sA[0], y1: sA[1], x2: sB[0], y2: sB[1], stroke: "var(--rust)", "stroke-width": 2.1 }));
          const pA = pt(x0, y0), pB = pt(x1, y1);
          svg.appendChild(svgEl("circle", { cx: pA[0], cy: pA[1], r: 4.5, fill: "var(--teal)" }));
          svg.appendChild(svgEl("circle", { cx: pB[0], cy: pB[1], r: 4.5, fill: "var(--rust)" }));
          statB.textContent = `Secant Slope = ${m.toFixed(3)} (True Tangent = 2.000)`;
          statB.className = "sim-badge is-ok";
          readout.innerHTML = `<strong>Difference Quotient:</strong> <code>(f(1+h) − f(1))/h = ((1+${h.toFixed(2)})² − 1)/${h.toFixed(2)} = ${m.toFixed(3)}</code>. Notice as <code>h → 0</code>, secant collapses smoothly onto purple tangent line <code>f'(1) = 2</code>!`;
        } else {
          const leftPts = [], rightPts = [];
          for (let i = 0; i <= 40; i++) { const x = -1.5 + 2.5 * (i / 40); leftPts.push(pt(x, x + 0.5).map((v) => v.toFixed(1)).join(",")); }
          for (let i = 0; i <= 40; i++) { const x = 1.0 + 2.6 * (i / 40); rightPts.push(pt(x, x + 0.5 + jump).map((v) => v.toFixed(1)).join(",")); }
          svg.appendChild(svgEl("polyline", { points: leftPts.join(" "), fill: "none", stroke: "var(--teal)", "stroke-width": 2.6 }));
          svg.appendChild(svgEl("polyline", { points: rightPts.join(" "), fill: "none", stroke: "var(--rust)", "stroke-width": 2.6 }));
          const pL = pt(1, 1.5), pR = pt(1, 1.5 + jump);
          svg.appendChild(svgEl("circle", { cx: pL[0], cy: pL[1], r: 4.6, fill: "var(--teal)" }));
          svg.appendChild(svgEl("circle", { cx: pR[0], cy: pR[1], r: 4.6, fill: Math.abs(jump) < 0.05 ? "var(--teal)" : "var(--card)", stroke: "var(--rust)", "stroke-width": 2 }));
          const cont = Math.abs(jump) < 0.05;
          statB.textContent = cont ? "Continuous (LHL = RHL = f(1) = 1.50)" : `Discontinuous Jump = ${jump.toFixed(2)}`;
          statB.className = `sim-badge ${cont ? "is-ok" : "is-warn"}`;
          readout.innerHTML = `<strong>LHL at x=1:</strong> <code>1.50</code> &nbsp;|&nbsp; <strong>RHL at x=1:</strong> <code>${(1.5 + jump).toFixed(2)}</code> &nbsp;|&nbsp; ` + (cont ? "LHL = RHL = f(1): Curve joins seamlessly!" : "Finite jump discontinuity (fails continuity!).");
        }
        stage.innerHTML = ""; stage.appendChild(svg);
      }
      box.querySelectorAll("[data-cm]").forEach((b) => b.addEventListener("click", () => {
        mode = b.dataset.cm;
        box.querySelectorAll("[data-cm]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        if (mode === "secant") { pLbl.innerHTML = "Secant Step <strong>h</strong>"; rng.min = -1.5; rng.max = 1.8; rng.step = 0.05; rng.value = 1.0; hVal = 1.0; pOut.textContent = "1.00"; }
        else { pLbl.innerHTML = "Right-Hand Jump Size"; rng.min = -1.5; rng.max = 2.0; rng.step = 0.1; rng.value = 0.8; jump = 0.8; pOut.textContent = "0.80"; }
        render();
      }));
      rng.addEventListener("input", () => { const v = parseFloat(rng.value); if (mode === "secant") hVal = v; else jump = v; pOut.textContent = v.toFixed(2); render(); });
      render();
    };

    const mountTangentMaximaSim = (box) => {
      let x0 = 0.5;
      box.innerHTML =
        `<div class="sim-head"><span class="sim-title">Interactive Tangent, Monotonicity &amp; Maxima/Minima Explorer: f(x) = x³ − 3x</span>` +
        `<div class="sim-badges"><span class="sim-badge is-ok sim-slope">f'(x₀)</span><span class="sim-badge is-ok sim-conc">f''(x₀)</span></div></div>` +
        `<div class="sim-controls"><div class="sim-slider-group"><div class="sim-slider-top"><span>Slide x₀ across critical points (±1)</span><span class="sim-slider-val vx0">0.50</span></div><input type="range" class="rx0" min="-2.1" max="2.1" step="0.1" value="0.5"></div></div>` +
        `<div class="sim-svg-stage"></div><div class="sim-readout" aria-live="polite"></div>`;
      const stage = box.querySelector(".sim-svg-stage"), readout = box.querySelector(".sim-readout"), slopeB = box.querySelector(".sim-slope"), concB = box.querySelector(".sim-conc");
      box.querySelector(".rx0").addEventListener("input", (e) => { x0 = parseFloat(e.target.value); box.querySelector(".vx0").textContent = x0.toFixed(2); render(); });
      function render() {
        const vw = 680, vh = 300, ox = 340, oy = 150, sx = 86, sy = 34;
        const svg = makeGridSvg(0, 0, vw, vh, ox, oy, sx, sy, -3.2, 3.2, -3.5, 3.5, [670, 292]);
        const f = (x) => x * x * x - 3 * x, df = (x) => 3 * x * x - 3, ddf = (x) => 6 * x;
        const pt = (x, y) => [ox + x * sx, oy - y * sy];
        const pts = [];
        for (let i = 0; i <= 100; i++) { const x = -2.2 + 4.4 * (i / 100), [px, py] = pt(x, f(x)); if (py >= 8 && py <= vh - 8) pts.push(`${px.toFixed(1)},${py.toFixed(1)}`); }
        svg.appendChild(svgEl("polyline", { points: pts.join(" "), fill: "none", stroke: "var(--teal)", "stroke-width": 2.6 }));
        // Mark Local Max (-1, 2) & Local Min (1, -2)
        [[-1, 2, "Local Max (−1, 2)"], [1, -2, "Local Min (1, −2)"]].forEach(([cxv, cyv, lbl]) => {
          const p = pt(cxv, cyv);
          svg.appendChild(svgEl("circle", { cx: p[0], cy: p[1], r: 3.8, fill: "var(--plum)" }));
          svg.appendChild(svgEl("text", { x: p[0] + 6, y: p[1] - 8, fill: "var(--plum)", "font-size": 10, "font-weight": 700 }, lbl));
        });
        const y0 = f(x0), m = df(x0), c2 = ddf(x0);
        const t1 = pt(x0 - 1.0, y0 - m * 1.0), t2 = pt(x0 + 1.0, y0 + m * 1.0);
        svg.appendChild(svgEl("line", { x1: t1[0], y1: t1[1], x2: t2[0], y2: t2[1], stroke: "var(--rust)", "stroke-width": 2.1 }));
        const p0 = pt(x0, y0);
        svg.appendChild(svgEl("circle", { cx: p0[0], cy: p0[1], r: 5, fill: "var(--rust)", stroke: "var(--card)", "stroke-width": 1.6 }));
        slopeB.textContent = Math.abs(m) < 0.05 ? "f'(x₀) = 0 (Critical!)" : m > 0 ? `f' = +${m.toFixed(2)} (Increasing)` : `f' = ${m.toFixed(2)} (Decreasing)`;
        slopeB.className = `sim-badge ${m >= 0 ? "is-ok" : "is-warn"}`;
        concB.textContent = Math.abs(c2) < 0.05 ? "f'' = 0 (Inflection!)" : c2 < 0 ? `f'' = ${c2.toFixed(1)} < 0` : `f'' = +${c2.toFixed(1)} > 0`;
        readout.innerHTML = `<strong>Point (${x0.toFixed(1)}, ${y0.toFixed(2)}):</strong> Tangent slope <code>f' = 3x² − 3 = ${m.toFixed(2)}</code> &nbsp;|&nbsp; Second derivative <code>f'' = 6x = ${c2.toFixed(2)}</code>.`;
        stage.innerHTML = ""; stage.appendChild(svg);
      }
      render();
    };

    const mountRiemannSim = (box) => {
      let fnKey = "sq", nRect = 8, bLim = 2.0;
      const FN = {
        sq: { lbl: "x² on [0, b]", f: (x) => x * x, exact: (b) => (b * b * b) / 3 },
        sin: { lbl: "sin(x) on [0, b]", f: (x) => Math.sin(x), exact: (b) => 1 - Math.cos(b) },
        exp: { lbl: "0.4·eˣ on [0, b]", f: (x) => 0.4 * Math.exp(x), exact: (b) => 0.4 * (Math.exp(b) - 1) }
      };
      box.innerHTML =
        `<div class="sim-head"><span class="sim-title">Interactive Definite Integral &amp; Riemann Sum Convergence Explorer</span>` +
        `<div class="sim-badges"><span class="sim-badge is-ok sim-rsum">Riemann</span><span class="sim-badge is-ok sim-ex">Exact FTC</span></div></div>` +
        `<div class="sim-mode-bar">` + Object.entries(FN).map(([k, v], i) => `<button type="button" class="sim-btn" data-rf="${k}" aria-pressed="${i === 0}">${v.lbl}</button>`).join("") + `</div>` +
        `<div class="sim-controls">` +
          `<div class="sim-slider-group"><div class="sim-slider-top"><span>Subdivisions <strong>n</strong></span><span class="sim-slider-val vn">8</span></div><input type="range" class="rn" min="2" max="40" step="1" value="8"></div>` +
          `<div class="sim-slider-group"><div class="sim-slider-top"><span>Upper Limit <strong>b</strong></span><span class="sim-slider-val vb">2.00</span></div><input type="range" class="rb" min="0.5" max="2.5" step="0.1" value="2.0"></div>` +
        `</div><div class="sim-svg-stage"></div><div class="sim-readout" aria-live="polite"></div>`;
      const stage = box.querySelector(".sim-svg-stage"), readout = box.querySelector(".sim-readout"), rB = box.querySelector(".sim-rsum"), eB = box.querySelector(".sim-ex");
      box.querySelectorAll("[data-rf]").forEach((b) => b.addEventListener("click", () => { fnKey = b.dataset.rf; box.querySelectorAll("[data-rf]").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); render(); }));
      box.querySelector(".rn").addEventListener("input", (e) => { nRect = parseInt(e.target.value, 10); box.querySelector(".vn").textContent = String(nRect); render(); });
      box.querySelector(".rb").addEventListener("input", (e) => { bLim = parseFloat(e.target.value); box.querySelector(".vb").textContent = bLim.toFixed(2); render(); });
      function render() {
        const d = FN[fnKey];
        const vw = 680, vh = 300, ox = 150, oy = 240, sx = 135, sy = 36;
        const svg = makeGridSvg(0, 0, vw, vh, ox, oy, sx, sy, -0.5, 3.2, -0.5, 5.5, [670, 292]);
        const dx = bLim / nRect;
        let rSum = 0;
        for (let k = 0; k < nRect; k++) {
          const xMid = (k + 0.5) * dx, hVal = Math.max(0, d.f(xMid));
          rSum += hVal * dx;
          const rx = ox + k * dx * sx, rw = dx * sx, rh = Math.min(220, hVal * sy);
          svg.appendChild(svgEl("rect", { x: rx, y: oy - rh, width: rw, height: rh, fill: "var(--teal)", "fill-opacity": 0.22, stroke: "var(--teal)", "stroke-width": 1 }));
        }
        const pts = [];
        for (let i = 0; i <= 80; i++) { const x = -0.3 + 3.0 * (i / 80), px = ox + x * sx, py = oy - d.f(x) * sy; if (py >= 8 && py <= vh - 8) pts.push(`${px.toFixed(1)},${py.toFixed(1)}`); }
        svg.appendChild(svgEl("polyline", { points: pts.join(" "), fill: "none", stroke: "var(--rust)", "stroke-width": 2.5 }));
        const ex = d.exact(bLim), err = Math.abs(rSum - ex);
        rB.textContent = `Midpoint Sum (n=${nRect}) = ${rSum.toFixed(4)}`;
        eB.textContent = `Exact Integral = ${ex.toFixed(4)}`;
        readout.innerHTML = `<strong>Definite Integral ∫₀^${bLim.toFixed(2)} ${d.lbl.split(" ")[0]} dx:</strong> Riemann Sum = <code>${rSum.toFixed(4)}</code> vs Exact FTC = <code>${ex.toFixed(4)}</code> (Error = ${err.toFixed(5)} shrinks toward 0 as n increases!).`;
        stage.innerHTML = ""; stage.appendChild(svg);
      }
      render();
    };

    const mountAreaCurvesSim = (box) => {
      let cShift = 1.5;
      box.innerHTML =
        `<div class="sim-head"><span class="sim-title">Interactive Bounded Area Explorer: Parabola y = x² vs Line y = c</span>` +
        `<div class="sim-badges"><span class="sim-badge is-ok sim-ar">Area</span></div></div>` +
        `<div class="sim-controls"><div class="sim-slider-group"><div class="sim-slider-top"><span>Horizontal Bound <strong>y = c</strong></span><span class="sim-slider-val vc">1.50</span></div><input type="range" class="rc" min="0.5" max="3.0" step="0.1" value="1.5"></div></div>` +
        `<div class="sim-svg-stage"></div><div class="sim-readout" aria-live="polite"></div>`;
      const stage = box.querySelector(".sim-svg-stage"), readout = box.querySelector(".sim-readout"), arB = box.querySelector(".sim-ar");
      box.querySelector(".rc").addEventListener("input", (e) => { cShift = parseFloat(e.target.value); box.querySelector(".vc").textContent = cShift.toFixed(2); render(); });
      function render() {
        const vw = 680, vh = 300, ox = 340, oy = 235, sx = 90, sy = 55;
        const svg = makeGridSvg(0, 0, vw, vh, ox, oy, sx, sy, -2.5, 2.5, -0.5, 3.6, [670, 292]);
        const pt = (x, y) => [ox + x * sx, oy - y * sy];
        const xr = Math.sqrt(cShift), shadePts = [];
        for (let i = 0; i <= 50; i++) { const x = -xr + 2 * xr * (i / 50); shadePts.push(pt(x, x * x).map((v) => v.toFixed(1)).join(",")); }
        shadePts.push(pt(xr, cShift).map((v) => v.toFixed(1)).join(","));
        shadePts.push(pt(-xr, cShift).map((v) => v.toFixed(1)).join(","));
        svg.appendChild(svgEl("polygon", { points: shadePts.join(" "), fill: "var(--gold)", "fill-opacity": 0.25, stroke: "none" }));
        const curvePts = [];
        for (let i = 0; i <= 80; i++) { const x = -2.0 + 4.0 * (i / 80), [px, py] = pt(x, x * x); if (py >= 8) curvePts.push(`${px.toFixed(1)},${py.toFixed(1)}`); }
        svg.appendChild(svgEl("polyline", { points: curvePts.join(" "), fill: "none", stroke: "var(--teal)", "stroke-width": 2.5 }));
        const ly = pt(0, cShift)[1];
        svg.appendChild(svgEl("line", { x1: 60, y1: ly, x2: vw - 60, y2: ly, stroke: "var(--rust)", "stroke-width": 2 }));
        [-xr, xr].forEach((ix) => { const p = pt(ix, cShift); svg.appendChild(svgEl("circle", { cx: p[0], cy: p[1], r: 4.5, fill: "var(--rust)" })); });
        const exactArea = (4 / 3) * Math.pow(cShift, 1.5);
        arB.textContent = `Bounded Area = ${exactArea.toFixed(3)} sq units`;
        readout.innerHTML = `<strong>Intersections:</strong> <code>(±√${cShift.toFixed(1)}, ${cShift.toFixed(1)}) = (±${xr.toFixed(2)}, ${cShift.toFixed(1)})</code> &nbsp;|&nbsp; <strong>Exact Formula:</strong> <code>2∫₀^c √y dy = (4/3)·c^(3/2) = ${exactArea.toFixed(4)} sq units</code>.`;
        stage.innerHTML = ""; stage.appendChild(svg);
      }
      render();
    };

    const mountSlopeFieldSim = (box) => {
      let y0 = 1.5, kParam = 0.5;
      box.innerHTML =
        `<div class="sim-head"><span class="sim-title">Interactive Slope Field &amp; Particular Solution Curve: dy/dx = k·y</span>` +
        `<div class="sim-badges"><span class="sim-badge is-ok sim-ic">y(0) = 1.5</span></div></div>` +
        `<div class="sim-controls">` +
          `<div class="sim-slider-group"><div class="sim-slider-top"><span>Initial Value <strong>y₀ = y(0)</strong></span><span class="sim-slider-val vy0">1.50</span></div><input type="range" class="ry0" min="-2.0" max="2.5" step="0.25" value="1.5"></div>` +
          `<div class="sim-slider-group"><div class="sim-slider-top"><span>Growth Constant <strong>k</strong></span><span class="sim-slider-val vk">0.50</span></div><input type="range" class="rk" min="-1.0" max="1.0" step="0.25" value="0.5"></div>` +
        `</div><div class="sim-svg-stage"></div><div class="sim-readout" aria-live="polite"></div>`;
      const stage = box.querySelector(".sim-svg-stage"), readout = box.querySelector(".sim-readout"), icB = box.querySelector(".sim-ic");
      box.querySelector(".ry0").addEventListener("input", (e) => { y0 = parseFloat(e.target.value); box.querySelector(".vy0").textContent = y0.toFixed(2); render(); });
      box.querySelector(".rk").addEventListener("input", (e) => { kParam = parseFloat(e.target.value); box.querySelector(".vk").textContent = kParam.toFixed(2); render(); });
      function render() {
        const vw = 680, vh = 300, ox = 340, oy = 150, sx = 82, sy = 44;
        const svg = makeGridSvg(0, 0, vw, vh, ox, oy, sx, sy, -3.2, 3.2, -2.5, 2.8, [670, 292]);
        for (let gx = -3; gx <= 3; gx += 0.6) {
          for (let gy = -2.0; gy <= 2.4; gy += 0.55) {
            const slope = kParam * gy, ang = Math.atan(slope), dx = 10 * Math.cos(ang), dy = 10 * Math.sin(ang);
            const cx = ox + gx * sx, cy = oy - gy * sy;
            svg.appendChild(svgEl("line", { x1: cx - dx, y1: cy + dy, x2: cx + dx, y2: cy - dy, stroke: "var(--muted)", "stroke-width": 1.2, opacity: 0.6 }));
          }
        }
        const pts = [];
        for (let i = 0; i <= 90; i++) { const x = -2.8 + 5.6 * (i / 90), y = y0 * Math.exp(kParam * x), px = ox + x * sx, py = oy - y * sy; if (py >= 8 && py <= vh - 8) pts.push(`${px.toFixed(1)},${py.toFixed(1)}`); }
        svg.appendChild(svgEl("polyline", { points: pts.join(" "), fill: "none", stroke: "var(--teal)", "stroke-width": 2.8 }));
        svg.appendChild(svgEl("circle", { cx: ox, cy: oy - y0 * sy, r: 5, fill: "var(--rust)" }));
        icB.textContent = `Particular Curve: y = ${y0.toFixed(2)}e^(${kParam.toFixed(2)}x)`;
        readout.innerHTML = `<strong>General Solution:</strong> <code>y = C·e^(kx)</code> &nbsp;|&nbsp; <strong>Applying IC y(0) = ${y0.toFixed(2)} fixes arbitrary C = ${y0.toFixed(2)}</strong> uniquely tracing the teal integral curve tangent to every slope dash!`;
        stage.innerHTML = ""; stage.appendChild(svg);
      }
      render();
    };

    const mountVector2DSim = (box) => {
      let ax = 2.0, ay = 1.0, bx = 0.5, by = 2.0;
      box.innerHTML =
        `<div class="sim-head"><span class="sim-title">Interactive Vector Addition, Dot Projection &amp; Parallelogram Area Explorer</span>` +
        `<div class="sim-badges"><span class="sim-badge is-ok sim-dot">a·b</span><span class="sim-badge is-ok sim-crs">|a×b|</span></div></div>` +
        `<div class="sim-controls">` +
          `<div class="sim-slider-group"><div class="sim-slider-top"><span>a = (a₁, 1.0) → a₁</span><span class="sim-slider-val vax">2.0</span></div><input type="range" class="rax" min="-2.5" max="2.5" step="0.5" value="2.0"></div>` +
          `<div class="sim-slider-group"><div class="sim-slider-top"><span>b = (b₁, 2.0) → b₁</span><span class="sim-slider-val vbx">0.5</span></div><input type="range" class="rbx" min="-2.5" max="2.5" step="0.5" value="0.5"></div>` +
          `<div class="sim-slider-group"><div class="sim-slider-top"><span>b₂ height</span><span class="sim-slider-val vby">2.0</span></div><input type="range" class="rby" min="-2.0" max="2.5" step="0.5" value="2.0"></div>` +
        `</div><div class="sim-svg-stage"></div><div class="sim-readout" aria-live="polite"></div>`;
      const stage = box.querySelector(".sim-svg-stage"), readout = box.querySelector(".sim-readout"), dB = box.querySelector(".sim-dot"), cB = box.querySelector(".sim-crs");
      const bind = (s, l, cb) => box.querySelector(s).addEventListener("input", (e) => { const v = parseFloat(e.target.value); box.querySelector(l).textContent = v.toFixed(1); cb(v); render(); });
      bind(".rax", ".vax", (v) => { ax = v; }); bind(".rbx", ".vbx", (v) => { bx = v; }); bind(".rby", ".vby", (v) => { by = v; });
      function render() {
        const vw = 680, vh = 300, ox = 340, oy = 175, sx = 72, sy = 44;
        const svg = makeGridSvg(0, 0, vw, vh, ox, oy, sx, sy, -3.5, 3.5, -2.5, 3.6, [670, 292]);
        const pt = (x, y) => [ox + x * sx, oy - y * sy];
        const pO = pt(0,0), pA = pt(ax,ay), pB = pt(bx,by), pS = pt(ax+bx, ay+by);
        svg.appendChild(svgEl("polygon", { points: [pO, pA, pS, pB].map((p) => p.join(",")).join(" "), fill: "var(--gold)", "fill-opacity": 0.18, stroke: "var(--gold-dark)", "stroke-width": 1.2, "stroke-dasharray": "4 3" }));
        [[pA, "var(--teal)", `a(${ax},${ay})`], [pB, "var(--plum)", `b(${bx},${by})`], [pS, "var(--rust)", `a+b`]].forEach(([p, col, t]) => {
          svg.appendChild(svgEl("line", { x1: ox, y1: oy, x2: p[0], y2: p[1], stroke: col, "stroke-width": 2.4 }));
          svg.appendChild(svgEl("circle", { cx: p[0], cy: p[1], r: 4, fill: col }));
          svg.appendChild(svgEl("text", { x: p[0] + 6, y: p[1] - 6, fill: col, "font-size": 10.5, "font-weight": 700 }, t));
        });
        const dot = ax * bx + ay * by, crs = Math.abs(ax * by - ay * bx), ma = Math.hypot(ax, ay), mb = Math.hypot(bx, by);
        const ang = (ma * mb > 0) ? (Math.acos(Math.max(-1, Math.min(1, dot / (ma * mb)))) * 180 / Math.PI) : 0;
        dB.textContent = `a·b = ${dot.toFixed(2)} (θ = ${ang.toFixed(1)}°)`;
        cB.textContent = `Parallelogram |a×b| = ${crs.toFixed(2)}`;
        readout.innerHTML = `<strong>Projection of a on b:</strong> <code>${mb > 0 ? (dot / mb).toFixed(3) : "0"}</code> &nbsp;|&nbsp; <strong>Triangle Area = ½|a×b| = ${(0.5 * crs).toFixed(2)}</strong>` + (Math.abs(dot) < 0.01 ? " — <strong>Vectors are Orthogonal (90°)!</strong>" : "");
        stage.innerHTML = ""; stage.appendChild(svg);
      }
      render();
    };

    const mount3DLinesSim = (box) => {
      let yaw = 0.55, pitch = 0.38, skewSep = 1.6;
      box.innerHTML =
        `<div class="sim-head"><span class="sim-title">Interactive 3D Skew Lines Orbit &amp; Shortest Distance Explorer</span>` +
        `<div class="sim-badges"><span class="sim-badge is-ok sim-sd">SD = 1.60</span></div></div>` +
        `<div class="sim-controls">` +
          `<div class="sim-slider-group"><div class="sim-slider-top"><span>Rotate Azimuth (Yaw)</span><span class="sim-slider-val vyaw">32°</span></div><input type="range" class="ryaw" min="-1.5" max="1.5" step="0.05" value="0.55"></div>` +
          `<div class="sim-slider-group"><div class="sim-slider-top"><span>Vertical Offset Separation (d)</span><span class="sim-slider-val vsep">1.60</span></div><input type="range" class="rsep" min="0.0" max="2.4" step="0.2" value="1.6"></div>` +
        `</div><div class="sim-svg-stage"></div><div class="sim-readout" aria-live="polite"></div>`;
      const stage = box.querySelector(".sim-svg-stage"), readout = box.querySelector(".sim-readout"), sdB = box.querySelector(".sim-sd");
      box.querySelector(".ryaw").addEventListener("input", (e) => { yaw = parseFloat(e.target.value); box.querySelector(".vyaw").textContent = `${Math.round(yaw * 180 / Math.PI)}°`; render(); });
      box.querySelector(".rsep").addEventListener("input", (e) => { skewSep = parseFloat(e.target.value); box.querySelector(".vsep").textContent = skewSep.toFixed(2); render(); });
      function render() {
        const vw = 680, vh = 300, cx = 340, cy = 165, sc = 56;
        const proj = ([x, y, z]) => {
          const cyw = Math.cos(yaw), syw = Math.sin(yaw), cph = Math.cos(pitch), sph = Math.sin(pitch);
          const x1 = x * cyw + z * syw, z1 = -x * syw + z * cyw;
          const y2 = y * cph - z1 * sph, z2 = y * sph + z1 * cph;
          const k = 9 / (9 + z2 * 0.45);
          return [cx + x1 * sc * k, cy - y2 * sc * k];
        };
        const svg = svgEl("svg", { viewBox: `0 0 ${vw} ${vh}`, role: "img" });
        // Axes X, Y, Z
        [[[-2.5,0,0],[2.5,0,0],"X","var(--muted)"], [[0,-2.0,0],[0,2.2,0],"Z (vertical)","var(--muted)"], [[0,0,-2.5],[0,0,2.5],"Y","var(--muted)"]].forEach(([a,b,lbl,col]) => {
          const pa = proj(a), pb = proj(b);
          svg.appendChild(svgEl("line", { x1: pa[0], y1: pa[1], x2: pb[0], y2: pb[1], stroke: col, "stroke-width": 1.1, "stroke-dasharray": "4 3" }));
          svg.appendChild(svgEl("text", { x: pb[0] + 6, y: pb[1] + 4, fill: "var(--muted)", "font-size": 10.5 }, lbl));
        });
        // Line L1 along X axis at Y=0: r = t i; Line L2 along Z_y axis at height skewSep: r = skewSep j_vert + s k
        const l1a = proj([-2.4, -0.5, 0]), l1b = proj([2.4, -0.5, 0]);
        const l2a = proj([0, -0.5 + skewSep, -2.4]), l2b = proj([0, -0.5 + skewSep, 2.4]);
        const sdA = proj([0, -0.5, 0]), sdBpt = proj([0, -0.5 + skewSep, 0]);
        svg.appendChild(svgEl("line", { x1: l1a[0], y1: l1a[1], x2: l1b[0], y2: l1b[1], stroke: "var(--teal)", "stroke-width": 2.6 }));
        svg.appendChild(svgEl("line", { x1: l2a[0], y1: l2a[1], x2: l2b[0], y2: l2b[1], stroke: "var(--plum)", "stroke-width": 2.6 }));
        svg.appendChild(svgEl("line", { x1: sdA[0], y1: sdA[1], x2: sdBpt[0], y2: sdBpt[1], stroke: "var(--rust)", "stroke-width": 2.4, "stroke-dasharray": "5 3" }));
        svg.appendChild(svgEl("circle", { cx: sdA[0], cy: sdA[1], r: 4, fill: "var(--rust)" }));
        svg.appendChild(svgEl("circle", { cx: sdBpt[0], cy: sdBpt[1], r: 4, fill: "var(--rust)" }));
        svg.appendChild(svgEl("text", { x: 670, y: 292, "text-anchor": "end", class: "sn-watermark" }, "shorveernotes.website"));
        const coplanar = skewSep < 0.05;
        sdB.textContent = coplanar ? "Intersecting! (SD = 0)" : `Shortest Distance = ${skewSep.toFixed(2)} units`;
        sdB.className = `sim-badge ${coplanar ? "is-warn" : "is-ok"}`;
        readout.innerHTML = `<strong>Orthogonal Skew Lines Formula:</strong> <code>d = |(a₂ − a₁) · (b₁ × b₂)| / |b₁ × b₂| = ${skewSep.toFixed(2)}</code> &nbsp;|&nbsp; Rotate yaw to verify L₁ and L₂ never touch unless <code>d = 0</code>!`;
        stage.innerHTML = ""; stage.appendChild(svg);
      }
      render();
    };

    const mountLPPSim = (box) => {
      let cSlope = 1.0, zTarget = 12;
      // Fixed clean CBSE LPP: x + 2y <= 8, 3x + 2y <= 12, x >= 0, y >= 0 -> Corners: (0,0), (4,0), (2,3), (0,4)
      const CORNERS = [[0, 0], [4, 0], [2, 3], [0, 4]];
      box.innerHTML =
        `<div class="sim-head"><span class="sim-title">Interactive LPP Feasible Region &amp; Iso-Profit Line Slider</span>` +
        `<div class="sim-badges"><span class="sim-badge is-ok sim-opt">Max Z</span></div></div>` +
        `<div class="sim-controls">` +
          `<div class="sim-slider-group"><div class="sim-slider-top"><span>Objective Z = c₁·x + 2y → <strong>c₁</strong></span><span class="sim-slider-val vc1">3.0</span></div><input type="range" class="rc1" min="0.5" max="4.0" step="0.5" value="3.0"></div>` +
          `<div class="sim-slider-group"><div class="sim-slider-top"><span>Slide Iso-Profit Level <strong>Z</strong></span><span class="sim-slider-val vz">12</span></div><input type="range" class="rz" min="2" max="20" step="1" value="12"></div>` +
        `</div><div class="sim-svg-stage"></div><div class="sim-readout" aria-live="polite"></div>`;
      const stage = box.querySelector(".sim-svg-stage"), readout = box.querySelector(".sim-readout"), optB = box.querySelector(".sim-opt");
      cSlope = 3.0;
      box.querySelector(".rc1").addEventListener("input", (e) => { cSlope = parseFloat(e.target.value); box.querySelector(".vc1").textContent = cSlope.toFixed(1); render(); });
      box.querySelector(".rz").addEventListener("input", (e) => { zTarget = parseFloat(e.target.value); box.querySelector(".vz").textContent = String(zTarget); render(); });
      function render() {
        const vw = 680, vh = 300, ox = 110, oy = 250, sx = 86, sy = 44;
        const svg = makeGridSvg(0, 0, vw, vh, ox, oy, sx, sy, -0.5, 6.0, -0.5, 5.2, [670, 292]);
        const pt = (x, y) => [ox + x * sx, oy - y * sy];
        const poly = CORNERS.map(([x, y]) => pt(x, y).map((v) => v.toFixed(1)).join(",")).join(" ");
        svg.appendChild(svgEl("polygon", { points: poly, fill: "var(--teal)", "fill-opacity": 0.2, stroke: "var(--teal)", "stroke-width": 2.3 }));
        let best = { Z: -1e9, pt: [0, 0] };
        CORNERS.forEach(([cx, cy]) => {
          const val = cSlope * cx + 2 * cy;
          if (val > best.Z) best = { Z: val, pt: [cx, cy] };
          const p = pt(cx, cy);
          svg.appendChild(svgEl("circle", { cx: p[0], cy: p[1], r: 4.5, fill: "var(--ink)" }));
          svg.appendChild(svgEl("text", { x: p[0] + 7, y: p[1] - 6, fill: "var(--ink)", "font-size": 10.5, "font-weight": 700 }, `(${cx},${cy}) Z=${val}`));
        });
        // Iso-profit line cSlope*x + 2*y = zTarget
        const pL = pt(0, zTarget / 2), pR = pt(Math.min(6, zTarget / cSlope), (zTarget - cSlope * Math.min(6, zTarget / cSlope)) / 2);
        svg.appendChild(svgEl("line", { x1: pL[0], y1: pL[1], x2: pR[0], y2: pR[1], stroke: "var(--rust)", "stroke-width": 2, "stroke-dasharray": "6 4" }));
        const bp = pt(best.pt[0], best.pt[1]);
        svg.appendChild(svgEl("circle", { cx: bp[0], cy: bp[1], r: 7, fill: "none", stroke: "var(--rust)", "stroke-width": 2.4 }));
        optB.textContent = `Optimal Max Z = ${best.Z.toFixed(1)} at (${best.pt[0]}, ${best.pt[1]})`;
        readout.innerHTML = `<strong>Constraints:</strong> <code>x + 2y ≤ 8</code>, <code>3x + 2y ≤ 12</code>, <code>x, y ≥ 0</code> &nbsp;|&nbsp; <strong>Corner Theorem Max:</strong> <code>Z_max = ${best.Z.toFixed(1)}</code> achieved at <strong>(${best.pt[0]}, ${best.pt[1]})</strong>!`;
        stage.innerHTML = ""; stage.appendChild(svg);
      }
      render();
    };

    const mountBayesTreeSim = (box) => {
      let pE1 = 0.30, pAE1 = 0.85, pAE2 = 0.15;
      box.innerHTML =
        `<div class="sim-head"><span class="sim-title">Interactive Bayes' Theorem Posterior Probability &amp; Tree Explorer</span>` +
        `<div class="sim-badges"><span class="sim-badge is-ok sim-post">P(E₁|A)</span></div></div>` +
        `<div class="sim-controls">` +
          `<div class="sim-slider-group"><div class="sim-slider-top"><span>Prior <strong>P(E₁)</strong></span><span class="sim-slider-val vp1">0.30</span></div><input type="range" class="rp1" min="0.05" max="0.95" step="0.05" value="0.30"></div>` +
          `<div class="sim-slider-group"><div class="sim-slider-top"><span>Sensitivity <strong>P(A|E₁)</strong></span><span class="sim-slider-val vpa1">0.85</span></div><input type="range" class="rpa1" min="0.10" max="0.99" step="0.05" value="0.85"></div>` +
          `<div class="sim-slider-group"><div class="sim-slider-top"><span>False Positive <strong>P(A|E₂)</strong></span><span class="sim-slider-val vpa2">0.15</span></div><input type="range" class="rpa2" min="0.01" max="0.80" step="0.05" value="0.15"></div>` +
        `</div><div class="sim-svg-stage"></div><div class="sim-readout" aria-live="polite"></div>`;
      const stage = box.querySelector(".sim-svg-stage"), readout = box.querySelector(".sim-readout"), postB = box.querySelector(".sim-post");
      const bind = (s, l, cb) => box.querySelector(s).addEventListener("input", (e) => { const v = parseFloat(e.target.value); box.querySelector(l).textContent = v.toFixed(2); cb(v); render(); });
      bind(".rp1", ".vp1", (v) => { pE1 = v; }); bind(".rpa1", ".vpa1", (v) => { pAE1 = v; }); bind(".rpa2", ".vpa2", (v) => { pAE2 = v; });
      function render() {
        const pE2 = 1 - pE1, pA = pE1 * pAE1 + pE2 * pAE2, post = (pE1 * pAE1) / pA;
        const vw = 680, vh = 270;
        const svg = svgEl("svg", { viewBox: `0 0 ${vw} ${vh}`, role: "img" });
        // Tree nodes: Root (70,135) -> E1 (250,70), E2 (250,200) -> A|E1 (510,45), A'|E1 (510,95), A|E2 (510,175), A'|E2 (510,225)
        const links = [
          [[70,135], [250,70], "var(--teal)", `P(E₁)=${pE1.toFixed(2)}`],
          [[70,135], [250,200], "var(--plum)", `P(E₂)=${pE2.toFixed(2)}`],
          [[250,70], [510,45], "var(--teal)", `P(A|E₁)=${pAE1.toFixed(2)} → Hit ${(pE1*pAE1).toFixed(3)}`],
          [[250,70], [510,95], "var(--muted)", `P(A'|E₁)=${(1-pAE1).toFixed(2)}`],
          [[250,200], [510,175], "var(--rust)", `P(A|E₂)=${pAE2.toFixed(2)} → Hit ${(pE2*pAE2).toFixed(3)}`],
          [[250,200], [510,225], "var(--muted)", `P(A'|E₂)=${(1-pAE2).toFixed(2)}`]
        ];
        links.forEach(([a, b, col, txt]) => {
          svg.appendChild(svgEl("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: col, "stroke-width": col === "var(--muted)" ? 1.2 : 2.2 }));
          svg.appendChild(svgEl("text", { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 - 5, "text-anchor": "middle", fill: col, "font-size": 10.5, "font-weight": 700 }, txt));
        });
        [[70,135,"Root"], [250,70,"E₁"], [250,200,"E₂"]].forEach(([cx, cy, t]) => {
          svg.appendChild(svgEl("circle", { cx, cy, r: 15, fill: "var(--card)", stroke: "var(--ink)", "stroke-width": 1.6 }));
          svg.appendChild(svgEl("text", { x: cx, y: cy + 4, "text-anchor": "middle", fill: "var(--ink)", "font-size": 11.5, "font-weight": 700 }, t));
        });
        svg.appendChild(svgEl("text", { x: 670, y: 262, "text-anchor": "end", class: "sn-watermark" }, "shorveernotes.website"));
        postB.textContent = `Posterior P(E₁|A) = ${(post * 100).toFixed(1)}%`;
        readout.innerHTML = `<strong>Total Prob P(A):</strong> <code>${pA.toFixed(4)}</code> &nbsp;|&nbsp; <strong>Bayes Posterior P(E₁|A) = (P(E₁)P(A|E₁)) / P(A) = ${post.toFixed(4)} (${(post * 100).toFixed(1)}%)</strong>.`;
        stage.innerHTML = ""; stage.appendChild(svg);
      }
      render();
    };

    containers.forEach((box) => {
      const kind = box.dataset.simType;
      if (kind === "horizontal-line-test") mountHorizontalLineSim(box);
      else if (kind === "bijection-explorer") mountBijectionExplorer(box);
      else if (kind === "inv-trig-explorer") mountInvTrigSim(box);
      else if (kind === "matrix-transform") mountMatrixSim(box);
      else if (kind === "determinant-area") mountDetAreaSim(box);
      else if (kind === "continuity-secant") mountContinuitySecantSim(box);
      else if (kind === "tangent-maxima") mountTangentMaximaSim(box);
      else if (kind === "riemann-integral") mountRiemannSim(box);
      else if (kind === "area-between-curves") mountAreaCurvesSim(box);
      else if (kind === "slope-field-de") mountSlopeFieldSim(box);
      else if (kind === "vector-2d-ops") mountVector2DSim(box);
      else if (kind === "3d-lines-view") mount3DLinesSim(box);
      else if (kind === "lpp-iso-profit") mountLPPSim(box);
      else if (kind === "bayes-tree-sim") mountBayesTreeSim(box);
    });
  }

  function initMcqQuiz() {
    const dataEl = document.getElementById("mcq-data");
    const body = document.getElementById("mcq-body");
    const timerEl = document.getElementById("mcq-timer");
    const startBtn = document.getElementById("mcq-start");
    const modal = document.getElementById("mcq-modal");
    const mBody = document.getElementById("mcq-modal-body");
    if (!dataEl || !body || !timerEl || !startBtn || !modal || !mBody) return;

    let data = [];
    try {
      data = JSON.parse(dataEl.textContent);
    } catch {
      body.innerHTML = '<p class="empty-result">Quiz data could not be loaded.</p>';
      return;
    }

    const totalMinutes = Number(body.dataset.minutes || timerEl.dataset.minutes || 15);
    const TOTAL = totalMinutes * 60;
    let left = TOTAL;
    let iv = null;
    let done = false;

    const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
    const typeset = (el) => {
      if (window.MathJax && MathJax.typesetPromise) {
        MathJax.typesetPromise([el]).catch(() => {});
      }
    };

    function buildQuiz() {
      body.innerHTML = "";
      done = false;
      data.forEach((it, i) => {
        const card = document.createElement("div");
        card.className = "mcq-q";
        const p = document.createElement("p");
        p.innerHTML = `<strong>Q${i + 1}.</strong> ${it.q}`;
        card.appendChild(p);

        it.options.forEach((optText, j) => {
          const label = document.createElement("label");
          label.className = "mcq-opt";
          const radio = document.createElement("input");
          radio.type = "radio";
          radio.name = `q${i}`;
          radio.value = String(j);
          const span = document.createElement("span");
          span.innerHTML = optText;
          label.appendChild(radio);
          label.appendChild(span);
          card.appendChild(label);
        });
        body.appendChild(card);
      });

      const actions = document.createElement("div");
      actions.style.cssText = "display:flex;gap:12px;flex-wrap:wrap;margin-top:20px;";
      const sub = document.createElement("button");
      sub.className = "btn btn-dark";
      sub.type = "button";
      sub.textContent = "Submit answers";
      sub.addEventListener("click", finishQuiz);
      actions.appendChild(sub);
      body.appendChild(actions);
      typeset(body);
    }

    function finishQuiz() {
      if (done) return;
      done = true;
      clearInterval(iv);
      let right = 0;
      let wrong = 0;
      let out = "";

      data.forEach((it, i) => {
        const sel = body.querySelector(`input[name="q${i}"]:checked`);
        const ok = Boolean(sel) && Number(sel.value) === it.answer;
        if (ok) right++;
        else wrong++;

        out += `<div class="mcq-exp ${ok ? "ok" : "no"}">` +
          `<strong>Q${i + 1}.</strong> ` +
          (ok ? "Correct." : `Correct answer: ${it.options[it.answer]}.`) +
          ` ${it.explain || ""}</div>`;
      });

      body.querySelectorAll("input[type='radio']").forEach((el) => { el.disabled = true; });
      const total = data.length;
      const pct = total ? Math.round((right / total) * 100) : 0;

      mBody.innerHTML =
        `<h2>Your Score</h2>` +
        `<div class="mcq-stats">` +
          `<div class="mcq-stat"><b>${right} / ${total}</b><small>Marks</small></div>` +
          `<div class="mcq-stat"><b>${pct}%</b><small>Percentage</small></div>` +
          `<div class="mcq-stat"><b>${right}</b><small>Right</small></div>` +
          `<div class="mcq-stat"><b>${wrong}</b><small>Wrong / skipped</small></div>` +
        `</div>` +
        out +
        `<div style="display:flex;justify-content:center;gap:12px;margin-top:20px;flex-wrap:wrap">` +
          `<button class="btn btn-light" id="mcq-retry" type="button">Retake Test</button>` +
          `<button class="btn btn-dark" id="mcq-close" type="button">Close</button>` +
        `</div>`;

      modal.classList.add("open");
      document.getElementById("mcq-close").addEventListener("click", () => modal.classList.remove("open"));
      document.getElementById("mcq-retry").addEventListener("click", () => {
        modal.classList.remove("open");
        startTest();
      });
      typeset(mBody);
    }

    function startTest() {
      buildQuiz();
      left = TOTAL;
      timerEl.textContent = fmt(left);
      startBtn.textContent = "Restart Test";
      clearInterval(iv);
      iv = setInterval(() => {
        left--;
        timerEl.textContent = fmt(Math.max(0, left));
        if (left <= 0) {
          timerEl.textContent = "00:00";
          finishQuiz();
        }
      }, 1000);
    }

    startBtn.addEventListener("click", startTest);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) modal.classList.remove("open");
    });
  }

  function initShorveerGuide(loadSearchIndex, ensureSearchIndex, scoreEntry, normStr, escHtml, toUrl, subjectLabel) {
    if (!document.body || document.getElementById("snAiFab")) return;

    const SHORVEER_AI_ENDPOINT = "https://shorveer-ai-api.jatinsharmasamchana.workers.dev";
    const SUPPORT_EMAIL = "support.shorveernotes@gmail.com";
    const LOGO_SVG = '<svg viewBox="0 0 64 64" fill="none"><path d="M44 20c-2.5-3.5-7-5-12-5-9 0-14 5.5-14 11.5 0 8 7.5 10 14 12 6.5 2 10 3.5 10 7.5 0 5-5 8-11 8-6.5 0-11-3-13.5-7.5l-4 4.5C17 56 23 60 31 60c11 0 18-6.5 18-15 0-9-8-11.5-14.5-13.5-6-2-9.5-3-9.5-6.5 0-4 4-6 9.5-6 4.5 0 8 1.5 10.5 4.5L44 20z" fill="#e8b64c"/></svg>';

    const fab = document.createElement("button");
    fab.id = "snAiFab";
    fab.type = "button";
    fab.className = "sn-ai-fab";
    fab.setAttribute("aria-label", "Open Shorveer AI Tutor");
    fab.innerHTML = `<span class="sn-ai-fab-logo" aria-hidden="true">${LOGO_SVG}</span><span>Shorveer AI</span>`;
    document.body.appendChild(fab);

    let drawer = null;
    let msgsEl = null;
    let inputEl = null;
    let busy = false;

    const FILLERS = new Set([
      "chahiye", "dikhao", "batao", "kholo", "de", "do", "ka", "ke", "ki", "ko",
      "me", "mein", "se", "hai", "hain", "please", "pls", "give", "show", "open",
      "find", "for", "tell", "about", "the", "of", "and", "in", "on", "to", "a",
      "class", "12", "chapter", "ch", "poem", "part", "mujhe", "karo", "want", "need",
      "what", "who", "whom", "whose", "which", "where", "when", "is", "are", "was",
      "were", "did", "does", "explain", "samjhao", "kaise", "why", "how"
    ]);

    const SUBJECT_SIGNALS = {
      english: new Set(["english", "flamingo", "vistas", "poem", "poet", "poetry", "author", "narrator", "prose", "writing", "notice", "letter", "invitation", "report", "article", "hamel", "franz", "saheb", "mukesh", "douglas", "rattrap", "edla", "gandhi", "champaran", "sophie", "sadao", "hana", "lamb", "derry", "charley", "tigers", "bama", "zitkala", "keats", "neruda", "frost", "das"]),
      physics: new Set(["physics", "gauss", "coulomb", "capacitance", "capacitor", "kirchhoff", "wheatstone", "ampere", "biot", "savart", "faraday", "lenz", "inductance", "impedance", "lcr", "transformer", "snell", "lens", "prism", "telescope", "microscope", "huygens", "interference", "diffraction", "photoelectric", "bohr", "rutherford", "nuclei", "binding", "semiconductor", "diode", "rectifier", "ohm", "drift", "emf"]),
      chemistry: new Set(["chemistry", "raoult", "henry", "molality", "molarity", "colligative", "osmotic", "nernst", "kohlrausch", "electrolysis", "arrhenius", "order", "activation", "lanthanoid", "actinoid", "werner", "ligand", "coordination", "haloalkane", "haloarene", "sn1", "sn2", "alcohol", "phenol", "ether", "aldehyde", "ketone", "cannizzaro", "aldol", "amine", "diazonium", "biomolecule", "glucose", "protein"]),
      mathematics: new Set(["math", "maths", "mathematics", "relation", "function", "reflexive", "symmetric", "transitive", "inverse", "trigonometric", "matrix", "matrices", "determinant", "adjoint", "continuity", "differentiable", "derivative", "integral", "integrals", "integration", "differential", "vector", "vectors", "dot", "cross", "3d", "plane", "linear", "programming", "lpp", "bayes", "probability", "variance"]),
      site: new Set(["cookie", "cookies", "privacy", "theme", "bug", "error", "broken", "issue", "report", "contact", "email", "support", "help", "about", "feedback", "exam", "syllabus"])
    };

    const INTENT_RULES = [
      { type: "Timed MCQs", words: ["mcq", "mcqs", "quiz", "test", "practice", "objective"] },
      { type: "Q&A / PYQs", words: ["qa", "question", "questions", "pyq", "pyqs", "answer", "answers", "important", "imp", "extract", "extracts"] },
      { type: "Word Meanings", words: ["meaning", "meanings", "glossary", "word", "words", "hindi", "vocab", "vocabulary", "arth"] },
      { type: "Short Notes", words: ["short", "quick", "revision", "recap", "summary", "oneshot"] },
      { type: "Long Notes", words: ["long", "detail", "detailed", "full", "notes", "note", "explanation"] },
      { type: "Numericals", words: ["numerical", "numericals", "problem", "problems", "solve", "solved"] },
      { type: "Visual Maps", words: ["visual", "map", "maps", "diagram", "mindmap"] }
    ];

    function detectSubjectHypothesis(tokens) {
      const counts = { english: 0, physics: 0, chemistry: 0, mathematics: 0, site: 0 };
      for (const t of tokens) {
        for (const [subj, set] of Object.entries(SUBJECT_SIGNALS)) {
          if (set.has(t)) counts[subj] += 1;
        }
      }
      let best = null;
      let bestScore = 0;
      for (const [subj, c] of Object.entries(counts)) {
        if (c > bestScore) { best = subj; bestScore = c; }
      }
      return best;
    }

    function explainMatch(entry, queryPhrase, tokens) {
      const reasons = [];
      const matchTok = (s) => s && (s.includes(queryPhrase) || tokens.some((t) => t.length >= 3 && s.includes(t)));
      if (matchTok(entry.nEntities)) reasons.push("character/author/concept entity");
      if (matchTok(entry.nFormulas)) reasons.push("formula or key term");
      if (matchTok(entry.nHeadings)) reasons.push("section heading");
      if (matchTok(entry.nExcerpt)) reasons.push("page content");
      if (!reasons.length && (matchTok(entry.nChapter) || matchTok(entry.nTitle))) reasons.push("chapter title");
      return reasons.slice(0, 2).join(" & ") || "topic keywords";
    }

    function routeQuery(rawQuery) {
      const nq = normStr(rawQuery);
      if (!nq || /^(hi|hello|hey|help|namaste|start|hii+)$/.test(nq)) {
        return { kind: "greeting", items: [], isHelp: false };
      }

      const rawTokens = nq.split(" ").filter(Boolean);
      let targetType = null;
      let formulaBoost = false;
      const contentTokens = [];

      for (const t of rawTokens) {
        if (["formula", "formulas", "equation", "equations"].includes(t)) {
          formulaBoost = true;
          continue;
        }
        const matchedIntent = INTENT_RULES.find((r) => r.words.includes(t));
        if (matchedIntent) {
          targetType = matchedIntent.type;
          continue;
        }
        if (!FILLERS.has(t)) contentTokens.push(t);
      }

      if (!contentTokens.length && !targetType && !formulaBoost) {
        return { kind: "greeting", items: [], isHelp: false };
      }

      const isHelp = rawTokens.some((t) => ["bug", "broken", "issue", "report", "feedback", "support", "contact", "error"].includes(t));
      const hypothesizedSubject = detectSubjectHypothesis(rawTokens);
      const list = loadSearchIndex();
      const queryPhrase = contentTokens.join(" ") || nq;
      const tokens = contentTokens.length ? contentTokens : rawTokens;

      // Stage 2: Deep content & entity scan across entire site
      const scored = list
        .map((entry) => {
          let base = scoreEntry(entry, queryPhrase, tokens);
          if (base <= 0 && !targetType) return { entry, base: 0, s: 0 };
          let s = base;
          if (targetType && entry.resource_type === targetType) s += 75;
          if (formulaBoost && (entry.resource_type === "Short Notes" || entry.resource_type === "Long Notes" || entry.pageType === "formula")) s += 35;
          if (!targetType && entry.resource_type === "Subject Hub" && contentTokens.length <= 2) s += 20;
          if (hypothesizedSubject && entry.subject === hypothesizedSubject && base > 0) s += 22;
          return { entry, base, s };
        })
        .filter((x) => x.s > 0)
        .sort((a, b) => b.s - a.s);

      // Stage 3: Check if hypothesized subject had strong matches; if not, note cross-subject fallback
      const subjBest = hypothesizedSubject ? scored.find((x) => x.entry.subject === hypothesizedSubject && x.base >= 35) : null;
      const top = scored.slice(0, 5);
      const crossSubjectFallback = Boolean(hypothesizedSubject && !subjBest && top.length > 0 && top[0].entry.subject !== hypothesizedSubject);

      const items = top.map((x) => ({
        ...x.entry,
        matchReason: explainMatch(x.entry, queryPhrase, tokens)
      }));

      return items.length
        ? {
            kind: "results",
            items,
            intent: targetType,
            hypothesizedSubject,
            crossSubjectFallback,
            isHelp
          }
        : { kind: "no_match", items: [], hypothesizedSubject, crossSubjectFallback: false, isHelp };
    }

    function formatAiText(raw) {
      const safe = escHtml(raw);
      const lines = safe.split(/\r?\n/);
      let out = "";
      let inList = false;
      const renderLinks = (str) => str.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, rawHref) => {
        const href = rawHref.replace(/&amp;/g, "&");
        if (/^https?:\/\//i.test(href)) {
          return `<a href="${escHtml(href)}" target="_blank" rel="noopener noreferrer" style="color:#DFB348;text-decoration:underline;font-weight:600;">${label}</a>`;
        }
        if (/^(?:javascript|data|vbscript):/i.test(href)) return label;
        const cleanRel = href.replace(/^\/+/, "");
        return `<a href="${toUrl(cleanRel)}" style="color:#DFB348;text-decoration:underline;font-weight:600;">${label}</a>`;
      });
      for (const line of lines) {
        const trimmed = line.trim();
        const bullet = trimmed.match(/^[-*•]\s+(.*)$/) || trimmed.match(/^\d+\.\s+(.*)$/);
        const formatted = renderLinks(
          (bullet ? bullet[1] : trimmed)
            .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
            .replace(/`([^`]+)`/g, "<code>$1</code>")
        );
        if (bullet) {
          if (!inList) { out += "<ul>"; inList = true; }
          out += `<li>${formatted}</li>`;
        } else {
          if (inList) { out += "</ul>"; inList = false; }
          if (formatted) out += `<p>${formatted}</p>`;
        }
      }
      if (inList) out += "</ul>";
      return out || `<p>${safe}</p>`;
    }

    function renderCards(items) {
      if (!items || !items.length) return "";
      return '<div class="sn-ai-cards">' + items.map((item) => (
        `<a class="sn-ai-card" href="${toUrl(item.url)}">` +
          `<div class="sn-ai-card-meta">` +
            (item.subject ? `<span class="sn-search-badge">${escHtml(subjectLabel(item.subject))}</span>` : "") +
            (item.resource_type ? `<span class="sn-search-pill">${escHtml(item.resource_type)}</span>` : "") +
          `</div>` +
          `<strong>${escHtml(item.title)}</strong>` +
          (item.matchReason ? `<small style="display:block;color:#94a3b8;font-size:11.5px;margin:2px 0 4px;">Matched in ${escHtml(item.matchReason)}</small>` : "") +
          `<span class="sn-ai-card-go">Open Page →</span>` +
        `</a>`
      )).join("") + '</div>';
    }

    function appendMsg(role, html) {
      const div = document.createElement("div");
      div.className = "sn-ai-msg " + role;
      div.innerHTML = html;
      msgsEl.appendChild(div);
      msgsEl.scrollTop = msgsEl.scrollHeight;
      return div;
    }

    function showWelcome() {
      msgsEl.innerHTML = "";
      appendMsg(
        "bot",
        '<p>Hi! I\'m <strong>Shorveer AI Tutor</strong>. Ask any Class 12 doubt, formula, or chapter in English or Hinglish—I\'ll explain it clearly and link the exact notes.</p>' +
        '<div class="sn-ai-chips">' +
          '<button type="button" class="sn-ai-chip" data-q="English Core Hub">English Chapters</button>' +
          '<button type="button" class="sn-ai-chip" data-q="Chemistry Notes">Chemistry Notes</button>' +
          '<button type="button" class="sn-ai-chip" data-q="Maths Formulas & MCQs">Maths Formulas &amp; MCQs</button>' +
          '<button type="button" class="sn-ai-chip" data-q="Physics Hub">Physics Chapters</button>' +
        '</div>'
      );
      msgsEl.querySelectorAll(".sn-ai-chip").forEach((chip) => {
        chip.addEventListener("click", () => handleQuery(chip.getAttribute("data-q")));
      });
    }

    async function handleQuery(text) {
      const q = String(text || "").trim();
      if (!q || busy) return;
      appendMsg("user", escHtml(q));

      busy = true;
      const typingEl = appendMsg("bot", '<div class="sn-ai-typing" aria-label="Shorveer AI is typing"><span></span><span></span><span></span></div>');

      await ensureSearchIndex();
      const res = routeQuery(q);
      if (res.kind === "greeting") {
        busy = false;
        typingEl.innerHTML =
          '<p>Ask me any Class 12 topic, character, formula, or chapter (e.g., <em>"who is M. Hamel"</em>, <em>"Nernst equation"</em>, or <em>"rattrap mcq"</em>), or jump to a subject hub:</p>' +
          '<div class="sn-ai-cards">' +
            `<a class="sn-ai-card" href="${toUrl("chemistry/index.html")}"><strong>Chemistry Hub</strong><span class="sn-ai-card-go">Open Page →</span></a>` +
            `<a class="sn-ai-card" href="${toUrl("physics/index.html")}"><strong>Physics Hub</strong><span class="sn-ai-card-go">Open Page →</span></a>` +
            `<a class="sn-ai-card" href="${toUrl("mathematics/index.html")}"><strong>Mathematics Hub</strong><span class="sn-ai-card-go">Open Page →</span></a>` +
            `<a class="sn-ai-card" href="${toUrl("english/index.html")}"><strong>English Core Hub</strong><span class="sn-ai-card-go">Open Page →</span></a>` +
          '</div>';
        msgsEl.scrollTop = msgsEl.scrollHeight;
        return;
      }

      if (res.isHelp) {
        busy = false;
        typingEl.innerHTML =
          `<p>Need help or want to report a broken link, typo, or site issue? Use our <a href="${toUrl("ai-support.html")}" style="color:#DFB348;text-decoration:underline;font-weight:600;">AI Support &amp; Feedback</a> page or email <a href="mailto:${SUPPORT_EMAIL}" style="color:#DFB348;text-decoration:underline;font-weight:600;">${SUPPORT_EMAIL}</a>.</p>` +
          renderCards(res.items.slice(0, 3));
        msgsEl.scrollTop = msgsEl.scrollHeight;
        return;
      }

      const siteContext = res.items.slice(0, 3).map((item) => ({
        title: item.title,
        subject: item.subject,
        chapter: item.chapter,
        pageType: item.pageType,
        resource_type: item.resource_type,
        url: item.url,
        description: item.description,
        entities: (item.entities || []).slice(0, 10),
        formulasAndTerms: (item.formulasAndTerms || []).slice(0, 8),
        contentExcerpt: String(item.contentExcerpt || "").slice(0, 320),
        matchReason: item.matchReason || ""
      }));

      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 14000);
        const resp = await fetch(SHORVEER_AI_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: q,
            siteContext,
            matchingMeta: {
              hypothesizedSubject: res.hypothesizedSubject || null,
              crossSubjectFallback: Boolean(res.crossSubjectFallback)
            }
          }),
          signal: ctrl.signal
        });
        clearTimeout(timer);
        if (!resp.ok) {
          const errBody = await resp.text().catch(() => "");
          throw new Error("Worker HTTP " + resp.status + (errBody ? ": " + errBody.slice(0, 180) : ""));
        }
        const data = await resp.json();
        if (data && data.error) {
          console.warn("Shorveer AI Worker returned error:", data.error);
        }
        const replyText = data.reply || data.answer || data.response || data.message || "";
        const linkItems = Array.isArray(data.links) && data.links.length ? data.links.slice(0, 3) : res.items.slice(0, 3);
        const fallbackBanner = res.crossSubjectFallback && linkItems.length
          ? `<p style="font-size:12.5px;color:#DFB348;">Matched across <strong>${escHtml(subjectLabel(linkItems[0].subject))}</strong> (${escHtml(linkItems[0].matchReason || "content match")}):</p>`
          : "";
        typingEl.innerHTML = fallbackBanner + (replyText ? formatAiText(replyText) : "<p>Here are the best matching study pages:</p>") + renderCards(linkItems);
      } catch (err) {
        console.warn("Shorveer AI Worker error:", err);
        const top3 = res.items.slice(0, 3);
        if (top3.length) {
          const first = top3[0];
          const whereWhy = `Found in <strong>${escHtml(subjectLabel(first.subject))}</strong> → <em>${escHtml(first.chapter || first.title)}</em> (matched in ${escHtml(first.matchReason || "page content")}).`;
          typingEl.innerHTML =
            `<p>Could not reach the live AI server right now, so here is the exact content match: ${whereWhy}</p>` +
            renderCards(top3);
        } else {
          typingEl.innerHTML = `<p>Could not reach the live AI server right now and no exact page matched. Please try another term or visit <a href="${toUrl("ai-support.html")}" style="color:#DFB348;font-weight:600;">AI Support</a> (<a href="mailto:${SUPPORT_EMAIL}" style="color:#DFB348;">${SUPPORT_EMAIL}</a>).</p>`;
        }
      } finally {
        busy = false;
        msgsEl.scrollTop = msgsEl.scrollHeight;
      }
    }

    function buildDrawer() {
      drawer = document.createElement("section");
      drawer.id = "snAiDrawer";
      drawer.className = "sn-ai-drawer";
      drawer.setAttribute("aria-label", "Shorveer AI Tutor");
      drawer.innerHTML =
        '<div class="sn-ai-head">' +
          '<div class="sn-ai-title">' +
            `<span class="sn-ai-head-logo" aria-hidden="true">${LOGO_SVG}</span>` +
            '<div>' +
              '<div class="sn-ai-title-row"><span>Shorveer AI Tutor</span><span class="sn-ai-live-dot" title="Online"></span></div>' +
              '<small>Class 12 CBSE Assistant</small>' +
            '</div>' +
          '</div>' +
          '<div class="sn-ai-head-actions">' +
            '<button type="button" class="sn-ai-clear" title="Clear chat">Clear</button>' +
            '<button type="button" class="sn-ai-close" aria-label="Close Shorveer AI Tutor">✕</button>' +
          '</div>' +
        '</div>' +
        '<div class="sn-ai-canvas">' +
          `<div class="sn-ai-wm" aria-hidden="true">${LOGO_SVG}<span>shorveernotes.website</span></div>` +
          '<div class="sn-ai-msgs" id="snAiMsgs"></div>' +
        '</div>' +
        '<form class="sn-ai-form" id="snAiForm">' +
          '<input id="snAiInput" type="text" placeholder="Ask a Class 12 doubt or chapter..." autocomplete="off">' +
          '<button type="submit" class="sn-ai-send">Send</button>' +
        '</form>' +
        '<div class="sn-ai-disclaimer">' +
          'Shorveer AI is a small model and can make mistakes — double-check important answers.<br>' +
          `<a href="${toUrl("ai-support.html")}">Report issue / Send screenshot →</a>` +
        '</div>';
      document.body.appendChild(drawer);

      msgsEl = drawer.querySelector("#snAiMsgs");
      inputEl = drawer.querySelector("#snAiInput");
      showWelcome();

      drawer.querySelector(".sn-ai-clear").addEventListener("click", showWelcome);
      drawer.querySelector(".sn-ai-close").addEventListener("click", () => {
        drawer.classList.remove("open");
      });
      drawer.querySelector("#snAiForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const val = inputEl.value;
        inputEl.value = "";
        handleQuery(val);
      });
    }

    fab.addEventListener("click", () => {
      if (!drawer) buildDrawer();
      const willOpen = !drawer.classList.contains("open");
      drawer.classList.toggle("open", willOpen);
      if (willOpen) {
        ensureSearchIndex();
        if (inputEl) setTimeout(() => inputEl.focus(), 40);
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initApp);
  } else {
    initApp();
  }
})();
