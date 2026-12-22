# AURA 1.0.0 Beta 2

A local desktop tutor for Apple Silicon Macs running macOS 27.2 or later.

The redesigned app includes an interactive VS Code walkthrough, refreshed onboarding, and light and dark session views.

## Install

1. Download **AURA-1.0.0-beta.2-macOS-arm64.zip** and its matching checksum below.
2. Follow the [installation guide](https://github.com/shrihanshu/AURA#install). This beta is ad hoc signed and has no Apple notarization. Gatekeeper may block it.
3. Select **Open AURA** to download Llama and Whisper. Allow 2.7 GB of additional free space. After setup, chat and transcription run offline.

## Try it

Ask about a visible label in a harmless document. AURA uses ScreenCaptureKit to read the primary display, highlights the label and requests approval for each click. It checks the window, process, display and label position again before sending the event.

Screen context, dictation and Accessibility are optional. OCR can miss small text and the model can give incorrect advice. Let the app finish responding before taking another action. Avoid sensitive workflows.

[Privacy](https://github.com/shrihanshu/AURA/blob/main/PRIVACY.md) · [Test results](https://github.com/shrihanshu/AURA/blob/main/VALIDATION.md) · [Report a bug](https://github.com/shrihanshu/AURA/issues/new/choose)

Built with Llama.
