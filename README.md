# AURA

**A desktop tutor for Apple Silicon Macs.** Ask about the window behind AURA, hear the answer and highlight the next control without leaving your work.

[Website](https://shrihanshu.github.io/AURA/) · [Download the beta](https://github.com/shrihanshu/AURA/releases/tag/v1.0.0-beta.2) · [Installation](#install) · [Privacy](PRIVACY.md) · [Test results](VALIDATION.md) · [Report a bug](https://github.com/shrihanshu/AURA/issues/new/choose)

![AURA opening screen with the red halftone logo](docs/home.png)

## Install

**Apple Silicon · macOS 27.2 or newer · 2.51 GB model download**

1. In [Releases](https://github.com/shrihanshu/AURA/releases), download the **macOS-arm64.zip** asset and its matching **.sha256** file. The automatic source archives are for developers.
2. In Terminal, verify the download. Only proceed if the output ends in OK.

   ```sh
   cd ~/Downloads
   shasum -a 256 -c AURA-1.0.0-beta.2-macOS-arm64.zip.sha256
   ```

3. Extract the ZIP, move AURA.app to Applications and open it. **This beta is ad hoc signed and has no Apple notarization.** Gatekeeper may block it. Review [Apple's guidance](https://support.apple.com/en-us/102445) before deciding whether to allow this specific app. Never disable system protections. Stop if macOS reports malware or a damaged app.
4. Select **Open AURA**, review the model terms, then choose **Download models**. Allow 2.7 GB of free space beyond the extracted app. You can pause, quit, and resume. AURA checks the SHA-256 digest of each file before use.

![First launch showing Llama and Whisper downloads](docs/setup.png)

## Try it in two minutes

Open a disposable text document in VS Code on the main display. Put a unique phrase like “Practice Target” on line seven. Keep the editor visible behind AURA.

1. Turn **Screen on**, then ask “Where is Practice Target?” AURA hides briefly and reads visible text when you send.
2. Select the phrase from the recognized labels and choose **Show me**. If the model misses a label, search for it manually.
3. Verify the highlight. **Click once** asks for confirmation and rechecks the label's location. Try Cancel first. Only approve harmless actions.
4. Turn screen context off, dictate a question, review the transcription and send. Reopen your session from History to replay the steps or export Markdown.

![AURA permission review](docs/permissions.png)

## How it works

| Layer | Implementation |
| --- | --- |
| Desktop | Electron, React, Motion, Three.js and a sandboxed preload bridge |
| Local inference | Llama 3.2 3B via a loopback-only llama.cpp process with per-launch credentials |
| Speech | Whisper small with a bundled runtime for transcription and macOS voices for playback |
| Guidance | Apple Vision text recognition, a transparent overlay and a Swift click helper |
| Persistence | SQLite conversations and resumable model files under the app's user-data directory |

The app works offline after setup. No API key, separate Python installation or Ollama service is needed to run the packaged build. The first launch and first transcription can take time.

### Beta limits

AURA reads text on the primary display. It cannot reliably interpret icons or arbitrary graphics. The model can invent steps. A label may move between verification and the click. Avoid using automation for purchases, deletion, authentication or other sensitive tasks. History is stored locally without application-level encryption.

## Development

See [build and test instructions](CONTRIBUTING.md), [design notes](DESIGN.md), [security reporting](SECURITY.md) and the [changelog](CHANGELOG.md). The source package declares ISC. Third-party components retain their own licenses.

Built with Llama. [Llama 3.2 Community License](notices/Llama-License.txt) · [Acceptable Use Policy](notices/Llama-Policy.txt) · [Whisper license](notices/Whisper-License.txt).
