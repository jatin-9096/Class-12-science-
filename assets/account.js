(function () {
  "use strict";

  const ALERTS_API = "https://shorveernotes.website/api/alerts";
  const QUIZ_API = "https://shorveernotes.website/api/quiz";

  const alertBox = document.getElementById("alertBox");
  const authSplit = document.getElementById("authSplit");
  const panelLoading = document.getElementById("panelLoading");
  const panelAuth = document.getElementById("panelAuth");
  const panelOtp = document.getElementById("panelOtp");
  const panelDashboard = document.getElementById("panelDashboard");

  const navAuthArea = document.getElementById("navAuthArea");
  const navSignInBtn = document.getElementById("navSignInBtn");
  const navSignUpBtn = document.getElementById("navSignUpBtn");

  const formHeading = document.getElementById("formHeading");
  const formSubhead = document.getElementById("formSubhead");
  const dividerText = document.getElementById("dividerText");
  const nameWrap = document.getElementById("nameWrap");
  const fullNameInput = document.getElementById("fullName");
  const emailInput = document.getElementById("emailInput");
  const passwordWrap = document.getElementById("passwordWrap");
  const passwordInput = document.getElementById("passwordInput");
  const togglePwBtn = document.getElementById("togglePwBtn");
  const strengthWrap = document.getElementById("strengthWrap");
  const strengthLabel = document.getElementById("strengthLabel");
  const segs = Array.from(document.querySelectorAll("[data-seg]"));
  const otpOnlyToggleBtn = document.getElementById("otpOnlyToggleBtn");
  const termsWrap = document.getElementById("termsWrap");
  const termsCheck = document.getElementById("termsCheck");
  const submitAuthBtn = document.getElementById("submitAuthBtn");
  const submitBtnText = document.getElementById("submitBtnText");
  const switchPrompt = document.getElementById("switchPrompt");
  const switchModeBtn = document.getElementById("switchModeBtn");
  const googleAuthBtn = document.getElementById("googleAuthBtn");
  const authForm = document.getElementById("authForm");

  const otpEmailText = document.getElementById("otpEmailText");
  const otpBoxes = Array.from(document.querySelectorAll(".otp-box"));
  const otpForm = document.getElementById("otpForm");
  const verifyOtpBtn = document.getElementById("verifyOtpBtn");
  const resendOtpBtn = document.getElementById("resendOtpBtn");
  const backToAuthBtn = document.getElementById("backToAuthBtn");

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
  let otpOnlySignIn = false;
  let activeFlow = null;
  let currentSubscribed = false;
  let countdownTimer = null;

  const safeLocalUrl = (u) => {
    try {
      const parsed = new URL(String(u || ""), location.origin);
      if ((parsed.protocol === "https:" || parsed.protocol === "http:") && parsed.origin === location.origin) {
        return parsed.pathname + parsed.search;
      }
    } catch {}
    return null;
  };

  // Preserve safe ?next= across OAuth redirect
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
    panelOtp.hidden = which !== "otp";
    alertBox.hidden = true;
  }

  function showAlert(msg, isOk = false) {
    alertBox.textContent = msg;
    alertBox.className = isOk ? "alert-box ok" : "alert-box";
    alertBox.hidden = false;
  }

  function applyModeUI() {
    const isUp = mode === "sign_up";
    formHeading.textContent = isUp ? "Create your account" : "Welcome back";
    formSubhead.textContent = isUp
      ? "Email OTP verification protects every account. Study notes stay 100% free without login."
      : "Sign in with Google, Email + Password, or a 6-digit Email OTP code.";
    dividerText.textContent = isUp ? "or sign up with email" : "or sign in with email";
    nameWrap.hidden = !isUp;
    strengthWrap.hidden = !isUp;
    termsWrap.hidden = !isUp;
    termsCheck.required = isUp;

    otpOnlyToggleBtn.hidden = isUp;
    if (isUp) otpOnlySignIn = false;
    passwordWrap.hidden = !isUp && otpOnlySignIn;
    passwordInput.required = isUp || !otpOnlySignIn;
    otpOnlyToggleBtn.textContent = otpOnlySignIn ? "Use password instead →" : "Sign in with 6-digit Email Code instead →";

    passwordInput.autocomplete = isUp ? "new-password" : "current-password";
    submitBtnText.textContent = isUp ? "Create account" : (otpOnlySignIn ? "Send 6-digit code" : "Sign in");
    switchPrompt.textContent = isUp ? "Already have an account?" : "New to Shorveer Notes?";
    switchModeBtn.textContent = isUp ? "Sign in" : "Create account";
  }

  function updateStrength() {
    const v = passwordInput.value;
    let score = 0;
    if (v.length >= 8) score++;
    if (/[A-Z]/.test(v) && /[a-z]/.test(v)) score++;
    if (/[0-9]/.test(v)) score++;
    if (/[^A-Za-z0-9]/.test(v)) score++;
    const labels = ["Too short", "Weak", "Fair", "Strong", "Very strong"];
    strengthLabel.textContent = v.length ? labels[score] : "Min 8 chars";
    segs.forEach((s, i) => {
      s.className = "meter-seg" + (i < score ? (score >= 3 ? (i === 2 && score === 3 ? " s2" : " s3") : " s1") : "");
    });
  }

  function startCountdown(sec = 30) {
    if (countdownTimer) clearInterval(countdownTimer);
    let left = sec;
    resendOtpBtn.disabled = true;
    resendOtpBtn.style.color = "#94a3b8";
    resendOtpBtn.textContent = `Resend in 0:${String(left).padStart(2, "0")}`;
    countdownTimer = setInterval(() => {
      left--;
      if (left <= 0) {
        clearInterval(countdownTimer);
        countdownTimer = null;
        resendOtpBtn.disabled = false;
        resendOtpBtn.style.color = "#047857";
        resendOtpBtn.textContent = "Resend code";
      } else {
        resendOtpBtn.textContent = `Resend in 0:${String(left).padStart(2, "0")}`;
      }
    }, 1000);
  }

  otpBoxes.forEach((box, idx) => {
    box.addEventListener("keydown", (e) => {
      if (["e", "E", "+", "-", "."].includes(e.key)) { e.preventDefault(); return; }
      if (e.key === "Backspace" && !box.value && idx > 0) {
        otpBoxes[idx - 1].focus();
        otpBoxes[idx - 1].value = "";
      }
    });
    box.addEventListener("input", () => {
      box.value = box.value.replace(/\D/g, "").slice(0, 1);
      if (box.value && idx < otpBoxes.length - 1) otpBoxes[idx + 1].focus();
    });
    box.addEventListener("paste", (e) => {
      e.preventDefault();
      const digits = (e.clipboardData.getData("text") || "").replace(/\D/g, "").slice(0, 6);
      digits.split("").forEach((d, i) => { if (otpBoxes[i]) otpBoxes[i].value = d; });
      otpBoxes[Math.min(digits.length, otpBoxes.length - 1)].focus();
    });
  });

  togglePwBtn.addEventListener("click", () => {
    const show = passwordInput.type === "password";
    passwordInput.type = show ? "text" : "password";
    togglePwBtn.setAttribute("aria-label", show ? "Hide password" : "Show password");
  });

  passwordInput.addEventListener("input", updateStrength);

  otpOnlyToggleBtn.addEventListener("click", () => {
    otpOnlySignIn = !otpOnlySignIn;
    applyModeUI();
  });

  switchModeBtn.addEventListener("click", () => {
    mode = mode === "sign_up" ? "sign_in" : "sign_up";
    applyModeUI();
    alertBox.hidden = true;
  });

  navSignInBtn.addEventListener("click", () => { mode = "sign_in"; applyModeUI(); showPanel("auth"); });
  navSignUpBtn.addEventListener("click", () => { mode = "sign_up"; applyModeUI(); showPanel("auth"); });
  backToAuthBtn.addEventListener("click", () => showPanel("auth"));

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
        del.setAttribute("aria-label", "Remove bookmark");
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
        del.setAttribute("aria-label", "Remove saved AI response");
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

    // Replace top-right login/signup buttons with signed-in navigation & profile chip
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

    // Load Alerts + Vault + Quiz Stats concurrently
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

  googleAuthBtn.addEventListener("click", async () => {
    googleAuthBtn.disabled = true;
    alertBox.hidden = true;
    try {
      try { sessionStorage.setItem("sn_oauth_pending", "1"); } catch {}
      await window.Clerk.client.signIn.authenticateWithRedirect({
        strategy: "oauth_google",
        redirectUrl: window.location.origin + "/account.html",
        redirectUrlComplete: window.location.origin + "/account.html"
      });
    } catch (err) {
      try { sessionStorage.removeItem("sn_oauth_pending"); } catch {}
      googleAuthBtn.disabled = false;
      showAlert(err.errors?.[0]?.longMessage || err.message || "Google sign-in failed.");
    }
  });

  async function prepareSignInVerification(si) {
    if (si.status === "complete") {
      await window.Clerk.setActive({ session: si.createdSessionId });
      await enterDashboard();
      return true;
    }
    if (si.status === "needs_first_factor") {
      const factor = (si.supportedFirstFactors || []).find((f) => f.strategy === "email_code");
      if (!factor) throw new Error("Email verification code is unavailable for this account.");
      await si.prepareFirstFactor({ strategy: "email_code", emailAddressId: factor.emailAddressId });
      activeFlow = { type: "sign_in_first", obj: si };
      return false;
    }
    if (si.status === "needs_second_factor") {
      const secondFactors = si.supportedSecondFactors || [];
      const emailFactor = secondFactors.find((f) => f.strategy === "email_code");
      const totpFactor = secondFactors.find((f) => f.strategy === "totp");
      if (emailFactor) {
        await si.prepareSecondFactor({ strategy: "email_code", emailAddressId: emailFactor.emailAddressId });
        activeFlow = { type: "sign_in_second", obj: si, strategy: "email_code" };
        return false;
      }
      if (totpFactor) {
        activeFlow = { type: "sign_in_second", obj: si, strategy: "totp" };
        return false;
      }
      throw new Error("Unsupported second-factor verification step.");
    }
    throw new Error("Sign-in requires additional step: " + si.status);
  }

  authForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    if (!email) return;
    if (mode === "sign_up" && password.length < 8) {
      showAlert("Password must be at least 8 characters long.");
      return;
    }
    if (mode === "sign_up" && !termsCheck.checked) {
      showAlert("Please agree to the Terms & Conditions and Privacy Policy.");
      return;
    }

    submitAuthBtn.disabled = true;
    alertBox.hidden = true;

    try {
      if (mode === "sign_up") {
        const parts = fullNameInput.value.trim().split(/\s+/).filter(Boolean);
        const su = await window.Clerk.client.signUp.create({
          emailAddress: email,
          password,
          ...(parts[0] ? { firstName: parts[0] } : {}),
          ...(parts.length > 1 ? { lastName: parts.slice(1).join(" ") } : {})
        });
        if (su.status === "complete") {
          await window.Clerk.setActive({ session: su.createdSessionId });
          await enterDashboard();
          return;
        }
        await su.prepareEmailAddressVerification({ strategy: "email_code" });
        activeFlow = { type: "sign_up", obj: su };
      } else {
        let si;
        if (otpOnlySignIn) {
          si = await window.Clerk.client.signIn.create({ identifier: email });
        } else {
          try {
            si = await window.Clerk.client.signIn.create({ identifier: email, password });
          } catch (pwErr) {
            // If account was created via Google/OTP without password, gracefully fall back to email_code
            const code = pwErr.errors?.[0]?.code || "";
            if (/strategy|password_not_set|no_second_factor/i.test(code)) {
              si = await window.Clerk.client.signIn.create({ identifier: email });
            } else {
              throw pwErr;
            }
          }
        }
        const completed = await prepareSignInVerification(si);
        if (completed) return;
      }

      otpEmailText.textContent = activeFlow?.strategy === "totp" ? "your Authenticator app" : email;
      otpBoxes.forEach((b) => (b.value = ""));
      showPanel("otp");
      otpBoxes[0].focus();
      startCountdown(30);
    } catch (err) {
      showAlert(err.errors?.[0]?.longMessage || err.message || "Authentication failed.");
    } finally {
      submitAuthBtn.disabled = false;
    }
  });

  otpForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const code = otpBoxes.map((b) => b.value).join("");
    if (code.length !== 6 || !activeFlow) {
      showAlert("Enter the full 6-digit verification code.");
      return;
    }
    verifyOtpBtn.disabled = true;
    alertBox.hidden = true;
    try {
      let res;
      if (activeFlow.type === "sign_up") {
        res = await activeFlow.obj.attemptEmailAddressVerification({ code });
      } else if (activeFlow.type === "sign_in_first") {
        res = await activeFlow.obj.attemptFirstFactor({ strategy: "email_code", code });
        if (res.status === "needs_second_factor") {
          const done = await prepareSignInVerification(res);
          if (!done) {
            otpEmailText.textContent = activeFlow?.strategy === "totp" ? "your Authenticator app" : emailInput.value.trim();
            otpBoxes.forEach((b) => (b.value = ""));
            otpBoxes[0].focus();
            showAlert("One more step: enter the second verification code.", true);
          }
          return;
        }
      } else if (activeFlow.type === "sign_in_second") {
        res = await activeFlow.obj.attemptSecondFactor({ strategy: activeFlow.strategy || "email_code", code });
      }

      if (res && res.status === "complete") {
        await window.Clerk.setActive({ session: res.createdSessionId });
        await enterDashboard();
      } else {
        showAlert("Verification incomplete (" + (res?.status || "unknown") + "). Please try again.");
      }
    } catch (err) {
      showAlert(err.errors?.[0]?.longMessage || err.message || "Invalid or expired verification code.");
    } finally {
      verifyOtpBtn.disabled = false;
    }
  });

  resendOtpBtn.addEventListener("click", async () => {
    if (resendOtpBtn.disabled || !activeFlow) return;
    try {
      if (activeFlow.type === "sign_up") {
        await activeFlow.obj.prepareEmailAddressVerification({ strategy: "email_code" });
      } else if (activeFlow.type === "sign_in_first") {
        const factor = (activeFlow.obj.supportedFirstFactors || []).find((f) => f.strategy === "email_code");
        if (factor) await activeFlow.obj.prepareFirstFactor({ strategy: "email_code", emailAddressId: factor.emailAddressId });
      } else if (activeFlow.type === "sign_in_second" && activeFlow.strategy === "email_code") {
        const factor = (activeFlow.obj.supportedSecondFactors || []).find((f) => f.strategy === "email_code");
        if (factor) await activeFlow.obj.prepareSecondFactor({ strategy: "email_code", emailAddressId: factor.emailAddressId });
      }
      startCountdown(30);
      showAlert("A new 6-digit code has been sent to your email.", true);
    } catch (err) {
      showAlert(err.errors?.[0]?.longMessage || err.message || "Could not resend code.");
    }
  });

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

  applyModeUI();

  let bootTries = 0;
  async function boot() {
    if (!window.Clerk) {
      if (++bootTries > 45) {
        showPanel("auth");
        showAlert("Authentication script could not load. Please disable content blockers for this page and reload.");
        return;
      }
      setTimeout(boot, 120);
      return;
    }
    try {
      await window.Clerk.load();

      // Handle Google OAuth redirect callback cleanly before deciding auth vs dashboard
      let oauthFlag = false;
      try {
        oauthFlag = sessionStorage.getItem("sn_oauth_pending") === "1";
        sessionStorage.removeItem("sn_oauth_pending");
      } catch {}
      const isOAuthCallback =
        oauthFlag ||
        location.search.includes("__clerk") ||
        location.hash.includes("sso-callback");

      if (isOAuthCallback) {
        try {
          await window.Clerk.handleRedirectCallback({
            afterSignInUrl: window.location.origin + "/account.html",
            afterSignUpUrl: window.location.origin + "/account.html"
          });
        } catch (cbErr) {
          console.warn("OAuth callback note:", cbErr?.message || cbErr);
        }
      }

      if (window.Clerk.user) {
        await enterDashboard();
      } else {
        showPanel("auth");
        if (isOAuthCallback) {
          showAlert("Google sign-in did not complete. Please click Continue with Google once more or sign in with Email + OTP.");
        }
      }
    } catch (err) {
      showPanel("auth");
      showAlert("Could not load authentication: " + err.message);
    }
  }

  boot();
})();
