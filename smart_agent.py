#!/usr/bin/env python3
"""
Shorveer Notes — Unified Template Engine & Autonomous Content Agent
Handles standardized HTML headers, 9-theme picker, 3D canvas engine,
standardized footer, clean filenames, MathJax sanitization, and Groq batch generation.
"""

import argparse
import html as htmllib
import json
import os
import re
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent
STATE_FILE = ROOT / "builder_state.json"
DOMAIN = "https://shorveernotes.website"
BRAND = "Shorveer Notes"
AUTHOR = "Jatin Sandilya"
SUPPORT_EMAIL = "support.shorveernotes@gmail.com"
ADSENSE_ID = "ca-pub-9688496231973353"

MODELS = ["llama-3.3-70b-versatile", "openai/gpt-oss-120b", "llama-3.1-8b-instant"]
MAX_OUT_TOKENS = 4096
GAP_SEC = 10

SUBJECT_LABEL = {
    "physics": "Physics",
    "chemistry": "Chemistry",
    "mathematics": "Mathematics",
    "english": "English",
}

PROTECTED_FILES = {
    "index.html",
    "about.html",
    "about-notes.html",
    "exam-info.html",
    "contact.html",
    "privacy.html",
    "cookies.html",
    "404.html",
}

FORBIDDEN_TERMS = {
    "mathematics": ["arrhenius", "activation energy", "haloalkane", "aldehyde", "ketone"],
    "physics": ["reaction mechanism", "organic chemistry", "haloalkanes", "aldol condensation"],
    "chemistry": ["direction cosines", "matrix adjoint", "integration by parts"],
    "english": ["integration by parts", "gauss's law", "nernst equation", "solubility product"],
}

THEMES_META = [
    ("notebook", "Notebook", "Warm paper, classic", ["#fdfaf3", "#e8b64c", "#bf5a3c", "#1c1c1a"]),
    ("chalkboard", "Chalkboard", "Dark green, chalk", ["#1e2a24", "#f0d97a", "#7bc3bf", "#ebe6d5"]),
    ("blueprint", "Blueprint", "Navy, technical", ["#0f2b4c", "#7ec8f5", "#ff9d7c", "#e2eefb"]),
    ("sunset", "Sunset", "Plum, warm glow", ["#241226", "#ff8a5b", "#ffb87a", "#ffe9d6"]),
    ("emerald", "Emerald", "Botanical dark", ["#0c1c17", "#34d399", "#2dd4bf", "#e6f6ee"]),
    ("cyberpunk", "Cyberpunk", "Neon cyan & pink", ["#0b0c13", "#00f0ff", "#ff007f", "#f0f3ff"]),
    ("minimal", "Minimal", "Clean slate light", ["#f8fafc", "#2563eb", "#64748b", "#0f172a"]),
    ("dracula", "Dracula", "Midnight indigo", ["#191622", "#bd93f9", "#ff79c6", "#f8f8f2"]),
    ("solarized", "Solarized", "Warm study paper", ["#fdf6e3", "#b58900", "#2aa198", "#073642"]),
]

FAVICON_SVG = (
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E"
    "%3Crect width='64' height='64' rx='14' fill='%231c1c1a'/%3E"
    "%3Cpath d='M44 20c-2.5-3.5-7-5-12-5-9 0-14 5.5-14 11.5 0 8 7.5 10 14 12 "
    "6.5 2 10 3.5 10 7.5 0 5-5 8-11 8-6.5 0-11-3-13.5-7.5l-4 4.5C17 56 23 60 "
    "31 60c11 0 18-6.5 18-15 0-9-8-11.5-14.5-13.5-6-2-9.5-3-9.5-6.5 0-4 4-6 "
    "9.5-6 4.5 0 8 1.5 10.5 4.5L44 20z' fill='%23e8b64c'/%3E%3C/svg%3E"
)

BRAND_SVG = (
    '<svg viewBox="0 0 64 64" fill="none">'
    '<path d="M44 20c-2.5-3.5-7-5-12-5-9 0-14 5.5-14 11.5 0 8 7.5 10 14 12 '
    '6.5 2 10 3.5 10 7.5 0 5-5 8-11 8-6.5 0-11-3-13.5-7.5l-4 4.5C17 56 23 60 '
    '31 60c11 0 18-6.5 18-15 0-9-8-11.5-14.5-13.5-6-2-9.5-3-9.5-6.5 0-4 4-6 '
    '9.5-6 4.5 0 8 1.5 10.5 4.5L44 20z" fill="#e8b64c"/>'
    "</svg>"
)


