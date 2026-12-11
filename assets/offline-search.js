/* Shorveer Notes — Lightweight Offline Content Search Engine */
(function () {
  "use strict";

  let cachedRoot = null;
  let indexPromise = null;
  let prepared = null;
  let dfMap = null;

  function resolveRoot() {
    if (cachedRoot !== null) return cachedRoot;
    const scripts = document.querySelectorAll("script[src]");
    for (let i = scripts.length - 1; i >= 0; i--) {
      const src = scripts[i].getAttribute("src") || "";
      const m = src.match(/^((?:\.\.\/)+)assets\/(?:offline-search|floating-ai|app)\.js/);
      if (m) {
        cachedRoot = m[1];
        return cachedRoot;
      }
      if (/^\/?assets\/(?:offline-search|floating-ai|app)\.js/.test(src)) {
        cachedRoot = "";
        return cachedRoot;
      }
    }
    cachedRoot = "";
    return cachedRoot;
  }

  function toUrl(rel) {
    return resolveRoot() + String(rel || "").replace(/^\/+/, "");
  }

  function norm(s) {
    return String(s || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  const STOP = new Set([
    "the", "is", "are", "was", "were", "what", "who", "where", "when", "why", "how",
    "a", "an", "and", "or", "of", "in", "on", "to", "for", "with", "about", "class",
    "12", "cbse", "ncert", "explain", "tell", "me", "give", "show", "find", "chapter"
  ]);

  function tokenize(s) {
    return norm(s)
      .split(" ")
      .filter((w) => w.length >= 2 && !STOP.has(w));
  }

  function editDist1(a, b) {
    const la = a.length;
    const lb = b.length;
    if (Math.abs(la - lb) > 1) return false;
    let i = 0, j = 0, diffs = 0;
    while (i < la && j < lb) {
      if (a[i] === b[j]) { i++; j++; }
      else {
        if (++diffs > 1) return false;
        if (la > lb) i++;
        else if (lb > la) j++;
        else { i++; j++; }
      }
    }
    return diffs + (la - i) + (lb - j) <= 1;
  }

  function ensureIndexLoaded() {
    if (Array.isArray(window.SHORVEER_SEARCH_INDEX) && window.SHORVEER_SEARCH_INDEX.length) {
      return Promise.resolve(window.SHORVEER_SEARCH_INDEX);
    }
    if (indexPromise) return indexPromise;
    indexPromise = new Promise((resolve) => {
      const s = document.createElement("script");
      s.src = toUrl("assets/search-index.js");
      s.async = true;
      s.onload = () => resolve(Array.isArray(window.SHORVEER_SEARCH_INDEX) ? window.SHORVEER_SEARCH_INDEX : []);
      s.onerror = () => resolve([]);
      (document.head || document.body || document.documentElement).appendChild(s);
    });
    return indexPromise;
  }

  function prepare(rawList) {
    if (prepared && prepared.length === rawList.length) return prepared;
    dfMap = new Map();
    prepared = rawList.map((item) => {
      const headings = Array.isArray(item.headings) ? item.headings.join(" ") : "";
      const entities = Array.isArray(item.entities) ? item.entities.join(" ") : "";
      const formulas = Array.isArray(item.formulasAndTerms) ? item.formulasAndTerms.join(" ") : "";
      const nTitle = norm(item.title);
      const nChapter = norm(item.chapter);
      const nSubject = norm(item.subject);
      const nHeadings = norm(headings);
      const nEntities = norm(entities);
      const nFormulas = norm(formulas);
      const nExcerpt = norm(item.contentExcerpt);
      const nKeywords = norm(item.keywords);
      const tokens = new Set(
        `${nTitle} ${nChapter} ${nSubject} ${nHeadings} ${nEntities} ${nFormulas} ${nKeywords} ${nExcerpt}`
          .split(" ")
          .filter((w) => w.length >= 2)
      );
      tokens.forEach((t) => dfMap.set(t, (dfMap.get(t) || 0) + 1));
      return {
        item,
        nTitle,
        nChapter,
        nSubject,
        nHeadings,
        nEntities,
        nFormulas,
        nExcerpt,
        nKeywords,
        tokens: Array.from(tokens)
      };
    });
    return prepared;
  }

  function buildSnippet(item, tokens) {
    const base = String(item.contentExcerpt || item.description || "").trim();
    if (!base) return "";
    if (!tokens.length) return base.slice(0, 260);
    const low = base.toLowerCase();
    for (const t of tokens) {
      const idx = low.indexOf(t);
      if (idx > 40) {
        const start = Math.max(0, idx - 60);
        return (start > 0 ? "..." : "") + base.slice(start, start + 260).trim();
      }
    }
    return base.slice(0, 260);
  }

  async function shorveerSearch(query, opts) {
    const options = opts || {};
    const limit = Number(options.limit) > 0 ? Number(options.limit) : 6;
    const subjectFilter = options.subject ? norm(options.subject) : "";
    const nq = norm(query);
    if (!nq) return { query, results: [] };

    const rawList = await ensureIndexLoaded();
    if (!rawList.length) return { query, results: [] };

    const docs = prepare(rawList);
    const N = docs.length || 1;
    const qTokens = tokenize(query);
    const tokens = qTokens.length ? qTokens : nq.split(" ").filter(Boolean);

    const scored = [];
    for (const doc of docs) {
      if (subjectFilter && subjectFilter !== "all" && !doc.nSubject.includes(subjectFilter)) {
        continue;
      }

      let score = 0;
      if (doc.nChapter === nq || doc.nTitle === nq) score += 120;
      else if (doc.nChapter.includes(nq) || doc.nTitle.includes(nq)) score += 70;
      if (doc.nEntities.includes(nq)) score += 85;
      if (doc.nFormulas.includes(nq)) score += 60;
      if (doc.nHeadings.includes(nq)) score += 55;
      if (doc.nExcerpt.includes(nq)) score += 35;

      let matched = 0;
      for (const tok of tokens) {
        const df = dfMap.get(tok) || 1;
        const idf = Math.log(1 + N / df);
        let tScore = 0;
        if (doc.nTitle.includes(tok) || doc.nChapter.includes(tok)) tScore = 24 * idf;
        else if (doc.nEntities.includes(tok)) tScore = 22 * idf;
        else if (doc.nFormulas.includes(tok) || doc.nHeadings.includes(tok)) tScore = 16 * idf;
        else if (doc.nKeywords.includes(tok)) tScore = 11 * idf;
        else if (doc.nExcerpt.includes(tok)) tScore = 8 * idf;
        else if (tok.length >= 4 && doc.tokens.some((w) => w.startsWith(tok) || editDist1(tok, w))) {
          tScore = 6 * idf;
        }
        if (tScore > 0) {
          matched++;
          score += tScore;
        }
      }

      if (tokens.length > 1 && matched === tokens.length) score += 35;
      if (score <= 0) continue;

      scored.push({
        title: doc.item.title,
        url: doc.item.url,
        fullUrl: "https://shorveernotes.website/" + String(doc.item.url || "").replace(/^\/+/, ""),
        localUrl: toUrl(doc.item.url),
        subject: doc.item.subject,
        chapter: doc.item.chapter,
        resource_type: doc.item.resource_type,
        description: doc.item.description || "",
        snippet: buildSnippet(doc.item, tokens),
        score: Math.round(score * 100) / 100
      });
    }

    scored.sort((a, b) => b.score - a.score);
    return {
      query,
      results: scored.slice(0, limit)
    };
  }

  window.shorveerSearch = shorveerSearch;
})();
