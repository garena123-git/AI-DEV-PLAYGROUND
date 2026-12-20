# Experiment Log

## 2026-12-05 — Environment bootstrap
- Repository: AI-DEV-PLAYGROUND
- Visibility: Public
- Default branch: main
- Goal: AI development benchmark environment
- Initial prototype: Signal Garden
- Tools planned: Context7, Superpowers, Figma, GitHub
- Verification: initial Quality checks passed; first GitHub Pages deployment succeeded
- Notes: Never commit credentials or private user data.

### 2026-12-05 — Experiment 002: FEEDBACK
- Goal: Make successful taps feel responsive without slowing the game loop.
- Tools used: GitHub connector; native Canvas, CSS, and browser APIs; Node.js built-in test runner.
- Changes: Added expanding hit rings, floating +1 feedback, score pulse, end-of-run result, and locally persisted best score. Updated the experiment label and duration tagline. Enabled automatic Pages deployment on pushes to main.
- Tests run: GitHub Actions Quality checks #10; all six existing unit tests passed.
- Results: CI passed. Pages deployment for the updated build is running after the latest commits.
- Limitations: Haptics and audio intentionally deferred; local best score is browser/device-specific. Visual timing still needs real-device confirmation.
- Next experiment: Validate hit feedback and result display on Android Chrome, then decide whether combo scoring is worth adding.

### 2026-12-06 — Experiment 003: BLINK LAB
- Goal: Validate a minimum Canvas workflow for blink animation using See-through layer exports.
- Tools used: GitHub connector, native Canvas/DOM APIs, browser-native ZIP decompression, Node.js built-in test runner.
- Changes: Added an isolated `/blink-lab/` page. It loads See-through ZIP files locally, composites the initial face/eye/hair layers, exposes layer visibility toggles, OPEN/HALF/CLOSED controls, a manual openness slider, automatic blink timing, speed control, and PNG export. Added four unit tests for blink interpolation and layer naming.
- Tests run: Four Blink Lab unit tests passed locally; GitHub Actions Quality checks #21 passed on the committed prototype.
- Results: Initial layer composition from the supplied 24-layer ZIP reconstructs the face and hair at the original 768×768 coordinates. HALF uses vertical compression of sclera/iris; CLOSED uses a mirrored, compressed upper-lash layer as a provisional lid line. GitHub Pages deployment #13 completed successfully.
- Limitations: The first version uses one global eye-opening parameter and fixed anchor/transform values. Per-eye calibration, automated eye-boundary detection, background repair, generated closed-eye assets, and sprite-sheet export are deferred. The browser must support `DecompressionStream('deflate-raw')`.
- Next experiment: Verify the ZIP import and animation on Android Chrome; tune the eye anchor and closed-lid curve against the source illustration.

Use this template for future entries:

### YYYY-MM-DD — Short title
- Goal:
- Tools used:
- Changes:
- Tests run:
- Results:
- Limitations:
- Next experiment:


### 2026-12-20 — Experiment 004: CHATGPT IMAGE UPLOAD PIPELINE
- Goal: Make connector-based WebP registration repeatable and detect damaged or incorrectly sized production assets automatically.
- Tools used: GitHub connector; Node.js built-in test runner, filesystem, and crypto modules.
- Changes: Added the upload workflow guide, WebP container inspector, a Node.js staging CLI that generates ordered Base64 chunks and a per-chunk hash manifest, Git blob SHA-1/SHA-256 calculation, recursive production asset validation, and CI integration. Historical upload-test fixtures under `assets/chatgpt-upload-tests/` are intentionally excluded because they include malformed/truncated regression inputs; no fixture bytes were changed.
- Tests run: Ten WebP upload/validator tests plus the existing suite; GitHub Actions Quality checks passed on the final implementation.
- Results: The repository now documents temporary Base64 chunk transfer, per-chunk recovery, Git blob SHA matching, safe branch-head updates, and post-commit verification.
- Limitations: The connector transfer remains an agent-operated step; CI validates only files after they reach GitHub and does not itself acquire generated images.
- Next experiment: Test a multi-image batch and measure whether images can be committed together without exceeding connector payload limits.


#### 2026-12-20 — 1.67 MB WebP transfer verification
- Goal: Validate the full connector-to-GitHub path with a real, high-resolution WebP rather than only small fixtures.
- Source: 1024×1536 WebP, 1,672,014 bytes, lossless encoding.
- Staging: 186 ordered Base64 chunks at 12,000 characters (final chunk 9,352 characters), grouped into 19 temporary Files transfer bundles for handoff.
- Integrity: All staged chunk lengths and SHA-256 values matched the manifest; the reconstructed Base64 decoded to byte-identical source data. Expected Git blob SHA and GitHub create-blob response both equaled `37b1f981fb1aece03722e3fa92035dd7d684eafe`.
- Registration: Committed to `assets/chatgpt-upload-tests/real-1-2mb/2026-12-20-spring-garden-lossless.webp`; GitHub's recursive tree reported 1,672,014 bytes and the exact expected blob SHA.
- Verification: Quality checks passed and GitHub Pages deployment succeeded for commit `639e05daa72fcdccbcb9fe4b6e14cd060001c3a4`. Temporary Library transfer bundles were deleted after verification.
- Result: The 1–2 MB image path is verified end-to-end. The transfer remains an agent-operated procedure, but the staging, chunk integrity, Git blob identity, commit, and CI checks are now repeatable.
- Next experiment: Test a multi-image batch and measure whether images can be committed together without exceeding connector payload limits.

#### 2026-12-20 — Multi-image large WebP batch commit verification
- Goal: Verify that multiple large WebP assets can be transferred as separate Base64 Git blob requests and registered together in one atomic Git tree/commit.
- Sources: The previously byte-verified 1,672,014-byte lossless spring-garden WebP and the 1,049,476-byte 2048-class WebP already present in the regression area. Source image bytes were reused unchanged; no new image conversion or lossy rewrite was performed.
- Connector normalization: The GitHub file-fetch response wrapped Base64 at 60 characters per line. Only CR/LF line endings were removed. The normalized Base64 lengths matched the source sizes (2,229,352 and 1,399,304 characters).
- Transfer: Two separate GitHub Git Database blob requests carried 2,229,352 and 1,399,304 Base64 characters (combined 3,628,656 characters; 2,721,490 decoded bytes).
- Integrity: Both returned Git blob SHAs exactly matched their source blob SHAs (37b1f981fb1aece03722e3fa92035dd7d684eafe and 1f6aaaeb213c16bb616b0d1f6ea97ecf7a700c2b).
- Registration: Both assets were added under `assets/chatgpt-upload-tests/multi-large-batch/` in a single tree and a single commit on `main`; the existing source paths were left untouched.
- Limitations: This validates two per-image Base64 request payloads and atomic multi-file registration, not one combined multi-megabyte request body. It reuses known repository image bytes, so it does not measure the phone-to-conversation attachment ingress step.
- Next: For a new original image, repeat the same per-file blob upload from a freshly generated WebP; keep per-image transfer requests separate and batch only the final tree/commit.
