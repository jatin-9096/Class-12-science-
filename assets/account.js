(function () {
  "use strict";

  const ALERTS_API = "https://shorveernotes.website/api/alerts";
  const alertBox = document.getElementById("alertBox");
  const panelLoading = document.getElementById("panelLoading");
  const panelAuth = document.getElementById("panelAuth");
  const panelOtp = document.getElementById("panelOtp");
  const panelControl = document.getElementById("panelControl");

  const navAuthArea = document.getElementById("navAuthArea");
  const navSignInBtn = document.getElementById("navSignInBtn");
  const navSignUpBtn = document.getElementById("navSignUpBtn");

  const formHeading = document.getElementById("formHeading");
  const formSubhead = document.getElementById("formSubhead");
  const dividerText = document.getElementById("dividerText");
  const nameWrap = document.getElementById("nameWrap");
  const fullNameInput = document.getElementById("fullName");
  const emailInput = document.getElementById("emailInput");
  const passwordInput = document.getElementById("passwordInput");
  const togglePwBtn = document.getElementById("togglePwBtn");
  const strengthWrap = document.getElementById("strengthWrap");
  const strengthLabel = document.getElementById("strengthLabel");
  const segs = Array.from(document.querySelectorAll("[data-seg]"));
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
  const subStatusMsg = document.getElementById("subStatusMsg");
  const toggleAlertsBtn = document.getElementById("toggleAlertsBtn");
  const syncVaultBtn = document.getElementById("syncVaultBtn");
  const vaultBookmarksList = document.getElementById("vaultBookmarksList");
  const vaultAiList = document.getElementById("vaultAiList");
  const openProfileBtn = document.getElementById("openProfileBtn");
  const clerkProfileBox = document.getElementById("clerkProfileBox");
  const signOutBtn = document.getElementById("signOutBtn");

  let mode = new URLSearchParams(location.search).get("mode") === "signin" ? "sign_in" : "sign_up";
  let activeFlow = null;
  let currentSubscribed = false;
  let countdownTimer = null;

  function showPanel(which) {
    panelLoading.hidden = which !== "loading";
    panelAuth.hidden = which !== "auth";
    panelOtp.hidden = which !== "otp";
    panelControl.hidden = which !== "control";
    alertBox.hidden = true;
  }

  function showAlert(msg) {
    alertBox.textContent = msg;
    alertBox.hidden = false;
  }

  function applyModeUI() {
    const isUp = mode === "sign_up";
    formHeading.textContent = isUp ? "Create your account" : "Welcome back";
    formSubhead.textContent = isUp
      ? "Email OTP verification is mandatory to create an account. Study notes remain 100% free without sign-in."
      : "Sign in with Google or your email and password.";
    dividerText.textContent = isUp ? "or sign up with email" : "or sign in with email";
    nameWrap.hidden = !isUp;
    strengthWrap.hidden = !isUp;
    termsWrap.hidden = !isUp;
    termsCheck.required = isUp;
    passwordInput.autocomplete = isUp ? "new-password" : "current-password";
    submitBtnText.textContent = isUp ? "Create account" : "Sign in";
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

  switchModeBtn.addEventListener("click", () => {
    mode = mode === "sign_up" ? "sign_in" : "sign_up";
    applyModeUI();
    alertBox.hidden = true;
  });

  navSignInBtn.addEventListener("click", () => { mode = "sign_in"; applyModeUI(); showPanel("auth"); });
  navSignUpBtn.addEventListener("click", () => { mode = "sign_up"; applyModeUI(); showPanel("auth"); });
  backToAuthBtn.addEventListener("click", () => showPanel("auth"));

  async function apiCall(path, opts) {
    const token = await window.Clerk.session.getToken();
    const res = await fetch(ALERTS_API + path, {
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
    subStatusMsg.textContent = currentSubscribed
      ? "Active — important updates go to your verified email."
      : "Inactive — click below to receive important Class 12 updates.";
  }

  const getLocal = (k) => { try { return JSON.parse(localStorage.getItem(k) || "[]"); } catch { return []; } };
  const setLocal = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const safeBookmarkUrl = (u) => {
    try {
      const parsed = new URL(String(u || ""), location.origin);
      if ((parsed.protocol === "https:" || parsed.protocol === "http:") && parsed.origin === location.origin) {
        return parsed.pathname + parsed.search;
      }
    } catch {}
    return null;
  };

  function renderVault(bookmarks, aiSaves) {
    vaultBookmarksList.replaceChildren();
    if (bookmarks.length) {
      bookmarks.slice(0, 12).forEach((b) => {
        const href = safeBookmarkUrl(b.url);
        if (!href) return;
        const row = document.createElement("div");
        row.className = "ctrl-item";
        const a = document.createElement("a");
        a.href = href;
        a.textContent = String(b.title || href);
        const del = document.createElement("button");
        del.type = "button";
        del.style.color = "#94a3b8";
        del.textContent = "✕";
        del.addEventListener("click", async () => {
          const cur = getLocal("sn_bookmarks_v1").filter((item) => item.url !== b.url);
          setLocal("sn_bookmarks_v1", cur);
          await apiCall("/vault", { method: "POST", body: JSON.stringify({ bookmarks: cur }) }).catch(() => {});
          renderVault(cur, getLocal("sn_saved_ai_v1"));
        });
        row.append(a, del);
        vaultBookmarksList.appendChild(row);
      });
    } else {
      const empty = document.createElement("div");
      empty.style.cssText = "font-size:12.5px;color:#94a3b8;";
      empty.textContent = "No bookmarks yet.";
      vaultBookmarksList.appendChild(empty);
    }

    vaultAiList.replaceChildren();
    if (aiSaves.length) {
      aiSaves.slice(0, 8).forEach((a) => {
        const row = document.createElement("div");
        row.className = "ctrl-item";
        const sp = document.createElement("span");
        sp.style.cssText = "color:#334155;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";
        sp.textContent = String(a.text || "").slice(0, 70) + "…";
        const del = document.createElement("button");
        del.type = "button";
        del.style.color = "#94a3b8";
        del.textContent = "✕";
        del.addEventListener("click", async () => {
          const cur = getLocal("sn_saved_ai_v1").filter((item) => item.savedAt !== a.savedAt);
          setLocal("sn_saved_ai_v1", cur);
          await apiCall("/vault", { method: "POST", body: JSON.stringify({ aiSaves: cur }) }).catch(() => {});
          renderVault(getLocal("sn_bookmarks_v1"), cur);
        });
        row.append(sp, del);
        vaultAiList.appendChild(row);
      });
    } else {
      const empty = document.createElement("div");
      empty.style.cssText = "font-size:12.5px;color:#94a3b8;";
      empty.textContent = "No saved AI responses yet.";
      vaultAiList.appendChild(empty);
    }
  }

  async function syncVault(st) {
    const localBm = getLocal("sn_bookmarks_v1").filter((b) => safeBookmarkUrl(b.url));
    const remoteBm = Array.isArray(st?.bookmarks) ? st.bookmarks.filter((b) => safeBookmarkUrl(b.url)) : [];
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
      await apiCall("/vault", {
        method: "POST",
        body: JSON.stringify({ bookmarks: mergedBm.slice(0, 60), aiSaves: mergedAi.slice(0, 40) })
      }).catch(() => {});
    }
  }

  async function enterControlPanel() {
    const nextParam = new URLSearchParams(location.search).get("next");
    const safeNext = nextParam ? safeBookmarkUrl(nextParam) : null;
    if (safeNext && safeNext !== "/account.html") {
      window.location.replace(safeNext);
      return;
    }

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
    const notesLink = document.createElement("a");
    notesLink.href = "index.html";
    notesLink.style.cssText = "font-size:14px;font-weight:500;color:#475569;";
    notesLink.textContent = "Notes";
    const chip = document.createElement("span");
    chip.style.cssText = "display:inline-flex;align-items:center;gap:8px;border-radius:999px;border:1px solid #e2e8f0;background:#f8fafc;padding:5px 12px;font-size:13px;font-weight:600;color:#1e293b;";
    const badge = document.createElement("span");
    badge.style.cssText = "width:24px;height:24px;border-radius:999px;background:#059669;color:#fff;font-size:11px;font-weight:700;display:grid;place-items:center;";
    badge.textContent = initials || "SN";
    const chipLabel = document.createElement("span");
    chipLabel.textContent = fullName.split(" ")[0];
    chip.append(badge, chipLabel);
    navAuthArea.append(notesLink, chip);

    showPanel("control");
    try {
      const st = await apiCall("/status", { method: "GET" });
      renderSub(st.subscribed);
      await syncVault(st);
    } catch (e) {
      subStatusMsg.textContent = "Could not load alert status: " + e.message;
      renderVault(getLocal("sn_bookmarks_v1"), getLocal("sn_saved_ai_v1"));
    }
  }

  googleAuthBtn.addEventListener("click", async () => {
    try {
      await window.Clerk.client.signIn.authenticateWithRedirect({
        strategy: "oauth_google",
        redirectUrl: window.location.origin + "/account.html",
        redirectUrlComplete: window.location.origin + "/account.html"
      });
    } catch (err) {
      showAlert(err.message || "Google sign-in failed.");
    }
  });

  authForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    if (!email || !password) return;
    if (mode === "sign_up" && !termsCheck.checked) {
      showAlert("Please agree to the Terms & Conditions and Privacy Policy.");
      return;
    }
    submitAuthBtn.disabled = true;
    alertBox.hidden = true;
    try {
      if (mode === "sign_up") {
        const parts = fullNameInput.value.trim().split(/\s+/);
        const su = await window.Clerk.client.signUp.create({
          emailAddress: email,
          password,
          firstName: parts[0] || undefined,
          lastName: parts.slice(1).join(" ") || undefined
        });
        await su.prepareEmailAddressVerification({ strategy: "email_code" });
        activeFlow = { type: "sign_up", obj: su };
      } else {
        const si = await window.Clerk.client.signIn.create({ identifier: email, password });
        if (si.status === "complete") {
          await window.Clerk.setActive({ session: si.createdSessionId });
          await enterControlPanel();
          return;
        }
        const factor = (si.supportedFirstFactors || []).find((f) => f.strategy === "email_code");
        if (!factor) throw new Error("Email verification code required.");
        await si.prepareFirstFactor({ strategy: "email_code", emailAddressId: factor.emailAddressId });
        activeFlow = { type: "sign_in", obj: si };
      }
      otpEmailText.textContent = email;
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
      showAlert("Enter the full 6-digit code sent to your email.");
      return;
    }
    verifyOtpBtn.disabled = true;
    alertBox.hidden = true;
    try {
      const res = activeFlow.type === "sign_up"
        ? await activeFlow.obj.attemptEmailAddressVerification({ code })
        : await activeFlow.obj.attemptFirstFactor({ strategy: "email_code", code });
      if (res.status === "complete") {
        await window.Clerk.setActive({ session: res.createdSessionId });
        await enterControlPanel();
      } else {
        showAlert("Verification incomplete: " + res.status);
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
      } else {
        const factor = (activeFlow.obj.supportedFirstFactors || []).find((f) => f.strategy === "email_code");
        if (factor) await activeFlow.obj.prepareFirstFactor({ strategy: "email_code", emailAddressId: factor.emailAddressId });
      }
      startCountdown(30);
      showAlert("A new 6-digit code has been sent to your email.");
    } catch (err) {
      showAlert(err.errors?.[0]?.longMessage || err.message || "Could not resend code.");
    }
  });

  toggleAlertsBtn.addEventListener("click", async () => {
    toggleAlertsBtn.disabled = true;
    try {
      const res = await apiCall("/subscription", {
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
      const st = await apiCall("/status", { method: "GET" });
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
    window.location.reload();
  });

  applyModeUI();

  let bootTries = 0;
  async function boot() {
    if (!window.Clerk) {
      if (++bootTries > 40) {
        showPanel("auth");
        showAlert("Authentication script could not load. Please disable content blockers for this page and reload.");
        return;
      }
      setTimeout(boot, 120);
      return;
    }
    try {
      await window.Clerk.load();
      if (window.Clerk.user) await enterControlPanel();
      else showPanel("auth");
    } catch (err) {
      showPanel("auth");
      showAlert("Could not load authentication: " + err.message);
    }
  }

  boot();
})();
