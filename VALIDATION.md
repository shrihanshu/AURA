# AURA 1.0.0-beta.1 validation

Tested on an Apple Silicon Mac running macOS 27.2.1. This is an ad hoc signed prerelease. No second machine or fresh Gatekeeper download has been tested.

## Model setup and packaging

- Eight unit tests cover conversation deletion, common redactions, changed labels, Range support and fallback, corruption, consent before repair, pause and retry.
- The packaged app started downloading from a clean profile. It paused a live transfer, quit and resumed after relaunch. To limit network use, the test seeded most of the two large files using local model copies. The hosts supplied their remaining bytes and the smaller files. All five SHA-256 checks passed. A complete uninterrupted 2.51 GB network transfer remains unverified.
- The installed models answered a Git question and transcribed a short audio sample. A new process restored history, replay and theme controls.
- The compressed app is approximately 191 MiB. Local strict deep signature checks passed before and after extraction. The archive contains no model weights.

## Desktop features

Earlier hardware checks on this Mac used a disposable VS Code document, not a user project. The editor reported cursor movement from line 1 to the target phrase on line 7. A microphone test detected a calibration phrase played through the speakers. These checks predate the new download flow.

The click guard rejects moved or ambiguous labels. Reacquire the target if the screen changes. A successful macOS click cannot guarantee the receiving app performed the intended action. Never rely on automation for sensitive operations.

## Final archive retest

The beta retries empty display frames and rejects a change of display or geometry. The extracted final ZIP matched the GitHub asset digest. The isolated Electron window test was inconsistent. Some runs returned no frame, rejected a changed target or failed to recognize the label. Treat screen guidance as experimental.

In a separate test with the final ZIP and VS Code, AURA recognized Practice Target and displayed an overlay on a 1440 × 900 display. Simulated cancellation blocked the action. After simulated approval, the 800 ms cursor assertion timed out on line 1. The editor extension subsequently logged line 7, character 19, the intended target. This confirms eventual cursor movement, not a reliable timing guarantee. Do not repeat a click merely because the target app is slow.
