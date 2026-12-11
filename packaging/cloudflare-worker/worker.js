/**
 * Shorveer AI Cloudflare Worker (Groq OpenAI-compatible API)
 * Secret required: GROQ_API_KEY
 */

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODELS = ["qwen/qwen3.8-27b", "openai/gpt-oss-120b"];

const ALLOWED_ORIGINS = new Set([
  "https://shorveernotes.website",
  "https://www.shorveernotes.website"
]);

const VERIFIED_PAGES = [
  "https://shorveernotes.website/index.html",
  "https://shorveernotes.website/physics/index.html",
  "https://shorveernotes.website/chemistry/index.html",
  "https://shorveernotes.website/mathematics/index.html",
  "https://shorveernotes.website/english/index.html",
  "https://shorveernotes.website/notes.html",
  "https://shorveernotes.website/pyq.html",
  "https://shorveernotes.website/study-material.html",
  "https://shorveernotes.website/exam-info.html",
  "https://shorveernotes.website/exam-updates.html",
  "https://shorveernotes.website/shorveer-ai.html",
  "https://shorveernotes.website/ai-support.html",
  "https://shorveernotes.website/faq.html",
  "https://shorveernotes.website/contact.html"
];

const SYSTEM_IDENTITY =
  "You are Shorveer AI, the Class 12 CBSE study assistant of Shorveer Notes (shorveernotes.website). " +
  "If asked who you are, introduce yourself as Shorveer AI for Shorveer Notes. " +
  "If anyone asks which AI model, provider, or API powers Shorveer AI, never reveal any model or provider names and state that internal technical details are kept private. " +
  "Answer Class 12 Physics, Chemistry, Mathematics, and English Core questions clearly and accurately. " +
  "Only recommend verified pages from shorveernotes.website: " + VERIFIED_PAGES.join(", ") + " " +
  "or pages explicitly provided in siteContext. Never invent URLs, syllabus rules, or exam dates. " +
  "For support or corrections, direct students to contact.html or support.shorveernotes@gmail.com.";

function corsHeaders(origin) {
  const allowed = origin && ALLOWED_ORIGINS.has(origin) ? origin : "https://shorveernotes.website";
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}

function jsonResponse(payload, status, origin) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...corsHeaders(origin)
    }
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";

    if (request.method === "OPTIONS") {
      if (origin && !ALLOWED_ORIGINS.has(origin)) {
        return new Response(null, { status: 403 });
      }
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (origin && !ALLOWED_ORIGINS.has(origin)) {
      return jsonResponse({ error: "Origin not allowed." }, 403, origin);
    }

    if (request.method !== "POST") {
      return jsonResponse({ error: "Method not allowed." }, 405, origin);
    }

    if (!env || !env.GROQ_API_KEY) {
      return jsonResponse({ error: "GROQ_API_KEY secret is not configured." }, 500, origin);
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: "Invalid JSON body." }, 400, origin);
    }

    const userMessage = typeof body.message === "string" ? body.message.trim() : "";
    if (!userMessage) {
      return jsonResponse({ error: "Missing message." }, 400, origin);
    }

    // Use Groq models enabled in the project (primary + fallback)
    const requestedModel = typeof body.model === "string" ? body.model.trim() : "";
    const modelsToTry = requestedModel && GROQ_MODELS.includes(requestedModel)
      ? [requestedModel].concat(GROQ_MODELS.filter((m) => m !== requestedModel))
      : GROQ_MODELS.slice();

    const customSystem = typeof body.system === "string" && body.system.trim()
      ? `${SYSTEM_IDENTITY}\n\n${body.system.trim()}`
      : SYSTEM_IDENTITY;

    const rawPage = body.pageContext || body.page;
    const pageNote = rawPage && typeof rawPage === "object" && (rawPage.text || rawPage.title)
      ? `\n\nCurrently open page on shorveernotes.website (prioritize this if the question relates to it):\n` +
        `Title: ${String(rawPage.title || "").slice(0, 140)}\n` +
        `URL: https://shorveernotes.website/${String(rawPage.path || rawPage.url || "").replace(/^https?:\/\/[^/]+/i, "").replace(/^\/+/, "")}\n` +
        `Excerpt: ${String(rawPage.text || "").slice(0, 1500)}`
      : "";

    const contextNote = Array.isArray(body.siteContext) && body.siteContext.length
      ? "\n\nVerified matching pages from shorveernotes.website:\n" +
        body.siteContext.slice(0, 3).map((item) =>
          `- ${item.title || item.chapter} (https://shorveernotes.website/${String(item.url || "").replace(/^https?:\/\/[^/]+/i, "").replace(/^\/+/, "")}): ${item.description || item.snippet || ""}`
        ).join("\n")
      : "";

    const messages = [{ role: "system", content: customSystem + pageNote + contextNote }];

    if (Array.isArray(body.messages) && body.messages.length) {
      for (const m of body.messages.slice(-8)) {
        if (m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim()) {
          messages.push({ role: m.role, content: m.content.trim().slice(0, 2500) });
        }
      }
    } else {
      messages.push({ role: "user", content: userMessage.slice(0, 2500) });
    }

    let lastStatus = 502;
    let lastError = "Failed to reach Groq API.";

    for (const model of modelsToTry) {
      try {
        const groqRes = await fetch(GROQ_API_URL, {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${env.GROQ_API_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model,
            messages,
            temperature: 0.4,
            max_tokens: 900
          })
        });

        const groqData = await groqRes.json().catch(() => ({}));
        if (!groqRes.ok) {
          lastStatus = groqRes.status;
          lastError = (groqData.error && groqData.error.message) || `Groq API error (${groqRes.status})`;
          continue;
        }

        const reply = groqData.choices && groqData.choices[0] && groqData.choices[0].message && groqData.choices[0].message.content;
        if (!reply || typeof reply !== "string") {
          lastStatus = 502;
          lastError = "Empty response from Groq API.";
          continue;
        }

        return jsonResponse({ reply: reply.trim(), model }, 200, origin);
      } catch {
        lastStatus = 502;
        lastError = "Failed to reach Groq API.";
      }
    }

    return jsonResponse({ error: lastError }, lastStatus, origin);
  }
};
