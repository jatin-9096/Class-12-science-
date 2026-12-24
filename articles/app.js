(function () {
  "use strict";

  var prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 1. Mobile navigation drawer with focus return and Escape close
  var menuBtn = document.getElementById("menuToggle");
  var closeBtn = document.getElementById("drawerClose");
  var drawer = document.getElementById("mobileDrawer");

  function openDrawer() {
    if (!drawer) return;
    drawer.classList.add("is-open");
    drawer.setAttribute("aria-hidden", "false");
    if (menuBtn) menuBtn.setAttribute("aria-expanded", "true");
    if (closeBtn) closeBtn.focus();
  }

  function closeDrawer() {
    if (!drawer) return;
    drawer.classList.remove("is-open");
    drawer.setAttribute("aria-hidden", "true");
    if (menuBtn) {
      menuBtn.setAttribute("aria-expanded", "false");
      menuBtn.focus();
    }
  }

  if (menuBtn) menuBtn.addEventListener("click", openDrawer);
  if (closeBtn) closeBtn.addEventListener("click", closeDrawer);
  if (drawer) {
    drawer.addEventListener("click", function (e) {
      if (e.target === drawer || e.target.tagName === "A") closeDrawer();
    });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && drawer && drawer.classList.contains("is-open")) {
      closeDrawer();
    }
  });

  // 2. Reading progress bar (transform: scaleX only)
  var progressBar = document.getElementById("readProgressBar");
  function updateProgress() {
    if (!progressBar) return;
    var scrollTop = window.scrollY || document.documentElement.scrollTop;
    var docHeight = document.documentElement.scrollHeight - window.innerHeight;
    var ratio = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;
    progressBar.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
  }
  window.addEventListener("scroll", updateProgress, { passive: true });
  updateProgress();

  // 3. Category filter for guide index cards
  var filterBtns = document.querySelectorAll(".filter-btn");
  var guideCards = document.querySelectorAll(".guide-card");
  var filterStatus = document.getElementById("filterStatus");

  filterBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var cat = btn.getAttribute("data-filter") || "all";
      filterBtns.forEach(function (b) {
        b.setAttribute("aria-pressed", b === btn ? "true" : "false");
      });
      var shown = 0;
      guideCards.forEach(function (card) {
        var cardCat = card.getAttribute("data-category") || "";
        var match = cat === "all" || cardCat === cat;
        card.hidden = !match;
        if (match) shown += 1;
      });
      if (filterStatus) {
        filterStatus.textContent = "Showing " + shown + " guide" + (shown === 1 ? "" : "s");
      }
    });
  });

  // 4. Copy article link buttons
  document.querySelectorAll("[data-copy-hash]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var hash = btn.getAttribute("data-copy-hash") || "";
      var url = window.location.origin + window.location.pathname + hash;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () {
          var prev = btn.textContent;
          btn.textContent = "Copied link";
          setTimeout(function () { btn.textContent = prev; }, 1600);
        });
      }
    });
  });

  // 5. Scroll reveal (15% threshold) & active TOC highlight
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !prefersReduced) {
    var revObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revObs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    reveals.forEach(function (el) { revObs.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-visible"); });
  }

  var tocLinks = document.querySelectorAll(".toc-list a");
  var articles = document.querySelectorAll(".article-entry");
  if ("IntersectionObserver" in window && articles.length && tocLinks.length) {
    var tocObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var id = "#" + entry.target.id;
          tocLinks.forEach(function (a) {
            a.classList.toggle("is-active", a.getAttribute("href") === id);
          });
        }
      });
    }, { rootMargin: "-25% 0px -60% 0px" });
    articles.forEach(function (a) { tocObs.observe(a); });
  }

  // 6. Lightweight particle hero canvas (pauses offscreen or when tab hidden)
  var canvas = document.getElementById("heroParticles");
  var heroSection = document.querySelector(".hero");
  if (canvas && heroSection && !prefersReduced) {
    var ctx = canvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = 0;
    var h = 0;
    var particles = [];
    var rafId = null;
    var heroVisible = true;
    var pointer = { x: -999, y: -999 };

    function resizeCanvas() {
      var rect = heroSection.getBoundingClientRect();
      w = Math.max(320, Math.floor(rect.width));
      h = Math.max(320, Math.floor(rect.height));
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = w < 640 ? 28 : 56;
      particles = [];
      for (var i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.35,
          vy: (Math.random() - 0.5) * 0.35,
          r: Math.random() * 1.8 + 0.8
        });
      }
    }

    function tick() {
      if (!heroVisible || document.hidden) {
        rafId = null;
        return;
      }
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;

        var dx = pointer.x - p.x;
        var dy = pointer.y - p.y;
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 130 && dist > 1) {
          p.x -= (dx / dist) * 0.45;
          p.y -= (dy / dist) * 0.45;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = i % 5 === 0 ? "rgba(198,255,61,0.75)" : "rgba(201,205,210,0.42)";
        ctx.fill();
      }
      rafId = requestAnimationFrame(tick);
    }

    heroSection.addEventListener("pointermove", function (e) {
      var rect = heroSection.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
    });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        heroVisible = entries[0].isIntersecting;
        if (heroVisible && !rafId) tick();
      }, { threshold: 0.05 }).observe(heroSection);
    }

    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && heroVisible && !rafId) tick();
    });

    window.addEventListener("resize", resizeCanvas);
    resizeCanvas();
    tick();
  }

  // 7. Topic Request Form validation + local confirmation state
  var form = document.getElementById("topicRequestForm");
  if (form) {
    var nameInput = document.getElementById("reqName");
    var topicInput = document.getElementById("reqTopic");
    var detailsInput = document.getElementById("reqDetails");
    var statusEl = document.getElementById("formStatus");

    function setErr(input, errId, msg) {
      var errEl = document.getElementById(errId);
      if (input) input.setAttribute("aria-invalid", msg ? "true" : "false");
      if (errEl) errEl.textContent = msg;
      return !msg;
    }

    function validateAll() {
      var okName = setErr(nameInput, "errName", nameInput.value.trim().length >= 2 ? "" : "Enter your name (at least 2 characters).");
      var okTopic = setErr(topicInput, "errTopic", topicInput.value.trim().length >= 4 ? "" : "Enter the chapter or exam topic you want.");
      var okDetails = setErr(detailsInput, "errDetails", detailsInput.value.trim().length >= 10 ? "" : "Add a short note (at least 10 characters).");
      return okName && okTopic && okDetails;
    }

    [nameInput, topicInput, detailsInput].forEach(function (inp) {
      if (inp) inp.addEventListener("blur", validateAll);
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validateAll()) {
        var firstBad = form.querySelector('[aria-invalid="true"]');
        if (firstBad) firstBad.focus();
        return;
      }
      statusEl.textContent = "Saved! Your guide request has been queued for Shorveer Notes.";
      form.reset();
      [nameInput, topicInput, detailsInput].forEach(function (inp) {
        if (inp) inp.setAttribute("aria-invalid", "false");
      });
    });
  }
})();
