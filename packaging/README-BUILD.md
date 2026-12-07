# Packaging Shorveer Notes for Android (.apk) & Windows 11 (.exe)

Both native wrappers load `https://shorveernotes.website` using the site's **Offline-First PWA (`sw.js` + `assets/offline-sync.js`)** so every content update pushed to `content-version.json` syncs automatically inside the `.apk` and `.exe` without rebuilding the installer.

---

## 1. Windows 11 Desktop App (`.exe`) — Electron Wrapper

Files: `packaging/windows-exe/package.json`, `main.js`, `icon.ico`, `build-exe.bat`

### Prerequisites
- **Node.js 18+** (`node -v`)

### Build Steps (Windows 11 PowerShell or Command Prompt)
```bat
cd packaging\windows-exe
build-exe.bat
```
Or run manually:
```powershell
cd packaging\windows-exe
npm install
npm run dist
```
Output in `packaging/windows-exe/dist/`:
- `Shorveer Notes Setup 1.0.0.exe` (NSIS installer with Desktop & Start Menu shortcuts)
- `Shorveer Notes 1.0.0.exe` (standalone portable executable)

---

## 2. Android App (`.apk`) — Bubblewrap Trusted Web Activity (TWA)

Files: `packaging/android-twa/twa-manifest.json`, `build-apk.sh`

### Prerequisites
- **Node.js 18+**
- **JDK 17** and **Android SDK** (Bubblewrap can auto-download them on first run via `bubblewrap doctor` / `bubblewrap init`)
- **Git Bash** or **WSL** on Windows 11 to run `.sh` scripts (or run the `bubblewrap` commands directly in PowerShell)

### Build Steps (Windows 11)
In Git Bash / WSL:
```bash
cd packaging/android-twa
chmod +x build-apk.sh
./build-apk.sh
```
Or in Windows PowerShell:
```powershell
npm install -g @bubblewrap/cli
cd packaging\android-twa
bubblewrap update --manifest=".\twa-manifest.json"
bubblewrap build
```
Output in `packaging/android-twa/`:
- `app-release-signed.apk` (after signing with `android.keystore`)

### Optional: Remove Address Bar in Android TWA
Generate your keystore SHA-256 fingerprint and host it at `https://shorveernotes.website/.well-known/assetlinks.json` for package `website.shorveernotes.app`.

---

## 3. Pushing Content Updates (Auto-Sync)
Whenever you update HTML notes or assets on `shorveernotes.website`:
1. Bump `"version"` in `content-version.json` (e.g., `"2026.12.09.1"`).
2. List updated files in `"revisedPaths"`.
3. Both web visitors and `.apk` / `.exe` users will automatically download the revised files on reconnect and see `"New notes & fixes downloaded — Reload to apply"`.
