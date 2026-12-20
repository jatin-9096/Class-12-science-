(function () {
  "use strict";

  const ALERTS_API = "https://shorveernotes.website/api/alerts";
  const QUIZ_API = "https://shorveernotes.website/api/quiz";

  const alertBox = document.getElementById("alertBox");
  const authSplit = document.getElementById("authSplit");
  const panelLoading = document.getElementById("panelLoading");
  const panelAuth = document.getElementById("panelAuth");
  const panelDashboard = document.getElementById("panelDashboard");
  const clerkAuthMount = document.getElementById("clerkAuthMount");

  const navAuthArea = document.getElementById("navAuthArea");
  const navSignInBtn = document.getElementById("navSignInBtn");
  const navSignUpBtn = document.getElementById("navSignUpBtn");
  const switchPrompt = document.getElementById("switchPrompt");
  const switchModeBtn = document.getElementById("switchModeBtn");

  const profileAvatar = document.getElementById("profileAvatar");
  const profileName = document.getElementById("profileName");
  const profileEmail = document.getElementById("profileEmail");
  const dashQuizzes = document.getElementById("dashQuizzes");
  const dashAcc = document.getElementById("dashAcc");
  const dashXp = document.getElementById("dashXp");
  const dashStreak = document.getElementById("dashStreak");
  const dashBattles = document.getElementById("dashBattles");

  const subPillBadge = document.getElementById("subPillBadge");
  const subStatusMsg = document.getElementById("subStatusMsg");
  const toggleAlertsBtn = document.getElementById("toggleAlertsBtn");
  const syncVaultBtn = document.getElementById("syncVaultBtn");
  const vaultBookmarksList = document.getElementById("vaultBookmarksList");
  const vaultAiList = document.getElementById("vaultAiList");
  const openProfileBtn = document.getElementById("openProfileBtn");
  const clerkProfileBox = document.getElementById("clerkProfileBox");
  const signOutBtn = document.getElementById("signOutBtn");

  let mode = new URLSearchParams(location.search).get("mode") === "signin" ? "sign_in" : "sign_up";
  let currentSubscribed = false;

  const safeLocalUrl = (u) => {
    try {
      const parsed = new URL(String(u || ""), location.origin);
      if ((parsed.protocol === "https:" || parsed.protocol === "http:") && parsed.origin === location.origin) {
        return parsed.pathname + parsed.search;
      }
    } catch {}
    return null;
  };

  const urlNext = new URLSearchParams(location.search).get("next");
  if (urlNext) {
    const safeNext = safeLocalUrl(urlNext);
    if (safeNext && safeNext !== "/account.html") {
      try { sessionStorage.setItem("sn_auth_next", safeNext); } catch {}
    }
  }

  function showPanel(which) {
    const isDash = which === "dashboard";
    authSplit.hidden = isDash;
    panelDashboard.hidden = !isDash;
    panelLoading.hidden = which !== "loading";
    panelAuth.hidden = which !== "auth";
    alertBox.hidden = true;
  }

  function showAlert(msg) {
    alertBox.textContent = msg;
    alertBox.className = "alert-box";
    alertBox.hidden = false;
  }

  function mountClerkAuth() {
    if (!clerkAuthMount) return;
    clerkAuthMount.replaceChildren();

    const box = document.createElement("div");
    box.style.cssText = "padding:8px 0;";

    const h = document.createElement("h1");
    h.textContent = mode === "sign_in" ? "Sign in to Shorveer Notes" : "Create your student account";

    const p = document.createElement("p");
    p.className = "subhead";
    p.textContent = "Continue securely with Google or Email + 6-digit OTP verification.";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "sn-cta";
    btn.style.marginTop = "22px";
    btn.textContent = mode === "sign_in" ? "Continue to Sign In →" : "Create Verified Account →";
    btn.addEventListener("click", () => {
      const target = window.location.origin + "/account.html";
      if (mode === "sign_in") {
        window.Clerk.redirectToSignIn({ signInFallbackRedirectUrl: target, fallbackRedirectUrl: target });
      } else {
        window.Clerk.redirectToSignUp({ signUpFallbackRedirectUrl: target, fallbackRedirectUrl: target });
      }
    });

    box.append(h, p, btn);
    clerkAuthMount.appendChild(box);

    if (mode === "sign_in") {
      switchPrompt.textContent = "New to Shorveer Notes?";
      switchModeBtn.textContent = "Create account";
    } else {
      switchPrompt.textContent = "Already have an account?";
      switchModeBtn.textContent = "Sign in";
    }
  }

  switchModeBtn.addEventListener("click", () => {
    mode = mode === "sign_up" ? "sign_in" : "sign_up";
    mountClerkAuth();
  });
  navSignInBtn.addEventListener("click", () => { mode = "sign_in"; showPanel("auth"); mountClerkAuth(); });
  navSignUpBtn.addEventListener("click", () => { mode = "sign_up"; showPanel("auth"); mountClerkAuth(); });

  async function apiCall(baseUrl, path, opts) {
    const token = await window.Clerk.session.getToken();
    const res = await fetch(baseUrl + path, {
      ...opts,
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + token,
        ...(opts && opts.headers)
      }
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Request failed (" + res.status + ")");
    return data;
  }

  function renderSub(subscribed) {
    currentSubscribed = Boolean(subscribed);
    toggleAlertsBtn.textContent = currentSubscribed ? "Unsubscribe from Alerts" : "Enable Study Alerts";
    subPillBadge.textContent = currentSubscribed ? "Active ✓" : "Off";
    subPillBadge.style.background = currentSubscribed ? "#ecfdf5" : "#f1f5f9";
    subPillBadge.style.color = currentSubscribed ? "#047857" : "#475569";
    subStatusMsg.textContent = currentSubscribed
      ? "Active — important Class 12 exam updates go straight to your verified email."
      : "Inactive — click below to receive Class 12 CBSE updates & notes alerts.";
  }

  const getLocal = (k) => { try { return JSON.parse(localStorage.getItem(k) || "[]"); } catch { return []; } };
  const setLocal = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  function renderVault(bookmarks, aiSaves) {
    vaultBookmarksList.replaceChildren();
    if (bookmarks.length) {
      bookmarks.slice(0, 12).forEach((b) => {
        const href = safeLocalUrl(b.url);
        if (!href) return;
        const row = document.createElement("div");
        row.className = "vault-row";
        const a = document.createElement("a");
        a.href = href;
        a.textContent = String(b.title || href);
        const del = document.createElement("button");
        del.type = "button";
        del.className = "vault-del";
        del.textContent = "✕";
        del.addEventListener("click", async () => {
          const cur = getLocal("sn_bookmarks_v1").filter((item) => item.url !== b.url);
          setLocal("sn_bookmarks_v1", cur);
          await apiCall(ALERTS_API, "/vault", { method: "POST", body: JSON.stringify({ bookmarks: cur }) }).catch(() => {});
          renderVault(cur, getLocal("sn_saved_ai_v1"));
        });
        row.append(a, del);
        vaultBookmarksList.appendChild(row);
      });
    } else {
      const empty = document.createElement("div");
      empty.style.cssText = "font-size:13px;color:#94a3b8;padding:8px 0;";
      empty.textContent = 'No bookmarks saved yet. Use "+ Bookmark Page" from any chapter.';
      vaultBookmarksList.appendChild(empty);
    }

    vaultAiList.replaceChildren();
    if (aiSaves.length) {
      aiSaves.slice(0, 8).forEach((a) => {
        const row = document.createElement("div");
        row.className = "vault-row";
        const sp = document.createElement("span");
        sp.style.cssText = "color:#334155;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";
        sp.textContent = String(a.text || "").slice(0, 80) + (String(a.text || "").length > 80 ? "…" : "");
        const del = document.createElement("button");
        del.type = "button";
        del.className = "vault-del";
        del.textContent = "✕";
        del.addEventListener("click", async () => {
          const cur = getLocal("sn_saved_ai_v1").filter((item) => item.savedAt !== a.savedAt);
          setLocal("sn_saved_ai_v1", cur);
          await apiCall(ALERTS_API, "/vault", { method: "POST", body: JSON.stringify({ aiSaves: cur }) }).catch(() => {});
          renderVault(getLocal("sn_bookmarks_v1"), cur);
        });
        row.append(sp, del);
        vaultAiList.appendChild(row);
      });
    } else {
      const empty = document.createElement("div");
      empty.style.cssText = "font-size:13px;color:#94a3b8;padding:8px 0;";
      empty.textContent = "No saved AI responses yet.";
      vaultAiList.appendChild(empty);
    }
  }

  async function syncVault(st) {
    const localBm = getLocal("sn_bookmarks_v1").filter((b) => safeLocalUrl(b.url));
    const remoteBm = Array.isArray(st?.bookmarks) ? st.bookmarks.filter((b) => safeLocalUrl(b.url)) : [];
    const mergedBm = [...localBm];
    remoteBm.forEach((rb) => { if (!mergedBm.some((lb) => lb.url === rb.url)) mergedBm.push(rb); });

    const localAi = getLocal("sn_saved_ai_v1");
    const remoteAi = Array.isArray(st?.aiSaves) ? st.aiSaves : [];
    const mergedAi = [...localAi];
    remoteAi.forEach((ra) => { if (!mergedAi.some((la) => la.savedAt === ra.savedAt)) mergedAi.push(ra); });

    setLocal("sn_bookmarks_v1", mergedBm.slice(0, 60));
    setLocal("sn_saved_ai_v1", mergedAi.slice(0, 40));
    renderVault(mergedBm, mergedAi);

    if (mergedBm.length !== remoteBm.length || mergedAi.length !== remoteAi.length) {
      await apiCall(ALERTS_API, "/vault", {
        method: "POST",
        body: JSON.stringify({ bookmarks: mergedBm.slice(0, 60), aiSaves: mergedAi.slice(0, 40) })
      }).catch(() => {});
    }
  }

  async function enterDashboard() {
    try {
      const nextSaved = sessionStorage.getItem("sn_auth_next");
      if (nextSaved && safeLocalUrl(nextSaved) && nextSaved !== "/account.html") {
        sessionStorage.removeItem("sn_auth_next");
        window.location.replace(nextSaved);
        return;
      }
    } catch {}

    const user = window.Clerk.user;
    const email = user.primaryEmailAddress?.emailAddress || "";
    const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ") || email.split("@")[0] || "Student";
    const initials = fullName.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

    profileName.textContent = fullName;
    profileEmail.textContent = email;
    profileAvatar.replaceChildren();
    if (typeof user.imageUrl === "string" && user.imageUrl.startsWith("https://")) {
      const img = document.createElement("img");
      img.src = user.imageUrl;
      img.alt = "";
      profileAvatar.appendChild(img);
    } else {
      profileAvatar.textContent = initials || "SN";
    }

    navAuthArea.replaceChildren();
    const quizLink = document.createElement("a");
    quizLink.href = "quiz.html";
    quizLink.style.cssText = "font-size:13.5px;font-weight:700;color:#047857;padding:6px 10px;";
    quizLink.textContent = "Quiz Arena";

    const chip = document.createElement("span");
    chip.style.cssText = "display:inline-flex;align-items:center;gap:8px;border-radius:999px;border:1px solid #e2e8f0;background:#f8fafc;padding:4px 12px 4px 5px;font-size:13px;font-weight:600;color:#0f172a;";
    const badge = document.createElement("span");
    badge.style.cssText = "width:26px;height:26px;border-radius:999px;background:#047857;color:#fff;font-size:11px;font-weight:700;display:grid;place-items:center;";
    badge.textContent = initials || "SN";
    const chipLabel = document.createElement("span");
    chipLabel.textContent = fullName.split(" ")[0];
    chip.append(badge, chipLabel);
    navAuthArea.append(quizLink, chip);

    showPanel("dashboard");

    apiCall(ALERTS_API, "/status", { method: "GET" })
      .then(async (st) => {
        renderSub(st.subscribed);
        await syncVault(st);
      })
      .catch((e) => {
        subStatusMsg.textContent = "Could not load alert status: " + e.message;
        renderVault(getLocal("sn_bookmarks_v1"), getLocal("sn_saved_ai_v1"));
      });

    apiCall(QUIZ_API, "/profile", { method: "GET" })
      .then((qData) => {
        const st = qData.stats || {};
        const ans = Number(st.questions_answered || 0);
        const cor = Number(st.questions_correct || 0);
        dashQuizzes.textContent = String(st.quizzes_completed || 0);
        dashAcc.textContent = (ans > 0 ? Math.round((cor / ans) * 100) : 0) + "%";
        dashXp.textContent = String(st.total_xp || 0);
        dashStreak.textContent = (st.current_streak || 0) + "d";
        dashBattles.textContent = `${st.battles_won || 0} / ${st.battles_lost || 0} / ${st.battles_drawn || 0}`;
      })
      .catch(() => {});
  }

  toggleAlertsBtn.addEventListener("click", async () => {
    toggleAlertsBtn.disabled = true;
    try {
      const res = await apiCall(ALERTS_API, "/subscription", {
        method: "POST",
        body: JSON.stringify({ subscribed: !currentSubscribed })
      });
      renderSub(res.subscribed);
    } catch (err) {
      subStatusMsg.textContent = "Error: " + err.message;
    } finally {
      toggleAlertsBtn.disabled = false;
    }
  });

  syncVaultBtn.addEventListener("click", async () => {
    syncVaultBtn.textContent = "Syncing…";
    try {
      const st = await apiCall(ALERTS_API, "/status", { method: "GET" });
      await syncVault(st);
      syncVaultBtn.textContent = "Synced ✓";
    } catch {
      syncVaultBtn.textContent = "Sync failed";
    }
    setTimeout(() => { syncVaultBtn.textContent = "Sync now"; }, 1800);
  });

  openProfileBtn.addEventListener("click", () => {
    clerkProfileBox.hidden = !clerkProfileBox.hidden;
    if (!clerkProfileBox.hidden) window.Clerk.mountUserProfile(document.getElementById("clerkUserProfile"));
  });

  signOutBtn.addEventListener("click", async () => {
    try {
      ["sn_bookmarks_v1", "sn_saved_ai_v1", "shorveer_ai_history_v1", "shorveer-sub-pref", "shorveer_ai_abuse_v1", "shorveer_site_index_v1"].forEach((k) => {
        localStorage.removeItem(k);
      });
      const sec = location.protocol === "https:" ? "; Secure" : "";
      document.cookie = "sn_sub_pref=; path=/; max-age=0; SameSite=Lax" + sec;
    } catch {}
    await window.Clerk.signOut();
    window.location.replace("account.html?mode=signin");
  });

  // Show auth panel immediately so page never hangs on "Checking your session..."
  showPanel("auth");
  mountClerkAuth();

  let bootTries = 0;
  async function boot() {
    if (!window.Clerk) {
      if (++bootTries > 45) {
        showAlert("Authentication script could not load. Please disable content blockers for this page and reload.");
        return;
      }
      setTimeout(boot, 120);
      return;
    }
    try {
      await window.Clerk.load();
      if (window.Clerk.user) {
        await enterDashboard();
      }
    } catch (err) {
      showAlert("Could not load authentication: " + err.message);
    }
  }

  boot();
})();
