#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
version=$(node -p 'require("./package.json").version')
cd beta
zip="AURA-$version-macOS-arm64.zip"
codesign --verify --strict --deep AURA-darwin-arm64/AURA.app
ditto -c -k --keepParent --zlibCompressionLevel 5 AURA-darwin-arm64 "$zip"
test "$(stat -f%z "$zip")" -lt 2147483648
shasum -a 256 "$zip" > "$zip.sha256"
dest=$(mktemp -d /tmp/aura-beta-verify-XXXXXX)
ditto -x -k "$zip" "$dest"
codesign --verify --strict --deep --verbose=1 "$dest/AURA-darwin-arm64/AURA.app"
echo "$dest"
