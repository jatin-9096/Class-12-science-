@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Error: Node.js 18+ is required. Download from https://nodejs.org/
  exit /b 1
)

echo [1/2] Installing Electron dependencies...
call npm install
if errorlevel 1 (
  echo Error: npm install failed.
  exit /b 1
)

echo [2/2] Building Windows installer and portable .exe...
call npm run dist
if errorlevel 1 (
  echo Error: electron-builder failed.
  exit /b 1
)

echo.
echo Build complete! Output files are in: %~dp0dist\
endlocal
