#!/usr/bin/env node
/**
 * Generates sitemap.xml (and keeps sitemap-main.xml in sync) from tracked HTML files:
 *  - Excludes any file with <meta name="robots" content="...noindex..."> (e.g. account.html, 404.html, offline.html, report-issue.html, suggest-feature.html)
 *  - Maps index.html -> https://shorveernotes.website/
 *  - Maps <subject>/index.html -> https://shorveernotes.website/<subject>/
 *  - Computes real per-file <lastmod> (YYYY-MM-DD) from `git log -1 --format=%cs`
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const BASE = "https://shorveernotes.website";
const EXCLUDE_DIRS = new Set([".git", ".github", "node_modules", "packaging", "scripts", "__pycache__"]);

function walkHtml(dir, list = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (EXCLUDE_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkHtml(full, list);
    } else if (entry.isFile() && entry.name.endsWith(".html")) {
      list.push(full);
    }
  }
  return list;
}

function getGitLastMod(relPath) {
  try {
    const out = execFileSync("git", ["log", "-1", "--format=%cs", "--", relPath], {
      cwd: REPO,
      encoding: "utf8"
    }).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(out)) return out;
  } catch {}
  return new Date(fs.statSync(path.join(REPO, relPath)).mtimeMs).toISOString().slice(0, 10);
}

function toCanonicalUrl(relPosix) {
  if (relPosix === "index.html") return `${BASE}/`;
  if (relPosix.endsWith("/index.html")) {
    return `${BASE}/${relPosix.slice(0, -"index.html".length)}`;
  }
  return `${BASE}/${relPosix}`;
}

function getPriority(relPosix) {
  if (relPosix === "index.html") return "1.0";
  if (/^(physics|chemistry|mathematics|english)\/index\.html$/.test(relPosix)) return "0.9";
  if (relPosix === "quiz.html" || relPosix === "study-material.html" || relPosix === "pyq.html" || relPosix === "notes.html") return "0.9";
  return "0.8";
}

const files = walkHtml(REPO).sort();
const urls = [];
const skippedNoindex = [];

for (const full of files) {
  const relPosix = path.relative(REPO, full).split(path.sep).join("/");
  const html = fs.readFileSync(full, "utf8");
  const robotsMatches = [...html.matchAll(/<meta\s+name=["']robots["']\s+content=["']([^"']+)["']/gi)];
  const hasNoindex = robotsMatches.some((m) => /\bnoindex\b/i.test(m[1]));
  if (hasNoindex) {
    skippedNoindex.push(relPosix);
    continue;
  }
  const loc = toCanonicalUrl(relPosix);
  const lastmod = getGitLastMod(relPosix);
  const priority = getPriority(relPosix);
  urls.push({ loc, lastmod, priority });
}

// Sort root first, then hubs, then alphabetical
urls.sort((a, b) => Number(b.priority) - Number(a.priority) || a.loc.localeCompare(b.loc));

const xmlLines = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...urls.map((u) => `  <url><loc>${u.loc}</loc><lastmod>${u.lastmod}</lastmod><priority>${u.priority}</priority></url>`),
  "</urlset>",
  ""
];

const xml = xmlLines.join("\n");
fs.writeFileSync(path.join(REPO, "sitemap.xml"), xml, "utf8");
fs.writeFileSync(path.join(REPO, "sitemap-main.xml"), xml, "utf8");

console.log(JSON.stringify({ totalUrls: urls.length, skippedNoindex, uniqueLastmods: new Set(urls.map((u) => u.lastmod)).size }, null, 2));