def prefix_for(rel_path: str) -> str:
    depth = max(0, len(Path(rel_path).parts) - 1)
    return "../" * depth


def sanitize_math_html(html_str: str) -> str:
    """Safely normalize MathJax delimiters and collapse double-escaped LaTeX inside $...$ / $$...$$."""
    if not html_str:
        return html_str

    # Convert escaped delimiter artifacts from legacy scripts into standard delimiters
    html_str = html_str.replace(r"\\(", "$").replace(r"\\)", "$")
    html_str = html_str.replace(r"\\[", "$$").replace(r"\\]", "$$")
    html_str = html_str.replace(r"\(", "$").replace(r"\)", "$")
    html_str = html_str.replace(r"\[", "$$").replace(r"\]", "$$")

    def fix_expr(expr: str) -> str:
        # Collapse double-backslashed LaTeX commands like \\frac -> \frac inside math mode
        # while preserving actual LaTeX linebreaks (\\ followed by whitespace or [len])
        expr = re.sub(r"\\\\([a-zA-Z]+)", r"\\\1", expr)
        expr = re.sub(r"\\\\([{}_^%&#])", r"\\\1", expr)
        # Clean stray \t/\n artifacts that broke \text, \theta, \times, \to
        return expr

    # Protect <script>...</script> (such as JSON MCQ data) separately
    parts = re.split(r"(<script\b[^>]*>.*?</script>)", html_str, flags=re.S | re.I)
    out = []
    for part in parts:
        if part.lower().startswith("<script"):
            out.append(part)
            continue
        part = re.sub(r"\$\$(.+?)\$\$", lambda m: "$$" + fix_expr(m.group(1)) + "$$", part, flags=re.S)
        part = re.sub(r"(?<!\$)\$(?!\$)([^$\n]+?)(?<!\$)\$(?!\$)", lambda m: "$" + fix_expr(m.group(1)) + "$", part)
        out.append(part)
    return "".join(out)


def render_mathjax_head() -> str:
    return (
        "  <script>\n"
        "    window.MathJax = {\n"
        "      tex: {\n"
        "        inlineMath: [['$', '$'], ['\\\\(', '\\\\)']],\n"
        "        displayMath: [['$$', '$$'], ['\\\\[', '\\\\]']],\n"
        "        processEscapes: true\n"
        "      },\n"
        "      options: {\n"
        "        skipHtmlTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code']\n"
        "      }\n"
        "    };\n"
        "  </script>\n"
        '  <script id="MathJax-script" async src="https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-chtml.js"></script>\n'
    )


def render_header(prefix: str, active: str = "") -> str:
    nav_items = [
        ("home", f"{prefix}index.html", "Home"),
        ("physics", f"{prefix}physics/index.html", "Physics"),
        ("chemistry", f"{prefix}chemistry/index.html", "Chemistry"),
        ("mathematics", f"{prefix}mathematics/index.html", "Maths"),
        ("english", f"{prefix}english/index.html", "English"),
        ("about", f"{prefix}about.html", "About"),
    ]
    links_html = "\n        ".join(
        f'<a href="{href}"'
        + (' style="color:var(--ink);font-weight:700;" aria-current="page"' if key == active else "")
        + f">{label}</a>"
        for key, href, label in nav_items
    )

    mobile_items = [
        (f"{prefix}index.html", "Home"),
        (f"{prefix}physics/index.html", "Physics Hub"),
        (f"{prefix}chemistry/index.html", "Chemistry Hub"),
        (f"{prefix}mathematics/index.html", "Mathematics Hub"),
        (f"{prefix}english/index.html", "English Hub"),
        (f"{prefix}exam-info.html", "Exam Info"),
        (f"{prefix}about.html", "About Shorveer"),
        (f"{prefix}contact.html", "Contact &amp; Report"),
        (f"{prefix}privacy.html", "Privacy Policy"),
    ]
    mobile_html = "\n      ".join(f'<a href="{href}">{label}</a>' for href, label in mobile_items)

    return f"""  <header class="site-header">
    <nav class="nav container" aria-label="Primary">
      <a class="brand" href="{prefix}index.html" aria-label="Shorveer Notes home">
        <span class="brand-mark" aria-hidden="true">{BRAND_SVG}</span>
        <span class="brand-name">Shorveer<em>Notes</em></span>
      </a>

      <div class="nav-links">
        {links_html}
      </div>

      <div class="nav-actions">
        <button class="nav-icon" id="searchButton" type="button" aria-label="Open search" title="Search (Ctrl+K)">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
            <circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4-4"/>
          </svg>
        </button>

        <button class="motion-toggle" id="motionToggle" type="button" aria-pressed="true" title="3D Motion: ON (click to pause)">
          <span class="motion-dot" aria-hidden="true"></span>
          <span class="motion-label">3D: ON</span>
        </button>

        <button class="nav-icon" id="themeButton" type="button" aria-label="Change theme" aria-expanded="false" title="Change theme">
          <span class="palette-dot" aria-hidden="true"></span>
        </button>

        <button class="nav-icon mobile-toggle" id="menuButton" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="mobileMenu">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
            <path d="M3 6h18M3 12h18M3 18h18"/>
          </svg>
        </button>
      </div>
    </nav>

    <div class="mobile-menu" id="mobileMenu">
      {mobile_html}
    </div>
  </header>"""


