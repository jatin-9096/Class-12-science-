/**
 * Shorveer Notes — Chapter-Adaptive 3D Living Background Engine
 * Lightweight HTML5 Canvas wireframe & particle renderer.
 * Adapts to active subject, chapter topic, 9 color themes, and 3D Motion toggle.
 */
(function () {
  "use strict";

  const MOTION_KEY = "shorveer-3d-motion";
  const reduceMotionMQ = window.matchMedia("(prefers-reduced-motion: reduce)");

  function getMotionPref() {
    if (reduceMotionMQ.matches) return "off";
    try {
      const saved = localStorage.getItem(MOTION_KEY);
      if (saved === "off" || saved === "on") return saved;
    } catch {}
    return "on";
  }

  let canvas = null;
  let ctx = null;
  let rafId = null;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let mouseX = 0;
  let mouseY = 0;
  let targetMouseX = 0;
  let targetMouseY = 0;
  let running = false;
  let palette = {};
  let scene = { subject: "general", mode: "particles" };
  let startTime = performance.now();

  function parseThemePalette() {
    const cs = getComputedStyle(document.documentElement);
    const get = (v, fb) => (cs.getPropertyValue(v) || "").trim() || fb;
    palette = {
      ink: get("--ink", "#1c1c1a"),
      muted: get("--muted", "#6b6858"),
      gold: get("--gold", "#e8b64c"),
      goldDark: get("--gold-dark", "#a67823"),
      rust: get("--rust", "#bf5a3c"),
      teal: get("--teal", "#2a7d7a"),
      plum: get("--plum", "#7a4b8a"),
      paper: get("--paper", "#fdfaf3"),
      isDark: isDarkColor(get("--paper", "#fdfaf3"))
    };
  }

  function isDarkColor(hex) {
    const m = hex.match(/^#([0-9a-f]{6})$/i);
    if (!m) return false;
    const n = parseInt(m[1], 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    return (0.299 * r + 0.587 * g + 0.114 * b) < 128;
  }

  function withAlpha(color, alpha) {
    if (color.startsWith("#")) {
      let hex = color.slice(1);
      if (hex.length === 3) hex = hex.split("").map(c => c + c).join("");
      const n = parseInt(hex, 16);
      if (!Number.isNaN(n)) {
        return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
      }
    }
    return color;
  }

  function detectScene() {
    const html = document.documentElement;
    const body = document.body;
    const ds = (html.dataset.subject || (body && body.dataset.subject) || "").toLowerCase();
    const dc = (html.dataset.chapter || (body && body.dataset.chapter) || "").toLowerCase();
    const path = (window.location.pathname || "").toLowerCase();
    const title = ((document.title || "") + " " + (document.querySelector("h1")?.textContent || "")).toLowerCase();

    let subject = ds;
    if (!subject) {
      if (path.includes("/physics/")) subject = "physics";
      else if (path.includes("/chemistry/")) subject = "chemistry";
      else if (path.includes("/mathematics/")) subject = "mathematics";
      else if (path.includes("/english/")) subject = "english";
      else subject = "general";
    }

    let mode = "particles";
    if (subject === "physics") {
      const text = `${dc} ${path} ${title}`;
      if (/chapter1\b|chapter2\b|electrostat|coulomb|gauss|capacit|potential/.test(text)) mode = "electrostatics";
      else if (/chapter3\b|current|drift|resist|kirchhoff/.test(text)) mode = "current";
      else if (/chapter4\b|chapter5\b|chapter6\b|chapter7\b|magnet|induct|alternating|moving charges/.test(text)) mode = "magnetism";
      else if (/chapter8\b|chapter9\b|chapter10\b|optic|wave|prism|lens|mirror|electromagnetic wave/.test(text)) mode = "optics";
      else if (/chapter11\b|chapter12\b|chapter13\b|chapter14\b|atom|nucle|dual|photoelectric|semiconductor/.test(text)) mode = "atomic";
      else mode = "electrostatics";
    } else if (subject === "chemistry") {
      const text = `${dc} ${path} ${title}`;
      if (/coordination|d-and-f-block/.test(text)) mode = "coordination";
      else if (/biomolecules/.test(text)) mode = "helix";
      else mode = "molecules";
    } else if (subject === "mathematics") {
      const text = `${dc} ${path} ${title}`;
      if (/relations-and-functions|inverse-trigonometric|probability|chapter1\b|chapter2\b|chapter13\b/.test(text)) mode = "math-mapping";
      else if (/matrices|determinants|vector-algebra|three-dimensional|linear-programming|chapter3\b|chapter4\b|chapter10\b|chapter11\b|chapter12\b/.test(text)) mode = "math-vector";
      else mode = "math3d";
    } else {
      mode = "inkdust";
    }

    scene = { subject, mode };
  }

  // 3D projection helpers
  function rotY(p, a) {
    const c = Math.cos(a), s = Math.sin(a);
    return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
  }
  function rotX(p, a) {
    const c = Math.cos(a), s = Math.sin(a);
    return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c];
  }
  function project(p, cx, cy, scale, fov) {
    const z = p[2] + fov;
    const f = fov / Math.max(80, z);
    return [cx + p[0] * scale * f, cy + p[1] * scale * f, f];
  }

  // Scene state generators
  const isMobile = () => window.innerWidth < 768;
  let items = [];

  function initItems() {
    items = [];
    const mobile = isMobile();
    if (scene.mode === "current") {
      const count = mobile ? 28 : 54;
      for (let i = 0; i < count; i++) {
        items.push({
          x: Math.random(),
          y: 0.22 + Math.random() * 0.56,
          z: (Math.random() - 0.5) * 0.8,
          speed: 0.06 + Math.random() * 0.08,
          phase: Math.random() * Math.PI * 2,
          r: 2 + Math.random() * 2.2
        });
      }
    } else if (scene.mode === "molecules") {
      const count = mobile ? 4 : 7;
      for (let i = 0; i < count; i++) {
        items.push({
          cx: 0.14 + (i / Math.max(1, count - 1)) * 0.72 + (Math.random() - 0.5) * 0.08,
          cy: 0.18 + Math.random() * 0.64,
          radius: (mobile ? 34 : 50) + Math.random() * 28,
          rx: Math.random() * Math.PI,
          ry: Math.random() * Math.PI,
          vrx: (Math.random() - 0.5) * 0.28,
          vry: (Math.random() - 0.5) * 0.35,
          drift: Math.random() * Math.PI * 2
        });
      }
      // Rising ions
      const ionCount = mobile ? 14 : 26;
      for (let i = 0; i < ionCount; i++) {
        items.push({
          ion: true,
          x: Math.random(),
          y: Math.random(),
          vy: 0.015 + Math.random() * 0.025,
          r: 2 + Math.random() * 2.5,
          sign: i % 2 === 0 ? "+" : "−"
        });
      }
    } else if (scene.mode === "inkdust") {
      const count = mobile ? 24 : 48;
      for (let i = 0; i < count; i++) {
        items.push({
          x: Math.random(),
          y: Math.random(),
          z: 0.35 + Math.random() * 0.85,
          vy: -(0.008 + Math.random() * 0.016),
          vx: (Math.random() - 0.5) * 0.006,
          r: 1.5 + Math.random() * 3.2,
          phase: Math.random() * Math.PI * 2
        });
      }
    }
  }

  function renderElectrostatics(t, cx, cy) {
    const baseAlpha = palette.isDark ? 0.24 : 0.18;
    const stroke = withAlpha(palette.rust, baseAlpha);
    const goldStroke = withAlpha(palette.goldDark, baseAlpha * 0.9);
    const sep = Math.min(width, height) * 0.16;

    // 3D rotating field loops between +q and -q
    const loopCount = isMobile() ? 6 : 10;
    for (let i = 0; i < loopCount; i++) {
      const phi = (i / loopCount) * Math.PI * 2 + t * 0.22 + mouseX * 0.5;
      ctx.beginPath();
      ctx.strokeStyle = i % 2 === 0 ? stroke : goldStroke;
      ctx.lineWidth = 1.15;
      for (let s = 0; s <= 36; s++) {
        const u = (s / 36) * Math.PI;
        const r = Math.sin(u) * Math.sin(u) * sep * 1.45;
        const x0 = -sep * 0.72 * Math.cos(u);
        let p = [x0, r * Math.cos(phi), r * Math.sin(phi)];
        p = rotX(p, 0.35 + mouseY * 0.4);
        const [px, py] = project(p, cx, cy, 1, 560);
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // Two glowing dipole poles
    [-sep * 0.72, sep * 0.72].forEach((x0, idx) => {
      let p = rotX([x0, 0, 0], 0.35 + mouseY * 0.4);
      const [px, py, f] = project(p, cx, cy, 1, 560);
      ctx.beginPath();
      ctx.arc(px, py, 6 * f, 0, Math.PI * 2);
      ctx.fillStyle = withAlpha(idx === 0 ? palette.rust : palette.teal, baseAlpha * 1.5);
      ctx.fill();
    });
  }

  function renderCurrent(t, cx, cy) {
    const baseAlpha = palette.isDark ? 0.22 : 0.16;
    const wireH = Math.min(height * 0.42, 220);
    const wireW = width * 0.86;
    const x0 = (width - wireW) * 0.5;

    // 3D cylindrical lattice rings
    ctx.strokeStyle = withAlpha(palette.teal, baseAlpha * 0.65);
    ctx.lineWidth = 1;
    const rings = isMobile() ? 5 : 8;
    for (let i = 0; i <= rings; i++) {
      const rx = x0 + (i / rings) * wireW;
      ctx.beginPath();
      ctx.ellipse(rx, cy + mouseY * 18, 16, wireH * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Drifting electrons
    items.forEach((e) => {
      const px = ((e.x + t * e.speed) % 1) * wireW + x0;
      const py = cy + (e.y - 0.5) * wireH + Math.sin(t * 2.5 + e.phase) * 7 + mouseY * 18;
      ctx.beginPath();
      ctx.arc(px, py, e.r, 0, Math.PI * 2);
      ctx.fillStyle = withAlpha(palette.goldDark, baseAlpha * 1.6);
      ctx.fill();
    });
  }

  function renderMagnetism(t, cx, cy) {
    const baseAlpha = palette.isDark ? 0.22 : 0.17;
    const rMain = Math.min(width, height) * 0.24;
    const rings = isMobile() ? 7 : 12;

    for (let i = 0; i < rings; i++) {
      const theta = (i / rings) * Math.PI * 2 + t * 0.18;
      ctx.beginPath();
      ctx.strokeStyle = i % 2 === 0 ? withAlpha(palette.teal, baseAlpha) : withAlpha(palette.rust, baseAlpha * 0.85);
      ctx.lineWidth = 1.2;
      for (let s = 0; s <= 32; s++) {
        const a = (s / 32) * Math.PI * 2;
        const rr = rMain * 0.42;
        let p = [
          (rMain + rr * Math.cos(a)) * Math.cos(theta),
          rr * Math.sin(a),
          (rMain + rr * Math.cos(a)) * Math.sin(theta)
        ];
        p = rotX(p, 0.52 + mouseY * 0.35);
        p = rotY(p, mouseX * 0.45);
        const [px, py] = project(p, cx, cy, 1, 620);
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  }

  function renderOptics(t, cx, cy) {
    const baseAlpha = palette.isDark ? 0.22 : 0.17;
    const rMax = Math.min(width, height) * 0.38;
    const sources = [
      [cx - rMax * 0.28 + mouseX * 20, cy + mouseY * 16],
      [cx + rMax * 0.28 + mouseX * 20, cy - mouseY * 16]
    ];
    const waveCount = isMobile() ? 5 : 8;

    sources.forEach(([sx, sy], idx) => {
      for (let i = 0; i < waveCount; i++) {
        const phase = ((t * 0.24 + i / waveCount) % 1);
        const rad = phase * rMax * 1.15;
        ctx.beginPath();
        ctx.arc(sx, sy, rad, 0, Math.PI * 2);
        ctx.strokeStyle = withAlpha(idx === 0 ? palette.goldDark : palette.teal, baseAlpha * (1 - phase));
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }
    });

    // Subtle 3D prism outline
    const s = Math.min(width, height) * 0.14;
    const prism = [[-s, s * 0.7, -s * 0.5], [s, s * 0.7, -s * 0.5], [0, -s * 0.85, 0],
                   [-s, s * 0.7, s * 0.5], [s, s * 0.7, s * 0.5], [0, -s * 0.85, 0.4 * s]];
    const proj = prism.map((pt) => {
      let p = rotY(pt, t * 0.2 + mouseX * 0.4);
      p = rotX(p, 0.22 + mouseY * 0.25);
      return project(p, cx, cy, 1, 600);
    });
    const edges = [[0,1],[1,2],[2,0],[3,4],[4,5],[5,3],[0,3],[1,4],[2,5]];
    ctx.strokeStyle = withAlpha(palette.rust, baseAlpha * 0.9);
    ctx.lineWidth = 1.1;
    edges.forEach(([a, b]) => {
      ctx.beginPath();
      ctx.moveTo(proj[a][0], proj[a][1]);
      ctx.lineTo(proj[b][0], proj[b][1]);
      ctx.stroke();
    });
  }

  function renderAtomic(t, cx, cy) {
    const baseAlpha = palette.isDark ? 0.24 : 0.18;
    const r = Math.min(width, height) * 0.24;
    const tilts = [[0.45, 0.2], [-0.45, 0.65], [0.95, -0.3]];

    tilts.forEach(([tx, tz], idx) => {
      ctx.beginPath();
      ctx.strokeStyle = withAlpha(idx === 0 ? palette.goldDark : idx === 1 ? palette.teal : palette.plum, baseAlpha);
      ctx.lineWidth = 1.2;
      let electronPos = null;
      const eAngle = t * (0.9 + idx * 0.25) + idx * 2.1;
      for (let s = 0; s <= 48; s++) {
        const a = (s / 48) * Math.PI * 2;
        let p = [r * Math.cos(a), 0, r * Math.sin(a)];
        p = rotX(p, tx + mouseY * 0.35);
        p = rotY(p, tz + t * 0.15 + mouseX * 0.4);
        const [px, py] = project(p, cx, cy, 1, 620);
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      let ep = [r * Math.cos(eAngle), 0, r * Math.sin(eAngle)];
      ep = rotX(ep, tx + mouseY * 0.35);
      ep = rotY(ep, tz + t * 0.15 + mouseX * 0.4);
      electronPos = project(ep, cx, cy, 1, 620);
      ctx.beginPath();
      ctx.arc(electronPos[0], electronPos[1], 4 * electronPos[2], 0, Math.PI * 2);
      ctx.fillStyle = withAlpha(palette.rust, baseAlpha * 1.8);
      ctx.fill();
    });

    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fillStyle = withAlpha(palette.goldDark, baseAlpha * 1.7);
    ctx.fill();
  }

  function renderMolecules(t) {
    const baseAlpha = palette.isDark ? 0.22 : 0.17;
    items.forEach((it) => {
      if (it.ion) {
        const py = ((it.y - t * it.vy) % 1 + 1) % 1 * height;
        const px = it.x * width + Math.sin(t + it.x * 10) * 14 + mouseX * 16;
        ctx.beginPath();
        ctx.arc(px, py, it.r, 0, Math.PI * 2);
        ctx.fillStyle = withAlpha(it.sign === "+" ? palette.plum : palette.teal, baseAlpha * 1.15);
        ctx.fill();
        return;
      }

      const mcx = it.cx * width + mouseX * 22;
      const mcy = it.cy * height + Math.sin(t * 0.4 + it.drift) * 12 + mouseY * 18;
      const verts = [];
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        let p = [it.radius * Math.cos(a), it.radius * Math.sin(a), 0];
        p = rotX(p, it.rx + t * it.vrx + mouseY * 0.3);
        p = rotY(p, it.ry + t * it.vry + mouseX * 0.35);
        verts.push(project(p, mcx, mcy, 1, 520));
      }

      ctx.beginPath();
      ctx.strokeStyle = withAlpha(palette.plum, baseAlpha);
      ctx.lineWidth = 1.25;
      verts.forEach((v, idx) => {
        if (idx === 0) ctx.moveTo(v[0], v[1]);
        else ctx.lineTo(v[0], v[1]);
      });
      ctx.closePath();
      ctx.stroke();

      // Inner aromatic ring
      ctx.beginPath();
      ctx.strokeStyle = withAlpha(palette.goldDark, baseAlpha * 0.8);
      ctx.lineWidth = 1;
      for (let k = 0; k <= 18; k++) {
        const a = (k / 18) * Math.PI * 2;
        let p = [it.radius * 0.54 * Math.cos(a), it.radius * 0.54 * Math.sin(a), 0];
        p = rotX(p, it.rx + t * it.vrx + mouseY * 0.3);
        p = rotY(p, it.ry + t * it.vry + mouseX * 0.35);
        const [px, py] = project(p, mcx, mcy, 1, 520);
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      verts.forEach((v) => {
        ctx.beginPath();
        ctx.arc(v[0], v[1], 2.4 * v[2], 0, Math.PI * 2);
        ctx.fillStyle = withAlpha(palette.teal, baseAlpha * 1.4);
        ctx.fill();
      });
    });
  }

  function renderCoordination(t, cx, cy) {
    const baseAlpha = palette.isDark ? 0.23 : 0.17;
    const s = Math.min(width, height) * 0.22;
    const oct = [[s,0,0],[-s,0,0],[0,s,0],[0,-s,0],[0,0,s],[0,0,-s]];
    const proj = oct.map((pt) => {
      let p = rotY(pt, t * 0.24 + mouseX * 0.45);
      p = rotX(p, 0.38 + t * 0.12 + mouseY * 0.35);
      return project(p, cx, cy, 1, 640);
    });
    const edges = [[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[4,3],[3,5],[5,2]];
    ctx.strokeStyle = withAlpha(palette.plum, baseAlpha);
    ctx.lineWidth = 1.2;
    edges.forEach(([a, b]) => {
      ctx.beginPath();
      ctx.moveTo(proj[a][0], proj[a][1]);
      ctx.lineTo(proj[b][0], proj[b][1]);
      ctx.stroke();
    });
    proj.forEach((p) => {
      ctx.beginPath();
      ctx.arc(p[0], p[1], 4.2 * p[2], 0, Math.PI * 2);
      ctx.fillStyle = withAlpha(palette.teal, baseAlpha * 1.5);
      ctx.fill();
    });
    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fillStyle = withAlpha(palette.goldDark, baseAlpha * 1.7);
    ctx.fill();
  }

  function renderHelix(t, cx, cy) {
    const baseAlpha = palette.isDark ? 0.22 : 0.16;
    const h = Math.min(height * 0.56, 340);
    const rad = Math.min(width, height) * 0.11;
    const steps = 26;
    const strandA = [];
    const strandB = [];
    for (let i = 0; i <= steps; i++) {
      const frac = i / steps - 0.5;
      const y = frac * h;
      const ang = frac * Math.PI * 3.4 + t * 0.6 + mouseX * 0.6;
      let pa = [rad * Math.cos(ang), y, rad * Math.sin(ang)];
      let pb = [-pa[0], y, -pa[2]];
      pa = rotX(pa, 0.12 + mouseY * 0.25);
      pb = rotX(pb, 0.12 + mouseY * 0.25);
      strandA.push(project(pa, cx, cy, 1, 600));
      strandB.push(project(pb, cx, cy, 1, 600));
    }
    [strandA, strandB].forEach((pts, idx) => {
      ctx.beginPath();
      ctx.strokeStyle = withAlpha(idx === 0 ? palette.plum : palette.teal, baseAlpha * 1.1);
      ctx.lineWidth = 1.5;
      pts.forEach((p, k) => (k === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
      ctx.stroke();
    });
    for (let i = 1; i < steps; i += 2) {
      ctx.beginPath();
      ctx.strokeStyle = withAlpha(palette.goldDark, baseAlpha * 0.75);
      ctx.lineWidth = 1;
      ctx.moveTo(strandA[i][0], strandA[i][1]);
      ctx.lineTo(strandB[i][0], strandB[i][1]);
      ctx.stroke();
    }
  }

  function renderMathMapping(t, cx, cy) {
    const baseAlpha = palette.isDark ? 0.22 : 0.16;
    const r = Math.min(width, height) * 0.21;
    // Rotating polar unit-circle & conic projection ellipses
    [0.65, 1.0].forEach((scale, idx) => {
      ctx.beginPath();
      ctx.strokeStyle = withAlpha(idx === 0 ? palette.teal : palette.goldDark, baseAlpha * 1.15);
      ctx.lineWidth = 1.2;
      const steps = 48;
      for (let i = 0; i <= steps; i++) {
        const ang = (i / steps) * Math.PI * 2;
        let p = [r * scale * Math.cos(ang), r * scale * Math.sin(ang), Math.sin(ang * 2 + t * 0.7) * r * 0.14];
        p = rotY(p, t * 0.2 + mouseX * 0.45);
        p = rotX(p, 0.52 + mouseY * 0.35);
        const [px, py] = project(p, cx, cy, 1, 660);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    });
    // Bijective / periodic wave curves sweeping cleanly across background
    const waveW = Math.min(width * 0.58, 520);
    ctx.beginPath();
    ctx.strokeStyle = withAlpha(palette.rust, baseAlpha);
    ctx.lineWidth = 1.25;
    for (let i = 0; i <= 40; i++) {
      const f = i / 40 - 0.5;
      const px = cx + f * waveW;
      const py = cy + Math.sin(f * Math.PI * 3 + t * 0.9 + mouseX) * (r * 0.38);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  function renderMathVector(t, cx, cy) {
    const baseAlpha = palette.isDark ? 0.23 : 0.17;
    const s = Math.min(width, height) * 0.25;
    const ay = t * 0.16 + mouseX * 0.55;
    const ax = 0.42 + mouseY * 0.38;
    const projV = (pt) => project(rotX(rotY(pt, ay), ax), cx, cy, 1, 660);

    // 3D tilted plane wireframe
    const plane = [[-s, -s * 0.2, -s], [s, s * 0.15, -s], [s, s * 0.35, s], [-s, 0, s]].map(projV);
    ctx.beginPath();
    ctx.strokeStyle = withAlpha(palette.teal, baseAlpha * 0.85);
    ctx.lineWidth = 1.1;
    plane.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
    ctx.closePath();
    ctx.stroke();

    // Three 3D vector basis arrows from origin
    const vecs = [
      [[0, 0, 0], [s * 0.85, 0, 0], palette.rust],
      [[0, 0, 0], [0, -s * 0.82, 0], palette.teal],
      [[0, 0, 0], [0, 0, s * 0.85], palette.goldDark]
    ];
    vecs.forEach(([o, tip, col]) => {
      const po = projV(o);
      const pt = projV(tip);
      ctx.beginPath();
      ctx.moveTo(po[0], po[1]);
      ctx.lineTo(pt[0], pt[1]);
      ctx.strokeStyle = withAlpha(col, baseAlpha * 1.35);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(pt[0], pt[1], 3.5, 0, Math.PI * 2);
      ctx.fillStyle = withAlpha(col, baseAlpha * 1.6);
      ctx.fill();
    });
  }

  function renderMath3D(t, cx, cy) {
    const baseAlpha = palette.isDark ? 0.22 : 0.16;
    const s = Math.min(width, height) * 0.27;
    const axRotY = t * 0.12 + mouseX * 0.55;
    const axRotX = 0.45 + mouseY * 0.35;

    const projPt = (pt) => {
      let p = rotY(pt, axRotY);
      p = rotX(p, axRotX);
      return project(p, cx, cy, 1, 660);
    };

    // 3D Coordinate Axes (X, Y, Z)
    const axes = [
      [[-s, 0, 0], [s, 0, 0], "X", palette.rust],
      [[0, -s, 0], [0, s, 0], "Y", palette.teal],
      [[0, 0, -s], [0, 0, s], "Z", palette.goldDark]
    ];
    ctx.font = '600 12px "JetBrains Mono", monospace';
    axes.forEach(([a, b, label, col]) => {
      const pa = projPt(a);
      const pb = projPt(b);
      ctx.beginPath();
      ctx.moveTo(pa[0], pa[1]);
      ctx.lineTo(pb[0], pb[1]);
      ctx.strokeStyle = withAlpha(col, baseAlpha * 1.15);
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.fillStyle = withAlpha(col, baseAlpha * 1.45);
      ctx.fillText(label, pb[0] + 6, pb[1] + 4);
    });

    // Flowing calculus sine/cosine mesh
    const lines = isMobile() ? 7 : 12;
    const steps = isMobile() ? 18 : 26;
    ctx.lineWidth = 1;
    for (let j = 0; j < lines; j++) {
      const z = ((j / (lines - 1)) - 0.5) * s * 1.5;
      ctx.beginPath();
      ctx.strokeStyle = withAlpha(j % 2 === 0 ? palette.teal : palette.goldDark, baseAlpha * 0.78);
      for (let i = 0; i <= steps; i++) {
        const x = ((i / steps) - 0.5) * s * 1.7;
        const y = Math.sin(x * 0.025 + t * 1.1) * Math.cos(z * 0.025 - t * 0.7) * (s * 0.24);
        const [px, py] = projPt([x, y, z]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  }

  function renderInkDust(t) {
    const baseAlpha = palette.isDark ? 0.24 : 0.20;
    items.forEach((p, idx) => {
      p.y += p.vy * 0.016;
      p.x += p.vx * 0.016;
      if (p.y < -0.05) p.y = 1.05;
      if (p.x < -0.05) p.x = 1.05;
      if (p.x > 1.05) p.x = -0.05;

      const px = p.x * width + mouseX * 26 * p.z + Math.sin(t * 0.6 + p.phase) * 8;
      const py = p.y * height + mouseY * 20 * p.z;
      ctx.beginPath();
      ctx.arc(px, py, p.r, 0, Math.PI * 2);
      const col = idx % 3 === 0 ? palette.rust : palette.gold;
      ctx.fillStyle = withAlpha(col, baseAlpha * p.z);
      ctx.fill();
    });
  }

  function resize() {
    if (!canvas) return;
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function frame(now) {
    if (!running || !ctx) return;
    const t = (now - startTime) * 0.001;
    mouseX += (targetMouseX - mouseX) * 0.06;
    mouseY += (targetMouseY - mouseY) * 0.06;

    ctx.clearRect(0, 0, width, height);
    const cx = width * 0.5;
    const cy = height * 0.5;

    switch (scene.mode) {
      case "electrostatics": renderElectrostatics(t, cx, cy); break;
      case "current": renderCurrent(t, cx, cy); break;
      case "magnetism": renderMagnetism(t, cx, cy); break;
      case "optics": renderOptics(t, cx, cy); break;
      case "atomic": renderAtomic(t, cx, cy); break;
      case "molecules": renderMolecules(t); break;
      case "coordination": renderCoordination(t, cx, cy); break;
      case "helix": renderHelix(t, cx, cy); break;
      case "math-mapping": renderMathMapping(t, cx, cy); break;
      case "math-vector": renderMathVector(t, cx, cy); break;
      case "math3d": renderMath3D(t, cx, cy); break;
      default: renderInkDust(t); break;
    }

    rafId = requestAnimationFrame(frame);
  }

  function start() {
    if (running) return;
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.id = "sn-bg-canvas";
      canvas.setAttribute("aria-hidden", "true");
      document.body.prepend(canvas);
      ctx = canvas.getContext("2d", { alpha: true });
    }
    parseThemePalette();
    detectScene();
    resize();
    initItems();
    running = true;
    document.documentElement.setAttribute("data-motion", "on");
    rafId = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (ctx) ctx.clearRect(0, 0, width, height);
    document.documentElement.setAttribute("data-motion", "off");
  }

  function setEnabled(enabled) {
    const val = enabled ? "on" : "off";
    try { localStorage.setItem(MOTION_KEY, val); } catch {}
    if (enabled && !reduceMotionMQ.matches) start();
    else stop();
  }

  function init() {
    if (!document.getElementById("motionToggle") || window.innerWidth < 768) {
      document.documentElement.setAttribute("data-motion", "off");
      return;
    }
    detectScene();
    parseThemePalette();
    if (getMotionPref() === "on") start();
    else document.documentElement.setAttribute("data-motion", "off");

    window.addEventListener("resize", () => {
      if (running) {
        resize();
        initItems();
      }
    }, { passive: true });

    window.addEventListener("mousemove", (e) => {
      if (!running) return;
      targetMouseX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      targetMouseY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    }, { passive: true });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden && running) {
        if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      } else if (!document.hidden && running && !rafId) {
        rafId = requestAnimationFrame(frame);
      }
    });

    const obs = new MutationObserver(() => {
      parseThemePalette();
    });
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  }

  window.ShorveerBgEngine = {
    isEnabled: () => getMotionPref() === "on",
    setEnabled,
    refreshPalette: parseThemePalette
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
