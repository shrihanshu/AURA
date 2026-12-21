#!/bin/bash
set -euo pipefail
app=beta/AURA-darwin-arm64/AURA.app
dest="$app/Contents/Resources/.bundle"
if [ -d "$dest" ]; then mv "$dest" "$(mktemp -d /tmp/aura-staging-)/previous"; fi
mkdir "$dest"
cp -cR .bundle/listen .bundle/llama-server .bundle/*LICENSE .bundle/*.txt .bundle/Notice "$dest/"
test ! -e "$dest/model.gguf" && test ! -e "$dest/whisper"
python3 - "$app" <<'PY'
import sys,pathlib
root=pathlib.Path(sys.argv[1]).resolve()
for f in root.rglob('*'):
 if f.is_symlink():
  if not f.resolve(strict=True).is_relative_to(root) or f.readlink().is_absolute():raise ValueError(str(f))
print('All links resolve inside AURA.app')
PY
codesign --force --deep --sign - "$app"
codesign --verify --deep --strict --verbose=1 "$app"