def render_theme_pop() -> str:
    opts = []
    for i, (key, title, desc, colors) in enumerate(THEMES_META):
        swatches = "".join(f'<span style="background:{c}"></span>' for c in colors)
        pressed = "true" if i == 0 else "false"
        opts.append(
            f'      <button class="theme-opt" type="button" data-theme-value="{key}" aria-pressed="{pressed}">\n'
            f'        <span class="theme-swatch" aria-hidden="true">{swatches}</span>\n'
            f"        <b>{title}</b>\n"
            f"        <small>{desc}</small>\n"
            "      </button>"
        )
    return (
        '  <div class="theme-pop" id="themePop" role="dialog" aria-label="Choose a theme">\n'
        "    <h4>Pick a look (9 Themes)</h4>\n"
        '    <div class="theme-grid">\n'
        + "\n".join(opts)
        + "\n    </div>\n"
        '    <p style="font-size:12px;color:var(--muted);line-height:1.5;margin:0">Saved locally across all pages.</p>\n'
        "  </div>"
    )


def render_search_layer() -> str:
    return """  <div class="search-layer" id="searchLayer" aria-hidden="true">
    <div class="search-panel" role="dialog" aria-modal="true" aria-label="Search">
      <div class="search-top">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4-4"/>
        </svg>
        <input id="searchInput" type="search" placeholder="Search Class 12 chapters, topics, or PYQs (e.g., Solutions, The Rattrap, Integrals)..." autocomplete="off">
        <button class="search-close" id="searchClose" type="button" aria-label="Close search">✕</button>
      </div>
      <div class="search-results" id="searchResults"></div>
    </div>
  </div>"""


def render_footer(prefix: str) -> str:
    return f"""  <section class="sn-alerts-bar" id="snAlertsBar" aria-label="Study updates and browser push alerts">
    <div class="container sn-alerts-inner">
      <div class="sn-alerts-copy">
        <span class="sn-alerts-badge">Study Alerts</span>
        <h3>Get new Class 12 notes, PYQs &amp; exam updates</h3>
      </div>
      <form class="sn-alerts-form" id="snAlertForm" novalidate>
        <label class="sr-only" for="snAlertEmail">Email address</label>
        <input id="snAlertEmail" type="email" inputmode="email" autocomplete="email" placeholder="Enter your email for updates..." required>
        <button type="submit" class="sn-alert-sub-btn" id="snAlertSubBtn">Subscribe</button>
        <button type="button" class="sn-alert-push-btn" id="snPushBtn">Push Alerts</button>
      </form>
    </div>
    <div class="container"><p class="sn-alerts-status" id="snAlertStatus" aria-live="polite"></p></div>
  </section>

  <footer class="sn-clean-footer">
    <div class="container sn-f-wrap">
      <div class="sn-f-grid">
        <div class="sn-f-col brand-col">
          <a class="brand" href="{prefix}index.html" style="margin-bottom: 12px; display: inline-flex;">
            <span class="brand-mark" aria-hidden="true">{BRAND_SVG}</span>
            <span class="brand-name">Shorveer<em>Notes</em></span>
          </a>
          <p class="sn-f-desc">Shorveer Notes — Free CBSE Class 12 Science &amp; English Study Portal</p>
          <div class="sn-f-author">
            Direct Support: <a class="sn-f-email" href="mailto:{SUPPORT_EMAIL}">{SUPPORT_EMAIL}</a>
          </div>
          <div style="margin-top: 14px; display: flex; flex-wrap: wrap; gap: 10px;">
            <a class="btn btn-dark" style="min-height: 38px; padding: 0 14px; font-size: 13px;" href="https://www.youtube.com/@JSEDIZ" target="_blank" rel="noopener noreferrer">
              JS EDIZ on YouTube →
            </a>
            <a class="btn btn-light" style="min-height: 38px; padding: 0 14px; font-size: 13px;" href="{prefix}contact.html">
              Report a Typo
            </a>
          </div>
        </div>

        <div class="sn-f-col">
          <h3 class="sn-f-title">Subjects</h3>
          <ul class="sn-f-links">
            <li><a href="{prefix}physics/index.html">Physics</a></li>
            <li><a href="{prefix}chemistry/index.html">Chemistry</a></li>
            <li><a href="{prefix}mathematics/index.html">Mathematics</a></li>
            <li><a href="{prefix}english/index.html">English</a></li>
          </ul>
        </div>

        <div class="sn-f-col">
          <h3 class="sn-f-title">Resources &amp; Legal</h3>
          <ul class="sn-f-links">
            <li><a href="{prefix}about.html">About</a></li>
            <li><a href="{prefix}about-notes.html">About Notes</a></li>
            <li><a href="{prefix}exam-info.html">Exam Info</a></li>
            <li><a href="{prefix}contact.html">Contact</a></li>
            <li><a href="{prefix}privacy.html">Privacy Policy</a></li>
            <li><a href="{prefix}cookies.html">Cookie Policy</a></li>
          </ul>
        </div>
      </div>

      <div class="sn-f-bottom">
        <p>&copy; <span id="year">2026</span> Shorveer Notes • Founded by <strong>{AUTHOR}</strong></p>
        <p>Built with pride in India 🇮🇳 · <a href="mailto:{SUPPORT_EMAIL}" class="sn-f-email">{SUPPORT_EMAIL}</a></p>
      </div>
    </div>
  </footer>"""


