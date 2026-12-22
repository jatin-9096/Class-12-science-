/* Shorveer Notes — 7 Server-Locked Sculpted SVG Profile Frames + Live Canvas FX */
(function () {
  "use strict";

  const LEVEL_TO_RANK = {
    1: "bronze",
    2: "silver",
    3: "gold",
    4: "diamond",
    5: "divine",
    6: "grandmaster",
    7: "supreme"
  };

  const RANK_META = {
    bronze:      { label: "BRONZE",        c1: "#a9683e", c2: "#e3aa79", glow: "rgba(169,104,62,.35)" },
    silver:      { label: "SILVER",        c1: "#a9b5c5", c2: "#edf4ff", glow: "rgba(173,193,218,.38)" },
    gold:        { label: "GOLD ELITE",    c1: "#c89437", c2: "#ffe2a0", glow: "rgba(227,173,68,.42)" },
    diamond:     { label: "DIAMOND",       c1: "#5cbde8", c2: "#d8f6ff", glow: "rgba(66,188,242,.45)" },
    divine:      { label: "DIVINE",        c1: "#f2d18a", c2: "#fff3cc", glow: "rgba(255,213,135,.5)" },
    grandmaster: { label: "GRANDMASTER",   c1: "#d34b60", c2: "#ffb6c0", glow: "rgba(215,48,74,.5)" },
    supreme:     { label: "GOD / SUPREME", c1: "#fff0b5", c2: "#ffffff", glow: "rgba(255,236,174,.65)" }
  };

  const FRAME_TEMPLATES = {
    bronze: `
      <defs>
        <linearGradient id="brMetal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2c49b"/><stop offset=".3" stop-color="#b87344"/><stop offset=".65" stop-color="#6b3d1e"/><stop offset="1" stop-color="#d49363"/></linearGradient>
        <linearGradient id="brDark" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4a2812"/><stop offset=".5" stop-color="#9e5f36"/><stop offset="1" stop-color="#2b1609"/></linearGradient>
      </defs>
      <circle cx="150" cy="150" r="98" fill="none" stroke="#241308" stroke-width="11"/>
      <circle cx="150" cy="150" r="98" fill="none" stroke="url(#brMetal)" stroke-width="7"/>
      <circle cx="150" cy="150" r="92.5" fill="none" stroke="#f5cfb0" stroke-width="1" opacity=".6"/>
      <circle cx="150" cy="150" r="103.5" fill="none" stroke="url(#brDark)" stroke-width="2"/>
      <path d="M44 136 L58 143 L58 157 L44 164 L38 150 Z" fill="url(#brMetal)" stroke="#3d200d" stroke-width="1.2"/>
      <path d="M256 136 L242 143 L242 157 L256 164 L262 150 Z" fill="url(#brMetal)" stroke="#3d200d" stroke-width="1.2"/>
      <path d="M132 54 L150 38 L168 54 L162 62 L150 51 L138 62 Z" fill="url(#brMetal)" stroke="#3d200d" stroke-width="1.2"/>
      <path d="M134 246 L150 262 L166 246 L158 242 L150 250 L142 242 Z" fill="url(#brMetal)" stroke="#3d200d" stroke-width="1.2"/>
      <g fill="#f5cfb0" stroke="#4a2812" stroke-width=".8"><circle cx="80" cy="80" r="3"/><circle cx="220" cy="80" r="3"/><circle cx="80" cy="220" r="3"/><circle cx="220" cy="220" r="3"/></g>`,
    silver: `
      <defs>
        <linearGradient id="svMetal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".25" stop-color="#c3d0df"/><stop offset=".55" stop-color="#69788b"/><stop offset=".8" stop-color="#eef5ff"/><stop offset="1" stop-color="#7c8da1"/></linearGradient>
        <linearGradient id="svIce" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#92acc7"/></linearGradient>
      </defs>
      <circle cx="150" cy="150" r="98" fill="none" stroke="#18212e" stroke-width="10"/>
      <circle cx="150" cy="150" r="98" fill="none" stroke="url(#svMetal)" stroke-width="6"/>
      <circle cx="150" cy="150" r="93" fill="none" stroke="#ffffff" stroke-width="1" opacity=".78"/>
      <circle class="svg-spin-slow" cx="150" cy="150" r="105" fill="none" stroke="#c3d4e8" stroke-width="1.2" stroke-dasharray="16 10" opacity=".6"/>
      <g fill="url(#svMetal)" stroke="#445366" stroke-width="1"><path d="M52 126 L26 112 L42 138 L52 142 Z"/><path d="M52 174 L26 188 L42 162 L52 158 Z"/><path d="M248 126 L274 112 L258 138 L248 142 Z"/><path d="M248 174 L274 188 L258 162 L248 158 Z"/></g>
      <path d="M138 56 L150 26 L162 56 L150 64 Z" fill="url(#svMetal)" stroke="#445366" stroke-width="1.1"/>
      <path d="M139 246 L150 268 L161 246 L150 238 Z" fill="url(#svMetal)" stroke="#445366" stroke-width="1.1"/>
      <circle cx="150" cy="49" r="3.5" fill="url(#svIce)"/><circle cx="150" cy="251" r="3.2" fill="url(#svIce)"/>`,
    gold: `
      <defs>
        <linearGradient id="goldMetal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff7d6"/><stop offset=".16" stop-color="#ecc36a"/><stop offset=".36" stop-color="#9e6218"/><stop offset=".52" stop-color="#ffe39c"/><stop offset=".74" stop-color="#754310"/><stop offset="1" stop-color="#fad98e"/></linearGradient>
        <linearGradient id="goldDark" x1="0" y1="0" x2="0.8" y2="1"><stop offset="0" stop-color="#593509"/><stop offset=".42" stop-color="#e5b24c"/><stop offset=".68" stop-color="#7d4b12"/><stop offset="1" stop-color="#2c1904"/></linearGradient>
        <radialGradient id="goldRuby" cx=".32" cy=".24" r=".78"><stop offset="0" stop-color="#ffe2b8"/><stop offset=".25" stop-color="#eb3f56"/><stop offset=".65" stop-color="#8c1226"/><stop offset="1" stop-color="#2e050d"/></radialGradient>
        <filter id="gGem" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="2.5" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <circle cx="150" cy="150" r="101" fill="none" stroke="#221404" stroke-width="10"/>
      <circle cx="150" cy="150" r="101" fill="none" stroke="url(#goldMetal)" stroke-width="6"/>
      <circle cx="150" cy="150" r="96.5" fill="none" stroke="#fff3c9" stroke-width=".9" opacity=".85"/>
      <circle cx="150" cy="150" r="106" fill="none" stroke="url(#goldDark)" stroke-width="1.6"/>
      <path d="M108 55 L96 29 L121 43 L150 10 L179 43 L204 29 L192 55 Q150 68 108 55 Z" fill="url(#goldMetal)" stroke="#5c390d" stroke-width="1.4" stroke-linejoin="round"/>
      <circle cx="150" cy="11" r="4" fill="#fff5cf" filter="url(#gGem)"/>
      <g fill="url(#goldMetal)" stroke="#633e10" stroke-width="1"><path d="M55 116 Q31 105 17 81 Q43 87 63 108 Z"/><path d="M58 103 Q31 80 22 52 Q49 66 70 95 Z"/><path d="M67 89 Q43 59 42 32 Q66 52 82 81 Z"/></g>
      <g transform="translate(300 0) scale(-1 1)" fill="url(#goldMetal)" stroke="#633e10" stroke-width="1"><path d="M55 116 Q31 105 17 81 Q43 87 63 108 Z"/><path d="M58 103 Q31 80 22 52 Q49 66 70 95 Z"/><path d="M67 89 Q43 59 42 32 Q66 52 82 81 Z"/></g>
      <g filter="url(#gGem)"><path d="M143 47 L150 41 L157 47 L150 57 Z" fill="url(#goldRuby)" stroke="#ffe2a6" stroke-width="1.2"/><path d="M143 254 L150 247 L157 254 L150 265 Z" fill="url(#goldRuby)" stroke="#ffe2a6" stroke-width="1.2"/></g>
      <g fill="#fff6d8"><path class="svg-sparkle" d="M36 135 L38 140 L43 142 L38 144 L36 149 L34 144 L29 142 L34 140 Z"/><path class="svg-sparkle d2" d="M263 135 L265 140 L270 142 L265 144 L263 149 L261 144 L256 142 L261 140 Z"/></g>`,
    diamond: `
      <defs>
        <linearGradient id="dmMetal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".25" stop-color="#9ee8ff"/><stop offset=".55" stop-color="#2179b8"/><stop offset=".82" stop-color="#dff9ff"/><stop offset="1" stop-color="#154d7a"/></linearGradient>
        <linearGradient id="dmPrism" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#6cd7ff"/><stop offset="1" stop-color="#0d4e85"/></linearGradient>
        <filter id="dmGlow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <polygon class="svg-spin-slow" points="150,36 230,70 264,150 230,230 150,264 70,230 36,150 70,70" fill="none" stroke="#8de8ff" stroke-width="1.2" opacity=".48"/>
      <circle cx="150" cy="150" r="99" fill="none" stroke="#081b2e" stroke-width="10"/>
      <circle cx="150" cy="150" r="99" fill="none" stroke="url(#dmMetal)" stroke-width="6"/>
      <circle cx="150" cy="150" r="94" fill="none" stroke="#e8fbff" stroke-width="1.1" opacity=".85"/>
      <g fill="url(#dmPrism)" stroke="#d8f7ff" stroke-width=".9"><polygon points="56,112 20,86 44,128 56,134"/><polygon points="244,112 280,86 256,128 244,134"/></g>
      <g filter="url(#dmGlow)"><polygon points="150,10 165,46 150,62 135,46" fill="url(#dmPrism)" stroke="#ffffff" stroke-width="1.2"/><polygon points="150,238 163,254 150,276 137,254" fill="url(#dmPrism)" stroke="#ffffff" stroke-width="1.1"/></g>
      <g fill="#ffffff"><path class="svg-sparkle" d="M48 76 L50 82 L56 84 L50 86 L48 92 L46 86 L40 84 L46 82 Z"/><path class="svg-sparkle d2" d="M252 76 L254 82 L260 84 L254 86 L252 92 L250 86 L244 84 L250 82 Z"/></g>`,
    divine: `
      <defs>
        <linearGradient id="dvGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".25" stop-color="#ffeab3"/><stop offset=".55" stop-color="#c9953b"/><stop offset=".85" stop-color="#fff4d1"/><stop offset="1" stop-color="#8c621d"/></linearGradient>
        <filter id="dvGlow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="3.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <circle class="svg-spin-rev" cx="150" cy="150" r="110" fill="none" stroke="#ffebb8" stroke-width="1" stroke-dasharray="4 8" opacity=".65"/>
      <circle cx="150" cy="150" r="100" fill="none" stroke="#241a0b" stroke-width="10"/>
      <circle cx="150" cy="150" r="100" fill="none" stroke="url(#dvGold)" stroke-width="6"/>
      <circle cx="150" cy="150" r="94.5" fill="none" stroke="#ffffff" stroke-width="1.2" opacity=".9"/>
      <g fill="url(#dvGold)" stroke="#7a5418" stroke-width=".9"><path d="M56 122 Q20 100 10 62 Q40 76 66 106 Z"/><path d="M72 94 Q48 56 54 24 Q74 52 88 82 Z"/></g>
      <g transform="translate(300 0) scale(-1 1)" fill="url(#dvGold)" stroke="#7a5418" stroke-width=".9"><path d="M56 122 Q20 100 10 62 Q40 76 66 106 Z"/><path d="M72 94 Q48 56 54 24 Q74 52 88 82 Z"/></g>
      <g filter="url(#dvGlow)"><path d="M150 6 L156 32 L180 38 L156 44 L150 68 L144 44 L120 38 L144 32 Z" fill="#fff9e6" stroke="#d9a84c" stroke-width="1"/></g>`,
    grandmaster: `
      <defs>
        <linearGradient id="gmObsidian" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3c2a32"/><stop offset=".45" stop-color="#140d12"/><stop offset=".75" stop-color="#521626"/><stop offset="1" stop-color="#0d080b"/></linearGradient>
        <linearGradient id="gmCrimson" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd1d9"/><stop offset=".3" stop-color="#e83553"/><stop offset=".7" stop-color="#7a0d22"/><stop offset="1" stop-color="#ff8598"/></linearGradient>
        <filter id="gmGlow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <circle cx="150" cy="150" r="102" fill="none" stroke="url(#gmObsidian)" stroke-width="12"/>
      <circle cx="150" cy="150" r="102" fill="none" stroke="url(#gmCrimson)" stroke-width="4.5"/>
      <circle cx="150" cy="150" r="95.5" fill="none" stroke="#ff9eae" stroke-width="1" opacity=".8"/>
      <g fill="url(#gmObsidian)" stroke="url(#gmCrimson)" stroke-width="1.3"><path d="M52 128 L12 96 L38 138 L52 146 Z"/><path d="M248 128 L288 96 L262 138 L248 146 Z"/></g>
      <path d="M100 58 L84 22 L116 42 L134 14 L150 4 L166 14 L184 42 L216 22 L200 58 Q150 72 100 58 Z" fill="url(#gmObsidian)" stroke="url(#gmCrimson)" stroke-width="1.6" stroke-linejoin="round"/>
      <g filter="url(#gmGlow)"><polygon points="150,34 159,47 150,60 141,47" fill="url(#gmCrimson)" stroke="#ffe0e6" stroke-width="1.1"/></g>`,
    supreme: `
      <defs>
        <linearGradient id="spGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".22" stop-color="#fff4cc"/><stop offset=".48" stop-color="#d4a342"/><stop offset=".72" stop-color="#ffffff"/><stop offset="1" stop-color="#b58326"/></linearGradient>
        <filter id="spGlow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <circle class="svg-spin-slow" cx="150" cy="150" r="114" fill="none" stroke="#fff3c9" stroke-width="1.2" stroke-dasharray="18 8 4 8" opacity=".75"/>
      <polygon class="svg-spin-rev" points="150,32 252,91 252,209 150,268 48,209 48,91" fill="none" stroke="#ffffff" stroke-width=".9" opacity=".35"/>
      <circle cx="150" cy="150" r="102" fill="none" stroke="#1c1509" stroke-width="11"/>
      <circle cx="150" cy="150" r="102" fill="none" stroke="url(#spGold)" stroke-width="6.5"/>
      <circle cx="150" cy="150" r="96" fill="none" stroke="#ffffff" stroke-width="1.4" opacity=".95"/>
      <g fill="url(#spGold)" stroke="#8c6318" stroke-width=".9"><path d="M52 120 Q16 96 4 50 Q38 68 66 102 Z"/><path d="M72 90 Q46 48 56 14 Q76 48 90 78 Z"/></g>
      <g transform="translate(300 0) scale(-1 1)" fill="url(#spGold)" stroke="#8c6318" stroke-width=".9"><path d="M52 120 Q16 96 4 50 Q38 68 66 102 Z"/><path d="M72 90 Q46 48 56 14 Q76 48 90 78 Z"/></g>
      <g filter="url(#spGlow)"><path d="M98 56 L86 24 L114 42 L132 14 L150 2 L168 14 L186 42 L214 24 L202 56 Q150 72 98 56 Z" fill="url(#spGold)" stroke="#7a5612" stroke-width="1.3" stroke-linejoin="round"/><circle cx="150" cy="2" r="4.5" fill="#ffffff"/></g>`
  };

  const PALETTES = {
    bronze:      { mode: "ember", outer: "rgba(180,98,46,0.34)", mid: "rgba(227,165,112,0.55)", core: "rgba(255,222,190,0.6)", spark: [235,165,110], scale: 0.42 },
    silver:      { mode: "frost", outer: "rgba(140,175,215,0.38)", mid: "rgba(205,228,255,0.7)", core: "rgba(255,255,255,0.85)", spark: [220,240,255], scale: 0.55 },
    gold:        { mode: "flame", outer: "rgba(255,130,18,0.58)", mid: "rgba(255,198,58,0.92)", core: "rgba(255,252,226,0.95)", spark: [255,224,128], scale: 1.0 },
    diamond:     { mode: "prism", outer: "rgba(42,175,245,0.52)", mid: "rgba(128,228,255,0.88)", core: "rgba(240,252,255,0.95)", spark: [160,242,255], scale: 0.85 },
    divine:      { mode: "halo",  outer: "rgba(245,198,92,0.55)", mid: "rgba(255,234,168,0.9)", core: "rgba(255,255,245,0.96)", spark: [255,245,198], scale: 0.95 },
    grandmaster: { mode: "flame", outer: "rgba(195,18,48,0.68)", mid: "rgba(255,58,92,0.94)", core: "rgba(255,222,228,0.95)", spark: [255,110,138], scale: 1.12 },
    supreme:     { mode: "flame", outer: "rgba(255,208,95,0.72)", mid: "rgba(255,244,195,0.96)", core: "rgba(255,255,255,1)", spark: [255,252,225], scale: 1.22 }
  };

  let activeRank = "bronze";
  let started = false;
  const TAU = Math.PI * 2;
  const tongues = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * TAU;
    return { angle: a, spread: 0.1 + (i % 4) * 0.025, amp: 8 + (i % 4) * 4, speed: 0.0024 + (i % 5) * 0.0005, phase: i * 1.41 };
  });

  function startCanvas() {
    if (started) return;
    const canvas = document.getElementById("avatarFxCanvas");
    if (!canvas) return;
    started = true;
    const ctx = canvas.getContext("2d");
    const off = document.createElement("canvas");
    const offCtx = off.getContext("2d");
    let W = 184, H = 184, CX = 92, CY = 92;

    function resize() {
      const r = canvas.getBoundingClientRect();
      W = r.width || 184;
      H = r.height || 184;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = off.width = Math.round(W * dpr);
      canvas.height = off.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      offCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      CX = W / 2; CY = H / 2;
    }
    window.addEventListener("resize", resize);
    resize();

    const parts = Array.from({ length: 22 }, () => ({ x: CX, y: CY, vx: 0, vy: -0.6, age: Math.random() * 40, life: 45 + Math.random() * 30, size: 0.8 + Math.random() * 1.2, angle: Math.random() * TAU }));

    function ring(target, t, scale) {
      const ringR = W * 0.285;
      const innerR = W * 0.25;
      target.beginPath();
      for (let i = 0; i <= 96; i++) {
        const a = (i / 96) * TAU;
        let tip = 0;
        for (let k = 0; k < tongues.length; k++) {
          const fg = tongues[k];
          const diff = Math.atan2(Math.sin(a - fg.angle), Math.cos(a - fg.angle));
          const g = Math.exp(-(diff * diff) / (2 * fg.spread * fg.spread));
          const h = fg.amp * g * (0.6 + 0.4 * Math.sin(t * fg.speed + fg.phase)) * scale;
          if (h > tip) tip = h;
        }
        const x = CX + Math.cos(a) * (ringR + tip);
        const y = CY + Math.sin(a) * (ringR + tip);
        if (i === 0) target.moveTo(x, y); else target.lineTo(x, y);
      }
      target.closePath();
      for (let i = 96; i >= 0; i--) {
        const a = (i / 96) * TAU;
        const x = CX + Math.cos(a) * innerR;
        const y = CY + Math.sin(a) * innerR;
        if (i === 96) target.moveTo(x, y); else target.lineTo(x, y);
      }
      target.closePath();
    }

    function frame(t) {
      const pal = PALETTES[activeRank] || PALETTES.bronze;
      ctx.clearRect(0, 0, W, H);
      offCtx.clearRect(0, 0, W, H);
      offCtx.save();
      offCtx.filter = "blur(6px)";
      ring(offCtx, t, pal.scale);
      offCtx.fillStyle = pal.outer;
      offCtx.fill("evenodd");
      offCtx.restore();

      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.drawImage(off, 0, 0, W, H);
      const [sr, sg, sb] = pal.spark;
      for (const p of parts) {
        p.age++;
        if (p.age >= p.life) {
          const a = Math.random() * TAU;
          p.x = CX + Math.cos(a) * (W * 0.28);
          p.y = CY + Math.sin(a) * (W * 0.28);
          p.vx = (Math.random() - 0.5) * 0.45;
          p.vy = -(0.4 + Math.random() * 0.9);
          p.age = 0;
        }
        p.x += p.vx;
        p.y += p.vy * (pal.scale * 0.8);
        const alpha = Math.sin((p.age / p.life) * Math.PI) * 0.85;
        ctx.fillStyle = `rgba(${sr},${sg},${sb},${alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // Strictly driven by server-verified level (1..7) — zero client override!
  window.applyShorveerRankFrame = function (serverLevel) {
    const lvl = Math.max(1, Math.min(7, Number(serverLevel) || 1));
    const rank = LEVEL_TO_RANK[lvl] || "bronze";
    const meta = RANK_META[rank];
    activeRank = rank;

    const banner = document.getElementById("welcomeBanner");
    if (banner) {
      banner.style.setProperty("--rank", meta.c1);
      banner.style.setProperty("--rank2", meta.c2);
      banner.style.setProperty("--rankGlow", meta.glow);
    }
    const badge = document.getElementById("rankBadge");
    if (badge) badge.textContent = meta.label;
    const svg = document.getElementById("avatarFrameSvg");
    if (svg) svg.innerHTML = FRAME_TEMPLATES[rank] || FRAME_TEMPLATES.bronze;

    startCanvas();
  };
})();
