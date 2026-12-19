const { app, BrowserWindow, shell, Menu } = require("electron");
const path = require("path");

const START_URL = "https://shorveernotes.website/index.html";
const ALLOWED_ORIGIN = "https://shorveernotes.website";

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

  // Preserve custom title even while pages load
  win.on("page-title-updated", (event, title) => {
    event.preventDefault();
    win.setTitle(title ? `${title}` : "Shorveer Notes");
  });

  // Open external links (YouTube, mailto:, Ad settings, etc.) in the default OS browser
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

  // If first launch happens completely offline before Service Worker caches the site
  win.webContents.on("did-fail-load", (_event, errorCode, _desc, validatedURL, isMainFrame) => {
    if (isMainFrame && errorCode !== -3) {
      const localOffline = path.resolve(__dirname, "..", "..", "offline.html");
      win.loadFile(localOffline).catch(() => {
        win.loadURL(
          "data:text/html;charset=utf-8," +
            encodeURIComponent(
              `<body style="font-family:sans-serif;background:#F4EDE0;color:#1c1c1a;padding:40px;text-align:center;">` +
              `<h2>Shorveer Notes — Offline</h2>` +
              `<p>Could not load ${escHtml(validatedURL)}. Connect once to download notes for offline use.</p>` +
              `<button onclick="location.href='${START_URL}'" style="padding:10px 18px;border-radius:8px;border:0;background:#1c1c1a;color:#F4EDE0;cursor:pointer;">Retry</button>` +
              `</body>`
            )
        );
      });
    }
  });

  win.loadURL(START_URL);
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
