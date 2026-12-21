#!/bin/sh
# Build the frontend and pack the Decky ZIP: Stream-Screen-<version>.zip
set -eu
cd "$(dirname "$0")/.."
npm run build >/dev/null
version=$(node -p 'require("./package.json").version')
out="$PWD/Stream-Screen-$version.zip"
tmp=$(mktemp -d)
mkdir -p "$tmp/Stream Screen/dist"
cp plugin.json package.json main.py LICENSE README.md "$tmp/Stream Screen/"
cp dist/index.js "$tmp/Stream Screen/dist/"
rm -f "$out"
(cd "$tmp" && zip -qr "$out" "Stream Screen")
rm -rf "$tmp"
echo "$out"
