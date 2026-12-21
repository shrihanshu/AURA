# Working on AURA

## UI and tests

Use Node 22.12+ and npm. Run `npm ci` followed by `npm run check`. The installer tests use a local HTTP fixture. They exercise interrupted downloads, servers that ignore Range, damaged files and retries. The renderer build does not need model weights.

## Build the Mac app

Use Apple Silicon, macOS 27.2+, Xcode command line tools and Python 3.12. Provide a compatible llama.cpp server with the license files named in prepare.py. The beta used the libexec/lib/ollama directory from the Apple Silicon Homebrew Ollama 0.40.25 bottle. The server must support LLAMA_API_KEY, --no-webui and the OpenAI-compatible chat API.

```sh
npm ci
python3.12 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
export LLAMA_BIN_DIR="$(brew --prefix ollama)/libexec/lib/ollama"
.venv/bin/python prepare.py
bash build-voice.sh
npm start
```

The app downloads its own models on first use. No personal model store belongs in source control. The build stage copies the runtime, notices and voice executable. Model files stay out of the app bundle.

## Package and validate

```sh
npm run package
bash archive-beta.sh
```

The archive script verifies the app, creates a ZIP and checksum in beta/, extracts it and verifies the extracted bundle. It uses local ad hoc signing. Keep the assets separate from Git history.

For integration tests, set AURA_TEST_MODELS to the installed models directory containing model.gguf and whisper/. This seeds disposable profiles. Run `PACKAGED=1 npm run smoke` for session persistence. Run `npm run beta` to exercise a real download and pause before simulating a near-complete transfer. This test writes screenshots in the temporary test profile. Set SAMPLE to an optional short speech file containing “How do I open the file?” for the packaged transcription check.

Run `node live.cjs` only on an uncluttered test desktop with screen recording and Accessibility permission. It uses a temporary target window, simulates confirmation responses and sends a real mouse click. Keep sensitive content off the main screen. Pass APP as an absolute path to the executable inside a relocated app to retest that copy.

Run `node editor-test.cjs` for the separate VS Code test. Set VSCODE_BIN to the full path of the VS Code GUI executable if installed outside Applications. The test launches an isolated profile with the fixture in tests/editor, writes a disposable document, and checks three native clicks using editor selection events. Keep the primary display awake and unobstructed.

## Pull requests

Describe the user-visible change, list the checks you ran and include redacted screenshots for interface changes. Do not commit generated models, personal profiles, recordings or signing material.
