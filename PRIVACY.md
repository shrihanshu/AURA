# Privacy and controls

The desktop beta has no account, analytics SDK or cloud chat endpoint. On first setup, downloads go to the Ollama registry and Hugging Face and may follow their CDN redirects. These services receive standard network information such as the IP address. The pinned files and expected digests are in models.json. No prompts are required to download them.

| Control | Data used |
| --- | --- |
| Screen | When enabled, each send reads the primary display, including visible notifications. Verification captures it again for highlights and clicks. The image stays in memory. Up to 140 recognized labels or 5,500 characters go to the local model. |
| Dictate | Captures up to 45 seconds from your default microphone. The bundled local recognizer returns editable text. Audio is not added to history. |
| Accessibility | Required only for a confirmed native click. The helper can interact with other applications. |
| Memory | When enabled, includes up to three recent questions from other sessions. The current conversation uses up to four recent exchanges. |

Text masking is heuristic. Hide secrets before using screen mode. Questions and answers can contain sensitive screen content. They persist in a local SQLite database. Delete individual sessions from the workspace. Exports and system backups are separate copies.

Review or revoke permissions in System Settings → Privacy & Security. To remove all local data, quit AURA, back up any wanted conversations, then remove its AURA application-support folder, typically under ~/Library/Application Support. Removing just the models subfolder requires a new download.