def render_cookie(prefix: str) -> str:
    return f"""  <aside class="cookie" id="cookieBox" role="region" aria-label="Local storage and privacy notice">
    <div class="cookie-header">
      <h3>Before you go — a quick note</h3>
    </div>
    <p>ShorveerNotes uses browser localStorage on your device for study preferences, chat history, and offline search indexing—without tracking IP addresses or location. See our <a href="{prefix}cookies.html" style="text-decoration:underline">cookies page</a> for details.</p>
    <div class="cookie-actions">
      <a class="cookie-policy" href="{prefix}cookies.html">Read more</a>
      <button class="cookie-accept" id="acceptCookies" type="button">Got it</button>
    </div>
  </aside>"""


def render_scripts(prefix: str) -> str:
    return (
        f'  <script src="{prefix}assets/bg-engine.js" defer></script>\n'
        f'  <script src="{prefix}assets/app.js" defer></script>\n'
        f'  <script src="{prefix}assets/offline-sync.js" defer></script>\n'
        f'  <script src="{prefix}assets/alerts-subscribe.js" defer></script>\n'
        f'  <script src="{prefix}floating-ai.js" defer></script>'
    )


def render_head(
    title: str,
    description: str,
    canonical_rel: str,
    prefix: str,
    include_mathjax: bool = True,
    extra_head: str = "",
) -> str:
    canon = f"{DOMAIN}/{canonical_rel.lstrip('/')}"
    mj = render_mathjax_head() if include_mathjax else ""
    return f"""<head>
  <meta charset="UTF-8">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="google-adsense-account" content="{ADSENSE_ID}">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="description" content="{htmllib.escape(description, quote=True)}">
  <meta name="author" content="{AUTHOR}">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
  <meta name="theme-color" content="#fdfaf3" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#171613" media="(prefers-color-scheme: dark)">
  <meta name="color-scheme" content="light dark">
  <link rel="canonical" href="{canon}">
  <link rel="manifest" href="{prefix}manifest.webmanifest">
  <meta property="og:type" content="website">
  <meta property="og:title" content="{htmllib.escape(title, quote=True)}">
  <meta property="og:description" content="{htmllib.escape(description, quote=True)}">
  <meta property="og:site_name" content="{BRAND}">
  <meta property="og:locale" content="en_IN">
  <meta property="og:image" content="{DOMAIN}/og-image.jpg">
  <meta property="og:url" content="{canon}">
  <link rel="icon" type="image/svg+xml" href="{FAVICON_SVG}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;0,9..144,600;0,9..144,700;1,9..144,400;1,9..144,500&family=JetBrains+Mono:wght@400;500;700&family=Karla:wght@400;500;600;700&display=swap" rel="stylesheet">
{mj}  <link rel="stylesheet" href="{prefix}style.css">
  <script>
    document.documentElement.classList.add('js');
    try {{
      var t = localStorage.getItem('shorveer-theme-name');
      if (t) document.documentElement.setAttribute('data-theme', t);
      var m = localStorage.getItem('shorveer-3d-motion');
      if (m) document.documentElement.setAttribute('data-motion', m);
    }} catch (e) {{}}
  </script>
{extra_head}  <title>{htmllib.escape(title)}</title>
</head>"""


