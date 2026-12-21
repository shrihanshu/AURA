#!/bin/bash
set -eu
.venv/bin/pyinstaller -y --distpath .bundle --workpath .runtime/build --specpath .runtime --collect-all faster_whisper --collect-all ctranslate2 --collect-all av --collect-all tokenizers --collect-all onnxruntime listen.py
