(function () {
  "use strict";

  const QUIZ_API = "https://shorveernotes.website/api/quiz";

  // Remove any AI overlay DOM if an extension/cache injects one
  function purgeAiOverlays() {
    ["shorveer-ai-fab", "shorveer-ai-drawer", "snAiWidget"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.remove();
    });
  }
  purgeAiOverlays();

  const alertBanner = document.getElementById("alertBanner");
  const heroStrip = document.getElementById("heroStrip");
  const hubTabs = document.getElementById("hubTabs");
  const tabSetup = document.getElementById("tabSetup");
  const tabBattle = document.getElementById("tabBattle");
  const tabLeaderboard = document.getElementById("tabLeaderboard");
  const tabCertificates = document.getElementById("tabCertificates");
  const tabProfile = document.getElementById("tabProfile");
  const quizArena = document.getElementById("quizArena");
  const quizReview = document.getElementById("quizReview");

  const battleLobby = document.getElementById("battleLobby");
  const battleWaiting = document.getElementById("battleWaiting");
  const battleSlotChips = document.getElementById("battleSlotChips");
  const battleSlotDesc = document.getElementById("battleSlotDesc");
  const battleSubjectChips = document.getElementById("battleSubjectChips");
  const battleMatchBtn = document.getElementById("battleMatchBtn");
  const battleCreateRoomBtn = document.getElementById("battleCreateRoomBtn");
  const battleJoinCode = document.getElementById("battleJoinCode");
  const battleJoinBtn = document.getElementById("battleJoinBtn");
  const battleWaitEyebrow = document.getElementById("battleWaitEyebrow");
  const battleRoomCodeText = document.getElementById("battleRoomCodeText");
  const battleWaitStatus = document.getElementById("battleWaitStatus");
  const battleCopyCodeBtn = document.getElementById("battleCopyCodeBtn");
  const battleCancelBtn = document.getElementById("battleCancelBtn");

  const claimMonthInput = document.getElementById("claimMonthInput");
  const claimCertBtn = document.getElementById("claimCertBtn");
  const myCertsList = document.getElementById("myCertsList");
  const verifyCertInput = document.getElementById("verifyCertInput");
  const verifyCertBtn = document.getElementById("verifyCertBtn");
  const verifyCertResult = document.getElementById("verifyCertResult");
  const certCanvas = document.getElementById("certCanvas");

  const navAuthArea = document.getElementById("navAuthArea");
  const kpiTotalBank = document.getElementById("kpiTotalBank");
  const kpiUnseen = document.getElementById("kpiUnseen");

  const subjectChips = document.getElementById("subjectChips");
  const quizModeChips = document.getElementById("quizModeChips");
  const setupModeSub = document.getElementById("setupModeSub");
  const chapterSelect = document.getElementById("chapterSelect");
  const formatChips = document.getElementById("formatChips");
  const countChips = document.getElementById("countChips");
  const setupAvailability = document.getElementById("setupAvailability");
  const startQuizBtn = document.getElementById("startQuizBtn");

  const lbPeriodChips = document.getElementById("lbPeriodChips");
  const lbPeriodBadge = document.getElementById("lbPeriodBadge");
  const lbTableBody = document.getElementById("lbTableBody");

  const profileSignedOut = document.getElementById("profileSignedOut");
  const profileSignedIn = document.getElementById("profileSignedIn");
  const stQuizzes = document.getElementById("stQuizzes");
  const stAcc = document.getElementById("stAcc");
  const stXp = document.getElementById("stXp");
  const stStreak = document.getElementById("stStreak");
  const stBattles = document.getElementById("stBattles");
  const historyList = document.getElementById("historyList");
  const subjectStatsList = document.getElementById("subjectStatsList");

  const arenaTimer = document.getElementById("arenaTimer");
  const arenaProgress = document.getElementById("arenaProgress");
  const arenaWarnPill = document.getElementById("arenaWarnPill");
  const submitQuizBtn = document.getElementById("submitQuizBtn");
  const arenaPalette = document.getElementById("arenaPalette");
  const arenaMeta = document.getElementById("arenaMeta");
  const arenaPrompt = document.getElementById("arenaPrompt");
  const arenaInputArea = document.getElementById("arenaInputArea");
  const prevQBtn = document.getElementById("prevQBtn");
  const nextQBtn = document.getElementById("nextQBtn");

  const reviewSubtitle = document.getElementById("reviewSubtitle");
  const backToArenaBtn = document.getElementById("backToArenaBtn");
  const revScore = document.getElementById("revScore");
  const revAcc = document.getElementById("revAcc");
  const revXp = document.getElementById("revXp");
  const revWarn = document.getElementById("revWarn");
  const reviewCards = document.getElementById("reviewCards");

  let metaRows = [];
  let rankedMetaRows = [];
  let inbuiltMetaRows = [];
  let rankedTotalBank = 0;
  let rankedSeenCount = 0;
  let inbuiltTotalBank = 0;
  let quizPlayMode = "inbuilt"; // "inbuilt" (no API) | "ranked" (Cloudflare)
  const inbuiltCache = {};
  const INBUILT_SEEN_KEY = "sn_inbuilt_seen_v1";

  let selectedSubject = "physics";
  let selectedChapter = "all";
  let selectedTypes = new Set(["mcq"]);
  let selectedCount = 10;
  let activePeriod = "daily";

  let activeQuiz = null; // { mode: 'inbuilt'|'solo'|'battle', attemptId, battleId, expiresAt, questions, answers, currentIdx, tabSwitches, submitting }
  let timerInterval = null;
  let battlePollTimer = null;
  let activeWaitingBattleId = null;
  let battleSubject = "physics";
  let battleSlot = "ranked"; // "ranked" | "friendly"
  let lastTabEventAt = 0;

  function showBanner(msg, kind = "warn") {
    if (!msg) {
      alertBanner.hidden = true;
      alertBanner.textContent = "";
      return;
    }
    alertBanner.className = "qz-banner " + kind;
    alertBanner.textContent = msg;
    alertBanner.hidden = false;
  }

  function renderMath(el) {
    if (!el || typeof window.renderMathInElement !== "function") return;
    try {
      window.renderMathInElement(el, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "$", right: "$", display: false },
          { left: "\\(", right: "\\)", display: false },
          { left: "\\[", right: "\\]", display: true }
        ],
        throwOnError: false
      });
    } catch {}
  }

  async function apiFetch(path, opts = {}, requireAuth = false) {
    const headers = { "Content-Type": "application/json", ...(opts.headers || {}) };
    if (window.Clerk?.session) {
      const token = await window.Clerk.session.getToken();
      if (token) headers["Authorization"] = "Bearer " + token;
    } else if (requireAuth) {
      throw new Error("Please sign in with your Shorveer account first.");
    }
    const res = await fetch(QUIZ_API + path, { ...opts, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Request failed (" + res.status + ")");
    return data;
  }

  function switchHubTab(tabName) {
    quizArena.hidden = true;
    quizReview.hidden = true;
    heroStrip.hidden = false;
    hubTabs.hidden = false;

    tabSetup.hidden = tabName !== "setup";
    tabBattle.hidden = tabName !== "battle";
    tabLeaderboard.hidden = tabName !== "leaderboard";
    tabCertificates.hidden = tabName !== "certificates";
    tabProfile.hidden = tabName !== "profile";

    hubTabs.querySelectorAll(".qz-tab").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName);
    });

    if (tabName === "leaderboard") loadLeaderboard(activePeriod);
    if (tabName === "profile") loadProfile();
    if (tabName === "certificates") loadCertificatesTab();
  }

  function rebuildChapterOptions() {
    const prev = chapterSelect.value;
    chapterSelect.textContent = "";
    const allOpt = document.createElement("option");
    allOpt.value = "all";
    allOpt.textContent = selectedSubject === "all" ? "Full Class 12 Syllabus (All Subjects & Chapters)" : "Full Subject (All Chapters)";
    chapterSelect.appendChild(allOpt);

    if (selectedSubject !== "all") {
      const map = new Map();
      for (const r of metaRows) {
        if (r.subject !== selectedSubject) continue;
        if (!map.has(r.chapter_slug)) {
          map.set(r.chapter_slug, { slug: r.chapter_slug, title: r.chapter_title, total: 0 });
        }
        map.get(r.chapter_slug).total += Number(r.cnt || 0);
      }
      const list = Array.from(map.values()).sort((a, b) => a.title.localeCompare(b.title, undefined, { numeric: true }));
      for (const ch of list) {
        const opt = document.createElement("option");
        opt.value = ch.slug;
        opt.textContent = `${ch.title} (${ch.total} Qs)`;
        chapterSelect.appendChild(opt);
      }
      chapterSelect.value = map.has(prev) ? prev : "all";
    } else {
      chapterSelect.value = "all";
    }
    selectedChapter = chapterSelect.value;
    updateAvailabilityText();
  }

  function getInbuiltSeenSet() {
    try { return new Set(JSON.parse(localStorage.getItem(INBUILT_SEEN_KEY) || "[]")); } catch { return new Set(); }
  }
  function saveInbuiltSeen(ids) {
    try {
      const s = getInbuiltSeenSet();
      ids.forEach((id) => s.add(id));
      localStorage.setItem(INBUILT_SEEN_KEY, JSON.stringify(Array.from(s).slice(-3000)));
    } catch {}
  }

  function shuffleArray(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  async function loadInbuiltManifest() {
    try {
      const res = await fetch("assets/quiz-bank/manifest.json");
      if (!res.ok) return;
      const m = await res.json();
      inbuiltMetaRows = m.rows || [];
      inbuiltTotalBank = Number(m.total || 0);
      if (quizPlayMode === "inbuilt") {
        metaRows = inbuiltMetaRows;
        updateKpis();
        rebuildChapterOptions();
      }
    } catch {}
  }

  function updateKpis() {
    if (quizPlayMode === "inbuilt") {
      const total = inbuiltTotalBank || inbuiltMetaRows.reduce((a, r) => a + Number(r.cnt || 0), 0);
      kpiTotalBank.textContent = String(total || "—");
      kpiUnseen.textContent = total ? String(Math.max(0, total - getInbuiltSeenSet().size)) : "—";
    } else {
      kpiTotalBank.textContent = String(rankedTotalBank || "—");
      kpiUnseen.textContent = rankedTotalBank ? String(Math.max(0, rankedTotalBank - rankedSeenCount)) : "—";
    }
  }

  function updateAvailabilityText() {
    let totalMatching = 0;
    const byType = { mcq: 0, assertion_reason: 0, short_answer: 0 };
    for (const r of metaRows) {
      if (selectedSubject !== "all" && r.subject !== selectedSubject) continue;
      if (selectedChapter !== "all" && r.chapter_slug !== selectedChapter) continue;
      const c = Number(r.cnt || 0);
      byType[r.q_type] = (byType[r.q_type] || 0) + c;
      if (selectedTypes.has(r.q_type)) totalMatching += c;
    }
    if (quizPlayMode === "inbuilt") {
      setupAvailability.textContent = `Inbuilt bank (No API · Offline): ${totalMatching} questions in selection (MCQ: ${byType.mcq}, Assertion–Reason: ${byType.assertion_reason}, Short Answer: ${byType.short_answer}). Scores & explanations run 100% locally in your browser.`;
    } else {
      setupAvailability.textContent = `Online Ranked bank in selection: ${totalMatching} questions (MCQ: ${byType.mcq}, Assertion–Reason: ${byType.assertion_reason}, Short Answer: ${byType.short_answer}). Unseen questions auto-refill online.`;
    }
  }

  function updateQuizModeUi() {
    const isInbuilt = quizPlayMode === "inbuilt";
    metaRows = isInbuilt ? inbuiltMetaRows : (rankedMetaRows.length ? rankedMetaRows : inbuiltMetaRows);
    if (!startQuizBtn.disabled) {
      startQuizBtn.textContent = isInbuilt ? "Start Inbuilt Practice (No API) →" : "Start Ranked Quiz →";
    }
    if (setupModeSub) {
      setupModeSub.textContent = isInbuilt
        ? "Inbuilt Practice (No API · No Cloudflare · Works Offline): instant scoring & detailed review in your browser (0 Ranked XP, no Certificate)."
        : "Online Ranked Mode: Cloudflare-verified quizzes that award Ranked XP, Leaderboard rank, and Monthly Top-3 Certificates.";
    }
    updateKpis();
    rebuildChapterOptions();
  }

  async function loadMeta() {
    loadInbuiltManifest();
    try {
      const data = await apiFetch("/meta", { method: "GET" }, false);
      rankedMetaRows = data.rows || [];
      rankedTotalBank = rankedMetaRows.reduce((acc, r) => acc + Number(r.cnt || 0), 0);
      rankedSeenCount = window.Clerk?.user ? Number(data.seenCount || 0) : 0;
      if (quizPlayMode === "ranked") {
        metaRows = rankedMetaRows;
        updateKpis();
        rebuildChapterOptions();
      }
      if (data.proxyWarning) {
        showBanner("Proxy or VPN detected on your connection. Please disable VPN/Proxy before starting online ranked quizzes or 1v1 ranked battles.", "warn");
      }
    } catch (err) {
      if (quizPlayMode === "ranked") {
        showBanner("Could not reach online quiz API (" + err.message + "). Switched to Inbuilt Practice mode (works offline!).", "warn");
        quizPlayMode = "inbuilt";
        if (quizModeChips) {
          quizModeChips.querySelectorAll(".qz-chip").forEach((c) => c.classList.toggle("active", c.dataset.qmode === "inbuilt"));
        }
        updateQuizModeUi();
      }
    }
  }

  async function loadLeaderboard(period) {
    activePeriod = period;
    lbPeriodChips.querySelectorAll(".qz-chip").forEach((c) => c.classList.toggle("active", c.dataset.period === period));
    lbTableBody.textContent = "";
    const loadingTr = document.createElement("tr");
    const loadingTd = document.createElement("td");
    loadingTd.colSpan = 5;
    loadingTd.textContent = "Loading leaderboard…";
    loadingTr.appendChild(loadingTd);
    lbTableBody.appendChild(loadingTr);

    try {
      const data = await apiFetch("/leaderboard?period=" + encodeURIComponent(period), { method: "GET" }, false);
      lbPeriodBadge.textContent = `IST Period: ${data.periodKey}`;
      lbTableBody.textContent = "";
      const entries = data.entries || [];
      if (entries.length === 0) {
        const tr = document.createElement("tr");
        const td = document.createElement("td");
        td.colSpan = 5;
        td.textContent = "No ranked quizzes completed in this period yet — be the #1 student on the board!";
        tr.appendChild(td);
        lbTableBody.appendChild(tr);
        return;
      }
      for (const e of entries) {
        const tr = document.createElement("tr");
        const tdRank = document.createElement("td");
        tdRank.style.fontWeight = "800";
        tdRank.textContent = e.rank <= 3 ? ["🥇 #1", "🥈 #2", "🥉 #3"][e.rank - 1] : "#" + e.rank;

        const tdName = document.createElement("td");
        tdName.style.cssText = "display:flex;align-items:center;gap:10px;";
        const avSpan = document.createElement("span");
        avSpan.className = "sn-lb-av" + (e.isGoldElite ? " gold" : "");
        if (typeof e.customAvatar === "string" && /^data:image\/(png|jpeg|webp);base64,/.test(e.customAvatar)) {
          const img = document.createElement("img");
          img.src = e.customAvatar;
          img.alt = "";
          avSpan.appendChild(img);
        } else {
          avSpan.textContent = e.avatarIcon || "🎓";
        }
        const nameWrap = document.createElement("div");
        const nm = document.createElement("div");
        nm.style.fontWeight = "700";
        if (e.isGoldElite) nm.className = "sn-gold-name";
        nm.textContent = e.displayName;
        const lv = document.createElement("div");
        lv.style.cssText = "font-size:11px;color:var(--muted);";
        lv.textContent = `Lvl ${e.level || 1} · ${e.levelTitle || "Scholar"}`;
        nameWrap.append(nm, lv);
        tdName.append(avSpan, nameWrap);

        const tdQ = document.createElement("td");
        tdQ.textContent = String(e.quizzes);

        const tdAcc = document.createElement("td");
        tdAcc.textContent = e.accuracy + "%";

        const tdXp = document.createElement("td");
        tdXp.style.fontWeight = "800";
        tdXp.style.color = "var(--emerald)";
        tdXp.textContent = e.xp + " XP";

        tr.append(tdRank, tdName, tdQ, tdAcc, tdXp);
        lbTableBody.appendChild(tr);
      }
    } catch (err) {
      lbTableBody.textContent = "";
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 5;
      td.textContent = "Failed to load leaderboard: " + err.message;
      tr.appendChild(td);
      lbTableBody.appendChild(tr);
    }
  }

  async function loadProfile() {
    if (!window.Clerk?.user) {
      profileSignedOut.hidden = false;
      profileSignedIn.hidden = true;
      return;
    }
    profileSignedOut.hidden = true;
    profileSignedIn.hidden = false;
    historyList.textContent = "Loading profile…";
    subjectStatsList.textContent = "";

    try {
      const data = await apiFetch("/profile", { method: "GET" }, true);
      const st = data.stats || {};
      const answered = Number(st.questions_answered || 0);
      const correct = Number(st.questions_correct || 0);
      const acc = answered > 0 ? Math.round((correct / answered) * 100) : 0;

      stQuizzes.textContent = String(st.quizzes_completed || 0);
      stAcc.textContent = acc + "%";
      stXp.textContent = String(st.total_xp || 0);
      stStreak.textContent = (st.current_streak || 0) + "d";
      stBattles.textContent = `${st.battles_won || 0} / ${st.battles_lost || 0} / ${st.battles_drawn || 0}`;

      historyList.textContent = "";
      const attempts = data.recentAttempts || [];
      if (attempts.length === 0) {
        const emptyP = document.createElement("p");
        emptyP.style.fontSize = "13.5px";
        emptyP.style.color = "var(--muted)";
        emptyP.textContent = "No quizzes completed yet. Start your first quiz from the Start Quiz tab!";
        historyList.appendChild(emptyP);
      } else {
        for (const a of attempts) {
          const row = document.createElement("div");
          row.className = "qz-rule-item";
          row.style.justifyContent = "space-between";
          row.style.alignItems = "center";
          row.style.marginBottom = "8px";

          const left = document.createElement("div");
          const title = document.createElement("div");
          title.style.fontWeight = "700";
          title.style.color = "var(--ink)";
          title.textContent = `${a.subject.toUpperCase()} · ${a.chapter_slug} (${a.score}/${a.max_score})`;

          const sub = document.createElement("div");
          sub.style.fontSize = "12px";
          sub.textContent = `${new Date(a.started_at).toLocaleDateString()} · ${a.xp_earned} XP · Warnings: ${a.tab_switches || 0}`;
          left.append(title, sub);

          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "qz-pill-btn";
          btn.textContent = "Review →";
          btn.addEventListener("click", () => openPastAttempt(a.id));

          row.append(left, btn);
          historyList.appendChild(row);
        }
      }

      const subjMap = JSON.parse(st.subject_stats_json || "{}");
      const keys = Object.keys(subjMap);
      subjectStatsList.textContent = "";
      if (keys.length === 0) {
        const p = document.createElement("p");
        p.style.fontSize = "13.5px";
        p.style.color = "var(--muted)";
        p.textContent = "Subject accuracy bars appear after your first completed quiz.";
        subjectStatsList.appendChild(p);
      } else {
        for (const s of keys) {
          const d = subjMap[s];
          const pct = d.total > 0 ? Math.round((d.correct / d.total) * 100) : 0;
          const item = document.createElement("div");
          item.className = "qz-rule-item";
          item.style.justifyContent = "space-between";
          item.style.marginBottom = "8px";

          const name = document.createElement("strong");
          name.style.color = "var(--ink)";
          name.textContent = s.toUpperCase();

          const val = document.createElement("span");
          val.textContent = `${d.correct}/${d.total} (${pct}%) · ${d.quizzes} quiz(zes)`;
          item.append(name, val);
          subjectStatsList.appendChild(item);
        }
      }
    } catch (err) {
      historyList.textContent = "Error: " + err.message;
    }
  }

  async function openPastAttempt(attemptId) {
    try {
      const data = await apiFetch("/attempt?id=" + encodeURIComponent(attemptId), { method: "GET" }, true);
      showReviewScreen(data);
    } catch (err) {
      showBanner("Could not load quiz review: " + err.message, "err");
    }
  }

  function updateWarnPill() {
    if (!activeQuiz) return;
    const w = activeQuiz.tabSwitches || 0;
    arenaWarnPill.textContent = w === 0 ? "Focus OK (0/3)" : `Focus Warning (${w}/3)`;
    arenaWarnPill.classList.toggle("danger", w > 0);
  }

  function renderActiveQuestion() {
    if (!activeQuiz) return;
    const q = activeQuiz.questions[activeQuiz.currentIdx];
    const total = activeQuiz.questions.length;
    arenaProgress.textContent = `Question ${activeQuiz.currentIdx + 1} of ${total}`;

    // Palette
    arenaPalette.textContent = "";
    activeQuiz.questions.forEach((item, idx) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "qz-qdot";
      if (idx === activeQuiz.currentIdx) b.classList.add("current");
      const ans = activeQuiz.answers[String(item.id)];
      const hasAns = item.qType === "short_answer" ? Boolean(String(ans || "").trim()) : typeof ans === "number";
      if (hasAns) b.classList.add("answered");
      b.textContent = String(idx + 1);
      b.addEventListener("click", () => {
        activeQuiz.currentIdx = idx;
        renderActiveQuestion();
      });
      arenaPalette.appendChild(b);
    });

    // Meta badges
    arenaMeta.textContent = "";
    const b1 = document.createElement("span");
    b1.className = "qz-badge";
    b1.textContent = `${q.subject.toUpperCase()} · ${q.chapterTitle}`;
    const b2 = document.createElement("span");
    b2.className = "qz-badge";
    b2.textContent = q.qType === "assertion_reason" ? "Assertion–Reason (1M)" : q.qType === "short_answer" ? `Short Answer (${q.maxMarks}M)` : "MCQ (1M)";
    const b3 = document.createElement("span");
    b3.className = "qz-badge " + (q.verified ? "ver" : "ai");
    b3.textContent = String(q.source || "").startsWith("cbse_sqp_")
      ? "Official CBSE SQP"
      : (q.verified ? "Shorveer Question Bank" : "AI-Checked Question");
    arenaMeta.append(b1, b2, b3);

    arenaPrompt.textContent = q.prompt;
    renderMath(arenaPrompt);

    arenaInputArea.textContent = "";
    if (q.qType === "short_answer") {
      const ta = document.createElement("textarea");
      ta.className = "qz-textarea";
      ta.placeholder = "Write your concise CBSE board answer here (2–4 sentences or key equations)...";
      ta.value = String(activeQuiz.answers[String(q.id)] || "");
      ta.addEventListener("input", () => {
        activeQuiz.answers[String(q.id)] = ta.value;
      });
      arenaInputArea.appendChild(ta);
    } else {
      const list = document.createElement("div");
      list.className = "qz-opts";
      const letters = ["A", "B", "C", "D"];
      const currentAns = activeQuiz.answers[String(q.id)];
      (q.options || []).forEach((optText, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "qz-opt" + (currentAns === idx ? " selected" : "");
        const keySpan = document.createElement("span");
        keySpan.className = "qz-opt-key";
        keySpan.textContent = letters[idx] || String(idx + 1);
        const textSpan = document.createElement("span");
        textSpan.textContent = optText;
        btn.append(keySpan, textSpan);
        btn.addEventListener("click", () => {
          activeQuiz.answers[String(q.id)] = idx;
          renderActiveQuestion();
        });
        list.appendChild(btn);
      });
      arenaInputArea.appendChild(list);
      renderMath(list);
    }

    prevQBtn.disabled = activeQuiz.currentIdx === 0;
    nextQBtn.textContent = activeQuiz.currentIdx === total - 1 ? "Review & Submit →" : "Next Question →";
  }

  function startCountdownLoop() {
    if (timerInterval) clearInterval(timerInterval);
    const tick = () => {
      if (!activeQuiz) return;
      const leftMs = Math.max(0, activeQuiz.expiresAt - Date.now());
      const sec = Math.ceil(leftMs / 1000);
      const mm = String(Math.floor(sec / 60)).padStart(2, "0");
      const ss = String(sec % 60).padStart(2, "0");
      arenaTimer.textContent = `${mm}:${ss}`;
      arenaTimer.classList.toggle("low", sec <= 30);
      if (leftMs <= 0 && !activeQuiz.submitting) {
        submitActiveQuiz(true);
      }
    };
    tick();
    timerInterval = setInterval(tick, 500);
  }

  async function recordFocusViolation(reason) {
    if (!activeQuiz || activeQuiz.submitting || activeQuiz.mode === "inbuilt") return;
    const now = Date.now();
    if (now - lastTabEventAt < 1200) return;
    lastTabEventAt = now;

    const endpoint = activeQuiz.mode === "battle" ? "/battle/tab-event" : "/tab-event";
    const bodyPayload = activeQuiz.mode === "battle"
      ? { battleId: activeQuiz.battleId, event: reason }
      : { attemptId: activeQuiz.attemptId, event: reason };

    try {
      const res = await apiFetch(endpoint, {
        method: "POST",
        body: JSON.stringify(bodyPayload)
      }, true);
      if (!activeQuiz) return;
      activeQuiz.tabSwitches = Number(res.tabSwitches || 0);
      updateWarnPill();
      showBanner(`Focus lost (${activeQuiz.tabSwitches}/3 warnings). Leaving the quiz 3 times auto-submits with 0 XP!`, "err");
      if (res.shouldAutoSubmit) {
        await submitActiveQuiz(true);
      }
    } catch {}
  }

  async function submitActiveQuiz(autoTriggered = false) {
    if (!activeQuiz || activeQuiz.submitting) return;
    activeQuiz.submitting = true;
    submitQuizBtn.disabled = true;
    submitQuizBtn.textContent = "Grading…";

    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen().catch(() => {});
      }
    } catch {}

    try {
      if (activeQuiz.mode === "inbuilt") {
        const questions = activeQuiz.questions;
        const answers = activeQuiz.answers;
        let score = 0;
        let maxScore = 0;
        let correctCount = 0;
        const results = questions.map((q) => {
          maxScore += Number(q.maxMarks || 1);
          const ans = answers[String(q.id)];
          if (q.qType === "short_answer") {
            const wrote = String(ans || "").trim();
            return {
              id: q.id,
              qType: q.qType,
              prompt: q.prompt,
              yourAnswer: wrote || "(No answer written)",
              correctAnswer: q.modelAnswer,
              explanation: q.explanation || q.modelAnswer,
              isCorrect: wrote.length >= 8,
              marksAwarded: 0,
              maxMarks: q.maxMarks || 2,
              feedback: "Inbuilt Practice self-check — compare your response with the Model Answer below (AI grading runs only in Online Ranked mode).",
              source: "verified_bank",
              verified: 1,
              inbuilt: true
            };
          }
          const hasAns = typeof ans === "number";
          const pickedText = hasAns ? (q.options[ans] || "—") : "(Not answered)";
          const correctIdx = q.shuffledCorrectIdx;
          const isCorrect = hasAns && ans === correctIdx;
          if (isCorrect) {
            score += Number(q.maxMarks || 1);
            correctCount++;
          }
          return {
            id: q.id,
            qType: q.qType,
            prompt: q.prompt,
            yourAnswer: pickedText,
            correctAnswer: q.options[correctIdx],
            explanation: q.explanation,
            isCorrect,
            marksAwarded: isCorrect ? Number(q.maxMarks || 1) : 0,
            maxMarks: q.maxMarks || 1,
            source: "verified_bank",
            verified: 1,
            inbuilt: true
          };
        });
        saveInbuiltSeen(questions.map((q) => q.id));
        activeQuiz = null;
        const accPct = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
        showBanner(`🎉 Inbuilt Practice Complete! Scored ${score}/${maxScore} (${accPct}%) locally — 0 Ranked XP & no Certificate (sign in & pick Online Ranked for XP).`, "info");
        showReviewScreen({
          attemptId: "Inbuilt Practice (Local)",
          score,
          maxScore,
          correctCount,
          totalCount: questions.length,
          xpEarned: 0,
          inbuilt: true,
          tabSwitches: 0,
          cheatFlagged: false,
          results
        });
        updateKpis();
        return;
      }

      if (activeQuiz.mode === "battle") {
        const bId = activeQuiz.battleId;
        await apiFetch("/battle/submit", {
          method: "POST",
          body: JSON.stringify({ battleId: bId, answers: activeQuiz.answers })
        }, true);
        activeQuiz = null;
        showBanner("Answers submitted! Waiting for opponent / final score…", "info");
        pollBattleCompletion(bId);
        return;
      }

      const res = await apiFetch("/submit", {
        method: "POST",
        body: JSON.stringify({
          attemptId: activeQuiz.attemptId,
          answers: activeQuiz.answers
        })
      }, true);
      activeQuiz = null;
      if (autoTriggered && res.cheatFlagged) {
        showBanner("Quiz auto-submitted due to focus/time limit violation (0 XP).", "err");
      } else if (res.leveledUp && res.levelInfo) {
        showBanner(`Level Up! You reached Level ${res.levelInfo.level} (${res.levelInfo.title}) — check your Student Dashboard to equip newly unlocked avatars!`, "info");
      } else {
        showBanner("", "info");
      }
      showReviewScreen(res);
      loadMeta();
    } catch (err) {
      if (activeQuiz) activeQuiz.submitting = false;
      submitQuizBtn.disabled = false;
      submitQuizBtn.textContent = "Finish & Submit";
      showBanner("Submission failed: " + err.message, "err");
    }
  }

  function showReviewScreen(data) {
    heroStrip.hidden = true;
    hubTabs.hidden = true;
    tabSetup.hidden = true;
    tabLeaderboard.hidden = true;
    tabProfile.hidden = true;
    quizArena.hidden = true;
    quizReview.hidden = false;

    const totalQ = Number(data.totalCount || (data.results || []).length || 0);
    const correctQ = Number(data.correctCount || 0);
    const acc = totalQ > 0 ? Math.round((correctQ / totalQ) * 100) : 0;

    revScore.textContent = `${data.score} / ${data.maxScore}`;
    revAcc.textContent = `${acc}%`;
    revXp.textContent = data.inbuilt ? "0 XP (Inbuilt Practice)" : (data.cheatFlagged ? "0 XP (Flagged)" : `+${data.xpEarned} XP`);
    revWarn.textContent = data.inbuilt ? "Practice Mode" : `${data.tabSwitches || 0} / 3`;
    reviewSubtitle.textContent = `Attempt ID: ${data.attemptId} · ${correctQ} of ${totalQ} full-credit answers`;

    reviewCards.textContent = "";
    (data.results || []).forEach((item, idx) => {
      const card = document.createElement("article");
      card.className = "qz-rev-card " + (item.isCorrect ? "ok" : "bad");

      const topRow = document.createElement("div");
      topRow.style.display = "flex";
      topRow.style.justifyContent = "space-between";
      topRow.style.alignItems = "center";
      topRow.style.flexWrap = "wrap";
      topRow.style.gap = "8px";
      topRow.style.marginBottom = "10px";

      const badgeWrap = document.createElement("div");
      badgeWrap.style.display = "flex";
      badgeWrap.style.gap = "6px";
      badgeWrap.style.flexWrap = "wrap";

      const qBadge = document.createElement("span");
      qBadge.className = "qz-badge";
      qBadge.textContent = `Q${idx + 1} · ${item.marksAwarded}/${item.maxMarks} Marks`;

      const srcBadge = document.createElement("span");
      srcBadge.className = "qz-badge " + (item.verified ? "ver" : "ai");
      srcBadge.textContent = String(item.source || "").startsWith("cbse_sqp_")
        ? "Official CBSE SQP"
        : (item.verified ? "Shorveer Question Bank" : "AI-Checked");
      badgeWrap.append(qBadge, srcBadge);

      const flagBtn = document.createElement("button");
      flagBtn.type = "button";
      flagBtn.className = "qz-pill-btn";
      flagBtn.style.fontSize = "12px";
      flagBtn.textContent = "Report Error";
      if (item.inbuilt) flagBtn.hidden = true;
      flagBtn.addEventListener("click", async () => {
        flagBtn.disabled = true;
        try {
          await apiFetch("/flag", {
            method: "POST",
            body: JSON.stringify({ questionId: item.id, reason: "Student flagged answer/wording after review" })
          }, true);
          flagBtn.textContent = "Flagged ✓";
        } catch {
          flagBtn.textContent = "Error";
        }
      });

      topRow.append(badgeWrap, flagBtn);

      const promptEl = document.createElement("div");
      promptEl.style.fontWeight = "700";
      promptEl.style.fontSize = "15.5px";
      promptEl.style.lineHeight = "1.55";
      promptEl.style.whiteSpace = "pre-line";
      promptEl.textContent = item.prompt;

      const grid = document.createElement("div");
      grid.className = "qz-rev-grid";

      const yoursBox = document.createElement("div");
      yoursBox.className = "qz-rev-box";
      const yLbl = document.createElement("strong");
      yLbl.textContent = "Your Answer: ";
      const yVal = document.createElement("span");
      yVal.textContent = item.yourAnswer;
      yoursBox.append(yLbl, yVal);

      const corBox = document.createElement("div");
      corBox.className = "qz-rev-box";
      const cLbl = document.createElement("strong");
      cLbl.textContent = "Correct / Model Answer: ";
      const cVal = document.createElement("span");
      cVal.textContent = item.correctAnswer;
      corBox.append(cLbl, cVal);
      grid.append(yoursBox, corBox);

      const exp = document.createElement("div");
      exp.className = "qz-explain";
      const fb = item.feedback && item.qType === "short_answer" ? `Examiner Feedback: ${item.feedback}\n` : "";
      exp.style.whiteSpace = "pre-line";
      exp.textContent = `${fb}Explanation: ${item.explanation}`;

      card.append(topRow, promptEl, grid, exp);
      reviewCards.appendChild(card);
      renderMath(card);
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Event bindings
  hubTabs.querySelectorAll(".qz-tab").forEach((btn) => {
    btn.addEventListener("click", () => switchHubTab(btn.dataset.tab));
  });

  subjectChips.querySelectorAll(".qz-chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      subjectChips.querySelectorAll(".qz-chip").forEach((c) => c.classList.remove("active"));
      btn.classList.add("active");
      selectedSubject = btn.dataset.subject;
      rebuildChapterOptions();
    });
  });

  chapterSelect.addEventListener("change", () => {
    selectedChapter = chapterSelect.value;
    updateAvailabilityText();
  });

  formatChips.querySelectorAll(".qz-chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      const t = btn.dataset.type;
      if (selectedTypes.has(t)) {
        if (selectedTypes.size === 1) return; // keep at least 1 selected
        selectedTypes.delete(t);
        btn.classList.remove("active");
      } else {
        selectedTypes.add(t);
        btn.classList.add("active");
      }
      updateAvailabilityText();
    });
  });

  countChips.querySelectorAll(".qz-chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      countChips.querySelectorAll(".qz-chip").forEach((c) => c.classList.remove("active"));
      btn.classList.add("active");
      selectedCount = Number(btn.dataset.count) || 10;
    });
  });

  lbPeriodChips.querySelectorAll(".qz-chip").forEach((btn) => {
    btn.addEventListener("click", () => loadLeaderboard(btn.dataset.period));
  });

  if (quizModeChips) {
    quizModeChips.querySelectorAll(".qz-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        quizModeChips.querySelectorAll(".qz-chip").forEach((c) => c.classList.remove("active"));
        btn.classList.add("active");
        quizPlayMode = btn.dataset.qmode === "ranked" ? "ranked" : "inbuilt";
        updateQuizModeUi();
      });
    });
  }

  async function loadInbuiltSubject(sub) {
    if (inbuiltCache[sub]) return inbuiltCache[sub];
    const res = await fetch(`assets/quiz-bank/${sub}.json`);
    if (!res.ok) throw new Error(`Could not load inbuilt ${sub} quiz bank.`);
    const arr = await res.json();
    inbuiltCache[sub] = arr;
    return arr;
  }

  startQuizBtn.addEventListener("click", async () => {
    if (quizPlayMode === "inbuilt") {
      startQuizBtn.disabled = true;
      startQuizBtn.textContent = "Loading Inbuilt Questions…";
      showBanner("", "info");
      purgeAiOverlays();
      try {
        const subs = selectedSubject === "all" ? ["physics", "chemistry", "mathematics", "english"] : [selectedSubject];
        const lists = await Promise.all(subs.map(loadInbuiltSubject));
        const pool = lists.flat().filter((q) => {
          if (selectedChapter !== "all" && q.chapterSlug !== selectedChapter) return false;
          return selectedTypes.has(q.qType);
        });
        if (!pool.length) {
          showBanner("No inbuilt questions match that exact filter yet — try selecting MCQ or All Chapters.", "warn");
          return;
        }
        const seen = getInbuiltSeenSet();
        const unseen = shuffleArray(pool.filter((q) => !seen.has(q.id)));
        const repeat = shuffleArray(pool.filter((q) => seen.has(q.id)));
        const picked = unseen.concat(repeat).slice(0, selectedCount);

        const prepared = picked.map((q) => {
          if (q.qType === "short_answer") {
            return { ...q, verified: 1, source: "verified_bank" };
          }
          const idxs = shuffleArray([0, 1, 2, 3]);
          const shuffledOptions = idxs.map((i) => q.options[i]);
          const shuffledCorrectIdx = idxs.indexOf(q.answer);
          return {
            ...q,
            options: shuffledOptions,
            shuffledCorrectIdx,
            verified: 1,
            source: "verified_bank"
          };
        });

        activeQuiz = {
          mode: "inbuilt",
          attemptId: "inbuilt-" + Date.now(),
          expiresAt: Date.now() + (prepared.length * 45 + 30) * 1000,
          questions: prepared,
          answers: {},
          currentIdx: 0,
          tabSwitches: 0,
          submitting: false
        };

        heroStrip.hidden = true;
        hubTabs.hidden = true;
        tabSetup.hidden = true;
        tabLeaderboard.hidden = true;
        tabProfile.hidden = true;
        quizReview.hidden = true;
        quizArena.hidden = false;
        submitQuizBtn.disabled = false;
        submitQuizBtn.textContent = "Finish & Submit";
        arenaWarnPill.textContent = "Inbuilt · No API";
        arenaWarnPill.classList.remove("danger");
        renderActiveQuestion();
        startCountdownLoop();
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch (err) {
        showBanner("Inbuilt quiz error: " + err.message, "err");
      } finally {
        startQuizBtn.disabled = false;
        updateQuizModeUi();
      }
      return;
    }

    if (!window.Clerk?.user) {
      window.location.href = "account.html?mode=signin&next=" + encodeURIComponent("/quiz.html");
      return;
    }
    startQuizBtn.disabled = true;
    startQuizBtn.textContent = "Preparing Fresh Questions…";
    showBanner("", "info");
    purgeAiOverlays();

    try {
      const u = window.Clerk.user;
      const displayName = u.fullName || u.firstName || (u.primaryEmailAddress?.emailAddress || "").split("@")[0];
      const data = await apiFetch("/start", {
        method: "POST",
        body: JSON.stringify({
          subject: selectedSubject,
          chapter: selectedChapter,
          types: Array.from(selectedTypes),
          count: selectedCount,
          displayName
        })
      }, true);

      activeQuiz = {
        attemptId: data.attemptId,
        expiresAt: data.expiresAt,
        questions: data.questions || [],
        answers: {},
        currentIdx: 0,
        tabSwitches: 0,
        submitting: false
      };

      heroStrip.hidden = true;
      hubTabs.hidden = true;
      tabSetup.hidden = true;
      tabLeaderboard.hidden = true;
      tabProfile.hidden = true;
      quizReview.hidden = true;
      quizArena.hidden = false;
      submitQuizBtn.disabled = false;
      submitQuizBtn.textContent = "Finish & Submit";

      if (data.proxyWarning) {
        showBanner("Proxy/VPN detected — note that 1v1 ranked battles will warn against VPN usage.", "warn");
      }

      try {
        if (document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen().catch(() => {});
        }
      } catch {}

      updateWarnPill();
      renderActiveQuestion();
      startCountdownLoop();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      showBanner("Could not start quiz: " + err.message, "err");
    } finally {
      startQuizBtn.disabled = false;
      updateQuizModeUi();
    }
  });

  prevQBtn.addEventListener("click", () => {
    if (!activeQuiz || activeQuiz.currentIdx === 0) return;
    activeQuiz.currentIdx--;
    renderActiveQuestion();
  });

  nextQBtn.addEventListener("click", () => {
    if (!activeQuiz) return;
    if (activeQuiz.currentIdx < activeQuiz.questions.length - 1) {
      activeQuiz.currentIdx++;
      renderActiveQuestion();
    } else {
      submitActiveQuiz(false);
    }
  });

  submitQuizBtn.addEventListener("click", () => submitActiveQuiz(false));
  backToArenaBtn.addEventListener("click", () => {
    showBanner("", "info");
    switchHubTab("setup");
  });

  // Anti-cheat listeners during active quiz
  document.addEventListener("visibilitychange", () => {
    if (activeQuiz && !activeQuiz.submitting && document.hidden) {
      recordFocusViolation("visibility");
    }
  });
  window.addEventListener("blur", () => {
    if (activeQuiz && !activeQuiz.submitting) {
      recordFocusViolation("blur");
    }
  });
  quizArena.addEventListener("contextmenu", (e) => {
    if (activeQuiz) e.preventDefault();
  });
  quizArena.addEventListener("copy", (e) => {
    if (activeQuiz) e.preventDefault();
  });
  document.addEventListener("keydown", (e) => {
    if (!activeQuiz) return;
    if ((e.ctrlKey || e.metaKey) && ["c", "C", "u", "U", "x", "X"].includes(e.key)) {
      if (document.activeElement?.tagName !== "TEXTAREA") e.preventDefault();
    }
    if (e.key === "F12") e.preventDefault();
  });

  function renderNavUser() {
    if (!window.Clerk?.user) return;
    const u = window.Clerk.user;
    navAuthArea.textContent = "";
    const chip = document.createElement("a");
    chip.href = "account.html";
    chip.className = "qz-pill-btn";
    chip.style.display = "inline-flex";
    chip.style.alignItems = "center";
    chip.style.gap = "8px";

    const dot = document.createElement("span");
    dot.style.width = "8px";
    dot.style.height = "8px";
    dot.style.borderRadius = "999px";
    dot.style.background = "var(--emerald)";

    const label = document.createElement("span");
    label.textContent = u.firstName || u.fullName || "My Account";
    chip.append(dot, label);
    navAuthArea.appendChild(chip);
  }

  let clerkTries = 0;
  async function bootClerk() {
    if (!window.Clerk) {
      if (++clerkTries < 35) setTimeout(bootClerk, 120);
      else loadMeta();
      return;
    }
    try {
      await window.Clerk.load();
      renderNavUser();
    } catch {}
    loadMeta();
  }

  // ======================== 1v1 BATTLE ARENA ========================
  function stopBattlePolling() {
    if (battlePollTimer) {
      clearInterval(battlePollTimer);
      battlePollTimer = null;
    }
  }

  function launchBattleQuiz(battleData) {
    stopBattlePolling();
    battleLobby.hidden = false;
    battleWaiting.hidden = true;
    activeWaitingBattleId = null;

    const isFriendly = battleData.isRanked === 0 || battleData.isRanked === false || battleData.matchType === "friendly";
    activeQuiz = {
      mode: "battle",
      isRanked: !isFriendly,
      battleId: battleData.battleId,
      expiresAt: battleData.expiresAt,
      questions: battleData.questions || [],
      answers: {},
      currentIdx: 0,
      tabSwitches: 0,
      submitting: false
    };

    heroStrip.hidden = true;
    hubTabs.hidden = true;
    tabSetup.hidden = true;
    tabBattle.hidden = true;
    tabLeaderboard.hidden = true;
    tabCertificates.hidden = true;
    tabProfile.hidden = true;
    quizReview.hidden = true;
    quizArena.hidden = false;
    submitQuizBtn.disabled = false;
    submitQuizBtn.textContent = "Finish & Submit";

    showBanner(`${isFriendly ? "Friendly 1v1 (Unranked · No XP)" : "Ranked 1v1 Battle"} Live! Opponent: ${battleData.role === "p1" ? battleData.p2Name : battleData.p1Name}`, "info");
    try {
      if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
    } catch {}
    updateWarnPill();
    renderActiveQuestion();
    startCountdownLoop();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function pollBattleUntilActive(battleId) {
    stopBattlePolling();
    battlePollTimer = setInterval(async () => {
      try {
        const b = await apiFetch("/battle?id=" + encodeURIComponent(battleId), { method: "GET" }, true);
        if (b.status === "active" && b.questions) {
          launchBattleQuiz(b);
        } else if (b.status === "cancelled") {
          stopBattlePolling();
          battleLobby.hidden = false;
          battleWaiting.hidden = true;
          showBanner("Battle room was cancelled.", "warn");
        }
      } catch {}
    }, 2500);
  }

  function pollBattleCompletion(battleId) {
    stopBattlePolling();
    const check = async () => {
      try {
        const b = await apiFetch("/battle?id=" + encodeURIComponent(battleId), { method: "GET" }, true);
        if (b.status === "completed") {
          stopBattlePolling();
          const isFriendly = b.isRanked === 0 || b.isRanked === false || b.matchType === "friendly";
          const outcome = isFriendly
            ? (b.isDraw ? "Friendly Match Draw! (Unranked)" : b.didWin ? "You Won the Friendly Match! (Unranked)" : "Friendly Match Finished (Unranked)")
            : (b.isDraw ? "Match Draw! (+15 XP)" : b.didWin ? "You Won the 1v1 Battle! (+30 XP)" : "Opponent Won (+5 XP)");
          showBanner(`${outcome} · Score: ${b.p1Name} (${b.p1Score}) vs ${b.p2Name} (${b.p2Score})`, b.didWin ? "info" : "warn");
          const myScore = b.role === "p1" ? b.p1Score : b.p2Score;
          showReviewScreen({
            attemptId: (isFriendly ? "Friendly " : "Battle ") + b.roomCode,
            score: myScore,
            maxScore: (b.results || []).length,
            correctCount: myScore,
            totalCount: (b.results || []).length,
            xpEarned: isFriendly ? 0 : ((b.isDraw ? 15 : b.didWin ? 30 : 5) + myScore * 10),
            tabSwitches: 0,
            cheatFlagged: false,
            results: b.results || []
          });
        }
      } catch {}
    };
    check();
    battlePollTimer = setInterval(check, 2500);
  }

  async function startBattleMatch(modeType) {
    if (!window.Clerk?.user) {
      window.location.href = "account.html?mode=signin&next=" + encodeURIComponent("/quiz.html");
      return;
    }
    showBanner("", "info");
    try {
      const u = window.Clerk.user;
      const displayName = u.fullName || u.firstName || (u.primaryEmailAddress?.emailAddress || "").split("@")[0];
      const isRanked = battleSlot === "ranked";
      const res = await apiFetch("/battle/matchmake", {
        method: "POST",
        body: JSON.stringify({
          subject: battleSubject,
          mode: modeType,
          matchType: battleSlot,
          isRanked,
          displayName
        })
      }, true);

      if (res.status === "active") {
        const b = await apiFetch("/battle?id=" + encodeURIComponent(res.battleId), { method: "GET" }, true);
        launchBattleQuiz(b);
      } else {
        activeWaitingBattleId = res.battleId;
        battleRoomCodeText.textContent = res.roomCode;
        if (battleWaitEyebrow) {
          battleWaitEyebrow.textContent = isRanked ? "Waiting for Ranked Opponent…" : "Waiting for Friendly Opponent (Any IP)…";
        }
        battleWaitStatus.textContent = isRanked
          ? "Share this code with an opponent (same Wi-Fi allowed up to 3 Ranked matches/day), or wait for a random student."
          : "Friendly Match (Unranked): share this code with any classmate — same Wi-Fi/IP allowed with no limit!";
        battleLobby.hidden = true;
        battleWaiting.hidden = false;
        pollBattleUntilActive(res.battleId);
      }
    } catch (err) {
      showBanner("Battle error: " + err.message, "err");
    }
  }

  function updateBattleSlotUi() {
    const isRanked = battleSlot === "ranked";
    battleMatchBtn.textContent = isRanked ? "Find Ranked Opponent" : "Find Friendly Opponent";
    battleCreateRoomBtn.textContent = isRanked ? "Create Ranked Room" : "Create Friendly Room";
    if (battleSlotDesc) {
      battleSlotDesc.textContent = isRanked
        ? "Ranked 1v1: earns XP, W/L/D & Leaderboard rank. Same-Wi-Fi/IP students can play up to 3 Ranked matches per day together."
        : "Friendly 1v1 (Unranked): completely separate from Ranked — no IP limit, unlimited same-Wi-Fi play, 0 XP & no Leaderboard change.";
    }
  }

  if (battleSlotChips) {
    battleSlotChips.querySelectorAll(".qz-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        battleSlotChips.querySelectorAll(".qz-chip").forEach((c) => c.classList.remove("active"));
        btn.classList.add("active");
        battleSlot = btn.dataset.bslot === "friendly" ? "friendly" : "ranked";
        updateBattleSlotUi();
      });
    });
    updateBattleSlotUi();
  }

  battleSubjectChips.querySelectorAll(".qz-chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      battleSubjectChips.querySelectorAll(".qz-chip").forEach((c) => c.classList.remove("active"));
      btn.classList.add("active");
      battleSubject = btn.dataset.bsubj;
    });
  });

  battleMatchBtn.addEventListener("click", () => startBattleMatch("public"));
  battleCreateRoomBtn.addEventListener("click", () => startBattleMatch("invite"));

  battleJoinBtn.addEventListener("click", async () => {
    if (!window.Clerk?.user) {
      window.location.href = "account.html?mode=signin&next=" + encodeURIComponent("/quiz.html");
      return;
    }
    const code = battleJoinCode.value.trim().toUpperCase();
    if (!code) return;
    try {
      const u = window.Clerk.user;
      const displayName = u.fullName || u.firstName || (u.primaryEmailAddress?.emailAddress || "").split("@")[0];
      const res = await apiFetch("/battle/join", {
        method: "POST",
        body: JSON.stringify({ roomCode: code, matchType: battleSlot, isRanked: battleSlot === "ranked", displayName })
      }, true);
      const b = await apiFetch("/battle?id=" + encodeURIComponent(res.battleId), { method: "GET" }, true);
      launchBattleQuiz(b);
    } catch (err) {
      showBanner(err.message, "err");
    }
  });

  battleCopyCodeBtn.addEventListener("click", () => {
    navigator.clipboard?.writeText(battleRoomCodeText.textContent || "");
    battleCopyCodeBtn.textContent = "Copied ✓";
    setTimeout(() => { battleCopyCodeBtn.textContent = "Copy Room Code"; }, 1500);
  });

  battleCancelBtn.addEventListener("click", async () => {
    stopBattlePolling();
    if (activeWaitingBattleId) {
      await apiFetch("/battle/cancel", { method: "POST", body: JSON.stringify({ battleId: activeWaitingBattleId }) }, true).catch(() => {});
    }
    activeWaitingBattleId = null;
    battleLobby.hidden = false;
    battleWaiting.hidden = true;
  });

  // ======================== CERTIFICATES ========================
  function downloadCertificatePng(cert) {
    const ctx = certCanvas.getContext("2d");
    const W = certCanvas.width, H = certCanvas.height;
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#047857";
    ctx.lineWidth = 18;
    ctx.strokeRect(36, 36, W - 72, H - 72);
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 3;
    ctx.strokeRect(62, 62, W - 124, H - 124);

    ctx.fillStyle = "#047857";
    ctx.font = "bold 30px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("SHORVEER NOTES · CLASS 12 SCIENCE", W / 2, 165);

    ctx.fillStyle = "#0f172a";
    ctx.font = "800 66px Inter, sans-serif";
    ctx.fillText("CERTIFICATE OF MERIT", W / 2, 260);

    ctx.fillStyle = "#475569";
    ctx.font = "500 28px Inter, sans-serif";
    ctx.fillText("This verified award is proudly presented to", W / 2, 355);

    ctx.fillStyle = "#0f172a";
    ctx.font = "800 62px Inter, sans-serif";
    ctx.fillText(String(cert.display_name || "Student"), W / 2, 460);

    ctx.fillStyle = "#047857";
    ctx.font = "700 32px Inter, sans-serif";
    ctx.fillText(`Rank #${cert.rank} · Monthly Leaderboard (${cert.month_key})`, W / 2, 545);

    ctx.fillStyle = "#334155";
    ctx.font = "500 26px Inter, sans-serif";
    ctx.fillText(`Earned ${cert.xp} XP with ${cert.accuracy}% accuracy in CBSE Class 12 Quizzes`, W / 2, 625);

    ctx.textAlign = "left";
    ctx.fillStyle = "#0f172a";
    ctx.font = "700 24px Inter, sans-serif";
    ctx.fillText("Jatin Sandilya", 160, 920);
    ctx.fillStyle = "#64748b";
    ctx.font = "500 20px Inter, sans-serif";
    ctx.fillText("Founder · Shorveer Notes", 160, 955);

    ctx.textAlign = "right";
    ctx.fillStyle = "#0f172a";
    ctx.font = "700 22px monospace";
    ctx.fillText("ID: " + cert.cert_id, W - 160, 920);
    ctx.fillStyle = "#64748b";
    ctx.font = "500 18px Inter, sans-serif";
    ctx.fillText("Verify at shorveernotes.website/quiz.html", W - 160, 955);

    const a = document.createElement("a");
    a.download = `ShorveerNotes-Certificate-${cert.month_key}.png`;
    a.href = certCanvas.toDataURL("image/png");
    a.click();
  }

  async function loadCertificatesTab() {
    myCertsList.textContent = "";
    if (!window.Clerk?.user) {
      const p = document.createElement("p");
      p.style.cssText = "font-size:13.5px;color:var(--muted);";
      p.textContent = "Sign in with Google to view or claim your Monthly Top-3 Certificates.";
      myCertsList.appendChild(p);
      return;
    }
    try {
      const data = await apiFetch("/profile", { method: "GET" }, true);
      const certs = data.certificates || [];
      if (certs.length === 0) {
        const p = document.createElement("p");
        p.style.cssText = "font-size:13.5px;color:var(--muted);";
        p.textContent = "No certificates claimed yet. Finish in the Top 3 of a Monthly Leaderboard to earn yours!";
        myCertsList.appendChild(p);
        return;
      }
      for (const c of certs) {
        const row = document.createElement("div");
        row.className = "qz-rule-item";
        row.style.justifyContent = "space-between";
        row.style.alignItems = "center";
        row.style.marginBottom = "8px";
        const info = document.createElement("div");
        const t = document.createElement("strong");
        t.style.color = "var(--ink)";
        t.textContent = `${c.month_key} · Rank #${c.rank} (${c.xp} XP)`;
        const sub = document.createElement("div");
        sub.style.fontSize = "12px";
        sub.textContent = `ID: ${c.cert_id}`;
        info.append(t, sub);

        const dl = document.createElement("button");
        dl.type = "button";
        dl.className = "qz-pill-btn primary";
        dl.textContent = "Download PNG";
        dl.addEventListener("click", () => downloadCertificatePng(c));
        row.append(info, dl);
        myCertsList.appendChild(row);
      }
    } catch {}
  }

  claimCertBtn.addEventListener("click", async () => {
    const m = claimMonthInput.value;
    if (!m) return;
    try {
      const res = await apiFetch("/certificate/claim", { method: "POST", body: JSON.stringify({ monthKey: m }) }, true);
      showBanner(`Certificate ${res.certificate.cert_id} claimed!`, "info");
      loadCertificatesTab();
    } catch (err) {
      showBanner(err.message, "err");
    }
  });

  verifyCertBtn.addEventListener("click", async () => {
    const id = verifyCertInput.value.trim().toUpperCase();
    if (!id) return;
    try {
      const res = await apiFetch("/certificate/verify?certId=" + encodeURIComponent(id), { method: "GET" }, false);
      const c = res.certificate;
      verifyCertResult.style.color = "var(--emerald-dark)";
      verifyCertResult.textContent = `✓ Verified Genuine: ${c.display_name} · Rank #${c.rank} (${c.month_key}) · ${c.xp} XP · ${c.accuracy}% accuracy`;
    } catch {
      verifyCertResult.style.color = "var(--crimson)";
      verifyCertResult.textContent = "✕ Certificate ID not found.";
    }
  });

  updateQuizModeUi();
  bootClerk();
})();
