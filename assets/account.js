(function () {
  "use strict";

  const ALERTS_API = "https://shorveernotes.website/api/alerts";
  const QUIZ_API = "https://shorveernotes.website/api/quiz";

  const authShell = document.getElementById("authShell");
  const authAlert = document.getElementById("authAlert");
  const googleSignInBtn = document.getElementById("googleSignInBtn");
  const googleSignUpBtn = document.getElementById("googleSignUpBtn");
  const appDashboard = document.getElementById("appDashboard");

  const sidebar = document.getElementById("sidebar");
  const menuToggle = document.getElementById("menuToggle");
  const miniAvatar = document.getElementById("miniAvatar");
  const miniName = document.getElementById("miniName");
  const heroAvatar = document.getElementById("heroAvatar");
  const tierEyebrow = document.getElementById("tierEyebrow");
  const levelProgressSub = document.getElementById("levelProgressSub");
  const welcomeTag = document.getElementById("welcomeTag");
  const studentName = document.getElementById("studentName");
  const welcomeEmailLine = document.getElementById("welcomeEmailLine");
  const rankStatusText = document.getElementById("rankStatusText");

  const stQuizzes = document.getElementById("stQuizzes");
  const stBattles = document.getElementById("stBattles");
  const stAcc = document.getElementById("stAcc");
  const stXp = document.getElementById("stXp");
  const stNextLvl = document.getElementById("stNextLvl");
  const stStreak = document.getElementById("stStreak");

  const bookmarkList = document.getElementById("bookmarkList");
  const syncVaultBtn = document.getElementById("syncVaultBtn");
  const recentActivityList = document.getElementById("recentActivityList");

  const lvlBarTitle = document.getElementById("lvlBarTitle");
  const lvlBarXp = document.getElementById("lvlBarXp");
  const lvlBarFill = document.getElementById("lvlBarFill");
  const avatarGrid = document.getElementById("avatarGrid");
  const avatarUploadInput = document.getElementById("avatarUploadInput");

  const subjectProgressList = document.getElementById("subjectProgressList");
  const savedAiList = document.getElementById("savedAiList");
  const subPillBadge = document.getElementById("subPillBadge");
  const subStatusMsg = document.getElementById("subStatusMsg");
  const toggleAlertsBtn = document.getElementById("toggleAlertsBtn");
  const openSecurityBtn = document.getElementById("openSecurityBtn");
  const sideSecurityBtn = document.getElementById("sideSecurityBtn");
  const clerkProfileBox = document.getElementById("clerkProfileBox");
  const signOutBtn = document.getElementById("signOutBtn");
  const toastEl = document.getElementById("toast");

  let currentSubscribed = false;
  let toastTimer = null;

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  function showAuthAlert(msg) {
    authAlert.textContent = msg;
    authAlert.hidden = false;
  }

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

  async function apiCall(baseUrl, path, opts) {
    if (!window.Clerk?.session) throw new Error("Not signed in");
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

  const getLocal = (k) => { try { return JSON.parse(localStorage.getItem(k) || "[]"); } catch { return []; } };
  const setLocal = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  function renderAvatarElement(el, customAvatar, iconOrInitial, level, isGoldElite) {
    if (!el) return;
    el.replaceChildren();
    el.classList.remove("lvl-2", "lvl-3", "lvl-4", "gold");
    if (isGoldElite) el.classList.add("gold");
    else if (level >= 4) el.classList.add("lvl-4");
    else if (level === 3) el.classList.add("lvl-3");
    else if (level === 2) el.classList.add("lvl-2");

    if (typeof customAvatar === "string" && /^data:image\/(png|jpeg|webp);base64,/.test(customAvatar)) {
      const img = document.createElement("img");
      img.src = customAvatar;
      img.alt = "Student avatar";
      el.appendChild(img);
    } else {
      el.textContent = iconOrInitial || "🎓";
    }
  }

  function renderBookmarks(bookmarks) {
    bookmarkList.replaceChildren();
    const valid = (bookmarks || []).filter((b) => safeLocalUrl(b.url));
    if (!valid.length) {
      const p = document.createElement("p");
      p.style.cssText = "font-size:12.5px;color:var(--muted);padding:6px 0;";
      p.textContent = 'No saved bookmarks yet. Click "+ Bookmark Page" in the floating Student Panel on any chapter.';
      bookmarkList.appendChild(p);
      return;
    }
    valid.slice(0, 12).forEach((b) => {
      const href = safeLocalUrl(b.url);
      const row = document.createElement("div");
      row.className = "saved-item";

      const ico = document.createElement("div");
      ico.className = "file-icon";
      ico.textContent = "☆";

      const info = document.createElement("div");
      info.className = "file-info";
      const a = document.createElement("a");
      a.href = href;
      const strong = document.createElement("strong");
      strong.textContent = String(b.title || href);
      a.appendChild(strong);
      const sm = document.createElement("small");
      sm.textContent = href;
      info.append(a, sm);

      const del = document.createElement("button");
      del.type = "button";
      del.className = "remove-btn";
      del.setAttribute("aria-label", "Remove bookmark");
      del.textContent = "×";
      del.addEventListener("click", async () => {
        const cur = getLocal("sn_bookmarks_v1").filter((item) => item.url !== b.url);
        setLocal("sn_bookmarks_v1", cur);
        await apiCall(ALERTS_API, "/vault", { method: "POST", body: JSON.stringify({ bookmarks: cur }) }).catch(() => {});
        renderBookmarks(cur);
        showToast("Bookmark removed.");
      });

      row.append(ico, info, del);
      bookmarkList.appendChild(row);
    });
  }

  function renderSavedAi(aiSaves) {
    savedAiList.replaceChildren();
    if (!aiSaves || !aiSaves.length) {
      const p = document.createElement("p");
      p.style.cssText = "font-size:12.5px;color:var(--muted);";
      p.textContent = "No saved AI explanations yet.";
      savedAiList.appendChild(p);
      return;
    }
    aiSaves.slice(0, 5).forEach((a) => {
      const card = document.createElement("div");
      card.className = "ai-card";
      const lbl = document.createElement("div");
      lbl.className = "ai-label";
      lbl.textContent = "SAVED AI EXPLANATION";
      const p = document.createElement("p");
      p.textContent = String(a.text || "").slice(0, 180) + (String(a.text || "").length > 180 ? "…" : "");
      card.append(lbl, p);
      savedAiList.appendChild(card);
    });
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
    renderBookmarks(mergedBm);
    renderSavedAi(mergedAi);

    if (mergedBm.length !== remoteBm.length || mergedAi.length !== remoteAi.length) {
      await apiCall(ALERTS_API, "/vault", {
        method: "POST",
        body: JSON.stringify({ bookmarks: mergedBm.slice(0, 60), aiSaves: mergedAi.slice(0, 40) })
      }).catch(() => {});
    }
  }

  function renderSub(subscribed) {
    currentSubscribed = Boolean(subscribed);
    toggleAlertsBtn.textContent = currentSubscribed ? "Unsubscribe from Alerts" : "Enable Study Alerts";
    subPillBadge.textContent = currentSubscribed ? "Active ✓" : "Off";
    subPillBadge.style.color = currentSubscribed ? "#047857" : "#89877f";
    subStatusMsg.textContent = currentSubscribed
      ? "Active — important Class 12 CBSE updates go to your verified email."
      : "Inactive — click below to receive important exam & notes alerts.";
  }

  function renderQuizAndAvatars(qData) {
    const st = qData.stats || {};
    const lvl = qData.levelInfo || { level: 1, title: "Scholar", xp: 0, nextLevelXp: 150, progressPct: 0 };
    const isGold = Boolean(qData.isGoldElite);
    const avatars = qData.avatars || [];
    const selectedAv = avatars.find((a) => a.id === st.avatar_id) || avatars[0] || { icon: "🎓" };

    // Apply Gold Name & Server-Locked Sculpted SVG Frame (NO client dropdown override)
    if (studentName) studentName.classList.toggle("sn-gold-name", isGold);
    if (miniName) miniName.classList.toggle("sn-gold-name", isGold);
    renderAvatarElement(heroAvatar, st.custom_avatar_data, selectedAv.icon, lvl.level, isGold);
    renderAvatarElement(miniAvatar, st.custom_avatar_data, selectedAv.icon, lvl.level, isGold);
    if (typeof window.applyShorveerRankFrame === "function") {
      window.applyShorveerRankFrame(lvl.level);
    }

    // Verified Contributor tick badge — strictly server-controlled from D1!
    const vBadge = document.getElementById("verifiedBadge");
    if (vBadge) {
      const isVerified = Boolean(qData.isVerified || st.is_verified);
      vBadge.hidden = !isVerified;
      if (isVerified && st.verified_label) {
        vBadge.title = String(st.verified_label);
      }
    }

    const rankTxt = qData.monthlyRank ? ` · Monthly Rank #${qData.monthlyRank}` : "";
    tierEyebrow.textContent = `LEVEL ${lvl.level} · ${lvl.title.toUpperCase()}${isGold ? " · ★ GOLD ELITE" : ""}`;
    welcomeTag.textContent = `SHORVEER NOTES · LEVEL ${lvl.level} ${lvl.title.toUpperCase()}${rankTxt}`;
    rankStatusText.textContent = isGold ? "Gold Elite Status Active" : `Level ${lvl.level} (${lvl.title})`;

    const ans = Number(st.questions_answered || 0);
    const cor = Number(st.questions_correct || 0);
    stQuizzes.textContent = String(st.quizzes_completed || 0);
    stBattles.textContent = `${st.battles_won || 0}W · ${st.battles_lost || 0}L · ${st.battles_drawn || 0}D`;
    stAcc.textContent = (ans > 0 ? Math.round((cor / ans) * 100) : 0) + "%";
    stXp.textContent = String(lvl.xp);
    stNextLvl.textContent = lvl.nextLevelXp ? `Next level at ${lvl.nextLevelXp} XP` : "Max Sovereign Level!";
    stStreak.textContent = `${st.current_streak || 0}d`;

    lvlBarTitle.textContent = `Level ${lvl.level} · ${lvl.title}`;
    lvlBarXp.textContent = lvl.nextLevelXp ? `${lvl.xp} / ${lvl.nextLevelXp} XP` : `${lvl.xp} XP (MAX)`;
    lvlBarFill.style.width = `${lvl.progressPct}%`;
    levelProgressSub.textContent = lvl.nextLevelXp
      ? `Earn ${Math.max(0, lvl.nextLevelXp - lvl.xp)} more XP in ranked quizzes to reach Level ${lvl.level + 1}.`
      : "You achieved the highest Shorveer Sovereign rank!";

    // Avatar grid (unlock check enforced strictly server-side too)
    avatarGrid.replaceChildren();
    avatars.forEach((av) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "av-tile" + (!av.unlocked ? " locked" : "") + (!st.custom_avatar_data && st.avatar_id === av.id ? " selected" : "");
      btn.disabled = !av.unlocked;
      const ico = document.createElement("span");
      ico.className = "av-ico";
      ico.textContent = av.icon;
      const lbl = document.createElement("span");
      lbl.className = "av-lbl";
      lbl.textContent = av.label;
      const lv = document.createElement("span");
      lv.className = "av-lvl";
      lv.textContent = av.unlocked ? "Unlocked" : `Lvl ${av.minLevel}`;
      btn.append(ico, lbl, lv);
      btn.addEventListener("click", async () => {
        try {
          await apiCall(QUIZ_API, "/avatar", { method: "POST", body: JSON.stringify({ avatarId: av.id }) });
          showToast(`Avatar updated to ${av.label}!`);
          const fresh = await apiCall(QUIZ_API, "/profile", { method: "GET" });
          renderQuizAndAvatars(fresh);
        } catch (err) {
          showToast(err.message);
        }
      });
      avatarGrid.appendChild(btn);
    });

    // Recent activity
    recentActivityList.replaceChildren();
    const recent = qData.recentAttempts || [];
    if (!recent.length) {
      const p = document.createElement("p");
      p.style.cssText = "font-size:12px;color:var(--muted);";
      p.textContent = "Complete your first ranked quiz to see activity here.";
      recentActivityList.appendChild(p);
    } else {
      recent.slice(0, 5).forEach((a) => {
        const item = document.createElement("div");
        item.className = "activity-item";
        const dot = document.createElement("div");
        dot.className = "activity-dot";
        const txt = document.createElement("div");
        txt.className = "activity-text";
        const stg = document.createElement("strong");
        stg.textContent = `${a.subject.toUpperCase()} Quiz (${a.score}/${a.max_score})`;
        const p = document.createElement("p");
        p.textContent = `${a.xp_earned} XP · ${new Date(a.started_at).toLocaleDateString()}`;
        txt.append(stg, p);
        item.append(dot, txt);
        recentActivityList.appendChild(item);
      });
    }

    // Subject progress bars
    const subjMap = JSON.parse(st.subject_stats_json || "{}");
    subjectProgressList.replaceChildren();
    const subjects = ["physics", "chemistry", "mathematics", "english"];
    subjects.forEach((s) => {
      const d = subjMap[s] || { correct: 0, total: 0 };
      const pct = d.total > 0 ? Math.round((d.correct / d.total) * 100) : 0;
      const box = document.createElement("div");
      box.className = "progress-subject";
      const lbl = document.createElement("div");
      lbl.className = "progress-label";
      const n = document.createElement("span");
      n.textContent = s.charAt(0).toUpperCase() + s.slice(1);
      const val = document.createElement("span");
      val.textContent = d.total > 0 ? `${pct}% (${d.correct}/${d.total})` : "No quizzes yet";
      lbl.append(n, val);
      const trk = document.createElement("div");
      trk.className = "progress-track";
      const fill = document.createElement("div");
      fill.className = "progress-fill";
      fill.style.width = `${pct}%`;
      trk.appendChild(fill);
      box.append(lbl, trk);
      subjectProgressList.appendChild(box);
    });
  }

  async function enterVerifiedDashboard() {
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

    if (studentName) studentName.textContent = fullName.split(" ")[0];
    if (miniName) miniName.textContent = fullName;
    if (welcomeEmailLine) welcomeEmailLine.textContent = email;

    // Reveal dashboard strictly ONLY after verified Clerk session
    authShell.hidden = true;
    appDashboard.hidden = false;

    apiCall(ALERTS_API, "/status", { method: "GET" })
      .then(async (st) => {
        renderSub(st.subscribed);
        await syncVault(st);
      })
      .catch((e) => {
        subStatusMsg.textContent = "Could not load alert status: " + e.message;
        renderBookmarks(getLocal("sn_bookmarks_v1"));
        renderSavedAi(getLocal("sn_saved_ai_v1"));
      });

    apiCall(QUIZ_API, "/profile", { method: "GET" })
      .then(renderQuizAndAvatars)
      .catch(() => {});
  }

  // Custom avatar upload (resized cleanly to 128x128 WebP/JPEG on Canvas before sending to server)
  avatarUploadInput.addEventListener("change", () => {
    const file = avatarUploadInput.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showToast("Please select a valid PNG, JPG, or WebP image.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = async () => {
        const canvas = document.createElement("canvas");
        canvas.width = 128;
        canvas.height = 128;
        const ctx = canvas.getContext("2d");
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, 128, 128);
        const dataUrl = canvas.toDataURL("image/webp", 0.78);
        try {
          await apiCall(QUIZ_API, "/avatar", {
            method: "POST",
            body: JSON.stringify({ customAvatar: dataUrl })
          });
          showToast("Custom profile avatar uploaded!");
          const fresh = await apiCall(QUIZ_API, "/profile", { method: "GET" });
          renderQuizAndAvatars(fresh);
        } catch (err) {
          showToast("Upload failed: " + err.message);
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

  // Mobile sidebar (null-safe so UI changes can never break auth)
  if (menuToggle && sidebar) {
    menuToggle.addEventListener("click", () => sidebar.classList.toggle("open"));
    document.addEventListener("click", (e) => {
      if (window.innerWidth <= 760 && !sidebar.contains(e.target) && !menuToggle.contains(e.target)) {
        sidebar.classList.remove("open");
      }
    });
  }

  toggleAlertsBtn.addEventListener("click", async () => {
    toggleAlertsBtn.disabled = true;
    try {
      const res = await apiCall(ALERTS_API, "/subscription", { method: "POST", body: JSON.stringify({ subscribed: !currentSubscribed }) });
      renderSub(res.subscribed);
      showToast(res.subscribed ? "Study alerts enabled!" : "Unsubscribed from alerts.");
    } catch (err) {
      showToast("Error: " + err.message);
    } finally {
      toggleAlertsBtn.disabled = false;
    }
  });

  syncVaultBtn.addEventListener("click", async () => {
    try {
      const st = await apiCall(ALERTS_API, "/status", { method: "GET" });
      await syncVault(st);
      showToast("Bookmarks synced ✓");
    } catch {
      showToast("Sync failed.");
    }
  });

  function openSecurity() {
    if (window.Clerk?.redirectToUserProfile) {
      window.Clerk.redirectToUserProfile();
    }
  }
  openSecurityBtn.addEventListener("click", openSecurity);
  sideSecurityBtn.addEventListener("click", () => {
    sidebar.classList.remove("open");
    openSecurity();
  });

  signOutBtn.addEventListener("click", async () => {
    try {
      ["sn_bookmarks_v1", "sn_saved_ai_v1", "shorveer_ai_history_v1", "shorveer-sub-pref", "shorveer_ai_abuse_v1", "shorveer_site_index_v1"].forEach((k) => {
        localStorage.removeItem(k);
      });
      const sec = location.protocol === "https:" ? "; Secure" : "";
      document.cookie = "sn_sub_pref=; path=/; max-age=0; SameSite=Lax" + sec;
    } catch {}
    if (window.Clerk) await window.Clerk.signOut();
    window.location.replace("account.html");
  });

  function clearLocalUserData() {
    try {
      ["sn_bookmarks_v1", "sn_saved_ai_v1", "shorveer_ai_history_v1", "shorveer-sub-pref", "shorveer_ai_abuse_v1", "shorveer_site_index_v1"].forEach((k) => {
        localStorage.removeItem(k);
      });
      const sec = location.protocol === "https:" ? "; Secure" : "";
      document.cookie = "sn_sub_pref=; path=/; max-age=0; SameSite=Lax" + sec;
    } catch {}
  }

  let clerkReady = false;
  function handleGoogleAuth(mode) {
    const btn = mode === "signup" ? googleSignUpBtn : googleSignInBtn;
    if (!window.Clerk || !clerkReady) {
      showAuthAlert("Secure login is still loading. Please wait a second and click again.");
      return;
    }
    if (btn) btn.disabled = true;
    authAlert.hidden = true;
    const target = window.location.origin + "/account.html";
    try {
      if (mode === "signup") {
        window.Clerk.redirectToSignUp({ signUpFallbackRedirectUrl: target, fallbackRedirectUrl: target });
      } else {
        window.Clerk.redirectToSignIn({ signInFallbackRedirectUrl: target, fallbackRedirectUrl: target });
      }
    } catch (err) {
      if (btn) btn.disabled = false;
      showAuthAlert("Could not open Google sign-in: " + (err?.message || "Please try again."));
    }
  }

  googleSignInBtn.addEventListener("click", () => handleGoogleAuth("signin"));
  googleSignUpBtn.addEventListener("click", () => handleGoogleAuth("signup"));

  let bootTries = 0;
  async function boot() {
    if (!window.Clerk) {
      if (++bootTries > 45) {
        showAuthAlert("Authentication script could not load. Please disable content blockers for this page and reload.");
        return;
      }
      setTimeout(boot, 120);
      return;
    }
    try {
      await window.Clerk.load();
      clerkReady = true;
      if (window.Clerk.user) {
        await enterVerifiedDashboard();
      } else {
        clearLocalUserData();
        appDashboard.hidden = true;
        authShell.hidden = false;
      }
    } catch (err) {
      showAuthAlert("Could not initialize sign-in: " + err.message);
    }
  }

  boot();
})();
