#!/usr/bin/env node
/**
 * Shorveer Notes — Automated CBSE Class 12 Quiz Generator + Critic
 *
 * Scales the question bank toward 500+ unique verified questions per chapter
 * without repetitive filler or unverified AI hallucinations:
 *   1. Picks chapters below --target-per-chapter (lowest count first).
 *   2. Optionally samples local PYQ PDFs (--pyq-dir) via `pdftotext` when available.
 *   3. Generator pass drafts fresh MCQs & Assertion-Reason questions in strict JSON,
 *      avoiding existing prompts in that chapter and respecting rationalised CBSE syllabus.
 *   4. Critic pass independently solves and verifies every question; rejects ambiguous
 *      options, wrong answer indices, or out-of-syllabus topics.
 *   5. Deduplicates via SHA-256 prompt hash, updates assets/quiz-bank/*.json,
 *      manifest.json, content-version.json, and optionally syncs to Cloudflare D1
 *      via /api/quiz/admin/seed (using SHORVEER_SEED_KEY).
 *
 * Zero secrets are stored in this file; all keys come from environment variables:
 *   GROQ_API_KEY, GEMINI_API_KEY, SHORVEER_SEED_KEY
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import dns from "node:dns";
import { execFileSync } from "node:child_process";

dns.setDefaultResultOrder("ipv4first");

const REPO_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const BANK_DIR = path.join(REPO_ROOT, "assets", "quiz-bank");
const VERSION_FILE = path.join(REPO_ROOT, "content-version.json");
const SEED_ENDPOINT = process.env.SHORVEER_SEED_ENDPOINT || "https://shorveernotes.website/api/quiz/admin/seed";

const DELETED_SYLLABUS_GUARD = [
  "Physics: Exclude Communication Systems, Earth's magnetism elements, Cyclotron, Potentiometer, Carbon resistors, LC oscillations, Radioactivity decay law/alpha-beta-gamma, Davisson-Germer, Transistor.",
  "Chemistry: Exclude Solid State, Surface Chemistry, General Principles of Isolation (Metallurgy), p-Block Elements, Polymers, Chemistry in Everyday Life.",
  "Mathematics: Exclude Binary Operations, Rolle's/Lagrange's Mean Value Theorems, Tangents & Normals, Approximations, Equation of a Plane in 3D, Bernoulli Trials & Binomial Distribution.",
  "English: Exclude An Elementary School Classroom in a Slum, Should Wizard Hit Mommy, Evans Tries an O-Level. For Reading Comprehension, every question MUST be 100% self-contained with its own short excerpt inside the prompt."
].join("\n- ");

function parseArgs(argv) {
  const opts = {
    targetPerChapter: 500,
    batchSize: 12,
    maxBatches: 10,
    subject: "all",
    pyqDir: "",
    dryRun: false,
    pushD1: false
  };
  for (const arg of argv.slice(2)) {
    if (arg === "--dry-run") opts.dryRun = true;
    else if (arg === "--push-d1") opts.pushD1 = true;
    else if (arg.startsWith("--target-per-chapter=")) opts.targetPerChapter = Math.max(10, Number(arg.split("=")[1]) || 500);
    else if (arg.startsWith("--batch-size=")) opts.batchSize = Math.min(20, Math.max(4, Number(arg.split("=")[1]) || 12));
    else if (arg.startsWith("--max-batches=")) opts.maxBatches = Math.min(100, Math.max(1, Number(arg.split("=")[1]) || 10));
    else if (arg.startsWith("--subject=")) opts.subject = (arg.split("=")[1] || "all").toLowerCase();
    else if (arg.startsWith("--pyq-dir=")) opts.pyqDir = arg.slice("--pyq-dir=".length);
  }
  return opts;
}

function makeHash(subject, qType, prompt) {
  const norm = `${subject}|${qType}|${prompt.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()}`;
  return crypto.createHash("sha256").update(norm).digest("hex");
}

function extractJsonArray(text) {
  const cleaned = String(text || "").replace(/```json\s*/gi, "").replace(/```/g, "").trim();
  const start = cleaned.indexOf("[");
  const end = cleaned.lastIndexOf("]");
  if (start === -1 || end <= start) throw new Error("No JSON array in LLM output");
  return JSON.parse(cleaned.slice(start, end + 1));
}

function samplePyqExcerpt(pyqDir, subject) {
  if (!pyqDir) return "";
  const subjMap = { physics: "physics", chemistry: "chemistry", mathematics: "math", english: "english" };
  const dir = path.join(pyqDir, subjMap[subject] || subject);
  if (!fs.existsSync(dir)) return "";
  try {
    const pdfs = fs.readdirSync(dir).filter((f) => f.toLowerCase().endsWith(".pdf"));
    if (!pdfs.length) return "";
    const pick = pdfs[Math.floor(Math.random() * pdfs.length)];
    const full = path.join(dir, pick);
    const out = execFileSync("pdftotext", ["-l", "4", full, "-"], { encoding: "utf8", timeout: 8000 });
    return out.replace(/\s+/g, " ").trim().slice(0, 1800);
  } catch {
    return "";
  }
}

async function callGroq(messages, temperature = 0.4) {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error("GROQ_API_KEY missing");
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
      temperature,
      max_tokens: 4096,
      messages
    }),
    signal: AbortSignal.timeout(45000)
  });
  if (!res.ok) {
    const errText = await res.text();
    const err = new Error(`Groq HTTP ${res.status}: ${errText.slice(0, 200)}`);
    err.status = res.status;
    throw err;
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content || "";
}

async function callGemini(messages, temperature = 0.4) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY missing");
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const systemMsg = messages.find((m) => m.role === "system")?.content || "";
  const userText = messages.filter((m) => m.role !== "system").map((m) => m.content).join("\n\n");
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: systemMsg ? { parts: [{ text: systemMsg }] } : undefined,
      contents: [{ role: "user", parts: [{ text: userText }] }],
      generationConfig: { temperature, maxOutputTokens: 4096 }
    }),
    signal: AbortSignal.timeout(45000)
  });
  if (!res.ok) {
    const errText = await res.text();
    const err = new Error(`Gemini HTTP ${res.status}: ${errText.slice(0, 200)}`);
    err.status = res.status;
    throw err;
  }
  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || "";
}

async function callWithFallback(messages, temperature) {
  const providers = [];
  if (process.env.GROQ_API_KEY) providers.push(["groq", callGroq]);
  if (process.env.GEMINI_API_KEY) providers.push(["gemini", callGemini]);
  if (!providers.length) throw new Error("Set GROQ_API_KEY and/or GEMINI_API_KEY");

  let lastErr;
  for (const [name, fn] of providers) {
    try {
      return await fn(messages, temperature);
    } catch (err) {
      lastErr = err;
      console.warn(`[WARN] Provider ${name} failed: ${err.message}`);
    }
  }
  throw lastErr;
}

async function generateBatch({ subject, chapterSlug, chapterTitle, count, existingSnippets, pyqExcerpt }) {
  const arCount = Math.max(2, Math.round(count * 0.25));
  const mcqCount = count - arCount;
  const sysPrompt = `You are a senior CBSE Class 12 NCERT question author. Output ONLY a valid JSON array with zero prose outside JSON.`;
  const userPrompt = `Create ${count} completely NEW, non-repetitive CBSE Class 12 questions (${mcqCount} "mcq" and ${arCount} "assertion_reason") for:
- Subject: ${subject}
- Chapter: ${chapterTitle} (slug: ${chapterSlug})

Strict rules:
- Follow ONLY rationalised CBSE Class 12 NCERT syllabus:
- ${DELETED_SYLLABUS_GUARD}
- Do NOT repeat concepts or wording already covered in these sample existing prompts:
${existingSnippets.slice(0, 25).map((s) => `  * ${s}`).join("\n")}
${pyqExcerpt ? `\nReference style/level excerpt from official CBSE PYQ paper:\n${pyqExcerpt}\n` : ""}
- Every item must be a JSON object with exact keys:
  "qType": "mcq" or "assertion_reason"
  "prompt": string (use LaTeX $...$ for math/chem formulas; for assertion_reason start with "Assertion (A): ... Reason (R): ...")
  "options": array of 4 distinct non-empty strings (for assertion_reason use standard 4 A-R choices)
  "answer": integer 0, 1, 2, or 3
  "explanation": concise 1-2 sentence verification/derivation
Return ONLY the JSON array.`;

  const raw = await callWithFallback(
    [
      { role: "system", content: sysPrompt },
      { role: "user", content: userPrompt }
    ],
    0.55
  );
  return extractJsonArray(raw);
}

async function criticVerifyBatch({ subject, chapterTitle, candidates }) {
  const sysPrompt = `You are a strict CBSE Class 12 Subject Examiner & Critic. Verify every question independently by solving it step-by-step. Output ONLY a JSON array.`;
  const userPrompt = `Audit these ${candidates.length} ${subject} ("${chapterTitle}") questions.
Reject any question that:
1. Has a calculation error, wrong formula, ambiguous wording, or multiple valid answers.
2. Has an incorrect "answer" index (0..3) or duplicate options.
3. Belongs to deleted CBSE syllabus topics (${DELETED_SYLLABUS_GUARD.replace(/\n- /g, "; ")}).
4. Is non-standalone (e.g., refers to an unseen passage/figure not included in "prompt").

Input JSON:
${JSON.stringify(candidates)}

Return a JSON array of objects with exact schema:
[{ "index": 0, "valid": true, "reason": "verified" }, ...]`;

  const raw = await callWithFallback(
    [
      { role: "system", content: sysPrompt },
      { role: "user", content: userPrompt }
    ],
    0.1
  );
  const verdicts = extractJsonArray(raw);
  const validIndices = new Set(verdicts.filter((v) => v && v.valid === true).map((v) => v.index));
  return candidates.filter((_, idx) => validIndices.has(idx));
}

async function pushToD1(items) {
  const seedKey = process.env.SHORVEER_SEED_KEY;
  if (!seedKey) throw new Error("SHORVEER_SEED_KEY is required for --push-d1");
  const CHUNK = 50;
  let pushed = 0;
  for (let i = 0; i < items.length; i += CHUNK) {
    const chunk = items.slice(i, i + CHUNK).map((q) => ({ ...q, source: "ai_critic_verified" }));
    let ok = false;
    let lastErr;
    for (let attempt = 1; attempt <= 5; attempt++) {
      try {
        const res = await fetch(SEED_ENDPOINT, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${seedKey}`
          },
          body: JSON.stringify(chunk),
          signal: AbortSignal.timeout(20000)
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
        ok = true;
        break;
      } catch (err) {
        lastErr = err;
        await new Promise((r) => setTimeout(r, 500 * Math.pow(2, attempt - 1)));
      }
    }
    if (!ok) throw lastErr;
    pushed += chunk.length;
  }
  return pushed;
}