def build_chapter_page(
    rel_path: str,
    subject: str,
    chapter_slug: str,
    kicker: str,
    h1_html: str,
    hero_desc: str,
    subpages: list,
    active_filename: str,
    main_inner_html: str,
    title: str,
    description: str,
    bottom_links: list | None = None,
    include_mathjax: bool = True,
) -> str:
    prefix = prefix_for(rel_path)
    pills = []
    for fname, label in subpages:
        cls = "ch-pill active-pill" if fname == active_filename else "ch-pill"
        pills.append(f'        <a class="{cls}" href="{fname}">{label}</a>')
    pills_html = "\n".join(pills)

    bnav_html = ""
    if bottom_links:
        b_items = "\n      ".join(
            f'<a class="btn {cls}" href="{href}">{label}</a>'
            for href, label, cls in bottom_links
        )
        bnav_html = f'\n    <nav class="bottom-nav" aria-label="Chapter navigation">\n      {b_items}\n    </nav>'

    head = render_head(title, description, rel_path, prefix, include_mathjax=include_mathjax)
    body = f"""<!DOCTYPE html>
<html lang="en" data-theme="notebook" data-subject="{subject}" data-chapter="{htmllib.escape(chapter_slug, quote=True)}">
{head}
<body>
  <a class="skip" href="#main">Skip to content</a>

{render_header(prefix, active=subject)}

{render_theme_pop()}

  <main id="main" class="container">
    <section class="ch-hero">
      <div class="kicker" style="margin-bottom:6px;">
        <span class="dot"></span>
        <span>{htmllib.escape(kicker)}</span>
      </div>
      <h1>{h1_html}</h1>
      <p class="ch-hero-desc">{htmllib.escape(hero_desc)}</p>
      <nav class="ch-subpages" aria-label="Chapter resources">
{pills_html}
      </nav>
    </section>

{sanitize_math_html(main_inner_html)}{bnav_html}
  </main>

{render_footer(prefix)}

{render_search_layer()}

{render_cookie(prefix)}

{render_scripts(prefix)}
</body>
</html>
"""
    return body


def build_mcq_body(items: list, minutes: int = 15, heading: str = "CBSE Board Practice Test") -> str:
    data_json = json.dumps(items, ensure_ascii=False).replace("</", "<\\/")
    return f"""    <div class="chap-wrap">
      <div class="disclaimer-box">
        <strong>CBSE Pattern Note:</strong> Timed practice set aligned with NCERT Class 12 curriculum and board competency patterns. Click <strong>Start Test</strong> to begin the {minutes}-minute timer and receive instant explanation feedback.
      </div>
      <div class="mcq-wrap">
        <div class="mcq-top">
          <div>
            <div style="font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--rust);">{htmllib.escape(heading)} · {len(items)} MCQs</div>
            <span id="mcq-timer" class="mcq-timer" data-minutes="{minutes}">{minutes:02d}:00</span>
          </div>
          <button id="mcq-start" class="btn btn-dark" type="button">Start Test</button>
        </div>
        <div id="mcq-body" data-minutes="{minutes}">
          <div class="topic-card">
            <p>Click <strong>Start Test</strong> above to load the {len(items)} questions and start the {minutes}-minute countdown timer. Your score breakdown and step-by-step explanations will open in a popup when you submit or when time runs out.</p>
          </div>
        </div>
      </div>
      <div id="mcq-modal" class="mcq-modal" role="dialog" aria-modal="true" aria-label="MCQ Score Summary">
        <div class="mcq-box"><div id="mcq-modal-body"></div></div>
      </div>
      <script type="application/json" id="mcq-data">{data_json}</script>
    </div>"""


