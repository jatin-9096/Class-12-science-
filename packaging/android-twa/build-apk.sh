#!/usr/bin/env bash
set -euo pipefail

# Build Android APK for Shorveer Notes using Bubblewrap (Trusted Web Activity)
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

if ! command -v node >/dev/null 2>&1; then
  echo "Error: Node.js is required. Install Node.js 18+ first."
  exit 1
fi

if ! command -v bubblewrap >/dev/null 2>&1; then
  echo "Installing @bubblewrap/cli globally..."
  npm install -g @bubblewrap/cli
fi

echo "1) Updating TWA project from twa-manifest.json..."
bubblewrap update --manifest="./twa-manifest.json"

echo "2) Building signed/unsigned APK..."
bubblewrap build

echo ""
echo "Done! Check $SCRIPT_DIR for app-release-signed.apk (or app-release-unsigned.apk)."
echo "Tip: Add your SHA-256 fingerprint to https://shorveernotes.website/.well-known/assetlinks.json to hide the browser bar."