function rebuildManifest(allBanks) {
  const subjectTotals = {};
  const rowMap = new Map();
  for (const [subject, items] of Object.entries(allBanks)) {
    subjectTotals[subject] = items.length;
    for (const q of items) {
      const key = `${q.subject}|${q.chapterSlug}|${q.qType}`;
      const cur = rowMap.get(key) || {
        subject: q.subject,
        chapter_slug: q.chapterSlug,
        chapter_title: q.chapterTitle,
        q_type: q.qType,
        cnt: 0
      };
      cur.cnt++;
      rowMap.set(key, cur);
    }
  }
  return {
    total: Object.values(subjectTotals).reduce((a, b) => a + b, 0),
    subjectTotals,
    rows: Array.from(rowMap.values()).sort(
      (a, b) =>
        a.subject.localeCompare(b.subject) ||
        a.chapter_slug.localeCompare(b.chapter_slug) ||
        a.q_type.localeCompare(b.q_type)
    )
  };
}

async function main() {
  const opts = parseArgs(process.argv);
  const manifest = JSON.parse(fs.readFileSync(path.join(BANK_DIR, "manifest.json"), "utf8"));
  const subjects = opts.subject === "all" ? ["physics", "chemistry", "mathematics", "english"] : [opts.subject];

  const allBanks = {};
  for (const s of ["physics", "chemistry", "mathematics", "english"]) {
    allBanks[s] = JSON.parse(fs.readFileSync(path.join(BANK_DIR, `${s}.json`), "utf8"));
  }

  // Compute current per-chapter counts (all q_types combined)
  const chapterMeta = new Map();
  for (const r of manifest.rows) {
    if (!subjects.includes(r.subject)) continue;
    const key = `${r.subject}|${r.chapter_slug}`;
    const cur = chapterMeta.get(key) || { subject: r.subject, chapterSlug: r.chapter_slug, chapterTitle: r.chapter_title, count: 0 };
    cur.count += r.cnt;
    chapterMeta.set(key, cur);
  }

  const queue = Array.from(chapterMeta.values())
    .filter((c) => c.count < opts.targetPerChapter)
    .sort((a, b) => a.count - b.count);

  if (opts.dryRun) {
    console.log(
      JSON.stringify(
        {
          mode: "dry-run",
          targetPerChapter: opts.targetPerChapter,
          chaptersBelowTarget: queue.length,
          lowestFive: queue.slice(0, 5),
          totalNeeded: queue.reduce((s, c) => s + (opts.targetPerChapter - c.count), 0),
          providersConfigured: {
            groq: Boolean(process.env.GROQ_API_KEY),
            gemini: Boolean(process.env.GEMINI_API_KEY),
            d1SeedKey: Boolean(process.env.SHORVEER_SEED_KEY)
          }
        },
        null,
        2
      )
    );
    return;
  }

  if (!queue.length) {
    console.log(`All selected chapters already meet >= ${opts.targetPerChapter} questions!`);
    return;
  }

  const newlyAccepted = [];
  const seenHashes = new Set();
  for (const items of Object.values(allBanks)) {
    for (const q of items) {
      seenHashes.add(makeHash(q.subject, q.qType, q.prompt));
    }
  }

  const batchesToRun = Math.min(opts.maxBatches, queue.length);
  for (let i = 0; i < batchesToRun; i++) {
    const ch = queue[i];
    const need = Math.min(opts.batchSize, opts.targetPerChapter - ch.count);
    const existingSnippets = allBanks[ch.subject]
      .filter((q) => q.chapterSlug === ch.chapterSlug)
      .slice(-25)
      .map((q) => q.prompt.replace(/\s+/g, " ").slice(0, 110));

    const pyqExcerpt = samplePyqExcerpt(opts.pyqDir, ch.subject);
    console.log(`[${i + 1}/${batchesToRun}] Generating ${need} Qs for ${ch.subject}/${ch.chapterSlug} (current: ${ch.count})...`);

    let candidates;
    try {
      candidates = await generateBatch({ ...ch, count: need, existingSnippets, pyqExcerpt });
    } catch (err) {
      console.error(`[STOP] Generator failed: ${err.message}`);
      break;
    }

    const structurallyValid = candidates.filter(
      (q) =>
        q &&
        ["mcq", "assertion_reason"].includes(q.qType) &&
        typeof q.prompt === "string" &&
        q.prompt.trim().length >= 10 &&
        Array.isArray(q.options) &&
        q.options.length === 4 &&
        q.options.every((o) => typeof o === "string" && o.trim()) &&
        new Set(q.options.map((o) => o.trim().toLowerCase())).size === 4 &&
        Number.isInteger(q.answer) &&
        q.answer >= 0 &&
        q.answer <= 3 &&
        typeof q.explanation === "string" &&
        q.explanation.trim().length > 0
    );

    if (!structurallyValid.length) {
      console.warn("[WARN] Zero structurally valid candidates in batch; skipping.");
      continue;
    }

    let verified;
    try {
      verified = await criticVerifyBatch({ ...ch, candidates: structurallyValid });
    } catch (err) {
      console.error(`[WARN] Critic pass failed (${err.message}); discarding unverified batch.`);
      continue;
    }

    let batchAdded = 0;
    for (const q of verified) {
      const fullHash = makeHash(ch.subject, q.qType, q.prompt);
      if (seenHashes.has(fullHash)) continue;
      seenHashes.add(fullHash);
      const entry = {
        subject: ch.subject,
        chapterSlug: ch.chapterSlug,
        chapterTitle: ch.chapterTitle,
        qType: q.qType,
        prompt: q.prompt.trim(),
        options: q.options.map((o) => o.trim()),
        answer: q.answer,
        explanation: q.explanation.trim(),
        maxMarks: 1,
        id: "ib_" + fullHash.slice(0, 16)
      };
      allBanks[ch.subject].push(entry);
      newlyAccepted.push({ ...entry, questionHash: fullHash });
      batchAdded++;
    }
    console.log(`  -> Critic verified ${verified.length}/${structurallyValid.length}; added ${batchAdded} unique.`);
  }

  if (!newlyAccepted.length) {
    console.log("No new unique verified questions added in this run.");
    return;
  }

  for (const [subj, items] of Object.entries(allBanks)) {
    fs.writeFileSync(path.join(BANK_DIR, `${subj}.json`), JSON.stringify(items), "utf8");
  }
  const newManifest = rebuildManifest(allBanks);
  fs.writeFileSync(path.join(BANK_DIR, "manifest.json"), JSON.stringify(newManifest), "utf8");

  if (fs.existsSync(VERSION_FILE)) {
    const v = JSON.parse(fs.readFileSync(VERSION_FILE, "utf8"));
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, ".");
    const seq = v.version?.startsWith(today) ? (Number(v.version.split(".")[3] || "0") + 1) : 1;
    v.version = `${today}.${seq}`;
    v.updatedAt = new Date().toISOString();
    v.summary = `Automated Critic-verified expansion: +${newlyAccepted.length} questions (Inbuilt total ${newManifest.total}).`;
    fs.writeFileSync(VERSION_FILE, JSON.stringify(v, null, 2) + "\n", "utf8");
  }

  let d1Pushed = 0;
  if (opts.pushD1) {
    d1Pushed = await pushToD1(newlyAccepted);
  }

  console.log(JSON.stringify({ added: newlyAccepted.length, manifestTotal: newManifest.total, d1Pushed }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
