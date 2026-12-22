const { app, BrowserWindow, shell, Menu, net } = require("electron");
const fs = require("fs");
const path = require("path");

const START_URL = "https://shorveernotes.website/index.html";
const VERSION_URL = "https://shorveernotes.website/content-version.json";
const ALLOWED_ORIGIN = "https://shorveernotes.website";
const POLL_INTERVAL_MS = 5 * 60 * 1000;

function getStateFile() {
  return path.join(app.getPath("userData"), "content-version.json");
}

function readStoredVersion() {
  try {
    const raw = JSON.parse(fs.readFileSync(getStateFile(), "utf8"));
    return raw && raw.version ? String(raw.version) : "";
  } catch {
    return "";
  }
}

function saveStoredVersion(version) {
  try {
    fs.writeFileSync(getStateFile(), JSON.stringify({ version }), "utf8");
  } catch {}
}

async function fetchRemoteVersion() {
  try {
    const resp = await net.fetch(`${VERSION_URL}?t=${Date.now()}`, { cache: "no-store" });
    if (!resp.ok) return "";
    const data = await resp.json();
    return data && data.version ? String(data.version) : "";
  } catch {
    return "";
  }
}

function createMainWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 380,
    minHeight: 600,
    title: "Shorveer Notes",
    icon: path.join(__dirname, "icon.ico"),
    backgroundColor: "#F4EDE0",
    autoHideMenuBar: true,
    webPreferences: {
      partition: "persist:shorveernotes",
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  win.on("page-title-updated", (event, title) => {
    event.preventDefault();
    win.setTitle(title ? `${title}` : "Shorveer Notes");
  });

  function isAllowedUrl(targetUrl) {
    try {
      return new URL(targetUrl).origin === ALLOWED_ORIGIN;
    } catch {
      return false;
    }
  }

  function safeOpenExternal(targetUrl) {
    try {
      const parsed = new URL(targetUrl);
      if (parsed.protocol === "https:" || parsed.protocol === "http:" || parsed.protocol === "mailto:") {
        shell.openExternal(parsed.href);
      }
    } catch {}
  }

  function escHtml(s) {
    return String(s || "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    }[c]));
  }

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (!isAllowedUrl(url)) {
      safeOpenExternal(url);
      return { action: "deny" };
    }
    return { action: "allow" };
  });

  win.webContents.on("will-navigate", (event, url) => {
    if (!isAllowedUrl(url)) {
      event.preventDefault();
      safeOpenExternal(url);
    }
  });

  win.webContents.on("did-fail-load", (_event, errorCode, _desc, validatedURL, isMainFrame) => {
    if (isMainFrame && errorCode !== -3) {
      const localOffline = path.resolve(__dirname, "..", "..", "offline.html");
      win.loadFile(localOffline).catch(() => {
        win.loadURL(
          "data:text/html;charset=utf-8," +
            encodeURIComponent(
              `<body style="font-family:sans-serif;background:#F4EDE0;color:#1c1c1a;padding:40px;text-align:center;">` +
              `<h2>Shorveer Notes — Offline</h2>` +
              `<p>Could not load ${escHtml(validatedURL)}. Connect to the internet to load the latest notes.</p>` +
              `<button onclick="location.href='${START_URL}'" style="padding:10px 18px;border-radius:8px;border:0;background:#1c1c1a;color:#F4EDE0;cursor:pointer;">Retry</button>` +
              `</body>`
            )
        );
      });
    }
  });

  // Auto-check website content-version.json, clear stale cache & reload fresh content automatically
  let checking = false;
  async function checkForWebsiteUpdates(reloadIfChanged) {
    if (checking || win.isDestroyed()) return;
    checking = true;
    try {
      const latest = await fetchRemoteVersion();
      if (!latest) return;
      const stored = readStoredVersion();
      if (latest !== stored) {
        await win.webContents.session.clearCache();
        saveStoredVersion(latest);
        if (reloadIfChanged && !win.isDestroyed()) {
          win.webContents.reloadIgnoringCache();
        }
      }
    } finally {
      checking = false;
    }
  }

  // Always clear stale HTTP cache on startup check before loading
  checkForWebsiteUpdates(false).finally(() => {
    if (!win.isDestroyed()) {
      win.loadURL(START_URL);
    }
  });

  const timer = setInterval(() => checkForWebsiteUpdates(true), POLL_INTERVAL_MS);
  win.on("closed", () => clearInterval(timer));
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  createMainWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