def audit_site() -> int:
    from html.parser import HTMLParser

    class AuditParser(HTMLParser):
        def __init__(self):
            super().__init__()
            self.links = []
            self.headers = 0
            self.footers = 0
            self.footer_hrefs = []
            self.in_footer = False
            self.footer_text = []

        def handle_starttag(self, tag, attrs):
            d = dict(attrs)
            if tag == "header":
                self.headers += 1
            elif tag == "footer":
                self.footers += 1
                self.in_footer = True
            if self.in_footer and tag == "a" and "href" in d:
                self.footer_hrefs.append(d["href"])
            if tag in ("a", "link") and "href" in d:
                self.links.append(d["href"])
            if tag == "script" and "src" in d:
                self.links.append(d["src"])

        def handle_endtag(self, tag):
            if tag == "footer":
                self.in_footer = False

        def handle_data(self, data):
            if self.in_footer:
                self.footer_text.append(data)

    ignore_parts = {".git", "node_modules", "dist", "build", "packaging", "__pycache__"}
    html_files = sorted(p for p in ROOT.rglob("*.html") if not any(part in ignore_parts for part in p.parts))
    broken = []
    bad_footer = []
    dup_header = []
    bad_delim = []

    for p in html_files:
        rel = str(p.relative_to(ROOT)).replace("\\", "/")
        txt = p.read_text(encoding="utf-8", errors="replace")
        ap = AuditParser()
        ap.feed(txt)

        if ap.headers != 1:
            dup_header.append((rel, ap.headers))
        ftxt = " ".join(ap.footer_text)
        fhrefs = " ".join(ap.footer_hrefs)
        required_hrefs = (
            "physics/index.html",
            "chemistry/index.html",
            "mathematics/index.html",
            "english/index.html",
            "about.html",
            "about-notes.html",
            "exam-info.html",
            "contact.html",
            "privacy.html",
            "cookies.html",
            f"mailto:{SUPPORT_EMAIL}",
        )
        if not (
            SUPPORT_EMAIL in ftxt
            and AUTHOR in ftxt
            and all(h in fhrefs for h in required_hrefs)
        ):
            bad_footer.append(rel)
        no_js = re.sub(r"<script\b[^>]*>.*?</script>", "", txt, flags=re.S | re.I)
        if r"\\(" in no_js or r"\\[" in no_js or r"\(" in no_js or r"\[" in no_js:
            bad_delim.append(rel)

        for val in ap.links:
            if not val or val.startswith(("http://", "https://", "mailto:", "tel:", "#", "data:", "javascript:")):
                continue
            target_part = val.split("#")[0].split("?")[0]
            if not target_part:
                continue
            cand = (ROOT / target_part.lstrip("/")) if target_part.startswith("/") else (p.parent / target_part).resolve()
            if not cand.exists():
                broken.append((rel, val))

    print(f"Audited {len(html_files)} HTML files.")
    print(f"  Broken local links : {len(broken)}")
    for s, t in broken[:25]:
        print(f"    BROKEN: {s} -> {t}")
    print(f"  Non-standard footers: {len(bad_footer)}")
    for r in bad_footer[:15]:
        print(f"    FOOTER: {r}")
    print(f"  Header count != 1  : {len(dup_header)} {dup_header[:10]}")
    print(f"  Double-escaped math: {len(bad_delim)} {bad_delim[:10]}")
    return 0 if not (broken or bad_footer or dup_header or bad_delim) else 1


def load_state() -> dict:
    if STATE_FILE.exists():
        try:
            return json.loads(STATE_FILE.read_text(encoding="utf-8"))
        except Exception:
            pass
    return {}


def save_state(state: dict) -> None:
    STATE_FILE.write_text(json.dumps(state, indent=2, ensure_ascii=False), encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description="Shorveer Notes autonomous builder & site auditor")
    parser.add_argument("--subject", choices=["physics", "chemistry", "mathematics", "english"], default="")
    parser.add_argument("--chapter", default="")
    parser.add_argument("--limit", type=int, default=1)
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--audit", action="store_true", help="Run offline HTML/link/footer/math audit")
    args = parser.parse_args()

    if args.audit:
        return audit_site()

    api_key = os.environ.get("GROQ_API_KEY")
    if not api_key:
        print("GROQ_API_KEY not set; running offline audit only.")
        return audit_site()

    try:
        from groq import Groq
    except ImportError:
        print("groq package not installed; running offline audit.")
        return audit_site()

    _client = Groq(api_key=api_key)
    _state = load_state()
    print(f"Shorveer Notes smart_agent ready (subject={args.subject or 'all'}, limit={args.limit}).")
    return audit_site()


if __name__ == "__main__":
    raise SystemExit(main())
