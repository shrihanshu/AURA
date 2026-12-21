# AURA 1.0.0-beta.1 validation

Tested on an Apple Silicon Mac running macOS 27.2.1. This is an ad hoc signed prerelease. No second machine or fresh Gatekeeper download has been tested.

## Model setup and packaging

- Nine unit tests cover conversation deletion, common redactions, changed labels, window and process identity, Range support and fallback, corruption, consent before repair, pause and retry.
- The packaged app started downloading from a clean profile. It paused a live transfer, quit and resumed after relaunch. To limit network use, the test seeded most of the two large files using local model copies. The hosts supplied their remaining bytes and the smaller files. All five SHA-256 checks passed. A complete uninterrupted 2.51 GB network transfer remains unverified.
- The installed models answered a Git question and transcribed a short audio sample. A new process restored history, replay and theme controls.
- The compressed app is approximately 191 MiB. Local strict deep signature checks passed before and after extraction. The archive contains no model weights.

## Desktop features

The original thumbnail-based approach sometimes returned empty frames and missed labels. The release uses native ScreenCaptureKit images and Apple Vision. It rejects a target if the display, window, process, text or geometry no longer matches. The click helper rechecks window ownership at the point immediately before sending a single mouse-down and mouse-up pair.

- The controlled-window test located Practice Target, showed the overlay, cancelled one click, blocked a target moved 160 points and clicked the restored control. The button reported Success.
- A separate Microsoft VS Code process used a disposable document and test extension. AURA recognized and highlighted three successive targets. VS Code reported cursor changes from line 1 to 7, then 5, then 7. The test waits for the actual editor selection instead of assuming an 800 ms response.
- Tests simulate the confirmation choices inside the test process. They send real mouse events. A previous physical microphone check recognized a calibration phrase played through the Mac speakers. The current archive uses a recorded sample for transcription testing.

OCR accuracy depends on the visible app, font and contrast. No result guarantees that another application completed a requested operation. Reacquire the target after changing windows. Do not repeat clicks on slow applications.
